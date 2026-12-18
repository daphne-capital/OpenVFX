#!/usr/bin/env node
// The gate. One command takes an effect from source to a pass or fail report.
//   node tools/check.mjs impact.hit-spark        one effect
//   node tools/check.mjs --all                   every effect in effects/
//   options: --no-look   skip the browser (source rules and behaviour only; what CI without a GPU can run)
//            --software  render with software GL (no render-time budget is applied)
//            --json      print the full report as JSON
//            --verify    do not write records; also fail when an effect's gate record is missing or out of date (CI)
//   node tools/check.mjs --closest <id>          the three passed effects whose pictures are nearest this one's,
//                                                with their similarity; writes nothing
// Exit code 0 when every effect passes, 1 when any check fails, 2 on a usage error.
// Full reports are written to .preview/check/<id>.json. An effect that passes with its picture measured gets a
// gate record, registry/gate/<id>.json: one file per effect, so authors on different branches never collide.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { describeEffect } from '../core/index.ts';
import { resolveStyle } from '../core/resolve.ts';
import { THEMES } from '../themes/index.ts';
import { measure, sampleTimes, seek, stage } from './lib/behave.mjs';
import { previewPaths } from './lib/preview-paths.mjs';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, effectFiles, fileOfEffect } from './lib/effects.mjs';
import { FLASH, LIMITS, LOOK_VARIANTS, encodeSignature, lookChecks, similarity } from './lib/look.mjs';
import { RECOLOURS, STOPS } from './lib/custom.mjs';
import { FADES, fadeCounts, fadeLine, fadeVerdict } from './lib/fades.mjs';
import { LIGHT_LEVEL } from './lib/light.mjs';
import { doubtful, mixJobs, mixVerdict, seenOf, variantJobs, variantsVerdict } from './lib/mixes.mjs';
import { discsOf, keywordChecks, readKinds } from './lib/kinds.mjs';
import { GATE_DIR, GATE_VERSION, gatePath, readRecord, readSignatures, readTags, recordProblem, sourceHashes } from './lib/records.mjs';
import { scanEffect } from './lib/scan.mjs';
import { shapePortable } from './lib/portable.mjs';
import { SEEDS, seedCount } from './lib/seeds.mjs';
import { typeProblems } from './lib/typecheck.mjs';
import { parseArgs } from './render.mjs';

/** Source rules, then the definition. No browser; behaviour follows in behaveInWorker. */
async function checkOffline(id) {
  const file = fileOfEffect(id);
  const result = { id, file, files: [file], checks: [], numbers: {} };
  const add = (check) => result.checks.push(check);
  const scan = scanEffect(file);
  result.files = [file, ...scan.shapes, ...scan.blocks];
  add({ id: 'source-rules', ok: scan.findings.length === 0, level: scan.findings.length === 0 ? 'pass' : 'fail', detail: scan.findings.length === 0 ? `no forbidden calls, colour values or imports in ${result.files.join(', ')}` : scan.findings.slice(0, 5).map((f) => `${f.file}:${f.line} ${f.message}`).join('; ') });
  let def;
  try {
    ({ default: def } = await import(pathToFileURL(join(ROOT, file)).href));
    // The record, the registry and the look-alike comparison all go by id, so a file must not claim another's.
    if (def.id !== id) {
      add({ id: 'definition', ok: false, level: 'fail', detail: `${file} defines the id "${def.id}", but its path makes it "${id}": the id must match the path` });
      return { result, def: null };
    }
    add({ id: 'definition', ok: true, level: 'pass', detail: `${def.title}: ${def.timing}, ${def.duration}s, extent ${def.extent}` });
  } catch (error) {
    add({ id: 'definition', ok: false, level: 'fail', detail: error instanceof Error ? error.message : String(error) });
    return { result, def: null };
  }
  // Its own files under the repository's TypeScript rules. An effect can run and still break the release type check
  // (a helper that reads a parameter that may be undefined, an option the engine does not have).
  const typed = await typeProblems(result.files);
  add(typed === null
    ? { id: 'types', ok: true, level: 'note', detail: 'not type-checked: no tsconfig.json or TypeScript compiler here' }
    : { id: 'types', ok: typed.length === 0, level: typed.length === 0 ? 'pass' : 'fail', detail: typed.length === 0 ? `${result.files.join(', ')} type-check` : `${typed.length} type error(s): ${typed.slice(0, 8).join(' | ')}${typed.length > 8 ? ` | and ${typed.length - 8} more` : ''}. docs/AUTHORING.md, "Type errors", gives the fix for each usual cause` });
  // Whether its seed reaches what it draws: a game plays one effect many times, and they must not be one picture.
  try {
    const seeds = seedCount(def);
    add({ id: 'seeds', ok: seeds === SEEDS, level: seeds === SEEDS ? 'pass' : 'fail', detail: seeds === SEEDS ? `${SEEDS} seeds draw ${SEEDS} different frames` : `${SEEDS} seeds draw only ${seeds} different frame(s) at any one instant: take something it draws from fx.rand (a start angle, a spacing, a size, a phase), so that two plays are not the same picture` });
  } catch (error) {
    add({ id: 'seeds', ok: false, level: 'fail', detail: `it could not be played with a seed: ${error instanceof Error ? error.message : String(error)}` });
  }
  // Whether its shapes can be written as WGSL for a WebGPU renderer. A 'note': reported, and it fails nothing yet.
  add(await shapePortable(scan.shapes));
  try {
    for (const check of keywordsOf(def)) add(check);
  } catch (error) {
    add({ id: 'keywords', ok: false, level: 'fail', detail: `its kind, objects or aliases could not be checked: ${error instanceof Error ? error.message : String(error)}` });
  }
  return { result, def };
}

