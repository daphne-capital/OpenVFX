#!/usr/bin/env node
// Proves baked sprite sheets: bakes, checks each sheet against the live library, then plays it in a real engine.
//   node tools/bake-check.mjs                          every effect in every theme (themes/index.ts), Phaser 4 and 3
//   node tools/bake-check.mjs lightning.strike portal.swirl --themes neon
//   options: --themes neon,toon  --phaser 4,3 | --no-phaser  --cell 128  --out .preview/sheets  --software
//            --style json | --style-file path   bake the main sheets restyled (as tools/bake.mjs)
//            --no-styled                        leave out the restyled cases below
//            --styled-only                      run only the restyled cases (and their plain twins)
// 1. tools/bake.mjs bakes each effect (PNG pages, atlases, sheet JSON).
// 2. sheetChecks (tools/lib/sheet.mjs) compares every frame, decoded from the PNG files an engine would load, with
//    an independent live render of the same moment in a larger canvas: frame match, pivot, clipping, loop seam,
//    ending, alpha, page size, schema, and the events describeEffect declares against those a played Vfx fires.
// 3. Restyled cases (STYLED below; with effect ids given, only those of these effects): each is baked with a style
//    and checked as in 2 against a live render of the same styled play, then compared with the plain sheet of the same
//    effect to prove the style did what a game would see: recoloured, a part off, scaled and stretched, speed 2 (event
//    times halved), mirrored, sounds and camera feel restyled, a named variant (the same as its preset spelled out),
//    a theme given by id (its timing and events, and its pixels against --theme), gravity 0, two variants stacked,
//    colour stops with a part moved, every part on a later clock, a floor, and the laid-over checks: the sheet laid
//    over a game's picture with the blend it records against the live play drawn over that picture (add, normal,
//    multiply and screen, the last two through their own opaque images); takes by number, alone and over two variants
//    (the same sheet as their parameters given by name); the game's own picture in place of a mark; and combos in
//    turn, together and on a signal (each effect where the player starts it, as its own sheet draws it). The live
//    render plays the style as a game gives it to play(). A case can be marked expected-to-fail (XFAIL, does not fail
//    the run).
// 4. A page loads the atlases with Phaser's own loader, plays the animation with the documented blend through
//    Phaser's animation system, seeks it frame by frame through Phaser's clock, and compares Phaser's canvas with the
//    library's live render over the same background (tools/stage/phaser-sheet-stage.ts).
// Writes .preview/sheets/report.json and contact sheets (live | Phaser | diff x8) under .preview/sheets/proof/.
// Exit code 0 when every check passes, 1 when any fails, 2 on a usage error.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describeEffect, mergeStyles, parseColor } from '../core/index.ts';
import { varied, varyOf } from '../core/resolve.ts';
import { THEMES } from '../themes/index.ts';
import { bakeMany, checkCombo, idOfFile, loadDef, optionsFrom, repeatWithin, styleTag } from './bake.mjs';
import { variantNamesOf } from './stage/bake-style.ts';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, effectFiles, fileOfEffect } from './lib/effects.mjs';
import { BACKGROUNDS, MATCH, composite, cutCell, decodePng, diffStats, encodePng, energy, matchEvents, sampleTimes, sheetChecks } from './lib/sheet.mjs';
import { parseArgs } from './render.mjs';

const MARGIN = 24; // live canvas border around the cell: a multiple of 3, so the pixel theme's art grid stays aligned
const HOST = 'http://openvfx.test/';
const READBACK = /GPU stall due to ReadPixels/;

/**
 * The engine proof for one Phaser version. The page and its files are served to the headless browser by Playwright's
 * request routing (no server, nothing leaves the machine): index.html, Phaser's own dist build, the proof stage and
 * the baked files. Returns { ok, rows, summary, problems }.
 */
