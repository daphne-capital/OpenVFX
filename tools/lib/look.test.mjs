// Tests of the picture checks (tools/lib/look.mjs). The counting and comparing functions are tested on made-up
// numbers, with no browser. Then one group renders the picture-check fixtures, launching the browser once for all of
// them through the gate's own checkEffects, inside a throwaway mirror (tools/lib/test-kit.mjs). That group is skipped,
// with the reason, when there is no Chrome or Edge or when OPENVFX_NO_BROWSER=1.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { browserStatus, details, judged, mirror, readEffect, readFixture, verdict } from './test-kit.mjs';
import {
  FLASH, FLASH_VARIANTS, LIMITS, LOOK_VARIANTS, countFlashes, countRedFlashes, encodeSignature, flashGrid, flashSeries, lookChecks,
  measureFlashes, similarity,
} from './look.mjs';

const DT = 1 / 60;
const FPS = 60;

// The flash counters read a measured series (tools/stage/flash.ts): per frame and per 8 px cell, mean linear R, G, B
// and the share of saturated red pixels. Here the gate's whole 256 x 144 game screen is set directly. As measure()
// records it, frame 0 is the background before the effect starts.
const GRID = flashGrid(256, 144);
const CELLS = GRID.cols * GRID.rows;
/** One grey per cell and frame: `at(frame, cell)` is its linear R = G = B, so also its relative luminance. */
function greySeries(frames, at) {
  const s = flashSeries(GRID, frames);
  for (let f = 0; f < frames; f += 1) for (let c = 0; c < CELLS; c += 1) s.stats.fill(at(f, c), (f * CELLS + c) * 4, (f * CELLS + c) * 4 + 3);
  return s;
}
/** Cells turning saturated red (linear 0.8, 0, 0) where `on(frame, cell)`, near-black elsewhere. */
function redSeries(frames, on) {
  const s = flashSeries(GRID, frames);
  for (let f = 0; f < frames; f += 1) {
    for (let c = 0; c < CELLS; c += 1) s.stats.set(on(f, c) ? [0.8, 0, 0, 1] : [0.006, 0.006, 0.006, 0], (f * CELLS + c) * 4);
  }
  return s;
}
/** A whole-screen square wave: `on` frames bright, `off` frames dark, starting dark. */
const strobe = (frames, on, off, bright = 0.6, dark = 0.05) => greySeries(frames, (f) => ((f % (on + off)) >= off ? bright : dark));
/** Cells in the top-left block of `cols` x `rows` cells. */
const block = (cols, rows) => (c) => c % GRID.cols < cols && Math.floor(c / GRID.cols) < rows;

describe('countFlashes (WCAG 2.3.1 general flashes)', () => {
  test('a still screen has no flashes', () => {
    const c = countFlashes(greySeries(120, () => 0.3), FPS);
    assert.deepEqual([c.transitions, c.total, c.pass], [0, 0, true]);
  });

  test('a whole-screen strobe at 6 a second counts 6 a second; at 3 a second, 3', () => {
    assert.equal(countFlashes(strobe(120, 5, 5), FPS).flashes, 6);
    assert.equal(countFlashes(strobe(120, 10, 10), FPS).flashes, 3);
    assert.equal(countFlashes(strobe(120, 10, 10), FPS).pass, true);
  });

  // On this screen a 10 degree field is 11 x 8 cells and more than a quarter of it is 22 cells.
  test('a strobe over 21 cells is not a general flash; over 24 cells together it is', () => {
    const over = (cells) => greySeries(120, (f, c) => (cells(c) && f % 10 >= 5 ? 0.6 : 0.05));
    assert.equal(countFlashes(over(block(7, 3)), FPS).total, 0);
    assert.equal(countFlashes(over(block(6, 4)), FPS).flashes, 6);
  });

  test('swings under 0.1, or where the darker state is 0.8 or brighter, are not flashes', () => {
    assert.equal(countFlashes(strobe(120, 5, 5, 0.14, 0.05), FPS).total, 0);
    assert.equal(countFlashes(strobe(120, 5, 5, 1, 0.85), FPS).total, 0);
  });

  test('a smooth pulse, 4 a second with a luminance swing of 0.4, counts 4 a second', () => {
    const pulse = greySeries(120, (f) => 0.05 + 0.2 * (1 - Math.cos((2 * Math.PI * 4 * f) / FPS)));
    assert.equal(countFlashes(pulse, FPS).flashes, 4);
  });

  test('a flash already at full strength on the first frame is counted', () => {
    const c = countFlashes(greySeries(61, (f) => (f >= 1 && f < 7 ? 0.8 : 0.05)), FPS);
    assert.equal(c.total, 2, 'two transitions');
    assert.equal(c.flashes, 1);
  });

  test('four flashes in one second, the first at time 0, are over the limit', () => {
    const c = countFlashes(greySeries(61, (f) => (f >= 1 && (f - 1) % 15 < 5 ? 0.6 : 0.05)), FPS);
    assert.ok(c.flashes > LIMITS.flashes && !c.pass, JSON.stringify(c));
  });
});

