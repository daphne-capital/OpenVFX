// How the flat themes (Theme.solid > 0: toon, pixel) draw what fades and what is see-through: a shape's fade becomes
// thinning (a ring stays where it is) or shrinking, its see-through level and a particle layer's constant alpha are
// drawn solid and smaller, full-screen layers and smooth themes are left alone, and the release and a loop's rise
// count as fades. Expected values are worked out by hand from the rule in core/part.ts (flatLevel, flatFade).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ring } from '../shapes/basic.ts';
import { shieldBubble } from '../shapes/shield.ts';
import { ripple } from '../shapes/warp.ts';
import { neon, pixel, toon } from '../themes/index.ts';
import { defineEffect, defineShape } from './define.ts';
import { marksFragment, warpFragment } from './glsl.ts';
import { LINE_SOLID, THIN_GONE } from './part.ts';
import { createVfx } from './player.ts';
import type { Frame } from './frame.ts';
import type { Curve, EffectDef, Fx, PlayOptions, ShapeDef, Theme, Timing } from './types.ts';

const GLSL = 'vec4 shape(vec2 uv) { return vec4(c0, 1.0); }';
/** A ring: its `width` is its thickness. */
const line = defineShape({ name: 'flat-line', about: 'A probe ring for the flat tests.', params: { radius: 0.7, width: 0.2 }, glsl: GLSL });
/** A blob: no thickness input, so it shrinks. */
const blob = defineShape({ name: 'flat-blob', about: 'A probe blob for the flat tests.', params: { radius: 0.8 }, glsl: GLSL });
/** Names its own thickness, which is not called `width`; its `width` is something else. */
const named: ShapeDef = defineShape({
  name: 'flat-named', about: 'A probe that names its thickness.', params: { width: 0.5, line: 0.2 }, glsl: GLSL, thin: 'line',
});
/** Has a `width`, but asks to shrink instead of thinning. */
const optOut: ShapeDef = defineShape({ name: 'flat-opt-out', about: 'A probe that shrinks.', params: { width: 0.2 }, glsl: GLSL, thin: '' });

function probe(build: (fx: Fx) => void, timing: Timing = 'once', o: { duration?: number; attack?: number } = {}): EffectDef {
  const cyclic = timing !== 'once' && timing !== 'transition';
  return defineEffect({
    id: 'aura.flat-probe', title: 'Flat probe', category: 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing, duration: o.duration ?? 1,
    release: cyclic ? 0.5 : undefined, attack: o.attack, extent: 4, params: {}, build,
  });
}

/** One drawing of toon (15 a second) is held at its middle: at these times toon, pixel's 12 and neon draw the same age. */
const STEP = (k: number): number => (k + 0.5) / 15;

interface Seen { u: number; alpha: number; hw: number; hh: number; p: number[] }
function shapesAt(def: EffectDef, theme: Theme, t: number, o: PlayOptions = {}): Seen[] {
  const vfx = createVfx({ theme, effects: [def], unit: 1 });
  vfx.play(def, { seed: 3, ...o });
  vfx.setTime(t);
  return shapesOf(vfx.frame());
}
function shapesOf(f: Frame): Seen[] {
  return f.items.flatMap((i) => (i.kind === 'shape' ? [{ u: i.t[1], alpha: i.t[3], hw: i.c[7] ?? 0, hh: i.c[11] ?? 0, p: [...i.p] }] : []));
}
function one(def: EffectDef, theme: Theme, t: number, o: PlayOptions = {}): Seen {
  const s = shapesAt(def, theme, t, o);
  assert.equal(s.length, 1, `one shape drawn at ${t}s in ${theme.id}`);
  return s[0] as Seen;
}
const near = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) < 1e-4, `${what}: ${a} is not ${b}`);

const shapeOf = (shape: ShapeDef, alpha: Curve, p: Record<string, Curve> = {}): EffectDef =>
  probe((fx) => fx.shape(shape, { name: 'part', size: 1, color: 'primary', alpha, p }));
/** Alpha falling in a straight line from 1 at the start to 0 at the end. */
const down = (u: number): number => 1 - u;
/**
 * A flat theme that splits a fade: this share of it becomes thinning or shrinking, the rest stays alpha. Toon itself
 * thins the whole of a fade (solid 1), so the tests of the split pass it per play.
 */
const SPLIT = 0.7;
const split: PlayOptions = { solid: SPLIT };

