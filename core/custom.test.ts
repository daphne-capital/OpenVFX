// The richer ways a game customises an effect: stacked variants, restyling while it plays, per-part timing and
// placement, blend modes, exact colour stops, its own pictures, a floor, a clip area, following something, its own
// audio, and chains of effects. As in style.test.ts, small probe effects whose right answer can be worked out by hand.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ring, screenTint } from '../shapes/basic.ts';
import { neon } from '../themes/index.ts';
import { compose, sequence } from './compose.ts';
import { defineEffect } from './define.ts';
import { PICTURE_MARK } from './frame.ts';
import type { Frame } from './frame.ts';
import { createVfx } from './player.ts';
import { mergeStyles, rampOf, recolour, slotsOf } from './style.ts';
import { MARK_SHAPES } from './types.ts';
import type { EffectDef, Fx, Picture, PlayOptions, Role, SoundEvent, Timing, Variant, VfxOptions } from './types.ts';

function probe(build: (fx: Fx) => void, more: { id?: string; timing?: Timing; duration?: number; variants?: Record<string, Variant> } = {}): EffectDef {
  const timing = more.timing ?? 'once';
  const cyclic = timing !== 'once' && timing !== 'transition';
  return defineEffect({
    id: more.id ?? 'aura.probe', title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: ['hit.light'], timing,
    duration: more.duration ?? 2, release: cyclic ? 0.5 : undefined, extent: 4,
    params: { amount: { default: 1, min: 0, max: 4, about: 'A number for the probe.' } }, build, variants: more.variants,
  });
}

function start(def: EffectDef, o: PlayOptions = {}, sys: Partial<VfxOptions> = {}) {
  const warnings: string[] = [];
  const vfx = createVfx({ theme: neon, effects: [def], unit: 1, ...sys, on: { warn: (m) => warnings.push(m), ...(sys.on ?? {}) } });
  const handle = vfx.play(def, { seed: 3, ...o });
  return { vfx, handle, warnings };
}

/** One mark as the renderers get it: where, which shape, its two axes, its fourth input, colour and added-light share. */
interface Mark { x: number; y: number; shape: number; ax: number; ay: number; long: number; wide: number; param: number; r: number; g: number; b: number; a: number; add: number }
function marksOf(f: Frame): Mark[] {
  const out: Mark[] = [];
  for (let i = 0; i < f.markCount; i += 1) {
    const m = f.marks.subarray(i * 20, i * 20 + 20);
    out.push({
      x: m[0] ?? 0, y: m[1] ?? 0, shape: m[3] ?? 0, ax: m[4] ?? 0, ay: m[5] ?? 0, long: Math.hypot(m[4] ?? 0, m[5] ?? 0), wide: Math.hypot(m[8] ?? 0, m[9] ?? 0),
      param: m[11] ?? 0, r: m[12] ?? 0, g: m[13] ?? 0, b: m[14] ?? 0, a: m[15] ?? 0, add: m[16] ?? 0,
    });
  }
  return out;
}
function at(def: EffectDef, t: number, o: PlayOptions = {}, sys: Partial<VfxOptions> = {}): Frame {
  const { vfx } = start(def, o, sys);
  vfx.setTime(t);
  return vfx.frame();
}
const near = (a: number, b: number, what: string, eps = 1e-4): void => assert.ok(Math.abs(a - b) < eps, `${what}: ${a}, expected ${b}`);
const one = (f: Frame): Mark => {
  assert.equal(f.markCount, 1, 'one mark is drawn');
  return marksOf(f)[0] as Mark;
};
const raw = (f: Frame): number[] => Array.from(f.marks.subarray(0, f.markCount * 20));

/** Five still particles on a ring of radius 1, in the theme's main colour. */
const dots = probe((fx) => fx.sprites({ name: 'dots', sprite: 'disc', count: 5, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'ring', r: 1 } }));
/** One particle that leaves the origin along +x at one unit a second, so its x is its age. */
const mover = probe((fx) => fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 1, dir: 0, spread: 0 }));
/** Sparks that fly, slow and fall: enough going on that two frames agree only when everything about them does. */
const burst = probe((fx) => fx.sprites({ name: 'sparks', sprite: 'spark', count: 12, life: [0.8, 1.6], size: [0.1, 0.3], color: ['core', 'primary', 'secondary'], speed: [1, 3], gravity: 2, drag: 0.5 }));

describe('stacked variants', () => {
  const variants: Record<string, Variant> = {
    big: { about: 'Twice the size, for a boss.', scale: 2 },
    red: { about: 'All in red, for danger.', colors: '#ff0000' },
    green: { about: 'All in green, for poison.', colors: '#00ff00', scale: 3 },
  };
  const def = probe((fx) => fx.sprites({ name: 'dots', sprite: 'disc', count: 5, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'ring', r: 1 } }), { variants });

  test('a list of variants lays each over the one before', () => {
    const m = marksOf(at(def, 0.5, { variant: ['big', 'red'] }));
    assert.equal(m.length, 5);
    for (const k of m) {
      near(Math.hypot(k.x, k.y), 2, 'twice as far out');
      near(k.r, 1, 'red'); near(k.g, 0, 'no green');
    }
    // Sizes multiply as every number does; of two recolours the later variant's wins.
    const both = marksOf(at(def, 0.5, { variant: ['red', 'green', 'big'] }));
    for (const k of both) {
      near(Math.hypot(k.x, k.y), 6, 'scale 3 times scale 2');
      near(k.g, 1, 'green over red'); near(k.r, 0, 'no red');
    }
    const other = marksOf(at(def, 0.5, { variant: ['green', 'red'] }));
    for (const k of other) near(k.r, 1, 'red over green');
  });

  test('the style that names the variants is laid over them, and an unknown name warns once and is left out', () => {
    const mine = marksOf(at(def, 0.5, { variant: ['big', 'red'], colors: '#0000ff' }));
    for (const k of mine) {
      near(k.b, 1, 'the play\'s own colour wins'); near(k.r, 0, 'not the variant\'s');
    }
    const { vfx, warnings } = start(def, { variant: ['big', 'nope'] });
    vfx.setTime(0.5);
    for (const k of marksOf(vfx.frame())) near(Math.hypot(k.x, k.y), 2, 'the known variant still applies');
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /has no variant "nope" \(it has: big, red, green\)/);
    assert.deepEqual(mergeStyles([{ variant: ['a', 'b'] }]).scale, 1, 'a variant list is not itself a style');
  });
});