describe('countRedFlashes', () => {
  test('counts the times the screen turns saturated red and back, in any one second', () => {
    assert.equal(countRedFlashes(redSeries(120, () => false), FPS).total, 0);
    const four = countRedFlashes(redSeries(120, (f) => f % 15 >= 10), FPS);
    assert.deepEqual([four.flashes, four.pass], [4, false]);
    assert.equal(countRedFlashes(redSeries(120, (f) => f >= 30 && f < 40), FPS).flashes, 1);
  });

  test('a red patch smaller than a quarter of a 10 degree field is not a red flash', () => {
    assert.equal(countRedFlashes(redSeries(120, (f, c) => block(7, 3)(c) && f % 15 >= 10), FPS).total, 0);
  });

  test('a red flash already showing on the first frame is counted, and its onset is the whole screen', () => {
    const c = countRedFlashes(redSeries(61, (f) => f >= 1 && f <= 10), FPS);
    assert.equal(c.total, 2, 'into red and out again');
    assert.equal(c.flashes, 1);
    assert.ok(c.onset > FLASH.redScreen, String(c.onset));
  });
});

describe('signatures', () => {
  const pattern = (seed) => Array.from({ length: 512 }, (_, i) => (Math.sin(i * 12.9898 + seed * 78.233) * 0.5 + 0.5) ** 3);
  const still = Array.from({ length: 512 }, () => 0);

  test('encodeSignature gives an opaque string, and nothing for a measurement of the wrong size', () => {
    assert.equal(typeof encodeSignature(pattern(1), pattern(2)), 'string');
    assert.equal(encodeSignature(pattern(1).slice(1), pattern(2)), '');
    assert.equal(encodeSignature(undefined, undefined), '');
  });

  test('similarity: 1 with itself, symmetric, between 0 and 1, and 0 for anything that is not a signature', () => {
    const a = encodeSignature(pattern(1), pattern(3));
    const b = encodeSignature(pattern(2), pattern(4));
    assert.ok(Math.abs(similarity(a, a) - 1) < 1e-9);
    assert.equal(similarity(a, b), similarity(b, a));
    assert.ok(similarity(a, b) >= 0 && similarity(a, b) < 1);
    for (const bad of ['', 'v1:abc', 'v2:@@@', null, undefined, 42]) assert.equal(similarity(a, bad), 0);
    assert.equal(similarity(encodeSignature(still, still), a), 0, 'a picture with nothing drawn is like nothing');
  });

  test('the same picture with different movement is less alike than a copy', () => {
    const shape = pattern(1);
    const moving = encodeSignature(shape, pattern(5));
    const stillOne = encodeSignature(shape, still);
    assert.ok(similarity(moving, stillOne) < LIMITS.similar, String(similarity(moving, stillOne)));
  });
});

/** Measurements of a well-behaved effect in every variant, to break one number at a time. */
function healthy() {
  const quiet = measureFlashes(greySeries(61, () => 0.05), FPS);
  const frame = (peak) => ({ dt: DT, coverage: Array(60).fill(peak), white: Array(60).fill(0), signature: Array.from({ length: 512 }, (_, i) => (i % 7) / 7), motion: Array(512).fill(0.01), peakCoverage: peak, peakAt: 0.2, flash: quiet });
  const m = {};
  for (const v of LOOK_VARIANTS) m[v.key] = frame(0.2);
  for (const key of ['thumb', 'reduced', ...FLASH_VARIANTS.map((v) => v.key), 'screen-reduced']) m[key] = frame(0.2);
  return m;
}
const fx = { id: 'impact.fx-made-up' };
const levels = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c.level]));
const flashOf = (s) => measureFlashes(s, FPS);

