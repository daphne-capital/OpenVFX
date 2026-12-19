import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { viewFromCamera } from '../hosts/three.ts';
import { createThreeRenderer } from '../render/three/renderer.ts';
import { decodeVolume } from '../render/three/volume-cache.ts';
import { billow, core } from '../shapes/matter.ts';
import { MARK_FLOATS } from './glsl.ts';
import { VOLUME_SHEETS } from './volume.ts';
import { smokeBank } from '../shapes/smoke-bank.ts';
import { pixel } from '../themes/pixel.ts';
import { toon } from '../themes/toon.ts';
import { neon } from '../themes/neon.ts';
import { describeEffect, programsOf } from './describe.ts';
import { createVfx } from './player.ts';
import type { EffectDef, VfxOptions, VolumeSpec } from './types.ts';

function cloud(spec: Partial<VolumeSpec> = {}, count = 1): EffectDef {
  return {
    id: 'smoke.cloud', category: 'smoke', title: 'Cloud', timing: 'once', duration: 2, extent: 4,
    use: 'A lit cloud.', find: { en: ['cloud', 'smoke'], zh: ['烟', '云'] }, events: [], params: {},
    build(fx) {
      for (let i = 0; i < count; i++) fx.volume({ name: 'cloud', material: 'smoke', fallback: billow,
        size: [1, 2], thickness: .5, pos: [.25, 1], at: .1, dur: 1, p: { age: u => u }, ...spec });
    },
  };
}
function player(def = cloud(), options: Partial<VfxOptions> = {}) {
  const v = createVfx({ theme: neon, effects: [def], unit: 1, ...options });
  v.play(def, { seed: 19 });
  v.setTime(.4);
  return v;
}
const request = { volumes: true };

test('volumes describe and warm their required ordinary shape', () => {
  const def = cloud({ sequence: 'plume' });
  const summary = describeEffect(def, neon);
  assert.deepEqual(summary.kinds, ['volume']);
  assert.equal(summary.layers[0]?.sequence, 'plume');
  assert.equal(summary.layers[0]?.material, 'smoke');
  assert.ok([...programsOf({ theme: neon, effects: [def] })].some(p => p.shape === billow));
  assert.throws(() => describeEffect(cloud({ fallback: { ...billow, warp: true } }), neon), /ordinary fallback/);
});

test('the fallback owns colour, size, clock and deterministic seek', () => {
  const v = player();
  const flat = v.frame().items[0];
  assert.ok(flat?.kind === 'shape');
  const bytes = JSON.stringify(flat);
  const a = v.frame(undefined, false, request).items[0];
  assert.ok(a?.kind === 'volume');
  assert.equal(JSON.stringify(a.fallback), bytes);
  const first = JSON.stringify(a);
  v.setTime(1.2);
  assert.equal(v.frame(undefined, false, request).items.length, 0);
  v.setTime(.4);
  assert.equal(JSON.stringify(v.frame(undefined, false, request).items[0]), first);
  assert.equal(v.frame().items[0]?.kind, 'shape');
});

test('orbiting a camera preserves the upright box and its centre', () => {
  const v = player(), camera = new THREE.PerspectiveCamera();
  for (const angle of [0, .8, 2.4]) {
    camera.position.set(4 * Math.sin(angle), 1, 4 * Math.cos(angle));
    camera.lookAt(0, 0, 0);
    const item = v.frame(viewFromCamera(camera), false, request).items[0];
    assert.ok(item?.kind === 'volume');
    const expected = [1,0,0,0, 0,2,0,0, 0,0,.5,0, .25,1,0,1];
    assert.ok(item.box.every((n, i) => Math.abs(n - expected[i]!) < 1e-5));
  }
});

test('quality and explicit budgets keep overflow visible and count brightness once', () => {
  const def = cloud({ glow: 1 }, 3);
  const kinds = (o: Partial<VfxOptions>) => player(def, o).frame(undefined, false, request).items.map(i => i.kind);
  assert.deepEqual(kinds({ profile: { quality: 'low' } }), ['shape', 'shape', 'shape']);
  assert.deepEqual(kinds({ profile: { quality: 'mid' } }), ['volume', 'volume', 'shape']);
  assert.deepEqual(kinds({ budget: { volumes: 1 } }), ['volume', 'shape', 'shape']);
  assert.deepEqual(kinds({ budget: { volumes: 0 } }), ['shape', 'shape', 'shape']);
  const v = player(def, { budget: { brightness: .1 } });
  const alpha = v.frame().items.map(i => i.kind === 'shape' && i.t[3]);
  assert.deepEqual(v.frame(undefined, false, request).items.map(i => i.kind === 'volume' && i.fallback.t[3]), alpha);
});