describe('restyling a play while it runs', () => {
  test('the effect goes on from where it is, drawn as if it had always had the new style', () => {
    const { vfx, handle } = start(burst);
    vfx.update(0.5);
    const before = marksOf(vfx.frame());
    handle.style({ colors: '#00ff00', scale: 2, gravity: 0.5, parts: { sparks: { size: 1.5 } } });
    const after = vfx.frame();
    assert.equal(after.markCount, before.length, 'the same particles');
    const fresh = at(burst, 0.5, { colors: '#00ff00', scale: 2, gravity: 0.5, parts: { sparks: { size: 1.5 } } });
    assert.deepEqual(raw(after), raw(fresh), 'exactly what a play started with that style draws at this moment');
  });

  test('each option given replaces the play\'s own; the rest stay; parts and params merge by name', () => {
    const counted = probe((fx) => fx.sprites({ name: 'dots', sprite: 'disc', count: (fx.p.amount ?? 1) * 2, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'ring', r: 1 } }));
    const { vfx, handle, warnings } = start(counted, { scale: 2, colors: '#ff0000' });
    vfx.update(0.25);
    handle.style({ scale: 3 });
    let m = marksOf(vfx.frame());
    assert.equal(m.length, 2);
    near(Math.hypot(m[0]?.x ?? 0, m[0]?.y ?? 0), 3, 'scale 3 took the place of scale 2');
    near(m[0]?.r ?? 0, 1, 'and it is still red');
    handle.style({ parts: { dots: { size: 2 } } });
    handle.style({ parts: { dots: { opacity: 0.5 } }, params: { amount: 3 } });
    m = marksOf(vfx.frame());
    assert.equal(m.length, 6, 'the parameter changed how many');
    near(m[0]?.wide ?? 0, 0.2 * 2 * 3, 'the part kept its size from the call before');
    near(m[0]?.a ?? 0, 0.5, 'and took its new opacity');
    handle.style({ params: { amuont: 2 } });
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /has no parameter "amuont"/);
  });

  test('an option whose name is not one is not ignored silently: a warning names it and what was likely meant', () => {
    const play = (o: object): string[] => start(dots, o as PlayOptions).warnings;
    assert.deepEqual(play({ colors: '#ff0000', scale: 2, parts: { dots: { colors: '#00ff00', size: 2, off: false } }, x: 1, seed: 4, onEnd() {} }), [], 'real options: no warning');
    assert.deepEqual(play({ color: '#ff0000' }), ['OpenVFX: "color" is not an option of a play of "aura.probe". Did you mean "colors"? Ignored.']);
    assert.match(play({ parts: { dots: { colour: '#ff0000' } } })[0] ?? '', /"colour" is not an option of part "dots" of "aura.probe"\. Did you mean "colors"\?/);
    assert.match(play({ intesity: 2 })[0] ?? '', /Did you mean "intensity"\?/);
    assert.match(play({ Scale: 2 })[0] ?? '', /Did you mean "scale"\?/);
    assert.match(play({ parts: { dots: { alpha: 0.5 } } })[0] ?? '', /Did you mean "opacity"\?/);
    assert.equal(play({ wobbliness: 3 })[0], 'OpenVFX: "wobbliness" is not an option of a play of "aura.probe". Ignored.');
    const { handle, warnings } = start(dots);
    handle.style({ opactiy: 0.5 } as object);
    assert.match(warnings[0] ?? '', /"opactiy" is not an option .* Did you mean "opacity"\?/, 'and when restyled while it plays');
  });

  test('a game event cued through its binding does not warn: the effect a binding names is the binding\'s own key', () => {
    const cue = (binding: object): string[] => {
      const warnings: string[] = [];
      const vfx = createVfx({ theme: neon, effects: [dots], unit: 1, events: { 'hit.heavy': binding } as VfxOptions['events'], on: { warn: (m) => warnings.push(m) } });
      vfx.cue('hit.heavy', { x: 1, y: 2 });
      assert.equal(marksOf(vfx.frame()).length, 5, 'the bound effect plays');
      return warnings;
    };
    assert.deepEqual(cue({ effect: 'aura.probe', scale: 2, intensity: 1.5, hold: 1 }), [], 'a binding with its effect, a hold and options: no warning');
    assert.match(cue({ effect: 'aura.probe', color: '#ff0000' })[0] ?? '', /"color" is not an option of a play of "aura.probe"\. Did you mean "colors"\?/, 'a misspelt option in a binding still warns');
    assert.match(start(dots, { effect: 'aura.probe' } as object).warnings[0] ?? '', /"effect" is not an option of a play/, 'and "effect" is still not an option of a play');
  });

  test('opacity, clip and the like change without a rebuild; the same values again change nothing', () => {
    let builds = 0;
    const def = probe((fx) => { builds += 1; fx.sprites({ sprite: 'disc', count: 3, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }); });
    const { vfx, handle } = start(def);
    vfx.update(0.25);
    assert.equal(builds, 1);
    handle.style({ opacity: 0.25, spin: 1, order: 2, volume: 0.5 });
    assert.equal(builds, 1, 'drawn-time options need no rebuild');
    near(marksOf(vfx.frame())[0]?.a ?? 0, 0.25, 'opacity');
    handle.style({ hue: 90 });
    assert.equal(builds, 2);
    handle.style({ hue: 90 });
    assert.equal(builds, 2, 'the same value again is not a change');
  });

  test('a change of speed goes on from the age it has reached, and what is left of a hold keeps its length', () => {
    const { vfx, handle } = start(mover);
    vfx.update(0.5);
    near(one(vfx.frame()).x, 0.5, 'half a second in');
    handle.style({ speed: 2 });
    near(one(vfx.frame()).x, 0.5, 'no jump at the change');
    vfx.update(0.25);
    near(one(vfx.frame()).x, 1.0, 'then twice as fast');

    const loop = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 0.2, color: 'primary', speed: 0 }), { timing: 'sustained' });
    const held = start(loop, { hold: 2 });
    held.vfx.update(1);
    held.handle.style({ speed: 2 });
    held.vfx.update(0.9);
    assert.equal(held.handle.alive, true, 'one of its two seconds was left: at 1.9 s it is still held');
    held.vfx.update(0.4);
    assert.equal(held.handle.alive, false, 'stopped at 2 s, and the 0.5 s release ran at twice the speed');
  });

  test('a sim goes on from where it is under new forces; a change to how many it holds replays it', () => {
    const sim = probe((fx) => fx.sim<{ calm: number; steps: number }>({
      name: 'grains',
      init: () => ({ calm: 0, steps: 0 }),
      step: (s, _dt, _t, _rng, io) => { s.steps += 1; if (io.wind === 0) s.calm += 1; },
      draw: (s, pen) => pen.mark({ x: s.steps, y: s.calm, size: 0.2, sprite: 'disc', color: 'primary' }),
    }), { timing: 'loop' });
    const { vfx, handle } = start(sim, { hold: Infinity });
    vfx.update(0.5);
    let m = one(vfx.frame());
    assert.equal(m.x, 30); assert.equal(m.y, 30);
    handle.style({ wind: 5, colors: '#00ff00' });
    vfx.update(0.1);
    m = one(vfx.frame());
    assert.equal(m.x, 36, 'it went on stepping');
    assert.equal(m.y, 30, 'the steps before the change keep what they did: nothing was replayed');
    near(m.g, 1, 'and it is drawn in the new colour');
    handle.style({ density: 0.5 });
    m = one(vfx.frame());
    assert.equal(m.x, 36, 'replayed to the same moment');
    assert.equal(m.y, 0, 'this time under the wind from the start');
  });

  test('a restyle the effect cannot be built with warns and leaves it playing as it was; a dead handle ignores it', () => {
    const picky = probe((fx) => {
      if ((fx.p.amount ?? 1) > 2) throw new Error('too many');
      fx.sprites({ sprite: 'disc', count: 2, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
    });
    const { vfx, handle, warnings } = start(picky);
    vfx.update(0.25);
    handle.style({ params: { amount: 3 }, scale: 5 });
    assert.match(warnings[0] ?? '', /could not be restyled and plays on as it was: too many/);
    const m = marksOf(vfx.frame());
    assert.equal(m.length, 2);
    near(m[0]?.wide ?? 0, 0.2, 'not even the scale was taken');
    handle.kill();
    handle.style({ scale: 2 });
    createVfx({ theme: neon, effects: [], on: { warn() {} } }).play('no.such').style({ scale: 2 });
  });

  test('silencing a play ends the looping sound it started', () => {
    const hum = probe((fx) => { fx.sound('whoosh', { loop: true }); fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 0.2, color: 'primary', speed: 0 }); }, { timing: 'sustained' });
    const stopped: number[] = [];
    const { vfx, handle } = start(hum, { hold: Infinity }, { on: { sound: () => {}, soundStop: (id) => stopped.push(id) } });
    vfx.update(0.1);
    handle.style({ volume: 0 });
    assert.deepEqual(stopped, [handle.id]);
  });
});