describe('flat themes: a shape that fades thins or shrinks', () => {
  test('a shape with a `width` keeps its size and place and gets thinner, keeping its weight', () => {
    const def = shapeOf(line, down);
    const t = STEP(4);
    const s = one(def, toon, t, split);
    const f = 1 - s.u;
    near(s.p[1] ?? NaN, 0.2 * f ** SPLIT, 'width x fade^solid');
    near(s.p[0] ?? NaN, 0.7, 'radius untouched: the ring stays where it is');
    near(s.alpha, f ** (1 - SPLIT), 'the rest of the fade stays alpha');
    near(s.hw, 1, 'size untouched');
    // Weight: thickness x alpha is the fade, as before.
    near((s.p[1] ?? 0) / 0.2 * s.alpha, f, 'visual weight kept');
    const px = one(def, pixel, t);
    near(px.p[1] ?? NaN, 0.2 * (1 - px.u) ** 0.85, 'pixel thins by its own solid');
  });

  test('a shape the fade has thinned under THIN_GONE is not drawn: it pops instead of breaking into dots', () => {
    const def = shapeOf(line, down);
    // Fade 1 - u; toon thins by fade^solid, gone under THIN_GONE: from fade 0.5 at its solid 1.
    const gone = THIN_GONE ** (1 / (toon.solid ?? 1));
    for (let k = 0; k < 15; k += 1) {
      const t = STEP(k);
      const drawn = shapesAt(def, toon, t);
      if (1 - t < gone - 0.01) assert.equal(drawn.length, 0, `drawn at ${t.toFixed(3)}s`);
      else if (1 - t > gone + 0.01) assert.equal(drawn.length, 1, `not drawn at ${t.toFixed(3)}s`);
      // Neon draws it all the way.
      assert.equal(shapesAt(def, neon, t).length, 1);
    }
  });

  test('a shape with no thickness input shrinks by area instead', () => {
    const s = one(shapeOf(blob, down), toon, STEP(6), split);
    const f = 1 - s.u;
    near(s.hw, f ** (SPLIT / 2), 'size x fade^(solid / 2)');
    near(s.hh, f ** (SPLIT / 2), 'both axes');
    near(s.alpha, f ** (1 - SPLIT), 'alpha');
    near(s.p[0] ?? NaN, 0.8, 'its inputs untouched');
  });

  test('ShapeDef.thin names the input to thin; an empty name makes it shrink', () => {
    const t = STEP(4);
    const n = one(shapeOf(named, down), toon, t, split);
    near(n.p[1] ?? NaN, 0.2 * (1 - n.u) ** SPLIT, 'the named input thins');
    near(n.p[0] ?? NaN, 0.5, 'its `width` is not its thickness and stays');
    near(n.hw, 1, 'no shrinking');
    const o = one(shapeOf(optOut, down), toon, t, split);
    near(o.p[0] ?? NaN, 0.2, 'width untouched');
    near(o.hw, (1 - o.u) ** (SPLIT / 2), 'it shrinks');
  });

  test('a thickness the effect drives over time is thinned on top of its own curve', () => {
    const s = one(shapeOf(line, down, { width: (u) => 0.3 - 0.2 * u }), toon, STEP(3), split);
    near(s.p[1] ?? NaN, (0.3 - 0.2 * s.u) * (1 - s.u) ** SPLIT, 'its own width curve, thinned');
  });
});