test('three honors a volume override and reclaims hidden volume slots', () => {
  const v = player(), camera = new THREE.PerspectiveCamera();
  for (const volumes of [false, true]) {
    const renderer = createThreeRenderer(THREE, { volumes });
    renderer.update(v.frame(undefined, false, request), camera);
    const visible = () => renderer.object.children.filter(o => o.visible && o instanceof THREE.Mesh);
    assert.equal(visible().length, 1);
    assert.equal((visible()[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.name === 'OpenVFX volume', volumes);
    renderer.update(v.frame(), camera);
    assert.equal(visible().length, 1);
    renderer.dispose();
    assert.equal(visible().length, 0);
  }
});

const picture = (volumeSequence?: string) => ({ image: { width: 128, height: 128 }, grid: { columns: 2, rows: 2 },
  frames: 4, matter: true, volumeSequence });

test('automatic matter keeps graphic cores and procedural shapes flat and prioritizes large sheets', () => {
  const def: EffectDef = { ...cloud(), build(fx) {
    fx.shape(core, { color: 'primary', size: 6, material: 'fire', dur: 1 });
    fx.volume({ name: 'authored', fallback: billow, size: .5, material: 'smoke', dur: 1 });
    fx.shape(billow, { name: 'small', sheet: 'puff', color: 'primary', size: 1, material: 'smoke', dur: 1 });
    fx.shape(smokeBank, { color: 'primary', size: 3, name: 'front', dur: 1 });
    fx.shape(billow, { name: 'large', sheet: 'puff', color: 'primary', size: 2, dur: 1 });
  } };
  const v = player(def, { budget: { volumes: 2 }, styles: { '*': { shapes: { puff: picture('puff') } } } });
  const items = v.frame(undefined, false, request).items;
  assert.deepEqual(items.map(i => i.kind), ['shape', 'volume', 'marks', 'shape', 'volume']);
  assert.ok(items[1]?.kind === 'volume' && !items[1].promoted);
  assert.ok(items[4]?.kind === 'volume' && items[4].name === 'large' && items[4].sheet?.first === 1);
});

test('automatic matter uses the installed simulation, respects opt-outs and preserves the mark budget', () => {
  const def: EffectDef = { ...cloud(), build(fx) {
    for (const name of ['a', 'b', 'c', 'd']) fx.shape(billow, { name, size: 1, dur: 1, color: 'primary',
      sheet: 'plume', volumetric: name === 'b' ? false : undefined, space: name === 'd' ? 'ground' : 'view' });
  } };
  for (const theme of [neon, toon, pixel]) for (const sequence of [...VOLUME_SHEETS, 'energy', undefined]) {
    const style = { parts: { c: { volumetric: false as const } }, shapes: { plume: picture(sequence) }, blend: 'add' as const };
    const v = player(def, { theme, styles: { '*': style }, budget: { brightness: .2 } });
    const flat = v.frame();
    const marks = flat.marks.slice(0, flat.markCount * MARK_FLOATS);
    assert.ok(flat.items.every(i => i.kind === 'marks'));
    const f = v.frame(undefined, false, request);
    assert.deepEqual(f.marks.slice(0, f.markCount * MARK_FLOATS), marks);
    if (theme === neon && sequence && sequence !== 'energy') {
      assert.deepEqual(f.items.map(i => i.kind), ['volume', 'marks', 'marks', 'marks']);
      const first = f.items[0];
      assert.ok(first?.kind === 'volume' && first.sequence === sequence && first.sheet?.kind === 'marks');
    } else assert.ok(f.items.every(i => i.kind !== 'volume'));
  }
});

test('density decoding enforces the exact bounded voxel count', async () => {
  const n = 2 * 32 * 32 * 24;
  const data = (size: number) => ({ version: 1, encoding: 'r8-gzip-base64', frames: 2, grid: [32,32,24], loop: true,
    data: gzipSync(new Uint8Array(size).fill(23)).toString('base64') });
  const result = await decodeVolume(data(n));
  assert.equal(result.pixels.length, n);
  assert.equal(result.pixels[n - 1], 23);
  await assert.rejects(decodeVolume(data(n - 1)), /Truncated/);
  await assert.rejects(decodeVolume(data(n + 1)), /Oversized/);
  await assert.rejects(decodeVolume({ ...data(n), frames: 37 }), /Invalid/);
});