/** Every effect id in the library, from the files, once per run. */
let liveIds = null;
const effectIds = () => (liveIds ??= new Set(effectFiles().map((f) => f.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.'))));
let kindSet = null;

/** Whether an effect still draws anything played with `objects: false`, at the standard sample times (neon, dark). */
export function drawsWithoutObjects(def) {
  const s = stage(def, { style: { objects: false } });
  for (const t of sampleTimes(def)) {
    const m = measure(seek(s, def, t), def.center);
    if (m.energy > 1e-6 || m.ribbon > 1e-6 || m.shapes > 1e-6 || m.posts > 1e-6 || m.text > 1e-6) return true;
  }
  return false;
}

/**
 * The keyword checks (tools/lib/kinds.mjs keywordChecks): a declared kind exists, declared objects are parts it
 * draws and it still draws without them, declared former ids are not live ids; `no-kind` warns when it declares no
 * kind, and `disc-hole-zero` when a disc shape draws the centre dot. Nothing here fails an effect that declares none
 * of kind, objects and aliases. The kinds, live ids and tags record can be given in place of the repository's (tests).
 */
export function keywordsOf(def, { kinds, liveIds: live, tags } = {}) {
  kindSet ??= new Set(readKinds().keys());
  const theme = THEMES[0];
  const normal = describeEffect(def, theme).layers;
  const reduced = describeEffect(def, theme, { reduced: true }).layers;
  const parts = [...new Set([...normal, ...reduced].map((u) => u.name).filter((n) => typeof n === 'string'))];
  const objects = Array.isArray(def.objects) && def.objects.length > 0 && def.objects.every((n) => parts.includes(n));
  return keywordChecks({
    def, kinds: kinds ?? kindSet, parts, liveIds: live ?? effectIds(), tags: tags === undefined ? readTags(def.id) : tags,
    bareDraws: objects ? drawsWithoutObjects(def) : undefined,
    discs: discsOf([...normal, ...reduced]),
  });
}

/**
 * The behaviour checks (tools/lib/behave.mjs) for one effect file, in a worker thread. They are CPU work in Node
 * while the browser measurements are work in the browser, so both run at once, and several effects side by side.
 */
function behaveInWorker(file) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./lib/behave.mjs', import.meta.url), { workerData: { behaveFile: join(ROOT, file) } });
    let done = false;
    worker.once('message', (value) => {
      done = true;
      resolve(value);
    });
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (!done) reject(new Error(`the behaviour checks of ${file} stopped without a result (exit code ${code})`));
    });
  });
}

/** Run `task` on every item, at most `width` at a time. */
async function pool(items, width, task) {
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await task(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, lane));
}

/**
 * transition-clean: what a transition is judged in. Every way a game can play it (plain, reduced motion, each named
 * variant, each parameter at both ends of its range, and three takes by number at the full amount), in every theme
 * over a dark and a light backdrop, at a square of CLEAN.cell pixels.
 */
/**
 * The level of colours-all-seen, flat-fades, mix-holds and variants-visible. They were warnings while the effects
 * they found were fixed; since gate version 6 every one of the 12 effects passes them and they fail the gate.
 */
const NEW_LOOK_LEVEL = 'fail';

/**
 * colours-all-seen: a list of colours (Styling.colors) whose second, and then third, colour alone is changed, and a
 * list of two whose second is. Each colour of a list goes to the next role the effect really paints, in the order
 * main (primary, good, bad, gold), secondary, accent, core, skipping the ones it does not paint (core/style.ts
 * recolour and slotsOf). Changed only by its second or third colour, at least this share of the effect's coloured
 * light changes colour in every theme, over its dark background and over light (8%: on the 12 effects measured, every
 * list position an effect painted with on purpose changed 12% or more in its weakest theme, and every one it left to a
 * fringe or a highlight 4.9% or less). Measured in tools/check.mjs measureMore; judged in coloursAllSeen.
 */
const LIST = { first: '#ff3b30', second: ['#1e6bff', '#00e05a'], third: ['#ffd60a', '#e040fb'], share: 0.08 };

/** The share of its coloured light that changes when only one colour of a list changes, per theme, over `bg`. */
async function listReach(page, def, bg) {
  const out = [];
  const { first, second: [b, b2], third: [c, c2] } = LIST;
  for (const theme of THEMES) {
    const v = { effect: def.id, theme: theme.id, bg };
    const share = async (x, y) => (await page.evaluate(([v, x, y]) => window.__stage.recolour(v, x, y), [v, x, y])).share;
    out.push({ theme: theme.id, second: await share([first, b, c], [first, b2, c]), third: await share([first, b, c], [first, b, c2]), ofTwo: await share([first, b], [first, b2]) });
  }
  return out;
}

/**
 * flat-fades: its pixels at every held drawing of each flat theme (Theme.solid > 0), at that theme's own frame rate,
 * over dark and light, with its whole-screen layers switched off (a screen tint is drawn smooth in every theme on
 * purpose), counted by tools/lib/fades.mjs inside the page.
 */
async function flatFades(page, def) {
  const runs = [];
  const { total } = cyclicSpan(def);
  for (const theme of THEMES.filter((th) => (th.solid ?? 0) > 0)) {
    const posts = describeEffect(def, theme).layers.filter((l) => l.kind === 'post' && typeof l.name === 'string').map((l) => l.name);
    const parts = Object.fromEntries(posts.map((name) => [name, { off: true }]));
    const times = [];
    for (let k = 0; (k + 0.5) / theme.fps < total; k += 1) times.push((k + 0.5) / theme.fps);
    for (const bg of ['dark', 'light']) {
      const frames = [];
      for (let i = 0; i < times.length; i += 16) {
        frames.push(...await page.evaluate(([src, v, ts, cell, px, o]) => {
          const count = new Function(`return (${src})`)();
          const r = window.__stage.pixels(v, ts, cell);
          return r.frames.map((f) => ({ t: f.t, ...count(atob(f.rgba), r.width, r.height, px, o) }));
        }, [fadeCounts.toString(), { effect: def.id, theme: theme.id, bg, style: { parts } }, times.slice(i, i + 16), FADES.cell, theme.pixel, FADES]));
      }
      runs.push({ theme: theme.id, bg, fps: theme.fps, frames });
    }
  }
  return fadeVerdict(runs);
}