describe('remixing one part', () => {
  const pair = probe((fx) => {
    fx.sprites({ name: 'a', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 1, dir: 0, spread: 0 });
    fx.sprites({ name: 'b', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 1, dir: 0, spread: 0 });
  });

  test('delay starts a part later and speed plays it faster, on the effect\'s own clock', () => {
    assert.equal(at(mover, 0.25, { parts: { dot: { delay: 0.5 } } }).markCount, 0, 'not started yet');
    near(one(at(mover, 0.75, { parts: { dot: { delay: 0.5 } } })).x, 0.25, 'a quarter second into its own life');
    near(one(at(mover, 0.5, { parts: { dot: { speed: 2 } } })).x, 1.0, 'twice as fast: a full second of its motion');
    assert.equal(at(mover, 1.1, { parts: { dot: { speed: 2 } } }).markCount, 0, 'and over in half the time');
    const m = marksOf(at(pair, 0.5, { parts: { b: { delay: 0.25 } } }));
    near(m[0]?.x ?? 0, 0.5, 'the other part is untouched'); near(m[1]?.x ?? 0, 0.25, 'the delayed one is behind');
    near(one(at(mover, 0.25, { parts: { dot: { delay: -0.5 } } })).x, 0.75, 'a negative delay starts it earlier');
  });

  test('a layer asked for exactly at its start or its end is drawn, whichever way the subtraction rounds', () => {
    // In floating point 0.15 - 0.1 and 0.25 - 0.2 are a hair under 0.05, and 0.2 - 0.05 is a hair over 0.15.
    const late = probe((fx) => fx.shape(ring, { name: 'ring', at: 0.05, dur: 0.15, size: 1, color: 'primary' }));
    const drawn = (t: number, o: PlayOptions = {}): number => at(late, t, o).items.length;
    assert.equal(drawn(0.05), 1, 'at its start');
    assert.equal(drawn(0.15, { parts: { ring: { delay: 0.1 } } }), 1, 'at its start, the part 0.1 s later');
    assert.equal(drawn(0.25, { delay: 0.2 }), 1, 'at its start, the play 0.2 s later');
    assert.equal(drawn(0.2), 1, 'at its end');
    assert.equal(drawn(0.3, { parts: { ring: { delay: 0.1 } } }), 1, 'at its end, the part 0.1 s later');
    assert.equal(drawn(0.049), 0, 'not before its start');
    assert.equal(drawn(0.201), 0, 'not after its end');
    assert.equal(drawn(0.149, { parts: { ring: { delay: 0.1 } } }), 0, 'nor before its later start');
  });

  test('offset, rotation and stretch move one part in the effect\'s own frame', () => {
    const moved = marksOf(at(dots, 0.5, { parts: { dots: { offset: [3, 1] } } }));
    near(moved.reduce((s, k) => s + k.x, 0) / 5 - marksOf(at(dots, 0.5)).reduce((s, k) => s + k.x, 0) / 5, 3, 'moved 3 along');
    near(moved.reduce((s, k) => s + k.y, 0) / 5 - marksOf(at(dots, 0.5)).reduce((s, k) => s + k.y, 0) / 5, 1, 'and 1 across');
    const turned = one(at(mover, 0.5, { parts: { dot: { rotation: Math.PI / 2 } } }));
    near(turned.x, 0, 'turned a quarter'); near(turned.y, 0.5, 'so +x is now +y');
    near(one(at(mover, 0.5, { parts: { dot: { stretch: [3, 1] } } })).x, 1.5, 'stretched along');
    // In the effect's own frame: the whole effect turned a quarter, the part's offset turns with it.
    const both = one(at(mover, 0.5, { rotation: Math.PI / 2, parts: { dot: { offset: [1, 0] } } }));
    near(both.x, 0, 'x'); near(both.y, 1.5, 'offset and motion both along the turned axis');
    const m = marksOf(at(pair, 0.5, { parts: { b: { offset: [0, 2] } } }));
    near(m[0]?.y ?? 0, 0, 'the other part stays'); near(m[1]?.y ?? 0, 2, 'only the named one moves');
  });

  test('a part\'s size reaches a full-screen layer through its unit', () => {
    const veil = probe((fx) => fx.post(screenTint, { name: 'veil', color: 'primary', anchored: true }));
    const unit = (o: PlayOptions): number | undefined => {
      const item = at(veil, 0.5, o, { unit: 10 }).items[0];
      return item && item.kind === 'shape' ? item.unit : undefined;
    };
    assert.equal(unit({}), 10);
    assert.equal(unit({ scale: 2 }), 20, 'the play\'s scale');
    assert.equal(unit({ scale: 2, parts: { veil: { size: 2.5 } } }), 50, 'times the part\'s size');
  });

  test('a part can be drawn as another mark, toned, and blended by itself', () => {
    const star = marksOf(at(pair, 0.5, { parts: { b: { sprite: 'star' } } }));
    assert.equal(star[0]?.shape, MARK_SHAPES.indexOf('disc'));
    assert.equal(star[1]?.shape, MARK_SHAPES.indexOf('star'));
    const plain = marksOf(at(pair, 0.5));
    const toned = marksOf(at(pair, 0.5, { parts: { b: { saturation: 0 } } }));
    assert.deepEqual([toned[0]?.r, toned[0]?.g, toned[0]?.b], [plain[0]?.r, plain[0]?.g, plain[0]?.b], 'the other part keeps its colour');
    near(toned[1]?.r ?? 0, toned[1]?.g ?? 1, 'grey: red is green'); near(toned[1]?.g ?? 0, toned[1]?.b ?? 1, 'and green is blue');
    const shifted = marksOf(at(pair, 0.5, { parts: { b: { hue: 120 } } }));
    assert.notDeepEqual([shifted[1]?.r, shifted[1]?.g, shifted[1]?.b], [plain[1]?.r, plain[1]?.g, plain[1]?.b]);
    const f = at(pair, 0.5, { parts: { b: { blend: 'screen' } } });
    assert.equal(f.items.length, 2, 'a part blended its own way is its own run');
    assert.equal(f.items[0]?.blend, undefined);
    assert.equal(f.items[1]?.blend, 'screen');
  });
});

describe('blend modes', () => {
  const mixed = probe((fx) => {
    fx.sprites({ sprite: 'disc', count: 2, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, glow: 0.5 });
    fx.shape(ring, { size: 1, color: 'primary', glow: 0.5 });
    fx.text({ text: 'x', size: 0.5, color: 'core' });
  });

  test('add draws everything as added light, normal none of it; unset keeps the theme\'s own mix', () => {
    const own = at(mixed, 0.5);
    near(marksOf(own)[0]?.add ?? 0, 0.5 * neon.glow, 'the effect\'s own share, scaled by the theme');
    const add = at(mixed, 0.5, { blend: 'add' });
    for (const m of marksOf(add)) assert.equal(m.add, 1);
    assert.equal(add.items.find((i) => i.kind === 'shape')?.add, 1);
    const normal = at(mixed, 0.5, { blend: 'normal' });
    for (const m of marksOf(normal)) assert.equal(m.add, 0);
    assert.equal(normal.items.find((i) => i.kind === 'shape')?.add, 0);
    for (const item of [...add.items, ...normal.items, ...own.items]) assert.equal(item.blend, undefined, 'neither needs a blend of its own');
  });

  test('multiply and screen are carried by every item, and never share a run with a play drawn another way', () => {
    const f = at(mixed, 0.5, { blend: 'multiply' });
    assert.deepEqual(f.items.map((i) => i.kind), ['marks', 'shape', 'text']);
    for (const item of f.items) assert.equal(item.blend, 'multiply');
    for (const m of marksOf(f)) assert.equal(m.add, 0);
    const vfx = createVfx({ theme: neon, effects: [dots], unit: 1 });
    vfx.play(dots, { seed: 1 });
    vfx.play(dots, { seed: 1, blend: 'screen' });
    vfx.play(dots, { seed: 1 });
    vfx.setTime(0.5);
    const three = vfx.frame();
    assert.deepEqual(three.items.map((i) => i.blend), [undefined, 'screen', undefined]);
    assert.equal(three.blend, null, 'nothing is left set on the frame');
  });
});

describe('colour stops', () => {
  const stops = [{ at: 1, color: '#0000ff' }, { at: 0, color: '#ff0000' }];

  test('particles take the exact colour of the stops over their life', () => {
    const half = one(at(mover, 1.0, { colors: stops }));
    near(half.r, 0.5, 'half way: half red'); near(half.g, 0, 'no green'); near(half.b, 0.5, 'half blue');
    const early = one(at(mover, 0.5, { colors: stops }));
    near(early.r, 0.75, 'a quarter in'); near(early.b, 0.25, 'a quarter blue');
    const three = [{ at: 0, color: '#ffffff' }, { at: 0.5, color: '#ff0000' }, { at: 1, color: '#000000' }];
    const mid = one(at(mover, 1.0, { colors: three }));
    near(mid.r, 1, 'the middle stop'); near(mid.g, 0, 'exactly');
    assert.deepEqual(rampOf(stops)?.map((s) => s.at), [0, 1], 'stops are put in order');
    assert.equal(rampOf(['#ff0000', '#00ff00']), null, 'a plain list of colours is not a list of stops');
  });

  test('shapes, text and lights take their colours from the gradient too, and smoke keeps the theme\'s', () => {
    const rgb = recolour(neon_rgb(), stops);
    assert.deepEqual(rgb.core, [1, 0, 0], 'its start is the hot core');
    assert.deepEqual(rgb.primary, [0.5, 0, 0.5], 'its middle the main colour');
    assert.deepEqual(rgb.secondary, [0, 0, 1], 'its end the second colour');
    assert.deepEqual(rgb.dark, neon_rgb().dark);
    const def = probe((fx) => {
      fx.shape(ring, { size: 1, color: 'primary' });
      fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'dark', alphaOver: 1, speed: 0 });
    });
    const f = at(def, 1.0, { colors: stops });
    const shape = f.items.find((i) => i.kind === 'shape');
    assert.ok(shape && shape.kind === 'shape');
    near(shape.c[0] ?? 0, 0.5, 'the ring is the main colour'); near(shape.c[2] ?? 0, 0.5, 'of the gradient');
    const smoke = one(f);
    const dark = neon_rgb().dark;
    near(smoke.r, dark[0], 'smoke red'); near(smoke.g, dark[1], 'smoke green'); near(smoke.b, dark[2], 'smoke blue');
  });

  test('a part can have stops of its own, and a nearer plain colour takes the place of a gradient', () => {
    const own = one(at(mover, 1.0, { parts: { dot: { colors: stops } } }));
    near(own.r, 0.5, 'the part\'s stops'); near(own.b, 0.5, 'apply to it');
    const over = one(at(mover, 1.0, { colors: '#00ff00' }, { styles: { '*': { colors: stops } } }));
    near(over.g, 1, 'the play\'s plain colour wins'); near(over.r, 0, 'over the game\'s gradient');
    const grey = one(at(mover, 1.0, { colors: stops, saturation: 0 }));
    near(grey.r, grey.g, 'the tone options reach the stops'); near(grey.g, grey.b, 'as they reach every colour');
  });
});

/** The neon theme's colours as the player resolves them. */
function neon_rgb() {
  return createVfx({ theme: neon, effects: [] }).look.rgb;
}

