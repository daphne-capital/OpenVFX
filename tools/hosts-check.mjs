#!/usr/bin/env node
// Proves that the effect files run, with no per-host edits, in games built with engines OpenVFX did not write: a
// plain three.js app (3D and 2D), a Canvas 2D page, Phaser 4 and Phaser 3, and PixiJS 8; and that hosts/overlay.ts
// works on a plain web page with no game (the 'page' case).
//   node tools/hosts-check.mjs                         every host
//   node tools/hosts-check.mjs --only phaser,pixi      some hosts: canvas2d, three, phaser, pixi, page (or an id: phaser3)
//   --software     SwiftShader instead of the GPU, as CI machines have
//   --quick        one theme and one moment per effect, for iterating
//   --build-only   build the example pages into .preview/hosts/<name>/ and stop (open index.html there to play)
// For each host, in headless Chrome: the effects match the reference host (hosts/canvas.ts) pixel for pixel within a
// stated tolerance, land where the game put them through camera scroll, zoom, resize, CSS stretching and device pixel
// ratio 1 and 2, draw above the game's sprites, fire sound, soundStop, feel and signal at the right times, play chains
// and groups (sequence, compose), restyle while playing, follow a moving point, land on a floor and keep to a clip
// area in the game's own coordinates, honour reduced motion, print no warnings, leave no WebGL errors and leave the
// game's own drawing untouched.
// Writes .preview/hosts/report.json and contact sheets .preview/hosts/<host>-sheet.png. Exits 1 on any failure.
import { writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { openPage } from './lib/browser.mjs';
import { ROOT } from './lib/effects.mjs';
import { OUT, TARGETS, buildAll } from './lib/hosts-build.mjs';
import {
  SPREAD, THEME_IDS, TOLERANCE, callbacks, differs, drawOrder, judgePlacement, moments, pixels, placement, screenPoint,
  sensitivity, soundAndInput, stateLeak, stopAtOf, toleranceOf, VIEW, cameraTwoWays, TWO_WAYS_CAMERA, TWO_WAYS_TOLERANCE,
  customised,
} from './lib/hosts-checks.mjs';
import { effectDef } from './lib/hosts-expect.mjs';
import { pageChecks } from './lib/hosts-page.mjs';
import { Game, Reference, newContext } from './lib/hosts-session.mjs';
import { parseArgs } from './render.mjs';

const DRIVER_NOTE = /GL Driver Message \([^,]*, Performance,/;
const DPR2_EFFECTS = ['impact.hit-spark', 'pickup.coin', 'heal.aura', 'transition.iris'];
const REDUCED_EFFECTS = ['explosion.blast', 'transition.iris', 'lightning.strike'];

const args = parseArgs(process.argv.slice(2));
const groups = args.only ? String(args.only).split(',') : null;
const targets = TARGETS.filter((t) => !groups || groups.includes(t.group) || groups.includes(t.id));
// 'page': hosts/overlay.ts on a plain web page (no game), at device pixel ratio 1 and 2.
const withPage = !groups || groups.includes('page');
if (targets.length === 0 && !withPage) {
  console.error(`Nothing to check for --only ${args.only}. Hosts: canvas2d, three, phaser, pixi, page.`);
  process.exit(2);
}
const quick = args.quick === true;
const themes = quick ? ['neon'] : THEME_IDS;
const rel = (p) => relative(ROOT, p).replaceAll('\\', '/');

const built = await buildAll(targets, { withPage });
for (const b of built) console.log(`built ${b.id}: ${b.files.map(rel).join(', ')}${b.warnings.length ? ` (${b.warnings.length} warnings: ${b.warnings.join('; ')})` : ''}`);
if (args['build-only']) process.exit(0);

const { page: first, close } = await openPage({ software: args.software === true });
const browser = first.context().browser();
const report = {
  date: new Date().toISOString(), software: args.software === true, quick, browser: browser.version(), view: VIEW,
  tolerance: TOLERANCE, effects: SPREAD, themes, targets: {},
};
const summary = [];
let failed = false;

const pct = (x) => +(x * 100).toFixed(3);
const verdict = (ok) => (ok ? 'pass' : 'FAIL');

async function checkTarget(target, ctx) {
  const three3d = target.kind === '3d';
  const out = { engine: null, kind: target.kind, overlay: target.overlay, tolerance: toleranceOf(target), pixels: [], callbacks: [], gl: [], messages: [] };
  const sheet = [];
  const finish = async (game) => {
    out.gl.push(await game.glErrors());
    out.messages.push(...game.messages);
    await game.close();
  };

  // 1. Every theme: pixels against the reference, then callbacks. The first theme also runs the one-off checks.
  for (const theme of themes) {
    const game = await Game.open(ctx.one, target, { theme, scene: 'plain' });
    out.engine ??= (await game.call('info')).engine;
    if (!three3d) {
      const rows = await pixels(game, ctx.ref1, { theme, effects: SPREAD, quick });
      out.pixels.push(...rows);
      for (const r of rows) sheet.push({ label: `${r.effect} · ${theme}`, keys: r.keys });
    }
    out.callbacks.push(...await callbacks(game, { theme, effects: SPREAD }));
    if (theme === themes[0]) {
      if (!three3d) out.sensitivity = await sensitivity(game, ctx.ref1, { theme });
      // Chains, groups, live restyles, follow(), floors and clip areas through the player the host hands the game.
      out.customised = await customised(game, ctx.ref1, { theme, sheet });
      // The Canvas 2D bridge sees the camera through transformFrame: it must equal the camera in the projection.
      if (target.id === 'canvas2d') {
        const o = (await game.call('info')).options;
        out.cameraTwoWays = await cameraTwoWays(ctx.ref1, { themes, effects: SPREAD, quick, unit: o.unit, groundSquash: o.groundSquash });
      }
      const placed = await placement(game, ctx.ref1);
      out.placementRows = placed.rows;
      out.placement = judgePlacement(placed.rows, placed.rows[0], { three3d });
      out.drawOrder = await drawOrder(game, ctx.ref1);
      out.soundInput = await soundAndInput(game);
    }
    await finish(game);
  }
  const png = await ctx.ref1.run('sheet', { title: `${target.id} · ${out.engine} · ${SPREAD.length} effects x ${themes.join(', ')}`, rows: sheet });
  if (png) {
    out.sheet = rel(join(OUT, `${target.id}-sheet.png`));
    writeFileSync(join(OUT, `${target.id}-sheet.png`), Buffer.from(png.split(',')[1], 'base64'));
  }
  await ctx.ref1.run('clear');

  // 2. Device pixel ratio 2: pixels for a few effects in two themes, and placement judged against the ratio-1 base.
  out.dpr2 = { pixels: [], placement: [] };
  const sheet2 = [];
  // Placement at ratio 2 runs in the first theme, the one the ratio-1 base was measured in: themes draw the spark differently.
  for (const theme of [...new Set([themes[0], 'pixel'])]) {
    const game = await Game.open(ctx.two, target, { theme, scene: 'plain' });
    if (!three3d) {
      const rows = await pixels(game, ctx.ref2, { theme, effects: DPR2_EFFECTS, quick: true, tag: 'dpr2' });
      out.dpr2.pixels.push(...rows);
      for (const r of rows) sheet2.push({ label: `${r.effect} · ${theme} · ratio 2`, keys: r.keys });
    }
    if (theme === themes[0]) {
      const placed = await placement(game, ctx.ref2, { only: ['base', three3d ? 'zoom 1.4' : 'scroll+zoom 0.75', 'resize 520x360'] });
      out.dpr2.placementRows = placed.rows;
      out.dpr2.placement = judgePlacement(placed.rows, out.placementRows[0], { ratio: 2, baseRatio: 1, three3d });
    }
    await finish(game);
  }
  if (sheet2.length > 0) {
    const p2 = await ctx.ref2.run('sheet', { title: `${target.id} · device pixel ratio 2`, rows: sheet2 });
    writeFileSync(join(OUT, `${target.id}-dpr2.png`), Buffer.from(p2.split(',')[1], 'base64'));
    out.sheetDpr2 = rel(join(OUT, `${target.id}-dpr2.png`));
  }
  await ctx.ref2.run('clear');

  // 3. prefers-reduced-motion: reduce. The game must pass it on; the pictures must be the reduced ones.
  {
    const game = await Game.open(ctx.reduced, target, { theme: 'neon', scene: 'plain' });
    const info = await game.call('info');
    out.reduced = { gameSawPreference: info.reduced, pixels: [], guards: [], callbacks: [] };
    const sheetR = [];
    if (!three3d) {
      out.reduced.pixels = await pixels(game, ctx.refR, { theme: 'neon', effects: REDUCED_EFFECTS, quick, reduced: true, tag: 'reduced' });
      for (const r of out.reduced.pixels) sheetR.push({ label: `${r.effect} · reduced`, keys: r.keys });
      for (const id of REDUCED_EFFECTS) {
        const def = effectDef(id);
        const p = screenPoint(def, info.options.unit);
        // The guard: the reduced picture must differ from the full one at some moment, or matching it proves nothing.
        // Not at every moment: the iris, for one, is fully covered in both versions halfway through.
        let best = { t: 0, over16: -1 };
        for (const t of moments(def)) {
          const d = await differs(ctx.refR, { effect: id, theme: 'neon', seed: 1, text: '+25', x: p.x, y: p.y, unit: info.options.unit, groundSquash: info.options.groundSquash, t, stopAt: stopAtOf(def), width: VIEW.width, height: VIEW.height });
          if (d.over16 > best.over16) best = { t, over16: d.over16 };
        }
        out.reduced.guards.push({ effect: id, mostDifferentAt: best.t, reducedVsFullOver16Pct: pct(best.over16), ok: best.over16 > 0.001 });
      }
    }
    out.reduced.callbacks = await callbacks(game, { theme: 'neon', effects: REDUCED_EFFECTS });
    out.reduced.ok = info.reduced === true && out.reduced.pixels.every((r) => r.ok) && out.reduced.guards.every((g) => g.ok) && out.reduced.callbacks.every((c) => c.ok);
    if (sheetR.length > 0) {
      const pr = await ctx.refR.run('sheet', { title: `${target.id} · prefers-reduced-motion: reduce`, rows: sheetR });
      writeFileSync(join(OUT, `${target.id}-reduced.png`), Buffer.from(pr.split(',')[1], 'base64'));
      out.sheetReduced = rel(join(OUT, `${target.id}-reduced.png`));
    }
    await ctx.refR.run('clear');
    await finish(game);
  }

  // 4. The game's own drawing with and without an idle host, and after effects have come and gone.
  out.leak = await stateLeak((q) => Game.open(ctx.one, target, { theme: 'neon', ...q }), ctx.ref1);
  out.gl.push(out.leak.gl);
  out.messages.push(...out.leak.messages);
  delete out.leak.messages;

  const glErrors = out.gl.flatMap((g) => g.errors);
  out.checks = {
    pixels: three3d ? 'n/a (perspective: see three-flat)' : out.pixels.every((r) => r.ok),
    'pixel test can fail': three3d ? 'n/a' : out.sensitivity.ok,
    ...(out.cameraTwoWays ? { 'camera via frame = in projection': out.cameraTwoWays.every((r) => r.ok) } : {}),
    placement: out.placement.every((r) => r.ok),
    'placement ratio 2': out.dpr2.placement.every((r) => r.ok),
    'pixels ratio 2': three3d ? 'n/a' : out.dpr2.pixels.every((r) => r.ok),
    'draw order': out.drawOrder.ok,
    callbacks: out.callbacks.every((r) => r.ok),
    'chains, restyle, follow, floor, clip': out.customised.every((r) => r.ok),
    'loop sound stops': out.soundInput.sound.ok,
    'input reaches game': out.soundInput.input.ok,
    'reduced motion': out.reduced.ok,
    'state leak': out.leak.ok,
    // Chrome's GL driver performance hints (SwiftShader prints "GPU stall due to ReadPixels" on the first screenshot of
    // a run, with OpenVFX absent too) are listed apart and do not fail the check; every other warning or error does.
    'console clean': out.messages.filter((m) => !DRIVER_NOTE.test(m)).length === 0,
    'no WebGL errors': glErrors.length === 0,
  };
  out.ok = Object.values(out.checks).every((v) => v === true || typeof v === 'string');
  return out;
}

function print(target, r) {
  console.log(`\n=== ${target.id}: ${r.engine} (${target.overlay ? 'overlay canvas' : target.id.startsWith('three') ? 'meshes in the game scene' : 'drawn into the game context'})`);
  if (r.pixels.length > 0) {
    console.log(`Pixels vs reference, worst moment per effect and theme (pass: mean abs diff <= ${r.tolerance.mad}, >16 <= ${pct(r.tolerance.over16)}%: ${r.tolerance.why})`);
    console.table(r.pixels.map((p) => ({ effect: p.effect, theme: p.theme, worstAt: p.t, mad: +p.mad.toFixed(3), over16Pct: pct(p.over16), maxDiff: p.max, ok: p.ok })));
    console.log('Control: the comparison passes the matching picture and fails near misses');
    console.table(r.sensitivity.rows);
  }
  if (r.cameraTwoWays) {
    console.log(`Camera ${JSON.stringify(TWO_WAYS_CAMERA)} through the frame (transformFrame) vs in the projection, same renderer (pass: mean <= ${TWO_WAYS_TOLERANCE.mad}, >16 <= ${pct(TWO_WAYS_TOLERANCE.over16)}%)`);
    console.table(r.cameraTwoWays);
  }
  if (r.dpr2.pixels.length > 0) console.table(r.dpr2.pixels.map((p) => ({ ratio2: p.effect, theme: p.theme, at: p.t, mad: +p.mad.toFixed(3), over16Pct: pct(p.over16), ok: p.ok })));
  console.log('Placement (marker drawn by the engine vs effect drawn by OpenVFX):');
  console.table([...r.placement, ...r.dpr2.placement]);
  console.log('Callbacks (game record vs the core run in Node with the same steps):');
  console.table([...r.callbacks, ...r.reduced.callbacks].map((c) => ({ effect: c.effect, theme: c.theme, reduced: c.reduced, calls: c.names, gameShake: c.shake, hitstop: c.hitstop, ok: c.ok, problem: c.problems[0] ?? '' })));
  console.log('Chains, groups, restyles, follow, floor and clip (game vs the reference running the same script; each guard: share of the reference picture that changes without the feature):');
  console.table(r.customised.map((c) => ({ case: c.case, mad: c.picture.mad ?? c.picture, over16Pct: c.picture.over16Pct ?? '-', reports: c.reports, after: c.after, guards: c.guards, ok: c.ok, problem: c.problems[0] ?? '' })));
  console.log('Draw order:', JSON.stringify(r.drawOrder));
  console.log('Sound and input:', JSON.stringify(r.soundInput));
  if (r.reduced.pixels.length > 0) console.table(r.reduced.pixels.map((p) => ({ reduced: p.effect, worstAt: p.t, mad: +p.mad.toFixed(3), over16Pct: pct(p.over16), ok: p.ok })));
  if (r.reduced.guards.length > 0) console.table(r.reduced.guards);
  console.log('Reduced motion: game saw the preference =', r.reduced.gameSawPreference);
  console.log('State leak:', JSON.stringify({ idle: r.leak.idle, afterEffects: r.leak.afterEffects, effectsWereVisible: r.leak.effectsWereVisible }));
  console.log('WebGL:', JSON.stringify(r.gl));
  const notes = r.messages.filter((m) => DRIVER_NOTE.test(m));
  const real = r.messages.filter((m) => !DRIVER_NOTE.test(m));
  if (real.length > 0) console.log(`Console (${real.length}):\n  ${[...new Set(real)].join('\n  ')}`);
  if (notes.length > 0) console.log(`GL driver performance notes, not counted (${notes.length}):\n  ${[...new Set(notes)].join('\n  ')}`);
  console.table(Object.entries(r.checks).map(([check, v]) => ({ check, result: v === true ? 'pass' : v === false ? 'FAIL' : v })));
}

try {
  const ctx = {
    one: await newContext(browser),
    two: await newContext(browser, { deviceScaleFactor: 2 }),
    reduced: await newContext(browser, { reducedMotion: 'reduce' }),
  };
  ctx.ref1 = await Reference.open(ctx.one);
  ctx.ref2 = await Reference.open(ctx.two);
  ctx.refR = await Reference.open(ctx.reduced);
  for (const target of targets) {
    const started = Date.now();
    let r;
    try {
      r = await checkTarget(target, ctx);
    } catch (error) {
      r = { ok: false, error: String(error?.stack ?? error) };
      console.log(`\n=== ${target.id}: the check itself failed: ${r.error}`);
    }
    r.seconds = Math.round((Date.now() - started) / 1000);
    report.targets[target.id] = r;
    if (r.checks) print(target, r);
    if (!r.ok) failed = true;
    summary.push({ host: target.id, engine: r.engine ?? '?', ...(r.checks ? Object.fromEntries(Object.entries(r.checks).map(([k, v]) => [k, v === true ? 'pass' : v === false ? 'FAIL' : 'n/a'])) : { error: 'check crashed' }), seconds: r.seconds });
    writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  }
  if (withPage) {
    const started = Date.now();
    const page = {};
    for (const [label, c, ref] of [['ratio 1', ctx.one, ctx.ref1], ['ratio 2', ctx.two, ctx.ref2]]) {
      try {
        page[label] = await pageChecks(c, ref);
      } catch (error) {
        page[label] = { ok: false, error: String(error?.stack ?? error) };
      }
    }
    report.page = page;
    console.log('\n=== page: hosts/overlay.ts on a web page with no game (mountGameOverlay on elements, mountPageOverlay on the window)');
    for (const [label, p] of Object.entries(page)) {
      if (p.error) {
        console.log(`${label}: the check itself failed: ${p.error}`);
        continue;
      }
      console.log(`Device pixel ratio ${label.slice(6)}: effect centre vs marker before and after scrolling (pass: <= 3 CSS px)`);
      console.table(p.rows);
      console.log('Clipping by a scrolling box:', JSON.stringify(p.clipping));
      console.log('Click-through:', JSON.stringify(p.clickThrough), ' Resize:', JSON.stringify(p.resize));
      console.log('Overlay styles:', JSON.stringify(p.styles));
      if (p.messages.length > 0) console.log(`Console (${p.messages.length}):\n  ${p.messages.join('\n  ')}`);
      if (p.glErrors.length > 0) console.log(`WebGL errors: ${p.glErrors.join(', ')}`);
    }
    const ok = Object.values(page).every((p) => p.ok);
    if (!ok) failed = true;
    summary.push({ host: 'page', engine: 'plain web page', 'page cases': verdict(ok), seconds: Math.round((Date.now() - started) / 1000) });
  }
  const refMessages = [...ctx.ref1.messages, ...ctx.ref2.messages, ...ctx.refR.messages];
  report.referenceMessages = refMessages;
  if (refMessages.length > 0) {
    failed = true;
    console.log(`Reference page console (${refMessages.length}):\n  ${refMessages.join('\n  ')}`);
  }
} finally {
  await close();
}
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log('\nSummary:');
console.table(summary);
console.log(`Report: ${rel(join(OUT, 'report.json'))}. ${failed ? 'FAILED' : 'All checks passed.'} ${verdict(!failed)}`);
process.exit(failed ? 1 : 0);
