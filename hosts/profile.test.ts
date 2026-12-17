import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createVfx } from '../core/player.ts';
import blast from '../effects/explosion/blast.ts';
import { neon } from '../themes/neon.ts';
import { createOpenGamesBridge } from './opengames2d.ts';
import { mountThree } from './three.ts';

test('OpenGames passes the profile budget through unless the engine supplies a density', () => {
  for (const [density, expected] of [[undefined, 0.375], [0, 0], [{ particleScale: 0.9 }, 0.9]] as const) {
    const host = createOpenGamesBridge({ theme: neon, effects: [blast], density, profile: { quality: 'low', size: 'small' } }, createVfx);
    try {
      assert.equal(host.vfx.options.density, expected);
      host.play(blast.id, { seed: 7 });
      host.vfx.setTime(0.12);
      const control = createVfx({ theme: neon, effects: [blast], density: expected });
      control.play(blast.id, { seed: 7 });
      control.setTime(0.12);
      assert.equal(host.vfx.frame().markCount, control.frame().markCount);
    } finally { host.dispose(); }
  }
});

test('three.js in screen mode uses the resolved isometric squash, including explicit overrides', () => {
  for (const groundSquash of [undefined, 0.8]) {
    const host = mountThree(THREE, {
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), ground: 'screen', warm: false,
      theme: neon, effects: [blast], groundSquash, profile: { view: 'iso' },
    });
    try {
      host.vfx.play(blast.id, { seed: 7 });
      host.seek(0.12);
      const ring = host.vfx.frame().items.find(item => item.kind === 'shape' && item.def.name === 'ring');
      assert.ok(ring?.kind === 'shape');
      assert.equal(ring.v[1], ring.u[0] * (groundSquash ?? 0.5));
    } finally { host.dispose(); }
  }
});
