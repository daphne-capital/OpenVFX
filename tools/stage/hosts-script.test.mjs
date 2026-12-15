// The script runner tools/hosts-check.mjs drives in each game and in the reference host (tools/stage/hosts-script.ts),
// checked in Node on a plain player, so a passing browser check cannot come from a runner that does nothing.
//   node --test tools/stage/hosts-script.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MARK_FLOATS } from '../../core/glsl.ts';
import { createVfx } from '../../core/player.ts';
import { EFFECTS } from '../../effects/index.ts';
import { THEMES } from '../../themes/index.ts';
import { Script, along } from './hosts-script.ts';

const theme = THEMES.find((t) => t.id === 'neon');
const player = () => {
  const vfx = createVfx({ theme, effects: EFFECTS, unit: 48, yDown: true, seed: 7, flashSafe: true });
  vfx.setTime(50);
  return vfx;
};
const CALM = { shake: 0, zoom: 0, hitstop: 0 };

test('along() joins the points of a path with straight lines and holds its ends', () => {
  const path = [[0, 0, 0], [1, 10, 20], [2, 10, 40, 5]];
  assert.deepEqual(along(path, -1), [0, 0]);
  assert.deepEqual(along(path, 0.5), [5, 10]);
  assert.deepEqual(along(path, 1.5), [10, 30]);
  assert.deepEqual(along(path, 3), [10, 40, 5]);
});

test('a sequence runs on the player\'s own sequence(), goes on across run() calls and counts its end once', () => {
  const vfx = player();
  const s = new Script(vfx, 50);
  const steps = [{ effect: 'impact.hit-spark', seed: 1 }, { effect: 'pickup.coin', seed: 2, text: '+25' }];
  const r1 = s.run([{ do: 'sequence', steps, shared: { x: 300, y: 200, onEnd: 'count', ...CALM } }, { do: 'step', dt: 1 / 60, n: 45 }]);
  assert.deepEqual(r1, { ended: 0, alive: [true], active: 1 });
  const r2 = s.run([{ do: 'step', dt: 1 / 60, n: 60 }]);
  assert.deepEqual(r2, { ended: 1, alive: [false], active: 0 });
});

test('a player with no sequence() or compose() fails the script instead of passing it', () => {
  const vfx = player();
  const bare = { play: vfx.play, cue: vfx.cue, update: vfx.update, setTime: vfx.setTime, frame: vfx.frame, get time() { return vfx.time; }, get active() { return vfx.active; } };
  assert.throws(() => new Script(bare, 50).run([{ do: 'compose', steps: [{ effect: 'impact.hit-spark' }], shared: {} }]), /no compose\(\)/);
});

test('followPath moves the play along the path on the script\'s clock, and style reaches a group', () => {
  const vfx = player();
  const s = new Script(vfx, 50);
  s.run([
    { do: 'play', effect: 'heal.aura', options: { x: 100, y: 200, seed: 1, ...CALM, followPath: [[0, 100, 200], [1, 300, 200]] } },
    { do: 'compose', steps: [{ effect: 'heal.aura', seed: 2 }], shared: { x: 400, y: 100, ...CALM } },
    { do: 'step', dt: 0.05, n: 10 },
  ]);
  const at = vfx.frame();
  // Half way along the path the followed aura is centred near x 200, not at its start at x 100. (The group's aura,
  // at x 400, is left out.)
  const xs = [];
  for (let i = 0; i < at.markCount; i += 1) {
    const x = at.marks[i * MARK_FLOATS];
    if (x < 320) xs.push(x);
  }
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(xs.length > 0 && Math.abs(mean - 200) < 25, `${xs.length} marks, mean x ${mean.toFixed(1)}`);
  const before = vfx.frame().items.length;
  s.run([{ do: 'style', index: 1, changes: { opacity: 0 } }, { do: 'step', dt: 0.05, n: 1 }]);
  assert.ok(vfx.frame().items.length < before, 'an opacity 0 restyle of the group removed its drawing');
});