describe('the game\'s own pictures', () => {
  const coin: Picture = { image: { width: 64, height: 32 } };
  const sparks = probe((fx) => {
    fx.sprites({ name: 'sparks', sprite: 'spark', count: 3, life: 2, size: 0.2, aspect: 1, color: 'primary', alphaOver: 1, speed: 0, rot: 0 });
    fx.sprites({ name: 'motes', sprite: 'mote', count: 2, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
  });

  test('a part drawn as shapes takes a mark or a picture too: where the shape is, as large as its box', () => {
    const orb = probe((fx) => {
      fx.shape(ring, { name: 'head', size: [1, 0.5], pos: [2, 1], rot: 0.5, color: 'secondary' });
      fx.shape(ring, { name: 'head', size: 0.4, pos: [2, 1], color: 'core' });
      fx.shape(ring, { name: 'tail', size: 1, color: 'primary' });
    });
    assert.deepEqual(at(orb, 0.5).items.map((i) => i.kind), ['shape', 'shape', 'shape'], 'as written: three shapes');
    const look = neon_rgb();
    // A mark: each shape of the part is redrawn as it, in the shape's own first colour.
    const star = at(orb, 0.5, { parts: { head: { sprite: 'star' } } });
    assert.deepEqual(star.items.map((i) => i.kind), ['marks', 'shape'], 'the head is marks now; the tail is still its shape');
    const [halo, heart] = marksOf(star);
    assert.ok(halo && heart && star.markCount === 2);
    assert.equal(halo.shape, MARK_SHAPES.indexOf('star'));
    near(halo.x, 2, 'where the shape is'); near(halo.y, 1, 'where the shape is');
    near(halo.long, 1, 'as long as the shape\'s box'); near(halo.wide, 0.5, 'and as wide');
    near(Math.atan2(halo.ay, halo.ax), 0.5, 'turned as the shape is');
    near(halo.r, look.secondary[0], 'in the shape\'s first colour'); near(heart.r, look.core[0], 'each shape its own');
    near(heart.long, 0.4, 'the second shape\'s size');
    // A picture: once for the part, where its first shape is, inside that shape's box in its own proportions.
    const coined = at(orb, 0.5, { parts: { head: { sprite: coin } } });
    assert.deepEqual(coined.items.map((i) => i.kind), ['marks', 'shape']);
    assert.equal(coined.markCount, 1, 'one picture for the part, not one per shape');
    const c = one(coined);
    assert.equal(c.shape, PICTURE_MARK);
    assert.equal(coined.items[0]?.tex, coin);
    near(c.long, 1, 'the picture fills the box\'s width'); near(c.wide, 0.5, 'twice as wide as high, as the image');
    // The part's other options still reach it: off, size, and a fade (smaller in a flat theme).
    assert.deepEqual(at(orb, 0.5, { parts: { head: { sprite: 'star', off: true } } }).items.map((i) => i.kind), ['shape']);
    near(marksOf(at(orb, 0.5, { parts: { head: { sprite: 'star', size: 2 } } }))[0]?.long ?? 0, 2, 'the part\'s size');
  });

  test('a picture given for a particle kind is drawn in place of its mark, as wide as the picture is', () => {
    const f = at(sparks, 0.5, { shapes: { spark: coin } });
    const m = marksOf(f);
    assert.equal(m.length, 5);
    for (const k of m.slice(0, 3)) {
      assert.equal(k.shape, PICTURE_MARK);
      near(k.long / k.wide, 2, 'twice as wide as high, as the image');
      assert.equal(k.param, 0, 'it keeps its own colours');
      assert.equal(k.add, 0, 'and is drawn plain, not as added light');
    }
    for (const k of m.slice(3)) assert.notEqual(k.shape, PICTURE_MARK, 'the other kind keeps its mark');
    const streaks = probe((fx) => fx.sprites({ name: 'sparks', sprite: 'spark', count: 1, life: 2, size: 0.2, aspect: 4, color: 'primary', alphaOver: 1, speed: 0, rot: 0 }));
    near(one(at(streaks, 0.5)).long / one(at(streaks, 0.5)).wide, 4, 'the mark is a long streak');
    const kept = one(at(streaks, 0.5, { shapes: { spark: coin } }));
    near(kept.long / kept.wide, 2, 'the picture in its place keeps its own proportions');
    assert.deepEqual(f.items.map((i) => i.tex), [coin, undefined], 'the run of picture marks carries the picture; the next run does not');
    assert.equal(f.tex, null);
    assert.equal(mergeStyles([{ shapes: { spark: coin, mote: 'star' } }]).pictures?.spark, coin);
    assert.deepEqual(mergeStyles([{ shapes: { spark: coin } }, { shapes: { spark: 'star' } }]).pictures, {}, 'a nearer mark takes the picture\'s place');
  });

  test('tint, an atlas region, an aspect given by hand, and upright', () => {
    const tinted = marksOf(at(sparks, 0.5, { shapes: { spark: { image: {}, tint: true, region: [0, 0, 10, 40] } } }))[0] as Mark;
    assert.equal(tinted.param, 1, 'multiplied by the particle\'s colour');
    near(tinted.long / tinted.wide, 0.25, 'the region\'s shape, not the image\'s');
    const told = marksOf(at(sparks, 0.5, { shapes: { spark: { image: {}, aspect: 3 } } }))[0] as Mark;
    near(told.long / told.wide, 3, 'the aspect given when the image cannot say');
    const turned = marksOf(at(sparks, 0.5, { rotation: 1, shapes: { spark: coin } }))[0] as Mark;
    near(Math.atan2(turned.ay, turned.ax), 1, 'it turns with the effect, as the mark would');
    const upright = marksOf(at(sparks, 0.5, { rotation: 1, shapes: { spark: { ...coin, upright: true } } }))[0] as Mark;
    near(Math.atan2(upright.ay, upright.ax), 0, 'unless it is kept upright');
    const down = marksOf(at(sparks, 0.5, { rotation: 1, shapes: { spark: { ...coin, upright: true } } }, { yDown: true }))[0] as Mark;
    near(Math.atan2(down.ay, down.ax), 0, 'on a y-down host too');
  });

  test('one part can be drawn from a picture, and so can what a sim draws', () => {
    const f = at(sparks, 0.5, { parts: { motes: { sprite: coin } } });
    assert.deepEqual(marksOf(f).map((k) => k.shape === PICTURE_MARK), [false, false, false, true, true]);
    assert.equal(f.items[1]?.tex, coin);
    const sim = probe((fx) => fx.sim<null>({
      init: () => null, step: () => {},
      draw: (_s, pen) => { pen.mark({ x: 0, y: 0, size: 0.2, sprite: 'spark', color: 'primary' }); pen.mark({ x: 1, y: 0, size: 0.2, sprite: 'glow', color: 'primary' }); },
    }), { timing: 'loop' });
    const g = at(sim, 0.5, { shapes: { spark: coin }, hold: Infinity });
    assert.deepEqual(marksOf(g).map((k) => k.shape === PICTURE_MARK), [true, false]);
    assert.deepEqual(g.items.map((i) => i.tex), [coin, undefined]);
  });
});

describe('a floor', () => {
  /** One particle let go at the origin with 2 units a second sideways, falling at 10 units a second squared. */
  const faller = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 4, size: 0.1, color: 'primary', alphaOver: 1, speed: 2, dir: 0, spread: 0, gravity: 10 }));

  test('a falling particle bounces on it, keeping the share of its speed the floor gives', () => {
    // It falls 5 units in the first second and lands at 10 units a second.
    const floor = { y: -5, bounce: 0.5, friction: 0.5 };
    const free = one(at(faller, 0.5, { floor }));
    near(free.x, 1, 'before it lands'); near(free.y, -1.25, 'it falls as ever');
    assert.deepEqual(raw(at(faller, 0.5, { floor })), raw(at(faller, 0.5)), 'exactly as with no floor');
    const up = one(at(faller, 1.5, { floor }));
    near(up.y, -3.75, 'half a second after landing: up at 5, pulled back at 10');
    near(up.x, 2.5, 'sideways it kept half its speed');
    near(one(at(faller, 1.5)).y, -11.25, 'with no floor it is far below by then');
  });

  test('it never goes under, lands for good, and seeking draws what stepping drew', () => {
    const floor = { y: -5, bounce: 0.5, friction: 0.5 };
    const { vfx } = start(faller, { floor });
    const stepped: number[] = [];
    for (let i = 0; i < 115; i += 1) {
      vfx.update(1 / 60);
      const m = one(vfx.frame());
      assert.ok(m.y >= -5 - 1e-4, `at step ${i} it is at ${m.y}`);
      stepped.push(m.y);
    }
    for (const i of [30, 75, 110]) near(one(at(faller, (i + 1) / 60, { floor })).y, stepped[i] ?? NaN, `seek to step ${i}`, 1e-3);
    const dead = one(at(faller, 1.5, { floor: { y: -5, bounce: 0, friction: 0 } }));
    near(dead.y, -5, 'no bounce: it lies on the floor'); near(dead.x, 2, 'where it landed');
  });

  test('the floor is measured in the game\'s units from where the effect is, and null takes it away', () => {
    const big = one(at(faller, 1.5, { floor: { y: -50, bounce: 0.5, friction: 0.5 } }, { unit: 10 }));
    near(big.y, -37.5, 'ten game units to one effect unit', 1e-3);
    // Twice the size, the same floor: it is reached after half the fall, 0.707 s in.
    const scaled = marksOf(at(faller, 0.8, { scale: 2, floor: { y: -5 } }))[0] as Mark;
    assert.ok(scaled.y > -5 && scaled.y < -4, `just after its first bounce, it is at ${scaled.y}`);
    const none = one(at(faller, 1.5, { floor: null }, { styles: { '*': { floor: { y: -5 } } } }));
    near(none.y, -11.25, 'the play took the game\'s floor away');
    assert.deepEqual(mergeStyles([{ floor: { y: -3 } }]).floor, { y: -3, bounce: 0.45, friction: 0.35 });
  });

  test('a sim is handed the floor in its own units', () => {
    let seen: unknown = 'unset';
    const sim = probe((fx) => fx.sim<null>({ init: () => null, step: (_s, _dt, _t, _rng, io) => { seen = io.floor; }, draw: () => {} }), { timing: 'loop' });
    at(sim, 0.5, { hold: Infinity });
    assert.equal(seen, null);
    at(sim, 0.5, { hold: Infinity, scale: 2, floor: { y: -40, bounce: 0.2 } }, { unit: 10 });
    assert.deepEqual(seen, { y: -2, bounce: 0.2, friction: 0.35 });
  });
});