async function proveInPhaser({ version, sheets, dir, software, margin }) {
  const pkg = version === '3' ? 'phaser3' : 'phaser';
  const phaserFile = join(ROOT, 'node_modules', pkg, 'dist', 'phaser.min.js');
  const stage = await bundle('tools/stage/phaser-sheet-stage.ts', { only: [...new Set(sheets.flatMap((s) => effectsOf(s.sheet)))].map(fileOfEffect) });
  const { page, problems, close } = await openPage({ software });
  const messages = [];
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') messages.push(`${m.type()}: ${m.text()}`);
  });
  await page.route(`${HOST}**`, async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path === '/index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111"><script src="/phaser.js"></script><script src="/stage.js"></script></body>' });
    if (path === '/phaser.js') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(phaserFile) });
    if (path === '/stage.js') return route.fulfill({ contentType: 'text/javascript', body: stage });
    const name = path.slice('/sheets/'.length);
    // Serve only plain file names from the sheet folder.
    if (path.startsWith('/sheets/') && /^[\w.+-]+$/.test(name) && existsSync(join(dir, name))) {
      return route.fulfill({ contentType: name.endsWith('.png') ? 'image/png' : 'application/json', body: readFileSync(join(dir, name)) });
    }
    return route.fulfill({ status: 404, body: 'not found' });
  });
  const rows = [];
  const lines = [];
  const notes = [];
  let ok = true;
  let summary = { version, renderer: '?', sheets: [] };
  try {
    await page.goto(`${HOST}index.html`);
    const proofDir = join(dir, 'proof');
    mkdirSync(proofDir, { recursive: true });
    for (const { sheet, name, exact, job } of sheets) {
      const input = {
        name, base: `${HOST}sheets/`, cell: sheet.cell.width, pivot: sheet.pivot, fps: sheet.fps,
        frames: sheet.frames.map((f) => ({ name: f.name, page: f.page, start: f.start, duration: f.duration })),
        pages: {
          premultiplied: sheet.images.premultiplied.pages, straight: sheet.images.straight.pages,
          normal: sheet.images.split.normal.pages, add: sheet.images.split.add.pages,
        },
        job: {
          effect: sheet.effect.id, theme: sheet.look.theme, element: sheet.look.element, backdrop: sheet.look.backdrop, seed: sheet.play.seed,
          intensity: job.intensity, params: job.params, gameUnit: job.gameUnit ?? null, combo: job.combo ?? null, pictures: job.pictures ?? null, text: sheet.play.text, unit: sheet.pixelsPerUnit,
          style: sheet.style ?? null, stopAt: sheet.stopAt ?? null, seamless: sheet.effect.timing !== 'once',
        },
        live: liveTimes(sheet, exact),
      };
      const result = await page.evaluate(([s, opts]) => window.__phaserSheet.prove(s, opts), [input, { margin, backgrounds: BACKGROUNDS, rows: 8 }]);
      const file = join(proofDir, `${name}.phaser${version}.png`);
      writeFileSync(file, Buffer.from(result.png.split(',')[1], 'base64'));
      const worst = (mode) => {
        const all = Object.values(result.stats).map((b) => b[mode]);
        return { mad: Math.max(...all.map((s) => s.mad)), max: Math.max(...all.map((s) => s.max)), over16: Math.max(...all.map((s) => s.over16)), wrong: all.reduce((n, s) => n + s.wrongFrame.length, 0) };
      };
      const p = worst('premultiplied');
      const sp = worst('split');
      const st = worst('straight');
      // The premultiplied and split images must both match, except that a sheet recommending its split (a sheet of only
      // added light, blend "add") need not match through the premultiplied image: say so, with the cause.
      const pOk = p.mad <= MATCH.mad && p.over16 <= MATCH.over16;
      const spOk = sp.mad <= MATCH.mad && sp.over16 <= MATCH.over16;
      const pass = (pOk || sheet.recommended === 'split') && spOk && p.wrong + sp.wrong + st.wrong === 0;
      if (!pOk && sheet.recommended === 'split') notes.push(`${name}: the premultiplied image differs in Phaser ${version} (mean ${p.mad.toFixed(3)}, largest ${p.max}); the sheet recommends its split, which matches (mean ${sp.mad.toFixed(3)}). Phaser 4's sprite shader divides colour by alpha (applyTint: texture.rgb / texture.a), so colour under zero alpha draws as nothing.`);
      if (!pass) ok = false;
      for (const [bg, b] of Object.entries(result.stats)) for (const [mode, s] of Object.entries(b)) if (s.wrongFrame.length) lines.push(`${name} ${bg} ${mode}: Phaser showed the wrong frame: ${s.wrongFrame.slice(0, 3).join('; ')}`);
      rows.push({
        sheet: name, frames: sheet.frameCount,
        premultiplied: `${p.mad.toFixed(3)} / ${p.max}`, split: `${sp.mad.toFixed(3)} / ${sp.max}`,
        straightDark: `${result.stats.dark.straight.mad.toFixed(2)} / ${result.stats.dark.straight.max}`,
        straightMid: `${result.stats.mid.straight.mad.toFixed(2)} / ${result.stats.mid.straight.max}`,
        straightLight: `${result.stats.light.straight.mad.toFixed(2)} / ${result.stats.light.straight.max}`,
        wrongFrames: p.wrong + sp.wrong + st.wrong, ok: pass,
      });
      summary.sheets.push({ sheet: name, stats: result.stats, contact: `proof/${name}.phaser${version}.png`, ok: pass });
    }
    summary = { ...summary, ...(await page.evaluate(() => window.__phaserSheet.info())) };
  } catch (error) {
    ok = false;
    lines.push(`Phaser ${version} proof stopped: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await close();
  }
  const all = [...new Set([...problems, ...messages])];
  const real = all.filter((m) => !READBACK.test(m));
  if (real.length > 0) {
    ok = false;
    lines.push(...real.map((m) => `console: ${m}`));
  }
  summary.consoleReadbackNotices = all.length - real.length;
  summary.ok = ok;
  return { ok, rows, summary, problems: lines, notes };
}

const SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema', 'sheet.schema.json'), 'utf8'));

/**
 * The restyled cases. Each is baked with its style and checked like every other sheet: its frames against an
 * independent live render of the same styled play, its events, Phaser. Those checks pass just as well for a style that
 * the bake and the live render both ignored, so each case also bakes the plain sheet of the same effect and theme, and
 * proveStyle() checks that the style changed the sheet the way it changes the live effect. `parts: 'named'` switches
 * off parts read from the effect when the check runs (authors are still naming them): the first named part that draws,
 * and every named light. `ref` bakes a second sheet to compare with: the variant's preset spelled out as a style, or
 * another theme, or `'take'`: the take's parameters given by name. `picture` draws that mark with a test picture.
 * A case with `combo` bakes a combo (see below). `expect: 'fail'` marks a proof that fails today for a known reason (`why`): it is reported as
 * XFAIL and does not fail the run, and when it starts passing it is reported as a pass. `options` are bake options for
 * every sheet of the case.
 */
const STYLED = [
  { case: 'recolour', id: 'explosion.blast', theme: 'neon', style: { colors: '#00e070' } },
  { case: 'part-off', id: 'impact.hit-spark', theme: 'neon', style: { parts: 'named' } },
  { case: 'scale-stretch', id: 'slash.arc', theme: 'toon', style: { scale: 1.5, stretch: [1.4, 0.6] } },
  { case: 'speed', id: 'lightning.strike', theme: 'neon', style: { speed: 2 } },
  { case: 'speed-stepped', id: 'shield.bubble', theme: 'pixel', style: { speed: 2 } },
  { case: 'mirror', id: 'lightning.strike', theme: 'toon', style: { mirror: true } },
  { case: 'sound', id: 'lightning.strike', theme: 'neon', style: { sounds: { zap: false, thunder: 'explosion' }, volume: 0.5, pitch: 1.5, shake: 2, zoom: 0.5, hitstop: 2, light: 0.5, flash: 0 } },
  // floaty's number rises 2.4 units, past the coin's declared extent (1.9): at --margin 0.08 the bake is refused as clipped.
  { case: 'variant', id: 'pickup.coin', theme: 'neon', style: { variant: 'floaty' }, ref: 'preset', options: { margin: 0.65 } },
  { case: 'theme-id', id: 'impact.hit-spark', theme: 'neon', style: { theme: 'pixel' }, ref: { theme: 'pixel' } },
  { case: 'theme-art', id: 'impact.hit-spark', theme: 'neon', style: { theme: 'pixel' }, ref: { theme: 'pixel' } },
  { case: 'gravity-0', id: 'explosion.blast', theme: 'neon', style: { gravity: 0 } },
  // Two variants laid in order: the same as the first by name under the second spelled out as the play's own style.
  { case: 'variant-stack', id: 'explosion.blast', theme: 'neon', style: { variant: ['plasma', 'small'] }, ref: 'preset' },
  {
    case: 'stops-offset', id: 'impact.hit-spark', theme: 'neon',
    style: { colors: [{ at: 0, color: '#ffffff' }, { at: 0.3, color: '#ffd000' }, { at: 1, color: '#ff2000' }], parts: { ring: { offset: [1.5, 0] } } },
  },
  // Every part 0.1 s later (PartStyle.delay): each frame is the plain frame 0.1 s earlier.
  { case: 'part-clock', id: 'impact.hit-spark', theme: 'neon', style: { parts: 'delayed' }, delay: 0.1 },
  // 24 game units at 48 to an effect unit: half a unit below the blast.
  { case: 'floor', id: 'explosion.blast', theme: 'neon', style: { floor: { y: -24 } }, options: { unit: 48 } },
  // Laid over a game's picture (`over`, 0..255 RGB) with the blend the sheet records, against the live play drawn
  // over that picture.
  { case: 'laid-over-add', id: 'impact.hit-spark', theme: 'neon', style: { blend: 'add' }, over: [70, 110, 90] },
  { case: 'laid-over-normal', id: 'impact.hit-spark', theme: 'toon', style: { blend: 'normal' }, over: [70, 110, 90] },
  { case: 'laid-over-multiply', id: 'impact.hit-spark', theme: 'toon', style: { blend: 'multiply' }, over: [200, 180, 120] },
  { case: 'laid-over-screen', id: 'impact.hit-spark', theme: 'neon', style: { blend: 'screen' }, over: [70, 110, 90] },
  // A take by number (Styling.vary): the same sheet as the parameters core/resolve.ts varied() picks, given by name.
  { case: 'take', id: 'explosion.blast', theme: 'neon', style: { vary: 7 }, ref: 'take' },
  // A take over two variants, a quarter of the way from what they give.
  { case: 'take-stack', id: 'explosion.blast', theme: 'neon', style: { variant: ['plasma', 'small'], vary: { seed: 7, amount: 0.25 } }, ref: 'take' },
  // The game's own picture (a PNG this check writes) drawn in place of a mark.
  { case: 'picture', id: 'impact.hit-spark', theme: 'neon', style: {}, picture: 'spark' },
  // Combos (VfxOptions.combos) baked as one sheet, each step also baked as a sheet of its own (its style over the
  // combo's): every effect starts where the player starts it (`starts`, from the steps' own sheets), and each frame is
  // the steps' own frames at their ages, laid over one another in play order, where their sheets share its framing.
  // In turn: the second when the first has ended.
  {
    case: 'combo-chain', name: 'spark-twice', theme: 'neon', whole: true,
    combo: { steps: [{ effect: 'impact.hit-spark' }, { effect: 'impact.hit-spark', colors: '#00e070' }], chain: true },
    starts: (sheets) => [0, onStep(sheets[0].length)],
  },
  // Together, the second 0.2 s later, under one shared style.
  {
    case: 'combo-together', name: 'spark-pair', theme: 'neon', whole: true,
    combo: { steps: [{ effect: 'impact.hit-spark' }, { effect: 'impact.hit-spark', delay: 0.2, colors: '#ff3060' }], style: { hue: 40 } },
    starts: () => [0, 0.2],
  },
  // In turn on a signal: the spark at the player's first 240 Hz step after the bolt sends "hit".
  {
    case: 'combo-signal', name: 'bolt-hit', theme: 'neon',
    combo: { steps: [{ effect: 'projectile.bolt' }, { effect: 'impact.hit-spark', after: 'hit' }], chain: true },
    starts: (sheets) => [0, onStep(sheets[0].events.find((e) => e.type === 'signal' && e.name === 'hit').time)],
  },
];

const args = parseArgs(process.argv.slice(2));
let o;
try {
  o = optionsFrom(args);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}
const ids = args._.length > 0 ? args._ : effectFiles().map(idOfFile);
for (const id of ids) {
  if (!existsSync(join(ROOT, fileOfEffect(id)))) {
    console.error(`No file ${fileOfEffect(id)} for effect "${id}".`);
    process.exit(2);
  }
}
const themes = String(args.themes ?? (args.theme ? o.theme : THEMES.map((th) => th.id).join(','))).split(',').filter(Boolean);
const versions = args['no-phaser'] ? [] : String(args.phaser ?? '4,3').split(',').filter(Boolean);
const mainIds = args['styled-only'] === true ? [] : ids;
const cases = args['no-styled'] === true ? [] : STYLED.filter((c) => args._.length === 0 || caseEffects(c).some((id) => args._.includes(id)));
if (mainIds.length === 0 && cases.length === 0) {
  console.error('Nothing to check: no restyled case uses these effects (drop --styled-only, or name one of them).');
  process.exit(2);
}
mkdirSync(o.out, { recursive: true });

/**
 * When to sample the live render for each baked frame: the bake's own rule (sampleTimes in tools/lib/sheet.mjs) on
 * the bake's unrounded times, so a sample on a simulation step cannot fall on the other side of it.
 */
function liveTimes(sheet, exact) {
  return sampleTimes(sheet.frames.map((f, i) => ({ grid: f.grid, t: exact[i].t, start: exact[i].start, duration: exact[i].end - exact[i].start })), sheet.stepped);
}

/**
 * Render the live reference of every frame: a larger canvas, the origin at margin + pivot, the theme as it plays.
 * `background` (0..255 RGB) draws it over that opaque colour, as over a game's picture.
 */
async function liveFrames(page, sheet, exact, job, background = null) {
  const cell = sheet.cell.width;
  const size = cell + 2 * MARGIN;
  // A restyled sheet is compared with the same style played live as a game gives it to play(): the style as the
  // play's options, with the bake's own --intensity, --params and --unit (the job), the player doing every merge and
  // laying the variants itself.
  const base = {
    effect: sheet.effect.id, theme: sheet.look.theme, element: sheet.look.element, backdrop: sheet.look.backdrop, seed: sheet.play.seed,
    intensity: job.intensity, params: job.params, gameUnit: job.gameUnit ?? null, combo: job.combo ?? null, pictures: job.pictures ?? null, text: sheet.play.text, size, originX: MARGIN + sheet.pivot.x,
    originY: MARGIN + sheet.pivot.y, unit: sheet.pixelsPerUnit, style: sheet.style ?? null, stopAt: sheet.stopAt ?? null, seamless: sheet.effect.timing !== 'once',
    ...(background ? { background: background.map((c) => c / 255) } : {}),
  };
  // The theme as it plays (stepped themes hold their own steps); frames off the steps (a resampled loop) are compared
  // with a smooth render at their own age, which is what they claim to show.
  const real = await page.evaluate((j) => window.__bake.open(j), { ...base, stepped: true });
  const times = liveTimes(sheet, exact);
  const smooth = times.some((x) => x.smooth) ? await page.evaluate((j) => window.__bake.open(j), { ...base, stepped: false }) : null;
  const out = [];
  try {
    for (const { smooth: wantSmooth, raw } of times) {
      const session = wantSmooth ? smooth : real;
      out.push(new Uint8Array(Buffer.from(await page.evaluate(([s, t]) => window.__bake.frame(s, t), [session, raw]), 'base64')));
    }
  } finally {
    await page.evaluate((s) => window.__bake.close(s), real);
    if (smooth !== null) await page.evaluate((s) => window.__bake.close(s), smooth);
  }
  return { margin: MARGIN, size, frames: out };
}

function decodeVariant(dir, pages) {
  return pages.map((p) => decodePng(readFileSync(join(dir, p.image))));
}

/** Every frame's cell, cut from decoded pages. */
const cellsOf = (sheet, pages) => sheet.frames.map((f) => {
  const p = pages[f.page];
  return cutCell(p.data, p.width, f.x, f.y, sheet.cell.width);
});

// ---------------------------------------------------------------- restyled: did the style do what it says?

const fmt = (n, d = 1) => (n === null || n === undefined ? '-' : Number(n).toFixed(d));
/** The sheet JSON keeps times to 6 decimals. */
const TIME = 2e-6;

/** Hue in degrees of a colour, or null for a grey. */
function hueOf(r, g, b) {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d <= 1e-9 * Math.max(1, max)) return null;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}
const angle = (a, b) => (a === null || b === null ? 180 : Math.min(Math.abs(a - b) % 360, 360 - (Math.abs(a - b) % 360)));
/** The hue of all the light a sheet draws (premultiplied colour summed over every frame). */
function meanHue(cells) {
  let r = 0; let g = 0; let b = 0;
  for (const px of cells) for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
  return hueOf(r, g, b);
}
/** Width and height, in units, of everything a sheet draws over all its frames (pixels brighter than 8 levels). */
function boxOf(sheet, cells) {
  const cell = sheet.cell.width;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const px of cells) {
    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const p = (y * cell + x) * 4;
        if (Math.max(px[p], px[p + 1], px[p + 2], px[p + 3]) <= 8) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  return { w: (x1 + 1 - x0) / sheet.pixelsPerUnit, h: (y1 + 1 - y0) / sheet.pixelsPerUnit };
}
/** Where along x, in units from the origin, the light of all the frames sits (premultiplied colour as the weight). */
function centroidX(sheet, cells) {
  const cell = sheet.cell.width;
  let w = 0; let wx = 0;
  for (const px of cells) {
    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const p = (y * cell + x) * 4;
        const e = px[p] + px[p + 1] + px[p + 2];
        w += e; wx += e * (x + 0.5);
      }
    }
  }
  return w > 0 ? (wx / w - sheet.pivot.x) / sheet.pixelsPerUnit : 0;
}
/**
 * Two sheets of one framing, frame by frame: of the light `a` draws more of, and of the light `b` draws more of, the
 * share drawn more than `depth` units below the origin; and the mean difference in levels.
 */
function belowOf(sheet, a, b, depth) {
  const cell = sheet.cell.width;
  let wa = 0; let da = 0; let wb = 0; let db = 0;
  a.forEach((pa, i) => {
    const pb = b[i];
    for (let y = 0; y < cell; y += 1) {
      const deep = (y + 0.5 - sheet.pivot.y) / sheet.pixelsPerUnit > depth;
      for (let x = 0; x < cell; x += 1) {
        const p = (y * cell + x) * 4;
        const d = (pa[p] + pa[p + 1] + pa[p + 2]) - (pb[p] + pb[p + 1] + pb[p + 2]);
        if (d > 0) { wa += d; if (deep) da += d; } else if (d < 0) { wb -= d; if (deep) db -= d; }
      }
    }
  });
  return { a: wa > 0 ? da / wa : 0, b: wb > 0 ? db / wb : 0, mad: (wa + wb) / (a.length * cell * cell * 3) };
}
/**
 * A sheet's cell laid over an opaque picture (0..255 RGB) the way its recorded blend says, as an engine draws it:
 * "normal" and "add" are the premultiplied image with (ONE, ONE_MINUS_SRC_ALPHA); "multiply" is a factor image with
 * (DST_COLOR, ZERO); "screen" a colour built over black with (ONE, ONE_MINUS_SRC_COLOR). RGB out.
 */
function layOver(px, bg, blend) {
  if (!blend || blend === 'normal' || blend === 'add') return composite(px, bg);
  const n = px.length / 4;
  const out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    for (let c = 0; c < 3; c += 1) {
      const s = px[i * 4 + c] / 255;
      const v = blend === 'multiply' ? bg[c] * s : px[i * 4 + c] + bg[c] * (1 - s);
      out[i * 3 + c] = Math.min(255, Math.round(v));
    }
  }
  return out;
}
/** The cell-sized middle of a live frame rendered over an opaque picture, RGB. */
function liveCell(frame, size, margin, cell) {
  const out = new Uint8Array(cell * cell * 3);
  for (let y = 0; y < cell; y += 1) {
    for (let x = 0; x < cell; x += 1) {
      const from = ((margin + y) * size + margin + x) * 4;
      out.set(frame.subarray(from, from + 3), (y * cell + x) * 3);
    }
  }
  return out;
}
/** The test picture of the picture case, written by this check (as a path from here, the way a game gives it). */
const PICTURE = relative(process.cwd(), join(o.out, 'reference', 'picture-star.png')).split('\\').join('/');
/** Write the test picture: a four-pointed star, orange to white, with a soft rim, as an 8-bit RGBA PNG. */
function writePicture(file, n = 48) {
  const px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const u = ((x + 0.5) / n) * 2 - 1;
      const v = ((y + 0.5) / n) * 2 - 1;
      const r = Math.hypot(u, v);
      const i = (y * n + x) * 4;
      px[i] = 255;
      px[i + 1] = Math.round(255 * Math.max(0.35, 1 - r));
      px[i + 2] = Math.round(255 * Math.max(0, 1 - 2 * r));
      px[i + 3] = Math.round(255 * Math.max(0, Math.min(1, (1 - Math.sqrt(Math.abs(u)) - Math.sqrt(Math.abs(v))) * 6)));
    }
  }
  mkdirSync(join(o.out, 'reference'), { recursive: true });
  writeFileSync(file, encodePng(n, n, px));
}
/**
 * Of the light a sheet draws more than another of the same framing (premultiplied colour, frame for frame), the share
 * in the test picture's orange to yellow hues (10 to 70 degrees, saturation 0.25 or more); its mean in levels; and how
 * many pixels it brightens by more than 16 levels a channel on average.
 */
function warmAdded(cells, under) {
  let more = 0; let warm = 0; let strong = 0;
  cells.forEach((px, f) => {
    const was = under[f];
    for (let i = 0; i < px.length; i += 4) {
      const d = px[i] + px[i + 1] + px[i + 2] - (was[i] + was[i + 1] + was[i + 2]);
      if (d <= 0) continue;
      more += d;
      if (d > 48) strong += 1;
      const max = Math.max(px[i], px[i + 1], px[i + 2]);
      if ((max - Math.min(px[i], px[i + 1], px[i + 2])) / max < 0.25) continue;
      const h = hueOf(px[i], px[i + 1], px[i + 2]);
      if (h !== null && h >= 10 && h <= 70) warm += d;
    }
  });
  return { share: more > 0 ? warm / more : 0, mean: more / Math.max(1, cells.length * cells[0].length * 0.75), strong };
}
/**
 * Whether a looping sheet's loop repeats inside itself, measured on its decoded frames (a held frame counted as the
 * frames merged into it), and whether the sheet records it (loop.repeats). A repeat is a warning: the sheet then
 * repeats sooner than the effect's period, because the player's seamless mode repeats each particle stream with its
 * longest life (core/layers.ts), while the live effect does not repeat at all.
 */
function loopVariety(sheet, cells) {
  const loop = sheet.sections.loop;
  const run = [];
  for (let i = loop.from; i < loop.from + loop.count; i += 1) for (let h = 0; h < (sheet.frames[i].held ?? 1); h += 1) run.push(cells[i]);
  const shift = repeatWithin(run);
  const seconds = shift === null ? null : (sheet.loop.period * shift) / run.length;
  const recorded = sheet.loop.repeats ?? null;
  if ((seconds === null) !== (recorded === null) || (seconds !== null && Math.abs(seconds - recorded) > TIME)) {
    return { name: 'loop-variety', pass: false, level: 'fail', detail: `the loop's frames repeat every ${seconds === null ? `${fmt(sheet.loop.period, 3)} s (the period)` : `${fmt(seconds, 4)} s`}, but the sheet records loop.repeats ${recorded ?? 'absent'}` };
  }
  if (shift === null) return { name: 'loop-variety', pass: true, level: 'pass', detail: `the ${run.length} loop frames repeat only with the ${fmt(sheet.loop.period, 3)} s period` };
  return {
    name: 'loop-variety', pass: false, level: 'warn',
    detail: `the ${run.length} loop frames are ${run.length / shift} identical runs of ${fmt(seconds, 3)} s (recorded as loop.repeats): every layer drawn repeats that soon in the player's seamless mode, which repeats each particle stream with its longest life (core/layers.ts); live, the effect does not repeat`,
  };
}
/** The effects a case plays. */
function caseEffects(c) {
  return c.combo ? c.combo.steps.map((s) => s.effect) : [c.id];
}
/** The effects a sheet holds: a combo's, or its own. */
function effectsOf(sheet) {
  return sheet.combo ? [...new Set(sheet.combo.members.map((m) => m.effect))] : [sheet.effect.id];
}
/** The first of the player's 240 Hz steps at or after `t` seconds: when a chain moves on (core/compose.ts, in update()). */
function onStep(t) {
  return Math.ceil(t * 240 - 1e-6) / 240;
}
/** Two sheets framed alike: the same cells, pivot and pixels per unit, so their cells compare pixel for pixel. */
const sameFraming = (a, b) => a.cell.width === b.cell.width && a.pivot.x === b.pivot.x && a.pivot.y === b.pivot.y && Math.abs(a.pixelsPerUnit / b.pixelsPerUnit - 1) <= 1e-6;
/**
 * The frame of `sheet` that shows effect age `t` (speed 1) when `t` is one of its samples: a frame's own age, or one
 * merged into it as a longer hold. -1 when the sheet never sampled that age.
 */
