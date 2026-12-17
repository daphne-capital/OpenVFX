import assert from 'node:assert/strict';
import { test } from 'node:test';
import health from '../effects/screen/low-health.ts';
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

test('reactive inputs and simulated particles share the level unless set by name', () => {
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
  assert.deepEqual(read, [0.625, 0.625, 0.5, 0.5, 0.5]);
  h.set('health', 0.8);
  h.style({ level: 0 });
  vfx.frame();
  assert.deepEqual(read, [0.25, 0.25, 0.8, 0.8, 0]);
  h.style({ level: undefined });
  vfx.frame();
  assert.deepEqual(read, [1, 1, 0.8, 0.8, -3]);
  h.kill();
  vfx.play({ ...probe, timing: 'once' }, { level: 0.5 });
  vfx.update(0.25);
  vfx.frame();
  assert.deepEqual(read, [0.625, 0.625, -1, -2, -3]);
});

test('a real low-health effect responds to level without knowing its input name', () => {
  const vfx = createVfx({ theme: neon, effects: [health] });
  const h = vfx.play(health, { level: 1 });
  vfx.update(0.4);
  assert.equal(vfx.frame().items.length, 0);
  h.style({ level: 0.1 });
  assert.ok(vfx.frame().items.length > 0);
  h.set('health', 1);
  assert.equal(vfx.frame().items.length, 0);
});
