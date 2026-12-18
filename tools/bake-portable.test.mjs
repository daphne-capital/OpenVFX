import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createVfx, defineEffect } from '../core/index.ts';
import { neon } from '../themes/index.ts';
import { drawPortable, sampleTrack } from '../examples/portable/player.js';
import { loadDef, optionsFrom, planSheet } from './bake.mjs';
import { describePortable, exportPortable, portableSchema } from './lib/portable-effect.mjs';
import { validate } from './lib/sheet.mjs';
import { wrapForSheet } from './stage/bake-plan.ts';

const probe = defineEffect({
  id: 'aura.probe', title: 'Probe', category: 'aura', use: 'Measure motion and colour in a portable take.',
  find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing: 'once', duration: 1, extent: 4, params: {},
  build(fx) {
    fx.sprites({ name: 'dot', sprite: 'square', count: 1, life: 1, from: { shape: 'point', at: [0.2, 0.4] },
      speed: 2, dir: 0, spread: 0, gravity: 2, size: 1, sizeOver: u => 1 - u, alphaOver: u => 1 - u * u, color: u => [u, 1 - u, 0.5] });
    fx.light({ name: 'lamp', color: 'primary', radius: 3, intensity: u => 1 - u });
    fx.sound('hit', { at: 0.25, pitch: 1.3, volume: 0.4 });
    fx.feel({ at: 0.25, shake: 0.3, hitstop: 35 });
    fx.signal('contact', 0.25);
  },
});
const options = optionsFrom({ portable: true, fps: 10 });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.0002, `${actual} != ${expected}`);

test('portable files validate and identical plays write identical bytes', async t => {
  const out = mkdtempSync(join(tmpdir(), 'portable-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const write = async () => readFileSync((await exportPortable(probe, { ...options, out })).file);
  const bytes = await write();
  assert.deepEqual(await write(), bytes);
  const data = JSON.parse(bytes);
  assert.deepEqual(validate(portableSchema, data), []);
  const broken = JSON.parse(bytes);
  delete broken.layers[1].samples[0][1].radius;
  assert.ok(validate(portableSchema, broken).length);
  data.layers[0].tracks[0].curves.pop();
  assert.ok(validate(portableSchema, data).length);
});

test('portable tracks sample motion, size, alpha and colour over life', () => {
  const { data } = describePortable(probe, options);
  const layer = data.layers[0];
  assert.deepEqual(layer.gravity, [0, -2]);
  assert.equal(layer.tracks.length, 1);
  assert.equal(layer.shape, 'square');
  for (const [i, t] of data.timeline.times.entries()) {
    const sample = sampleTrack(layer.tracks[0], i);
    const want = { x: 0.2 + 2 * t, y: -0.4 + t * t, velocityX: 2, velocityY: -2 * t, size: 1 - t, alpha: 1 - t * t, r: t, g: 1 - t, b: 0.5 };
    for (const [name, value] of Object.entries(want)) near(sample[data.channels.indexOf(name)], value);
  }
});

test('portable player places each square at the live mark with the same axes', () => {
  const { data } = describePortable(probe, options);
  const live = createVfx({ theme: neon, effects: [probe], unit: 1, yDown: true });
  live.play(probe, { seed: 1 });
  for (const t of data.timeline.times) {
    live.setTime(t);
    const frame = live.frame(), transforms = [];
    const ctx = { save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, rect() {},
      transform(...matrix) { this.matrix = matrix; }, fill() { transforms.push(this.matrix); } };
    drawPortable(ctx, data, t, { x: 0, y: 0, unit: 1 });
    assert.equal(transforms.length, frame.markCount);
    assert.equal(frame.markCount, 1);
    [4, 5, 8, 9, 0, 1].forEach((offset, i) => near(transforms[0][i], frame.marks[offset]));
  }
});

test('portable events retain fired values and lights retain their sampled curve', () => {
  const { data } = describePortable(probe, options);
  const [sound, feel, signal] = data.events;
  assert.deepEqual(data.events.map(e => e.time), [0.25, 0.25, 0.25]);
  assert.equal(sound.name, 'hit');
  near(sound.pitch, 1.3 * neon.sound.pitch);
  near(sound.volume, 0.4);
  assert.equal(feel.shake, 0.3);
  assert.equal(feel.hitstop, 35);
  assert.equal(signal.name, 'contact');
  assert.equal(data.layers[1].samples.length, 10);
  for (const [i, light] of data.layers[1].samples) {
    near(light.intensity, 1 - data.timeline.times[i]);
    near(light.radius, 3);
  }
});

test('portable six-way sprites bake their selected sheet and validate both files', () => {
  const def = { ...probe, build(fx) {
    fx.sprites({ name: 'gas', sheet: 'steam', sprite: 'mote', count: 1, life: 1, size: 1, color: 'primary' });
    fx.light({ color: 'accent', intensity: 1, radius: 3 });
  } };
  const steam = { file: 'sheets/steam.png', sixWay: 'sheets/steam.six.png', grid: { columns: 5, rows: 5 }, frames: 24, matter: true, loop: true };
  const style = { shapes: { steam } };
  const { data } = describePortable(def, { ...options, style });
  assert.equal(data.layers[0].reason, 'Picture texture');
  assert.match(data.layers[0].sheet, /layer-0\.json$/);
  assert.ok(data.layers[1].samples.length > 0);
  assert.throws(() => describePortable(def, { ...options, style: { shapes: { steam: { ...steam, sixWay: 'sheets/puff.six.png' } } } }), /mismatched six-way grid/);
});

test('isolating a repeated part preserves its index and random mark', () => {
  const def = { ...probe, build(fx) {
    for (let i = 0; i < 2; i++) fx.sprites({ name: 'same', sprite: 'square', life: 1, size: 1, speed: [1, 2], color: 'core' });
  } };
  function marks(layer) {
    const wrapped = wrapForSheet(def, { age: 0.25, stopAge: Infinity }, [], { layer });
    const live = createVfx({ theme: neon, effects: [wrapped], unit: 1 });
    live.play(wrapped, { seed: 4 });
    live.setTime(0.25);
    const frame = live.frame();
    return frame.marks.slice(0, frame.markCount * 20);
  }
  assert.equal(marks(1).length, 20);
  assert.deepEqual(marks(1), marks(undefined).slice(20));
  assert.throws(() => planSheet(def, optionsFrom({ layer: 2 })), /no layer/);
});

test('portable fallback keeps the sheet clock, style and layer-specific path', async () => {
  const def = await loadDef('impact.hit-spark');
  const style = JSON.stringify({ scale: 1.2, speed: 1.5, parts: { sparks: { sprite: 'ring' } } });
  const { data } = describePortable(def, optionsFrom({ portable: true, style }));
  assert.equal(data.layers.find(l => l.name === 'sparks').shape, 'ring');
  assert.equal(data.play.scale, 1.2);
  assert.deepEqual(validate(portableSchema, JSON.parse(JSON.stringify(data))), []);
  assert.ok(data.layers.some(l => l.sheet));
  for (const [layer, item] of data.layers.entries()) if (item.sheet) {
    const plan = planSheet(def, optionsFrom({ style, layer }));
    assert.equal(item.sheet, `${plan.name}.json`);
    assert.deepEqual(data.timeline.starts, plan.timeline.frames.map(f => f.start));
  }
});
