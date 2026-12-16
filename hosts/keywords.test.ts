// objects: false and former ids (EffectDef.objects, aliases) through the hosts that wrap the player, without a
// browser. Every host draws the frame data its player makes, so a frame that matches here draws the same in each.
//   node --test hosts/keywords.test.ts
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { defineEffect } from '../core/define.ts';
import type { Frame } from '../core/frame.ts';
import { createVfx } from '../core/player.ts';
import type { Vfx } from '../core/player.ts';
import { disc, ring } from '../shapes/basic.ts';
import { neon } from '../themes/neon.ts';
import { createOpenGamesBridge } from './opengames2d.ts';
import type { FrameLike } from './opengames2d.ts';
import { withCamera } from './overlay.ts';

const lantern = defineEffect({
  id: 'light.host-lantern', title: 'Host lantern', category: 'light', use: 'A lantern that glows, only for the host keyword tests.',
  find: { en: ['lantern', 'glow', 'test'], zh: ['灯笼', '测试'] }, events: [], timing: 'once', duration: 1, extent: 2,
  kind: 'glow', objects: ['lantern'], aliases: ['light.host-lantern-old'],
  params: { amount: { default: 1, min: 0, max: 2, about: 'A number for the probe.' } },
  build(fx) {
    fx.shape(ring, { name: 'lantern', size: 0.6, color: 'secondary', p: { radius: 0.5, width: 0.1 } });
    fx.shape(disc, { name: 'glow', size: 1.6, color: 'primary', alpha: 0.6, p: { radius: 0.8, hole: -0.1 } });
  },
});

const shapes = (f: Frame): string[] => f.items.flatMap((i) => (i.kind === 'shape' ? [i.def.name] : []));

describe('objects: false and former ids through the hosts', () => {
  test('withCamera (hosts/overlay.ts): objects: false leaves out the lantern, a former id plays the effect', () => {
    const vfx = withCamera(createVfx({ theme: neon, effects: [lantern], unit: 1, yDown: true, seed: 1 }), () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }));
    vfx.play('light.host-lantern', { objects: false });
    vfx.update(0.2);
    assert.deepEqual(shapes(vfx.frame()), ['disc']);
    vfx.clear();
    assert.equal(vfx.has('light.host-lantern-old'), true);
    vfx.play('light.host-lantern-old', {});
    vfx.update(0.2);
    assert.deepEqual(shapes(vfx.frame()), ['ring', 'disc']);
  });

  test('the OpenGames bridge (hosts/opengames2d.ts): the same, on the game\'s clock', () => {
    const juice = { shake() {}, hitstop() {} };
    const at = (time: number): FrameLike => ({ time, reducedMotion: false, juice });
    const made: Vfx[] = [];
    const b = createOpenGamesBridge({ theme: neon, effects: [lantern], unit: 1, seed: 1 }, (o) => {
      const v = createVfx({ ...o, yDown: true });
      made.push(v);
      return v;
    });
    b.update(at(10));
    b.play('light.host-lantern-old', { objects: false });
    b.update(at(10.2));
    assert.deepEqual(shapes(b.vfx.frame()), ['disc']);
    const h = b.play('light.host-lantern', {});
    b.update(at(10.3));
    assert.deepEqual(shapes(b.vfx.frame()), ['disc', 'ring', 'disc']);
    h.style({ objects: false });
    b.update(at(10.4));
    assert.deepEqual(shapes(b.vfx.frame()), ['disc', 'disc'], 'restyled live');
  });
});
