// The list of shader programs a game's effects can need (programsOf in core/describe.ts) is what every host builds
// before the first play. If it misses a program, that program is built in the middle of a play and the frame stalls;
// if it changes from call to call, a warm-up cannot be relied on. These tests check the list in Node, with no
// browser: against what the core really draws, and against the list written down here. The same promise is checked
// in a real browser by tools/warm-check.mjs.
//   node --test core/warm.test.ts
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { EFFECTS } from '../effects/index.ts';
import { BINDINGS } from '../events/bindings.ts';
import { THEMES, neon } from '../themes/index.ts';
import { describeEffect, programsOf, warmList } from './describe.ts';
import type { ProgramSource } from './describe.ts';
import type { DrawItem } from './frame.ts';
import { programKey } from './glsl.ts';
import type { ProgramUse } from './glsl.ts';
import { createVfx } from './player.ts';
import type { EffectDef, PlayOptions, VfxOptions } from './types.ts';

/** The twelve effects the list below was written for. Effects added later are checked by the other tests. */
const TWELVE = [
  'explosion.blast', 'heal.aura', 'impact.hit-spark', 'lightning.strike', 'pickup.coin', 'portal.swirl',
  'projectile.bolt', 'shield.bubble', 'signature.gravity-of-sparks', 'slash.arc', 'transition.iris', 'weather.rain',
];
/** Their programs in the neon theme, and what the two themes with hard edges add. */
const NEON = [
  'marks', 'ribbon', 'shape:bolt', 'shape:burst', 'shape:disc', 'shape:glow', 'shape:heal-circle', 'shape:iris-cover',
  'shape:iris-rim', 'shape:portal-glow', 'shape:portal-well', 'shape:ring', 'shape:screen-tint', 'shape:shield-bubble', 'text',
];
const HARD_EDGED = ['shape:hull-line', 'shape:solid-ring'];

/**
 * Playing every effect in every theme, play and motion setting costs minutes per hundred effects and grows with the
 * library, so by default the plays below cover the twelve effects above and a fixed spread of the rest (every effect
 * at an even step through the sorted ids, the same every run); OPENVFX_ALL_EFFECTS=1 plays every effect.
 */
const SPREAD = 24;
const ALL_EFFECTS = process.env.OPENVFX_ALL_EFFECTS === '1';
const PLAYED: readonly EffectDef[] = (() => {
  if (ALL_EFFECTS) return EFFECTS;
  const sorted = [...EFFECTS].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const step = Math.max(1, Math.floor(sorted.length / SPREAD));
  return sorted.filter((def, i) => i % step === 0 || TWELVE.includes(def.id));
})();

const twelve = EFFECTS.filter((e) => TWELVE.includes(e.id));
const keys = (uses: Iterable<ProgramUse>): string[] => [...uses].map(programKey);
const cyclic = (d: EffectDef): boolean => d.timing === 'loop' || d.timing === 'sustained' || d.timing === 'reactive';
const themeOf = (id: string): VfxOptions['theme'] => {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`no theme "${id}"`);
  return t;
};

/** The key of the program a renderer draws one item of a frame with. */
function keyOf(item: DrawItem): string {
  // A volume is warmed through the ordinary shape that stands in for it.
  if (item.kind === 'volume') return keyOf(item.fallback);
  if (item.kind === 'shape') return programKey({ kind: 'shape', shape: item.def, blend: item.blend });
  return programKey({ kind: item.kind, blend: item.blend });
}

/** Play one effect from its start to its end in the core and collect the programs its frames ask a renderer for. */
function drawn(game: VfxOptions, def: EffectDef, play: PlayOptions): Set<string> {
  const vfx = createVfx({ unit: 1, flashSafe: false, ...game });
  const stopAt = cyclic(def) ? Math.max(def.duration * 2, 1.2) : undefined;
  vfx.play(def, { seed: 1, hold: stopAt, ...play });
  const out = new Set<string>();
  const end = (stopAt ?? def.duration) + (def.release ?? 0.3) + 0.2;
  for (let t = 0; t < end; t += 1 / 30) {
    vfx.update(1 / 30);
    for (const item of vfx.frame().items) out.add(keyOf(item));
  }
  return out;
}