/** When the standard run stops a looping effect, and how long it is (as tools/stage/stage.ts span()). */
function cyclicSpan(def) {
  if (def.timing === 'once' || def.timing === 'transition') return { stopAt: Infinity, total: def.duration };
  const stopAt = Math.max(def.duration * 2, 1.2);
  return { stopAt, total: stopAt + (def.release ?? 0.3) };
}

const CLEAN = {
  cell: 128,
  takes: [11, 23, 37],
  // A pixel counts as drawn when a colour channel or its alpha reaches 8 of 255 (about 3%): about the least that
  // shows over a scene. The few allowed (3 of 16384 at 128 px) are anti-aliasing at an edge that exactly meets a corner.
  seen: 8,
  share: 0.0002,
};

/** The ways transition-clean plays a transition, each with how fast its clock runs (Styling.speed, a variant's too). */
function cleanCases(def) {
  const cases = [{ name: 'the plain play', style: {} }, { name: 'reduced motion', style: {}, reduced: true }];
  for (const name of Object.keys(def.variants ?? {})) cases.push({ name: `variant ${name}`, style: { variant: name } });
  for (const [name, spec] of Object.entries(def.params)) {
    for (const value of [spec.min, spec.max]) cases.push({ name: `${name} ${value}`, style: { params: { [name]: value } } });
  }
  for (const seed of CLEAN.takes) cases.push({ name: `take ${seed}`, style: { vary: { seed, amount: 1 } } });
  return cases.map((c) => ({ ...c, rate: resolveStyle(def, [c.style], () => {}).speed }));
}

/**
 * A transition draws nothing on its first frame and nothing at its end, so a game's scene shows whole before and after
 * it. Judged at its exact first moment (age 0) and its last (2 ms of the game's time before it ends), with the theme's
 * frame rate set to smooth (Styling.fps 0) and every other part of the theme kept (its edges, ink and art pixels). A
 * stepped theme at its own rate draws the middle of each step (core/player.ts), so its first drawing shows the effect
 * half a step into its run: that is motion the core adds, not something the effect leaves behind, and it is not judged.
 */
async function cleanEnds(page, def) {
  const found = [];
  let runs = 0;
  let pixels = 0;
  let worst = 0;
  const cases = cleanCases(def);
  for (const c of cases) {
    const end = def.duration / c.rate - 0.002;
    for (const theme of THEMES) {
      for (const bg of ['dark', 'light']) {
        runs += 1;
        const v = { effect: def.id, theme: theme.id, bg, reduced: c.reduced === true, style: { ...c.style, fps: 0 } };
        const counts = await page.evaluate(([variant, times, cell, seen]) => {
          const r = window.__stage.pixels(variant, times, cell);
          return { size: r.width * r.height, drawn: r.frames.map((f) => {
            const b = atob(f.rgba);
            let n = 0;
            for (let i = 0; i < b.length; i += 4) {
              if (b.charCodeAt(i) >= seen || b.charCodeAt(i + 1) >= seen || b.charCodeAt(i + 2) >= seen || b.charCodeAt(i + 3) >= seen) n += 1;
            }
            return n;
          }) };
        }, [v, [0, end], CLEAN.cell, CLEAN.seen]);
        pixels = counts.size;
        const [first = 0, last = 0] = counts.drawn;
        worst = Math.max(worst, first, last);
        if (Math.max(first, last) > CLEAN.share * counts.size) found.push({ name: c.name, theme: theme.id, bg, first, last, end });
      }
    }
  }
  return { found, runs, pixels, worst, cases: cases.length };
}

/** Measure every effect in one browser page. Returns id -> { variantKey: Measured }, plus render times. */
// Visibility is judged at a fair scale: at least 24 pixels a unit, as in a game, in a cell of 128 to 384 px.
const cellOf = (def) => Math.min(384, Math.max(128, Math.round(def.extent * 2.16 * 24)));
// A whole-screen effect (a transition, a tint) is judged over the mid grey: over the near-black preview background a
// fade to black cannot be seen, which says nothing about a game's scene.
const darkOf = (def) => (describeEffect(def, THEMES[0]).kinds.every((k) => k === 'post') ? 'mid' : 'dark');