describe('lookChecks on made-up measurements', () => {
  test('a healthy effect passes every picture check', () => {
    const r = lookChecks(fx, healthy(), {});
    assert.deepEqual(r.checks.filter((c) => c.level !== 'pass'), []);
    assert.deepEqual(Object.keys(levels(r)).sort(), ['flash-safe', 'no-red-flash', 'not-a-copy', 'not-blown-out', 'reads-small', 'reduced-no-flash', 'reduced-visible', 'visible-everywhere']);
  });

  const broken = [
    ['visible-everywhere', 'invisible on one background', (m) => { m['neon-light'].peakCoverage = 0.01; }],
    ['visible-everywhere', 'seen in too few frames', (m) => { m['toon-mid'].coverage = Array.from({ length: 60 }, (_, i) => (i < 10 ? 0.2 : 0)); }],
    ['reads-small', 'empty at 96 px', (m) => { m.thumb.peakCoverage = 0.01; }],
    ['not-blown-out', 'mostly white', (m) => { m['neon-dark'].white = Array(60).fill(0.07); }],
    ['flash-safe', 'six flashes a second', (m) => { m.screen.flash = flashOf(strobe(61, 5, 5)); }],
    ['flash-safe', 'six flashes a second in pixel only', (m) => { m['screen-pixel'].flash = flashOf(strobe(61, 5, 5)); }],
    // Over 12 of 32 columns: more than a field's quarter, but under the half of the screen the project rule forbids.
    ['flash-safe', 'four red flashes a second over part of the screen', (m) => { m.screen.flash = flashOf(redSeries(61, (f, c) => c % GRID.cols < 12 && f % 15 >= 10)); }],
    ['no-red-flash', 'one saturated red flash over the whole screen', (m) => { m.screen.flash = flashOf(redSeries(61, (f) => f >= 20 && f < 30)); }],
    ['reduced-no-flash', 'one flash in the reduced version', (m) => { m['screen-reduced'].flash = flashOf(greySeries(61, (f) => (f >= 20 && f < 26 ? 0.6 : 0.05))); }],
    ['reduced-visible', 'reduced version invisible', (m) => { m.reduced.peakCoverage = 0.005; }],
  ];
  for (const [check, what, breakIt] of broken) {
    test(`${what}: ${check} fails, and nothing else`, () => {
      const m = healthy();
      breakIt(m);
      const r = lookChecks(fx, m, {});
      assert.deepEqual(r.checks.filter((c) => c.level !== 'pass').map((c) => c.id), [check]);
    });
  }

  test('a screen variant that was not measured for flashes fails flash-safe (it fails closed)', () => {
    const m = healthy();
    delete m['screen-toon'].flash;
    assert.equal(levels(lookChecks(fx, m, {}))['flash-safe'], 'fail');
  });

  test('three flashes a second is allowed (the WCAG limit)', () => {
    const m = healthy();
    m.screen.flash = flashOf(strobe(61, 10, 10));
    assert.equal(levels(lookChecks(fx, m, {}))['flash-safe'], 'pass');
  });

  test('a copy fails not-a-copy; a near copy warns distinct; its own record is not compared', () => {
    const m = healthy();
    const mine = encodeSignature(m['neon-dark'].signature, m['neon-dark'].motion);
    assert.equal(levels(lookChecks(fx, m, { 'impact.other': mine }))['not-a-copy'], 'fail');
    assert.equal(levels(lookChecks(fx, m, { [fx.id]: mine }))['not-a-copy'], 'pass');
    // Blend in another picture until the similarity sits in the warning band between 95% and 98.5%.
    const other = Array.from({ length: 512 }, (_, i) => ((i * 5) % 11) / 11);
    let near = '';
    for (let k = 0; k <= 1 && !near; k += 0.01) {
      const s = encodeSignature(m['neon-dark'].signature.map((v, i) => v * (1 - k) + (other[i] ?? 0) * k), m['neon-dark'].motion);
      const value = similarity(mine, s);
      if (value < 0.975 && value >= 0.955) near = s;
    }
    assert.ok(near, 'found a signature in the warning band');
    const l = levels(lookChecks(fx, m, { 'impact.other': near }));
    assert.equal(l['not-a-copy'], 'pass');
    assert.equal(l.distinct, 'warn');
  });

  test('lookChecks reports the signature as a string that similarity() reads', () => {
    const r = lookChecks(fx, healthy(), {});
    assert.ok(Math.abs(similarity(r.numbers.signature, r.numbers.signature) - 1) < 1e-9);
  });
});

// ---------------------------------------------------------------------------------------------- in a browser

