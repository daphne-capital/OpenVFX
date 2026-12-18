import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { transformFrame } from '../hosts/overlay.ts';
import { createThreeRenderer } from '../render/three/renderer.ts';
import { ring } from '../shapes/basic.ts';
import { neon } from '../themes/neon.ts';
import { describeEffect, programsOf } from './describe.ts';
import { programKey } from './glsl.ts';
import { meshUniforms } from './glsl-mesh.ts';
import { MESH_VERTICES, meshGeometry } from './mesh-geometry.ts';
import { createVfx } from './player.ts';
import type { EffectDef, MeshKind, MeshSpec, PlayOptions, View } from './types.ts';

const view: View = { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], groundX: [1, 0, 0], groundY: [0, 0, -1], groundN: [0, 1, 0] };
const effect = (over: Partial<MeshSpec> = {}): EffectDef => ({
  id: 'impact.stones', category: 'impact', title: 'Stones', timing: 'once', duration: 2, extent: 6,
  use: 'Debris flies upward from the ground.', find: { en: ['debris', 'hit', 'stone'], zh: ['石', '击'] }, events: [], params: {},
  build(fx) {
    fx.mesh({ name: 'rocks', geometry: 'chunks', size: 0.3, count: 8, fallback: 'none', ...over });
    fx.light({ name: 'lamp', color: 'primary', radius: 3, intensity: 1 });
  },
});
function play(spec: Partial<MeshSpec> = {}, opts: PlayOptions = {}) {
  const def = effect(spec);
  const player = createVfx({ effects: [def], theme: neon, unit: 1, lights: true });
  const handle = player.play(def, { seed: 17, ...opts });
  function at(time: number) {
    player.setTime(time);
    const item = player.frame(view).items[0];
    assert.ok(item?.kind === 'mesh');
    return item;
  }
  return { at, player, handle };
}

test('each mesh has finite position/normal triangles and charges the declared vertex budget per instance', () => {
  for (const geometry of Object.keys(MESH_VERTICES) as MeshKind[]) {
    const data = meshGeometry(geometry);
    assert.equal(data.length, MESH_VERTICES[geometry] * 6);
    assert.equal(data.length % 18, 0);
    assert.ok(data.every(Number.isFinite));
    const batch = play({ geometry, count: 3 }).at(0.2);
    assert.equal(batch.vertices, data.length / 2);
    assert.equal(batch.instances.length, 36);
  }
});

test('motion is seekable through impacts and responds to seed, gravity and wind', () => {
  const style = { floor: { y: 0, bounce: 0.6, friction: 0.2 } };
  const spec = { lift: 2, gravity: 8, drag: 0.3 };
  const a = play(spec, style);
  const late = a.at(1.1).instances.slice();
  a.at(0.1);
  assert.deepEqual(a.at(1.1).instances, late);
  for (let i = 7; i < late.length; i += 12) assert.ok(late[i]! >= 0);
  assert.notDeepEqual(play(spec, { ...style, seed: 18 }).at(1.1).instances, late);
  assert.notDeepEqual(play(spec, { ...style, gravity: 0 }).at(1.1).instances, late);
  assert.notDeepEqual(play(spec, { ...style, wind: 1 }).at(1.1).instances, late);
});

test('parts restyle in place, erosion follows age and Canvas receives only its own shape', () => {
  const { at, handle, player } = play({ erode: u => u, fallback: { shape: ring, spec: { size: 1, color: 'primary' } } });
  const before = at(0.5);
  assert.equal(before.erode, 0.25);
  assert.equal(before.fallback?.def, ring);
  const size = Math.hypot(...before.instances.slice(0, 3));
  handle.style({ parts: { rocks: { size: 2, opacity: 0.4, density: 0.5, colors: { primary: '#ff0000' } } } });
  const after = at(0.5);
  assert.equal(after.count, 4);
  assert.ok(Math.abs(Math.hypot(...after.instances.slice(0, 3)) - 2 * size) < 1e-5);
  assert.equal(after.alpha, 0.4);
  assert.deepEqual(after.colors[0], [1, 0, 0]);
  handle.style({ parts: { rocks: { off: true } } });
  assert.equal(player.frame(view).items.length, 0);
});

test('only lights from this play shade a mesh, including lights declared after it', () => {
  const def = effect();
  const player = createVfx({ theme: neon, effects: [def], lights: true, unit: 1 });
  player.play(def, { x: 3 }); player.play(def, { x: 12 });
  const f = player.frame(view);
  assert.equal(f.items.length, 2);
  const data = new Float32Array(48);
  for (const item of f.items) {
    assert.ok(item.kind === 'mesh');
    meshUniforms(f, item, data);
    assert.equal(data[16], item.instances[3]);
    assert.equal(data[27], 0);
  }
});

test('a shared mesh program warms per blend and Three draws one depth-tested instanced batch', () => {
  const def = effect({ count: 72 });
  assert.deepEqual(describeEffect(def, neon).kinds, ['mesh', 'light']);
  const list = [...programsOf({ theme: neon, effects: [def] }, { blends: ['multiply', 'screen'] })];
  assert.equal(new Set(list.map(programKey)).size, 3);
  assert.ok(list.every(p => p.kind === 'mesh'));
  const { player } = play({ count: 72 });
  const renderer = createThreeRenderer(THREE);
  try {
    renderer.update(player.frame(view), new THREE.PerspectiveCamera());
    const shown = renderer.object.children.filter(o => o.visible);
    assert.equal(shown.length, 1);
    const mesh = shown[0] as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    assert.equal(mesh.geometry.instanceCount, 72);
    assert.equal(mesh.material.depthTest, true);
  } finally { renderer.dispose(); }
});

test('overlay maps basis vectors as directions and maps both origins as points', () => {
  const { player } = play({ geometry: 'column', count: 1, fallback: { shape: ring, spec: { size: 1, color: 'primary' } } });
  const f = transformFrame(player.frame(), { a: 0, b: 2, c: -2, d: 0, e: 4, f: 7 });
  const item = f.items[0];
  assert.ok(item?.kind === 'mesh');
  assert.deepEqual([item.instances[3], item.instances[7]], [4, 7]);
  assert.deepEqual(item.fallback?.pos.slice(0, 2), [4, 7]);
  assert.ok(Math.abs(item.instances[1]! - 0.6) < 1e-6);
});