async function measureAll(defs, { software }) {
  const script = await bundle('tools/stage/stage.ts', { only: defs.map((d) => fileOfEffect(d.id)) });
  const { page, problems, close } = await openPage({ script, software });
  const out = {};
  try {
    await previewPaths(page);
    const gpu = await page.evaluate(() => window.__stage.gpu());
    for (const def of defs) {
      const cell = cellOf(def);
      const dark = darkOf(def);
      const jobs = [
        ...LOOK_VARIANTS.map((v) => ({ key: v.key, variant: { effect: def.id, theme: v.theme, bg: v.bg === 'dark' ? dark : v.bg }, cell })),
        { key: 'thumb', variant: { effect: def.id, theme: 'neon', bg: dark }, cell: 96 },
        { key: 'reduced', variant: { effect: def.id, theme: 'neon', bg: dark, reduced: true }, cell },
        // Flashes are counted at game scale on a 16:9 screen 24 units wide (tools/stage/flash.ts): neon over a dark and
        // a light background, and the stepped themes, whose held frames make changes more abrupt, over dark. The keys
        // are tools/lib/look.mjs FLASH_VARIANTS.
        { key: 'screen', variant: { effect: def.id, theme: 'neon', bg: 'dark' }, cell, screen: true },
        { key: 'screen-light', variant: { effect: def.id, theme: 'neon', bg: 'light' }, cell, screen: true },
        { key: 'screen-toon', variant: { effect: def.id, theme: 'toon', bg: 'dark' }, cell, screen: true },
        { key: 'screen-pixel', variant: { effect: def.id, theme: 'pixel', bg: 'dark' }, cell, screen: true },
        { key: 'screen-reduced', variant: { effect: def.id, theme: 'neon', bg: 'dark', reduced: true }, cell, screen: true },
      ];
      // One effect that cannot be drawn (a shader that does not compile, an exception in the page) fails its own
      // check and leaves the others to be measured.
      const before = problems.length;
      try {
        const m = {};
        for (const job of jobs) m[job.key] = await page.evaluate(([v, c, sc]) => window.__stage.measure(v, c, 60, sc), [job.variant, job.cell, job.screen === true]);
        const peakAt = m['neon-dark'].peakAt;
        const times = {};
        for (const density of [1, 0.5, 0.25]) {
          times[density] = await page.evaluate(([v, t]) => window.__stage.timing(v, t), [{ effect: def.id, theme: 'neon', bg: 'dark', density }, peakAt]);
        }
        // An effect with a warp is also played over a test picture with the scene image handed over: its warp
        // shader is compiled and drawn nowhere else in the gate.
        const warped = describeEffect(def, THEMES[0]).warps > 0 ? await page.evaluate((v) => window.__stage.warps(v), { effect: def.id, theme: 'neon' }) : null;
        // What it draws outside its declared square, which previews and sprite sheets would cut off.
        const screenOnly = describeEffect(def, THEMES[0]).kinds.every((k) => k === 'post');
        const spill = screenOnly ? null : await page.evaluate((v) => window.__stage.spill(v), { effect: def.id, theme: 'neon' });
        // Five plays 0.2 s apart with the run-time flash limiter on, as a game firing the same event quickly shows.
        const stack = await page.evaluate((v) => window.__stage.stacked(v), { effect: def.id, theme: 'neon', bg: 'dark' });
        // Recoloured twice, in neon over its background and in the flat toon theme over mid grey.
        // A transition leaves the screen clean at its first frame and at its end.
        const clean = def.timing === 'transition' ? await cleanEnds(page, def) : null;
        const recolours = [];
        for (const [theme, bg] of [['neon', dark], ['toon', 'mid']]) {
          recolours.push({ theme, ...(await page.evaluate(([v, a, b]) => window.__stage.recolour(v, a, b), [{ effect: def.id, theme, bg }, ...RECOLOURS])) });
        }
        // And given two sets of colour stops over life ([{ at, color }, ...]), unlike each other at every point.
        recolours.push({ theme: 'neon', stops: true, ...(await page.evaluate(([v, a, b]) => window.__stage.recolour(v, a, b), [{ effect: def.id, theme: 'neon', bg: dark }, ...STOPS])) });
        // Fades are drawn the way flat themes can draw them. Not for a whole-screen effect's fades, which stay smooth in
        // every theme. (Whether each colour of a list is seen is measured by measureMore, over dark and light.)
        const fades = screenOnly ? null : await flatFades(page, def);
        out[def.id] = { m, times, gpu, warped, spill, stack, recolours, clean, fades, problems: [...new Set(problems.slice(before))] };
      } catch (error) {
        const first = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
        out[def.id] = { failed: [first, ...new Set(problems.slice(before))].filter(Boolean) };
      }
    }
  } finally {
    await close();
  }
  return out;
}

/**
 * measureMore: `pages` beside measureAll's one, and `frames`, how many frames of each run it measures: at 8 to 60 a
 * second, so a long effect costs no more than a short one. A look near the visible line is measured again at 60 a
 * second (tools/lib/mixes.mjs doubtful), so the verdict is the one 60 a second gives.
 */
const MORE = { pages: 3, frames: 24 };

/**
 * The pictures of mix-holds and variants-visible (tools/lib/mixes.mjs), and the recolours of colours-all-seen and of
 * recolour-seen over light, in pages of their own that run while measureAll draws the rest. Each look is the measure
 * visible-everywhere reads (window.__stage.measure, the same scale and backgrounds), at MORE.frames a run.
 */
async function measureMore(defs, { software }) {
  const script = await bundle('tools/stage/stage.ts', { only: defs.map((d) => fileOfEffect(d.id)) });
  const out = {};
  const queue = [...defs];
  const lane = async () => {
    const { page, problems, close } = await openPage({ script, software });
    try {
      await previewPaths(page);
      for (let def = queue.shift(); def; def = queue.shift()) {
        const cell = cellOf(def);
        const dark = darkOf(def);
        const fps = Math.min(60, Math.max(8, Math.ceil(MORE.frames / cyclicSpan(def).total)));
        // The stage draws frame f at 0.004 + f / fps s: `run` keeps the frames inside a variant's own run. A look near
        // the visible line, or past it, is measured again at 60 a second, as visible-everywhere measures.
        const measured = (v, f) => page.evaluate(([v, c, f]) => {
          const m = window.__stage.measure(v, c, f, false);
          return { peakCoverage: m.peakCoverage, coverage: m.coverage };
        }, [v, cell, f]);
        const seen = async (v, run = Infinity) => {
          const kept = (r, f) => (Number.isFinite(run) ? Math.ceil((run - 0.004) * f) : r.coverage.length);
          const r = await measured(v, fps);
          if (fps >= 60 || !doubtful(r, kept(r, fps))) return seenOf(r, kept(r, fps));
          const again = await measured(v, 60);
          return seenOf(again, kept(again, 60));
        };
        const before = problems.length;
        try {
          const mixes = [];
          for (const job of mixJobs(def, dark)) mixes.push({ look: job.look, bg: job.bg, ...(await seen(job.variant)) });
          const variants = [];
          for (const job of variantJobs(def, dark)) variants.push({ name: job.name, key: job.key, theme: job.theme, bg: job.bg, ...(await seen(job.variant, job.run)) });
          // Each colour of a list, over its dark background and over light; and two recolours over light, per theme.
          const lists = { dark: await listReach(page, def, dark), light: await listReach(page, def, 'light') };
          const light = [];
          for (const theme of THEMES) light.push({ theme: theme.id, ...(await page.evaluate(([v, a, b]) => window.__stage.recolour(v, a, b), [{ effect: def.id, theme: theme.id, bg: 'light' }, ...RECOLOURS])) });
          out[def.id] = { mixes, variants, lists, light, fps, problems: [...new Set(problems.slice(before))] };
        } catch (error) {
          const first = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
          out[def.id] = { failed: [first, ...new Set(problems.slice(before))].filter(Boolean) };
        }
      }
    } finally {
      await close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(MORE.pages, defs.length) }, lane));
  return out;
}

/** The weaker of two levels: a check that fails at either level fails. */
const worse = (a, b) => (a === 'fail' || b === 'fail' ? 'fail' : 'warn');

