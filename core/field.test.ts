import assert from 'node:assert/strict';
import test from 'node:test';
import { describeEffect, programsOf } from './describe.ts';
import { FIELD_ADD, FIELD_ALPHA, FIELD_FLOATS } from './field.ts';
import { Frame } from './frame.ts';
import type { FieldItem } from './frame.ts';
import { programKey } from './glsl.ts';
import { createVfx } from './player.ts';
import type { EffectDef, FieldSpec } from './types.ts';
import { neon } from '../themes/neon.ts';
import { pixel } from '../themes/pixel.ts';
import { CANVAS_FIELD_LIMIT, fieldMarks } from '../render/canvas2d/field.ts';

function effect(changes: Partial<FieldSpec> = {}): EffectDef {
  return {
    id: 'arcane.dust', category: 'arcane', title: 'Dust', use: 'Pull motes through a swirling cloud.',
    find: { en: ['dust', 'wind', 'cloud'], zh: ['尘', '风'] }, events: [], params: {}, extent: 5,
    timing: 'loop', duration: 2, release: 0.3, attack: 0,
    build(fx) {
      fx.field({ name: 'dust', count: 50000, life: 2, sprite: 'mote', size: 0.1,
        color: 'primary', alphaOver: 1, ...changes });
    },
  };
}
function field(frame: Frame): FieldItem {
  const item = frame.items[0];
  assert.ok(item?.kind === 'field');
  return item;
}

test('fields have their own program, use a constant-size packet and respect named parts', () => {
  const def = effect();
  const game = { theme: neon, effects: [def], unit: 1 };
  assert.deepEqual(describeEffect(def, neon).kinds, ['field']);
  assert.deepEqual(describeEffect(def, neon).parts, ['dust']);
  assert.deepEqual([...programsOf(game)].map(programKey), ['field']);
  const p = createVfx(game);
  const h = p.play(def.id, { seed: 31, density: 0.5, parts: { dust: { density: 0.5, colors: '#ff0000', size: 2, opacity: 0.5 } } });
  p.setTime(0.5);
  const f = p.frame(), item = field(f);
  assert.equal(item.count, 12500);
  assert.equal(item.data.length, FIELD_FLOATS);
  assert.equal(f.markCount, 0);
  const subset = new Frame();
  fieldMarks(item, subset);
  assert.equal(subset.markCount, CANVAS_FIELD_LIMIT);
  assert.deepEqual([...subset.marks.slice(12, 16)], [1, 0, 0, 0.5]);
  assert.ok(Math.abs(subset.marks[4]! - 0.2) < 1e-6);
  h.style({ parts: { dust: { off: true } } });
  assert.equal(p.frame().items.length, 0);
});

test('fields share particle and brightness limits, without cumulative fading', () => {
  const def = effect();
  const p = createVfx({ theme: neon, effects: [def], budget: { particles: 71, brightness: 2 } });
  p.play(def.id, { seed: 31 });
  p.play(def.id, { seed: 32 });
  p.setTime(0.5);
  for (let i = 0; i < 2; i++) {
    let count = 0, light = 0;
    for (const item of p.frame().items) {
      assert.equal(item.kind, 'field');
      count += item.count;
      light += item.count * item.data[FIELD_ALPHA]! * item.data[FIELD_ADD]!;
    }
    assert.equal(count, 71);
    assert.ok(Math.abs(light - 2) < 1e-5);
  }
});

test('field seek, seamless prewarm, changing seed and finite birth window', () => {
  const def = effect({ count: 128, emit: 2, flow: { strength: 1.3, scale: 0.8, scroll: 2 },
    speed: [0.3, 2], orbit: 1.5, from: { shape: 'ring', r: 2 }, pull: { to: [0, 0], over: u => u } });
  function draw(seed: number) {
    const p = createVfx({ theme: neon, effects: [def] });
    p.play(def.id, { seed });
    const subset = new Frame();
    return (t: number, seamless = false) => {
      p.setTime(t);
      fieldMarks(field(p.frame(undefined, seamless)), subset);
      return subset.marks.slice(0, subset.markCount * 20);
    };
  }
  const at = draw(129), early = at(0.5);
  assert.ok(early.length > 0 && early.length < 128 * 20);
  assert.notDeepEqual(at(1), early);
  assert.deepEqual(at(0.5), early);
  assert.notDeepEqual(draw(130)(0.5), early);
  assert.deepEqual(at(0.5, true), at(2.5, true));
  assert.equal(at(0.5, true).length, 128 * 20);
});

test('themed field marks fall to the play floor and keep sliding under wind', () => {
  const def = effect({ count: 1, gravity: 4 });
  const p = createVfx({ theme: pixel, effects: [def], unit: 1, gravity: 1 });
  p.play(def.id, { seed: 3, floor: { y: -0.3 }, wind: 1 });
  const scratch = new Frame();
  const x = (time: number) => {
    p.setTime(time);
    fieldMarks(field(p.frame()), scratch);
    assert.equal(scratch.marks[3], 3); // square, not neon glow
    assert.ok(Math.abs(scratch.marks[1]! + 0.3) < 1e-6);
    return scratch.marks[0]!;
  };
  assert.ok(x(1) < x(1.25));
});