function frameAtAge(sheet, t) {
  for (let i = sheet.frames.length - 1; i >= 0; i -= 1) {
    const f = sheet.frames[i];
    if (f.t > t + TIME) continue;
    const steps = (t - f.t) * sheet.fps;
    return Math.abs(steps - Math.round(steps)) <= 1e-3 && t < f.start + f.duration - TIME ? i : -1;
  }
  return -1;
}
/** Two premultiplied cells laid one over the other (`above` drawn after `below`), as one canvas draws them. */
function overCell(below, above) {
  const out = new Uint8Array(below.length);
  for (let i = 0; i < below.length; i += 4) {
    const k = 1 - above[i + 3] / 255;
    for (let c = 0; c < 4; c += 1) out[i + c] = Math.min(255, Math.round(above[i + c] + below[i + c] * k));
  }
  return out;
}
/** Two sheets the same: framing, timing, play, events and every frame (within the frame-match limits). */
function sameSheet(sheet, cells, ref, refCells, what) {
  const bad = [];
  for (const k of ['fps', 'stepped', 'frameCount', 'length', 'stopAt']) if (sheet[k] !== ref[k]) bad.push(`${k} ${sheet[k]} for ${what}'s ${ref[k]}`);
  if (!sameFraming(sheet, ref)) bad.push(`cells ${sheet.cell.width} px, pivot ${sheet.pivot.x}, ${sheet.pivot.y}, ${sheet.pixelsPerUnit} px per unit for ${what}'s ${ref.cell.width} px, ${ref.pivot.x}, ${ref.pivot.y}, ${ref.pixelsPerUnit}`);
  if (JSON.stringify(sheet.play) !== JSON.stringify(ref.play)) bad.push(`play ${JSON.stringify(sheet.play)} for ${JSON.stringify(ref.play)}`);
  bad.push(...sameEvents(sheet.events, ref.events));
  let worst = 0;
  if (sheet.frameCount === ref.frameCount && sheet.cell.width === ref.cell.width) {
    sheet.frames.forEach((f, i) => {
      const p = ref.frames[i];
      if (Math.abs(f.t - p.t) > TIME || Math.abs(f.duration - p.duration) > TIME) bad.push(`${f.name}: age ${f.t} s for ${f.duration} s, ${what} ${p.t} s for ${p.duration} s`);
      const d = diffStats(cells[i], refCells[i], 4);
      worst = Math.max(worst, d.mad);
      if (d.mad > MATCH.mad || d.over16 > MATCH.over16) bad.push(`${f.name} differs from ${what}'s (mean ${fmt(d.mad, 3)} levels)`);
    });
  }
  return { bad, worst };
}
/** How far a sheet is from the plain sheet: mean levels apart over the frames both have, and whether it differs at all. */
function apartFrom(sheet, cells, plain, plainCells) {
  if (sheet.cell.width !== plain.cell.width) return { apart: null, differs: true };
  const n = Math.min(sheet.frameCount, plain.frameCount);
  let apart = 0;
  for (let i = 0; i < n; i += 1) apart += diffStats(cells[i], plainCells[i], 4).mad / n;
  return { apart, differs: apart >= 1 || sheet.length !== plain.length || sheet.frameCount !== plain.frameCount };
}
/** A cell turned upside down about a pixel boundary: row y of the result is row (sum - y) of `px`. */
function flipRows(px, cell, sum) {
  const out = new Uint8Array(px.length);
  const row = cell * 4;
  for (let y = 0; y < cell; y += 1) {
    const from = sum - y;
    if (from >= 0 && from < cell) out.set(px.subarray(from * row, (from + 1) * row), y * row);
  }
  return out;
}
/** The sound a style makes of a declared one, as core/player.ts fire() decides: another name, or null for none. */
const soundOf = (st, name) => (st.volume <= 0 || st.sounds?.[name] === false ? null : (st.sounds?.[name] ?? name));
const eventName = (e) => `${e.type}${e.name ? `:${e.name}` : ''}@${fmt(e.time, 3)}s`;

