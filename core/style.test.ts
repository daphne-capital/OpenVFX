// Styling is what a game changes about an effect without editing it. Every effect gets it from the core, so these
// tests use small probe effects whose right answer can be worked out by hand, and drive them through the public player.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { neon, pixel, toon } from '../themes/index.ts';
import { glow, ring, screenTint } from '../shapes/basic.ts';
import { defineEffect } from './define.ts';
import { createVfx } from './player.ts';
import { lchOf, mergeStyles, parseColor, readsOnLight, recolour, styledLook } from './style.ts';
import { resolveLook } from './resolve.ts';
import type { Frame } from './frame.ts';
import type { EffectDef, FeelEvent, Fx, PlayOptions, SoundEvent, Styling, Timing, Variant, VfxOptions } from './types.ts';

function probe(build: (fx: Fx) => void, timing: Timing = 'once', id = 'aura.probe', more: { variants?: Record<string, Variant>; reduced?: (fx: Fx) => void } = {}): EffectDef {
  const cyclic = timing !== 'once' && timing !== 'transition';
  return defineEffect({
    id, title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: ['hit.light'], timing,
    duration: 2, release: cyclic ? 0.5 : undefined, extent: 4, params: { amount: { default: 1, min: 0, max: 4, about: 'A number for the probe.' } }, build, ...more,
  });
}

function start(def: EffectDef, o: PlayOptions = {}, sys: Partial<VfxOptions> = {}) {
  const vfx = createVfx({ theme: neon, effects: [def], unit: 1, ...sys });
  const handle = vfx.play(def, { seed: 3, ...o });
  return { vfx, handle };
}

interface Mark { x: number; y: number; size: number; alpha: number; r: number; g: number; b: number }
function marksOf(f: Frame): Mark[] {
  const out: Mark[] = [];
  for (let i = 0; i < f.markCount; i += 1) {
    const m = f.marks.subarray(i * 20, i * 20 + 20);
    out.push({ x: m[0] ?? 0, y: m[1] ?? 0, size: Math.hypot(m[8] ?? 0, m[9] ?? 0), alpha: m[15] ?? 0, r: m[12] ?? 0, g: m[13] ?? 0, b: m[14] ?? 0 });
  }
  return out;
}
function at(def: EffectDef, t: number, o: PlayOptions = {}, sys: Partial<VfxOptions> = {}): Frame {
  const { vfx } = start(def, o, sys);
  vfx.setTime(t);
  return vfx.frame();
}
const near = (a: number, b: number, what: string, eps = 1e-5): void => assert.ok(Math.abs(a - b) < eps, `${what}: ${a}, expected ${b}`);

/** Five still particles on a ring of radius 1, painted with the theme's main colour. */
const dots = probe((fx) => fx.sprites({ name: 'dots', sprite: 'disc', count: 5, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'ring', r: 1 } }));

describe('merging styles', () => {
  test('numbers multiply and are held to their ranges; things that are not finite numbers are ignored', () => {
    const st = mergeStyles([{ scale: 2, speed: 4, opacity: 0.5 }, undefined, { scale: 1.5, speed: 4, opacity: 0.5, glow: Number.NaN }, { intensity: 10, density: 9, volume: -1 }]);
    assert.equal(st.scale, 3);
    assert.equal(st.speed, 10, 'speed is held to 10');
    assert.equal(st.opacity, 0.25);
    assert.equal(st.glow, 1, 'NaN counts as not given');
    assert.equal(st.intensity, 3);
    assert.equal(st.density, 2);
    assert.equal(st.volume, 0);
    assert.equal(mergeStyles([{ scale: 0 }]).scale, 1, 'a scale of 0 counts as not given');
    assert.equal(mergeStyles([{ scale: 'big' as unknown as number }]).scale, 1);
  });

  test('the nearest colours, mirror, shapes and parts win; part numbers multiply', () => {
    const outer: Styling = { colors: '#ff0000', mirror: true, shapes: { spark: 'star', mote: 'diamond' }, parts: { ring: { size: 2, off: true }, dots: { opacity: 0.5 } }, params: { amount: 2, other: 1 } };
    const inner: Styling = { colors: { core: '#00ff00' }, mirror: false, shapes: { spark: 'cross' }, parts: { ring: { size: 1.5, off: false } }, params: { amount: 3 } };
    const st = mergeStyles([outer, inner]);
    assert.deepEqual(st.colors, ['#ff0000', { core: '#00ff00' }]);
    assert.equal(st.mirror, false);
    assert.deepEqual(st.shapes, { spark: 'cross', mote: 'diamond' });
    assert.deepEqual(st.params, { amount: 3, other: 1 });
    assert.equal(st.parts?.ring?.off, false);
    assert.equal(st.parts?.ring?.size, 3);
    assert.equal(st.parts?.dots?.opacity, 0.5);
  });
});

