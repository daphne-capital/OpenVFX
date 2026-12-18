import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neon } from '../themes/neon.ts';
import { ring } from '../shapes/basic.ts';
import { ripple } from '../shapes/warp.ts';
import { exposure, focusPull, fringe, heatBlur, radialBlur, shockLens } from '../shapes/lens.ts';
import { describeEffect, programsOf } from './describe.ts';
import { programKey, shapeKey, warpFragment } from './glsl.ts';
import { createVfx } from './player.ts';
import type { EffectDef, SpritesSpec } from './types.ts';

function effect(build: EffectDef['build']): EffectDef {
  return {
    id: 'impact.lens-probe', title: 'Lens probe', category: 'impact', timing: 'once', duration: 2, extent: 5,
    use: 'Check camera responses over a moving background.', find: { en: ['lens', 'strike', 'hit'], zh: ['冲击', '镜头'] },
    params: {}, events: [], build,
  };
}

const lenses = [radialBlur, fringe, shockLens, heatBlur, focusPull];

test('warp samples are part of program identity, not blend variants', () => {
  const both = { ...fringe, taps: 5 };
  assert.notEqual(shapeKey(both), shapeKey(fringe));
  assert.notEqual(shapeKey(both), shapeKey({ ...both, symmetric: true }));
  assert.notEqual(shapeKey(both), shapeKey({ ...both, channels: [1, 0, -1] }));
  assert.equal(shapeKey(ripple), 'warp:ripple');
  for (const target of ['gl2', 'three'] as const) {
    assert.equal(warpFragment(ripple, target), warpFragment({ ...ripple, taps: 1 }, target));
    const src = warpFragment(both, target);
    assert.equal(src.match(/texture\(uScene,/g)?.length, 3);
    assert.match(src, /summed \/ 5\.0/);
    assert.match(src, /i < 5;/);
    if (target === 'three') assert.ok(src.indexOf('summed /') < src.indexOf('#include <tonemapping_fragment>'));
  }
  for (const taps of [0, 1.2, 17, Infinity]) assert.throws(() => warpFragment({ ...both, taps }), /warp taps/);
  assert.throws(() => warpFragment({ ...both, channels: [0, NaN, 1] }), /channel scales/);
});

test('only warm and draw the requested scene path; reduced motion also suppresses its fallback', () => {
  const def = effect(fx => lenses.forEach((lens, i) => fx.post(lens, {
    anchored: true, p: { strength: u => 1 - u }, fallback: i ? 'none' : { shape: ring, spec: { color: 'accent', size: 1 } },
  })));
  const game = { effects: [def], theme: neon };
  for (const sceneImage of [true, false]) {
    const keys = [...programsOf({ ...game, sceneImage })].map(programKey);
    assert.deepEqual(keys.sort(), (sceneImage ? lenses : [ring]).map(shapeKey).sort());
    for (const reducedMotion of [true, false]) {
      const player = createVfx({ ...game, sceneImage, reducedMotion });
      player.play(def, { x: 8, y: 2 });
      player.setTime(0.5);
      const items = player.frame().items;
      assert.equal(items.length, reducedMotion ? 0 : sceneImage ? lenses.length : 1);
      for (const item of items) {
        assert.ok(item.kind === 'shape');
        if (sceneImage) {
          assert.deepEqual(item.anchor, [8, 2, 0]);
          assert.equal(item.p[Object.keys(item.def.params).indexOf('strength')], 0.75);
        } else assert.equal(item.def, ring);
      }
    }
  }
});

test('exposure cannot opt out of the flash clock; seeks, reduced motion and flash styling apply', () => {
  const def = effect(fx => fx.post(exposure, { flash: false, dur: 0.2, loop: true }));
  assert.equal(describeEffect(def, neon).flashes, 1);
  assert.equal(describeEffect(def, neon, { reduced: true }).flashes, 0);
  for (const [reducedMotion, flash] of [[false, 0.5], [true, 1], [false, 0]] as const) {
    const player = createVfx({ effects: [def], theme: neon, reducedMotion });
    player.play(def, { flash });
    for (const t of [0.01, 0.21, 0.41, 0.61, 0.21, 0.61, 1.01]) {
      player.setTime(t);
      const items = player.frame().items;
      assert.equal(items.length, reducedMotion || !flash || t === 0.61 ? 0 : 1);
      if (items[0]?.kind === 'shape') assert.equal(items[0].t[3], flash);
    }
  }
  assert.throws(() => describeEffect(effect(fx => fx.shape(exposure, { color: 'core', size: 1 })), neon), /flash limiter/);
});

function motion(spec: Partial<SpritesSpec>, reducedMotion = false) {
  const def = effect(fx => fx.sprites({ sprite: 'disc', count: 4, life: 2, size: 0.1, dir: 0, spread: 0,
    speed: 4, color: 'primary', velocityStretch: 0.5, ...spec }));
  const player = createVfx({ theme: neon, effects: [def], groundSquash: 0.25, reducedMotion });
  player.play(def, { seed: 37 });
  return (time: number) => {
    player.setTime(time);
    const frame = player.frame();
    assert.ok(frame.markCount > 0);
    const m = frame.marks;
    const width = Math.hypot(m[8]!, m[9]!);
    return [m[4]! / width, m[5]! / width].map(v => Math.round(v * 10000) / 10000);
  };
}

test('stretch follows projected velocity and clamps length without changing width', () => {
  assert.deepEqual(motion({})(0), [3, 0]);
  assert.deepEqual(motion({ speed: 0 })(0), [1, 0]);
  assert.deepEqual(motion({ velocityStretch: { amount: 1, max: 2 } })(0), [2, 0]);
  assert.deepEqual(motion({ space: 'ground', dir: Math.PI / 2 })(0), [0, 1.5]);
  assert.deepEqual(motion({}, true)(0), [1, 0]);
  assert.deepEqual(motion({ speed: 0, from: { shape: 'point', at: [1, 0] }, orbit: 2 })(0), [0, 2]);
  assert.deepEqual(motion({ speed: 0, pull: { to: [4, 0], over: u => u } })(0.5), [2, 0]);
  const drag = motion({ drag: Math.log(2) });
  assert.deepEqual(drag(1), [2, 0]);
  const seek = motion({ wobble: { amp: 0.5, freq: 2 }, gravity: 9, orbit: 1 });
  const first = seek(0.25);
  seek(1);
  assert.deepEqual(seek(0.25), first);
});
