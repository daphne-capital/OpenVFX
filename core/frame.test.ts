// The frame is the whole interface to renderers: 20 floats a mark, 12 a ribbon vertex, items in painter's order.
// A renderer trusts the layout blindly, so it is checked field by field here.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Frame, Place } from './frame.ts';
import { MARK_FLOATS, RIBBON_FLOATS } from './glsl.ts';
import { view2d } from './player.ts';
import type { ShapeItem } from './frame.ts';
import { glow } from '../shapes/basic.ts';

const near = (a: number | undefined, b: number, eps = 1e-5): boolean => a !== undefined && Math.abs(a - b) <= eps;

function place(rot = 0, ox = 0, oy = 0, s = 1, yDown = false, ground = false, squash = 1): Place {
  return new Place().set(view2d(yDown, squash), ground, false, rot, ox, oy, 0, s);
}

function shapeItem(): ShapeItem {
  return {
    kind: 'shape', def: glow, screen: false, anchor: null, pos: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0],
    p: new Float32Array(16), c: new Float32Array(12), t: [0, 0, 0, 1], add: 0, aspect: 1,
  };
}

describe('Frame layout', () => {
  test('the sizes renderers rely on', () => {
    assert.equal(MARK_FLOATS, 20);
    assert.equal(RIBBON_FLOATS, 12);
  });

  test('a mark writes position, axes, shape, colour and the per-mark numbers where the renderer reads them', () => {
    const f = new Frame();
    const pl = place(Math.PI / 2, 10, 20, 2);
    // Effect point (1, 0) turned a quarter turn lands at +y, scaled by 2, around origin (10, 20).
    f.mark(pl, 1, 0, 0, 0.5, 3, 0, 4, 0.1, 0.2, 0.3, 0.9, 0.7, 0.35, 0.6, 0.15, 0.42, 0.8);
    const m = f.marks;
    assert.ok(near(m[0], 10) && near(m[1], 22) && near(m[2], 0), `position ${m[0]}, ${m[1]}`);
    assert.equal(m[3], 4);
    // Long axis: size * aspect * scale = 3 along the turned x axis (now +y); short axis: size * scale = 1.
    assert.ok(near(Math.hypot(m[4] ?? 0, m[5] ?? 0, m[6] ?? 0), 3), 'long half-axis');
    assert.ok(near(m[5], 3), 'long axis follows the turn');
    assert.ok(near(Math.hypot(m[8] ?? 0, m[9] ?? 0, m[10] ?? 0), 1), 'short half-axis');
    assert.ok(near(m[7], 0.7) && near(m[11], 0.35));
    assert.ok(near(m[12], 0.1) && near(m[13], 0.2) && near(m[14], 0.3) && near(m[15], 0.9));
    assert.ok(near(m[16], 0.6) && near(m[17], 0.15) && near(m[18], 0.42) && near(m[19], 0.8));
    assert.equal(f.markCount, 1);
    // Marks also say how they stand (upright here, on no floor), which the three.js depth corrections read.
    assert.deepEqual(f.items, [{ kind: 'marks', first: 0, count: 1, lying: false, floor: null }]);
  });

  test('a y-down host flips the up axis, so +y in effect units still points up on screen', () => {
    const f = new Frame();
    f.mark(place(0, 0, 0, 1, true), 0, 1, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    assert.ok(near(f.marks[1], -1), `y = ${f.marks[1]}`);
  });

  test('ground layers are squashed by the side-view factor', () => {
    const f = new Frame();
    f.mark(place(0, 0, 0, 1, false, true, 0.45), 0, 1, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    assert.ok(near(f.marks[1], 0.45), `y = ${f.marks[1]}`);
  });

  test('marks too faint or too small are skipped', () => {
    const f = new Frame();
    const pl = place();
    f.mark(pl, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0.003, 1, 0, 0, 0, 0, 0);
    f.mark(pl, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    f.mark(pl, 0, 0, 0, -1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    assert.equal(f.markCount, 0);
    assert.equal(f.items.length, 0);
  });

  // NaN passes the `a <= 0.003 || size <= 0` guard (every comparison with NaN is false), so a curve that returns NaN
  // writes NaN into the instance buffer the renderer uploads.
  test('a mark with NaN alpha or size is not written', () => {
    const f = new Frame();
    const pl = place();
    f.mark(pl, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, Number.NaN, 1, 0, 0, 0, 0, 0);
    f.mark(pl, 0, 0, 0, Number.NaN, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    assert.equal(f.markCount, 0);
  });

  test('consecutive marks share one item; anything in between starts a new one (painter\'s order)', () => {
    const f = new Frame();
    const pl = place();
    for (let i = 0; i < 3; i += 1) f.mark(pl, i, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    f.items.push(shapeItem());
    f.mark(pl, 9, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    f.vert(0, 0, 0, 0, 0, -1, 1, 1, 1, 1, 1);
    f.vert(1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1);
    f.mark(pl, 10, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    assert.deepEqual(f.items.map((i) => (i.kind === 'marks' || i.kind === 'ribbon' ? `${i.kind}:${i.first}+${i.count}` : i.kind)), [
      'marks:0+3', 'shape', 'marks:3+1', 'ribbon:0+2', 'marks:4+1',
    ]);
  });

  test('buffers grow past their first size and keep what was written', () => {
    const f = new Frame();
    const pl = place();
    for (let i = 0; i < 5000; i += 1) f.mark(pl, i, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    for (let i = 0; i < 3000; i += 1) f.vert(i, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1);
    assert.equal(f.markCount, 5000);
    assert.equal(f.vertCount, 3000);
    for (const i of [0, 1023, 1024, 4999]) assert.equal(f.marks[i * MARK_FLOATS], i);
    for (const i of [0, 1023, 1024, 2999]) assert.equal(f.verts[i * RIBBON_FLOATS], i);
    assert.deepEqual(f.items, [{ kind: 'marks', first: 0, count: 5000, lying: false, floor: null }, { kind: 'ribbon', first: 0, count: 3000 }]);
  });

  test('begin() empties the frame', () => {
    const f = new Frame();
    f.mark(place(), 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0);
    f.lights.push({ x: 0, y: 0, z: 0, r: 1, g: 1, b: 1, intensity: 1, radius: 1 });
    f.begin();
    assert.equal(f.markCount, 0);
    assert.equal(f.vertCount, 0);
    assert.equal(f.items.length, 0);
    assert.equal(f.lights.length, 0);
  });
});