describe('colours', () => {
  test('colours are read as #rgb or #rrggbb (with or without the #), rgb(r, g, b), or a number such as 0xff0000', () => {
    assert.deepEqual(parseColor('#ff0000'), [1, 0, 0]);
    assert.deepEqual(parseColor('0f0'), [0, 1, 0]);
    assert.deepEqual(parseColor(' #0000FF '), [0, 0, 1]);
    assert.deepEqual(parseColor(0xff0000), [1, 0, 0]);
    assert.deepEqual(parseColor(0x00ff00), [0, 1, 0]);
    assert.deepEqual(parseColor(0), [0, 0, 0]);
    assert.deepEqual(parseColor('rgb(0, 0, 255)'), [0, 0, 1]);
    assert.deepEqual(parseColor('rgba(255 0 0 / 0.5)'), [1, 0, 0]);
    for (const bad of ['red', '#12', '#12345', '#gggggg', '', -1, 1.5, 0x1000000, Number.NaN, 'rgb(300, 0, 0)', null, undefined, {}]) assert.equal(parseColor(bad), null, String(bad));
  });

  test('a number recolours like its hex string', () => {
    const base = { core: [1, 1, 1], primary: [0, 0, 1], secondary: [0, 0, 0.5], accent: [0, 1, 1], dark: [0, 0, 0], light: [1, 1, 1], good: [0, 1, 0], bad: [1, 0, 0], gold: [1, 0.8, 0], ink: [0, 0, 0] } as const;
    assert.deepEqual(recolour(base, 0xff2d95), recolour(base, '#ff2d95'));
    assert.deepEqual(recolour(base, [0xff0000, 0x00ff00]), recolour(base, ['#ff0000', '#00ff00']));
    assert.deepEqual(recolour(base, { core: 0x0000ff }).core, [0, 0, 1]);
  });

  test('one colour recolours every role an effect paints with, and works out its companions', () => {
    const base = { core: [1, 1, 1], primary: [0, 0, 1], secondary: [0, 0, 0.5], accent: [0, 1, 1], dark: [0.1, 0.1, 0.1], light: [0.9, 0.9, 0.9], good: [0, 1, 0], bad: [1, 0, 0], gold: [1, 0.8, 0], ink: [0, 0, 0] } as const;
    const out = recolour(base, '#ff2d95');
    const main = parseColor('#ff2d95');
    assert.ok(main);
    for (const role of ['primary', 'good', 'bad', 'gold'] as const) assert.deepEqual(out[role], main, role);
    assert.notDeepEqual(out.secondary, main, 'the second colour is worked out, not the same');
    assert.notDeepEqual(out.accent, main);
    assert.notDeepEqual(out.secondary, out.accent);
    for (let i = 0; i < 3; i += 1) assert.ok((out.core[i] ?? 0) >= (main[i] ?? 0), 'the core is the main colour pulled toward white');
    for (const role of ['dark', 'light', 'ink'] as const) assert.deepEqual(out[role], base[role], `${role} is the theme's own`);
    for (const role of ['core', 'secondary', 'accent'] as const) for (const ch of out[role]) assert.ok(ch >= 0 && ch <= 1 && Number.isFinite(ch), `${role} is a colour`);
  });

  test('a list gives main, second, highlight and core; an object sets exactly the roles it names', () => {
    const base = { core: [1, 1, 1], primary: [0, 0, 1], secondary: [0, 0, 0.5], accent: [0, 1, 1], dark: [0, 0, 0], light: [1, 1, 1], good: [0, 1, 0], bad: [1, 0, 0], gold: [1, 0.8, 0], ink: [0, 0, 0] } as const;
    const list = recolour(base, ['#ff0000', '#00ff00', '#0000ff', '#ffff00']);
    assert.deepEqual([list.primary, list.secondary, list.accent, list.core], [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0]]);
    const named = recolour(base, { accent: '#ff0000', nonsense: '#00ff00', gold: 'not a colour' } as Record<string, string>);
    assert.deepEqual(named.accent, [1, 0, 0]);
    assert.deepEqual(named.gold, base.gold, 'a value that is not a colour is ignored');
    assert.deepEqual(named.primary, base.primary);
    assert.equal(Object.keys(named).length, 10, 'no role is added');
    assert.deepEqual(recolour(base, 'nope'), { ...base }, 'a main colour that is not a colour changes nothing');
    const paper = recolour(base, '#ff2d95', true);
    assert.ok(paper.core[0] + paper.core[1] + paper.core[2] < paper.primary[0] + paper.primary[1] + paper.primary[2], 'over a light background the core is the colour made deep, not pale');
    assert.deepEqual(recolour(base, ['#ff0000', '#00ff00', '#0000ff', '#a01000'], true).core, parseColor('#a01000'), 'a core given by hand that reads is kept there too');
  });

  test('over a light backdrop a pale colour from one colour, a list or stops is drawn deep enough to read; one that reads, and exact roles, stay as given', () => {
    const base = resolveLook(neon, null, 'light').rgb;
    const hex = (c: readonly number[]): string => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
    const hue = (c: readonly number[]): number => lchOf(c as [number, number, number])[2];
    const turn = (a: number, b: number): number => Math.abs(((b - a + 540) % 360) - 180);
    // hit-spark's electric variant: a pale violet, a deep violet, a pale yellow and white.
    const electric = recolour(base, ['#c9b8ff', '#7d5cff', '#fff07a', '#ffffff'], true);
    for (const role of ['primary', 'good', 'bad', 'gold', 'secondary', 'accent', 'core'] as const) assert.ok(readsOnLight(electric[role]), `${role} ${hex(electric[role])} reads on light`);
    assert.equal(hex(electric.secondary), '#7d5cff', 'the deep violet already reads: kept exactly');
    assert.ok(turn(hue(electric.primary), hue(parseColor('#c9b8ff') ?? [0, 0, 0])) < 25, 'the pale violet stays a violet');
    assert.ok(hue(electric.accent) > 50 && hue(electric.accent) < 100, `the pale yellow turns amber, not olive (${hex(electric.accent)})`);
    assert.ok(lchOf(electric.core)[0] < lchOf(electric.primary)[0], 'the hot core is the darkest');
    for (const pale of ['#fff3a0', '#d8f0ff', '#e8fbff', '#ffffff', '#fff6d0', '#7dfcff', '#eaff73']) {
      const one = recolour(base, pale, true);
      for (const role of ['primary', 'secondary', 'accent', 'core'] as const) assert.ok(readsOnLight(one[role]), `${pale}: ${role} ${hex(one[role])}`);
      assert.deepEqual(one.good, one.primary, `${pale}: the main roles stay one colour, so effects still tell a whole recolour`);
    }
    for (const reads of ['#ff2d95', '#3a0066', '#123a8a', '#c8261a']) {
      assert.equal(hex(recolour(base, reads, true).primary), reads, `${reads} reads on light: kept`);
      assert.deepEqual(recolour(base, [reads, '#4f2dff'], true).secondary, parseColor('#4f2dff'));
    }
    const exact = recolour(base, { primary: '#ffffff', core: '#fff3a0' }, true);
    assert.deepEqual([exact.primary, exact.core], [[1, 1, 1], parseColor('#fff3a0')], 'exact roles are the game insisting: kept');
    const stops = recolour(base, [{ at: 0, color: '#ffffff' }, { at: 0.5, color: '#7dfcff' }, { at: 1, color: '#2f6bff' }], true);
    for (const role of ['primary', 'accent', 'core'] as const) assert.ok(readsOnLight(stops[role]), `stops: ${role} ${hex(stops[role])}`);
    assert.equal(hex(stops.secondary), '#2f6bff', 'a stop that reads is kept');
  });

  test('over a light backdrop a white or a grey stays a grey in every role: it has no hue to turn into a colour', () => {
    const base = resolveLook(neon, null, 'light').rgb;
    const hex = (c: readonly number[]): string => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
    const chroma = (c: readonly number[]): number => lchOf(c as [number, number, number])[1];
    // '#fffdf8' looks white; over the dark its worked-out second and highlight colours are faint pink and green tints.
    for (const grey of ['#ffffff', '#c8c8c8', '#f2f2f2', '#fffdf8']) {
      for (const drawn of ['soft', 'flat', 'inked'] as const) {
        const one = recolour(base, grey, true, undefined, drawn);
        for (const role of ['primary', 'secondary', 'accent', 'core'] as const) {
          assert.ok(chroma(one[role]) < 0.02, `${grey} drawn ${drawn}: ${role} is ${hex(one[role])}, a colour`);
          assert.ok(readsOnLight(one[role], drawn), `${grey} drawn ${drawn}: ${role} ${hex(one[role])} reads`);
        }
        if (drawn === 'soft') assert.ok(lchOf(one.core)[0] < lchOf(one.primary)[0], `${grey}: over soft light the core is the darkest`);
      }
    }
    const list = recolour(base, ['#ffffff', '#c9b8ff'], true);
    assert.ok(chroma(list.secondary) > 0.08, `a colour listed beside a white keeps its colour (${hex(list.secondary)})`);
    assert.ok(chroma(list.core) < 0.02, `and the white's core is still a grey (${hex(list.core)})`);
    const stops = recolour(base, [{ at: 0, color: '#ffffff' }, { at: 1, color: '#bdbdbd' }], true);
    for (const role of ['primary', 'secondary', 'core'] as const) assert.ok(chroma(stops[role]) < 0.02, `grey stops: ${role} is ${hex(stops[role])}`);
  });

  test('a theme drawn flat or with an ink outline keeps a clear colour that soft light would lose; a near-white is deepened in every theme', () => {
    const bright = parseColor('#ffcc33');
    assert.ok(bright);
    assert.ok(!readsOnLight(bright, 'soft') && readsOnLight(bright, 'flat') && readsOnLight(bright, 'inked'));
    const white = parseColor('#fff6d0');
    assert.ok(white);
    for (const drawn of ['soft', 'flat', 'inked'] as const) assert.ok(!readsOnLight(white, drawn), drawn);
    for (const [theme, drawn] of [[neon, 'soft'], [pixel, 'flat'], [toon, 'inked']] as const) {
      const look = resolveLook(theme, null, 'light');
      const st = mergeStyles([{ colors: ['#ffcc33', '#ff6a1a', '#fff6d0'] }]);
      const out = styledLook(look, st).rgb;
      assert.equal(out.primary === look.rgb.primary, false);
      assert.equal(readsOnLight(out.primary, drawn) && readsOnLight(out.accent, drawn), true, `${theme.id}`);
      assert.deepEqual(out.secondary, parseColor('#ff6a1a'), `${theme.id}: a colour that reads is kept`);
      if (drawn !== 'soft') assert.deepEqual(out.primary, bright, `${theme.id}: the bright yellow carries flat marks as it is`);
    }
  });

  test('a dark backdrop, and a light one with no colours given, are drawn exactly as before', () => {
    for (const theme of [neon, toon, pixel]) {
      const dark = resolveLook(theme, null, 'dark');
      for (const colors of ['#fff3a0', ['#c9b8ff', '#7d5cff', '#fff07a', '#ffffff'], [{ at: 0, color: '#ffffff' }, { at: 1, color: '#7dfcff' }]] as const) {
        const st = mergeStyles([{ colors }]);
        const want = recolour(dark.rgb, colors);
        assert.deepEqual(styledLook(dark, st).rgb, want, `${theme.id}: ${JSON.stringify(colors)} on dark is the colours as given`);
      }
      const light = resolveLook(theme, null, 'light');
      assert.equal(styledLook(light, mergeStyles([{}])), light, `${theme.id}: nothing given, the theme's own light colours`);
    }
  });

  test('a play, a binding, the effect and the whole game can each recolour; the nearest wins', () => {
    const rgb = (f: Frame): number[] => { const m = marksOf(f)[0]; return m ? [m.r, m.g, m.b] : []; };
    const plain = rgb(at(dots, 0.5));
    assert.equal(plain.length, 3);
    assert.deepEqual(rgb(at(dots, 0.5, { colors: '#ff0000' })), [1, 0, 0], 'the play');
    assert.deepEqual(rgb(at(dots, 0.5, {}, { styles: { '*': { colors: '#00ff00' } } })), [0, 1, 0], 'the whole game');
    assert.deepEqual(rgb(at(dots, 0.5, {}, { styles: { '*': { colors: '#00ff00' }, 'aura.probe': { colors: { primary: '#0000ff' } } } })), [0, 0, 1], 'the effect over the game');
    assert.deepEqual(rgb(at(dots, 0.5, { colors: ['#ff0000'] }, { styles: { 'aura.probe': { colors: '#0000ff' } } })), [1, 0, 0], 'the play over the effect');
    const cued = createVfx({ theme: neon, effects: [dots], unit: 1, events: { 'hit.light': { effect: 'aura.probe', colors: '#ffff00', scale: 2 } } });
    cued.cue('hit.light', { seed: 3 });
    cued.setTime(0.5);
    assert.deepEqual(rgb(cued.frame()), [1, 1, 0], 'the event binding');
  });
});

