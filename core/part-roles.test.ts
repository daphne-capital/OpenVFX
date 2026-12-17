import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neon } from '../themes/neon.ts';
import { defineEffect } from './define.ts';
import { createVfx } from './player.ts';
import { resolveStyle } from './resolve.ts';
import type { Styling } from './types.ts';

const probe = defineEffect({
  id: 'impact.roles', category: 'impact', title: 'Role probe', timing: 'once', duration: 2, extent: 3,
  use: 'Six marks to test a game restyling parts by role.', events: [], params: {},
  find: { en: ['marks', 'probe', 'parts'], zh: ['测试', '粒子'] },
  objects: ['rock'], roles: { rock: 'physical', halo: 'light', ring: 'cue', burst: 'cue', rune: 'ornament' },
  variants: { quiet: { about: 'Leave off the cues.', parts: { '@cue': { off: true } } } },
  build(fx) {
    for (const name of ['rock', 'halo', 'ring', 'burst', 'rune', 'other']) {
      fx.sprites({ name, sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', speed: 0 });
    }
  },
});
const resolve = (...styles: Styling[]) => resolveStyle(probe, styles, assert.fail).parts;

test('all four roles address only their own parts; unassigned names still work', () => {
  const parts = resolve({ parts: { '@cue': { delay: 1 }, '@physical': { size: 2 }, '@light': { glow: 0 }, '@ornament': { off: true }, other: { hue: 10 } } });
  assert.equal(parts?.ring?.delay, 1);
  assert.equal(parts?.burst?.delay, 1);
  assert.equal(parts?.rock?.size, 2);
  assert.equal(parts?.halo?.glow, 0);
  assert.equal(parts?.rune?.off, true);
  assert.equal(parts?.other?.hue, 10);
  assert.equal(parts?.other?.off, false);
  assert.equal(resolve({}), null);
});

test('a name replaces the whole role style in either order, without mutating game options', () => {
  const group = { '@cue': { size: 3, off: true } }, named = { ring: { size: 2 } };
  for (const parts of [{ ...group, ...named }, { ...named, ...group }]) {
    const changes = resolve(Object.freeze({ parts: Object.freeze(parts) }));
    assert.equal(changes?.burst?.off, true);
    assert.equal(changes?.ring?.off, false);
    assert.equal(changes?.ring?.size, 2);
    assert.equal(Object.hasOwn(parts, 'burst'), false);
  }
});

test('styles still combine across layers and objects: false stays final', () => {
  const p = resolve({ parts: { '@cue': { size: 2 }, '@physical': { off: false } } }, { objects: false, parts: { ring: { size: 3 } } });
  assert.equal(p?.ring?.size, 6);
  assert.equal(p?.burst?.size, 2);
  assert.equal(p?.rock?.off, true);
});

test('roles work through variants, the public player and live style changes; no role means no change', () => {
  const vfx = createVfx({ theme: neon, effects: [probe], unit: 1 });
  const play = vfx.play(probe.id, { variant: 'quiet' });
  vfx.setTime(0.1);
  assert.equal(vfx.frame().markCount, 4);
  play.style({ parts: { '@cue': { off: false }, '@ornament': { off: true } } });
  assert.equal(vfx.frame().markCount, 5);
  const plain = { ...probe, roles: undefined };
  const old = createVfx({ theme: neon, effects: [plain], unit: 1 });
  old.play(plain.id, { parts: { '@cue': { off: true } } });
  old.setTime(0.1);
  assert.equal(old.frame().markCount, 6);
});