describe('a clip area', () => {
  const both = probe((fx) => {
    fx.sprites({ sprite: 'disc', count: 2, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
    fx.shape(ring, { size: 1, color: 'primary' });
  });

  test('a box or a circle in the game\'s coordinates reaches every item of the play, ready for a renderer', () => {
    const f = at(both, 0.5, { clip: { box: [10, 20, 100, 50], soft: 4 } });
    const area = { circle: false, cx: 60, cy: 45, hx: 50, hy: 25, soft: 4, invert: false };
    assert.deepEqual(f.items.map((i) => i.clip), [area, area]);
    const g = at(both, 0.5, { clip: { circle: [5, 6, 7], invert: true } });
    assert.deepEqual(g.items[0]?.clip, { circle: true, cx: 5, cy: 6, hx: 7, hy: 7, soft: 0, invert: true });
    const mask: Picture = { image: {} };
    assert.equal(at(both, 0.5, { clip: { box: [0, 0, 8, 8], mask } }).items[0]?.clip?.mask, mask);
    assert.equal(at(both, 0.5, { clip: { box: [0, 0, 0, 8] } }).items[0]?.clip, undefined, 'a box with no width is no clip');
    assert.equal(f.clip, null, 'nothing is left set on the frame');
  });

  test('clipped and unclipped plays never share a run, and a clip can be changed or taken away while it plays', () => {
    const vfx = createVfx({ theme: neon, effects: [both], unit: 1 });
    vfx.play(both, { seed: 1 });
    const h = vfx.play(both, { seed: 1, clip: { circle: [0, 0, 2] } });
    vfx.update(0.25);
    assert.deepEqual(vfx.frame().items.map((i) => i.clip?.hx), [undefined, undefined, 2, 2]);
    h.style({ clip: { circle: [0, 0, 3] } });
    assert.deepEqual(vfx.frame().items.map((i) => i.clip?.hx), [undefined, undefined, 3, 3]);
    h.style({ clip: null });
    assert.deepEqual(vfx.frame().items.map((i) => i.clip), [undefined, undefined, undefined, undefined].slice(0, vfx.frame().items.length));
    for (const item of vfx.frame().items) assert.equal(item.clip, undefined);
  });
});

describe('following something', () => {
  test('the effect moves to where its follow callback says, each time the clock advances', () => {
    let where: readonly [number, number] | null = [1, 2];
    const { vfx, warnings } = start(mover, { follow: () => where });
    vfx.update(0.25);
    let m = one(vfx.frame());
    near(m.x, 1.25, 'at the thing, plus its own motion'); near(m.y, 2, 'y');
    where = [5, 6];
    vfx.update(0.25);
    m = one(vfx.frame());
    near(m.x, 5.5, 'it moved with it'); near(m.y, 6, 'y');
    where = null;
    vfx.update(0.25);
    near(one(vfx.frame()).y, 6, 'null leaves it where it is');
    assert.equal(warnings.length, 0);
  });

  test('a follow callback that throws is dropped with one warning, and the effect plays on', () => {
    let calls = 0;
    const { vfx, warnings } = start(mover, { x: 3, follow: () => { calls += 1; throw new Error('gone'); } });
    vfx.update(0.25);
    vfx.update(0.25);
    assert.equal(calls, 1);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? '', /follow callback of "aura.probe" threw and is not called again: gone/);
    near(one(vfx.frame()).x, 3.5, 'still where it was played');
  });
});

describe('the game\'s own audio', () => {
  const noisy = probe((fx) => {
    fx.sound('hit');
    fx.sound('whoosh', { loop: true, volume: 0.5 });
    fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 0.2, color: 'primary', speed: 0 });
  }, { timing: 'sustained' });

  test('an asset is sent with the sound, a callback is called in its place, false sends nothing', () => {
    const sent: SoundEvent[] = [];
    const mine: SoundEvent[] = [];
    const clang = { url: '/sfx/clang.ogg', volume: 0.5 };
    const { vfx } = start(noisy, { hold: Infinity, sounds: { hit: clang, whoosh: (e) => mine.push(e) } }, { on: { sound: (e) => sent.push(e) } });
    vfx.update(0.1);
    assert.equal(sent.length, 1);
    assert.equal(sent[0]?.name, 'hit');
    assert.equal(sent[0]?.asset, clang);
    near(sent[0]?.volume ?? 0, 0.5, 'the asset\'s own loudness multiplies the effect\'s');
    assert.equal(mine.length, 1, 'the callback got the other sound');
    assert.equal(mine[0]?.name, 'whoosh');
    assert.equal(mine[0]?.loop, true);
    near(mine[0]?.volume ?? 0, 0.5, 'with the loudness the effect asks for');
    const none: SoundEvent[] = [];
    const quiet = start(noisy, { hold: Infinity, sounds: { hit: false, whoosh: 'zap' } }, { on: { sound: (e) => none.push(e) } });
    quiet.vfx.update(0.1);
    assert.deepEqual(none.map((e) => [e.name, e.asset]), [['zap', undefined]]);
  });

  test('a callback needs no sound host, its loop is ended like any other, and one that throws only warns', () => {
    const stopped: number[] = [];
    const got: string[] = [];
    const { vfx, handle, warnings } = start(noisy, { hold: Infinity, sounds: { whoosh: (e) => got.push(e.name), hit: () => { throw new Error('no audio'); } } }, { on: { soundStop: (id) => stopped.push(id) } });
    vfx.update(0.1);
    assert.deepEqual(got, ['whoosh']);
    assert.match(warnings[0] ?? '', /sound callback for "hit" of "aura.probe" threw: no audio/);
    handle.stop();
    assert.deepEqual(stopped, [handle.id], 'the game is told to end its own looping sound');
    assert.equal(mergeStyles([{ sounds: { hit: { volume: 2 } as never } }]).sounds, null, 'an asset with neither url nor buffer is not one');
  });
});

