// defineEffect is the first gate an effect meets: a definition it lets through is trusted by the player and by the
// gate's own loops (whose run time scales with duration and release). Each rule is proven to fire, including the
// limits on duration, release and attack that keep those loops short.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { glow } from '../shapes/basic.ts';
import { createVfx } from './player.ts';
import { defineEffect, defineShape, effectProblems, MAX_FADE } from './define.ts';
import { neon } from '../themes/index.ts';
import type { EffectDef, ShapeDef } from './types.ts';

function valid(over: Partial<EffectDef> = {}): EffectDef {
  return {
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A small probe effect that exists only for these tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing: 'sustained', duration: 1,
    release: 0.3, extent: 1, params: { size: { default: 1, min: 0.5, max: 2, about: 'Size of the probe.' } },
    build(fx) {
      fx.shape(glow, { size: fx.p.size ?? 1, color: 'core' });
    },
    ...over,
  };
}

describe('effectProblems', () => {
  test('a valid definition has no problems', () => {
    assert.deepEqual(effectProblems(valid()), []);
  });

  const cases: [string, Partial<EffectDef>, RegExp][] = [
    ['id not kebab', { id: 'aura.Probe_1' }, /category\.kebab-name/],
    ['id without a dot', { id: 'auraprobe' }, /category\.kebab-name/],
    ['id of another category', { id: 'impact.probe' }, /start with its category/],
    ['unknown category', { id: 'sparkle.probe', category: 'sparkle' }, /not in CATEGORIES/],
    ['short title', { title: 'Ab' }, /title/],
    ['long title', { title: 'A'.repeat(41) }, /title/],
    ['short use', { use: 'Too short.' }, /use/],
    ['few English phrases', { find: { en: ['a', 'b'], zh: ['甲', '乙'] } }, /find\.en/],
    ['few Chinese phrases', { find: { en: ['a', 'b', 'c'], zh: ['甲'] } }, /find\.zh/],
    ['unknown timing', { timing: 'forever' as EffectDef['timing'] }, /timing/],
    ['zero duration', { duration: 0 }, /duration/],
    ['long duration', { duration: 31 }, /duration/],
    ['NaN duration', { duration: Number.NaN }, /duration/],
    ['zero extent', { extent: 0 }, /extent/],
    ['huge extent', { extent: 41 }, /extent/],
    ['NaN extent', { extent: Number.NaN }, /extent/],
    ['extentMax below extent', { extentMax: 0.5 }, /extentMax/],
    ['huge extentMax', { extentMax: 41 }, /extentMax/],
    ['NaN extentMax', { extentMax: Number.NaN }, /extentMax/],
    ['cyclic without release', { release: undefined }, /release/],
    ['cyclic with zero release', { release: 0 }, /release/],
    ['parameter not camelCase', { params: { Big: { default: 1, min: 0, max: 2, about: 'A parameter.' } } }, /camelCase/],
    ['parameter min above max', { params: { size: { default: 1, min: 2, max: 0, about: 'A parameter.' } } }, /min < max/],
    ['parameter default outside range', { params: { size: { default: 5, min: 0, max: 2, about: 'A parameter.' } } }, /default in range/],
    ['parameter NaN default', { params: { size: { default: Number.NaN, min: 0, max: 2, about: 'A parameter.' } } }, /default in range/],
    ['parameter without description', { params: { size: { default: 1, min: 0, max: 2, about: 'x' } } }, /description/],
  ];
  for (const [name, over, re] of cases) {
    test(`rejects: ${name}`, () => {
      const problems = effectProblems(valid(over));
      assert.ok(problems.some((p) => re.test(p)), `expected ${re} in ${JSON.stringify(problems)}`);
    });
  }

  test('accepts up to 24 parameters and rejects more', () => {
    const many = (n: number): EffectDef['params'] => {
      const params: EffectDef['params'] = {};
      for (let i = 0; i < n; i += 1) params[`p${i}`] = { default: 1, min: 0, max: 2, about: 'A parameter.' };
      return params;
    };
    assert.ok(!effectProblems(valid({ params: many(24) })).some((p) => /parameters/.test(p)));
    assert.ok(effectProblems(valid({ params: many(25) })).some((p) => /at most 24 parameters/.test(p)));
  });

  test('a one-shot needs no release', () => {
    assert.deepEqual(effectProblems(valid({ timing: 'once', release: undefined })), []);
  });

  // The gate's behaviour checks run a cyclic effect until stop + release, frame by frame. A release in milliseconds
  // (450) makes one check take minutes; Infinity never ends. The player keeps such an effect alive that long too.
  test('rejects a release that is not a finite number of seconds within the 30 s duration cap', () => {
    for (const release of [Number.POSITIVE_INFINITY, 450]) {
      assert.ok(effectProblems(valid({ release })).length > 0, `release ${release} accepted`);
    }
  });

  // attack feeds `ease.smooth(age / attack)`. NaN and negative values fall back to no attack (the player tests
  // attack > 0), but Infinity keeps every looping layer at zero alpha for ever: an effect that never appears.
  test('rejects an infinite attack', () => {
    assert.ok(effectProblems(valid({ attack: Number.POSITIVE_INFINITY })).length > 0, 'attack Infinity accepted');
    const def = valid({ attack: Number.POSITIVE_INFINITY });
    const vfx = createVfx({ theme: neon, effects: [def] });
    vfx.play(def);
    vfx.setTime(5);
    assert.ok(vfx.frame().items.length > 0, 'nothing is drawn five seconds in');
  });

  test('release and attack: at most 10 s (MAX_FADE); attack may be 0; NaN and negative values are rejected', () => {
    assert.equal(MAX_FADE, 10);
    assert.deepEqual(effectProblems(valid({ release: 10, attack: 10 })), []);
    assert.deepEqual(effectProblems(valid({ attack: 0 })), []);
    for (const release of [10.5, -1, Number.NaN]) assert.ok(effectProblems(valid({ release })).some((p) => /release/.test(p)), `release ${release}`);
    for (const attack of [10.5, -1, Number.NaN]) assert.ok(effectProblems(valid({ attack })).some((p) => /attack/.test(p)), `attack ${attack}`);
  });

  test('the player ends a definition that skipped the check with an infinite release', () => {
    const def = valid({ release: Number.POSITIVE_INFINITY });
    const vfx = createVfx({ theme: neon, effects: [def] });
    const h = vfx.play(def);
    vfx.update(0.5);
    h.stop();
    for (let i = 0; i < 12; i += 1) vfx.update(1);
    assert.equal(h.alive, false);
  });
});

