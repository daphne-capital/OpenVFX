// describeEffect is what the registry, the gallery and the gate read instead of playing an effect. If it disagrees
// with what actually plays, the gate judges a different effect from the one games get.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { EFFECTS } from '../effects/index.ts';
import { THEMES, neon } from '../themes/index.ts';
import { describeEffect } from './describe.ts';
import { createVfx } from './player.ts';
import type { EffectDef, FeelEvent, SoundEvent } from './types.ts';

const cyclic = (d: EffectDef): boolean => d.timing === 'loop' || d.timing === 'sustained' || d.timing === 'reactive';

interface Played { sounds: string[]; feel: string[]; signals: string[]; kinds: Set<string>; flashes: number; moved: boolean | null }

/** Play an effect through, stopping cyclic ones with `hold` (inside update, where stop events do fire). */
function playThrough(def: EffectDef, reduced: boolean): Played {
  const sounds: SoundEvent[] = [];
  const feel: FeelEvent[] = [];
  const signals: string[] = [];
  const vfx = createVfx({
    // A host that hands over its picture draws every declared layer, scene warps included; without one a warp with
    // fallback 'none' draws nothing, though describeEffect rightly lists it.
    theme: neon, effects: [def], unit: 1, lights: true, sceneImage: true, reducedMotion: reduced, flashSafe: false,
    on: { sound: (e) => sounds.push(e), feel: (e) => feel.push(e), signal: (e) => signals.push(e.name) },
  });
  const stopAt = cyclic(def) ? Math.max(def.duration * 2, 1.2) : undefined;
  vfx.play(def, { seed: 1, text: '+1', hold: stopAt });
  const kinds = new Set<string>();
  let flashes = 0;
  let wasFlash = false;
  // Lights sit at fixed offsets from the effect's origin, so their travel is the effect's own travel.
  let lightLow = Infinity;
  let lightHigh = -Infinity;
  for (let i = 0; i < 60 * ((stopAt ?? def.duration) + (def.release ?? 0) + 0.5); i += 1) {
    vfx.update(1 / 60);
    const f = vfx.frame();
    if (f.markCount > 0) kinds.add('marks');
    if (f.vertCount > 0) kinds.add('ribbon');
    if (f.lights.length > 0) kinds.add('light');
    let flash = false;
    for (const item of f.items) {
      if (item.kind === 'text') kinds.add('text');
      if (item.kind === 'shape') kinds.add(item.screen ? 'post' : 'shape');
      if (item.kind === 'shape' && item.screen && item.def.warp !== true && def.timing !== 'transition') flash = true;
    }
    if (flash && !wasFlash) flashes += 1;
    wasFlash = flash;
    const light = f.lights[0];
    if (light) {
      lightLow = Math.min(lightLow, light.x);
      lightHigh = Math.max(lightHigh, light.x);
    }
  }
  const moved = lightHigh >= lightLow ? lightHigh - lightLow > 0.5 : null;
  return {
    sounds: sounds.map((s) => `${s.name}:${s.loop}`).sort(),
    feel: feel.map((e) => `${e.shake.toFixed(3)}/${e.hitstop}/${e.zoom.toFixed(3)}`).sort(),
    signals: signals.sort(), kinds, flashes, moved,
  };
}

/** What a declared layer kind puts in the frame. Sims draw marks; trails draw ribbons. */
const drawnAs: Record<string, string> = { sprites: 'marks', sim: 'marks', ribbon: 'ribbon', trail: 'ribbon', shape: 'shape', post: 'post', text: 'text', light: 'light' };