describe('size, speed, opacity, amount and mirror', () => {
  test('scale multiplies positions and sizes', () => {
    const one = marksOf(at(dots, 0.5));
    const two = marksOf(at(dots, 0.5, { scale: 2 }));
    assert.equal(one.length, 5);
    for (let i = 0; i < one.length; i += 1) {
      near(two[i]?.x ?? NaN, (one[i]?.x ?? 0) * 2, 'x');
      near(two[i]?.y ?? NaN, (one[i]?.y ?? 0) * 2, 'y');
      near(two[i]?.size ?? NaN, (one[i]?.size ?? 0) * 2, 'size');
    }
  });

  test('speed plays the same effect faster or slower, and `hold` stays in the game\'s seconds', () => {
    const moving = probe((fx) => fx.sprites({ sprite: 'disc', count: 6, life: 1.5, size: 0.2, color: 'core', speed: 2, drag: 1 }));
    const normal = marksOf(at(moving, 1.0));
    const fast = marksOf(at(moving, 0.5, { speed: 2 }));
    const slow = marksOf(at(moving, 2.0, { speed: 0.5 }));
    assert.ok(normal.length > 0);
    assert.deepEqual(fast, normal, 'twice as fast: half the time');
    assert.deepEqual(slow, normal, 'half as fast: twice the time');
    assert.equal(at(moving, 1.2, { speed: 2 }).markCount, 0, 'and it ends in half the time');

    const loop = probe((fx) => fx.shape(glow, { size: 1, color: 'core' }), 'sustained');
    const { vfx } = start(loop, { speed: 2, hold: 1 });
    vfx.setTime(0.99);
    assert.equal(vfx.active, 1);
    assert.equal(vfx.frame().items.length, 1, 'still held just before 1 s');
    vfx.setTime(1.26);
    assert.equal(vfx.frame().items.length, 0, 'the 0.5 s release ran at twice the speed and is over');
  });

  test('opacity multiplies alpha, on every kind of layer', () => {
    const mixed = probe((fx) => {
      fx.sprites({ sprite: 'disc', count: 3, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 });
      fx.shape(glow, { size: 1, color: 'core', alpha: 0.8 });
      fx.text({ text: 'hi', size: 0.5, color: 'core' });
    });
    const full = at(mixed, 0.5);
    const half = at(mixed, 0.5, { opacity: 0.5 });
    const marksA = marksOf(full); const marksB = marksOf(half);
    assert.equal(marksA.length, 3);
    for (let i = 0; i < 3; i += 1) near(marksB[i]?.alpha ?? NaN, (marksA[i]?.alpha ?? 0) * 0.5, 'mark alpha');
    const shapeA = full.items.find((i) => i.kind === 'shape'); const shapeB = half.items.find((i) => i.kind === 'shape');
    assert.ok(shapeA?.kind === 'shape' && shapeB?.kind === 'shape');
    near(shapeB.t[3], shapeA.t[3] * 0.5, 'shape alpha');
    const textA = full.items.find((i) => i.kind === 'text'); const textB = half.items.find((i) => i.kind === 'text');
    assert.ok(textA?.kind === 'text' && textB?.kind === 'text');
    near(textB.rgba[3], textA.rgba[3] * 0.5, 'text alpha');
    assert.equal(at(mixed, 0.5, { opacity: 0 }).items.length, 0, 'at 0 nothing is drawn');
  });

  test('density scales how many particles are drawn', () => {
    const many = probe((fx) => fx.sprites({ sprite: 'disc', count: 40, life: 2, size: 0.1, color: 'core', alphaOver: 1, speed: 0 }));
    assert.equal(at(many, 0.5).markCount, 40);
    assert.equal(at(many, 0.5, { density: 0.5 }).markCount, 20);
    assert.equal(at(many, 0.5, { density: 2 }).markCount, 80);
  });

  test('mirror flips the effect across its forward axis and nothing else', () => {
    const lopsided = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0, from: { shape: 'point', at: [1, 0.5] } }));
    const a = marksOf(at(lopsided, 0.5))[0];
    const b = marksOf(at(lopsided, 0.5, { mirror: true }))[0];
    assert.ok(a && b);
    near(a.x, 1, 'x'); near(a.y, 0.5, 'y');
    near(b.x, 1, 'mirrored x'); near(b.y, -0.5, 'mirrored y');
    near(b.size, a.size, 'size'); near(b.alpha, a.alpha, 'alpha');
  });

  test('glow, particle shapes, drift and jitter reach the look the effect is built with', () => {
    let seen: { glow: number; spark: string; lift: number; jitter: number } | null = null;
    const peek = probe((fx) => { seen = { glow: fx.look.glow, spark: fx.look.sprites.spark, lift: fx.look.lift, jitter: fx.look.jitter }; fx.shape(glow, { size: 1, color: 'core' }); });
    start(peek);
    const plain = seen as { glow: number; spark: string; lift: number; jitter: number } | null;
    assert.ok(plain);
    start(peek, { glow: 0.5, shapes: { spark: 'star' }, lift: 3, jitter: 0.4 });
    const styled = seen as { glow: number; spark: string; lift: number; jitter: number } | null;
    assert.ok(styled);
    near(styled.glow, plain.glow * 0.5, 'glow');
    assert.equal(styled.spark, 'star');
    assert.equal(styled.lift, 3);
    assert.equal(styled.jitter, 0.4);
  });
});