describe('flat themes: a see-through level is drawn solid', () => {
  test('a blob at a constant alpha is drawn solid with its area times that alpha', () => {
    const def = shapeOf(blob, 0.36);
    const s = one(def, toon, STEP(5));
    near(s.alpha, 1, 'solid');
    near(s.hw, 0.6, 'size x sqrt(0.36)');
    const n = one(def, neon, STEP(5));
    near(n.alpha, 0.36, 'neon keeps it see-through');
    near(n.hw, 1, 'and its size');
  });

  test('a line at a constant alpha is solid: from LINE_SOLID up at its full width, below it thinner', () => {
    const high = one(shapeOf(line, 0.8), pixel, STEP(5));
    near(high.alpha, 1, 'solid');
    near(high.p[1] ?? NaN, 0.2, 'full width at 0.8');
    const low = one(shapeOf(line, 0.25), pixel, STEP(5));
    near(low.alpha, 1, 'solid');
    near(low.p[1] ?? NaN, 0.2 * (0.25 / LINE_SOLID), 'thinner at 0.25');
  });

  test('a fade below a level: the level is drawn solid and only the fade under it thins', () => {
    const s = one(shapeOf(line, (u) => 0.4 * (1 - u)), toon, STEP(3), split);
    const f = 1 - s.u;
    near(s.p[1] ?? NaN, 0.2 * (0.4 / LINE_SOLID) * f ** SPLIT, 'level and fade');
    near(s.alpha, f ** (1 - SPLIT), 'the fade under the level is what stays alpha');
  });

  test('a particle layer\'s constant alpha: solid marks with their area times it; soft glow marks keep it', () => {
    const sprites = (alpha: number, sprite: 'disc' | 'glow' = 'disc'): EffectDef => probe((fx) => fx.sprites({
      name: 'dots', sprite, count: 6, life: 1, size: 1, speed: 0, alpha, alphaOver: 1, color: 'core',
    }));
    const marks = (def: EffectDef, theme: Theme): { size: number; alpha: number }[] => {
      const vfx = createVfx({ theme, effects: [def], unit: 1 });
      vfx.play(def, { seed: 3 });
      vfx.setTime(STEP(3));
      const f = vfx.frame();
      return Array.from({ length: f.markCount }, (_, i) => ({ size: Math.hypot(f.marks[i * 20 + 8] ?? 0, f.marks[i * 20 + 9] ?? 0), alpha: f.marks[i * 20 + 15] ?? 0 }));
    };
    for (const theme of [toon, pixel]) {
      const seen = marks(sprites(0.49), theme);
      const full = marks(sprites(1), theme);
      assert.equal(seen.length, 6);
      seen.forEach((m, i) => {
        near(m.alpha, 1, `${theme.id}: solid`);
        near(m.size, (full[i]?.size ?? 0) * 0.7, `${theme.id}: size x sqrt(0.49)`);
      });
      for (const m of marks(sprites(0.49, 'glow'), theme)) near(m.alpha, 0.49, `${theme.id}: a soft glow keeps its alpha`);
    }
    for (const m of marks(sprites(0.49), neon)) near(m.alpha, 0.49, 'neon keeps it');
  });
});

describe('flat themes: what is left alone', () => {
  test('full-screen layers (fx.post) keep their alpha and their inputs', () => {
    for (const alpha of [down, 0.4] as Curve[]) {
      const def = probe((fx) => fx.post(line, { name: 'tint', alpha, p: { width: 0.2 } }));
      for (const theme of [toon, pixel]) {
        const s = one(def, theme, STEP(4));
        near(s.alpha, typeof alpha === 'number' ? alpha : 1 - s.u, `${theme.id}: alpha as written`);
        near(s.p[1] ?? NaN, 0.2, `${theme.id}: width as written`);
      }
    }
  });

  test('neon draws exactly what the effect wrote', () => {
    const cases: [ShapeDef, Curve][] = [[line, down], [blob, down], [line, 0.3], [blob, 0.3], [named, (u) => 0.5 * (1 - u)]];
    for (const [shape, alpha] of cases) {
      const s = one(shapeOf(shape, alpha), neon, 0.3);
      near(s.alpha, typeof alpha === 'number' ? alpha : alpha(s.u), `${shape.name}: alpha`);
      near(s.hw, 1, `${shape.name}: size`);
      Object.values(shape.params).forEach((v, i) => near(s.p[i] ?? NaN, v, `${shape.name}: input ${i}`));
    }
  });

  test('an alpha a particle\'s own callback lowers is a fade: a smaller mark in a flat theme, a fainter one in neon', () => {
    const dots = (each?: (p: { alpha: number }) => void): EffectDef => probe((fx) => fx.sprites({
      name: 'dots', sprite: 'disc', count: 6, life: 1, size: 1, speed: 0, alphaOver: 1, color: 'core', each,
    }));
    const marks = (def: EffectDef, theme: Theme): { size: number; alpha: number }[] => {
      const vfx = createVfx({ theme, effects: [def], unit: 1 });
      vfx.play(def, { seed: 3 });
      vfx.setTime(STEP(3));
      const f = vfx.frame();
      return Array.from({ length: f.markCount }, (_, i) => ({ size: Math.hypot(f.marks[i * 20 + 8] ?? 0, f.marks[i * 20 + 9] ?? 0), alpha: f.marks[i * 20 + 15] ?? 0 }));
    };
    const quarter = dots((p) => { p.alpha *= 0.25; });
    for (const theme of [toon, pixel, neon]) {
      const full = marks(dots(), theme);
      const seen = marks(quarter, theme);
      assert.equal(seen.length, full.length);
      const solid = theme.solid ?? 0;
      seen.forEach((m, i) => {
        const whole = full[i] ?? { size: 0, alpha: 0 };
        assert.ok(Math.abs(m.size / whole.size - 0.25 ** (solid * 0.5)) < 1e-4, `${theme.id}: size ${m.size} of ${whole.size}`);
        assert.ok(Math.abs(m.alpha / whole.alpha - 0.25 ** (1 - solid)) < 1e-4, `${theme.id}: alpha ${m.alpha} of ${whole.alpha}`);
      });
      assert.deepEqual(marks(dots((p) => { p.alpha *= 1; }), theme), full, `${theme.id}: a callback that leaves alpha alone changes nothing`);
    }
  });

  test('a game\'s opacity is not a fade: a solid shape at half opacity keeps its width', () => {
    const s = one(shapeOf(line, 1), toon, STEP(4), { opacity: 0.5 });
    near(s.alpha, 0.5, 'half opacity');
    near(s.p[1] ?? NaN, 0.2, 'full width');
  });
});