describe('chains and groups', () => {
  const first = probe((fx) => { fx.signal('go', 0.5); fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }); }, { id: 'aura.first', duration: 1 });
  const second = probe((fx) => fx.sprites({ sprite: 'square', count: 1, life: 1, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }), { id: 'aura.second', duration: 1 });
  const third = probe((fx) => fx.sprites({ sprite: 'star', count: 1, life: 1, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }), { id: 'aura.third', duration: 1 });
  const disc = MARK_SHAPES.indexOf('disc'); const square = MARK_SHAPES.indexOf('square'); const star = MARK_SHAPES.indexOf('star');
  function player(on: VfxOptions['on'] = {}) {
    const warnings: string[] = [];
    const vfx = createVfx({ theme: neon, effects: [first, second, third], unit: 1, seed: 7, on: { warn: (m) => warnings.push(m), ...on } });
    return { vfx, warnings };
  }
  const shapes = (f: Frame): number[] => marksOf(f).map((m) => m.shape);

  test('sequence plays each step when the one before has finished, under the shared style', () => {
    const { vfx } = player();
    let ended = 0;
    const chain = vfx.sequence([{ effect: 'aura.first' }, { effect: 'aura.second', scale: 1.5 }, { effect: 'aura.third' }], { x: 5, y: 1, scale: 2, colors: '#00ff00', onEnd: () => { ended += 1; } });
    vfx.update(0.5);
    assert.deepEqual(shapes(vfx.frame()), [disc]);
    let m = one(vfx.frame());
    near(m.x, 5, 'at the shared place'); near(m.wide, 0.4, 'at the shared scale'); near(m.g, 1, 'in the shared colour');
    vfx.update(0.75);
    assert.deepEqual(shapes(vfx.frame()), [square], 'the first ended and the second began');
    m = one(vfx.frame());
    near(m.wide, 0.2 * 2 * 1.5, 'its own scale multiplies the shared one'); near(m.x, 5, 'at the same place');
    assert.equal(chain.alive, true);
    vfx.update(1.0);
    assert.deepEqual(shapes(vfx.frame()), [star]);
    assert.equal(ended, 0);
    vfx.update(1.25);
    assert.equal(ended, 1, 'the shared onEnd is called once, after the last step');
    assert.equal(chain.alive, false);
    assert.equal(vfx.active, 0);
  });

  test('a step can start a number of seconds after the one before started, or on a signal it sends', () => {
    const timed = player();
    timed.vfx.sequence([{ effect: 'aura.first' }, { effect: 'aura.second', after: 0.25 }, { effect: 'aura.third', after: 0.25 }]);
    timed.vfx.update(0.2);
    assert.deepEqual(shapes(timed.vfx.frame()), [disc]);
    timed.vfx.update(0.1);
    assert.deepEqual(shapes(timed.vfx.frame()), [disc, square], 'a quarter second after the first started');
    timed.vfx.update(0.25);
    assert.deepEqual(shapes(timed.vfx.frame()), [disc, square, star], 'and the third a quarter second after the second');
    const cued = player();
    cued.vfx.sequence([{ effect: 'aura.first' }, { effect: 'aura.second', after: 'go' }]);
    cued.vfx.update(0.4);
    assert.deepEqual(shapes(cued.vfx.frame()), [disc]);
    cued.vfx.update(0.2);
    cued.vfx.update(0.1);
    assert.deepEqual(shapes(cued.vfx.frame()), [disc, square], 'the first sent its signal at 0.5 s');
    const missed = player();
    missed.vfx.sequence([{ effect: 'aura.second' }, { effect: 'aura.third', after: 'never' }]);
    missed.vfx.update(1.1);
    missed.vfx.update(0.1);
    assert.deepEqual(shapes(missed.vfx.frame()), [star], 'a signal that never comes: the step still hands on when it ends');
  });

  test('one handle restyles, moves and stops the chain, the steps to come included', () => {
    const { vfx, warnings } = player();
    const chain = vfx.sequence([{ effect: 'aura.first' }, { effect: 'no.such' }, { effect: 'aura.second' }, { effect: 'aura.third' }]);
    vfx.update(0.5);
    chain.style({ colors: '#ff0000', parts: {} });
    chain.moveTo(8, 9);
    let m = one(vfx.frame());
    near(m.r, 1, 'the step playing is restyled'); near(m.x, 8, 'and moved');
    vfx.update(0.75);
    m = one(vfx.frame());
    assert.equal(m.shape, square, 'the step that could not be played was passed over');
    near(m.r, 1, 'a later step starts with what the chain was told'); near(m.x, 8, 'where it was moved to'); near(m.y, 9, 'y');
    assert.match(warnings[0] ?? '', /effect "no.such" is not in the effects/);
    chain.stop();
    vfx.update(1.5);
    assert.equal(vfx.active, 0, 'the third step never started');
    assert.equal(chain.alive, false);
  });

  test('compose plays every step at once as one group', () => {
    const { vfx } = player();
    let ended = 0;
    const group = vfx.compose([{ effect: 'aura.first' }, { effect: 'aura.second', x: 3, colors: '#0000ff' }, { event: 'hit.light', delay: 0.5 }], { x: 1, colors: '#ff0000', onEnd: () => { ended += 1; } });
    vfx.update(0.25);
    const m = marksOf(vfx.frame());
    assert.deepEqual(m.map((k) => k.shape), [disc, square], 'the third waits out its own delay');
    near(m[0]?.x ?? 0, 1, 'the shared place'); near(m[1]?.x ?? 0, 3, 'unless the step has its own');
    near(m[0]?.r ?? 0, 1, 'the shared colour'); near(m[1]?.b ?? 0, 1, 'unless the step has its own');
    assert.equal(vfx.active, 3);
    group.style({ opacity: 0.5 });
    for (const k of marksOf(vfx.frame())) near(k.a, 0.5, 'restyled together');
    vfx.update(1.0);
    assert.equal(ended, 0, 'the delayed one is still playing');
    vfx.update(0.5);
    assert.equal(ended, 1);
    const again = vfx.compose([{ effect: 'aura.first' }, { effect: 'aura.second' }]);
    vfx.update(0.1);
    again.kill();
    vfx.update(0.1);
    assert.equal(vfx.active, 0);
    assert.equal(again.alive, false);
  });

  test('the helpers work with anything that plays effects, and a play can share a style by itself', () => {
    const { vfx } = player();
    const played: string[] = [];
    const host = { play: (e: string | EffectDef, o?: PlayOptions) => { played.push(typeof e === 'string' ? e : e.id); return vfx.play(e, o); }, cue: (e: string, o?: PlayOptions) => vfx.cue(e, o) };
    sequence(host, [{ effect: 'aura.first' }, { effect: second, after: 0.1 }]);
    compose(host, [{ effect: 'aura.third' }]);
    assert.deepEqual(played, ['aura.first', 'aura.second', 'aura.third']);
    const solo = player();
    solo.vfx.play('aura.first', { shared: { scale: 2, colors: '#ff0000' }, colors: '#00ff00', scale: 1.5 });
    solo.vfx.update(0.25);
    const m = one(solo.vfx.frame());
    near(m.wide, 0.2 * 3, 'numbers multiply with the shared style'); near(m.g, 1, 'the play\'s own colour wins'); near(m.r, 0, 'over the shared one');
  });
});

describe('what the game asked for stands, whatever an effect\'s own code writes', () => {
  test('a blend is kept when `each` writes the share of added light', () => {
    const cooling = probe((fx) => fx.sprites({ sprite: 'disc', count: 3, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, glow: 1, name: 'puffs', each: (p) => { p.glow = 0.25; } }));
    for (const m of marksOf(at(cooling, 0.5))) assert.equal(m.add, 0.25, 'with no blend asked for, the effect\'s own stands');
    for (const m of marksOf(at(cooling, 0.5, { blend: 'add' }))) assert.equal(m.add, 1);
    for (const m of marksOf(at(cooling, 0.5, { blend: 'normal' }))) assert.equal(m.add, 0);
    for (const m of marksOf(at(cooling, 0.5, { parts: { puffs: { blend: 'add' } } }))) assert.equal(m.add, 1, 'a part\'s own blend too');
  });

  test('a floor is kept when `each` moves the particle, and under a wobble; one that started below is left alone', () => {
    const sinking = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 4, size: 0.1, color: 'primary', alphaOver: 1, speed: 0, each: (p) => { p.y = -2 * p.age; } }));
    near(one(at(sinking, 1.5)).y, -3, 'with no floor it goes where its code puts it');
    near(one(at(sinking, 0.25, { floor: { y: -1 } })).y, -0.5, 'above the floor it is left alone');
    near(one(at(sinking, 1.5, { floor: { y: -1 } })).y, -1, 'it stops at the floor');
    const below = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 4, size: 0.1, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'point', at: [0, -2] }, each: (p) => { p.y -= p.age; } }));
    near(one(at(below, 1, { floor: { y: -1 } })).y, -3, 'let go under the floor, it flies as if there were none');
    const shaky = probe((fx) => fx.sprites({ sprite: 'disc', count: 6, life: 4, size: 0.1, color: 'primary', alphaOver: 1, speed: [0, 1], gravity: 10, wobble: { amp: 1, freq: 3 } }));
    const { vfx } = start(shaky, { floor: { y: -1, bounce: 0 } });
    for (let i = 0; i < 120; i += 1) {
      vfx.update(1 / 60);
      for (const m of marksOf(vfx.frame())) assert.ok(m.y >= -1 - 1e-5, `at step ${i} one is at ${m.y}`);
    }
  });
});

