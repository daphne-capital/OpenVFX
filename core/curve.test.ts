// Curves are the vocabulary effects are written in: a curve that misses its end points or returns NaN ends up as a
// pop or a NaN in the frame buffer. These tests hold each helper to what its doc comment promises.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { THEMES } from '../themes/index.ts';
import { ELEMENTS } from '../elements/index.ts';
import { at, bump, clamp01, ease, fade, fall, hex, keys, lerp, maxOf, mixRgb, pick, pulse, ramp } from './curve.ts';
import { ROLES } from './types.ts';

const near = (a: number, b: number, eps = 1e-9): boolean => Math.abs(a - b) <= eps;
const grid = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);

describe('basic helpers', () => {
  test('clamp01 and lerp', () => {
    assert.equal(clamp01(-2), 0);
    assert.equal(clamp01(0.3), 0.3);
    assert.equal(clamp01(7), 1);
    assert.equal(lerp(2, 6, 0), 2);
    assert.equal(lerp(2, 6, 1), 6);
    assert.equal(lerp(2, 6, 0.25), 3);
  });

  test('at() reads constants, falls back on undefined and clamps u for functions', () => {
    const seen: number[] = [];
    const f = (u: number): number => {
      seen.push(u);
      return u * 10;
    };
    assert.equal(at(4, 0.5), 4);
    assert.equal(at(undefined, 0.5), 1);
    assert.equal(at(undefined, 0.5, 7), 7);
    assert.equal(at(f, -3), 0);
    assert.equal(at(f, 9), 10);
    assert.equal(at(f, 0.25), 2.5);
    assert.ok(seen.every((u) => u >= 0 && u <= 1), 'a curve function only ever sees u in 0..1');
  });

  test('pick() and maxOf() read ranges', () => {
    assert.equal(pick(3, 0.9), 3);
    assert.equal(pick([2, 4], 0), 2);
    assert.equal(pick([2, 4], 1), 4);
    assert.equal(pick([2, 4], 0.5), 3);
    assert.equal(pick(undefined, 0.5, 8), 8);
    assert.equal(maxOf(5), 5);
    assert.equal(maxOf([7, 2]), 7);
  });

  test('ramp() runs from a to b through its ease', () => {
    for (const e of Object.values(ease)) {
      const r = ramp(-2, 3, e);
      assert.ok(near(r(0), -2), 'start');
      assert.ok(near(r(1), 3), 'end');
    }
  });
});

describe('eases', () => {
  test('every ease starts at 0 and ends at 1', () => {
    for (const [name, e] of Object.entries(ease)) {
      assert.ok(near(e(0), 0), `${name}(0) = ${e(0)}`);
      assert.ok(near(e(1), 1), `${name}(1) = ${e(1)}`);
    }
  });

  test('the plain eases never go backwards and stay in 0..1', () => {
    const plain = ['linear', 'in', 'out', 'inOut', 'inCubic', 'outCubic', 'outQuint', 'outExpo', 'smooth'] as const;
    for (const name of plain) {
      const e = ease[name];
      let prev = e(0);
      for (const u of grid(2000)) {
        const v = e(u);
        assert.ok(v >= prev - 1e-12, `${name} goes backwards at ${u}`);
        assert.ok(v >= 0 && v <= 1, `${name}(${u}) = ${v}`);
        prev = v;
      }
    }
  });

  test('outBack overshoots then settles; outElastic oscillates but stays finite', () => {
    const back = grid(1000).map(ease.outBack);
    assert.ok(Math.max(...back) > 1, 'outBack overshoots');
    const elastic = grid(1000).map(ease.outElastic);
    assert.ok(elastic.every(Number.isFinite));
    assert.ok(Math.max(...elastic) > 1);
  });

  test('inOut is continuous at its midpoint', () => {
    assert.ok(Math.abs(ease.inOut(0.5 - 1e-9) - ease.inOut(0.5 + 1e-9)) < 1e-6);
  });
});

describe('keys', () => {
  const k = keys([0.2, 1], [0.5, 3], [0.9, -1]);

  test('holds the first value before the first point and the last after the last', () => {
    assert.equal(k(0), 1);
    assert.equal(k(0.2), 1);
    assert.equal(k(0.95), -1);
    assert.equal(k(1), -1);
  });

  test('passes through every point and is straight between them', () => {
    assert.ok(near(k(0.5), 3));
    assert.ok(near(k(0.9), -1));
    assert.ok(near(k(0.35), 2));
    assert.ok(near(k(0.7), 1));
  });

  test('empty and single-point keys are constants; a repeated u makes a clean step', () => {
    assert.equal(keys()(0.4), 0);
    assert.equal(keys([0.5, 2])(0.1), 2);
    assert.equal(keys([0.5, 2])(0.9), 2);
    const step = keys([0, 0], [0.5, 0], [0.5, 1], [1, 1]);
    for (const u of grid(100)) assert.ok(Number.isFinite(step(u)));
    assert.equal(step(0.25), 0);
    assert.equal(step(0.75), 1);
  });
});