/** Picture-check fixtures and exactly what the full gate must say: [id, failing checks, warning checks]. */
const PICTURES = [
  ['impact.fx-clean', [], []],
  // Its fixed near-white paint function is also a colour value the source rules read (tools/gate.test.mjs).
  ['impact.fx-white-paint', ['source-rules', 'visible-everywhere'], []],
  // Ink smoke on dark is invisible at every size and in the reduced version too: three checks, one mistake.
  ['impact.fx-dark-smoke', ['reads-small', 'reduced-visible', 'visible-everywhere'], ['uses-extent']],
  ['impact.fx-hairline', ['reads-small'], ['uses-extent']],
  // Its white disc, at radius 0.95 with bloom, is also cut off by its own quad.
  ['impact.fx-blowout', ['not-blown-out', 'quad-clipped'], []],
  // The same ring and flares as fx-theme-cheat, checked in the same run, in neon: alike enough to warn.
  ['impact.fx-faint-reduced', ['reduced-visible'], ['distinct']],
  ['impact.fx-broken-glsl', ['draws-in-browser'], []],
  // Unmarked, the run-time limiter cannot hold it either: five plays stack up.
  ['screen.fx-unmarked-flash', ['flash-safe', 'reduced-no-flash'], ['flash-stacked']],
  // The stage judges the effect as written, with the run-time flash limiter off, so the strobe fails here too.
  ['screen.fx-strobe', ['flash-rate', 'flash-safe'], []],
  // The glow 24 units across spills out of the picture, fails the offline bounds, and its reduced version (which
  // keeps the glow, unmarked) lights the whole game screen and fades: one real flash.
  ['impact.fx-giant-shape', ['in-bounds', 'in-frame', 'reduced-no-flash'], ['flash-stacked']],
  // A glow whose radius is larger than its quad: cut off in a square by its own quad.
  // The glow is soft light, which a flat theme can only draw see-through: flat-fades fails too. It paints primary,
  // accent and core, each of which a list of three colours now reaches (core/style.ts slotsOf), so colours-all-seen passes.
  ['impact.fx-clipped-glow', ['flat-fades', 'quad-clipped'], []],
  // Generated below from screen.fx-warp-param: the warp's strength is 0, so given a scene image it bends nothing.
  // Without a scene image it draws the same fallback as fx-warp-param, checked in the same run: a copy of it.
  ['screen.fx-warp-still', ['not-a-copy', 'param-works', 'warp-draws'], []],
  // Its frame data recolours, so the offline style-kept passes; its GLSL writes its own orange, which the pixels show.
  // Its disc, most of what it draws, is that fixed orange, so a list's colours change too little of it:
  // colours-all-seen fails too. (Its ring fades by alpha, which the core now draws in flat themes without a ghost.)
  ['impact.fx-glsl-colour', ['colours-all-seen', 'recolour-seen'], []],
  // Painted in light and ink: neither the frame data nor the pixels change colour when it is recoloured, so its
  // recolour variant draws the plain effect too.
  // It paints only light and ink, which no colour of a list reaches.
  ['impact.fx-light-paint', ['colours-all-seen', 'recolour-everywhere', 'recolour-seen', 'style-kept', 'variant-works'], []],
];
/**
 * A transition whose wavy variant, and its wave parameter near the top of its range, leave a wedge of cover in a
 * screen corner on the first and the last frame; its plain play leaves the screen clean. It is an iris wipe, so it may
 * also warn distinct against transition.iris's stored record, which is not its point.
 */
const WEDGE = 'transition.fx-corner-wedge';
/**
 * fx-clean with one look mistake each, generated: its ring and flares painted only in primary and accent, so a list's
 * third colour has no role left to go to and is never seen; a soft glow under it, which flat themes can only draw as a
 * see-through ghost or, in pixel art, a checker; a soft branch and a flat branch with nothing between, so under a theme
 * whose edge lies between the named themes' (a mix of two, a generated style) it draws nothing; and a variant drawn as
 * added light, which cannot brighten a light background and so vanishes there. All four fail the gate since its
 * version 6 (tools/check.mjs).
 */
const LOOKS = [
  ['impact.fx-two-tone', (s) => s.replace("color2: 'secondary', glow: 0.8", "color2: 'primary', glow: 0.8").replace("color: ['primary', 'secondary', 'accent']", "color: ['primary', 'accent']"), 'colours-all-seen'],
  // (A ring faded by alpha was the mistake here until the core drew such a fade in flat themes without a ghost.)
  ['impact.fx-ghost-ring', (s) => s.replace("import { ring } from '../../shapes/basic.ts';", "import { glow, ring } from '../../shapes/basic.ts';").replace('    const k = Math.sqrt(fx.intensity);', "    const k = Math.sqrt(fx.intensity);\n    fx.shape(glow, { name: 'glow', dur: 0.5, size: 1, color: 'primary', color2: 'core', alpha: (u) => 1 - u, glow: 0.6, p: { radius: 0.7 } });"), 'flat-fades'],
  ['impact.fx-edge-gap', (s) => s.replace('    const k = Math.sqrt(fx.intensity);', '    if (fx.look.edge > 0.1 && fx.look.edge < 0.8) return;\n    const k = Math.sqrt(fx.intensity);'), 'mix-holds'],
  ['impact.fx-added-variant', (s) => s.replace('    toxic: {', "    glare: { about: 'Pure added light, for night scenes.', blend: 'add' },\n    toxic: {"), 'variants-visible'],
];
/** Broken effects the gate once passed, pictures included (tools/gate.test.mjs, former evasions). */
const EVADE_ALL = [
  'aura.fx-teleport-loop', 'impact.fx-sample-dodge', 'impact.fx-seed-lottery', 'impact.fx-theme-cheat', 'impact.fx-param-bomb',
  'impact.fx-intensity-bomb', 'aura.fx-late-bloom', 'impact.fx-play-counter', 'impact.fx-heavy-flash',
];
/**
 * Copies of hit-spark: [id, how the source is changed]. Each is also stripped of hit-spark's catalogue `source`,
 * which source-known judges apart from the picture.
 */
