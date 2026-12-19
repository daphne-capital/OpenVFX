import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glow, screenTint } from '../shapes/basic.ts';
import { neon } from '../themes/index.ts';
import { defineEffect } from './define.ts';
import { createVfx } from './player.ts';
import type { Vfx } from './player.ts';
import { hash } from './rng.ts';
import type { EffectDef, Fx, PlayOptions, Timing, VfxOptions } from './types.ts';

function probe(build: (fx: Fx) => void, timing: Timing = 'once'): EffectDef {
  return defineEffect({
    id: 'aura.probe', title: 'Clock probe', category: 'aura', use: 'A small effect with a known clock and position.',
    find: { en: ['clock', 'probe', 'time'], zh: ['时间', '测试'] }, events: [], extent: 2, params: {},
    timing, duration: 1, attack: 0, release: 0.5, build,
  });
}

const dot = probe(fx => fx.shape(glow, { color: 'core', size: 1 }));
const make = (def: EffectDef, options: Partial<VfxOptions> = {}) => createVfx({ theme: neon, effects: [def], lights: true, ...options });
const positions = (p: Vfx) => p.frame().items.map(item => item.kind === 'shape' ? [...item.pos] : []);
const picture = (p: Vfx) => {
  const f = p.frame();
  return JSON.stringify([f.items, f.lights, [...f.marks.subarray(0, f.markCount * 20)], [...f.verts.subarray(0, f.vertCount * 12)]]);
};

test('reverse samples the forward picture before stepping the theme clock', () => {
  const def = probe(fx => {
    fx.motion(t => [t * 2, t]);
    fx.shape(glow, { name: 'pulse', color: 'core', size: u => 1 + u, at: 0.125, dur: 0.25, loop: true });
    fx.light({ color: 'accent', radius: 2, intensity: u => u });
  });
  const style: PlayOptions = { seed: 6, mirror: 'x', spin: 2, fps: 12, parts: { pulse: { delay: 0.1, speed: 2 } } };
  const a = make(def); const b = make(def);
  a.play(def, style);
  b.play(def, { ...style, reverse: true, delay: 0.125, speed: 2 });
  for (const t of [0, 0.125, 0.625, 0.875, 0.25]) {
    a.setTime(1 - t); b.setTime(0.125 + t / 2);
    assert.equal(picture(b), picture(a));
  }
});

test('reverse mirrors cues including covered, with silent seeks and a single end', () => {
  const def = probe(fx => {
    fx.sound('hit'); fx.feel({ at: 0.5, shake: 1 }); fx.signal('covered', 0.75);
  }, 'transition');
  const events: string[] = [];
  const p = make(def, { on: { sound: () => events.push('sound'), feel: () => events.push('feel') } });
  p.play(def, { reverse: true, speed: 2, delay: 0.125, onSignal: s => events.push(s), onEnd: () => events.push('end') });
  p.setTime(0.6); p.setTime(0.125);
  assert.deepEqual(events, []);
  p.update(0.125); assert.deepEqual(events, ['covered']);
  p.update(0.125); assert.deepEqual(events, ['covered', 'feel']);
  p.update(0.25); p.update(1); assert.deepEqual(events, ['covered', 'feel', 'sound', 'end']);
});

test('live reverse keeps elapsed time, offset and the external anchor', () => {
  const def = probe(fx => { fx.motion(t => [t, 0]); fx.shape(glow, { color: 'core', size: 1 }); });
  const p = make(def);
  const h = p.play(def, { offset: 0.125 });
  p.update(0.125); h.moveTo(7, 2);
  assert.deepEqual(positions(p), [[7.25, 2, 0]]);
  h.style({ reverse: true });
  assert.deepEqual(positions(p), [[7.75, 2, 0]]);
  h.style({ reverse: false });
  assert.deepEqual(positions(p), [[7.25, 2, 0]]);
  p.update(0.75); assert.equal(h.alive, false);
});

test('loop phase rewinds but hold, release and stop layers run forward', () => {
  const def = probe(fx => {
    fx.shape(glow, { size: u => 1 + u, color: 'core' });
    fx.shape(glow, { when: 'stop', at: 0.125, dur: 0.25, size: 1, color: 'primary' });
    fx.sound('hit', { when: 'stop' });
  }, 'loop');
  let stops = 0;
  const p = make(def, { on: { sound: () => stops++ } });
  const h = p.play(def, { reverse: true, hold: 1.25 });
  p.update(0.25);
  const first = p.frame().items[0];
  assert.equal(first?.kind === 'shape' && first.u[0], 1.75);
  p.update(1); assert.equal(stops, 1); assert.equal(p.frame().items.length, 1);
  p.update(0.25); assert.equal(p.frame().items.length, 2);
  p.update(0.25); assert.equal(h.alive, false);
});

test('sim and live indefinite modes stay forward and warn once', () => {
  for (const timing of ['once', 'sustained', 'reactive'] as const) {
    const def = probe(fx => {
      fx.shape(glow, { size: u => u + 1, color: 'core' });
      if (timing === 'once') fx.sim({ init: () => ({}), step() {}, draw() {} });
    }, timing);
    const warnings: string[] = [];
    const a = make(def); const b = make(def, { on: { warn: m => warnings.push(m) } });
    a.play(def, { repeat: 2 }); b.play(def, { reverse: true, repeat: 2 });
    a.setTime(0.25); b.setTime(0.25);
    assert.equal(picture(b), picture(a));
    assert.equal(warnings.length, 1); assert.match(warnings[0]!, /reverse is ignored/);
  }
});