describe('fade, bump, fall, pulse', () => {
  test('fade(up, down) rises from 0, holds 1, falls back to 0, and never leaves 0..1', () => {
    for (const up of [0, 0.05, 0.1, 0.3, 0.5]) {
      for (const down of [0, 0.05, 0.3, 0.5]) {
        const f = fade(up, down);
        for (const u of grid(400)) {
          const v = f(u);
          assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `fade(${up}, ${down})(${u}) = ${v}`);
        }
        assert.equal(f(0), up > 0 ? 0 : 1, `fade(${up}, ${down})(0)`);
        assert.equal(f(1), down > 0 ? 0 : 1, `fade(${up}, ${down})(1)`);
        if (up + down < 0.9) assert.equal(f(up + (1 - up - down) / 2), 1, 'holds 1 in the middle');
      }
    }
  });

  test('bump(peak) is zero at both ends and 1 at its peak, for peaks inside 0..1', () => {
    for (let peak = 0.05; peak < 0.96; peak += 0.05) {
      const b = bump(peak);
      assert.ok(near(b(0), 0), `bump(${peak})(0) = ${b(0)}`);
      assert.ok(near(b(1), 0), `bump(${peak})(1) = ${b(1)}`);
      assert.ok(near(b(peak), 1), `bump(${peak})(peak) = ${b(peak)}`);
      for (const u of grid(200)) assert.ok(b(u) >= 0 && b(u) <= 1 + 1e-12);
    }
  });

  // bump(1)(1) divides 0 by 0. The NaN goes straight into a mark's alpha or size; Frame.mark's `<= 0` guard does not
  // stop NaN, so it reaches the renderer.
  test('bump at the extreme peaks 0 and 1 stays finite and zero at both ends', () => {
    for (const peak of [0, 1]) {
      const b = bump(peak);
      for (const u of grid(100)) assert.ok(Number.isFinite(b(u)), `bump(${peak})(${u}) = ${b(u)}`);
      assert.equal(b(0), 0);
      assert.equal(b(1), 0);
    }
  });

  test('fall(from) is 1 until `from`, then falls without going back up to 0', () => {
    for (const from of [0, 0.2, 0.6, 0.95]) {
      const f = fall(from, ease.out);
      let prev = 1;
      for (const u of grid(400)) {
        const v = f(u);
        if (u <= from) assert.equal(v, 1);
        assert.ok(v <= prev + 1e-12, `fall(${from}) rises at ${u}`);
        prev = v;
      }
      assert.ok(near(f(1), 0), `fall(${from})(1) = ${f(1)}`);
    }
  });

  test('pulse(n) repeats 0..1..0 exactly n times', () => {
    for (const n of [1, 2, 3, 5]) {
      const p = pulse(n);
      assert.ok(near(p(0), 0) && near(p(1), 0));
      for (let i = 0; i < n; i += 1) assert.ok(near(p((i + 0.5) / n), 1), `peak ${i} of pulse(${n})`);
      let peaks = 0;
      const xs = grid(1000).map(p);
      for (let i = 1; i < xs.length - 1; i += 1) if ((xs[i] ?? 0) > (xs[i - 1] ?? 0) && (xs[i] ?? 0) >= (xs[i + 1] ?? 0)) peaks += 1;
      assert.equal(peaks, n);
    }
  });
});

describe('colours', () => {
  test('hex() reads #rrggbb and mixRgb() blends channels', () => {
    assert.deepEqual(hex('#ff8000'), [1, 128 / 255, 0]);
    assert.deepEqual(hex('#000000'), [0, 0, 0]);
    assert.deepEqual(mixRgb([0, 0, 0], [1, 0.5, 0.25], 0.5), [0.5, 0.25, 0.125]);
  });

  test('every theme and element colour is a valid #rrggbb, so hex() never silently gives black', () => {
    const bad: string[] = [];
    const ok = (v: string | undefined): boolean => v === undefined || /^#[0-9a-fA-F]{6}$/.test(v);
    for (const t of THEMES) {
      for (const role of ROLES) if (!ok(t.roles[role])) bad.push(`${t.id}.roles.${role}`);
      for (const [role, v] of Object.entries(t.onLight ?? {})) if (!ok(v)) bad.push(`${t.id}.onLight.${role}`);
    }
    for (const e of ELEMENTS) {
      for (const [role, v] of Object.entries(e.roles)) if (!ok(v)) bad.push(`${e.id}.roles.${role}`);
      for (const [role, v] of Object.entries(e.onLight ?? {})) if (!ok(v)) bad.push(`${e.id}.onLight.${role}`);
    }
    assert.deepEqual(bad, []);
  });
});