/**
 * colours-all-seen, over dark and light: `lists` maps a backdrop to rows of { theme, second, third, ofTwo }. Over dark
 * a shortfall is judged at NEW_LOOK_LEVEL, over light at LIGHT_LEVEL.
 */
function coloursAllSeen(result, lists) {
  const names = { second: 'its second colour', third: 'its third colour', ofTwo: 'the second of two colours' };
  const keys = Object.keys(names);
  const weakest = (rows, key) => rows.reduce((w, r) => (r[key] < w[key] ? r : w), rows[0]);
  const shares = (rows, key) => rows.map((r) => `${(r[key] * 100).toFixed(0)}% in ${r.theme}`).join(', ');
  const short = (rows) => keys.filter((key) => weakest(rows, key)[key] < LIST.share);
  const over = { dark: '', light: 'over light, ' };
  result.numbers.listReach = Object.fromEntries(keys.map((key) => [key, Number(weakest(lists.dark, key)[key].toFixed(3))]));
  result.numbers.listReachLight = Object.fromEntries(keys.map((key) => [key, Number(weakest(lists.light, key)[key].toFixed(3))]));
  const lacking = ['dark', 'light'].filter((bg) => short(lists[bg]).length > 0);
  const ok = lacking.length === 0;
  const level = lacking.map((bg) => (bg === 'dark' ? NEW_LOOK_LEVEL : LIGHT_LEVEL)).reduce(worse, 'warn');
  result.checks.push({
    id: 'colours-all-seen', ok, level: ok ? 'pass' : level,
    detail: ok ? `given a list of colours, changing only ${keys.map((key) => `${names[key]} changes ${shares(lists.dark, key)}`).join('; ')} of its coloured light, and over light at least ${keys.map((key) => `${(weakest(lists.light, key)[key] * 100).toFixed(0)}%`).join(', ')} (needs ${LIST.share * 100}% in every theme, over dark and light)`
      : `given a list of colours, ${lacking.map((bg) => short(lists[bg]).map((key) => `${over[bg]}changing only ${names[key]} changes ${shares(lists[bg], key)} of its coloured light`).join('; ')).join('; ')} (needs ${LIST.share * 100}% in every theme, over dark and over light): a game's combination of colours collapses to fewer. Each colour of a list goes to the next role the effect paints, in the order main, secondary, accent, core: paint a real share of the effect with at least three of main, secondary, accent and core`,
  });
}

/** recolour-seen over light, in every theme: laid on the check measureAll made over dark and mid grey. */
function recolourSeenLight(result, light) {
  const check = result.checks.find((c) => c.id === 'recolour-seen');
  if (!check) return;
  const low = light.reduce((w, r) => (r.share < w.share ? r : w), light[0]);
  result.numbers.recolourSeenLight = Number(low.share.toFixed(3));
  const list = light.map((r) => `${(r.share * 100).toFixed(0)}% in ${r.theme}`).join(', ');
  if (low.share >= LIMITS.recolour) {
    check.detail += `; over light ${list}`;
    return;
  }
  check.ok = false;
  check.level = check.level === 'pass' ? LIGHT_LEVEL : worse(check.level, LIGHT_LEVEL);
  check.detail += `; over light only ${list} changes colour (needs ${LIMITS.recolour * 100}%): over a light background a layer is drawn in a colour no recolour reaches`;
}

/**
 * The checks measured by measureMore for one effect: mix-holds (with the frame-data half behave left in
 * numbers.mixOffline), variants-visible, colours-all-seen and recolour-seen over light. `got` is absent when pictures
 * were not measured.
 */
function moreChecks(def, result, got) {
  const trouble = got?.failed ?? got?.problems ?? [];
  const drawn = got && !got.failed ? got : null;
  const named = LOOK_VARIANTS.map((v) => result.numbers[`coverage.${v.key}`]).filter((n) => typeof n === 'number');
  const mix = mixVerdict(def, result.numbers.mixOffline ?? null, drawn ? drawn.mixes : null, named.length > 0 ? Math.min(...named) : undefined);
  delete result.numbers.mixOffline;
  result.numbers.mixHolds = mix.numbers;
  const said = trouble.length > 0 ? `; the browser reported: ${trouble.slice(0, 3).join(' | ').slice(0, 400)}` : '';
  const ok = mix.ok && trouble.length === 0;
  result.checks.push({ id: 'mix-holds', ok, level: ok ? 'pass' : NEW_LOOK_LEVEL, detail: `${mix.detail}${said}` });
  if (!drawn) return;
  const seen = variantsVerdict(def, drawn.variants);
  result.numbers.variantsSeen = seen.numbers;
  result.checks.push({ id: 'variants-visible', ok: seen.ok, level: seen.ok ? 'pass' : NEW_LOOK_LEVEL, detail: seen.detail });
  coloursAllSeen(result, drawn.lists);
  recolourSeenLight(result, drawn.light);
}