describe('programKey (core/glsl.ts)', () => {
  test('one key for each program a renderer builds', () => {
    assert.equal(programKey({ kind: 'marks' }), 'marks');
    assert.equal(programKey({ kind: 'ribbon' }), 'ribbon');
    assert.equal(programKey({ kind: 'text' }), 'text');
    assert.equal(programKey({ kind: 'marks', blend: 'multiply' }), 'marks|VFX_MULTIPLY');
    assert.equal(programKey({ kind: 'text', blend: 'screen' }), 'text|VFX_SCREEN');
  });

  test('a hint for a renderer is no part of the key', () => {
    const font = { family: 'serif', weight: 700, outline: 0.1 };
    assert.equal(programKey({ kind: 'text', font }), 'text');
    const shape = [...programsOf({ theme: neon, effects: EFFECTS })].find((u) => u.kind === 'shape');
    assert.ok(shape);
    assert.equal(programKey({ ...shape, screen: true }), programKey({ ...shape, screen: false }));
  });

  test('a warp has one program whatever blend is asked for', () => {
    const warp = [...programsOf({ theme: neon, effects: EFFECTS, sceneImage: true })].find((u) => u.shape?.warp);
    assert.ok(warp, 'an installed effect bends the picture');
    assert.match(programKey(warp), /^warp:/);
    assert.equal(programKey({ ...warp, blend: 'multiply' }), programKey(warp));
  });
});