describe('a list of colours is laid on the roles that are painted', () => {
  /** One still particle per role named, side by side, so each mark shows one role's colour. */
  const painting = (roles: readonly Role[], name = 'dots') => probe((fx) => roles.forEach((role, i) => fx.sprites({ name, sprite: 'disc', count: 1, life: 2, size: 0.2, color: role, alphaOver: 1, speed: 0, from: { shape: 'point', at: [i, 0] } })));
  const seen = (def: EffectDef, o: PlayOptions): string[] => marksOf(at(def, 0.5, o)).map((m) => [m.r, m.g, m.b].map((v) => Math.round(v)).join(''));
  const rgb = ['#ff0000', '#00ff00', '#0000ff'];

  test('no colour of a list lands on a role nothing draws', () => {
    assert.deepEqual(seen(painting(['primary', 'secondary', 'accent']), { colors: rgb }), ['100', '010', '001'], 'all three painted: main, second, highlight, as ever');
    assert.deepEqual(seen(painting(['primary', 'secondary', 'core']), { colors: rgb }), ['100', '010', '001'], 'no highlight painted: the third colour is the hot core');
    assert.deepEqual(seen(painting(['primary', 'core']), { colors: rgb }), ['100', '010'], 'two roles painted: the first two colours');
    assert.deepEqual(seen(painting(['gold', 'accent']), { colors: rgb }), ['100', '010'], 'any main role takes the first colour');
    assert.deepEqual(seen(painting(['accent', 'core']), { colors: rgb }), ['100', '010'], 'no main role painted: the first colour goes to the first role that is');
    assert.deepEqual(seen(painting(['accent', 'core']), { colors: '#ff0000' })[0], '100', 'so one colour is seen as itself there, not as its companion');
    assert.deepEqual(seen(painting(['primary', 'core', 'dark']), { colors: rgb })[2], seen(painting(['primary', 'core', 'dark']), {})[2], 'smoke keeps the theme\'s colour');
  });

  test('a part\'s own list is laid on what that part paints, and a game-wide list on what each effect paints', () => {
    const two = probe((fx) => {
      fx.sprites({ name: 'near', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
      fx.sprites({ name: 'near', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 });
      fx.sprites({ name: 'far', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'accent', alphaOver: 1, speed: 0 });
    });
    const plain = seen(two, {});
    assert.deepEqual(seen(two, { parts: { far: { colors: rgb } } }), [plain[0], plain[1], '100'], 'the part paints one role: it takes the first colour');
    assert.deepEqual(seen(two, { parts: { near: { colors: ['#00ff00'] } } })[0], '010');
    assert.deepEqual(seen(two, { colors: rgb }), ['100', '001', '010'], 'the whole effect paints main, highlight and core: second colour to the highlight, third to the core');
    const { vfx } = start(two, {}, { styles: { '*': { colors: rgb } } });
    vfx.setTime(0.5);
    assert.deepEqual(marksOf(vfx.frame()).map((m) => [m.r, m.g, m.b].map((v) => Math.round(v)).join('')), ['100', '001', '010']);
  });

  test('when the roles cannot be told the usual order stands: a paint that is code, or a sim', () => {
    const coded = probe((fx) => {
      fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: () => [0.5, 0.5, 0.5], alphaOver: 1, speed: 0 });
      fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'core', alphaOver: 1, speed: 0 });
    });
    assert.notEqual(seen(coded, { colors: rgb })[1], '010', 'the core is not given the second colour');
    assert.deepEqual(slotsOf(new Set<Role>(['gold', 'core', 'dark', 'ink'])), ['primary', 'core']);
    assert.equal(slotsOf(new Set<Role>(['dark'])), undefined);
    assert.equal(slotsOf(null), undefined);
    assert.deepEqual(recolour(neon_rgb(), rgb, false, ['accent', 'core']).accent, [1, 0, 0]);
    assert.deepEqual(recolour(neon_rgb(), rgb).accent, [0, 0, 1], 'with no slots given: main, secondary, accent, core');
  });
});