export async function checkEffects(ids, { look = true, software = false } = {}) {
  const results = [];
  const defs = [];
  for (const id of ids) {
    const { result, def } = await checkOffline(id);
    results.push(result);
    if (def) defs.push(def);
  }
  const measuring = look && defs.length > 0 ? measureAll(defs, { software }) : null;
  const more = look && defs.length > 0 ? measureMore(defs, { software }) : null;
  // Leave cores for the browser and the rest of the machine.
  await pool(defs, Math.max(1, Math.min(6, availableParallelism() - 2)), async (def) => {
    const result = results.find((r) => r.id === def.id);
    const b = await behaveInWorker(result.file);
    result.checks.push(...b.checks);
    Object.assign(result.numbers, b.numbers);
  });
  if (measuring) {
    const measured = await measuring;
    const stored = readSignatures();
    const drawn = defs.filter((d) => !measured[d.id].failed);
    // Encoded the same way as the records, so effects checked in one run are compared with each other too.
    const fresh = Object.fromEntries(drawn.map((d) => [d.id, encodeSignature(measured[d.id].m['neon-dark'].signature, measured[d.id].m['neon-dark'].motion)]));
    const known = { ...stored, ...fresh };
    // An effect whose gate record is current has passed as it stands. A new copy of it checked in the same run is
    // the copy, so the settled effect is compared only with records and with other settled effects; a new or
    // changed effect is compared with everything.
    const settled = new Set(drawn.filter((d) => recordProblem(d.id, results.find((r) => r.id === d.id)?.files) === '').map((d) => d.id));
    const settledKnown = { ...stored, ...Object.fromEntries(Object.entries(fresh).filter(([id]) => settled.has(id))) };
    for (const def of defs) {
      const result = results.find((r) => r.id === def.id);
      const { m, times, gpu, failed, problems, warped, spill, stack, recolours, clean, fades } = measured[def.id];
      if (failed) {
        result.checks.push({ id: 'draws-in-browser', ok: false, level: 'fail', detail: `could not be drawn: ${failed.slice(0, 3).join(' | ').slice(0, 600)}` });
        continue;
      }
      result.checks.push({ id: 'draws-in-browser', ok: problems.length === 0, level: problems.length === 0 ? 'pass' : 'fail', detail: problems.length === 0 ? 'no shader, WebGL or page errors' : `the browser reported: ${problems.slice(0, 3).join(' | ').slice(0, 600)}` });
      if (spill) {
        // The picture shows only what lands on the canvas; `far` is what the frame data puts off it altogether.
        const near = spill.outside <= LIMITS.spill;
        const ok = near && spill.far <= LIMITS.spill;
        result.numbers.spill = spill.outside;
        result.numbers.spillFar = spill.far;
        result.numbers.quadEdge = { value: spill.clipped, shape: spill.clippedShape, at: spill.clippedAt };
        const where = def.center ? `extent ${def.extent} around (${def.center.join(', ')})` : `extent ${def.extent}`;
        const farText = `${(spill.far * 100).toFixed(2)}% of its particles and shapes lie off the picture altogether`;
        result.checks.push({
          id: 'in-frame', ok, level: ok ? 'pass' : 'fail',
          detail: ok ? `${(spill.outside * 100).toFixed(3)}% of what it draws falls outside its declared square (${where}; limit ${LIMITS.spill * 100}%); ${farText}`
            : !near ? `${(spill.outside * 100).toFixed(2)}% of what it draws falls outside its declared square (${where}), most at ${spill.worstAt}s (${(spill.worst * 100).toFixed(1)}% of that frame): previews and sprite sheets cut it off. Raise extent, or move center (limit ${LIMITS.spill * 100}%); ${farText}`
              : `${farText} (most at ${spill.farAt}s), far outside its declared square (${where}): previews and sprite sheets cut it off (limit ${LIMITS.spill * 100}%)`,
        });
      }
      if (spill) {
        // Each shape drawn alone: just inside the border of its own quad it must have faded to nothing, or the quad
        // cuts it off in a hard straight edge (a glow whose radius is larger than its size, a ring too wide).
        const ok = spill.clipped <= LIMITS.quadEdge;
        result.checks.push({
          id: 'quad-clipped', ok, level: ok ? 'pass' : 'fail',
          detail: ok ? (spill.clippedShape ? `every shape has faded at the edge of its own quad: at most ${(spill.clipped * 100).toFixed(1)}% brightness change there (${spill.clippedShape}; limit ${LIMITS.quadEdge * 100}%)` : 'no shape draws anything at the edge of its own quad')
            : `the ${spill.clippedShape} shape is cut off by the edge of its own quad at ${spill.clippedAt}s: ${(spill.clipped * 100).toFixed(1)}% brightness change on the border (limit ${LIMITS.quadEdge * 100}%). Give it a larger size, or a smaller radius or width inside the quad`,
        });
      }
      if (recolours) {
        // The picture itself must change colour: a shape whose GLSL ignores its colours passes the frame-data check.
        const low = recolours.reduce((w, r) => (r.share < w.share ? r : w), recolours[0]);
        const ok = low.share >= LIMITS.recolour;
        result.numbers.recolourSeen = Number(low.share.toFixed(3));
        result.checks.push({
          id: 'recolour-seen', ok, level: ok ? 'pass' : 'fail',
          detail: `recoloured ${RECOLOURS.join(' and then ')}, and given two sets of colour stops, ${recolours.map((r) => `${(r.share * 100).toFixed(0)}% of its drawn light in ${r.theme}${r.stops ? ' with the stops' : ''}`).join(', ')} changes colour on screen (needs ${LIMITS.recolour * 100}%)${ok ? '' : ': some layer is drawn in a fixed colour; paint it with roles, and in shapes use c0, c1 and c2, never colours written in the GLSL'}`,
        });
      }
      if (stack) {
        const n = Math.max(stack.general.transitions, stack.red.transitions);
        const ok = n <= FLASH.transitions;
        result.numbers.stackedTransitions = n;
        result.checks.push({
          id: 'flash-stacked', ok, level: ok ? 'pass' : 'warn',
          detail: ok ? `five plays 0.2 s apart, with the run-time flash limiter on: at most ${n} transition(s) in one spot in one second (WCAG limit ${FLASH.transitions})`
            : `five plays 0.2 s apart, with the run-time flash limiter on, make ${n} transitions (${n / 2} flashes) in one spot in one second, past WCAG's ${FLASH.transitions}: the limiter holds only marked flashes, so make the brightest layer a marked flash (fx.post with flash: true)`,
        });
      }
      if (fades) {
        const warned = fades.filter((r) => r.warns);
        result.numbers.flatFades = Object.fromEntries(fades.map((r) => [`${r.theme}-${r.bg}`, Number(r.share.toFixed(3))]));
        result.checks.push({
          id: 'flat-fades', ok: warned.length === 0, level: warned.length === 0 ? 'pass' : NEW_LOOK_LEVEL,
          detail: warned.length === 0 ? `in the flat themes, half-transparent ghosts and checker dither are at most ${(Math.max(...fades.map((r) => r.share)) * 100).toFixed(1)}% of what it draws over its play (limit ${FADES.share * 100}%), and never over ${FADES.moment * 100}% for ${FADES.run} drawings in a row: ${fades.map(fadeLine).join('; ')}`
            : `in a flat theme (no see-through paint) it fades by alpha: ${warned.map(fadeLine).join('; ')} (limit ${FADES.share * 100}% over the play, or ${FADES.moment * 100}% for ${FADES.run} drawings in a row). There a fade shows as a grey ghost, or in pixel art as a checker ring: let what ends shrink, thin or close (a ring's width, a particle's size) instead of fading`,
        });
      }
      if (clean) {
        const limit = Math.floor(CLEAN.share * clean.pixels);
        const ok = clean.found.length === 0;
        // Grouped by the way it was played: how much it leaves at each end, at most, and in how many of the looks.
        const byCase = new Map();
        for (const f of clean.found) {
          const g = byCase.get(f.name) ?? { name: f.name, looks: [], first: 0, last: 0 };
          g.looks.push(`${f.theme} on ${f.bg}`);
          g.first = Math.max(g.first, f.first);
          g.last = Math.max(g.last, f.last);
          byCase.set(f.name, g);
        }
        const ends = (g) => [g.first > limit ? `up to ${g.first} pixels on its first frame` : '', g.last > limit ? `up to ${g.last} at its end` : ''].filter(Boolean).join(' and ');
        const where = (g) => `${g.name}: ${ends(g)}, in ${g.looks.length === THEMES.length * 2 ? 'every theme on dark and light' : g.looks.join(', ')}`;
        const cases = [...byCase.values()];
        result.numbers.endsDrawn = clean.worst;
        result.checks.push({
          id: 'transition-clean', ok, level: ok ? 'pass' : 'fail',
          detail: ok ? `at its exact first and last moments it draws at most ${clean.worst} of ${clean.pixels} pixels (limit ${limit}) in ${clean.cases} ways of playing it (plain, reduced, each variant, each parameter's ends, ${CLEAN.takes.length} takes) x ${THEMES.length} themes x dark and light`
            : `played ${cases.length} of ${clean.cases} ways, it leaves more than ${limit} of ${clean.pixels} pixels on the screen at its first frame or its end: ${cases.slice(0, 8).map(where).join('; ')}${cases.length > 8 ? `; and ${cases.length - 8} more` : ''}. A transition must show the whole scene before it starts and after it ends`,
        });
      }
      if (warped) {
        const peak = Math.max(...warped.moved);
        const most = Math.max(...warped.redrawn);
        const cyclic = def.timing !== 'once' && def.timing !== 'transition';
        // Lingering is judged by what still moves at the end: a warp can redraw a large area with no visible bend.
        const lingers = !cyclic && (warped.moved.at(-1) ?? 0) > 0.002;
        const ok = peak >= 0.003 && !lingers;
        result.numbers.warp = { moved: peak, redrawn: most };
        result.checks.push({
          id: 'warp-draws', ok, level: ok ? 'pass' : 'fail',
          detail: peak < 0.003 ? `given a scene image, its warp moved at most ${(peak * 100).toFixed(2)}% of the picture: too little to see (it redrew ${(most * 100).toFixed(1)}%)`
            : lingers ? `its warp still moves ${((warped.moved.at(-1) ?? 0) * 100).toFixed(1)}% of the picture at the end: fade alpha to 0`
              : `given a scene image, its warp moves up to ${(peak * 100).toFixed(1)}% of the picture and is gone by the end`,
        });
      }
      const l = lookChecks(def, m, settled.has(def.id) ? settledKnown : known);
      result.checks.push(...l.checks);
      Object.assign(result.numbers, l.numbers);
      result.numbers.gpu = gpu;
      result.numbers.gpuMs = { full: times[1].ms, half: times[0.5].ms, quarter: times[0.25].ms };
      result.numbers.drawCalls = times[1].calls;
      const slow = !software && times[1].ms > LIMITS.gpuMs;
      result.checks.push({ id: 'render-time', ok: !slow, level: slow ? 'fail' : 'pass', detail: `${times[1].ms} ms to draw its busiest frame at 512 px (${times[1].calls} draw calls, ${times[1].marks} particles); ${times[0.5].ms} ms at half density, ${times[0.25].ms} ms at a quarter${software ? ' (software rendering: no budget applied)' : ` (budget ${LIMITS.gpuMs} ms)`}` });
    }
  }
  const extra = more ? await more : {};
  for (const def of defs) moreChecks(def, results.find((r) => r.id === def.id), extra[def.id]);
  for (const result of results) {
    result.pass = result.checks.every((c) => c.level !== 'fail');
    result.failed = result.checks.filter((c) => c.level === 'fail').map((c) => c.id);
    result.warned = result.checks.filter((c) => c.level === 'warn').map((c) => c.id);
    result.looked = look;
  }
  return results;
}

