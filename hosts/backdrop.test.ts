import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neon } from '../themes/neon.ts';
import { ortho2d } from '../render/gl2/renderer.ts';
import { inView, pixelsProbe, SceneProbe, Snapshot, through } from './lib/backdrop-probe.ts';

function split(vertical = false) {
  const data = new Uint8ClampedArray(16 * 8 * 4);
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const v = (vertical ? y >= 4 : x >= 8) ? 255 : 0;
      data.set([v, v, v, 255], (y * 16 + x) * 4);
    }
  }
  return pixelsProbe(data, 16, 8);
}

test('measure the visible area, not just the centre or the whole scene', () => {
  const probe = split();
  assert.equal(probe(0.25, 0.5, 0.1, 0.1), 0);
  assert.equal(probe(0.75, 0.5, 0.1, 0.1), 1);
  assert.equal(probe(0.5, 0.5, 0.25, 0.25), 0.5);
  assert.equal(probe(0.375, 0.5, 0.25, 0.25), 0.25);
  assert.equal(probe(1.125, 0.5, 0.25, 0.25), 1, 'clip at the picture edge');
  assert.equal(probe(-1, 0.5, 0.1, 0.1), null);
});

test('camera and fixed-size crops agree with the renderer, with bottom-up rows for GL textures', () => {
  const view = ortho2d(160, 80);
  assert.equal(inView(split(), view)(120, 20, 10, 10), 1);
  assert.equal(inView(split(), view, false, 0.5, 0.5)(120, 20, 10, 10), 0);
  assert.equal(inView(split(true), view)(40, 20, 10, 10), 0);
  assert.equal(inView(split(true), view, true)(40, 20, 10, 10), 1);
  const rotated = through(split(), { a: 0, b: 1, c: -2, d: 0, e: 160, f: 0 }, 160, 80);
  assert.equal(rotated(20, 20, 5, 5), 1);
  assert.equal(rotated(20, 50, 5, 20), 0.25);
});

test('transparent or missing scenes have no reading; premultiplied and ordinary samples agree', () => {
  assert.equal(new SceneProbe().read(null)(0, 0, 1, 1), null);
  assert.equal(pixelsProbe([255, 255, 255, 0], 1, 1)(0.5, 0.5, 1, 1), null);
  const pixel = (p: number[], premultiplied = false) => pixelsProbe(p, 1, 1, premultiplied)(0.5, 0.5, 1, 1);
  assert.equal(pixel([128, 128, 128, 128], true), pixel([255, 255, 255, 128]));
  assert.ok((pixel([0, 255, 0, 255]) ?? 0) > (pixel([0, 0, 255, 255]) ?? 1));
});

test('a host shares each snapshot for the configured interval, including unreadable pictures', () => {
  for (const [backdropIntervalMs, gap] of [[undefined, 200], [NaN, 200], [10, 100], [150, 150], [500, 250]] as const) {
    const cache = new Snapshot();
    const clock = { time: 1, options: { theme: neon, effects: [], backdropIntervalMs } };
    let reads = 0;
    const read = () => { reads++; return reads === 1 ? split() : () => null; };
    assert.equal(cache.sample(clock, read)(0.75, 0.5, 0.1, 0.1), 1);
    clock.time += (gap - 1) / 1000;
    assert.equal(cache.sample(clock, read)(0.25, 0.5, 0.1, 0.1), 0);
    assert.equal(reads, 1);
    clock.time += 0.001;
    assert.equal(cache.sample(clock, read)(0.25, 0.5, 0.1, 0.1), null);
    cache.sample(clock, read);
    assert.equal(reads, 2);
    clock.time = 0;
    cache.sample(clock, read);
    assert.equal(reads, 3);
  }
});