/**
 * Where the light two sheets of one framing do not share sits: frame by frame, the light `a` draws more of and the
 * light `b` draws more of, each as its mean height in units below the origin, and the mean difference in levels.
 */
function splitOf(sheet, a, b) {
  const cell = sheet.cell.width;
  let wa = 0; let ya = 0; let wb = 0; let yb = 0;
  a.forEach((pa, i) => {
    const pb = b[i];
    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const p = (y * cell + x) * 4;
        const d = (pa[p] + pa[p + 1] + pa[p + 2]) - (pb[p] + pb[p + 1] + pb[p + 2]);
        if (d > 0) { wa += d; ya += d * (y + 0.5); } else if (d < 0) { wb -= d; yb -= d * (y + 0.5); }
      }
    }
  });
  const below = (w, wy) => (w > 0 ? (wy / w - sheet.pivot.y) / sheet.pixelsPerUnit : 0);
  return { a: below(wa, ya), b: below(wb, yb), mad: (wa + wb) / (a.length * cell * cell * 3) };
}
/** The frame of `sheet` showing effect age `t` (its own seconds), or -1. */
const atAge = (sheet, t) => sheet.frames.findIndex((f) => Math.abs(f.t - t) <= TIME);
/** Two event lists the same: type, name, time, pitch, volume, shake, zoom, hitstop. Returns what differs. */
function sameEvents(a, b) {
  const bad = [];
  if (a.length !== b.length) bad.push(`${a.length} events for ${b.length}`);
  a.forEach((e, i) => {
    const p = b[i];
    const keys = ['type', 'name', 'pitch', 'volume', 'shake', 'zoom', 'hitstop'];
    if (!p || keys.some((k) => (e[k] ?? null) !== (p[k] ?? null)) || Math.abs(e.time - p.time) > TIME) bad.push(`${eventName(e)} for ${p ? eventName(p) : 'nothing'}`);
  });
  return bad;
}

/** The parts the part-off case switches off: the first named part that draws, and every named light. */
function namedParts(def, themeId) {
  const layers = describeEffect(def, THEMES.find((t) => t.id === themeId)).layers;
  const drawn = layers.find((l) => l.name !== undefined && ['sprites', 'shape', 'ribbon', 'trail', 'text'].includes(l.kind));
  if (!drawn) throw new Error(`${def.id} has no named part that draws yet, so there is nothing to switch off`);
  const lights = [...new Set(layers.filter((l) => l.kind === 'light' && l.name !== undefined).map((l) => l.name))];
  const off = [...new Set([drawn.name, ...lights])];
  return { parts: Object.fromEntries(off.map((n) => [n, { off: true }])), lightLayers: layers.filter((l) => l.kind === 'light' && off.includes(l.name)).length };
}

/** Every named part of an effect on a later clock, for the part-clock case: throws when a layer has no name. */
function delayedParts(def, themeId, delay) {
  const layers = describeEffect(def, THEMES.find((t) => t.id === themeId)).layers;
  const unnamed = layers.filter((l) => l.name === undefined).length;
  if (unnamed > 0) throw new Error(`${def.id} has ${unnamed} layer(s) without a name, which a part delay cannot reach`);
  return Object.fromEntries([...new Set(layers.map((l) => l.name))].map((n) => [n, { delay }]));
}

