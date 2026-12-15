// Tests of tools/lib/mixes.mjs (mix-holds, variants-visible), tools/lib/wide.mjs (forces-kept in every way of
// playing) and tools/lib/light.mjs (recolour-everywhere), on small effects written here and on made-up measurements:
// no browser. The checks on real pictures are in tools/lib/look.test.mjs, and on the gate's fixtures in
// tools/gate.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defineEffect } from '../../core/index.ts';
import { THEMES } from '../../themes/index.ts';
import { STEP, digest, measure, sampleTimes, seek, span, stage } from './behave.mjs';
import { LEFT, recolourEverywhere } from './light.mjs';
import { LIMITS, unseenWhy } from './look.mjs';
import { MIXES, mixJobs, mixLooks, mixOffline, mixVerdict, variantJobs, variantsVerdict } from './mixes.mjs';
import { forcesWide, waysOf } from './wide.mjs';

/**
 * A small pop of sparks; `gap` draws nothing under a theme whose edge lies between the named themes'; `each` is laid
 * on the sparks; `paper` paints the sparks `light` over a light background, and `blend` from `light` to primary
 * over each spark's life there.
 */
const pop = ({ gap = false, each, elemental = false, paper = false, blend = false } = {}) => defineEffect({
  id: 'impact.test-pop', title: 'Test pop', category: 'impact', use: 'A small pop of sparks the tests of the gate play.',
  find: { en: ['test', 'pop', 'sparks'], zh: ['测试', '火花'] },
  events: ['hit.light'], timing: 'once', duration: 0.6, extent: 1.5, elemental,
  params: { hook: { default: 0, min: 0, max: 0.6, about: 'How far the sparks are drawn back; 0 lets them fly free.' } },
  variants: { wide: { about: 'A bigger pop, for the tests.', scale: 1.3 } },
  build(fx) {
    if (gap && fx.look.edge > 0.1 && fx.look.edge < 0.8) return;
    const onLight = fx.look.backdrop === 'light';
    const color = paper && onLight ? 'light' : blend && onLight ? ['light', 'primary'] : 'primary';
    fx.sprites({ name: 'sparks', sprite: 'spark', count: 12, life: [0.3, 0.5], speed: [1, 2], size: 0.1, color, each: each?.(fx) });
  },
});
const helpers = (def) => ({ stage, seek, measure, span, digest, STEP, times: sampleTimes(def), cyclic: false });

test('mix-holds plays 9 mixes of the named themes and 6 generated styles, and 5 elements more for an elemental effect, all as plain data', () => {
  const plain = mixLooks(pop());
  assert.equal(plain.length, (THEMES.length * (THEMES.length - 1) / 2) * MIXES.at.length + MIXES.styles.length);
  assert.deepEqual(plain.slice(0, 3).map((l) => l.name), ['neon~toon 0.25', 'neon~toon 0.5', 'neon~toon 0.75']);
  assert.ok(plain.some((l) => l.name === 'style 36'));
  const elemental = mixLooks(pop({ elemental: true }));
  assert.equal(elemental.length, plain.length + MIXES.elements.length + MIXES.mixed.length);
  assert.deepEqual(elemental.slice(plain.length).map((l) => l.name), ['element 4 in neon', 'element 7 in toon', 'element 9 in pixel', 'fire~water 0.5 in neon', 'holy~shadow 0.25 in toon']);
  // The browser gets them through JSON: nothing may be lost on the way.
  for (const look of elemental) assert.deepEqual(JSON.parse(JSON.stringify(look)), look);
  // Each look on its dark background and on light; each variant in the three looks of VARIANT_LOOKS.
  assert.equal(mixJobs(pop(), 'dark').length, plain.length * 2);
  assert.deepEqual(variantJobs(pop(), 'mid').map((j) => `${j.name} ${j.theme} ${j.bg}`), ['wide neon mid', 'wide neon light', 'wide toon light']);
});

test('the frame-data half of mix-holds passes a sound effect and names each look where one draws nothing', () => {
  const ok = mixOffline(pop(), helpers(pop()));
  assert.deepEqual(ok.problems, []);
  assert.equal(ok.looks, 15);
  const gap = mixOffline(pop({ gap: true }), helpers(pop({ gap: true })));
  assert.ok(gap.problems.includes('neon~toon 0.5 draws nothing'), gap.problems.join('; '));
  assert.ok(gap.problems.includes('style 27 draws nothing'), gap.problems.join('; '));
  assert.ok(!gap.problems.some((p) => p.startsWith('toon~pixel') || p.startsWith('style 40 ')), gap.problems.join('; '));
});

test('"visible" is one rule: too little of the picture at its peak, or seen in too few frames', () => {
  const seen = (peak, frames) => ({ peakCoverage: peak, coverage: frames });
  assert.equal(unseenWhy(seen(0.05, [0.05, 0.004, 0.004, 0])), '');
  assert.match(unseenWhy(seen(LIMITS.peakCoverage - 0.001, [0.014])), /^at most 1\.4% of the picture is visibly changed \(needs 1\.5%\)$/);
  assert.match(unseenWhy(seen(0.05, [0.05, 0, 0, 0])), /^visible in only 25% of its frames$/);
});