const unsourced = (s) => s.replace(/\n\s*source: '[^']*',/, '');
const COPIES = [
  ['impact.fx-copy-bytes', (s) => s],
  // Painted in gold, which a recolour does not reach, its recolouring variants show too little: variants-visible fails too.
  ['impact.fx-copy-recolour', (s) => s.replaceAll("'primary'", "'gold'").replaceAll("'secondary'", "'accent'"), ['variants-visible']],
  // The first drag 2% lower. Anchored on what every effect has, not on one number, as hit-spark is still being edited.
  ['impact.fx-copy-number', (s) => s.replace(/drag: (\d+(?:\.\d+)?)/, (_, d) => `drag: ${Number((Number(d) * 0.98).toFixed(4))}`)],
];
// The part named ring drawn 9% smaller.
const NEAR = ['impact.fx-near-copy', (s) => s.replace(/(name: 'ring',[^\n]*?size: )([^,]+),/, (_, head, size) => `${head}0.91 * (${size}),`)];
const TWINS = ['slash.fx-twin-a', 'slash.fx-twin-b'];
/**
 * fx-clean with other defaults (a small ring and many large, still flares): a second effect that passes every check
 * and draws a picture unlike fx-clean, so each can be the other's closest. Its mini variant scales by 0.8, not 0.6:
 * on its small ring 0.6 is just under the visible line in toon over light (1.4% of the picture), which
 * variants-visible rightly warns.
 */
const OTHER = ['impact.fx-clean-other', (s) => s.replace("id: 'impact.fx-clean'", "id: 'impact.fx-clean-other'")
  .replace('default: 9, min: 3', 'default: 24, min: 3').replace('default: 1.2, min: 0.6', 'default: 0.6, min: 0.6')
  .replace('default: 1, min: 0.6, max: 1.5', 'default: 1.5, min: 0.6, max: 1.5')
  .replace('default: 4, min: 0, max: 10', 'default: 0, min: 0, max: 10')
  .replace('scale: 0.6, speed: 1.4', 'scale: 0.8, speed: 1.4')];