describe('flat themes: the release and a loop\'s rise are fades too', () => {
  const loop = probe((fx) => fx.shape(line, { name: 'part', size: 1, color: 'primary', p: { width: 0.2 } }), 'sustained', { attack: 0.6 });
  /** The alpha neon draws at the same age, which is the whole fade (the shape's own alpha is 1). */
  const raw = (t: number, stopAt?: number): number => {
    const vfx = createVfx({ theme: neon, effects: [loop], unit: 1 });
    const h = vfx.play(loop, { seed: 3 });
    if (stopAt !== undefined) { vfx.setTime(stopAt); h?.stop(); }
    vfx.setTime(t);
    return shapesOf(vfx.frame())[0]?.alpha ?? 0;
  };
  const flat = (t: number, stopAt?: number): Seen[] => {
    const vfx = createVfx({ theme: toon, effects: [loop], unit: 1 });
    const h = vfx.play(loop, { seed: 3, ...split });
    if (stopAt !== undefined) { vfx.setTime(stopAt); h?.stop(); }
    vfx.setTime(t);
    return shapesOf(vfx.frame());
  };
  const check = (f: number, seen: Seen[], what: string): void => {
    assert.ok(f > 0 && f < 1, `${what}: a fade under way (${f})`);
    if (f ** SPLIT < THIN_GONE) { assert.equal(seen.length, 0, `${what}: thinned past THIN_GONE, not drawn`); return; }
    assert.equal(seen.length, 1, what);
    near(seen[0]?.p[1] ?? NaN, 0.2 * f ** SPLIT, `${what}: thinned`);
    near(seen[0]?.alpha ?? NaN, f ** (1 - SPLIT), `${what}: alpha`);
  };

  test('while a loop rises it thins in, and pops in once thick enough', () => {
    for (const k of [2, 4, 6]) check(raw(STEP(k)), flat(STEP(k)), `rise at ${STEP(k).toFixed(3)}s`);
    assert.equal(flat(STEP(0)).length, 0, 'too thin to draw at the very start');
  });

  test('after stop() it thins away over the release', () => {
    const stop = STEP(20);
    for (const k of [1, 2, 4, 5]) check(raw(STEP(20 + k), stop), flat(STEP(20 + k), stop), `release at +${k} drawings`);
  });

  test('what a sim draws gets smaller over the release in a flat theme, fainter in neon; a soft glow keeps fading', () => {
    const dots = (sprite: 'disc' | 'glow'): EffectDef => probe((fx) => fx.sim<null>({
      name: 'dots', init: () => null, step() {}, draw(_s, pen) { pen.mark({ x: 0, y: 0, size: 1, sprite, color: 'core' }); },
    }), 'sustained', { attack: 0 });
    const mark = (def: EffectDef, theme: Theme, stopped: boolean): { size: number; alpha: number } => {
      const vfx = createVfx({ theme, effects: [def], unit: 1 });
      const h = vfx.play(def, { seed: 3 });
      vfx.setTime(STEP(20));
      if (stopped) h?.stop();
      vfx.setTime(STEP(22));
      const f = vfx.frame();
      assert.equal(f.markCount, 1);
      return { size: Math.hypot(f.marks[8] ?? 0, f.marks[9] ?? 0), alpha: f.marks[15] ?? 0 };
    };
    near(mark(dots('disc'), neon, true).size, mark(dots('disc'), neon, false).size, 'neon keeps the size');
    assert.ok(mark(dots('disc'), neon, true).alpha < 0.95 * mark(dots('disc'), neon, false).alpha, 'and fades');
    for (const theme of [toon, pixel]) {
      const solid = theme.solid ?? 0;
      // How far the release has faded at the moment this theme draws: what the same theme draws when it only fades.
      const soft: Theme = { ...theme, solid: 0 };
      const env = mark(dots('disc'), soft, true).alpha / mark(dots('disc'), soft, false).alpha;
      assert.ok(env > 0.05 && env < 0.95, `${theme.id}: a release under way (${env})`);
      const whole = mark(dots('disc'), theme, false);
      const seen = mark(dots('disc'), theme, true);
      near(seen.size / whole.size, env ** (solid * 0.5), `${theme.id}: smaller`);
      near(seen.alpha / whole.alpha, env ** (1 - solid), `${theme.id}: hardly fainter`);
      const glow = mark(dots('glow'), theme, true);
      near(glow.size, mark(dots('glow'), theme, false).size, `${theme.id}: a soft glow keeps its size`);
      near(glow.alpha / mark(dots('glow'), theme, false).alpha, env, `${theme.id}: and fades`);
    }
  });

  test('a layer with a `close` that leaves alpha alone does not thin when stopped', () => {
    const shut = probe((fx) => fx.shape(line, { name: 'part', size: 1, color: 'primary', p: { width: 0.2 }, close: { size: (e) => 1 - e } }), 'sustained', { attack: 0 });
    const vfx = createVfx({ theme: toon, effects: [shut], unit: 1 });
    const h = vfx.play(shut, { seed: 3 });
    vfx.setTime(STEP(20));
    h?.stop();
    vfx.setTime(STEP(22));
    const s = shapesOf(vfx.frame())[0];
    near(s?.p[1] ?? NaN, 0.2, 'full width');
    near(s?.alpha ?? NaN, 1, 'solid');
    assert.ok((s?.hw ?? 1) < 1, 'it shrinks by its close');
  });
});