/** One check that a restyled sheet differs from the plain sheet exactly as the style says. */
function proveStyle(c, style, sheet, cells, plain, plainCells, { name, ref, refCells, over, special }) {
  const st = mergeStyles([style]);
  const out = (pass, detail) => (c.expect === 'fail'
    ? { name: `style-${c.case}`, pass, detail: pass ? `${detail} (marked expected-to-fail, now passing: drop the mark)` : `${detail}. Expected to fail: ${c.why}`, level: pass ? 'pass' : 'xfail' }
    : { name: `style-${c.case}`, pass, detail, level: pass ? 'pass' : 'fail' });
  if (c.case === 'variant' || c.case === 'variant-stack') {
    const bad = [];
    const named = variantNamesOf(style).join('+');
    if (!name.endsWith(`.variant-${named}`)) bad.push(`the sheet is named ${name}, not ...variant-${named}`);
    // The same as the variant's preset given as the play's own style.
    for (const k of ['fps', 'stepped', 'frameCount', 'length', 'stopAt', 'pixelsPerUnit']) if (sheet[k] !== ref[k]) bad.push(`${k} ${sheet[k]} for the spelled-out preset's ${ref[k]}`);
    if (JSON.stringify(sheet.play) !== JSON.stringify(ref.play)) bad.push(`play ${JSON.stringify(sheet.play)} for ${JSON.stringify(ref.play)}`);
    bad.push(...sameEvents(sheet.events, ref.events));
    let worst = 0;
    if (sheet.frameCount === ref.frameCount) {
      sheet.frames.forEach((f, i) => {
        const p = ref.frames[i];
        if (Math.abs(f.t - p.t) > TIME || Math.abs(f.duration - p.duration) > TIME) bad.push(`${f.name}: age ${f.t} s for ${f.duration} s, preset ${p.t} s for ${p.duration} s`);
        const d = diffStats(cells[i], refCells[i], 4);
        worst = Math.max(worst, d.mad);
        if (d.mad > MATCH.mad || d.over16 > MATCH.over16) bad.push(`${f.name} differs from the spelled-out preset's (mean ${fmt(d.mad, 3)} levels)`);
      });
    }
    // And not the plain effect.
    const n = Math.min(sheet.frameCount, plain.frameCount);
    let apart = 0;
    for (let i = 0; i < n; i += 1) apart += diffStats(cells[i], plainCells[i], 4).mad / n;
    const differs = apart >= 1 || sheet.length !== plain.length || sheet.frameCount !== plain.frameCount;
    if (!differs) bad.push(`it looks like the plain sheet (mean ${fmt(apart, 3)} levels apart)`);
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `named ${name}; the same ${sheet.frameCount} frames (worst ${fmt(worst, 3)} levels), timing and ${sheet.events.length} events as the preset given as a style; against the plain sheet: ${sheet.frameCount} / ${plain.frameCount} frames, ${sheet.length} / ${plain.length} s, ${fmt(apart, 2)} levels apart`);
  }
  if (c.case === 'theme-id') {
    // The art of another theme: its frame rate, held drawings and sounds, the stage's (neon's) everything else.
    const bad = [];
    for (const k of ['fps', 'stepped', 'length', 'stopAt', 'pixelsPerUnit']) if (sheet[k] !== ref[k]) bad.push(`${k} ${sheet[k]} for the ${ref.look.theme} sheet's ${ref[k]}`);
    bad.push(...sameEvents(sheet.events, ref.events));
    if (sheet.fps === plain.fps) bad.push(`${sheet.fps} fps, as the plain ${plain.look.theme} sheet`);
    const missing = sheet.frames.filter((f) => atAge(ref, f.t) < 0).map((f) => f.name);
    if (missing.length > 0) bad.push(`${missing.length} frame(s) at ages the ${ref.look.theme} sheet does not draw (${missing.slice(0, 2).join(', ')})`);
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `${sheet.fps} fps stepped like the ${ref.look.theme} sheet (plain ${plain.look.theme}: ${plain.fps} fps), its drawing ages, length ${sheet.length} s and ${sheet.events.length} events with its pitches`);
  }
  if (c.case === 'theme-art') {
    // Each frame against the frame of the --theme sheet at the same effect age.
    let worst = { mad: 0, over16: 0 };
    let compared = 0;
    sheet.frames.forEach((f, i) => {
      const j = atAge(ref, f.t);
      if (j < 0) return;
      const d = diffStats(cells[i], refCells[j], 4);
      compared += 1;
      if (d.mad > worst.mad) worst = { mad: d.mad, over16: d.over16, at: f.t };
    });
    const pass = compared === sheet.frameCount && worst.mad <= MATCH.mad && worst.over16 <= MATCH.over16;
    return out(pass, `${compared} of ${sheet.frameCount} frames compared with the --theme ${ref.look.theme} sheet at the same age: worst mean difference ${fmt(worst.mad, 3)} levels${worst.at !== undefined ? ` at ${fmt(worst.at, 3)} s` : ''}, ${fmt(worst.over16 * 100, 2)}% of pixels over 16 (limit ${MATCH.mad}, ${MATCH.over16 * 100}%)`);
  }
  if (c.case === 'gravity-0') {
    // Gravity pulls the falling bits down: the light only the plain sheet draws must sit lower than the light only the
    // gravity-0 sheet draws, frame for frame, in the same framing.
    const same = sheet.frameCount === plain.frameCount && sheet.length === plain.length && sheet.cell.width === plain.cell.width && sheet.pivot.y === plain.pivot.y;
    if (!same) return out(false, `the gravity-0 sheet should keep the plain framing and frames: ${sheet.frameCount} / ${plain.frameCount} frames, ${sheet.cell.width} / ${plain.cell.width} px cells, pivot y ${sheet.pivot.y} / ${plain.pivot.y}`);
    const s = splitOf(sheet, plainCells, cells);
    return out(s.a - s.b >= 0.05 && s.mad >= 0.1, `the light only the plain sheet draws sits ${fmt(s.a, 3)} units below the origin, the light only the gravity-0 sheet draws ${fmt(s.b, 3)} (must be at least 0.05 higher); they differ by ${fmt(s.mad, 3)} levels on average (at least 0.1)`);
  }
  if (c.case === 'recolour') {
    const rgb = parseColor(Array.isArray(style.colors) ? style.colors[0] : style.colors);
    const target = rgb ? hueOf(...rgb) : null;
    const now = meanHue(cells);
    const was = meanHue(plainCells);
    const off = angle(now, target);
    const before = angle(was, target);
    return out(off <= 30 && before > 60, `the hue of all the light drawn is ${fmt(now)} degrees, ${fmt(off)} from the requested ${JSON.stringify(style.colors)} (${fmt(target)}; limit 30); the plain sheet's is ${fmt(was)}, ${fmt(before)} away (over 60, or the case shows nothing)`);
  }
  if (c.case === 'part-off') {
    const sum = (list) => list.reduce((n, px) => n + energy(px), 0);
    const share = sum(cells) / Math.max(1, sum(plainCells));
    const lights = (s) => s.omitted.filter((m) => m.kind === 'light').length;
    const lightsOk = lights(sheet) === lights(plain) - c.lightLayers;
    return out(share <= 0.99 && lightsOk, `parts ${Object.keys(style.parts).join(', ')} off: the sheet draws ${fmt(share * 100)}% of the plain sheet's light (must be under 99%); omitted lights ${lights(plain)} -> ${lights(sheet)} (want ${lights(plain) - c.lightLayers})`);
  }
  if (c.case === 'scale-stretch') {
    const sx = st.stretch?.[0] ?? 1;
    const sy = st.stretch?.[1] ?? 1;
    const a = boxOf(sheet, cells);
    const b = boxOf(plain, plainCells);
    const wide = a.w / b.w;
    const tall = a.h / b.h;
    // The bake's rule: --cell times the growth, rounded to an even number of pixels.
    const cellWant = Math.max(16, 2 * Math.round(plain.cell.width * st.scale * Math.max(sx, sy) / 2));
    const ppu = sheet.pixelsPerUnit / plain.pixelsPerUnit;
    const pass = Math.abs(wide / (st.scale * sx) - 1) <= 0.1 && Math.abs(tall / (st.scale * sy) - 1) <= 0.1 && sheet.cell.width === cellWant && Math.abs(ppu - 1) <= 0.01;
    return out(pass, `in units, what it draws is ${fmt(wide, 3)} times the plain sheet's width (the style asks ${fmt(st.scale * sx, 3)}) and ${fmt(tall, 3)} times its height (asks ${fmt(st.scale * sy, 3)}; limit 10% off); cells ${sheet.cell.width} px for ${plain.cell.width} (want ${cellWant}); ${fmt(sheet.pixelsPerUnit, 3)} px per unit for ${fmt(plain.pixelsPerUnit, 3)} (within 1%)`);
  }
  if (c.case === 'speed' || c.case === 'speed-stepped') {
    const v = st.speed;
    const bad = [];
    if (sheet.events.length !== plain.events.length) bad.push(`${sheet.events.length} events, the plain sheet has ${plain.events.length}`);
    sheet.events.forEach((e, i) => {
      const p = plain.events[i];
      if (!p || p.type !== e.type || (p.name ?? '') !== (e.name ?? '') || Math.abs(e.time - p.time / v) > TIME) bad.push(`${eventName(e)} for plain ${p ? eventName(p) : 'nothing'}`);
    });
    if (Math.abs(sheet.length - plain.length / v) > TIME) bad.push(`length ${sheet.length} s for plain ${plain.length} s`);
    if (plain.stopAt !== undefined && Math.abs(sheet.stopAt - plain.stopAt / v) > TIME) bad.push(`stopAt ${sheet.stopAt} s for plain ${plain.stopAt} s`);
    if (plain.loop && Math.abs(sheet.loop.period - plain.loop.period / v) > TIME) bad.push(`loop period ${sheet.loop.period} s for plain ${plain.loop.period} s`);
    if (sheet.stepped) {
      // A stepped theme holds each drawing for 1/fps of the effect's own time: at speed v, the same drawings, 1/v as long.
      if (Math.abs(sheet.fps - plain.fps * v) > 1e-9) bad.push(`${sheet.fps} fps for plain ${plain.fps}`);
      if (sheet.frameCount !== plain.frameCount) bad.push(`${sheet.frameCount} frames for plain ${plain.frameCount}`);
      else {
        sheet.frames.forEach((f, i) => {
          const p = plain.frames[i];
          if (Math.abs(f.t - p.t) > TIME || Math.abs(f.duration - p.duration / v) > TIME) bad.push(`${f.name}: age ${f.t} s for ${f.duration} s, plain ${p.t} s for ${p.duration} s`);
          const d = diffStats(cells[i], plainCells[i], 4);
          if (d.mad > MATCH.mad || d.over16 > MATCH.over16) bad.push(`${f.name} draws something else than the plain frame at that age (mean ${fmt(d.mad, 3)} levels)`);
        });
      }
    } else if (sheet.fps !== plain.fps) bad.push(`${sheet.fps} fps for plain ${plain.fps}: a smooth theme keeps --fps`);
    const times = sheet.events.filter((e) => e.type !== 'sound-stop').map((e) => `${e.name ?? e.type} ${fmt(e.time, 3)}`).join(', ');
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `every event at the plain sheet's time / ${v} (${times} s); length ${sheet.length} s for ${plain.length} s${sheet.stepped ? `; the same ${sheet.frameCount} drawings at the same effect ages, each shown 1/${v} as long, ${sheet.fps} fps` : `; ${sheet.frameCount} frames at ${sheet.fps} fps`}`);
  }
  if (c.case === 'mirror') {
    const cell = sheet.cell.width;
    if (plain.cell.width !== cell || sheet.pivot.x !== plain.pivot.x || sheet.frameCount !== plain.frameCount) {
      return out(false, `the mirrored sheet should differ only by the flip: cells ${cell} / ${plain.cell.width} px, pivot x ${sheet.pivot.x} / ${plain.pivot.x}, ${sheet.frameCount} / ${plain.frameCount} frames`);
    }
    // Mirrored across its forward axis (x): the plain cell turned over about the origin's row. The origin sits on a
    // pixel boundary, so row y of the mirrored cell is row (pivot.y + plain pivot.y - 1 - y) of the plain one.
    let flipped = 0; let unflipped = 0; let worst = 0;
    cells.forEach((px, i) => {
      const f = diffStats(px, flipRows(plainCells[i], cell, plain.pivot.y + sheet.pivot.y - 1), 4).mad;
      flipped += f;
      unflipped += diffStats(px, plainCells[i], 4).mad;
      worst = Math.max(worst, f);
    });
    flipped /= cells.length;
    unflipped /= cells.length;
    // The GPU's edge rules are not symmetric, so a mirrored drawing differs from the plain one turned over by a little:
    // twice the frame-match limit for the worst frame, the limit itself over all frames.
    return out(worst <= 2 * MATCH.mad && flipped <= MATCH.mad && unflipped >= 4 * Math.max(flipped, 0.05), `against the plain sheet turned over about the origin: worst frame ${fmt(worst, 3)} levels mean difference (limit ${2 * MATCH.mad}), all frames ${fmt(flipped, 3)} (limit ${MATCH.mad}); against the plain sheet as it is: ${fmt(unflipped, 3)} (at least 4 times more, or the flip shows nothing); pivot y ${sheet.pivot.y} for plain ${plain.pivot.y} in a ${cell} px cell`);
  }
  if (c.case === 'sound') {
    const bad = [];
    const said = [];
    const near = (e, p, type) => e.type === type && Math.abs(e.time - p.time) <= TIME;
    let expected = 0;
    for (const p of plain.events) {
      if (p.type === 'sound') {
        const name = soundOf(st, p.name);
        if (name === null) {
          if (sheet.events.some((e) => near(e, p, 'sound') && e.name === p.name)) bad.push(`${eventName(p)} should be silent`);
          else said.push(`${p.name} silent`);
          continue;
        }
        expected += 1;
        const s = sheet.events.find((e) => near(e, p, 'sound') && e.name === name);
        if (!s) { bad.push(`no sound ${name} at ${fmt(p.time, 3)} s in place of ${p.name}`); continue; }
        // The player sends min(1, ... x volume); a plain volume of 1 may have been held there.
        const volOk = p.volume < 0.9999 ? Math.abs(s.volume - Math.min(1, p.volume * st.volume)) <= 2e-4 : s.volume >= Math.min(1, st.volume) - 2e-4 && s.volume <= 1;
        const pitch = Math.min(4, Math.max(0.25, p.pitch * st.pitch));
        if (!volOk || Math.abs(s.pitch - pitch) > 3e-4 * pitch) bad.push(`${name} at ${fmt(p.time, 3)} s: volume ${s.volume} (plain ${p.volume}), pitch ${s.pitch} (want ${fmt(pitch, 4)})`);
        else said.push(`${p.name} -> ${name} at ${fmt(p.time, 3)} s, volume ${p.volume} -> ${s.volume}, pitch ${p.pitch} -> ${s.pitch}`);
      } else if (p.type === 'feel') {
        // core/player.ts fire(): shake, zoom and hitstop each scale their own part; all three at 0 send nothing.
        if (st.shake <= 0 && st.zoom <= 0 && st.hitstop <= 0) {
          if (sheet.events.some((e) => near(e, p, 'feel'))) bad.push(`${eventName(p)} should be gone (shake, zoom and hitstop 0)`);
          continue;
        }
        expected += 1;
        const s = sheet.events.find((e) => near(e, p, 'feel'));
        const close = (a, b) => Math.abs(a - b) <= 3e-4 * Math.max(1, Math.abs(b));
        if (!s || !close(s.shake, p.shake * st.shake) || !close(s.zoom, p.zoom * st.zoom) || !close(s.hitstop, p.hitstop * st.hitstop)) {
          bad.push(`feel at ${fmt(p.time, 3)} s: ${s ? `shake ${s.shake}, zoom ${s.zoom}, hitstop ${s.hitstop}` : 'missing'} for plain shake ${p.shake} x ${st.shake}, zoom ${p.zoom} x ${st.zoom}, hitstop ${p.hitstop} x ${st.hitstop}`);
        } else said.push(`feel shake ${p.shake} -> ${s.shake}, zoom ${p.zoom} -> ${s.zoom}, hitstop ${p.hitstop} -> ${s.hitstop}`);
      } else if (p.type === 'signal') expected += 1;
    }
    const kept = sheet.events.filter((e) => e.type !== 'sound-stop').length;
    if (kept !== expected) bad.push(`${kept} sound, feel and signal events, want ${expected}`);
    const gain = st.light * st.opacity;
    const lights = sheet.omitted.filter((m) => m.kind === 'light');
    const plainLights = plain.omitted.filter((m) => m.kind === 'light').length;
    if (gain > 0 && (lights.length !== plainLights || lights.some((m) => Math.abs(m.gain - gain) > 1e-4))) bad.push(`omitted lights ${lights.map((m) => m.gain).join(', ') || 'none'} for ${plainLights} with gain ${gain}`);
    else if (lights.length > 0) said.push(`${lights.length} omitted light(s) with gain ${gain}`);
    // Styling.flash at 0 leaves flashes out: the screen flashes the plain sheet lists are gone.
    const flashes = (s) => s.omitted.filter((m) => m.kind === 'screen' && m.flash).length;
    if (st.flash <= 0 && flashes(sheet) > 0) bad.push(`${flashes(sheet)} screen flash(es) still listed with flash 0`);
    else if (st.flash <= 0) said.push(`screen flashes ${flashes(plain)} -> 0 (flash 0)`);
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : said.join('; '));
  }
  if (c.case === 'stops-offset') {
    // The moved part: the cell grew to hold it at the same pixels per unit, and the light sits further along +x.
    const [dx] = style.parts.ring.offset;
    const moved = centroidX(sheet, cells) - centroidX(plain, plainCells);
    const ppu = sheet.pixelsPerUnit / plain.pixelsPerUnit;
    // The stops: the light of the first and of the last frames lies in the hues the stops span (10 degrees either
    // side), the last frames nearer the last stop than the first frames are; the plain sheet's light far from them.
    const half = Math.ceil(cells.length / 2);
    const early = meanHue(cells.slice(0, half));
    const late = meanHue(cells.slice(half));
    const hues = style.colors.map((s) => hueOf(...parseColor(s.color))).filter((h) => h !== null);
    const last = hues.at(-1);
    const mid = (Math.min(...hues) + Math.max(...hues)) / 2;
    const span = (Math.max(...hues) - Math.min(...hues)) / 2 + 10;
    const inside = (h) => h !== null && angle(h, mid) <= span;
    const plainOff = angle(meanHue(plainCells), mid);
    const pass = sheet.cell.width > plain.cell.width && Math.abs(ppu - 1) <= 0.01 && moved >= 0.15 * dx
      && inside(early) && inside(late) && angle(late, last) < angle(early, last) && plainOff > span + 30;
    return out(pass, `ring moved ${dx} units along: cells ${sheet.cell.width} px for ${plain.cell.width} at ${fmt(sheet.pixelsPerUnit, 3)} px per unit for ${fmt(plain.pixelsPerUnit, 3)} (within 1%), pivot x ${sheet.pivot.x}, the light's centre ${fmt(moved, 3)} units further along +x (at least ${fmt(0.15 * dx, 3)}); stops span hues ${fmt(Math.min(...hues))} to ${fmt(Math.max(...hues))}: the first frames' light at ${fmt(early)}, the last frames' at ${fmt(late)} (${fmt(angle(early, last))} then ${fmt(angle(late, last))} degrees from the last stop's), the plain sheet's ${fmt(plainOff)} from the middle of the span`);
  }
  if (c.case === 'part-clock') {
    // Every part later by d: nothing drawn before d, each frame after it the plain frame d earlier, the lights d later.
    const d = c.delay;
    const bad = [];
    let compared = 0; let after = 0; let worst = 0; let early = 0;
    sheet.frames.forEach((f, i) => {
      if (f.t < d - TIME) { early = Math.max(early, energy(cells[i])); return; }
      after += 1;
      const j = atAge(plain, f.t - d);
      if (j < 0) return;
      compared += 1;
      const s = diffStats(cells[i], plainCells[j], 4);
      worst = Math.max(worst, s.mad);
      if (s.mad > MATCH.mad || s.over16 > MATCH.over16) bad.push(`${f.name} at ${f.t} s differs from the plain frame at ${plain.frames[j].t} s (mean ${fmt(s.mad, 3)} levels)`);
    });
    if (early > 0) bad.push(`frames before ${d} s draw light (${early})`);
    if (compared < Math.max(3, after / 2)) bad.push(`only ${compared} of ${after} frames after ${d} s have a plain frame ${d} s earlier`);
    const lights = (s) => s.omitted.filter((m) => m.kind === 'light').map((m) => m.at);
    const want = lights(plain).map((a) => a + d);
    if (lights(sheet).length !== want.length || lights(sheet).some((a, i) => Math.abs(a - want[i]) > TIME)) bad.push(`omitted lights at ${lights(sheet).join(', ')} s for ${want.join(', ')}`);
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `every part ${d} s later: no light before ${d} s; ${compared} of ${after} later frames the plain frame ${d} s earlier (worst ${fmt(worst, 3)} levels); omitted lights at ${lights(sheet).join(', ')} s`);
  }
  if (c.case === 'floor') {
    // The floor lies -y / unit effect units below the origin. What falls stops there: the light only the plain sheet
    // draws is below it, the light only the floored sheet draws (resting and bouncing on it) above it.
    const depth = -style.floor.y / c.options.unit;
    const same = sheet.cell.width === plain.cell.width && sheet.pivot.y === plain.pivot.y && sheet.frameCount === plain.frameCount && sheet.play.unit === c.options.unit;
    if (!same) return out(false, `the floored sheet should keep the plain framing and frames, with play.unit ${c.options.unit}: cells ${sheet.cell.width} / ${plain.cell.width} px, pivot y ${sheet.pivot.y} / ${plain.pivot.y}, ${sheet.frameCount} / ${plain.frameCount} frames, play.unit ${sheet.play.unit}`);
    const s = belowOf(sheet, plainCells, cells, depth);
    return out(s.a >= 0.8 && s.b <= 0.3 && s.mad >= 0.05, `floor ${depth} units below the origin (y ${style.floor.y} at --unit ${c.options.unit}): of the light only the plain sheet draws, ${fmt(s.a * 100)}% is below it (at least 80%); of the light only the floored sheet draws, ${fmt(s.b * 100)}% (at most 30%: glow around what rests on it); they differ by ${fmt(s.mad, 3)} levels on average (at least 0.05)`);
  }
  if (c.case.startsWith('laid-over-')) {
    const bad = [];
    if (sheet.blend !== style.blend) bad.push(`the sheet records blend ${sheet.blend ?? 'none'} for the style's ${style.blend}`);
    // A multiply or screen sheet is laid over the picture with its own opaque image (images.multiply or images.screen),
    // the others with the premultiplied image.
    const opaque = style.blend === 'multiply' || style.blend === 'screen';
    if (opaque && !special) bad.push(`no images.${style.blend} to lay over the picture`);
    const laid = opaque && special ? special : cells;
    let worst = { mad: 0, over16: 0 };
    laid.forEach((px, i) => {
      const s = diffStats(layOver(px, c.over, sheet.blend), liveCell(over.frames[i], over.size, over.margin, sheet.cell.width), 3);
      if (s.mad > worst.mad) worst = { ...s, frame: sheet.frames[i].name };
    });
    if (worst.mad > MATCH.mad || worst.over16 > MATCH.over16) bad.push(`laid over rgb(${c.over.join(', ')}), ${worst.frame} differs from the live play drawn over it by ${fmt(worst.mad, 3)} levels on average, ${fmt(worst.over16 * 100, 2)}% of pixels over 16`);
    // What each blend means for the image itself.
    let alpha = 0; let glow = 0;
    for (const px of cells) for (let i = 0; i < px.length; i += 4) { alpha = Math.max(alpha, px[i + 3]); glow = Math.max(glow, Math.max(px[i], px[i + 1], px[i + 2]) - px[i + 3]); }
    if (style.blend === 'add' && alpha > 1) bad.push(`alpha up to ${alpha}: all added light should leave alpha at 0`);
    if (style.blend === 'normal' && glow > 2) bad.push(`colour above alpha by up to ${glow} levels: plain paint adds no light`);
    let image = `the premultiplied image (largest alpha ${alpha}, colour above alpha by at most ${glow})`;
    if (opaque && special) {
      // Recorded with the factors that lay it over exactly, recommended, opaque, and not all "no change".
      const factors = style.blend === 'multiply' ? 'DST_COLOR, ZERO' : 'ONE, ONE_MINUS_SRC_COLOR';
      const rec = sheet.images[style.blend];
      if (!rec || `${rec.blend.src}, ${rec.blend.dst}` !== factors || rec.alpha !== 'opaque' || sheet.recommended !== style.blend) bad.push(`images.${style.blend} should be recorded as opaque with (${factors}) and recommended (recommended: ${sheet.recommended})`);
      const neutral = style.blend === 'multiply' ? 255 : 0;
      let clear = 0; let same = 0; let n = 0;
      for (const px of laid) {
        for (let i = 0; i < px.length; i += 4) {
          n += 1;
          if (px[i + 3] !== 255) clear += 1;
          if (px[i] === neutral && px[i + 1] === neutral && px[i + 2] === neutral) same += 1;
        }
      }
      if (clear > 0) bad.push(`${clear} pixel(s) of images.${style.blend} are not opaque`);
      if (same === n) bad.push(`images.${style.blend} changes nothing`);
      image = `images.${style.blend} with (${factors}) (opaque; ${fmt((same / n) * 100)}% of its cells' pixels ${neutral === 255 ? 'white' : 'black'}, no change)`;
    }
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `blend "${sheet.blend}" recorded; laid over rgb(${c.over.join(', ')}) as it says with ${image}, every frame matches the live play drawn over that picture (worst ${worst.frame ?? '-'} ${fmt(worst.mad, 3)} levels, ${fmt((worst.over16 ?? 0) * 100, 3)}% over 16)`);
  }
  if (c.ref === 'take') {
    const bad = [];
    const take = varyOf(style.vary);
    const tag = `.take-${take.seed}${take.amount !== 0.5 ? `-${take.amount}` : ''}`;
    if (!name.endsWith(tag)) bad.push(`the sheet is named ${name}, not ...${tag}`);
    // The parameters it records are the take's: core/resolve.ts varied(), from what the variants under it give.
    const off = Object.entries(c.params).filter(([k, v]) => sheet.play.params[k] !== v);
    if (off.length > 0) bad.push(`play.params ${off.slice(0, 3).map(([k, v]) => `${k} ${sheet.play.params[k]} for the take's ${v}`).join(', ')}`);
    // The same sheet as those parameters given by name, and not the plain one.
    const same = sameSheet(sheet, cells, ref, refCells, 'the take\'s parameters given by name');
    bad.push(...same.bad);
    const away = apartFrom(sheet, cells, plain, plainCells);
    if (!away.differs) bad.push(`it looks like the plain sheet (mean ${fmt(away.apart, 3)} levels apart)`);
    const moved = Object.keys(c.params).filter((k) => plain.play.params[k] !== c.params[k]).length;
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `named ${name}; play.params are the take's (${moved} of ${Object.keys(c.params).length} moved: ${Object.entries(c.params).slice(0, 3).map(([k, v]) => `${k} ${fmt(plain.play.params[k], 3)} -> ${fmt(v, 3)}`).join(', ')}, ...); the same ${sheet.frameCount} frames (worst ${fmt(same.worst, 3)} levels), timing and ${sheet.events.length} events as those parameters given by name; against the plain sheet: ${sheet.frameCount} / ${plain.frameCount} frames, ${sheet.length} / ${plain.length} s, ${fmt(away.apart, 2)} levels apart`);
  }
  if (c.case === 'picture') {
    const bad = [];
    const given = sheet.style?.shapes?.[c.picture];
    if (given?.file !== PICTURE) bad.push(`the sheet's style records shapes.${c.picture} as ${JSON.stringify(given)}, not { file: "${PICTURE}" }`);
    // The picture is orange to white, the plain sheet's light is not: what the picture adds is in the picture's hues.
    const same = sameFraming(sheet, plain) && sheet.frameCount === plain.frameCount;
    if (!same) bad.push(`the sheet should keep the plain framing and frames: cells ${sheet.cell.width} / ${plain.cell.width} px, ${sheet.frameCount} / ${plain.frameCount} frames`);
    const added = same ? warmAdded(cells, plainCells) : { share: 0, mean: 0, strong: 0 };
    if (same && (added.share < 0.75 || added.strong < 10)) bad.push(`of the light it draws more than the plain sheet (${fmt(added.mean, 3)} levels on average, ${added.strong} pixels brighter by over 16 levels), ${fmt(added.share * 100)}% is in the picture's orange to yellow (want at least 75%, and 10 such pixels)`);
    if (Math.abs(sheet.length - plain.length) > TIME) bad.push(`length ${sheet.length} s for the plain sheet's ${plain.length} s`);
    return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `shapes.${c.picture} drawn with the picture ${PICTURE}: of the light it draws more than the plain sheet (${fmt(added.mean, 3)} levels on average, ${added.strong} pixels brighter by over 16 levels), ${fmt(added.share * 100)}% is in the picture's orange to yellow hues (at least 75%); the plain framing, ${sheet.frameCount} frames and length ${sheet.length} s`);
  }
  return out(false, `no proof written for case "${c.case}"`);
}

