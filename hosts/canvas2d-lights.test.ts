// node --test hosts/canvas2d-lights.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LightItem } from '../core/frame.ts';
import { createVfx } from '../core/player.ts';
import type { VfxOptions } from '../core/types.ts';
import strike from '../effects/lightning/strike.ts';
import { bright, createLightMap, dodge, localLayers } from '../render/canvas2d/renderer.ts';
import { neon } from '../themes/neon.ts';

const player: VfxOptions = { effects: [strike], theme: neon, yDown: true, unit: 8, sceneImage: true, lights: true };
const view = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const light: LightItem = { x: 42, y: 22, z: 0, r: 1, g: 0.5, b: 0, intensity: 2, radius: 18 };
const map = createLightMap(true)!;

test('the bridge and player both opt in; no scene or mismatched target means bloom only', () => {
  assert.equal(createLightMap(undefined), undefined);
  assert.equal(createLightMap(false), undefined);
  assert.equal(createLightMap({ bloom: 0, relight: 0 }), undefined);
  const fx = createVfx({ ...player, lights: false });
  fx.play(strike);
  fx.setTime(0.1);
  assert.equal(map(fx.frame().lights, fx.options, view, 160, 90, true), undefined);
  const field = createLightMap({ bloom: 0.4, relight: 0.7 })!;
  assert.equal(field([light], player, view, 160, 90, true)?.relight, 0.7);
  assert.equal(field([light], player, view, 160, 90, false)?.relight, 0);
  const only = field([light], { ...player, sceneImage: false }, view, 160, 90, true);
  assert.equal(only?.bloom, 0.4);
  assert.equal(only?.relight, 0);
});

test('the player supplies position, colour, reach and changing intensity, including per-play light and reduced', () => {
  const fx = createVfx(player);
  const play = fx.play(strike, { x: 82, y: 54, colors: { primary: '#ff0000' } });
  fx.setTime(0.07);
  const frame = fx.frame();
  const lit = map(frame.lights, player, view, 160, 96, true)!;
  const center = (11 * lit.width + 20) * 4; // (82, 46): one unit up from the play
  const peak = lit.data[center]!;
  assert.ok(peak > 180);
  assert.equal(lit.data[center + 1], 0);
  assert.equal(lit.data[center + 14 * 4], 0); // seven units from the centre
  const local = localLayers(frame);
  assert.ok(local.items.length < frame.items.length, 'the screen flash was left out of bloom');
  assert.equal(local.marks, frame.marks);
  fx.setTime(0.2);
  assert.ok(map(fx.frame().lights, player, view, 160, 96, true)!.data[center]! < peak);
  play.style({ light: 0 });
  assert.equal(map(fx.frame().lights, player, view, 160, 96, true), undefined);
  fx.clear();
  fx.play(strike, { reduced: true, x: 82, y: 54 });
  fx.update(0.1);
  assert.ok(fx.frame().lights.length, 'other hosts still receive the calm light');
  assert.deepEqual(Reflect.ownKeys(fx.frame().lights[0]!), ['x', 'y', 'z', 'r', 'g', 'b', 'intensity', 'radius']);
  assert.equal(map(fx.frame().lights, player, view, 160, 96, true), undefined);
});

test('a reduced play does not light the scene or hide the lights of normal plays', () => {
  const fx = createVfx(player);
  fx.play(strike, { reduced: true, x: 22, y: 54 });
  fx.play(strike, { x: 138, y: 54 });
  fx.update(0.1);
  const lights = fx.frame().lights;
  assert.equal(lights.length, 2);
  const saved = JSON.stringify(lights);
  const field = map(lights, player, view, 160, 96, true)!;
  assert.equal(field.data[4 * (11 * field.width + 5) + 3], 0);
  assert.ok(field.data[4 * (11 * field.width + 34) + 3]! > 0);
  assert.equal(JSON.stringify(lights), saved);
});

test('rotated, stretched lights have the right elliptical footprint; no stale lights on the next draw', () => {
  const camera = { a: 0, b: 1, c: -2, d: 0, e: 110, f: 0 };
  const field = map([light], player, camera, 160, 100, true)!;
  const at = (x: number, y: number) => field.data[4 * (y * field.width + x)]!;
  assert.ok(at(16, 10) > at(11, 10) && at(11, 10) > 0);
  assert.equal(at(16, 5), 0);
  assert.equal(map([light], player, { ...view, a: 0 }, 160, 100, true), undefined);
  assert.equal(map([{ ...light, x: -60 }], player, view, 160, 100, true), undefined);
  const moved = map([{ ...light, x: 142 }], player, view, 160, 100, true)!;
  assert.equal(moved.data[4 * (10 * field.width + 16)], 0);
});

test('overlapping lights keep the channel maxima, not a sum; colour dodge has a hard gain limit', () => {
  const one = map([light], player, view, 160, 100, true)!.data.slice();
  const many = map([light, light, { ...light, intensity: 0.1 }], player, view, 160, 100, true)!;
  assert.deepEqual(one, many.data);
  const bytes = new Uint8ClampedArray(many.data.length);
  dodge(many, bytes);
  for (let i = 0; i < bytes.length; i++) if (i % 4 !== 3) assert.ok(1 / (1 - bytes[i]! / 255) <= 1.8);
  const redGain = (green: number) => {
    const data = Uint8ClampedArray.of(90, green, 0, Math.max(90, green));
    dodge({ ...many, width: 1, height: 1, data }, bytes);
    return 1 + bytes[3]! / 255 * bytes[0]! / (255 - bytes[0]!);
  };
  assert.ok(Math.abs(redGain(0) - redGain(210)) < 0.005, 'a stronger green light must not dim the red');
});

test('the bright pass ignores dark smoke, low coverage and unlit pixels, and squares colour before blur', () => {
  const pixels = Uint8ClampedArray.of(38, 38, 38, 255, 255, 255, 255, 24, 255, 255, 255, 255, 255, 128, 0, 255);
  const data = new Uint8ClampedArray(16).fill(255);
  data[11] = 0;
  bright({ data, width: 4, height: 1, bloom: 1, relight: 0 }, pixels);
  assert.deepEqual([pixels[3], pixels[7], pixels[11]], [0, 0, 0]);
  assert.deepEqual(Array.from(pixels.slice(12)), [255, 64, 0, 255]);
});

test('reduced motion disables the pass; flash safety limits large fields without changing a local light', () => {
  const flood = { ...light, radius: 10000, intensity: 100 };
  assert.equal(map([light], { ...player, reducedMotion: true }, view, 160, 100, true), undefined);
  const safe = map([flood], player, view, 160, 100, true)!;
  const full = map([flood], { ...player, flashSafe: false }, view, 160, 100, true)!;
  assert.ok(safe.bloom < 0.11 * full.bloom && safe.relight < 0.11 * full.relight);
  assert.equal(map([light], player, view, 160, 100, true)?.relight, 1);
});
