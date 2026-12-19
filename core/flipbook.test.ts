import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neon } from '../themes/neon.ts';
import { defineEffect } from './define.ts';
import { createVfx } from './player.ts';
import { MARK_FLOATS } from './glsl.ts';
import { reducedLights } from './frame.ts';
import { asSheet, canvasCell, SHEET_FLOATS, sheetUniforms } from './sheet-uniforms.ts';
import type { Picture } from './types.ts';

const effect = defineEffect({
  id: 'aura.flipbook', title: 'Sheet', category: 'aura', use: 'Draw a cloud of animated marks from a single atlas.',
  find: { en: ['sheet', 'cloud', 'frames'], zh: ['序列', '烟云'] }, events: ['hit.light'], timing: 'once', duration: 2, extent: 4,
  params: {}, build(fx) {
    fx.sprites({ name: 'cloud', sprite: 'puff', count: 8, life: 2, size: 1, rot: 0, alphaOver: 1, color: 'primary' });
  },
});
const pic: Picture = { image: { width: 512, height: 512 }, grid: { columns: 4, rows: 2 }, frames: 7, region: [10, 20, 400, 100] };
function player(picture: Picture) {
  const vfx = createVfx({ effects: [effect], theme: neon, unit: 1 });
  vfx.play(effect, { seed: 12, shapes: { puff: picture }, colors: { primary: '#ff0000' } });
  return (t: number) => { vfx.setTime(t); return vfx.frame(); };
}

test('fractional playback, crop and aspect are per occupied cell, not per atlas', () => {
  const f = player(pic)(0.5);
  assert.equal(f.marks[7], 1.5);
  assert.equal(Math.abs(f.marks[4]! / f.marks[9]!), 2);
  assert.deepEqual(canvasCell(f.items[0]!.tex!, 5.5, [512, 512]).region, [110, 70, 100, 50]);
  assert.equal(player({ ...pic, fps: 10 })(0.675).marks[7], 6);
  const loop = player({ ...pic, fps: 10, loop: true });
  assert.equal(loop(0.675).marks[7], 6.75);
  assert.equal(loop(0.725).marks[7], 0.25);
});

test('random cells vary per particle and survive backward seeks without consuming randomness', () => {
  const seek = player({ ...pic, randomStart: true, loop: true, fps: 2 });
  const cells = (t: number) => {
    const f = seek(t);
    return Array.from({ length: f.markCount }, (_, i) => f.marks[i * MARK_FLOATS + 7]!);
  };
  const first = cells(0.25);
  assert.ok(new Set(first).size > 1);
  assert.deepEqual(cells(0.75), first.map(x => (x + 1) % 7));
  assert.deepEqual(cells(0.25), first);
  const plain = player({ image: pic.image })(0.25), animated = seek(0.25);
  for (let i = 18; i < plain.markCount * MARK_FLOATS; i += MARK_FLOATS) assert.equal(plain.marks[i], animated.marks[i]);
});

test('sim marks without rand get repeatable random start cells', () => {
  const sim = defineEffect({ ...effect, build(fx) {
    fx.sim({ name: 'cloud', init: () => ({}), step() {}, draw(_, pen) {
      for (let i = 0; i < 10; i++) {
        pen.mark({ sprite: 'puff', color: 'primary', size: 1, x: i, y: 0, rand: i === 8 ? 0 : i === 9 ? 0.5 : undefined });
      }
    } });
  } });
  const vfx = createVfx({ effects: [sim], theme: neon });
  vfx.play(sim, { seed: 12, shapes: { puff: { ...pic, matter: true, randomStart: true, loop: true, fps: 2 } } });
  const cells = (t: number) => {
    vfx.setTime(t);
    const f = vfx.frame();
    return Array.from({ length: f.markCount }, (_, i) => f.marks[i * MARK_FLOATS + 7]!);
  };
  const first = cells(0);
  assert.ok(new Set(first.slice(0, 8)).size > 1);
  assert.deepEqual(first.slice(8), [0, 3]);
  assert.deepEqual(cells(0.5), first.map(x => (x + 1) % 7));
  assert.deepEqual(cells(0), first);
});

test('matter gets the styled roles, four live lights and no stale state on plain marks', () => {
  const sheet = player({ ...pic, matter: true })(0.2).items[0]!.tex!;
  assert.ok(asSheet(sheet));
  const out = new Float32Array(SHEET_FLOATS);
  const lights = Array.from({ length: 6 }, (_, x) => ({ x, y: 2, z: 3, r: 1, g: 0, b: 1, radius: 4, intensity: 2 }));
  reducedLights.add(lights[0]!);
  sheetUniforms(out, sheet, lights);
  assert.deepEqual([...out.slice(0, 4)], [4, 2, -7, 1]);
  assert.deepEqual([...out.slice(8, 11)], [1, 0, 0]);
  assert.deepEqual([...out.slice(20, 28)], [1, 2, 3, 4, 1, 0, 1, 2]);
  assert.equal(out[44], 4);
  sheetUniforms(out, { image: pic.image }, lights);
  assert.ok(out.every(v => v === 0));
});

test('lit sheets keep fourteen brightest points, stable ties and no stale lamps', () => {
  const sheet = player({ ...pic, matter: true, sixWay: { image: {} } })(0.2).items[0]!.tex!;
  const out = new Float32Array(SHEET_FLOATS);
  const lamps = Array.from({ length: 17 }, (_, x) => ({ x, y: 0, z: 0, radius: 2, intensity: x + 1, r: 1, g: 1, b: 1 }));
  reducedLights.add(lamps[16]!);
  sheetUniforms(out, sheet, lamps.slice(0, 8), { sheetLights: lamps.slice(8), sheetLightLimit: 99 });
  assert.equal(out[7], 14);
  assert.deepEqual(lamps.slice(2, 16).map(l => l.x), Array.from({ length: 14 }, (_, i) => out[20 + i * 8]));
  sheetUniforms(out, sheet, lamps.slice(0, 1));
  assert.equal(out[7], 1);
  assert.ok(out.slice(28).every(x => x === 0));
});

test('six-way lights obey the sheet cap, ignore reduced flashes and never feed back to the scene', () => {
  const sixWay = { image: {} }, picture = { ...pic, matter: true, sixWay };
  const scene = [1, 2].map(x => ({ x, y: 0, z: 0, r: 0, g: 0, b: 1, intensity: 1, radius: 3 }));
  const out = new Float32Array(SHEET_FLOATS);
  function draw(lights: boolean, sheetLights: number) {
    const p = createVfx({ effects: [effect], theme: neon, lights, sheetLights: scene, budget: { sheetLights } });
    p.play(effect, { shapes: { puff: picture } });
    p.setTime(.2);
    const frame = p.frame();
    assert.equal(frame.lights.length, 0);
    return sheetUniforms(out, frame.items[0]!.tex!, frame.lights, frame);
  }
  assert.equal(draw(false, 4), null);
  assert.equal(draw(true, 0), null);
  assert.equal(draw(true, 1), sixWay);
  assert.equal(out[20], 1);
  assert.equal(out[28], 0);
  reducedLights.add(scene[0]!);
  assert.equal(draw(true, 4), sixWay);
  assert.equal(out[20], 2);
  assert.equal(out[28], 0);
});
