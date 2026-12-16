// The keyword fields of an effect (EffectDef.kind, objects, aliases) and the play option objects: false, played in
// the core without a browser. A fixture effect draws an object part (the lantern it happens to) and its own matter
// (the glow and the motes); with objects: false the frame holds exactly what switching the lantern off by name holds.
//   node --test core/keywords.test.ts
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';
import { defineEffect, effectProblems, effectsById } from './define.ts';
import { describeEffect, programsOf } from './describe.ts';
import type { Frame } from './frame.ts';
import { createVfx } from './player.ts';
import type { VfxPlayer } from './player.ts';
import { keepsSims, objectsOff, objectsWanted } from './resolve.ts';
import type { EffectDef, PlayOptions, Styling, VfxOptions } from './types.ts';
import { disc, ring } from '../shapes/basic.ts';
import { neon } from '../themes/neon.ts';

const lantern = defineEffect({
  id: 'light.test-lantern', title: 'Test lantern', category: 'light', use: 'A lantern that glows, only for the keyword tests here.',
  find: { en: ['lantern', 'glow', 'test'], zh: ['灯笼', '测试'] }, events: [], timing: 'loop', duration: 1, release: 0.3, extent: 2,
  kind: 'glow', objects: ['lantern'], aliases: ['light.old-lantern', 'ambient.test-lantern'],
  params: { amount: { default: 6, min: 1, max: 12, about: 'Motes per second around the glow.' } },
  variants: {
    bare: { about: 'The glow alone, for a game that draws its own lantern.', objects: false },
    warm: { about: 'A warmer glow with the lantern kept.', hue: 20 },
  },
  build(fx) {
    fx.shape(ring, { name: 'lantern', size: 0.6, color: 'secondary', color2: 'core', p: { radius: 0.5, width: 0.1 } });
    fx.shape(disc, { name: 'glow', size: 1.6, color: 'primary', color2: 'core', alpha: 0.6, p: { radius: 0.8, hole: -0.1 } });
    fx.sprites({ name: 'motes', sprite: 'mote', rate: fx.p.amount, life: 1, speed: 0.4, size: 0.08, color: ['core', 'primary'] });
  },
});
const plain = defineEffect({ ...lantern, id: 'light.test-plain', kind: undefined, objects: undefined, aliases: undefined, variants: { a: { about: 'One variant.', hue: 10 } } });

/** A fingerprint of everything a frame draws. */
function digest(f: Frame): string {
  const h = createHash('sha1');
  h.update(Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 20 * 4));
  h.update(Buffer.from(f.verts.buffer, f.verts.byteOffset, f.vertCount * 12 * 4));
  for (const item of f.items) {
    if (item.kind === 'shape') h.update(`${item.def.name}:${[...item.pos, ...item.t, ...item.c].join(',')}`);
    else h.update(item.kind);
  }
  return h.digest('hex');
}

const player = (o: Partial<VfxOptions> = {}): VfxPlayer => createVfx({ theme: neon, effects: [lantern, plain], unit: 1, seed: 3, ...o });

/** Digests of one play at several moments. */
function played(o: PlayOptions, opts: Partial<VfxOptions> = {}, id = lantern.id, via: 'play' | 'cue' = 'play'): string[] {
  const vfx = player(opts);
  const h = via === 'play' ? vfx.play(id, { seed: 1, ...o }) : vfx.cue(id, { seed: 1, ...o });
  assert.ok(h.alive, 'it plays');
  return [0.1, 0.35, 0.8].map((t) => {
    vfx.setTime(t);
    return digest(vfx.frame());
  });
}

const shapeNames = (vfx: VfxPlayer): string[] => vfx.frame().items.flatMap((i) => (i.kind === 'shape' ? [i.def.name] : []));