describe('sound, camera feel and light', () => {
  const loud = probe((fx) => {
    fx.shape(glow, { size: 1, color: 'core' });
    fx.sound('hit', { volume: 0.5 });
    fx.feel({ shake: 0.4, zoom: 0.1, hitstop: 40 });
    fx.light({ color: 'core', intensity: 2, radius: 3 });
  });
  function events(o: PlayOptions): { sounds: SoundEvent[]; feels: FeelEvent[]; lights: number[] } {
    const sounds: SoundEvent[] = []; const feels: FeelEvent[] = [];
    const vfx = createVfx({ theme: neon, effects: [loud], unit: 1, lights: true, on: { sound: (e) => sounds.push(e), feel: (e) => feels.push(e) } });
    vfx.play(loud, { seed: 3, ...o });
    vfx.update(0.1);
    return { sounds, feels, lights: vfx.frame().lights.map((l) => l.intensity) };
  }

  test('volume and pitch multiply the sound; volume 0 sends none', () => {
    const plain = events({});
    assert.equal(plain.sounds.length, 1);
    const changed = events({ volume: 0.5, pitch: 2 });
    near(changed.sounds[0]?.volume ?? NaN, (plain.sounds[0]?.volume ?? 0) * 0.5, 'volume');
    near(changed.sounds[0]?.pitch ?? NaN, (plain.sounds[0]?.pitch ?? 0) * 2, 'pitch');
    assert.equal(events({ volume: 0 }).sounds.length, 0);
  });

  test('shake, zoom and hitstop each multiply their own part of the camera feel; all three at 0 ask the camera for nothing', () => {
    const plain = events({}).feels[0];
    assert.ok(plain && plain.shake > 0 && plain.zoom > 0 && plain.hitstop > 0);
    const shaken = events({ shake: 2 }).feels[0];
    near(shaken?.shake ?? NaN, plain.shake * 2, 'shake');
    near(shaken?.zoom ?? NaN, plain.zoom, 'zoom is left alone by shake');
    near(shaken?.hitstop ?? NaN, plain.hitstop, 'hit-stop is left alone by shake');
    const zoomed = events({ zoom: 0.5 }).feels[0];
    near(zoomed?.zoom ?? NaN, plain.zoom * 0.5, 'zoom');
    near(zoomed?.shake ?? NaN, plain.shake, 'shake is left alone by zoom');
    const unfrozen = events({ hitstop: 0 }).feels[0];
    assert.equal(unfrozen?.hitstop, 0, 'a game that cannot freeze asks for no hit-stop');
    near(unfrozen?.shake ?? NaN, plain.shake, 'and keeps the shake');
    near(events({ hitstop: 2 }).feels[0]?.hitstop ?? NaN, plain.hitstop * 2, 'hit-stop');
    const still = events({ shake: 0 }).feels[0];
    assert.equal(still?.shake, 0);
    near(still?.zoom ?? NaN, plain.zoom, 'shake 0 keeps the zoom');
    assert.equal(events({ shake: 0, zoom: 0, hitstop: 0 }).feels.length, 0);
  });

  test('light multiplies the light; 0 leaves it out', () => {
    const plain = events({});
    assert.equal(plain.lights.length, 1);
    near(events({ light: 0.5 }).lights[0] ?? NaN, (plain.lights[0] ?? 0) * 0.5, 'light');
    assert.equal(events({ light: 0 }).lights.length, 0);
  });
});

describe('named parts', () => {
  const two = probe((fx) => {
    fx.shape(ring, { name: 'ring', size: 1, color: 'primary' });
    fx.sprites({ name: 'dots', sprite: 'disc', count: 4, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 1 });
    fx.shape(glow, { size: 0.5, color: 'primary' });
  });
  const shapes = (f: Frame) => f.items.flatMap((i) => (i.kind === 'shape' ? [i] : []));

  test('a part switched off is left out, and every other layer draws exactly as before', () => {
    const all = at(two, 0.5);
    const without = at(two, 0.5, { parts: { ring: { off: true } } });
    assert.equal(shapes(all).length, 2);
    assert.equal(shapes(without).length, 1);
    assert.deepEqual(marksOf(without), marksOf(all), 'the particles keep their seeds and places');
    assert.equal(at(two, 0.5, { parts: { dots: { off: true } } }).markCount, 0);
    assert.equal(at(two, 0.5, { parts: { nothing: { off: true }, constructor: { off: true } } }).items.length, all.items.length, 'a name no part has changes nothing');
  });

  test('a part can be recoloured, resized and faded by itself', () => {
    const all = at(two, 0.5);
    const styled = at(two, 0.5, { parts: { ring: { colors: '#ff0000', size: 2, opacity: 0.5 } } });
    const [ringA, glowA] = shapes(all);
    const [ringB, glowB] = shapes(styled);
    assert.ok(ringA && glowA && ringB && glowB);
    assert.deepEqual([ringB.c[0], ringB.c[1], ringB.c[2]], [1, 0, 0], 'the ring is red');
    assert.deepEqual([...glowB.c], [...glowA.c], 'the unnamed glow keeps its colour');
    near(Math.hypot(ringB.u[0], ringB.u[1], ringB.u[2]), 2 * Math.hypot(ringA.u[0], ringA.u[1], ringA.u[2]), 'ring size');
    near(ringB.t[3], ringA.t[3] * 0.5, 'ring opacity');
    assert.deepEqual(marksOf(styled), marksOf(all), 'the dots are untouched');
  });

  test('describing an effect lists its parts by name', async () => {
    const { describeEffect } = await import('./describe.ts');
    const summary = describeEffect(two, neon);
    assert.deepEqual(summary.layers.map((l) => l.name), ['ring', 'dots', undefined]);
    assert.deepEqual(summary.parts, ['ring', 'dots']);
  });
});

