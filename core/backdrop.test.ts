import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neon } from '../themes/neon.ts';
import type { BackdropProbe } from './backdrop.ts';
import { defineEffect } from './define.ts';
import { createVfx } from './player.ts';
import type { Vfx } from './player.ts';
import type { Timing, VfxOptions } from './types.ts';

function player(options: Partial<VfxOptions> = {}, timing: Timing = 'once') {
  const effect = defineEffect({
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'One still mark to test backdrop selection.',
    find: { en: ['probe', 'test', 'mark'], zh: ['探针', '测试'] }, events: ['hit.light'], timing,
    duration: 2, release: timing === 'once' ? undefined : 0.4, extent: 2, params: {},
    build(fx) {
      fx.sprites({ name: 'dot', sprite: 'disc', color: 'primary', glow: 1, speed: 0, count: 1, life: 2, size: 1, alphaOver: 1 });
    },
  });
  return createVfx({ theme: neon, effects: [effect], unit: 10, ...options });
}

/** Compare the actual packed RGB, opacity and additive share, not just the name of a choice. */
function paint(vfx: Vfx, probe?: BackdropProbe) {
  const f = vfx.frame(undefined, false, { probe });
  return Array.from({ length: f.markCount }, (_, i) => Array.from(f.marks.subarray(20 * i + 12, 20 * i + 17)));
}
function fixed(backdrop: 'light' | 'dark') {
  const vfx = player({ backdrop });
  vfx.play('aura.probe');
  vfx.update(0.5);
  const marks = paint(vfx);
  assert.equal(marks.length, 1);
  return marks[0];
}

test('auto uses the same look as explicit dark and light, with separate bounds and overrides per play', () => {
  const vfx = player({ profile: { backdrop: 'auto' } });
  vfx.play('aura.probe', { x: 40, y: 50, scale: 2 });
  vfx.cue('hit.light', { x: 160, y: 50, stretch: [2, 0.5] });
  vfx.play('aura.probe', { x: 160, backdrop: 'dark' });
  vfx.play('aura.probe', { x: 40, backdrop: 'light' });
  vfx.update(0.5);
  const bounds: number[][] = [];
  assert.equal(vfx.needsBackdrop, true);
  const actual = paint(vfx, (...rect) => { bounds.push(rect); return rect[0] / 200; });
  assert.deepEqual(bounds, [[40, 50, 40, 40], [160, 50, 40, 10]]);
  const dark = fixed('dark'); const light = fixed('light');
  assert.notDeepEqual(dark, light);
  assert.deepEqual(actual, [dark, light, dark, light]);
  assert.equal(vfx.needsBackdrop, false);
  vfx.update(0.5);
  assert.deepEqual(paint(vfx, () => 1), actual, 'one-shots keep the first choice');
});

test('a delayed play waits for its start; fixed defaults, overrides and unmeasured frames need no scene', () => {
  const vfx = player({ backdrop: 'light', profile: { backdrop: 'auto' } });
  vfx.play('aura.probe');
  vfx.play('aura.probe', { delay: 0.5, backdrop: 'auto' });
  vfx.update(0.25);
  assert.equal(vfx.needsBackdrop, false);
  assert.deepEqual(paint(vfx), [fixed('light')]);
  vfx.update(0.5);
  assert.equal(vfx.needsBackdrop, true);
  assert.deepEqual(paint(vfx), [fixed('light'), fixed('light')]);
  assert.deepEqual(paint(vfx, () => null), [fixed('light'), fixed('light')]);
  const auto = player({ backdrop: 'auto' });
  auto.play('aura.probe');
  auto.update(0.5);
  assert.equal(auto.look.backdrop, 'dark');
  assert.deepEqual(paint(auto), [fixed('dark')]);
  const plain = player();
  plain.play('aura.probe');
  plain.update(0.5);
  let calls = 0;
  assert.deepEqual(paint(plain, () => { calls++; return 1; }), [fixed('dark')]);
  assert.equal(calls, 0);
  assert.equal(plain.needsBackdrop, false);
});

for (const timing of ['sustained', 'loop'] as const) {
  test(`${timing} rechecks after moveTo with hysteresis, without resetting the play or pinning a restyle`, () => {
    const vfx = player({ styles: { '*': { backdrop: 'auto' } } }, timing);
    const handle = vfx.play('aura.probe', { x: 10 });
    let reads = 0;
    const probe: BackdropProbe = (x) => { reads++; return x / 100; };
    vfx.update(0.5);
    const dark = paint(vfx, probe);
    handle.moveTo(90, 0);
    vfx.update(0.125);
    assert.deepEqual(paint(vfx, probe), dark);
    assert.equal(reads, 1);
    vfx.update(0.125);
    const light = paint(vfx, probe);
    assert.notDeepEqual(light, dark);
    assert.equal(reads, 2);
    handle.style({ brightness: 1 });
    assert.deepEqual(paint(vfx), light, 'changing another style keeps the sampled palette');
    for (const [x, expected] of [[51, light], [45, dark], [58, dark], [75, light]] as const) {
      handle.moveTo(x, 0);
      vfx.update(0.25);
      assert.deepEqual(paint(vfx, probe), expected);
    }
    handle.style({ backdrop: 'dark' });
    assert.equal(vfx.needsBackdrop, false);
    assert.deepEqual(paint(vfx, probe), dark);
    handle.style({ backdrop: 'auto' });
    assert.equal(vfx.needsBackdrop, true);
    assert.deepEqual(paint(vfx, probe), light);
    assert.equal(handle.alive, true);
    assert.equal(vfx.time, 1.75);
  });
}

test('a throwing probe records an unavailable sample instead of retrying on every draw', () => {
  for (const timing of ['once', 'loop'] as const) {
    const warnings: string[] = [];
    const vfx = player({ backdrop: 'auto', on: { warn: (message) => warnings.push(message) } }, timing);
    const handle = vfx.play('aura.probe');
    let calls = 0;
    const fail = () => { calls++; throw new Error('unreadable'); };
    vfx.update(0.5);
    assert.deepEqual(paint(vfx, fail), [fixed('dark')]);
    assert.equal(vfx.needsBackdrop, false);
    vfx.update(0.125);
    paint(vfx, fail);
    assert.equal(calls, 1);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0]!, /unreadable/);
    assert.equal(handle.alive, true);
    vfx.update(0.125);
    assert.equal(vfx.needsBackdrop, timing === 'loop');
    assert.deepEqual(paint(vfx, () => 1), [fixed(timing === 'loop' ? 'light' : 'dark')]);
  }
});

test('staggered loops recheck together on the player clock, including fractional updates and seeks', () => {
  const vfx = player({ backdrop: 'auto' }, 'loop');
  const calls: number[] = [];
  const probe = (x: number) => { calls.push(x); return 1; };
  for (let i = 0; i < 15; i++) {
    if (i === 0 || i === 10) vfx.play('aura.probe', { x: i });
    vfx.update(1 / 60);
    paint(vfx, probe);
  }
  assert.deepEqual(calls, [0, 10, 0, 10]);
  assert.equal(vfx.needsBackdrop, false);
  vfx.setTime(0.2);
  assert.equal(vfx.needsBackdrop, true);
});
