import assert from 'node:assert/strict';
import { test } from 'node:test';
import trap from '../effects/arcane/rune-trap.ts';
import health from '../effects/screen/low-health.ts';
import recall from '../effects/teleport/recall.ts';
import lean from '../effects/ui/bicycle-lean-angle.ts';
import picker from '../effects/ui/colour-picker-gradient-drag.ts';
import { neon } from '../themes/index.ts';
import { createVfx } from './player.ts';
import { mergeStyles } from './style.ts';
import type { EffectDef } from './types.ts';

test('level multiplies intensity once, before clamping; the nearest finite level wins', () => {
  assert.equal(mergeStyles([{ intensity: 2 }, { level: -1 }]).intensity, 0.5);
  assert.equal(mergeStyles([{ level: 0 }, { level: 0.5 }]).intensity, 0.625);
  assert.equal(mergeStyles([{ intensity: 2, level: 2 }, { intensity: 2 }]).intensity, 3);
  assert.equal(mergeStyles([{ intensity: 2 }, { intensity: 2, level: 0 }]).intensity, 1);
  assert.deepEqual(mergeStyles([{ level: NaN }]), mergeStyles([]));
});

test('level changes both intensities without replacing reactive or simulated input defaults', () => {
  let read: number[] = [];
  const probe: EffectDef = { ...health, build(fx) {
    fx.sim({
      init: () => 0, step() {},
      draw(_s, _pen, _t, io) {
        read = [fx.intensity, io.intensity, fx.input('health', -1), io.input('health', -2), io.input('power', -3)];
      },
    });
  } };
  const vfx = createVfx({ theme: neon, effects: [probe] });
  const h = vfx.play(probe, { level: 0.5 });
  vfx.update(0.25);
  vfx.frame();
  assert.deepEqual(read, [0.625, 0.625, -1, -2, -3]);
  h.set('health', 0.8);
  h.style({ level: 0 });
  vfx.frame();
  assert.deepEqual(read, [0.25, 0.25, 0.8, 0.8, -3]);
  h.style({ level: undefined });
  vfx.frame();
  assert.deepEqual(read, [1, 1, 0.8, 0.8, -3]);
  h.kill();
  vfx.play({ ...probe, timing: 'once' }, { level: 0.5 });
  vfx.update(0.25);
  vfx.frame();
  assert.deepEqual(read, [0.625, 0.625, -1, -2, -3]);
});

test('low-health strength responds to level independently of the health input', () => {
  const vfx = createVfx({ theme: neon, effects: [health] });
  const h = vfx.play(health, { level: 1 });
  vfx.update(0.4);
  const strength = () => {
    const item = vfx.frame().items[0];
    assert.ok(item?.kind === 'shape');
    return item.t[3];
  };
  const full = strength();
  h.style({ level: 0.1 });
  assert.ok(strength() > 0 && strength() < full);
  h.set('health', 1);
  assert.equal(vfx.frame().items.length, 0);
  h.style({ level: 1 });
  assert.equal(vfx.frame().items.length, 0);
  h.set('health', 0.1);
  assert.ok(vfx.frame().items.length > 0);
});

for (const [def, inputs] of [[trap, ['triggered']], [recall, ['progress']], [lean, ['lean']], [picker, ['x', 'y']]] as const) {
  test(def.id + ': level preserves automatic behaviour and explicit controls', () => {
    function run(level?: number, forced = false) {
      const vfx = createVfx({ theme: neon, effects: [def] });
      const h = vfx.play(def, { seed: 1, ...(level === undefined ? {} : { level }) });
      if (forced) for (const name of inputs) h.set(name, 1);
      return (time: number) => { vfx.setTime(time); return vfx.frame(); };
    }
    const plain = run(); const full = run(1);
    const forced = run(undefined, true); const both = run(1, true);
    for (const time of [0.3, 0.8, 1.5, 2.5]) {
      assert.deepEqual(full(time), plain(time), 'level 1 must be neutral');
      assert.deepEqual(both(time), forced(time), 'named inputs still win');
    }
    assert.notDeepEqual(plain(0.8), forced(0.8), 'the controls affect the frame');
  });
}

for (const baked of [false, true]) {
  test(`driving level keeps a minute of sim state (${baked ? 'built size' : 'live reads'})`, () => {
    let builds = 0; let inits = 0; let steps = 0; let lastStep = 0;
    let drawn: number[] = [];
    const def: EffectDef = { ...recall, build(fx) {
      builds++;
      const size = baked ? fx.intensity : undefined;
      fx.sim({
        init() { inits++; return 0; },
        step(_s, _dt, _t, _rng, io) { steps++; lastStep = io.intensity; },
        draw(_s, _pen, _t, io) { drawn = [size ?? fx.intensity, fx.intensity, io.intensity]; },
      });
    } };
    const vfx = createVfx({ theme: neon, effects: [def] });
    const h = vfx.play(def, { intensity: 2 });
    vfx.update(60);
    vfx.frame();
    assert.equal(steps, 3600);
    for (let i = 0; i < 60; i++) {
      const level = i / 60;
      h.style({ level });
      vfx.update(1 / 60);
      vfx.frame();
      const intensity = 2 * (0.25 + 0.75 * level);
      assert.deepEqual(drawn, [intensity, intensity, intensity]);
      assert.equal(lastStep, intensity);
      assert.equal(inits, 1);
      assert.equal(steps, 3601 + i);
    }
    if (!baked) assert.equal(builds, 1);
    h.style({ intensity: 1 });
    vfx.frame();
    assert.equal(inits, 2, 'ordinary intensity restyles still reset a sim');
  });
}