describe('a play nothing was changed for', () => {
  test('an empty style, and styles for other effects, draw exactly the same frame', () => {
    const base = marksOf(at(dots, 0.7));
    assert.deepEqual(marksOf(at(dots, 0.7, { scale: 1, speed: 1, opacity: 1, glow: 1, density: 1, parts: {}, shapes: {} })), base);
    assert.deepEqual(marksOf(at(dots, 0.7, {}, { styles: { 'some.other': { colors: '#ff0000', scale: 3 } } })), base);
  });
});

describe('stretch, delay and sound swaps', () => {
  test('stretch scales everything in the effect\'s plane along its own axes', () => {
    const corner = probe((fx) => {
      fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0, from: { shape: 'point', at: [1, 0.5] } });
      fx.shape(glow, { size: 1, color: 'core' });
    });
    const a = at(corner, 0.5);
    const b = at(corner, 0.5, { stretch: [2, 0.5] });
    const ma = marksOf(a)[0]; const mb = marksOf(b)[0];
    assert.ok(ma && mb);
    near(mb.x, 2, 'x is twice as far'); near(mb.y, 0.25, 'y is half as far');
    near(mb.size, ma.size * 0.5, 'a particle in the plane is stretched with it (its side axis is half as long)');
    const sa = a.items.find((i) => i.kind === 'shape'); const sb = b.items.find((i) => i.kind === 'shape');
    assert.ok(sa?.kind === 'shape' && sb?.kind === 'shape');
    near(Math.hypot(sb.u[0], sb.u[1], sb.u[2]), 2 * Math.hypot(sa.u[0], sa.u[1], sa.u[2]), 'the shape is twice as long');
    near(Math.hypot(sb.v[0], sb.v[1], sb.v[2]), 0.5 * Math.hypot(sa.v[0], sa.v[1], sa.v[2]), 'and half as wide');
    assert.equal(mergeStyles([{ stretch: [0, 1] }]).stretch, null, 'a stretch of 0 counts as not given');
    assert.deepEqual(mergeStyles([{ stretch: [2, 1] }, { stretch: [2, 3] }]).stretch, [4, 3], 'stretches multiply');
  });

  test('a stretched effect still reaches its target', () => {
    let seen: readonly [number, number] | null = null;
    const aimed = probe((fx) => { seen = fx.target ? [fx.target[0], fx.target[1]] : null; fx.shape(glow, { size: 1, color: 'core' }); });
    start(aimed, { target: [4, 2], stretch: [2, 0.5] });
    const local = seen as readonly [number, number] | null;
    assert.ok(local);
    // The effect draws a point at local (x, y) at host (2x, 0.5y): the target must come out where the game put it.
    near(local[0] * 2, 4, 'x'); near(local[1] * 0.5, 2, 'y');
  });

  test('delay starts the effect later on the game\'s clock, events included', () => {
    const sounds: number[] = [];
    const beep = probe((fx) => { fx.shape(glow, { size: 1, color: 'core' }); fx.sound('hit'); });
    const vfx = createVfx({ theme: neon, effects: [beep], unit: 1, on: { sound: () => sounds.push(vfx.time) } });
    vfx.play(beep, { seed: 3, delay: 1 });
    vfx.update(0.5);
    assert.equal(vfx.frame().items.length, 0, 'nothing is drawn before the delay is over');
    assert.equal(sounds.length, 0);
    assert.equal(vfx.active, 1, 'but the play is waiting');
    vfx.update(0.6);
    assert.equal(vfx.frame().items.length, 1);
    assert.equal(sounds.length, 1);
    vfx.update(2);
    assert.equal(vfx.active, 0, 'and it ends one delay later than it would have');
  });

  test('sounds can be swapped for another named sound or left out', () => {
    const noisy = probe((fx) => { fx.shape(glow, { size: 1, color: 'core' }); fx.sound('hit'); fx.sound('whoosh', { at: 0.05 }); });
    const heard = (o: PlayOptions): string[] => {
      const names: string[] = [];
      const vfx = createVfx({ theme: neon, effects: [noisy], unit: 1, on: { sound: (e) => names.push(e.name) } });
      vfx.play(noisy, o);
      vfx.update(0.2);
      return names.sort();
    };
    assert.deepEqual(heard({}), ['hit', 'whoosh']);
    assert.deepEqual(heard({ sounds: { hit: 'zap' } }), ['whoosh', 'zap']);
    assert.deepEqual(heard({ sounds: { whoosh: false } }), ['hit']);
    assert.deepEqual(heard({ sounds: { hit: 'not-a-sound' as 'hit' } }), ['hit', 'whoosh'], 'a name that is not a sound is ignored');
  });

  test('a part can have its own glow and its own amount of particles', () => {
    const two = probe((fx) => {
      fx.sprites({ name: 'dots', sprite: 'disc', count: 20, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 });
      fx.sprites({ name: 'bits', sprite: 'disc', count: 20, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 });
    });
    assert.equal(at(two, 0.5).markCount, 40);
    assert.equal(at(two, 0.5, { parts: { dots: { density: 0.5 } } }).markCount, 30);
    assert.equal(at(two, 0.5, { parts: { dots: { density: 0 } } }).markCount, 20, 'a part at density 0 draws none');
    assert.equal(at(two, 0.5, { density: 0 }).markCount, 0, 'and so does the whole effect');
    const glowOf = (f: Frame, i: number): number => f.marks[i * 20 + 16] ?? NaN;
    const plain = at(two, 0.5);
    const dim = at(two, 0.5, { parts: { dots: { glow: 0 } } });
    assert.ok(glowOf(plain, 0) > 0, 'the plain mark has some added light');
    assert.equal(glowOf(dim, 0), 0, 'the dimmed part has none');
    assert.equal(glowOf(dim, 39), glowOf(plain, 39), 'the other part keeps its own');
  });
});