function writeReports(results) {
  const dir = join(ROOT, '.preview', 'check');
  mkdirSync(dir, { recursive: true });
  for (const r of results) writeFileSync(join(dir, `${r.id}.json`), `${JSON.stringify(r, null, 2)}\n`);
}

/**
 * Keep registry/gate in step with a run that measured pictures. A pass writes the record; a fail removes it. A
 * record is rewritten only when something that matters changed, so running the gate on another machine, where
 * pixels differ slightly, does not touch files in git.
 */
/**
 * The last commit that changed core/, with '+changes' when core/ had uncommitted changes, or null without git. Kept in
 * a record as information only: a record stays current across core changes by design (the source hashes cover only
 * the effect and its shapes), so this says which core the record was written on. A record is not rewritten for a
 * new core alone, so a record left as it was keeps the core it was written on.
 */
function coreCommit() {
  try {
    const run = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const commit = run(['log', '-1', '--format=%h', '--', 'core']);
    return commit === '' ? null : `${commit}${run(['status', '--porcelain', '--', 'core']) === '' ? '' : '+changes'}`;
  } catch {
    return null;
  }
}

function writeRecords(results) {
  const core = coreCommit();
  for (const r of results) {
    if (!r.looked) continue;
    if (!r.pass || !r.numbers.signature) {
      rmSync(gatePath(r.id), { force: true });
      continue;
    }
    const n = r.numbers;
    const record = {
      id: r.id, gate: GATE_VERSION, pass: true, looked: true,
      source: sourceHashes(r.files),
      // Information only, left out of the comparison below: a new core commit alone does not rewrite a record.
      core,
      warned: r.warned,
      numbers: {
        particles: n.peakMarks, particlesAtMax: n.peakMarksAtMax, ribbonVertices: n.peakVerts, drawCalls: n.drawCalls,
        reachMax: n.reachMax,
        layers: n.layers, kinds: n.kinds, sounds: [...new Set((n.sounds ?? []).map((e) => e.name))],
        // The named parts a game can restyle (Styling.parts), for the registry, `vfx info` and llms.txt.
        parts: n.parts ?? [],
        // Its named variants (Styling.variant), and how far each draws, for previews and sheets of each one.
        variants: n.variants ?? [],
        variantReach: n.variantReach ?? {},
        closest: n.closest ?? null,
      },
      signature: n.signature,
    };
    const old = readRecord(r.id);
    // The nearest effect counts when it is another effect or a clearly different likeness; pixel noise between
    // machines (well under a point) does not rewrite the file.
    const near = (a, b) => (a?.id ?? '') === (b?.id ?? '') && Math.abs((a?.similarity ?? 0) - (b?.similarity ?? 0)) < 0.01;
    const same = old && old.gate === record.gate && JSON.stringify(old.source) === JSON.stringify(record.source)
      && JSON.stringify(old.warned) === JSON.stringify(record.warned) && similarity(old.signature, record.signature) > 0.999
      && near(old.numbers?.closest, record.numbers.closest)
      && JSON.stringify({ ...old.numbers, closest: null }) === JSON.stringify({ ...record.numbers, closest: null });
    if (same) continue;
    mkdirSync(GATE_DIR, { recursive: true });
    writeFileSync(gatePath(r.id), `${JSON.stringify(record, null, 2)}\n`);
  }
}