/** The proof of a combo case: each effect starts where the player starts it and is drawn as its own sheet draws it. */
function proveCombo(c, sheet, cells, refs) {
  const out = (pass, detail) => ({ name: `style-${c.case}`, pass, detail, level: pass ? 'pass' : 'fail' });
  const members = sheet.combo?.members ?? [];
  if (members.length !== refs.length) return out(false, `${members.length} effect(s) in combo.members for ${refs.length} steps`);
  let starts;
  try {
    starts = c.starts(refs.map((r) => r.sheet));
  } catch (error) {
    return out(false, `the steps' own sheets do not say when each starts: ${error instanceof Error ? error.message : String(error)}`);
  }
  const bad = [];
  members.forEach((m, i) => {
    if (m.effect !== c.combo.steps[i].effect) bad.push(`member ${i} is ${m.effect}, the step plays ${c.combo.steps[i].effect}`);
    if (Math.abs(m.start - starts[i]) > TIME) bad.push(`${m.effect} starts at ${m.start} s, the player starts it at ${fmt(starts[i], 6)} s`);
    if (Math.abs(m.duration - refs[i].sheet.length) > TIME) bad.push(`${m.effect} plays ${m.duration} s, its own sheet ${refs[i].sheet.length} s`);
  });
  const end = Math.max(...refs.map((r, i) => starts[i] + r.sheet.length));
  if (Math.abs(sheet.length - end) > TIME) bad.push(`length ${sheet.length} s, the last effect ends at ${fmt(end, 6)} s`);
  // Its events: each effect's own, at its start.
  const order = (list) => [...list].sort((a, b) => (Math.abs(a.time - b.time) > TIME ? a.time - b.time : `${a.type} ${a.name ?? ''}`.localeCompare(`${b.type} ${b.name ?? ''}`)));
  bad.push(...sameEvents(order(sheet.events), order(refs.flatMap((r, i) => r.sheet.events.map((e) => ({ ...e, time: e.time + starts[i] }))))));
  // Its frames: the effects playing at each, as their own sheets draw them at their ages, laid over one another in
  // play order; a frame is compared where every effect playing in it has a sheet of the same framing.
  const framed = refs.map((r) => sameFraming(r.sheet, sheet));
  let compared = 0; let layered = 0; let skipped = 0; let worst = 0;
  sheet.frames.forEach((f, i) => {
    const on = members.map((_, k) => ({ k, age: f.t - starts[k] })).filter(({ k, age }) => age >= -TIME && age < refs[k].sheet.length);
    if (on.some(({ k }) => !framed[k])) { skipped += 1; return; }
    const at = on.map(({ k, age }) => frameAtAge(refs[k].sheet, age));
    if (at.some((j) => j < 0)) {
      bad.push(`${f.name} at ${f.t} s: ${on.filter((_, n) => at[n] < 0).map(({ k, age }) => `${members[k].effect} at age ${fmt(age, 4)} s`).join(', ')} is not a moment its own sheet drew`);
      return;
    }
    let want = new Uint8Array(cells[i].length);
    on.forEach(({ k }, n) => { want = overCell(want, refs[k].cells[at[n]]); });
    const d = diffStats(cells[i], want, 4);
    compared += 1;
    if (on.length > 1) layered += 1;
    worst = Math.max(worst, d.mad);
    if (d.mad > MATCH.mad || d.over16 > MATCH.over16) bad.push(`${f.name} at ${f.t} s differs from ${on.map(({ k }) => members[k].effect).join(' over ') || 'nothing'} as drawn by their own sheets (mean ${fmt(d.mad, 3)} levels, ${fmt(d.over16 * 100, 2)}% over 16)`);
  });
  if (compared === 0) bad.push('no frame could be compared with the steps\' own sheets');
  if (c.whole && skipped > 0) bad.push(`${skipped} frame(s) not compared: a step's own sheet is framed differently (cells ${refs.map((r) => `${r.sheet.cell.width} px pivot ${r.sheet.pivot.x}, ${r.sheet.pivot.y}`).join('; ')} for ${sheet.cell.width} px pivot ${sheet.pivot.x}, ${sheet.pivot.y})`);
  const differ = refs.map((r, k) => (framed[k] ? null : `${members[k].effect} (its own sheet ${r.sheet.cell.width} px at ${fmt(r.sheet.pixelsPerUnit, 3)} px per unit, this one ${sheet.cell.width} px at ${fmt(sheet.pixelsPerUnit, 3)})`)).filter(Boolean);
  return out(bad.length === 0, bad.length > 0 ? bad.slice(0, 4).join('; ') : `${members.map((m) => `${m.effect} at ${fmt(m.start, 4)} s`).join(', ')} (${c.combo.chain ? 'in turn' : 'together'}) where the player starts them; length ${sheet.length} s; its ${sheet.events.length} events each effect's own at its start; ${compared} of ${sheet.frameCount} frames are the steps' own sheets at their ages (${layered} with two laid one over the other; worst ${fmt(worst, 3)} levels)${skipped > 0 ? `; ${skipped} frame(s) with ${differ.join(', ')} not compared: framed differently` : ''}`);
}