describe('describeEffect agrees with what plays', () => {
  for (const def of EFFECTS) {
    test(`${def.id}: sounds, feel, signals, layer kinds, flashes and motion`, () => {
      for (const reduced of [false, true]) {
        const said = describeEffect(def, neon, { reduced, text: '+1' });
        const did = playThrough(def, reduced);
        const label = reduced ? 'reduced' : 'normal';
        assert.deepEqual(did.sounds, said.sounds.map((s) => `${s.name}:${s.loop}`).sort(), `${label}: sounds`);
        // Feel is scaled by min(1.5, intensity) in the player; at intensity 1 it is as declared, except that
        // reduced motion zeroes shake and zoom and caps hit-stop at 60 ms in both.
        assert.deepEqual(did.feel, said.feel.map((e) => `${e.shake.toFixed(3)}/${e.hitstop}/${e.zoom.toFixed(3)}`).sort(), `${label}: feel`);
        assert.deepEqual(did.signals, said.signals.map((s) => s.name).sort(), `${label}: signals`);
        // Reduced motion drops flash layers and scene warps (AUTHORING.md), so they are left out of what must be drawn.
        const drawn = reduced ? said.layers.filter((l) => !l.flash && !l.warp) : said.layers;
        const declared = new Set(drawn.map((l) => drawnAs[l.kind] ?? l.kind));
        assert.deepEqual([...did.kinds].sort(), [...declared].sort(), `${label}: layer kinds drawn`);
        if (did.moved !== null) assert.equal(said.moves, did.moved, `${label}: moves by itself`);
        if (def.timing !== 'transition') assert.ok(did.flashes <= said.flashes, `${label}: ${did.flashes} screen flashes drawn, ${said.flashes} declared`);
      }
    });
  }

  test('described with reduced: true, an effect lists no layer the reduced version drops', () => {
    const listed = EFFECTS.flatMap((def) => describeEffect(def, neon, { reduced: true }).layers.filter((l) => l.flash || l.warp).map((l) => `${def.id} ${l.kind}${l.flash ? ' flash' : ''}${l.warp ? ' warp' : ''}`));
    assert.deepEqual(listed, []);
  });

  test('a theme that changes what an effect builds is described per theme', () => {
    for (const def of EFFECTS) {
      for (const theme of THEMES) {
        const said = describeEffect(def, theme);
        assert.ok(said.layers.length > 0, `${def.id} in ${theme.id} declares no layers`);
        assert.deepEqual(said.kinds, [...new Set(said.layers.map((l) => l.kind))]);
      }
    }
  });

  // The player maps a non-finite parameter to its default; describeEffect clamps it with Math.min/Math.max, which
  // keep NaN, so the summary is built from a NaN parameter the player would never use.
  test('describeEffect resolves parameters exactly as the player does', () => {
    const seen: number[] = [];
    const base = EFFECTS.find((d) => d.id === 'impact.hit-spark');
    assert.ok(base);
    const spy: EffectDef = { ...base, build: (fx) => { seen.push(fx.p.sparks ?? -1); base.build(fx); } };
    describeEffect(spy, neon, { params: { sparks: Number.NaN } });
    createVfx({ theme: neon, effects: [spy] }).play(spy, { params: { sparks: Number.NaN } });
    assert.equal(seen[0], seen[1]);
  });

  test('describeEffect resolves intensity exactly as the player does', () => {
    const base = EFFECTS.find((d) => d.id === 'impact.hit-spark');
    assert.ok(base);
    for (const intensity of [Number.NaN, Number.POSITIVE_INFINITY, 9, 0.1, 1.7]) {
      const seen: number[] = [];
      const spy: EffectDef = { ...base, build: (fx) => { seen.push(fx.intensity); base.build(fx); } };
      describeEffect(spy, neon, { intensity });
      createVfx({ theme: neon, effects: [spy] }).play(spy, { intensity });
      assert.equal(seen[0], seen[1], `intensity ${intensity}`);
    }
  });

  test('described with reduced: true, flash and warp counts are 0, as the player draws neither', () => {
    for (const def of EFFECTS) {
      const said = describeEffect(def, neon, { reduced: true });
      assert.equal(said.flashes, 0, def.id);
      assert.equal(said.warps, 0, def.id);
      assert.deepEqual(said.kinds, [...new Set(said.layers.map((l) => l.kind))], def.id);
    }
  });
});