describe('tone, forces, spin and draw order', () => {
  /** One still particle at (1, 0). */
  const one = probe((fx) => fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'point', at: [1, 0] } }));
  /** One particle falling from the centre under gravity 2. */
  const drop = probe((fx) => fx.sprites({ name: 'drop', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, gravity: 2 }));
  const first = (f: Frame): Mark => { const m = marksOf(f)[0]; assert.ok(m, 'a mark is drawn'); return m; };

  test('hue turns the colours, saturation greys them, brightness lightens or darkens them', () => {
    const red = first(at(one, 0.5, { colors: '#ff0000' }));
    near(red.r, 1, 'red r', 1e-3); near(red.g, 0, 'red g', 1e-3);
    const green = first(at(one, 0.5, { colors: '#ff0000', hue: 120 }));
    near(green.r, 0, 'hue 120 r', 1e-3); near(green.g, 1, 'hue 120 g', 1e-3); near(green.b, 0, 'hue 120 b', 1e-3);
    const grey = first(at(one, 0.5, { colors: '#ff0000', saturation: 0 }));
    near(grey.r, grey.g, 'grey r = g', 1e-3); near(grey.g, grey.b, 'grey g = b', 1e-3);
    const dark = first(at(one, 0.5, { colors: '#ff0000', brightness: 0.5 }));
    near(dark.r, 0.5, 'half as light', 1e-3); near(dark.g, 0, 'still red', 1e-3);
    const plain = first(at(one, 0.5));
    const same = first(at(one, 0.5, { hue: 0, saturation: 1, brightness: 1 }));
    assert.deepEqual(same, plain, 'the neutral values change nothing');
    // Hue shifts add up across the game's style and the play's.
    const twice = first(at(one, 0.5, { colors: '#ff0000', hue: 60 }, { styles: { '*': { hue: 60 } } }));
    near(twice.g, 1, 'two shifts of 60 make 120', 1e-3); near(twice.r, 0, 'and no red is left', 1e-3);
  });

  test('gravity multiplies the fall, reverses it or switches it off; wind pushes sideways', () => {
    near(first(at(drop, 1)).y, -1, 'plain fall');
    near(first(at(drop, 1, { gravity: 0 })).y, 0, 'no gravity');
    near(first(at(drop, 1, { gravity: -1 })).y, 1, 'falls upward');
    near(first(at(drop, 1, { gravity: 2 })).y, -2, 'twice the gravity');
    near(first(at(drop, 1, { wind: 3 })).x, 1.5, 'wind');
    near(first(at(drop, 1, { wind: 3 })).y, -1, 'wind leaves the fall alone');
    assert.equal(mergeStyles([{ gravity: 9 }]).gravity, 4, 'held to 4');
    assert.equal(mergeStyles([{ gravity: 2 }, { gravity: -1 }]).gravity, -2, 'multipliers multiply');
  });

  test('a sim is handed the gravity multiplier and the wind', () => {
    const seen: number[] = [];
    const sim = probe((fx) => fx.sim({ name: 'grains', init: () => ({}), step(_s, _dt, _t, _rng, io) { seen[0] = io.gravity; seen[1] = io.wind; }, draw() {} }));
    const { vfx } = start(sim, { gravity: 0.5, wind: 2 });
    vfx.update(0.1);
    vfx.frame();
    assert.deepEqual(seen, [0.5, 2]);
    const plain = start(sim);
    plain.vfx.update(0.1);
    plain.vfx.frame();
    assert.deepEqual(seen, [1, 0]);
  });

  test('particleSize resizes particles where they are', () => {
    const plain = marksOf(at(dots, 0.5));
    const big = marksOf(at(dots, 0.5, { particleSize: 2 }));
    assert.equal(big.length, plain.length);
    for (let i = 0; i < plain.length; i += 1) {
      near(big[i]?.x ?? NaN, plain[i]?.x ?? 0, 'x'); near(big[i]?.y ?? NaN, plain[i]?.y ?? 0, 'y');
      near(big[i]?.size ?? NaN, (plain[i]?.size ?? 0) * 2, 'size');
    }
    // Shapes are not particles: they keep their size.
    const shape = probe((fx) => fx.shape(ring, { size: 1, color: 'core' }));
    assert.deepEqual(at(shape, 0.5, { particleSize: 3 }).items, at(shape, 0.5).items);
  });

  test('spin turns the whole effect as it plays', () => {
    const turned = first(at(one, 1, { spin: Math.PI / 2 }));
    near(turned.x, 0, 'x after a quarter turn'); near(turned.y, 1, 'y after a quarter turn');
    const start0 = first(at(one, 0, { spin: Math.PI / 2 }));
    near(start0.x, 1, 'not turned at the start'); near(start0.y, 0, 'not turned at the start');
    const down = first(at(one, 1, { spin: Math.PI / 2 }, { yDown: true }));
    const rotated = first(at(one, 1, { rotation: Math.PI / 2 }, { yDown: true }));
    near(down.x, rotated.x, 'the same way round as rotation, x'); near(down.y, rotated.y, 'the same way round as rotation, y');
    // Twice as fast turns twice as far by the same moment.
    const fast = first(at(one, 0.5, { spin: Math.PI / 2, speed: 2 }));
    near(fast.x, 0, 'a quarter turn in half the time'); near(fast.y, 1, 'a quarter turn in half the time');
  });

  test('order draws a play over the ones with a lower number, whenever it was played', () => {
    const blob = probe((fx) => fx.shape(glow, { size: 1, color: 'core' }));
    const xs = (a: PlayOptions, b: PlayOptions): number[] => {
      const vfx = createVfx({ theme: neon, effects: [blob], unit: 1 });
      vfx.play(blob, { x: 1, ...a });
      vfx.play(blob, { x: 2, ...b });
      vfx.setTime(0.5);
      return vfx.frame().items.map((it) => (it.kind === 'shape' ? it.pos[0] : NaN));
    };
    assert.deepEqual(xs({}, {}), [1, 2], 'the order of play');
    assert.deepEqual(xs({ order: 1 }, {}), [2, 1], 'the first play is drawn on top');
    assert.deepEqual(xs({}, { order: -1 }), [2, 1], 'the second play is drawn underneath');
    assert.deepEqual(xs({ order: 5 }, { order: 5 }), [1, 2], 'equal numbers keep the order of play');
  });
});

describe('a misspelt parameter', () => {
  test('warns once, names the parameters the effect has, and plays the effect as it is', () => {
    const warnings: string[] = [];
    const sys = { on: { warn: (m: string) => warnings.push(m) } };
    const plain = at(dots, 0.5);
    assert.deepEqual(marksOf(at(dots, 0.5, { params: { amuont: 3 } }, sys)), marksOf(plain));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /no parameter "amuont".*amount/);
    at(dots, 0.5, { params: { amount: 3 } }, sys);
    assert.equal(warnings.length, 1, 'a declared parameter does not warn');
    at(dots, 0.5, {}, { ...sys, styles: { '*': { params: { radius: 2 } } } });
    assert.equal(warnings.length, 1, "nor does the game's style for every effect");
    at(dots, 0.5, {}, { ...sys, styles: { 'aura.probe': { params: { radius: 2 } } } });
    assert.equal(warnings.length, 2, "but its style for this effect does");
  });
});