test('the flash limiter counts reversed entrances even on a seek', () => {
  const def = probe(fx => {
    for (const at of [0, 0.25, 0.5, 0.75]) fx.post(screenTint, { at, dur: 0.125, flash: true, color: 'light', alpha: 0.8 });
  });
  const p = make(def); p.play(def, { reverse: true });
  const frames = [0.9375, 0.1875, 0.4375, 0.6875, 0.9375].map(t => { p.setTime(t); return p.frame().items.length; });
  assert.deepEqual(frames, [0, 1, 1, 1, 0]);
});

test('repeat takes the nearest style once per effect, including cue, shared and nested combo steps', () => {
  const def = { ...dot, variants: { pair: { about: 'Two reversed copies.', repeat: 2, reverse: true } } };
  const warnings: string[] = [];
  const p = make(def, {
    styles: { '*': { repeat: 2 }, [def.id]: { repeat: 3 } }, events: { pulse: { effect: def.id, repeat: 4 } },
    combos: { row: { steps: [{ effect: def.id }, { effect: def.id, repeat: 2 }] }, outer: { steps: [{ effect: 'row' }] } },
    on: { warn: m => warnings.push(m) },
  });
  p.play(def); assert.equal(p.active, 3); p.clear();
  p.cue('pulse'); assert.equal(p.active, 4); p.clear();
  p.cue('pulse', { shared: { repeat: 5 } }); assert.equal(p.active, 5); p.clear();
  p.cue('pulse', { repeat: 1 }); assert.equal(p.active, 1); p.clear();
  p.play(def, { variant: 'pair' }); assert.equal(p.active, 2); p.clear();
  p.play('outer', { repeat: 6 }); assert.equal(p.active, 8); p.clear();
  p.compose([{ event: 'pulse' }, { effect: def.id }], { repeat: 7 }); assert.equal(p.active, 14); p.clear();
  p.play(def, { repeat: 1000 }); assert.equal(p.active, 32);
  assert.deepEqual(warnings, []);
});

test('copy offsets survive moveTo and follow in host units with independent seeds', () => {
  const def = probe(fx => { fx.sound('hit'); fx.shape(glow, { color: 'core', size: 1 }); });
  const seeds: (number | undefined)[] = [];
  const p = make(def, { unit: 5, on: { sound: e => seeds.push(e.seed) } });
  let calls = 0;
  const h = p.play(def, { seed: 7, scale: 2, mirror: true, repeat: { count: 2, offset: [4, -3] }, follow: () => [++calls, 2] });
  h.moveTo(9, 8); assert.deepEqual(positions(p), [[9, 8, 0], [13, 5, 0]]);
  p.update(0.25); assert.deepEqual(positions(p), [[1, 2, 0], [5, -1, 0]]);
  assert.deepEqual(seeds.sort(), [7, hash(7, 1)].sort());
  h.style({ opacity: 0, repeat: 4 }); assert.equal(p.frame().items.length, 0); assert.equal(p.active, 2);
  h.kill(); assert.equal(h.alive, false);
});

test('repeat forwards aim, inputs and stop to every copy', () => {
  const values: number[] = [];
  const def = probe(fx => fx.shape(glow, { color: 'core', size: () => {
    values.push((fx.target?.[0] ?? 0) + fx.input('charge', 0)); return 1;
  } }), 'reactive');
  const p = make(def, { styles: { '*': { repeat: 2 } } });
  const h = p.play(def); h.set('charge', 3); h.aim(5, 0); p.update(0.25);
  values.length = 0; assert.equal(p.frame().items.length, 2);
  assert.ok(values.length >= 2 && values.every(n => n === 8));
  h.stop(); p.update(0.5); assert.equal(h.alive, false);
});

test('a chain waits for the last admitted copy and calls onEnd once', () => {
  let ends = 0; let rows = 0;
  const p = make(dot, { budget: { effects: 2 } });
  p.sequence([{ effect: dot, repeat: { count: 5, delay: 0.25 }, onEnd: () => rows++ }, { effect: dot }], { onEnd: () => ends++ });
  assert.equal(p.active, 2); p.update(1); assert.equal(rows, 0); assert.equal(p.active, 1);
  p.update(0.25); assert.equal(rows, 1); assert.equal(p.active, 1);
  p.update(1); assert.equal(ends, 1); assert.equal(p.active, 0);
});

test('seeking a live row restores a finished copy without a second completion', () => {
  const p = make(dot); let ends = 0;
  const h = p.play(dot, { repeat: { count: 2, delay: 0.5, offset: [4, 0] }, onEnd: () => ends++ });
  p.update(0.25); const early = picture(p);
  p.update(1); assert.deepEqual(positions(p), [[4, 0, 0]]);
  p.setTime(0.25); assert.equal(picture(p), early);
  p.update(1); assert.equal(ends, 0); assert.equal(h.alive, true);
  p.update(0.25); assert.equal(ends, 1); assert.equal(h.alive, false);
});

test('combined options seek, step and rewind to identical frames', () => {
  const def = probe(fx => {
    const size = fx.rand.next() + 1;
    fx.shape(glow, { size: u => size + u, color: 'core' }); fx.motion(t => [t, 0]);
  });
  const style: PlayOptions = { seed: 13, repeat: { count: 3, delay: 0.125, offset: [4, 0] }, reverse: true, vary: 5, mirror: 'x', speed: 2 };
  const a = make(def); const b = make(def); a.play(def, style); b.play(def, style);
  const records: [number, string][] = [];
  for (let i = 0; i < 7; i++) { a.update(0.0625); records.push([a.time, picture(a)]); }
  for (const [t, expected] of records.reverse()) { b.setTime(t); assert.equal(picture(b), expected); }
});
