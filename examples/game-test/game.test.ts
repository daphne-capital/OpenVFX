// Tests for the tiny game beside this file: that each thing which happens in it shows the effect it should, where it
// should, with its sound, and that nothing is left running. No browser, no canvas and no GPU: the probe host
// (hosts/probe.ts) plays the effects and reports what would have been drawn. docs/TESTING.md explains it.
//   node --test examples/game-test/game.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EFFECTS } from '../../effects/index.ts';
import { BINDINGS } from '../../events/bindings.ts';
import { createProbe } from '../../hosts/probe.ts';
import type { ProbeOptions } from '../../hosts/probe.ts';
import { neon } from '../../themes/neon.ts';
import { createGame } from './game.ts';

/** A game on a probe, set up as the game's page sets up its host. A new one for each test costs next to nothing. */
function setup(more: Partial<ProbeOptions> = {}) {
  const probe = createProbe({ theme: neon, effects: EFFECTS, events: BINDINGS, ...more });
  return { probe, game: createGame(probe.vfx) };
}

test('a heavy blow sparks on the enemy, shakes the camera and is heard', () => {
  const { probe, game } = setup();
  const enemy = { x: 320, y: 180, hp: 10 };
  game.strike(enemy, 4);
  // What the game asked for, before anything is drawn: the event, and where.
  assert.deepEqual(probe.calls.map((c) => [c.call, c.name, c.x, c.y, c.started]), [['cue', 'hit.heavy', 320, 180, true]]);
  probe.advance(0.1);
  const seen = probe.look();
  assert.ok(seen.drawn, 'the hit draws something');
  assert.ok(probe.drawnNear(enemy.x, enemy.y, 48), 'on the enemy');
  assert.ok(!probe.drawnNear(40, 40, 48), 'and not in a far corner');
  assert.deepEqual(probe.sounds.map((s) => s.name), ['hit']);
  assert.ok((probe.feel[0]?.shake ?? 0) > 0 && (probe.feel[0]?.hitstop ?? 0) > 0, 'the camera is asked to shake and to freeze');
  assert.ok(probe.settle(5), `still playing: ${probe.playing}`);
  assert.deepEqual(probe.warnings, []);
});

test('a light blow is a smaller hit', () => {
  const light = setup();
  const heavy = setup();
  light.game.strike({ x: 320, y: 180, hp: 10 }, 1);
  heavy.game.strike({ x: 320, y: 180, hp: 10 }, 4);
  assert.equal(light.probe.calls[0]?.name, 'hit.light');
  const a = light.probe.watch(0.5);
  const b = heavy.probe.watch(0.5);
  assert.ok(a.peakMarks > 0 && a.peakMarks < b.peakMarks, `fewer sparks: ${a.peakMarks} against ${b.peakMarks}`);
});

test('the blow that kills an enemy also bursts it', () => {
  const { probe, game } = setup();
  const enemy = { x: 200, y: 120, hp: 3 };
  game.strike(enemy, 1);
  assert.deepEqual(probe.calls.map((c) => c.name), ['hit.light']);
  game.strike(enemy, 2);
  assert.deepEqual(probe.calls.map((c) => c.name), ['hit.light', 'hit.light', 'death.enemy']);
  const all = probe.watch(2);
  assert.ok(all.drawnFrames > 0 && all.bounds !== null);
  assert.ok(probe.sounds.some((s) => s.name === 'explosion'), 'the burst is heard');
  assert.deepEqual(probe.playing, [], 'and everything has ended two seconds later');
});

test('a coin shows its value where it lay, in gold', () => {
  const { probe, game } = setup();
  game.collect(100, 300, 25);
  assert.equal(game.score, 25);
  const all = probe.watch(1.5);
  assert.deepEqual(all.texts, ['+25']);
  const box = all.bounds;
  assert.ok(box && box.minX < 100 && box.maxX > 100 && box.minY < 300 && box.maxY > 300, 'round the coin');
  // The main colour is the theme's gold: more red than blue, by a wide margin.
  const main = all.colors[0] ?? '#000000';
  assert.ok(parseInt(main.slice(1, 3), 16) > parseInt(main.slice(5, 7), 16) + 60, `gold, not ${main}`);
  assert.deepEqual(probe.sounds.map((s) => s.name), ['coin']);
});

test('rain runs until it is switched off', () => {
  const { probe, game } = setup();
  game.rain(true);
  game.rain(true);
  assert.equal(probe.calls.length, 1, 'asked for once, however often it is switched on');
  assert.equal(probe.settle(3), false, 'three seconds on it still rains');
  assert.deepEqual(probe.playing, ['weather.rain']);
  game.rain(false);
  assert.ok(probe.settle(3), 'switched off, it fades and ends');
  assert.deepEqual(probe.playing, []);
});

test('with reduced motion the hit still shows and nothing shakes', () => {
  const { probe, game } = setup({ reducedMotion: true });
  game.strike({ x: 320, y: 180, hp: 10 }, 4);
  assert.ok(probe.watch(0.5).drawnFrames > 0);
  assert.ok(probe.feel.every((f) => f.shake === 0 && f.zoom === 0 && f.hitstop <= 60));
});