describe('flat themes: a play restyled with `solid`', () => {
  test('solid 0 in toon draws a fade as neon does; solid 1 in neon turns all of it into thinning', () => {
    const def = shapeOf(line, down);
    const t = STEP(4);
    const off = one(def, toon, t, { solid: 0 });
    near(off.alpha, 1 - off.u, 'alpha as written');
    near(off.p[1] ?? NaN, 0.2, 'width as written');
    const all = one(def, neon, t, { solid: 1 });
    near(all.alpha, 1, 'solid');
    near(all.p[1] ?? NaN, 0.2 * (1 - all.u), 'width x fade');
  });

  test('solid 0 also leaves a see-through level as written', () => {
    const s = one(shapeOf(blob, 0.36), pixel, STEP(4), { solid: 0 });
    near(s.alpha, 0.36, 'alpha');
    near(s.hw, 1, 'size');
  });
});

describe('flat themes: the looks the library ships', () => {
  test('toon thins the whole of a fade: solid to the end, gone under THIN_GONE', () => {
    assert.equal(toon.solid, 1);
    const def = shapeOf(line, down);
    const s = one(def, toon, STEP(4));
    near(s.alpha, 1, 'no see-through share left');
    near(s.p[1] ?? NaN, 0.2 * (1 - s.u), 'width x fade');
    near(s.hw, 1, 'size untouched');
    assert.equal(shapesAt(def, toon, STEP(8)).length, 0, 'gone once the fade is under THIN_GONE');
  });

  test('the shield bubble thins its rim in place, and keeps its size', () => {
    assert.equal(shieldBubble.thin, 'rim');
    const keys = Object.keys(shieldBubble.params);
    const rim = keys.indexOf('rim');
    const s = one(shapeOf(shieldBubble, down), toon, STEP(4));
    near(s.p[rim] ?? NaN, (shieldBubble.params.rim ?? NaN) * (1 - s.u), 'rim x fade');
    near(s.hw, 1, 'no shrinking');
    keys.forEach((k, i) => { if (i !== rim) near(s.p[i] ?? NaN, shieldBubble.params[k] ?? NaN, `${k} untouched`); });
  });

  test('the ring keeps its ink outline to a sliver of its band as it thins', () => {
    // A fixed-width outline on a thinned band would ink all of it: a dark circle in toon.
    assert.match(ring.glsl, /float inkD = d \* max\(1\.0, 0\.12 \/ max\(p_width, 1e-4\)\);/);
    assert.match(ring.glsl, /inked\([^;]*, inkD\)/);
  });

  test('pixel themes draw marks with hard edges, as they draw shapes', () => {
    for (const target of ['gl2', 'three'] as const) {
      const fs = marksFragment(target);
      assert.ok(fs.includes('if (uStyle.x > 0.5) a = step(d, 0.0);'), `${target}: hard coverage`);
      assert.ok(fs.includes('uStyle.x > 0.5 ? step(-outline, d) :'), `${target}: hard outline`);
    }
  });

  test('pixel themes leave out a scene bend of under half an art pixel', () => {
    // Bent by less, a block would move only here and there, as broken dashes over the picture.
    assert.ok(warpFragment(ripple).includes('if (uStyle.x > 1.0 && far * uViewport.y < 0.5 * uStyle.x) discard;'));
  });
});