describe('an effect that travels by itself', () => {
  /** A dot that flies 2 units a second along its forward axis and drifts 1 unit a second to its left. */
  const flyer = probe((fx) => {
    fx.motion((age) => [2 * age, age]);
    fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
  });
  const where = (o: PlayOptions): Mark => { const m = marksOf(at(flyer, 1, o))[0]; assert.ok(m); return m; };

  test('its path is stretched and mirrored with it', () => {
    near(where({}).x, 2, 'plain x'); near(where({}).y, 1, 'plain y');
    near(where({ stretch: [2, 1] }).x, 4, 'twice as far along'); near(where({ stretch: [2, 1] }).y, 1, 'as far across');
    near(where({ stretch: [1, 3] }).y, 3, 'three times as far across');
    near(where({ mirror: true }).x, 2, 'mirrored: as far along'); near(where({ mirror: true }).y, -1, 'mirrored: to the other side');
    near(where({ scale: 2 }).x, 4, 'scale still scales it');
    near(where({ mirror: 'x' }).x, -2, "mirror 'x': it flies the other way"); near(where({ mirror: 'x' }).y, 1, "mirror 'x': the same side up");
  });

  test("mirror 'x' flips an upright effect left to right and keeps it the right way up", () => {
    /** One still particle up and to the right of the centre. */
    const corner = probe((fx) => fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'point', at: [1, 2] } }));
    const dot = (o: PlayOptions): Mark => { const m = marksOf(at(corner, 0.5, o))[0]; assert.ok(m); return m; };
    near(dot({}).x, 1, 'plain x'); near(dot({}).y, 2, 'plain y');
    near(dot({ mirror: 'x' }).x, -1, 'flipped left to right'); near(dot({ mirror: 'x' }).y, 2, 'still up');
    near(dot({ mirror: true }).x, 1, 'true keeps its forward'); near(dot({ mirror: true }).y, -2, 'and flips across it');
    assert.equal(mergeStyles([{ mirror: 'x' }, { mirror: false }]).mirror, false, 'the nearest wins');
    assert.equal(mergeStyles([{ mirror: 'sideways' as unknown as boolean }]).mirror, false, 'anything else counts as not given');
  });

  test('spin turns the effect, not the path it travels', () => {
    near(where({ spin: Math.PI }).x, 2, 'x'); near(where({ spin: Math.PI }).y, 1, 'y');
  });
});

describe('flashes, reduced motion and the end of a play', () => {
  const flashy = probe((fx) => {
    fx.shape(glow, { name: 'glow', size: 1, color: 'core' });
    fx.post(screenTint, { name: 'flash', flash: true, color: 'core', alpha: 0.8 });
  });
  const flashAlpha = (o: PlayOptions): number | null => {
    const item = at(flashy, 0.5, o).items.find((it) => it.kind === 'shape' && it.screen);
    return item && item.kind === 'shape' ? item.t[3] : null;
  };

  test('flash dims the full-screen flashes only, and at 0 leaves them out and uncounted', () => {
    const plain = flashAlpha({});
    assert.ok(plain !== null && plain > 0);
    near(flashAlpha({ flash: 0.5 }) ?? NaN, plain * 0.5, 'half the flash');
    assert.equal(flashAlpha({ flash: 0 }), null, 'no flash at 0');
    assert.equal(at(flashy, 0.5, { flash: 0 }).items.length, 1, 'the rest of the effect is still drawn');
    assert.equal(mergeStyles([{ flash: 3 }]).flash, 1, 'a flash is never made stronger');
    // Four plays at once: the limiter lets three flash. With flash 0 on the first three, the fourth is the only flash.
    const vfx = createVfx({ theme: neon, effects: [flashy], unit: 1 });
    for (let i = 0; i < 3; i += 1) vfx.play(flashy, { flash: 0 });
    vfx.play(flashy);
    vfx.update(0.1);
    assert.equal(vfx.frame().items.filter((it) => it.kind === 'shape' && it.screen).length, 1);
  });

  test('reduced plays the calm version for one play in a game that has not asked for it', () => {
    const feels: FeelEvent[] = [];
    let calmBuilt = 0;
    const shaky = probe((fx) => { fx.sprites({ name: 'dots', sprite: 'disc', count: 20, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 }); fx.feel({ shake: 0.5, zoom: 0.2 }); },
      'once', 'aura.shaky', { reduced: (fx) => { calmBuilt += 1; fx.shape(glow, { name: 'calm', size: 1, color: 'core' }); } });
    const vfx = createVfx({ theme: neon, effects: [shaky], unit: 1, on: { feel: (e) => feels.push(e) } });
    vfx.play(shaky, { reduced: true });
    vfx.update(0.1);
    assert.equal(calmBuilt, 1, "the effect's own reduced version is built");
    assert.equal(feels.length, 0, 'and it has no camera feel');
    assert.equal(vfx.frame().markCount, 0);
    vfx.play(shaky);
    vfx.update(0.1);
    assert.equal(calmBuilt, 1, 'the next play is the full one');
    assert.equal(feels.length, 1);
    // Without a version of its own: half the particles, no shake.
    const bare = probe((fx) => { fx.sprites({ name: 'dots', sprite: 'disc', count: 20, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 }); fx.post(screenTint, { name: 'flash', flash: true, color: 'core', alpha: 0.8 }); });
    const f = at(bare, 0.5, { reduced: true });
    assert.equal(f.markCount, 10);
    assert.equal(f.items.filter((it) => it.kind === 'shape').length, 0, 'and no flash');
  });

  test('onEnd is called once when a play finishes by itself, and not when it is killed', () => {
    let n = 0;
    const { vfx } = start(dots, { onEnd: () => { n += 1; } });
    vfx.update(1);
    assert.equal(n, 0);
    vfx.update(1.5);
    assert.equal(n, 1);
    vfx.update(1);
    assert.equal(n, 1, 'only once');
    const killed = start(dots, { onEnd: () => { n += 10; } });
    killed.handle.kill();
    killed.vfx.update(3);
    const cleared = start(dots, { onEnd: () => { n += 10; } });
    cleared.vfx.clear();
    cleared.vfx.update(3);
    assert.equal(n, 1, 'a killed or cleared play does not call it');
  });

  test('onEnd comes after the release of a stopped loop, can start the next effect, and cannot break the player', () => {
    const loop = probe((fx) => fx.shape(glow, { name: 'glow', size: 1, color: 'core' }), 'sustained', 'aura.loop');
    const warnings: string[] = [];
    const vfx = createVfx({ theme: neon, effects: [loop, dots], unit: 1, on: { warn: (m) => warnings.push(m) } });
    let ended = 0;
    const h = vfx.play(loop, { onEnd: () => { ended += 1; vfx.play(dots); } });
    vfx.update(3);
    assert.equal(ended, 0, 'a held effect has not ended');
    h.stop();
    vfx.update(0.25);
    assert.equal(ended, 0, 'not during the release');
    vfx.update(0.3);
    assert.equal(ended, 1);
    assert.equal(vfx.active, 1, 'the effect it started is playing');
    vfx.play(dots, { onEnd: () => { throw new Error('boom'); } });
    vfx.update(5);
    assert.equal(vfx.active, 0);
    assert.ok(warnings.some((w) => w.includes('onEnd') && w.includes('boom')), 'a callback that throws is reported, not thrown');
  });
});