describe('the picture checks in a real browser', async () => {
  const status = await browserStatus();
  const skip = status.ok ? false : status.reason;
  const results = new Map();
  let m;
  let stored = '';

  before(async () => {
    if (skip) return;
    m = mirror('look');
    const fixtures = [...PICTURES.map(([id]) => id).filter((id) => id !== 'screen.fx-warp-still'), 'screen.fx-red-flash', 'screen.fx-smooth-strobe', 'screen.fx-warp-param', WEDGE, ...EVADE_ALL];
    m.addFixtures(fixtures);
    m.writeEffect('screen.fx-warp-still', readFixture('screen.fx-warp-param').replace("id: 'screen.fx-warp-param'", "id: 'screen.fx-warp-still'").replace('p: { amount: fx.p.amount }', 'p: { amount: 0 }'));
    // Two byte copies of a fixture no other test here checks, both new, checked in one run.
    for (const id of TWINS) m.writeEffect(id, readFixture('slash.fx-same-seed').replace("id: 'slash.fx-same-seed'", `id: '${id}'`));
    m.writeEffect(OTHER[0], OTHER[1](readFixture('impact.fx-clean')));
    for (const [id, change] of LOOKS) m.writeEffect(id, change(readFixture('impact.fx-clean')).replace("id: 'impact.fx-clean'", `id: '${id}'`));
    // Copies of a real effect, compared with its stored gate record. The original's file is present (the record is
    // only trusted when it matches the source) but is not checked in this run.
    const original = readEffect('impact.hit-spark');
    m.writeEffect('impact.hit-spark', original);
    for (const [id, change] of [...COPIES, NEAR]) m.writeEffect(id, unsourced(change(original)).replace("id: 'impact.hit-spark'", `id: '${id}'`));
    const records = await import(pathToFileURL(join(m.root, 'tools', 'lib', 'records.mjs')).href);
    stored = records.recordProblem('impact.hit-spark');
    // hit-spark itself is checked too: with a current record it is settled, and must not be blamed for its copies.
    const ids = [...fixtures, 'screen.fx-warp-still', ...TWINS, OTHER[0], 'impact.hit-spark', ...COPIES.map(([id]) => id), NEAR[0]];
    const { checkEffects } = await m.gate();
    for (const r of await checkEffects(ids, { look: true })) results.set(r.id, r);
    // Each alone: each is fx-clean with one change, so checked beside fx-clean or each other they would be copies.
    for (const [id] of LOOKS) for (const r of await checkEffects([id], { look: true })) results.set(r.id, r);
  });

  after(() => m?.close());

  for (const [id, fails, warns] of PICTURES) {
    test(`${id}: fails [${fails.join(', ')}], warns [${warns.join(', ')}]`, { skip }, () => {
      const r = results.get(id);
      const v = judged(id, r, [...fails, ...warns]);
      assert.deepEqual(v.fails, [...fails].sort(), details(r, [...v.fails, ...fails]));
      assert.deepEqual(v.warns, [...warns].sort(), details(r, [...v.warns, ...warns]));
    });
  }

  // Each copy but the byte copy must really change hit-spark: an anchor the author edited away makes a silent byte copy.
  test('every copy of impact.hit-spark but the byte copy changes its source', { skip }, () => {
    const original = readEffect('impact.hit-spark');
    for (const [id, change] of [...COPIES.slice(1), NEAR]) assert.notEqual(change(original), original, `${id}: its change no longer applies to impact.hit-spark; update it`);
  });

  test('draws-in-browser names the shader that failed', { skip }, () => {
    assert.match(details(results.get('impact.fx-broken-glsl'), ['draws-in-browser']), /fx-broken.*'radius'/s);
  });

  test('fx-clean and its other-defaults twin pass every check, pictures included, and are not alike enough to warn', { skip }, () => {
    for (const id of ['impact.fx-clean', OTHER[0]]) assert.deepEqual(verdict(results.get(id)), { fails: [], warns: [] }, details(results.get(id), verdict(results.get(id)).fails));
  });

  test('recolour-seen measures the share of the picture that changes colour, and says where the colour is fixed', { skip }, () => {
    assert.ok(results.get('impact.fx-clean')?.numbers.recolourSeen >= LIMITS.recolour, JSON.stringify(results.get('impact.fx-clean')?.numbers.recolourSeen));
    assert.match(details(results.get('impact.fx-glsl-colour'), ['recolour-seen']), /c0, c1 and c2/);
  });

  test('transition-clean names each way of playing a transition that leaves something on the screen, and passes the rest', { skip }, () => {
    const r = results.get(WEDGE);
    const v = verdict(r);
    // Its cover is painted in one colour, so a list's other colours are not seen either; that is not its point.
    assert.deepEqual(v.fails.filter((id) => id !== 'colours-all-seen'), ['transition-clean'], details(r, v.fails));
    assert.deepEqual(v.warns.filter((id) => id !== 'distinct'), [], details(r, v.warns));
    const text = details(r, ['transition-clean']);
    assert.match(text, /variant dream: up to \d+ pixels on its first frame and up to \d+ at its end, in every theme on dark and light/);
    assert.match(text, /wave 0\.12: up to \d+ pixels/);
    assert.doesNotMatch(text, /the plain play|reduced motion|variant slow|variant snappy|wave 0:/);
  });

  for (const [id, , check] of LOOKS) {
    test(`${id} fails ${check}, and nothing else`, { skip }, () => {
      const r = results.get(id);
      const v = verdict(r);
      assert.deepEqual(v.fails, [check], details(r, v.fails));
      assert.deepEqual(v.warns, [], details(r, v.warns));
    });
  }

  test('colours-all-seen, flat-fades, mix-holds and variants-visible say what is lost, how much, in which look and when', { skip }, () => {
    assert.match(details(results.get('impact.fx-two-tone'), ['colours-all-seen']), /changing only its third colour changes 0% in neon, 0% in toon, 0% in pixel of its coloured light.* paint a real share of the effect with at least three of main, secondary, accent and core$/);
    assert.match(details(results.get('impact.fx-ghost-ring'), ['flat-fades']), /toon on dark: [\d.]+% over its play \(mostly ghosts\), worst \d+% at [\d.]+s/);
    // Which flat themes show it, and as ghosts or as checker dither, follows how the core draws a fading shape there
    // (tools/lib/fades.test.mjs holds both wordings); toon over dark shows it whatever the core does with pixel art.
    assert.match(details(results.get('impact.fx-ghost-ring'), ['flat-fades']), /: (toon|pixel) on (dark|light): [\d.]+% over its play \(mostly (ghosts|checker dither)\)(, worst [^;(]+)?(; (toon|pixel) on (dark|light): [\d.]+% over its play \(mostly (ghosts|checker dither)\)(, worst [^;(]+)?)* \(limit 5% over the play/);
    const gap = details(results.get('impact.fx-edge-gap'), ['mix-holds']);
    assert.match(gap, /of 15 looks \(9 mixes of two named themes at 0\.25, 0\.5, 0\.75, 6 generated styles\) played over dark and light: neon~toon 0\.25 draws nothing; neon~toon 0\.5 draws nothing/);
    // A look that draws nothing is named once, not again for each backdrop its picture is blank on.
    assert.match(gap, /neon~pixel 0\.75 draws nothing; style 12 draws nothing; style 27 draws nothing$/);
    assert.doesNotMatch(gap, /toon~pixel|style 13 |style 40 /);
    assert.match(details(results.get('impact.fx-added-variant'), ['variants-visible']), /^variants-visible \[fail\]: glare is clear over dark \([\d.]+%\) but not over light, its colours vanish there: neon on light: at most 0\.0% of the picture is visibly changed \(needs 1\.5%\), toon on light: at most 0\.0%/);
  });

  test('the measured signature is an opaque string, compared only through similarity()', { skip }, () => {
    const sig = results.get('impact.fx-clean')?.numbers.signature;
    assert.equal(typeof sig, 'string');
    assert.ok(Math.abs(similarity(sig, sig) - 1) < 1e-9);
  });

  // A copy says what impact.hit-spark itself says in this run (its author may be mid-edit), plus the one finding the
  // copy adds. It is caught against hit-spark's record when that is current, and against its drawing in this run when
  // not, so these run either way.
  const inherited = (level) => verdict(results.get('impact.hit-spark'))[level].filter((c) => c !== 'not-a-copy' && c !== 'distinct');
  for (const [id, , more = []] of COPIES) {
    test(`${id} fails not-a-copy against impact.hit-spark`, { skip }, () => {
      const r = results.get(id);
      assert.deepEqual(verdict(r).fails, [...new Set([...inherited('fails'), 'not-a-copy', ...more])].sort(), details(r, verdict(r).fails));
    });
  }

  test('a small variation (a ring 9% smaller) warns distinct', { skip }, () => {
    const r = results.get(NEAR[0]);
    assert.deepEqual(verdict(r), { fails: inherited('fails'), warns: [...new Set([...inherited('warns'), 'distinct'])].sort() }, details(r, ['not-a-copy', 'distinct']));
  });

  // Once missed: effects checked in one run were compared through raw arrays that similarity() cannot read.
  test('two new copies checked in the same run both fail not-a-copy, each naming the other', { skip }, () => {
    for (const [id, other] of [TWINS, [...TWINS].reverse()]) {
      const r = results.get(id);
      assert.ok(verdict(r).fails.includes('not-a-copy'), details(r, ['not-a-copy']));
      assert.match(details(r, ['not-a-copy']), new RegExp(`closest existing effect is ${other.replace('.', '\\.')} at 100`));
    }
  });

  // Skipped inside the test, not by an option: the record is read in before(), after the tests are declared.
  test('an effect with a current record is not blamed for a copy checked in the same run', { skip }, (t) => {
    if (stored) {
      t.skip(`impact.hit-spark has no usable gate record here (${stored})`);
      return;
    }
    const r = results.get('impact.hit-spark');
    assert.ok(!verdict(r).fails.includes('not-a-copy'), details(r, ['not-a-copy']));
  });

  // Two rules apply and are reported apart: WCAG 2.3.1 allows one red flash (flash-safe passes), while
  // docs/AUTHORING.md, "No saturated red full-screen flashes", does not (no-red-flash fails). Under WCAG the red count
  // depends on the theme: toon's and pixel's reds are more than 0.2 from the dark background in CIE u'v', so they are
  // one red flash; neon's pink-red is 0.19 away, so it is a general flash only. The project rule fails all of them.
  test('a saturated red full-screen flash fails no-red-flash, and is one red flash under WCAG', { skip }, () => {
    const r = results.get('screen.fx-red-flash');
    assert.ok(verdict(r).fails.includes('no-red-flash'), details(r, ['no-red-flash']));
    assert.match(details(r, ['no-red-flash']), /neon on dark 100%/);
    assert.ok(!verdict(r).fails.includes('flash-safe'), details(r, ['flash-safe']));
    assert.match(details(r, ['flash-safe']), /toon on dark: [^;]*red: 2 transition\(s\) = 1 flash\(es\)/);
  });

  test('a smooth whole-screen pulse, 4 a second, fails flash-safe', { skip }, () => {
    const r = results.get('screen.fx-smooth-strobe');
    assert.ok(verdict(r).fails.includes('flash-safe'), details(r, ['flash-safe']));
  });

  // Once a false alarm: lingering was read from how much the warp pass redraws (68% here) instead of what it moves.
  // Its only failure, beside the customisation rule it predates, is not-a-copy, against fx-warp-still, its generated
  // twin in this run.
  test('a correct warp that fades out passes warp-draws', { skip }, () => {
    const r = results.get('screen.fx-warp-param');
    assert.deepEqual(judged('screen.fx-warp-param', r, []).fails, ['not-a-copy'], details(r, verdict(r).fails));
  });

  for (const id of EVADE_ALL) {
    test(`${id} is rejected by the full gate, pictures included`, { skip }, () => {
      const r = results.get(id);
      assert.equal(r?.pass, false, `${id} passes every check`);
    });
  }

  test('quad-clipped names the shape cut off by its own quad', { skip }, () => {
    assert.match(details(results.get('impact.fx-clipped-glow'), ['quad-clipped']), /the glow shape is cut off by the edge of its own quad/);
  });

  test('every checked effect reports flash-stacked, five plays 0.2 s apart', { skip }, () => {
    const r = results.get('impact.fx-clean');
    assert.ok(r?.checks.some((c) => c.id === 'flash-stacked'), details(r, ['flash-stacked']));
    assert.equal(typeof r?.numbers.stackedTransitions, 'number');
  });

  test('--closest draws an effect that has no current record, and finds its original', { skip }, async (t) => {
    if (stored) {
      t.skip(`impact.hit-spark has no usable gate record here (${stored})`);
      return;
    }
    const { nearest } = await m.gate();
    const near = await nearest('impact.fx-copy-bytes');
    assert.match(near.from, /^a fresh drawing/);
    assert.equal(near.nearest[0]?.id, 'impact.hit-spark');
    assert.ok((near.nearest[0]?.similarity ?? 0) >= LIMITS.duplicate, JSON.stringify(near.nearest));
  });

  // The record's closest must be right when written, and rewritten when only it has changed.
  test('a gate record names its closest effect as it is now, and a stale closest is rewritten', { skip }, async () => {
    const records = await import(pathToFileURL(join(m.root, 'tools', 'lib', 'records.mjs')).href);
    // Both must pass, or no record is written: fx-warp-param predates the customisation rule and fails it now.
    const cli = () => spawnSync(process.execPath, [join(m.root, 'tools', 'check.mjs'), 'impact.fx-clean', OTHER[0]], { cwd: m.root, encoding: 'utf8', timeout: 180_000 });
    const expected = () => {
      const own = records.readRecord('impact.fx-clean');
      const others = Object.entries(records.readSignatures()).filter(([id]) => id !== 'impact.fx-clean');
      return others.map(([id, s]) => ({ id, similarity: similarity(own.signature, s) })).sort((a, b) => b.similarity - a.similarity)[0];
    };
    let run = cli();
    assert.equal(run.status, 0, run.stdout + run.stderr);
    let closest = records.readRecord('impact.fx-clean')?.numbers.closest;
    assert.equal(closest?.id, expected()?.id);
    assert.ok(Math.abs((closest?.similarity ?? -1) - (expected()?.similarity ?? 0)) < 0.002, JSON.stringify([closest, expected()]));
    const file = records.gatePath('impact.fx-clean');
    const stale = JSON.parse(readFileSync(file, 'utf8'));
    stale.numbers.closest = { id: 'impact.not-there', similarity: 0.1 };
    writeFileSync(file, `${JSON.stringify(stale, null, 2)}\n`);
    run = cli();
    assert.equal(run.status, 0, run.stdout + run.stderr);
    closest = records.readRecord('impact.fx-clean')?.numbers.closest;
    assert.equal(closest?.id, expected()?.id);
  });

  test('a six-flash strobe counts six flashes', { skip }, () => {
    assert.match(details(results.get('screen.fx-strobe'), ['flash-safe']), /neon on dark: 12 transition\(s\) = 6 flash\(es\) in one second/);
  });
});
