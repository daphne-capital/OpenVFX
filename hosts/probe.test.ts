// Tests for the probe host (hosts/probe.ts), the host for a game's own tests: what it reports of a frame, what it
// hears, its clock, that the same calls give the same answers, and that the example in its header runs as written,
// here and in a game it was installed into with the fetch tool. Everything runs in Node, with no browser.
//   node --test hosts/probe.test.ts
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { defineEffect } from '../core/define.ts';
import { createVfx } from '../core/player.ts';
import type { EffectDef, Fx, Timing, View } from '../core/types.ts';
import { EFFECTS } from '../effects/index.ts';
import { BINDINGS } from '../events/bindings.ts';
import { ring } from '../shapes/basic.ts';
import { neon } from '../themes/neon.ts';
import { createProbe, describeFrame } from './probe.ts';
import type { Probe, ProbeOptions } from './probe.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function effect(id: string, build: (fx: Fx) => void, timing: Timing = 'once', duration = 1): EffectDef {
  const cyclic = timing !== 'once' && timing !== 'transition';
  return defineEffect({
    id, title: 'Probe test', category: 'aura', use: 'An effect that exists only for the tests of the probe host.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing,
    duration, release: cyclic ? 0.5 : undefined, extent: 4,
    params: { amount: { default: 1, min: 0, max: 4, about: 'A number for the test.' } }, build,
  });
}

/** One still particle, 0.2 units in half size, in the theme's main colour. */
const dot = (fx: Fx, at: readonly [number, number] = [0, 0]): void => fx.sprites({
  name: 'dot', sprite: 'disc', count: 1, life: 4, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'point', at },
});
const still = effect('aura.still', (fx) => dot(fx));
const above = effect('aura.above', (fx) => dot(fx, [0, 1]));
const noisy = effect('aura.noisy', (fx) => {
  dot(fx);
  fx.sound('hit');
  fx.sound('coin', { at: 0.51 });
  fx.feel({ shake: 0.5, hitstop: 80, zoom: 0.2 });
  fx.signal('ready', 0.26);
});
const hum = effect('aura.hum', (fx) => {
  dot(fx);
  fx.sound('rain', { loop: true });
}, 'sustained', 1);
const floor = effect('aura.floor', (fx) => fx.shape(ring, { name: 'floor', space: 'ground', size: 1, color: 'primary' }));
const LOCAL = [still, above, noisy, hum, floor];

/** A probe set up as a game would set up its host, over the real effects and the ones above. */
const probeOf = (more: Partial<ProbeOptions> = {}): Probe => createProbe({ theme: neon, effects: [...EFFECTS, ...LOCAL], events: BINDINGS, ...more });
const hexOf = (c: readonly number[]): string => `#${c.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
const near = (a: number, b: number, what: string, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} against ${b}`);

/** Every number in a value, however deep. */
function numbersIn(value: unknown, out: number[] = []): number[] {
  if (typeof value === 'number') out.push(value);
  else if (Array.isArray(value)) for (const v of value) numbersIn(v, out);
  else if (typeof value === 'object' && value !== null) for (const v of Object.values(value)) numbersIn(v, out);
  return out;
}

const temps: string[] = [];
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

/** Run Node on a script as a separate process, outside this test run's own context. */
function node(args: string[], cwd: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return new Promise((done) => {
    execFile(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 120_000 }, (error, stdout, stderr) => {
      done({ code: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout, stderr });
    });
  });
}

/** The example in the header of hosts/probe.ts: as written, and the lines inside its test. */
function headerExample(): { text: string; body: string } {
  const lines: string[] = [];
  for (const line of readFileSync(join(ROOT, 'hosts', 'probe.ts'), 'utf8').split('\n')) {
    if (!line.startsWith('//')) break;
    if (/^\/\/ {3}\S/.test(line) || /^\/\/ {5}\S/.test(line)) lines.push(line.slice(5));
  }
  const open = lines.findIndex((l) => l.startsWith('test('));
  const close = lines.findIndex((l, i) => i > open && l === '});');
  assert.ok(open > 0 && close > open, 'the header holds an example test');
  return { text: `${lines.join('\n')}\n`, body: lines.slice(open + 1, close).join('\n') };
}