describe('objects: false', () => {
  const full = played({});
  const lanternOff = played({ parts: { lantern: { off: true } } });

  test('leaves out exactly the object parts: the same frames as switching them off by name, and not the full frames', () => {
    assert.deepEqual(played({ objects: false }), lanternOff);
    assert.notDeepEqual(lanternOff, full, 'the lantern draws something');
    assert.deepEqual(played({ objects: true }), full, 'objects: true is the default');
    const vfx = player();
    vfx.play(lantern.id, { seed: 1, objects: false });
    vfx.setTime(0.3);
    assert.deepEqual(shapeNames(vfx), ['disc'], 'the glow is drawn, the lantern ring is not');
    assert.ok(vfx.frame().markCount > 0, 'and the motes');
  });

  test('works from every style a part can be switched off in: the game\'s, the effect\'s, a binding, a variant, a shared style', () => {
    assert.deepEqual(played({}, { styles: { '*': { objects: false } } }), lanternOff, "styles['*']");
    assert.deepEqual(played({}, { styles: { [lantern.id]: { objects: false } } }), lanternOff, 'styles by id');
    assert.deepEqual(played({}, { events: { 'test.glow': { effect: lantern.id, objects: false } } }, 'test.glow', 'cue'), lanternOff, 'a binding');
    assert.deepEqual(played({ variant: 'bare' }), lanternOff, 'a variant');
    assert.deepEqual(played({ shared: { objects: false } }), lanternOff, 'a shared style (sequence, compose)');
  });

  test('the nearest style wins, and a part style cannot bring an object back', () => {
    assert.deepEqual(played({ objects: true }, { styles: { '*': { objects: false } } }), full, 'the play says true over the game\'s false');
    assert.deepEqual(played({ objects: false, parts: { lantern: { off: false } } }), lanternOff, 'off: false does not override objects: false');
    assert.equal(objectsWanted([{ objects: false }, undefined, {}]), false);
    assert.equal(objectsWanted([{ objects: false }, { objects: true }]), true);
    assert.equal(objectsOff(plain, [{ objects: false }]), null, 'an effect that declares no objects draws as it is');
    assert.deepEqual(objectsOff(lantern, [{ objects: false }]), { parts: { lantern: { off: true } } });
  });

  test('an effect without objects plays the same with objects: false', () => {
    assert.deepEqual(played({ objects: false }, {}, plain.id), played({}, {}, plain.id));
  });

  test('handle.style switches the objects off and on while it plays, as a part switched off by name does', () => {
    const vfx = player();
    const h = vfx.play(lantern.id, { seed: 1 });
    vfx.update(0.2);
    h.style({ objects: false });
    vfx.update(0.1);
    assert.deepEqual(shapeNames(vfx), ['disc']);
    h.style({ objects: true });
    vfx.update(0.1);
    assert.deepEqual(shapeNames(vfx), ['ring', 'disc']);
    assert.equal(keepsSims({ objects: false }), false, 'a sim restarts, as for a part switched on or off');
  });

  test('is a known option: no warning for it, and its programs are still warmed', () => {
    const warned: string[] = [];
    const vfx = player({ on: { warn: (m) => warned.push(m) } });
    vfx.play(lantern.id, { objects: false });
    assert.deepEqual(warned, []);
    const programs = [...programsOf({ theme: neon, effects: [lantern], styles: { '*': { objects: false } } as Record<string, Styling> })];
    assert.ok(programs.length > 0);
  });
});

describe('aliases', () => {
  test('a former id plays the effect, through play, has, a binding, a combo step and the game\'s style for it', () => {
    const vfx = player();
    assert.equal(vfx.has('light.old-lantern'), true);
    assert.equal(vfx.has('light.never-was'), false);
    assert.deepEqual(played({}, {}, 'light.old-lantern'), played({}));
    assert.deepEqual(played({}, { events: { 'test.glow': { effect: 'light.old-lantern' } } }, 'test.glow', 'cue'), played({}));
    assert.deepEqual(played({}, { styles: { 'light.old-lantern': { objects: false } } }), played({ objects: false }), 'a style kept under the former id');
    const seq = player();
    seq.sequence([{ effect: 'ambient.test-lantern', seed: 1 }]);
    seq.setTime(0.35);
    assert.ok(seq.frame().items.length > 0, 'a combo step by former id plays');
  });

  test('a live id always wins over a former id, and a combo over a former id', () => {
    const shadow = defineEffect({
      ...plain, id: 'light.old-lantern',
      build(fx) {
        fx.shape(disc, { name: 'glow', size: 1, color: 'primary', p: { radius: 0.8, hole: -0.1 } });
      },
    });
    const vfx = createVfx({ theme: neon, effects: [lantern, shadow], unit: 1 });
    vfx.play('light.old-lantern', { seed: 1 });
    vfx.setTime(0.3);
    assert.deepEqual(shapeNames(vfx), ['disc'], 'the effect whose own id it is, not the one that had it before');
    const byId = effectsById([lantern, shadow]);
    assert.equal(byId.get('light.old-lantern'), shadow);
    assert.equal(byId.get('ambient.test-lantern'), lantern);
    const combo = createVfx({ theme: neon, effects: [lantern], unit: 1, combos: { 'light.old-lantern': { steps: [{ effect: plain }] } } });
    combo.play('light.old-lantern', { seed: 1 });
    assert.equal(combo.active, 1);
  });
});

describe('the definition', () => {
  test('kind, objects and aliases are optional and checked when given', () => {
    assert.deepEqual(effectProblems(plain), []);
    assert.deepEqual(effectProblems(lantern), []);
    const bad = (over: Partial<EffectDef>): string[] => effectProblems({ ...lantern, ...over } as EffectDef);
    assert.ok(bad({ kind: 'Glow Pool' }).some((p) => p.includes('kind')));
    assert.ok(bad({ objects: ['lantern', 'lantern'] }).some((p) => p.includes('objects')));
    assert.ok(bad({ objects: ['Lantern!'] }).some((p) => p.includes('objects')));
    assert.ok(bad({ aliases: [lantern.id] }).some((p) => p.includes('aliases')));
    assert.ok(bad({ aliases: ['not an id'] }).some((p) => p.includes('aliases')));
  });

  test('describeEffect records each shape\'s parameters as given, so the gate can read a disc\'s hole', () => {
    const layers = describeEffect(lantern, neon).layers;
    const glow = layers.find((u) => u.name === 'glow');
    assert.equal(glow?.p?.hole, -0.1);
    assert.equal(layers.find((u) => u.name === 'motes')?.p, undefined);
    assert.ok(!('p' in (layers.find((u) => u.name === 'motes') ?? {})), 'no empty key on layers without parameters');
  });
});