describe('an effect can ask whether it was recoloured', () => {
  test('true for colours given to the play or to the named part, at any level; never for a tone or a bright theme', () => {
    const seen: Record<string, boolean> = {};
    const asks = probe((fx) => {
      seen.play = fx.recoloured(); seen.cover = fx.recoloured('cover'); seen.rim = fx.recoloured('rim'); seen.look = fx.look.recoloured === true;
      fx.sprites({ name: 'cover', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
    });
    const ask = (o: PlayOptions, sys: Partial<VfxOptions> = {}) => { start(asks, o, sys); return { ...seen }; };
    assert.deepEqual(ask({}), { play: false, cover: false, rim: false, look: false });
    assert.deepEqual(ask({ brightness: 3, hue: 90, saturation: 0 }), { play: false, cover: false, rim: false, look: false }, 'a tone is no recolour');
    assert.deepEqual(ask({ colors: '#ff0000' }), { play: true, cover: true, rim: true, look: true });
    assert.deepEqual(ask({ colors: { primary: '#ff0000' } }), { play: false, cover: false, rim: false, look: false }, 'exact roles set those roles and are no recolour');
    assert.deepEqual(ask({ colors: [{ at: 0, color: '#ff0000' }, { at: 1, color: '#0000ff' }] }), { play: true, cover: true, rim: true, look: true }, 'colour stops are one');
    assert.deepEqual(ask({ parts: { cover: { colors: '#ff0000' } } }), { play: false, cover: true, rim: false, look: false });
    assert.deepEqual(ask({ parts: { cover: { colors: { primary: '#ff0000' } } } }), { play: false, cover: false, rim: false, look: false }, 'nor for a part');
    assert.deepEqual(ask({ colors: { gold: '#ff0000' } }, { styles: { '*': { colors: '#00ff00' } } }), { play: true, cover: true, rim: true, look: true }, 'a recolour under exact roles still is one');
    assert.deepEqual(ask({}, { styles: { '*': { colors: ['#ff0000', '#00ff00'] } } }), { play: true, cover: true, rim: true, look: true }, 'for the whole game too');
    assert.deepEqual(ask({}, { theme: { ...neon, roles: { ...neon.roles, gold: neon.roles.primary } } }), { play: false, cover: false, rim: false, look: false }, 'a theme whose colours happen to match is not one');
  });

  test('and whether a part was given colours of its own, whatever the play as a whole was given', () => {
    let seen: boolean[] = [];
    const asks = probe((fx) => {
      seen = [fx.recoloured('cover', true), fx.recoloured('rim', true), fx.recoloured(undefined, true)];
      fx.sprites({ name: 'cover', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
    });
    const ask = (o: PlayOptions, sys: Partial<VfxOptions> = {}) => { start(asks, o, sys); return [...seen]; };
    assert.deepEqual(ask({}), [false, false, false]);
    assert.deepEqual(ask({ colors: '#ff0000' }), [false, false, false], 'the play\'s colours are not the part\'s own');
    assert.deepEqual(ask({ parts: { cover: { colors: '#00ff00' } } }), [true, false, false]);
    assert.deepEqual(ask({ colors: ['#ff0000', '#0000ff'], parts: { cover: { colors: '#00ff00' } } }), [true, false, false], 'on top of a recolour of the whole play');
    assert.deepEqual(ask({ parts: { cover: { colors: ['#00ff00', '#0000ff'] } } }, { styles: { '*': { colors: '#ff0000' } } }), [true, false, false], 'on top of the whole game\'s');
    assert.deepEqual(ask({ colors: '#ff0000', parts: { cover: { colors: { primary: '#00ff00' } } } }), [false, false, false], 'exact roles for a part are no recolour of it');
  });
});

describe('a list of colours and an effect that paints other roles once it is recoloured', () => {
  test('the list is laid on the roles the effect paints when recoloured, so each colour is seen', () => {
    // Gold by default: a role of fixed meaning. Recoloured, it paints main, second and accent instead.
    const coin = probe((fx) => {
      const re = fx.recoloured();
      fx.sprites({ name: 'a', sprite: 'disc', count: 1, life: 2, size: 0.2, color: re ? 'primary' : 'gold', alphaOver: 1, speed: 0 });
      fx.sprites({ name: 'b', sprite: 'disc', count: 1, life: 2, size: 0.2, color: re ? 'secondary' : 'gold', alphaOver: 1, speed: 0, from: { shape: 'point', at: [1, 0] } });
      fx.sprites({ name: 'c', sprite: 'disc', count: 1, life: 2, size: 0.2, color: re ? 'accent' : 'gold', alphaOver: 1, speed: 0, from: { shape: 'point', at: [2, 0] } });
    });
    const marks = marksOf(at(coin, 0.5, { colors: ['#ff0000', '#00ff00', '#0000ff'], glow: 0 }));
    assert.equal(marks.length, 3);
    const rgb = marks.map((m) => [Math.round(m.r), Math.round(m.g), Math.round(m.b)]);
    assert.deepEqual(rgb, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 'first, second and third colour, one each');
  });
});

describe('a take by number', () => {
  /** One still particle whose x is the parameter `amount` (declared 0..4, default 1). */
  const variants: Record<string, Variant> = { far: { about: 'As far out as it goes.', params: { amount: 4 } } };
  const dial = probe((fx) => fx.sprites({ sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0, from: { shape: 'point', at: [fx.p.amount ?? 1, 0] } }), { variants });
  const x = (o: PlayOptions, sys: Partial<VfxOptions> = {}): number => one(at(dial, 0.5, o, sys)).x;

  test('the same number gives the same take, another number another, always inside the declared range', () => {
    near(x({}), 1, 'as declared');
    assert.equal(x({ vary: 7 }), x({ vary: 7 }));
    const seen = new Set<number>();
    for (let seed = 0; seed < 40; seed += 1) {
      const full = x({ vary: { seed, amount: 1 } });
      assert.ok(full >= 0 && full <= 4, `take ${seed} is at ${full}`);
      seen.add(Math.round(full * 1000));
      near(x({ vary: { seed, amount: 0 } }), 1, 'amount 0 is the effect as declared');
      near(x({ vary: seed }), (1 + full) / 2, 'a bare number goes half way', 1e-4);
      near(x({ vary: { seed, amount: 9 } }), full, 'amount is held to 1', 1e-4);
    }
    assert.ok(seen.size >= 38, `40 numbers gave ${seen.size} different takes`);
    const { warnings } = start(dial, { vary: 7 });
    assert.deepEqual(warnings, []);
  });

  test('a parameter given by name still wins, and a variant under it is where the take starts from', () => {
    near(x({ vary: { seed: 7, amount: 1 }, params: { amount: 3 } }), 3, 'named beside it');
    near(x({ params: { amount: 3 } }, { styles: { '*': { vary: { seed: 7, amount: 1 } } } }), 3, 'named nearer than it');
    assert.equal(x({}, { styles: { 'aura.probe': { vary: { seed: 7, amount: 1 } } } }), x({ vary: { seed: 7, amount: 1 } }), 'a take for the whole game');
    near(x({ variant: 'far', vary: { seed: 7, amount: 0 } }), 4, 'no way from the variant');
    near(x({ variant: 'far', vary: { seed: 7, amount: 0.5 } }), (4 + x({ vary: { seed: 7, amount: 1 } })) / 2, 'half way from the variant', 1e-4);
    near(x({ vary: Number.NaN }), 1, 'a number that is none is no take');
  });

  test('a take can be changed while the effect plays', () => {
    const { vfx, handle } = start(dial, { vary: 3 });
    vfx.update(0.5);
    handle.style({ vary: 9 });
    assert.equal(one(vfx.frame()).x, x({ vary: 9 }));
  });
});

describe('combos', () => {
  const still = (id: string, sprite: 'disc' | 'square' | 'star') => probe((fx) => fx.sprites({ sprite, count: 1, life: 1, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 }), { id, duration: 1 });
  const first = still('aura.first', 'disc'); const second = still('aura.second', 'square'); const third = still('aura.third', 'star');
  const disc = MARK_SHAPES.indexOf('disc'); const square = MARK_SHAPES.indexOf('square'); const star = MARK_SHAPES.indexOf('star');
  function player(more: Partial<VfxOptions> = {}) {
    const warnings: string[] = [];
    const vfx = createVfx({
      theme: neon, effects: [first, second, third], unit: 1, seed: 7, on: { warn: (m) => warnings.push(m) },
      combos: {
        'aura.both': { steps: [{ effect: 'aura.first' }, { effect: 'aura.second', x: 1 }], style: { scale: 2 } },
        'aura.chain': { chain: true, steps: [{ effect: 'aura.first' }, { effect: 'aura.second' }] },
        'aura.all': { steps: [{ effect: 'aura.both' }, { effect: 'aura.third', scale: 0.5 }] },
        'aura.self': { steps: [{ effect: 'aura.self' }] },
        'aura.again': { chain: true, steps: [{ effect: 'aura.second' }, { effect: 'aura.again' }] },
        'aura.round': { steps: [{ event: 'go.round' }, { effect: 'aura.third' }] },
        'aura.twice': { chain: true, steps: [{ effect: 'aura.both' }, { effect: 'aura.both' }] },
        'aura.first': { steps: [{ effect: 'aura.third' }] },
      },
      events: { 'boss.death': { effect: 'aura.both', scale: 1.5 }, 'go.round': { effect: 'aura.round' } },
      ...more,
    });
    return { vfx, warnings };
  }
  const shapes = (f: Frame): number[] => marksOf(f).map((m) => m.shape).sort((a, b) => a - b);

  test('a combo plays by name like one effect: its steps together, under its style, with the play\'s options over it', () => {
    const { vfx, warnings } = player();
    assert.equal(vfx.has('aura.both'), true);
    assert.equal(vfx.has('aura.none'), false);
    let ended = 0;
    const h = vfx.play('aura.both', { x: 5, colors: '#00ff00', onEnd: () => { ended += 1; } });
    vfx.update(0.5);
    const marks = marksOf(vfx.frame());
    assert.deepEqual(shapes(vfx.frame()), [disc, square].sort((a, b) => a - b));
    for (const m of marks) { near(m.wide, 0.4, 'the combo\'s scale'); near(m.g, 1, 'the play\'s colour'); }
    near(marks.find((m) => m.shape === disc)?.x ?? NaN, 5, 'where the play is');
    near(marks.find((m) => m.shape === square)?.x ?? NaN, 1, 'a step\'s own place wins');
    assert.equal(h.alive, true);
    vfx.update(1.25);
    assert.equal(ended, 1, 'onEnd once, when the last of them has finished');
    assert.equal(h.alive, false);
    assert.deepEqual(warnings, []);
  });

  test('a game event can be bound to a combo, and the game can style it by its name', () => {
    const { vfx } = player({ styles: { 'aura.both': { opacity: 0.5 } } });
    vfx.cue('boss.death', { x: 2 });
    vfx.update(0.5);
    const marks = marksOf(vfx.frame());
    assert.equal(marks.length, 2);
    for (const m of marks) { near(m.wide, 0.2 * 2 * 1.5, 'the binding\'s scale times the combo\'s'); near(m.a, 0.5, 'the game\'s style for the combo'); }
  });

  test('a chain plays its steps in turn; a combo can hold another; one handle stops them all', () => {
    const { vfx } = player();
    vfx.play('aura.chain');
    vfx.update(0.5);
    assert.deepEqual(shapes(vfx.frame()), [disc]);
    vfx.update(1.25);
    assert.deepEqual(shapes(vfx.frame()), [square]);
    vfx.clear();
    const all = vfx.play('aura.all', { scale: 3 });
    vfx.update(0.5);
    const marks = marksOf(vfx.frame());
    assert.deepEqual(shapes(vfx.frame()), [disc, square, star].sort((a, b) => a - b));
    near(marks.find((m) => m.shape === star)?.wide ?? NaN, 0.2 * 3 * 0.5, 'the outer play\'s scale times the step\'s');
    near(marks.find((m) => m.shape === disc)?.wide ?? NaN, 0.2 * 3 * 2, 'and it reaches the steps of the combo inside, times that combo\'s own');
    all.kill();
    vfx.update(0.01);
    assert.equal(vfx.active, 0, 'the combo inside was killed with it');
  });

  test('clear() ends a chain that is waiting for its next step, whether it was started by name or with sequence', () => {
    const { vfx } = player();
    const named = vfx.play('aura.chain');
    const made = vfx.sequence([{ effect: 'aura.first' }, { effect: 'aura.second' }]);
    vfx.update(0.1);
    vfx.clear();
    assert.equal(named.alive, false);
    assert.equal(made.alive, false);
    for (let i = 0; i < 180; i += 1) vfx.update(1 / 60);
    assert.equal(vfx.active, 0, 'and no later step starts');
  });

  test('an effect keeps its name over a combo of the same name, and a combo that plays itself warns and is not played', () => {
    const { vfx, warnings } = player();
    vfx.play('aura.first');
    vfx.update(0.5);
    assert.deepEqual(shapes(vfx.frame()), [disc]);
    vfx.clear();
    const h = vfx.play('aura.self');
    assert.equal(h.alive, false);
    assert.equal(vfx.active, 0);
    assert.deepEqual(warnings, ['OpenVFX: combo "aura.self" plays itself. Not played.']);
  });

  test('a chain that names itself, or comes back to itself through a game event, plays once and is then refused', () => {
    const { vfx, warnings } = player();
    const again = vfx.play('aura.again');
    vfx.update(0.5);
    assert.deepEqual(shapes(vfx.frame()), [square], 'its first step plays');
    for (let i = 0; i < 300; i += 1) vfx.update(1 / 60);
    assert.equal(vfx.active, 0, 'and it does not start itself again');
    assert.equal(again.alive, false);
    assert.deepEqual(warnings, ['OpenVFX: combo "aura.again" plays itself. Not played.']);
    vfx.play('aura.round');
    vfx.update(0.5);
    assert.deepEqual(shapes(vfx.frame()), [star], 'the step that is not the combo itself still plays, once');
    assert.equal(warnings.length, 2);
    vfx.clear();
    vfx.play('aura.twice');
    vfx.update(0.5);
    assert.equal(marksOf(vfx.frame()).length, 2);
    vfx.update(1.25);
    assert.equal(marksOf(vfx.frame()).length, 2, 'the same combo twice in a row is no loop');
    assert.equal(warnings.length, 2);
  });
});