test('mix-holds reports each look that is not clearly visible, with the effect\'s own faintest named theme beside it', () => {
  const offline = { looks: 15, reach: 1.2, limit: 1.95, problems: [] };
  const rows = [
    { look: 'neon~toon 0.5', bg: 'dark', peak: 0.08, why: '' },
    { look: 'style 36', bg: 'dark', peak: 0.014, why: unseenWhy({ peakCoverage: 0.014, coverage: [0.014] }) },
  ];
  const bad = mixVerdict(pop(), offline, rows, 0.045);
  assert.equal(bad.ok, false);
  assert.match(bad.detail, /played over dark and light: style 36 on dark: at most 1\.4% of the picture is visibly changed \(needs 1\.5%\) \(visible means .*as visible-everywhere asks; its faintest named theme is at 4\.5%\)$/);
  assert.deepEqual(bad.numbers.faintest, { look: 'style 36', bg: 'dark', peak: 0.014 });
  const good = mixVerdict(pop(), offline, rows.slice(0, 1), 0.045);
  assert.equal(good.ok, true);
  assert.match(good.detail, /^15 looks \(9 mixes of two named themes at 0\.25, 0\.5, 0\.75, 6 generated styles\) build without a warning.*the faintest neon~toon 0\.5 on dark at 8\.0% \(its faintest named theme: 4\.5%\)$/);
  assert.match(mixVerdict(pop(), offline, null).detail, /its pictures were not measured$/);
});

test('variants-visible tells a variant whose colours vanish over light from one that is faint everywhere', () => {
  const def = { variants: { glare: {}, chip: {}, big: {} } };
  const row = (name, key, theme, bg, peak, frames = [peak]) => ({ name, key, theme, bg, peak, why: unseenWhy({ peakCoverage: peak, coverage: frames }) });
  const rows = [
    row('glare', 'dark', 'neon', 'dark', 0.19), row('glare', 'light', 'neon', 'light', 0), row('glare', 'toon-light', 'toon', 'light', 0.07),
    row('chip', 'dark', 'neon', 'dark', 0.011), row('chip', 'light', 'neon', 'light', 0.012), row('chip', 'toon-light', 'toon', 'light', 0.02),
    row('big', 'dark', 'neon', 'dark', 0.3), row('big', 'light', 'neon', 'light', 0.3), row('big', 'toon-light', 'toon', 'light', 0.2),
  ];
  const v = variantsVerdict(def, rows);
  assert.equal(v.ok, false);
  assert.match(v.detail, /^glare is clear over dark \(19\.0%\) but not over light, its colours vanish there: neon on light: at most 0\.0%/);
  assert.match(v.detail, /; chip is faint over dark too: neon on dark: at most 1\.1%.*neon on light: at most 1\.2%/);
  assert.doesNotMatch(v.detail, /big/);
  assert.deepEqual(v.numbers.big, { dark: 0.3, light: 0.3, 'toon-light': 0.2 });
  assert.equal(variantsVerdict({ variants: { big: {} } }, rows.slice(6)).ok, true);
});

test('forces-kept in every way: an each() behind a parameter that scales places loses the push there, and only there', () => {
  const ways = waysOf(pop()).map((w) => w.name);
  assert.deepEqual(ways.slice(0, 3), ['its defaults', 'hook 0.6', 'variant wide']);
  assert.equal(ways.length, 3 + 8);
  // Scaled toward the centre while hook is above 0, as slash.arc's curl does.
  const hooked = pop({ each: (fx) => (fx.p.hook === 0 ? undefined : (p) => { p.x *= 1 - fx.p.hook * p.u; p.y *= 1 - fx.p.hook * p.u; }) });
  const w = forcesWide(hooked, helpers(hooked), false);
  assert.equal(w.taken.length, 1, w.taken.join('; '));
  assert.match(w.taken[0], /^each\(\) of sparks keeps \d+% to \d+% of the push in \d+ of 11 ways \(hook 0\.6, /);
  assert.doesNotMatch(w.taken[0], /its defaults|variant wide/);
  // Added to: the push stays. Set outright: none of it does, in every way.
  const added = pop({ each: () => (p) => { p.y -= 0.5 * p.u; } });
  assert.deepEqual(forcesWide(added, helpers(added), false).taken, []);
  const pinned = pop({ each: () => (p) => { p.x = p.r[0]; p.y = p.r[1]; } });
  assert.deepEqual(forcesWide(pinned, helpers(pinned), false).taken, ['each() of sparks keeps 0% of the push in all 11 ways']);
});

test('recolour-everywhere: paint no colour reaches over light is found, in proportion to how much of it there is', () => {
  const run = (def) => {
    const out = [];
    const numbers = {};
    recolourEverywhere(def, helpers(def), new Map([['sparks', { theme: THEMES[0], element: null, reduced: false }]]), (id, ok, detail, level = 'fail') => out.push({ id, level: ok ? 'pass' : level, detail }), numbers);
    return { check: out[0], numbers };
  };
  const plain = run(pop());
  assert.equal(plain.check.level, 'pass', plain.check.detail);
  assert.deepEqual(plain.numbers.recolourLeft, { most: 0, at: '' });
  // All of it `light` over light: nothing changes there, in every theme, alone or with the rest.
  const paper = run(pop({ paper: true }));
  assert.equal(paper.check.level, 'fail');
  assert.match(paper.check.detail, /^neon on light: two one-colour recolours change only 0% of what it draws \(needs 50%\); neon on light: under a one-colour recolour 100% of its coloured light is still the theme's own colour; part sparks recoloured alone, neon on light: only 0% of its coloured light changes colour/);
  assert.doesNotMatch(paper.check.detail, /on dark/);
  // Blended from `light` to primary over each life: most of it changes, and about half of it is still the theme's.
  const half = run(pop({ blend: true }));
  assert.equal(half.check.level, 'fail');
  assert.doesNotMatch(half.check.detail, /change only/);
  assert.ok(half.numbers.recolourLeft.most > 0.25 && half.numbers.recolourLeft.most < 0.75, JSON.stringify(half.numbers.recolourLeft));
  assert.ok(LEFT.share < 0.25);
});