// ---------------------------------------------------------------- run

const report = { when: new Date().toISOString(), options: { ...o, out: undefined, themes, versions }, sheets: [], phaser: {} };
const rows = [];
let failed = false;
const t0 = performance.now();
const script = await bundle('tools/stage/bake-stage.ts', { only: [...new Set([...mainIds, ...cases.flatMap(caseEffects)])].map(fileOfEffect) });
const { page, problems, close } = await openPage({ script, software: o.software });
const baked = [];

/**
 * Check one bake result against the live library and record its table row, report entry and Phaser job. `label`
 * names a restyled sheet; `more(sheet, pages)` returns further checks for it.
 */
async function checkBaked(r, theme, label = '', more = null) {
  const tag = label ? { style: label } : {};
  if (r.error) {
    failed = true;
    rows.push({ effect: r.id, theme, ...tag, frames: '-', ok: false, problems: `bake failed: ${r.error}` });
    report.sheets.push({ effect: r.id, theme, ...tag, error: r.error });
    return;
  }
  const sheet = r.sheet;
  if (!sheet.bakeable) {
    const checks = sheetChecks({ sheet, schema: SCHEMA, pages: {}, live: null });
    const ok = checks.every((c) => c.level !== 'fail');
    if (!ok) failed = true;
    rows.push({ effect: r.id, theme, ...tag, frames: 'not bakeable', ok, problems: ok ? sheet.reason.slice(0, 60) : checks.filter((c) => c.level === 'fail').map((c) => c.name).join(', ') });
    report.sheets.push({ effect: r.id, theme, ...tag, bakeable: false, reason: sheet.reason, checks });
    return;
  }
  const pages = {
    premultiplied: decodeVariant(o.out, sheet.images.premultiplied.pages),
    straight: decodeVariant(o.out, sheet.images.straight.pages),
    normal: decodeVariant(o.out, sheet.images.split.normal.pages),
    add: decodeVariant(o.out, sheet.images.split.add.pages),
    ...(sheet.images.multiply ? { multiply: decodeVariant(o.out, sheet.images.multiply.pages) } : {}),
    ...(sheet.images.screen ? { screen: decodeVariant(o.out, sheet.images.screen.pages) } : {}),
  };
  const live = await liveFrames(page, sheet, r.exact, r.job);
  const keep = (e) => e.type === 'sound' || e.type === 'feel' || e.type === 'signal';
  const events = matchEvents(r.declared, r.fired.filter(keep), 1 / 240);
  if (r.firedByStop) events.byStopCall = matchEvents(r.declared, r.firedByStop.filter(keep), 1 / 240);
  const checks = sheetChecks({ sheet, schema: SCHEMA, pages, live, events });
  if (sheet.loop) checks.push(loopVariety(sheet, cellsOf(sheet, pages.premultiplied)));
  if (more) checks.push(...more(sheet, pages));
  const bad = checks.filter((c) => c.level === 'fail');
  if (bad.length > 0) failed = true;
  const match = checks.find((c) => c.name === 'frames-match-live');
  const table = checks.find((c) => c.name === 'transparency-exact')?.data ?? null;
  rows.push({
    effect: r.id, theme, ...tag, frames: sheet.frameCount, fps: sheet.fps, bakeMs: Math.round(r.ms), kb: Math.round(r.sizes.premultiplied / 1024),
    match: match ? match.detail.match(/mean ([\d.]+) levels, ([\d.]+)% of pixels over 16, largest difference (\d+)/)?.slice(1).join(' / ') : '-',
    straightMid: table ? `${table.mid.straight.mad.toFixed(2)}/${table.mid.straight.max}` : '-',
    ok: bad.length === 0, problems: bad.map((c) => c.name).join(', '),
  });
  report.sheets.push({ effect: r.id, theme, ...tag, ...(sheet.style ? { styleJson: sheet.style } : {}), bakeable: true, file: `${r.plan.name}.json`, frames: sheet.frameCount, fps: sheet.fps, bakeMs: Math.round(r.ms), bytes: r.sizes, checks });
  // Two cases may bake one sheet (the same style and theme): Phaser plays it once.
  if (!baked.some((b) => b.name === r.plan.name)) baked.push({ sheet, name: r.plan.name, exact: r.exact, job: r.job });
}