describe('named variants', () => {
  const varied = probe((fx) => fx.sprites({ name: 'dots', sprite: 'disc', count: 5, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'ring', r: 1 } }),
    'once', 'aura.varied', { variants: { toxic: { about: 'Sickly green and half the size.', colors: '#00ff00', scale: 0.5 }, big: { about: 'Twice the size, same colours.', scale: 2 } } });
  const firstOf = (o: PlayOptions, sys: Partial<VfxOptions> = {}): Mark => { const m = marksOf(at(varied, 0.5, o, sys))[0]; assert.ok(m); return m; };

  test('a variant is a ready-made restyle; what the play asks is laid over it', () => {
    const plain = firstOf({});
    const toxic = firstOf({ variant: 'toxic' });
    near(toxic.g, 1, 'green', 1e-3); near(toxic.r, 0, 'green', 1e-3);
    near(toxic.size, plain.size * 0.5, 'half the size');
    const red = firstOf({ variant: 'toxic', colors: '#ff0000', scale: 2 });
    near(red.r, 1, "the play's colour wins", 1e-3);
    near(red.size, plain.size, 'sizes multiply: 0.5 x 2');
  });

  test('a variant can be named for one event or for the whole game, and the nearest name wins', () => {
    const plain = firstOf({});
    near(firstOf({}, { styles: { 'aura.varied': { variant: 'big' } } }).size, plain.size * 2, 'named by the game');
    near(firstOf({ variant: 'toxic' }, { styles: { 'aura.varied': { variant: 'big' } } }).size, plain.size * 0.5, 'the play names another');
    // The style that names a variant is laid over it.
    near(firstOf({}, { styles: { 'aura.varied': { variant: 'toxic', colors: '#0000ff' } } }).b, 1, "the game's own colour over the variant's", 1e-3);
    const vfx = createVfx({ theme: neon, effects: [varied], unit: 1, events: { 'hit.light': { effect: 'aura.varied', variant: 'toxic' } } });
    vfx.cue('hit.light', { seed: 3 });
    vfx.setTime(0.5);
    near(marksOf(vfx.frame())[0]?.g ?? NaN, 1, 'named by the event binding', 1e-3);
  });

  test('a variant the effect does not have plays the effect as it is and warns once', () => {
    const warnings: string[] = [];
    const sys = { on: { warn: (m: string) => warnings.push(m) } };
    assert.deepEqual(firstOf({ variant: 'nope' }, sys), firstOf({}));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /no variant "nope".*toxic, big/);
  });

  test('defineEffect checks variants', () => {
    const make = (variants: Record<string, Variant>): EffectDef => probe(() => {}, 'once', 'aura.v', { variants });
    assert.throws(() => make({ 'Bad-Name': { about: 'A variant with a bad name.' } }));
    assert.throws(() => make({ short: { about: 'Short' } }));
    assert.throws(() => make({ loop: { about: 'Names another variant.', variant: 'other' } }));
    assert.doesNotThrow(() => make({ fine: { about: 'A fine variant of the probe.', hue: 90 } }));
  });
});

describe("a play's own art style", () => {
  const drop = probe((fx) => fx.sprites({ name: 'drop', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, gravity: 2, glow: 0 }));
  const floatAt = (f: Frame, i: number): number => f.marks[i] ?? NaN;

  test('a play in another theme is drawn with that theme, and carries its art style for the renderer', () => {
    const plain = at(drop, 0.6);
    assert.equal(plain.items[0]?.art, undefined, "a play in the game's own style carries none");
    const px = at(drop, 0.6, { theme: pixel });
    assert.deepEqual(px.items[0]?.art?.pixel, pixel.pixel);
    assert.equal(px.items[0]?.art?.edge, pixel.edge);
    assert.equal(floatAt(px, 7), pixel.edge, 'marks take the theme edge');
    // Pixel art is stepped at 12 drawings a second: at 0.6 s the drawing held is the one for 0.625 s.
    near(marksOf(px)[0]?.y ?? NaN, -(0.625 ** 2), 'stepped timing');
    near(marksOf(plain)[0]?.y ?? NaN, -(0.6 ** 2), 'smooth timing');
    const tn = at(drop, 0.6, { theme: toon });
    near(floatAt(tn, 17), toon.outline, 'toon marks are outlined');
    assert.equal(tn.items[0]?.art?.outline, toon.outline);
    // And the game's styles can set it for one effect or for all.
    assert.equal(at(drop, 0.6, {}, { styles: { '*': { theme: pixel } } }).items[0]?.art?.pixel, pixel.pixel);
  });

  test('edge, outline, pixel, fps, chunk and solid each replace the theme value for one play', () => {
    assert.equal(floatAt(at(drop, 0.6, { edge: 0 }), 7), 0);
    near(floatAt(at(drop, 0.6, { outline: 0.2 }), 17), 0.2, 'outline');
    assert.equal(at(drop, 0.6, { pixel: 4 }).items[0]?.art?.pixel, 4);
    near(marksOf(at(drop, 0.6, { fps: 2 }))[0]?.y ?? NaN, -(0.75 ** 2), 'two drawings a second');
    const plain = marksOf(at(drop, 0.6))[0];
    near(marksOf(at(drop, 0.6, { chunk: 2 }))[0]?.size ?? NaN, (plain?.size ?? 0) * 2, 'small marks twice as big');
    assert.equal(mergeStyles([{ pixel: 99, outline: 3, fps: -5, chunk: 0 }]).pixel, 16);
    assert.equal(mergeStyles([{ outline: 3 }]).outline, 0.5);
    assert.equal(mergeStyles([{ fps: -5 }]).fps, 0);
    assert.equal(mergeStyles([{ chunk: 0 }]).chunk, 0.25);
  });

  test('two plays in different art styles never share a run of marks', () => {
    const vfx = createVfx({ theme: neon, effects: [drop], unit: 1 });
    vfx.play(drop, { seed: 1 });
    vfx.play(drop, { seed: 2 });
    vfx.play(drop, { seed: 3, theme: pixel });
    vfx.play(drop, { seed: 4, theme: pixel, pixel: 6 });
    vfx.play(drop, { seed: 5 });
    vfx.setTime(0.5);
    const f = vfx.frame();
    assert.deepEqual(f.items.map((it) => (it.kind === 'marks' ? [it.count, it.art?.pixel ?? null] : null)), [[2, null], [1, 3], [1, 6], [1, null]]);
    assert.equal(f.art, null, 'nothing is left set for the next frame');
  });

  test('an ink colour of its own reaches the renderer', () => {
    const f = at(drop, 0.6, { colors: { ink: '#ff0000' } });
    assert.deepEqual(f.items[0]?.art?.ink, [1, 0, 0]);
  });

  test('backdrop adjusts one play for a light background', () => {
    const lit = probe((fx) => fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }));
    const dark = floatAt(at(lit, 0.5), 16);
    const light = floatAt(at(lit, 0.5, { backdrop: 'light' }), 16);
    near(light, dark * 0.25, 'far less added light over a light background', 1e-4);
    near(floatAt(at(lit, 0.5, {}, { backdrop: 'light' }), 16), light, "the same as a game on a light background");
  });

  test('font changes the text of one play', () => {
    const label = probe((fx) => fx.text({ name: 'label', size: 0.5, color: 'core' }));
    const item = (o: PlayOptions) => { const it = at(label, 0.2, { text: '25', ...o }).items[0]; assert.ok(it && it.kind === 'text'); return it; };
    assert.equal(item({}).family, neon.font.family);
    const own = item({ font: { family: 'Impact', weight: 400 } });
    assert.equal(own.family, 'Impact');
    assert.equal(own.weight, 400);
    assert.equal(own.outline, item({}).outline, 'what the font leaves out stays the theme\'s');
  });
});