describe('defineEffect and defineShape', () => {
  test('defineEffect throws with the reasons and freezes a valid definition', () => {
    assert.throws(() => defineEffect(valid({ title: 'x', duration: 0 })), /Effect "aura\.probe": .*title.*duration/);
    const def = defineEffect(valid());
    assert.ok(Object.isFrozen(def));
  });

  const shape = (over: Partial<ShapeDef>): ShapeDef => ({
    name: 'probe-shape', about: 'A probe.', params: { a: 1 }, glsl: 'vec4 shape(vec2 uv) { return vec4(c0, 1.0); }', ...over,
  });

  test('defineShape checks its name, parameter count and entry point', () => {
    assert.ok(Object.isFrozen(defineShape(shape({}))));
    assert.throws(() => defineShape(shape({ name: 'Probe Shape' })), /kebab/);
    const params: Record<string, number> = {};
    for (let i = 0; i < 17; i += 1) params[`p${i}`] = 0;
    assert.throws(() => defineShape(shape({ params })), /16/);
    assert.throws(() => defineShape(shape({ glsl: 'vec4 other(vec2 uv) { return vec4(0.0); }' })), /vec4 shape/);
    assert.throws(() => defineShape(shape({ warp: true })), /vec2 warp/);
    assert.ok(defineShape(shape({ warp: true, glsl: 'vec2 warp(vec2 uv) { return vec2(0.0); }' })));
  });
});