/**
 * The three passed effects whose pictures are nearest this one's, for a reviewer. Uses the effect's own gate record
 * when it is current, and otherwise draws the effect once in the browser. Reads records; writes nothing.
 */
export async function nearest(id, { software = false } = {}) {
  let signature = '';
  let from = 'its gate record';
  const problem = recordProblem(id);
  if (problem === '') signature = readRecord(id)?.signature ?? '';
  else {
    const { default: def } = await import(pathToFileURL(join(ROOT, fileOfEffect(id))).href);
    const got = (await measureAll([def], { software }))[id];
    if (!got || got.failed) throw new Error(`${id} could not be drawn: ${(got?.failed ?? []).join(' | ')}`);
    signature = encodeSignature(got.m['neon-dark'].signature, got.m['neon-dark'].motion);
    from = `a fresh drawing (its record: ${problem})`;
  }
  const list = Object.entries(readSignatures())
    .filter(([other]) => other !== id)
    .map(([other, s]) => ({ id: other, similarity: Number(similarity(signature, s).toFixed(3)) }))
    .sort((a, b) => b.similarity - a.similarity);
  return { id, from, nearest: list.slice(0, 3) };
}

function print(results) {
  for (const r of results) {
    const fails = r.checks.filter((c) => c.level === 'fail');
    const warns = r.checks.filter((c) => c.level === 'warn');
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.checks.length - fails.length - warns.length}/${r.checks.length} checks${r.looked ? '' : ' (picture not measured)'}`);
    for (const c of fails) console.log(`  FAIL  ${c.id}: ${c.detail}`);
    for (const c of warns) console.log(`  warn  ${c.id}: ${c.detail}`);
    for (const c of r.checks) if (c.level === 'note') console.log(`  note  ${c.id}: ${c.detail}`);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(failed === 0 ? `\n${results.length} effect(s) pass the gate.` : `\n${failed} of ${results.length} effect(s) fail the gate.`);
}

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  if (args.closest !== undefined) {
    const id = typeof args.closest === 'string' ? args.closest : '';
    if (!id || !existsSync(join(ROOT, fileOfEffect(id)))) {
      console.error(id ? `No file ${fileOfEffect(id)} for effect "${id}".` : 'Usage: node tools/check.mjs --closest <effect id>');
      process.exit(2);
    }
    const near = await nearest(id, { software: args.software === true });
    if (args.json) console.log(JSON.stringify(near, null, 2));
    else {
      console.log(`Nearest to ${id}, from ${near.from}:`);
      for (const n of near.nearest) console.log(`  ${(n.similarity * 100).toFixed(1).padStart(5)}%  ${n.id}`);
      if (near.nearest.length === 0) console.log('  no other effect has a gate record yet');
      console.log(`(a copy is ${LIMITS.duplicate * 100}% or more; ${LIMITS.similar * 100}% or more warns as not distinct)`);
    }
    process.exit(0);
  }
  const ids = args.all ? effectFiles().map((f) => f.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.')) : args._;
  if (ids.length === 0) {
    console.error('Usage: node tools/check.mjs <effect id>... | --all  [--no-look] [--software] [--json] [--verify]   or   --closest <effect id>');
    process.exit(2);
  }
  for (const id of ids) {
    if (!existsSync(join(ROOT, fileOfEffect(id)))) {
      console.error(`No file ${fileOfEffect(id)} for effect "${id}".`);
      process.exit(2);
    }
  }
  const results = await checkEffects(ids, { look: args['no-look'] !== true, software: args.software === true });
  if (args.verify) {
    // CI: the checks that can run here must pass, and the committed record must be for this exact source.
    for (const r of results) {
      const problem = recordProblem(r.id, r.files);
      r.checks.push({ id: 'gate-record', ok: problem === '', level: problem === '' ? 'pass' : 'fail', detail: problem === '' ? 'passed the full gate as it stands' : problem });
      r.pass = r.pass && problem === '';
    }
  } else writeRecords(results);
  writeReports(results);
  if (args.json) console.log(JSON.stringify(results, null, 2));
  else print(results);
  process.exit(results.every((r) => r.pass) ? 0 : 1);
}