describe('programsOf (core/describe.ts)', () => {
  test('the twelve effects need exactly the programs written down here', () => {
    assert.equal(twelve.length, TWELVE.length, 'every one of the twelve effects is installed');
    const hint = 'The programs these effects need have changed: update the list in this test and docs/WARM-UP.md.';
    assert.deepEqual(keys(programsOf({ theme: neon, effects: twelve, events: BINDINGS })).sort(), NEON, hint);
    for (const id of ['toon', 'pixel']) {
      assert.deepEqual(keys(programsOf({ theme: themeOf(id), effects: twelve, events: BINDINGS })).sort(), [...NEON, ...HARD_EDGED].sort(), `${id}: ${hint}`);
    }
  });

  test('the same game gives the same list in the same order, and no program twice', () => {
    for (const theme of THEMES) {
      const game: ProgramSource = { theme, effects: EFFECTS, events: BINDINGS };
      const a = keys(programsOf(game));
      assert.deepEqual(keys(programsOf(game)), a);
      assert.equal(new Set(a).size, a.length, `${theme.id}: a program is listed twice`);
      assert.ok(a.length > 0);
    }
  });

  test(`every program the core draws in a plain play is on the list, for ${ALL_EFFECTS ? 'every installed effect' : `${PLAYED.length} installed effects (OPENVFX_ALL_EFFECTS=1: every one)`} and theme`, () => {
    for (const theme of THEMES) {
      for (const sceneImage of [false, true]) {
        const listed = new Set(keys(programsOf({ theme, effects: EFFECTS, events: BINDINGS, sceneImage })));
        for (const def of PLAYED) {
          const plays: PlayOptions[] = [{}, { text: '+25' }, { text: '+25', target: [3, 1] }, { intensity: 0.25 }, { intensity: 3 }];
          for (const name of Object.keys(def.variants ?? {})) plays.push({ variant: name, text: '+25' });
          for (const reducedMotion of [false, true]) {
            for (const play of plays) {
              for (const key of drawn({ theme, effects: EFFECTS, sceneImage, reducedMotion }, def, play)) {
                assert.ok(listed.has(key), `${def.id} in ${theme.id} draws with "${key}" (${JSON.stringify(play)}, reduced ${reducedMotion}, scene image ${sceneImage}), which is not on the list`);
              }
            }
          }
        }
      }
    }
  });

  test('a warp is listed only for a host that hands over the game\'s picture; the others get what stands in for it', () => {
    const without = keys(programsOf({ theme: neon, effects: EFFECTS }));
    const withScene = keys(programsOf({ theme: neon, effects: EFFECTS, sceneImage: true }));
    assert.equal(without.filter((k) => k.startsWith('warp:')).length, 0);
    assert.ok(withScene.some((k) => k.startsWith('warp:')));
  });

  test('a blend the game is seen to ask for is listed, for the effect it asks it for', () => {
    const plain = keys(programsOf({ theme: neon, effects: EFFECTS }));
    // Some effects ask for a blend of their own in a layer or a variant: those programs are listed with or without the style.
    const own = plain.filter((k) => k.includes('|'));
    const rain = keys(programsOf({ theme: neon, effects: EFFECTS.filter((e) => e.id === 'weather.rain') }));
    assert.equal(rain.filter((k) => k.includes('|')).length, 0, 'weather.rain asks for no blend of its own');
    const styled = keys(programsOf({ theme: neon, effects: EFFECTS, styles: { 'weather.rain': { blend: 'screen' } } }));
    assert.deepEqual(styled.filter((k) => k.includes('|') && !own.includes(k)).sort(), rain.map((k) => `${k}|VFX_SCREEN`).filter((k) => !own.includes(k)).sort());
    // And what the core then draws is on the list.
    const def = EFFECTS.find((e) => e.id === 'weather.rain');
    assert.ok(def);
    const game = { theme: neon, effects: EFFECTS, styles: { 'weather.rain': { blend: 'screen' as const } } };
    for (const key of drawn(game, def, {})) assert.ok(styled.includes(key), `"${key}" is drawn and not listed`);
  });

  test('a style a game event or a combo plays an effect under is seen too', () => {
    const byEvent = keys(programsOf({ theme: neon, effects: EFFECTS, events: { 'storm.start': { effect: 'weather.rain', blend: 'multiply' } } }));
    assert.ok(byEvent.some((k) => k.endsWith('|VFX_MULTIPLY')), 'the binding\'s blend is listed');
    const byCombo = keys(programsOf({ theme: neon, effects: EFFECTS, combos: { storm: { steps: [{ effect: 'weather.rain', blend: 'screen' }] } } }));
    assert.ok(byCombo.some((k) => k.endsWith('|VFX_SCREEN')), 'the combo step\'s blend is listed');
  });

  test('blends asked for by name are added to every program but a warp', () => {
    const base = keys(programsOf({ theme: neon, effects: EFFECTS, sceneImage: true }));
    const all = keys(programsOf({ theme: neon, effects: EFFECTS, sceneImage: true }, { blends: ['multiply', 'screen'] }));
    // Each program as it is listed, and the same layer or shape in both blends. One an effect already asks for in a
    // blend of its own is not listed in that blend twice.
    const wanted = new Set(base);
    for (const k of base.filter((x) => !x.startsWith('warp:'))) {
      const plainKey = k.split('|')[0] ?? k;
      wanted.add(`${plainKey}|VFX_MULTIPLY`);
      wanted.add(`${plainKey}|VFX_SCREEN`);
    }
    assert.equal(all.length, wanted.size);
    for (const k of wanted) assert.ok(all.includes(k), `${k} is listed`);
    assert.equal(all.filter((k) => k.startsWith('warp:') && k.includes('|')).length, 0);
    // Also for a game whose own styles already put every effect in another blend.
    const screened = { theme: neon, effects: EFFECTS, styles: { '*': { blend: 'screen' as const } } };
    const both = keys(programsOf(screened, { blends: ['multiply'] }));
    for (const k of keys(programsOf(screened))) assert.ok(both.includes(k.replace('|VFX_SCREEN', '|VFX_MULTIPLY')), `${k} in multiply too`);
  });

  test('a part the game switched off is not built', () => {
    const def = EFFECTS.find((e) => e.id === 'heal.aura');
    assert.ok(def);
    const full = keys(programsOf({ theme: neon, effects: [def] }));
    const parts = describeEffect(def, neon).parts;
    assert.ok(parts.length > 1);
    const off = (names: readonly string[]): string[] =>
      keys(programsOf({ theme: neon, effects: [def], styles: { 'heal.aura': { parts: Object.fromEntries(names.map((name) => [name, { off: true }])) } } }));
    assert.deepEqual(off(parts), [], 'with every part off there is nothing to build');
    let shorter = 0;
    for (const name of parts) {
      const list = off([name]);
      for (const key of list) assert.ok(full.includes(key));
      if (list.length < full.length) shorter += 1;
    }
    assert.ok(shorter > 0, 'switching off some one part takes its program off the list');
  });

  test('an effect whose build throws is passed over, and the others are still listed', () => {
    const good = EFFECTS.find((e) => e.id === 'weather.rain');
    assert.ok(good);
    const bad = { ...good, id: 'weather.broken', build: () => { throw new Error('boom'); } } as EffectDef;
    assert.deepEqual(keys(programsOf({ theme: neon, effects: [bad, good] })), keys(programsOf({ theme: neon, effects: [good] })));
  });
});

describe('warmList (core/describe.ts): a host\'s `warm` option', () => {
  const game: ProgramSource = { theme: neon, effects: EFFECTS, events: BINDINGS };
  test('false builds nothing ahead; true and nothing said build the default list', () => {
    assert.deepEqual(keys(warmList(game, false)), []);
    assert.deepEqual(keys(warmList(game, true)), keys(programsOf(game)));
    assert.deepEqual(keys(warmList(game, undefined)), keys(programsOf(game)));
  });

  test('an object is passed on as the options of the list', () => {
    assert.deepEqual(keys(warmList(game, { blends: ['screen'] })), keys(programsOf(game, { blends: ['screen'] })));
  });
});