describe('what a frame draws', () => {
  test('one particle: how many, where, how big and in which colour', () => {
    const probe = probeOf();
    probe.vfx.play('aura.still', { x: 100, y: 50 });
    probe.advance(0.1);
    const seen = probe.look();
    assert.equal(seen.drawn, true);
    assert.equal(seen.marks, 1);
    assert.equal(seen.ribbonVerts, 0);
    assert.deepEqual([seen.shapes, seen.screens, seen.texts, seen.lights], [[], [], [], []]);
    // 0.2 effect units at 48 game units each: 9.6 either side.
    assert.deepEqual(seen.bounds, { minX: 90.4, minY: 40.4, minZ: 0, maxX: 109.6, maxY: 59.6, maxZ: 0 });
    assert.deepEqual(seen.colors, [hexOf(probe.vfx.look.rgb.primary)]);
  });

  test('drawnNear counts a particle with its own size', () => {
    const probe = probeOf();
    probe.vfx.play('aura.still', { x: 100, y: 50 });
    probe.advance(0.1);
    assert.equal(probe.drawnNear(100, 50, 0), true, 'at its middle');
    assert.equal(probe.drawnNear(100, 80, 20), false, '20.4 below its lower edge');
    assert.equal(probe.drawnNear(100, 80, 21), true);
    assert.equal(probe.drawnNear(500, 400, 100), false);
  });

  test('unit is 48 and y points down unless the options say otherwise', () => {
    const flat = probeOf();
    flat.vfx.play('aura.above', { x: 100, y: 50 });
    flat.advance(0.1);
    // One unit above the effect is 48 game units up the screen, where y is smaller.
    assert.deepEqual(flat.look().bounds, { minX: 90.4, minY: -7.6, minZ: 0, maxX: 109.6, maxY: 11.6, maxZ: 0 });
    const world = probeOf({ unit: 1, yDown: false });
    world.vfx.play('aura.above', { x: 10, y: 5 });
    world.advance(0.1);
    assert.deepEqual(world.look().bounds, { minX: 9.8, minY: 5.8, minZ: 0, maxX: 10.2, maxY: 6.2, maxZ: 0 });
  });

  test('a real hit: drawn where it was cued, with its shapes named and its colours as hex', () => {
    const probe = probeOf();
    probe.vfx.cue('hit.heavy', { x: 320, y: 180 });
    probe.advance(0.1);
    const seen = probe.look();
    assert.ok(seen.drawn && seen.marks > 0);
    assert.ok(seen.shapes.some((s) => s.shape === 'burst' && s.x === 320 && s.y === 180 && s.alpha > 0 && s.halfWidth > 0), 'the starburst is reported by name, place and size');
    assert.ok(Object.keys(seen.shapes[0]?.p ?? {}).length > 0, "a shape's own numbers come by name");
    const box = seen.bounds;
    assert.ok(box && box.minX < 320 && box.maxX > 320 && box.minY < 180 && box.maxY > 180, 'the box holds the point');
    assert.ok(seen.colors.length > 0 && seen.colors.length <= 4);
    for (const c of [...seen.colors, ...seen.shapes.flatMap((s) => s.colors)]) assert.match(c, /^#[0-9a-f]{6}$/);
    assert.ok(probe.drawnNear(320, 180, 48) && !probe.drawnNear(40, 40, 48));
  });

  test('a recolour for the whole game is seen', () => {
    const plain = probeOf();
    const green = probeOf({ styles: { 'aura.still': { colors: { primary: '#00ff66' } } } });
    for (const p of [plain, green]) {
      p.vfx.play('aura.still');
      p.advance(0.1);
    }
    assert.deepEqual(green.look().colors, ['#00ff66']);
    assert.notDeepEqual(plain.look().colors, green.look().colors);
  });

  test('whole-screen layers are listed apart: no place, no box, no share of the main colours', () => {
    const probe = probeOf();
    probe.vfx.play('transition.iris', { x: 320, y: 180 });
    probe.advance(0.3);
    const seen = probe.look();
    assert.equal(seen.drawn, true);
    assert.ok(seen.screens.length > 0 && seen.screens.every((s) => s.shape.length > 0 && s.alpha > 0 && s.warp === false));
    assert.deepEqual([seen.marks, seen.shapes, seen.bounds, seen.colors], [0, [], null, []]);
    assert.equal(probe.drawnNear(320, 180, 1000), false, 'a layer that is everywhere is near nothing');
  });

  test('words are reported as written', () => {
    const probe = probeOf();
    probe.vfx.cue('pickup.coin', { x: 100, y: 300, text: '+25' });
    const all = probe.watch(1);
    assert.deepEqual(all.texts, ['+25']);
    const again = probeOf();
    again.vfx.cue('pickup.coin', { x: 100, y: 300, text: '+25' });
    let text;
    for (let i = 0; i < 60 && !text; i += 1) {
      again.advance(1 / 60);
      text = again.look().texts[0];
    }
    assert.ok(text && text.text === '+25' && text.height > 0 && text.alpha > 0 && /^#[0-9a-f]{6}$/.test(text.color));
    near(text.x, 100, 'the text sits over the coin', 48);
  });

  test('lights are in the frame only when the game shows them', () => {
    const dark = probeOf();
    const lit = probeOf({ lights: true });
    for (const p of [dark, lit]) {
      p.vfx.cue('hit.heavy', { x: 320, y: 180 });
      p.advance(0.05);
    }
    assert.deepEqual(dark.look().lights, []);
    const light = lit.look().lights[0];
    assert.ok(light && light.x === 320 && light.y === 180 && light.intensity > 0 && light.radius > 0 && /^#[0-9a-f]{6}$/.test(light.color));
  });

  test('a flash is seen, and reduced motion takes it away', () => {
    const plain = probeOf();
    const calm = probeOf({ reducedMotion: true });
    for (const p of [plain, calm]) p.vfx.play('lightning.strike', { x: 320, y: 300 });
    assert.ok(plain.watch(1).screens.length > 0, 'the strike flashes the screen');
    const seen = calm.watch(1);
    assert.deepEqual(seen.screens, []);
    assert.ok(seen.drawnFrames > 0, 'and still shows without it');
  });

  test('a 3D view: ground layers lie along z, and drawnNear takes depth', () => {
    const probe = probeOf({ unit: 1, yDown: false });
    // A camera looking down the z axis at a floor whose normal is +y.
    const view: View = { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], groundX: [1, 0, 0], groundY: [0, 0, -1], groundN: [0, 1, 0] };
    probe.vfx.play('aura.floor', { x: 0, y: 0, z: 0 });
    probe.advance(0.1);
    const seen = probe.look(view);
    const shape = seen.shapes[0];
    assert.ok(shape && shape.shape === 'ring');
    assert.deepEqual([shape.halfWidth, shape.halfHeight, shape.halfDepth], [1, 0, 1]);
    assert.deepEqual(seen.bounds, { minX: -1, minY: 0, minZ: -1, maxX: 1, maxY: 0, maxZ: 1 });
    // The view stays in use for the looks that follow.
    assert.equal(probe.drawnNear(0, 0, 0.1, 0.9), true);
    assert.equal(probe.drawnNear(0, 0, 0.1, 5), false, 'four units beyond its far edge');
    assert.equal(probe.drawnNear(0, 0, 0.1), true, 'without z, depth is ignored');
  });

  test('describeFrame reads a frame from any player', () => {
    const vfx = createVfx({ theme: neon, effects: LOCAL, unit: 10 });
    vfx.play('aura.still', { x: 3, y: 4 });
    vfx.update(0.1);
    const seen = describeFrame(vfx.frame());
    assert.deepEqual([seen.drawn, seen.marks, seen.bounds], [true, 1, { minX: 1, minY: 2, minZ: 0, maxX: 5, maxY: 6, maxZ: 0 }]);
    assert.deepEqual(describeFrame(vfx.frame(), 0).colors, []);
    vfx.clear();
    assert.deepEqual(describeFrame(vfx.frame()), { drawn: false, marks: 0, ribbonVerts: 0, shapes: [], screens: [], texts: [], lights: [], bounds: null, colors: [] });
  });
});

describe('what a play sends', () => {
  test('sounds, camera feel and signals are logged with the time they were sent', () => {
    const probe = probeOf();
    probe.vfx.play('aura.noisy', { x: 30, y: 40 });
    assert.deepEqual([probe.sounds, probe.feel, probe.signals], [[], [], []], 'nothing is sent before the clock moves');
    probe.advance(0.1);
    assert.deepEqual(probe.sounds.map((s) => [s.name, s.t, s.x, s.y, s.loop]), [['hit', 0.0167, 30, 40, false]]);
    assert.deepEqual(probe.feel, [{ shake: 0.5, hitstop: 80, zoom: 0.2, x: 30, y: 40, z: 0, t: 0.0167 }]);
    assert.equal(probe.signals.length, 0);
    probe.advance(0.5);
    // `t` is the clock at the end of the step an event was sent in: 0.26 s falls in the step that ends at 16/60 s.
    assert.deepEqual(probe.signals.map((s) => [s.name, s.effect, s.t]), [['ready', 'aura.noisy', 0.2667]]);
    assert.deepEqual(probe.sounds.map((s) => [s.name, s.t]), [['hit', 0.0167], ['coin', 0.5167]]);
  });

  test("the game's own callbacks still hear everything", () => {
    const heard: string[] = [];
    const probe = probeOf({
      on: {
        sound: (e) => heard.push(`sound ${e.name}`), feel: (e) => heard.push(`feel ${e.hitstop}`), signal: (e) => heard.push(`signal ${e.name}`),
        soundStop: (id) => heard.push(`stop ${id}`), warn: (m) => heard.push(`warn ${m.includes('nowhere')}`),
      },
    });
    probe.vfx.play('aura.noisy');
    const loop = probe.vfx.play('aura.hum');
    probe.vfx.cue('nowhere');
    probe.advance(0.6);
    loop.stop();
    assert.deepEqual(heard, ['warn true', 'sound rain', 'sound hit', 'feel 80', 'signal ready', 'sound coin', `stop ${loop.id}`]);
    assert.deepEqual(probe.soundStops, [{ id: loop.id, t: 0.6 }]);
  });

  test('a real transition says when the screen is covered', () => {
    const probe = probeOf();
    let told = '';
    probe.vfx.cue('scene.change', { x: 320, y: 180, onSignal: (name) => { told = name; } });
    assert.ok(probe.settle(5));
    assert.equal(told, 'covered', "the play's own onSignal is still called");
    const covered = probe.signals.find((s) => s.name === 'covered');
    assert.ok(covered && covered.effect === 'transition.iris' && covered.t > 0);
    assert.ok(probe.sounds.length > 0);
  });

  test('reduced motion: nothing shakes or zooms, and a hit-stop is short', () => {
    const probe = probeOf({ reducedMotion: true });
    probe.vfx.play('aura.noisy');
    probe.advance(0.1);
    assert.deepEqual(probe.feel.map((f) => [f.shake, f.zoom, f.hitstop]), [[0, 0, 60]]);
  });

  test('an unknown event or effect is seen: a warning, and a call that started nothing', () => {
    const probe = probeOf();
    probe.vfx.cue('hit.hevy', { x: 1, y: 2 });
    probe.vfx.cue('hit.hevy');
    probe.vfx.play('impact.hit-sparkle');
    assert.equal(probe.warnings.length, 2, 'each message once');
    assert.match(probe.warnings[0] ?? '', /no installed effect answers the event "hit\.hevy"/);
    assert.match(probe.warnings[1] ?? '', /effect "impact\.hit-sparkle" is not in the effects/);
    assert.deepEqual(probe.calls.map((c) => [c.call, c.name, c.x, c.y, c.started]), [
      ['cue', 'hit.hevy', 1, 2, false], ['cue', 'hit.hevy', 0, 0, false], ['play', 'impact.hit-sparkle', 0, 0, false],
    ]);
    probe.advance(0.1);
    assert.equal(probe.look().drawn, false);
    assert.deepEqual(probe.playing, []);
  });
});

describe('the clock', () => {
  test('advance takes fixed steps, one shorter one for the rest, and lands on the time asked for', () => {
    let updates = 0;
    const probe = probeOf();
    probe.vfx.play('aura.hum', { follow: () => { updates += 1; return null; } });
    probe.advance(0.1);
    assert.equal(updates, 6);
    near(probe.vfx.time, 0.1, 'the clock');
    probe.advance(0.11);
    assert.equal(updates, 13, 'six whole steps and a part of one');
    near(probe.vfx.time, 0.21, 'the clock');
    probe.advance(0);
    probe.advance(-1);
    probe.advance(Number.NaN);
    probe.advance(Number.POSITIVE_INFINITY);
    assert.equal(updates, 13, 'no time, or a time that is not a number, advances nothing');
  });

  test('step sets the length of one step', () => {
    let updates = 0;
    const probe = probeOf({ step: 1 / 30 });
    probe.vfx.play('aura.hum', { follow: () => { updates += 1; return null; } });
    probe.advance(0.1);
    assert.equal(updates, 3);
  });

  test('settle: true once everything has ended and the frame is empty', () => {
    const probe = probeOf();
    probe.vfx.cue('hit.heavy', { x: 320, y: 180 });
    assert.deepEqual(probe.playing, ['hit.heavy']);
    assert.equal(probe.settle(5), true);
    assert.ok(probe.vfx.time < 1, 'it stops as soon as nothing plays');
    assert.equal(probe.look().drawn, false);
    assert.deepEqual(probe.playing, []);
  });

  test('settle: false while something runs that was never stopped, and playing names it', () => {
    const probe = probeOf();
    const rain = probe.vfx.cue('weather.rain', { x: 320, y: 180 });
    assert.equal(probe.settle(3), false);
    near(probe.vfx.time, 3, 'it gives up after the time allowed', 1e-6);
    assert.deepEqual(probe.playing, ['weather.rain']);
    assert.equal(probe.look().drawn, true);
    rain.stop();
    assert.equal(probe.settle(3), true);
    assert.deepEqual(probe.playing, []);
  });

  test('settle(0) answers for this moment without moving the clock', () => {
    const probe = probeOf();
    assert.equal(probe.settle(0), true, 'nothing was played');
    probe.vfx.play('aura.still');
    assert.equal(probe.settle(0), false);
    assert.equal(probe.vfx.time, 0);
  });

  test('settle waits for an effect that starts late', () => {
    const probe = probeOf();
    probe.vfx.play('aura.still', { delay: 2 });
    probe.advance(1);
    assert.equal(probe.look().drawn, false, 'nothing yet');
    assert.equal(probe.settle(), true);
    near(probe.vfx.time, 3, 'a delay of two seconds and a second of play', 0.02);
  });

  test('watch looks at every step, so a short effect that starts late is not missed', () => {
    const probe = probeOf();
    probe.vfx.cue('hit.light', { x: 320, y: 180, delay: 0.6 });
    probe.advance(0.1);
    assert.equal(probe.look().drawn, false);
    const all = probe.watch(1.4);
    assert.equal(all.frames, 84);
    assert.ok(all.drawnFrames > 0 && all.drawnFrames < all.frames);
    assert.ok(all.firstDrawn !== null && all.lastDrawn !== null && all.firstDrawn >= 0.6 && all.firstDrawn < 0.7 && all.lastDrawn > all.firstDrawn);
    assert.ok(all.peakMarks > 0 && all.shapes.includes('burst') && all.colors.length > 0);
    const box = all.bounds;
    assert.ok(box && box.minX < 320 && box.maxX > 320 && box.minY < 180 && box.maxY > 180);
    assert.deepEqual(probe.watch(0), { frames: 0, drawnFrames: 0, firstDrawn: null, lastDrawn: null, peakMarks: 0, peakRibbonVerts: 0, bounds: null, colors: [], shapes: [], screens: [], texts: [] });
  });

  test('watch reports the box round every step and the most particles in one', () => {
    const watched = probeOf();
    const stepped = probeOf();
    for (const p of [watched, stepped]) p.vfx.cue('death.enemy', { x: 200, y: 120 });
    const all = watched.watch(0.5);
    const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    let peak = 0;
    for (let i = 0; i < 30; i += 1) {
      stepped.advance(1 / 60);
      const seen = stepped.look();
      peak = Math.max(peak, seen.marks);
      if (!seen.bounds) continue;
      box.minX = Math.min(box.minX, seen.bounds.minX); box.minY = Math.min(box.minY, seen.bounds.minY);
      box.maxX = Math.max(box.maxX, seen.bounds.maxX); box.maxY = Math.max(box.maxY, seen.bounds.maxY);
    }
    assert.equal(all.peakMarks, peak);
    assert.deepEqual([all.bounds?.minX, all.bounds?.minY, all.bounds?.maxX, all.bounds?.maxY], [box.minX, box.minY, box.maxX, box.maxY]);
  });
});

describe('repeatable', () => {
  const scene = (probe: Probe): void => {
    probe.vfx.cue('hit.heavy', { x: 320, y: 180 });
    probe.vfx.cue('pickup.coin', { x: 100, y: 300, text: '+25' });
    probe.vfx.cue('attack.slash', { x: 200, y: 200, rotation: 0.4 });
    probe.advance(0.15);
  };

  test('the same calls give the same answers, to the last digit', () => {
    const a = probeOf();
    const b = probeOf();
    scene(a);
    scene(b);
    assert.deepEqual(a.look(), b.look());
    assert.equal(JSON.stringify(a.look()), JSON.stringify(b.look()));
    assert.deepEqual([a.sounds, a.feel, a.signals, a.calls], [b.sounds, b.feel, b.signals, b.calls]);
    assert.deepEqual(a.watch(1), b.watch(1));
  });

  test('every number is rounded to three decimals, and none is -0', () => {
    const probe = probeOf();
    scene(probe);
    const seen = probe.look();
    const numbers = [...numbersIn(seen), ...numbersIn(probe.sounds.map((s) => ({ ...s, t: 0 }))), ...numbersIn(probe.feel.map((f) => ({ ...f, t: 0 })))];
    assert.ok(numbers.length > 40 && seen.ribbonVerts > 0, 'the scene holds particles, shapes, a ribbon and a text');
    for (const n of numbers) {
      assert.ok(Number.isFinite(n) && !Object.is(n, -0), `a number that is not finite, or -0: ${n}`);
      near(n * 1000, Math.round(n * 1000), `more than three decimals in ${n}`, 1e-6);
    }
  });

  test('a seed of its own gives a play of its own, the same every time', () => {
    const looks = [7, 7, 8].map((seed) => {
      const probe = probeOf();
      probe.vfx.cue('hit.heavy', { x: 320, y: 180, seed });
      probe.advance(0.15);
      return JSON.stringify(probe.look());
    });
    assert.equal(looks[0], looks[1]);
    assert.notEqual(looks[0], looks[2]);
  });
});

describe('what the game called', () => {
  test('every play, cue, chain and group is noted, with where and when', () => {
    const probe = probeOf({ combos: { finale: { steps: [{ effect: 'aura.still' }, { effect: 'aura.noisy' }] } } });
    const fx = probe.vfx;
    fx.play('aura.still', { x: 1, y: 2, z: 3 });
    fx.play(noisy);
    probe.advance(0.5);
    fx.sequence([{ effect: 'aura.still' }, { event: 'hit.light' }], { x: 5, y: 6 });
    fx.compose([{ effect: 'aura.still' }, { effect: noisy }]);
    fx.play('finale');
    assert.deepEqual(probe.calls, [
      { t: 0, call: 'play', name: 'aura.still', x: 1, y: 2, z: 3, started: true },
      { t: 0, call: 'play', name: 'aura.noisy', x: 0, y: 0, z: 0, started: true },
      { t: 0.5, call: 'sequence', name: 'aura.still > hit.light', x: 5, y: 6, z: 0, started: true },
      { t: 0.5, call: 'compose', name: 'aura.still + aura.noisy', x: 0, y: 0, z: 0, started: true },
      { t: 0.5, call: 'play', name: 'finale', x: 0, y: 0, z: 0, started: true },
    ]);
    assert.deepEqual(probe.playing, ['aura.still', 'aura.noisy', 'aura.still > hit.light', 'aura.still + aura.noisy', 'finale']);
    probe.advance(0.6);
    assert.deepEqual(probe.playing, ['aura.still > hit.light', 'aura.still + aura.noisy', 'finale'], 'the first two have ended; the chain is on its second step');
    assert.equal(probe.settle(), true);
    assert.deepEqual(probe.playing, []);
  });

  test('the player it hands over is the whole player', () => {
    const probe = probeOf();
    const fx = probe.vfx;
    assert.equal(fx.has('impact.hit-spark'), true);
    assert.equal(fx.has('nothing.here'), false);
    const h = fx.play('aura.hum');
    assert.equal(fx.active, 1);
    fx.setTime(2);
    assert.equal(fx.time, 2);
    assert.ok(fx.frame().markCount > 0);
    fx.setOptions({ density: 0.5 });
    assert.equal(fx.options.density, 0.5);
    assert.equal(fx.options.unit, 48);
    assert.equal(fx.look.theme.id, 'neon');
    fx.clear();
    assert.equal(h.alive, false);
    assert.deepEqual([fx.active, probe.playing], [0, []]);
  });
});

describe('the documented example', () => {
  test('the example in the header of hosts/probe.ts runs as written', () => {
    const { body } = headerExample();
    assert.match(body, /createProbe\(/);
    new Function('assert', 'createProbe', 'neon', 'BINDINGS', 'EFFECTS', body)(assert, createProbe, neon, BINDINGS, EFFECTS);
  });

  test('docs/TESTING.md shows that example line for line', () => {
    const doc = readFileSync(join(ROOT, 'docs', 'TESTING.md'), 'utf8');
    let from = 0;
    for (const line of headerExample().text.split('\n').filter((l) => l !== '')) {
      const at = doc.indexOf(`\n${line}\n`, from);
      assert.ok(at >= 0, `docs/TESTING.md lacks this line of the example, or has it out of order: ${line}`);
      from = at + 1;
    }
  });

  test('installed into a game by the fetch tool, the same example passes under node --test', async () => {
    const game = mkdtempSync(join(tmpdir(), 'openvfx-probe-'));
    temps.push(game);
    const vfx = join(ROOT, 'tools', 'vfx.mjs');
    const add = await node([vfx, 'add', 'impact.hit-spark', 'pickup.coin', '--to', game, '--host', 'probe', '--theme', 'neon', '--events', '--from', ROOT], ROOT);
    assert.equal(add.code, 0, `${add.stderr}\n(a registry older than hosts/probe.ts: run node tools/registry.mjs)`);
    const verify = await node([vfx, 'verify', '--to', game], ROOT);
    assert.equal(verify.code, 0, verify.stderr);
    writeFileSync(join(game, 'package.json'), '{ "type": "module" }\n');
    writeFileSync(join(game, 'game.test.ts'), headerExample().text);
    const run = await node(['--test', 'game.test.ts'], game);
    assert.equal(run.code, 0, `${run.stdout}\n${run.stderr}`);
    assert.match(run.stdout, /# pass 1\n/);
    assert.match(run.stdout, /# fail 0\n/);
  });

  test('the example game under examples/game-test passes its tests', async () => {
    const run = await node(['--test', join('examples', 'game-test', 'game.test.ts')], ROOT);
    assert.equal(run.code, 0, `${run.stdout}\n${run.stderr}`);
    assert.match(run.stdout, /# fail 0\n/);
  });
});