/** One restyled case: the plain sheet, the styled sheet with every check, and the proof that the style took effect. */
async function checkCase(c) {
  if (c.combo) return checkComboCase(c);
  let style = c.style;
  const it = { ...c, lightLayers: 0 };
  try {
    if (style.parts === 'named') {
      const named = namedParts(await loadDef(c.id), c.theme);
      style = { ...style, parts: named.parts };
      it.lightLayers = named.lightLayers;
    }
    if (style.parts === 'delayed') style = { ...style, parts: delayedParts(await loadDef(c.id), c.theme, c.delay) };
    if (c.picture) {
      writePicture(PICTURE);
      style = { ...style, shapes: { [c.picture]: { file: PICTURE } } };
    }
  } catch (error) {
    failed = true;
    rows.push({ effect: c.id, theme: c.theme, style: c.case, frames: '-', ok: false, problems: error instanceof Error ? error.message : String(error) });
    report.sheets.push({ effect: c.id, theme: c.theme, style: c.case, error: String(error) });
    return;
  }
  const label = `${c.case} ${styleTag(style)}`;
  const co = { ...o, ...(c.options ?? {}) };
  // The sheets only compared with go to their own folder: a case's options (a margin) would otherwise overwrite the
  // main run's sheet of the same name, which the Phaser proof then loads.
  const refDir = join(o.out, 'reference');
  const [plain] = await bakeMany([c.id], { ...co, out: refDir, theme: c.theme, style: null }, { page });
  const [styled] = await bakeMany([c.id], { ...co, theme: c.theme, style }, { page });
  // A case expected to fail because the bake refuses the style today: XFAIL with the refusal, and no further checks.
  if (c.expect === 'fail' && styled.error) {
    const check = { name: `style-${c.case}`, pass: false, level: 'xfail', detail: `the bake refused it: ${styled.error.split('. ')[0]}. Expected to fail: ${c.why}` };
    rows.push({ effect: c.id, theme: c.theme, style: label, frames: '-', ok: true, problems: 'XFAIL: bake refused' });
    report.sheets.push({ effect: c.id, theme: c.theme, style: label, refused: styled.error, checks: [check] });
    return;
  }
  // The sheet to compare with besides the plain one: the variants' preset given as the play's own style (with several,
  // the last spelled out over the others by name, as the player lays them), or the plain sheet of another theme.
  let ref = null;
  if (c.ref === 'preset') {
    const names = variantNamesOf(style);
    const { about: _about, ...preset } = (await loadDef(c.id)).variants?.[names.at(-1)] ?? {};
    const under = names.slice(0, -1);
    const spelled = { ...(under.length > 0 ? { variant: under.length === 1 ? under[0] : under } : {}), ...preset };
    [ref] = await bakeMany([c.id], { ...co, out: refDir, theme: c.theme, style: spelled }, { page });
  } else if (c.ref === 'take') {
    // The take's parameters given by name: core/resolve.ts varied(), from what the variants under it give.
    const def = await loadDef(c.id);
    const take = varyOf(style.vary);
    const base = Object.assign({}, ...variantNamesOf(style).map((n) => def.variants?.[n]?.params ?? {}));
    it.params = varied(def, take.seed, take.amount, base);
    const { vary: _vary, ...rest } = style;
    [ref] = await bakeMany([c.id], { ...co, out: refDir, theme: c.theme, style: { ...rest, params: it.params } }, { page });
  } else if (c.ref) [ref] = await bakeMany([c.id], { ...co, out: refDir, theme: c.ref.theme ?? c.theme, style: c.ref.style ?? null }, { page });
  if (ref && (ref.error || !ref.sheet.bakeable)) {
    failed = true;
    rows.push({ effect: c.id, theme: c.theme, style: label, frames: '-', ok: false, problems: `the sheet to compare with did not bake: ${ref.error ?? ref.sheet.reason}` });
    report.sheets.push({ effect: c.id, theme: c.theme, style: label, error: ref.error ?? ref.sheet.reason });
    return;
  }
  if (plain.error || !plain.sheet.bakeable) {
    failed = true;
    rows.push({ effect: c.id, theme: c.theme, style: label, frames: '-', ok: false, problems: `the plain sheet to compare with did not bake: ${plain.error ?? plain.sheet.reason}` });
    report.sheets.push({ effect: c.id, theme: c.theme, style: label, error: plain.error ?? plain.sheet.reason });
    return;
  }
  const plainCells = cellsOf(plain.sheet, decodeVariant(refDir, plain.sheet.images.premultiplied.pages));
  const against = ref ? { name: styled.plan?.name, ref: ref.sheet, refCells: cellsOf(ref.sheet, decodeVariant(refDir, ref.sheet.images.premultiplied.pages)) } : { name: styled.plan?.name };
  // The live play drawn over the case's picture, for the laid-over checks.
  if (c.over && !styled.error && styled.sheet.bakeable) against.over = await liveFrames(page, styled.sheet, styled.exact, styled.job, c.over);
  await checkBaked(styled, c.theme, label, (sheet, pages) => [proveStyle(it, style, sheet, cellsOf(sheet, pages.premultiplied), plain.sheet, plainCells, { ...against, special: pages[sheet.blend] ? cellsOf(sheet, pages[sheet.blend]) : null })]);
}

/**
 * One combo case: each step baked as a sheet of its own (its style over the combo's), the combo baked as one sheet with
 * every check, and the proof that it plays each effect where the player starts it, as its own sheet draws it.
 */
async function checkComboCase(c) {
  const label = `${c.case} ${c.name}`;
  const co = { ...o, ...(c.options ?? {}), theme: c.theme, style: null, params: {}, combo: null };
  const refDir = join(o.out, 'reference');
  const fail = (problem) => {
    failed = true;
    rows.push({ effect: c.name, theme: c.theme, style: label, frames: '-', ok: false, problems: problem });
    report.sheets.push({ effect: c.name, theme: c.theme, style: label, error: problem });
  };
  let combo;
  try {
    combo = checkCombo(c.combo, `case ${c.case}`);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
    return;
  }
  const refs = [];
  for (const step of c.combo.steps) {
    const { effect, after: _after, delay: _delay, seed: _seed, text: _text, ...own } = step;
    const style = { ...(c.combo.style ?? {}), ...own };
    const [ref] = await bakeMany([effect], { ...co, out: refDir, style: Object.keys(style).length > 0 ? style : null }, { page });
    if (ref.error || !ref.sheet.bakeable) {
      fail(`the sheet of ${effect} to compare with did not bake: ${ref.error ?? ref.sheet.reason}`);
      return;
    }
    refs.push({ sheet: ref.sheet, cells: cellsOf(ref.sheet, decodeVariant(refDir, ref.sheet.images.premultiplied.pages)) });
  }
  const [baked] = await bakeMany([], { ...co, combo: { name: c.name, combo } }, { page });
  await checkBaked(baked, c.theme, label, (sheet, pages) => [proveCombo(c, sheet, cellsOf(sheet, pages.premultiplied), refs)]);
}

try {
  report.gpu = await page.evaluate(() => window.__bake.gpu());
  for (const theme of mainIds.length > 0 ? themes : []) {
    const results = await bakeMany(mainIds, { ...o, theme }, { page });
    for (const r of results) await checkBaked(r, theme, o.style ? `style-${styleTag(o.style)}` : '');
  }
  for (const c of cases) await checkCase(c);
} finally {
  await close();
}
if (problems.length > 0) {
  failed = true;
  console.log(`Browser problems during baking:\n${problems.join('\n')}`);
}
console.table(rows);
for (const s of report.sheets) {
  for (const c of s.checks ?? []) if (c.level === 'fail' || c.level === 'warn') console.log(`${c.level.toUpperCase()} ${s.effect} [${s.theme}${s.style ? ` ${s.style}` : ''}] ${c.name}: ${c.detail}`);
}
for (const s of report.sheets) {
  for (const c of s.checks ?? []) if (c.name.startsWith('style-') && (c.level === 'pass' || c.level === 'xfail')) console.log(`${c.level === 'xfail' ? 'XFAIL' : 'PASS'} ${s.effect} [${s.theme} ${s.style}] ${c.name}: ${c.detail}`);
}
const levels = report.sheets.flatMap((s) => (s.checks ?? []).map((c) => c.level));
const count = (l) => levels.filter((x) => x === l).length;
const sheetsOk = report.sheets.filter((s) => !s.error && (s.checks ?? []).every((c) => c.level !== 'fail')).length;
console.log(`Sheets: ${sheetsOk} of ${report.sheets.length} without a failed check. Checks: ${count('pass')} pass, ${count('warn')} warn, ${count('fail')} fail, ${count('xfail')} expected-to-fail.`);

// The engine proof.
for (const version of versions) {
  const proof = await proveInPhaser({ version, sheets: baked, dir: o.out, software: o.software, margin: MARGIN });
  report.phaser[version] = proof.summary;
  if (!proof.ok) failed = true;
  console.log(`\nPhaser ${proof.summary.version} (${proof.summary.renderer}): played through this.load.atlas + this.anims, sought through game.step`);
  console.table(proof.rows);
  for (const line of proof.problems) console.log(`PROBLEM ${line}`);
  for (const line of proof.notes) console.log(`NOTE ${line}`);
}
writeFileSync(join(o.out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`\nReport: ${join(o.out, 'report.json')}  (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS');
process.exit(failed ? 1 : 0);
