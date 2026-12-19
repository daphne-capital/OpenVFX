// The player is the runtime contract every game relies on: the same inputs give the same bytes, a seek equals a
// step, play() and cue() never throw, events fire once when played through and never when seeked over, looping
// sounds are stopped, flashes are limited, reduced motion is calm, and many effects share one frame correctly.
// Real effects are used wherever they exercise the rule; small probe effects pin down the edge cases.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { EFFECTS } from '../effects/index.ts';
import { ELEMENTS } from '../elements/index.ts';
import { BINDINGS } from '../events/bindings.ts';
import { EVENTS } from '../events/vocabulary.ts';
import { THEMES, neon, toon } from '../themes/index.ts';
import { glow, ring, screenTint } from '../shapes/basic.ts';
import { defineEffect, defineShape } from './define.ts';
import { describeEffect } from './describe.ts';
import { createVfx, resolveLook, view2d } from './player.ts';
import type { Frame } from './frame.ts';
import type { Vfx } from './player.ts';
import type { EffectDef, Element, FeelEvent, Fx, HostCallbacks, PlayOptions, SoundEvent, Theme, Timing, View, VfxOptions } from './types.ts';

const cyclic = (d: EffectDef): boolean => d.timing === 'loop' || d.timing === 'sustained' || d.timing === 'reactive';
const effect = (id: string): EffectDef => {
  const d = EFFECTS.find((e) => e.id === id);
  if (!d) throw new Error(`no effect ${id}`);
  return d;
};

/** Every number a renderer would read from a frame, as bytes, so two frames can be compared exactly. */
function bytes(f: Frame): Buffer {
  const parts: Buffer[] = [
    Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 80),
    Buffer.from(f.verts.buffer, f.verts.byteOffset, f.vertCount * 48),
  ];
  for (const item of f.items) {
    if (item.kind === 'shape') {
      parts.push(Buffer.from(`s${item.def.name}${item.screen}${item.add}`));
      parts.push(Buffer.from(Float64Array.from([...item.pos, ...item.u, ...item.v, ...item.t, item.aspect, ...(item.anchor ?? [])]).buffer));
      parts.push(Buffer.from(item.p.buffer.slice(0)), Buffer.from(item.c.buffer.slice(0)));
    } else if (item.kind === 'text') {
      parts.push(Buffer.from(`t${item.text}`), Buffer.from(Float64Array.from([...item.pos, ...item.u, ...item.v, ...item.rgba]).buffer));
    } else if (item.kind === 'mesh') {
      parts.push(Buffer.from(`${item.geometry}:${item.colors}:${item.alpha}:${item.add}:${item.erode}:${item.rim}:${item.age}:${item.seed}`), Buffer.from(item.instances.buffer));
    } else if (item.kind === 'volume') {
      parts.push(Buffer.from(JSON.stringify(item)));
    } else if (item.kind === 'field') {
      parts.push(Buffer.from(`f${item.count}`), Buffer.from(item.data.buffer, item.data.byteOffset, item.data.byteLength));
    } else parts.push(Buffer.from(`${item.kind}${item.first}+${item.count}`));
  }
  for (const l of f.lights) parts.push(Buffer.from(Float64Array.from([l.x, l.y, l.z, l.r, l.g, l.b, l.intensity, l.radius]).buffer));
  return Buffer.concat(parts);
}

interface Log { sounds: (SoundEvent & { t: number })[]; stops: { id: number; t: number }[]; feel: FeelEvent[]; signals: string[]; warnings: string[] }

function system(def: EffectDef | readonly EffectDef[], o: { theme?: Theme; element?: Element | null; reduced?: boolean; flashSafe?: boolean; events?: Record<string, { effect: string }>; lights?: boolean } = {}): { vfx: Vfx; log: Log } {
  const log: Log = { sounds: [], stops: [], feel: [], signals: [], warnings: [] };
  const on: HostCallbacks = {
    sound: (e) => log.sounds.push({ ...e, t: vfx.time }),
    soundStop: (id) => log.stops.push({ id, t: vfx.time }),
    feel: (e) => log.feel.push(e),
    signal: (e) => log.signals.push(e.name),
    warn: (m) => log.warnings.push(m),
  };
  const vfx = createVfx({
    theme: o.theme ?? neon, element: o.element ?? null, effects: Array.isArray(def) ? def : [def as EffectDef], unit: 1,
    reducedMotion: o.reduced, flashSafe: o.flashSafe, events: o.events, lights: o.lights ?? true, on,
  });
  return { vfx, log };
}

function probe(build: (fx: Fx) => void, timing: Timing = 'once', over: Partial<EffectDef> = {}): EffectDef {
  const loops = timing === 'loop' || timing === 'sustained' || timing === 'reactive';
  return defineEffect({
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing, duration: 1,
    release: loops ? 0.5 : undefined, extent: 2, params: {}, build, ...over,
  });
}

/** The standard run of the gate: cyclic effects are stopped at twice their period (at least 1.2 s). */
const standard = (def: EffectDef): { stopAt: number; total: number } => {
  if (!cyclic(def)) return { stopAt: Infinity, total: def.duration };
  const stopAt = Math.max(def.duration * 2, 1.2);
  return { stopAt, total: stopAt + (def.release ?? 0.3) };
};

describe('determinism', () => {
  test('the same seed draws the same bytes, for every effect in every theme', () => {
    for (const def of EFFECTS) {
      for (const theme of THEMES) {
        const { total } = standard(def);
        for (const t of [0.05, total * 0.3, total * 0.7]) {
          const a = system(def, { theme }).vfx;
          const b = system(def, { theme }).vfx;
          a.play(def, { seed: 11, text: '+9' });
          b.play(def, { seed: 11, text: '+9' });
          a.setTime(t);
          b.setTime(t);
          assert.ok(bytes(a.frame()).equals(bytes(b.frame())), `${def.id} in ${theme.id} at ${t.toFixed(2)}s`);
        }
      }
    }
  });

  test('different integer seeds draw different frames, for every effect', () => {
    for (const def of EFFECTS) {
      const distinct = (t: number) => {
        const seen = new Set<string>();
        for (let seed = 1; seed <= 12; seed += 1) {
          const { vfx } = system(def);
          vfx.play(def, { seed });
          vfx.setTime(t);
          seen.add(bytes(vfx.frame()).toString('base64'));
        }
        return seen.size;
      };
      // A reactive effect may randomise only a short burst on landing, then rest until more input.
      // If the usual sample misses it, scan the first cycle. The twelve frames must still differ
      // at the same instant.
      let count = distinct(standard(def).total * 0.3);
      for (let i = 1; count < 12 && i < def.duration * 60; i++) {
        count = Math.max(count, distinct(i / 60));
      }
      assert.equal(count, 12, `${def.id}: ${count} distinct frames from 12 seeds`);
    }
  });

  test('fractional seeds draw different frames', () => {
    const def = effect('impact.hit-spark');
    const frames = [0.3, 0.6].map((seed) => {
      const { vfx } = system(def);
      vfx.play(def, { seed });
      vfx.setTime(0.1);
      return bytes(vfx.frame());
    });
    assert.ok(!(frames[0]?.equals(frames[1] ?? Buffer.alloc(0)) ?? true), 'seed 0.3 and seed 0.6 drew identical frames');
  });
});

describe('seeking equals stepping', () => {
  // Stepped at 60 frames a second and compared, every fourth frame, with a fresh player seeked to the same time.
  // Cyclic effects are stopped by the host part-way, as a game would; the seeked copy is stopped at the same time.
  function compare(def: EffectDef, theme: Theme, element: Element | null): string[] {
    const bad: string[] = [];
    const { stopAt, total } = standard(def);
    const a = system(def, { theme, element }).vfx;
    const h = a.play(def, { seed: 9, text: '+5' });
    let stopT = Infinity;
    for (let i = 1; a.time < total - 1 / 60; i += 1) {
      a.update(1 / 60);
      if (a.time >= stopAt && stopT === Infinity) {
        h.stop();
        stopT = a.time;
      }
      const fa = bytes(a.frame());
      if (i % 4 !== 0) continue;
      const b = system(def, { theme, element }).vfx;
      const hb = b.play(def, { seed: 9, text: '+5' });
      if (a.time >= stopT) {
        b.setTime(stopT);
        hb.stop();
      }
      b.setTime(a.time);
      if (!fa.equals(bytes(b.frame()))) bad.push(`${a.time.toFixed(3)}s`);
    }
    return bad;
  }

  for (const def of EFFECTS) {
    test(`${def.id}: setTime(t) gives the same bytes as stepping to t, in every theme${def.elemental ? ' and element' : ''}`, () => {
      for (const theme of THEMES) assert.deepEqual(compare(def, theme, null), [], `${theme.id}`);
      if (def.elemental) for (const el of ELEMENTS) assert.deepEqual(compare(def, neon, el), [], `neon + ${el.id}`);
    });
  }

  test('stepping with large, uneven steps lands on the same frame as small steps', () => {
    for (const def of EFFECTS) {
      const small = system(def).vfx;
      small.play(def, { seed: 2 });
      for (let i = 0; i < 30; i += 1) small.update(1 / 60);
      const big = system(def).vfx;
      big.play(def, { seed: 2 });
      big.update(0.3);
      big.update(small.time - 0.3);
      big.setTime(small.time);
      assert.ok(bytes(small.frame()).equals(bytes(big.frame())), def.id);
    }
  });

  // PlayOptions.hold: "stop by themselves after this many seconds". update() stops them at the first step past hold,
  // at that step's time; setTime() never looks at hold at all. The default bindings use hold (heal: 2.5 s), so a
  // host that seeks (a replay, a baked sheet, a scrubber) draws a different picture from one that plays.
  test('a held effect seeked past its hold equals the same effect stepped there', () => {
    const def = effect('weather.rain');
    const a = system(def).vfx;
    a.play(def, { seed: 3, hold: 0.5 });
    for (let i = 0; i < 54; i += 1) a.update(1 / 60);
    const b = system(def).vfx;
    b.play(def, { seed: 3, hold: 0.5 });
    b.setTime(a.time);
    assert.ok(bytes(a.frame()).equals(bytes(b.frame())));
  });

  test('a held effect stops at its hold time whatever the step size', () => {
    const def = effect('weather.rain');
    const fine = system(def).vfx;
    fine.play(def, { seed: 3, hold: 0.5 });
    for (let i = 0; i < 54; i += 1) fine.update(1 / 60);
    const coarse = system(def).vfx;
    coarse.play(def, { seed: 3, hold: 0.5 });
    coarse.update(0.3);
    coarse.update(0.3);
    coarse.update(0.3);
    coarse.setTime(fine.time);
    assert.ok(bytes(fine.frame()).equals(bytes(coarse.frame())));
  });

  test('`offset` starts an effect part-way, exactly as if it had been playing', () => {
    const def = effect('explosion.blast');
    const a = system(def).vfx;
    a.play(def, { seed: 5, offset: 0.3 });
    const b = system(def).vfx;
    b.play(def, { seed: 5 });
    b.setTime(0.3);
    assert.ok(bytes(a.frame()).equals(bytes(b.frame())));
  });
});

describe('a warning is never silent', () => {
  // The docs tell a game's author to look for an OpenVFX warning on the console: with no `on.warn` given, a mistake
  // (a wrong effect name, a misspelled option) must show there, once, and a game's own function replaces it.
  test('with no warn callback each message goes to console.warn once; a callback takes them instead', () => {
    const said: string[] = [];
    const real = console.warn;
    console.warn = (...a: unknown[]) => { said.push(a.map(String).join(' ')); };
    try {
      const plain = createVfx({ theme: neon, effects: [] });
      for (let i = 0; i < 3; i += 1) { plain.play('x.y'); plain.cue('hit.light'); }
      assert.equal(said.length, 2, said.join(' | '));
      assert.ok(said[0]?.startsWith('OpenVFX: effect "x.y"') && said[1]?.startsWith('OpenVFX: no installed effect'), said.join(' | '));
      const own: string[] = [];
      const mine = createVfx({ theme: neon, effects: [], on: { warn: (m) => own.push(m) } });
      mine.play('x.y');
      assert.equal(own.length, 1);
      assert.equal(said.length, 2, 'the game\'s own callback replaces the console');
      createVfx({ theme: neon, effects: [], on: { warn() {} } }).play('x.y');
      assert.equal(said.length, 2, 'a callback that does nothing mutes them');
    } finally { console.warn = real; }
  });
});

describe('play and cue never throw', () => {
  test('unknown effects and events return a dead handle and warn once each', () => {
    const { vfx, log } = system(EFFECTS);
    for (let i = 0; i < 3; i += 1) {
      const h = vfx.play('nothing.here');
      assert.equal(h.alive, false);
      h.stop();
      h.kill();
      h.moveTo(1, 2);
      h.aim(3, 4);
      h.set('x', 1);
      assert.equal(vfx.cue('no.such.event').alive, false);
    }
    assert.equal(log.warnings.length, 2, log.warnings.join(' | '));
    const silent = createVfx({ theme: neon, effects: [], on: { warn() {} } });
    assert.doesNotThrow(() => {
      silent.play('x.y');
      silent.cue('hit.light');
      silent.update(1);
      silent.frame();
    });
  });

  test('a definition whose build throws gives a dead handle and a warning, not an exception', () => {
    const bad = probe(() => {
      throw new Error('broken build');
    });
    const { vfx, log } = system(bad);
    assert.equal(vfx.play(bad).alive, false);
    assert.ok(log.warnings.some((w) => w.includes('broken build')));
    assert.equal(vfx.active, 0);
  });

  test('over a light backdrop a pale recolour is drawn deeper, but a transition keeps the cover colour asked for', () => {
    const build = (fx: Fx): void => {
      fx.shape(glow, { size: 1, color: 'primary' });
      fx.shape(glow, { name: 'cover', size: 1, color: 'primary' });
    };
    const played = (timing: Timing, backdrop: 'dark' | 'light', o: PlayOptions): Frame => {
      const def = probe(build, timing, { id: `aura.probe-${timing}` });
      const vfx = createVfx({ theme: neon, effects: [def], unit: 1, backdrop });
      vfx.play(def, { seed: 3, ...o });
      vfx.setTime(0.2);
      return vfx.frame();
    };
    const colourOf = (f: Frame, n: number): number[] => {
      const shapes = f.items.filter((i) => i.kind === 'shape');
      const item = shapes[n];
      assert.ok(item && item.kind === 'shape', `shape ${n} is drawn`);
      return Array.from(item.c).slice(0, 3);
    };
    const white = [1, 1, 1];
    const near = (a: number[], b: number[]): boolean => a.every((x, i) => Math.abs(x - (b[i] ?? 0)) < 1e-3);
    // The whole effect recoloured white.
    assert.ok(near(colourOf(played('once', 'dark', { colors: '#ffffff' }), 0), white), 'white on dark is white');
    assert.ok(!near(colourOf(played('once', 'light', { colors: '#ffffff' }), 0), white), 'white on light is drawn deeper');
    assert.ok(near(colourOf(played('transition', 'light', { colors: '#ffffff' }), 0), white), 'a white cover on light stays white');
    // One part recoloured white.
    const part = { parts: { cover: { colors: '#ffffff' } } };
    assert.ok(!near(colourOf(played('once', 'light', part), 1), white), 'a white part on light is drawn deeper');
    assert.ok(near(colourOf(played('transition', 'light', part), 1), white), "a transition's white part on light stays white");
  });

  test('an element given by name is refused with a warning and the effect is still drawn', () => {
    const def = probe((fx) => fx.shape(glow, { size: 1, color: 'primary' }), 'once', { elemental: true });
    const fire = ELEMENTS.find((e) => e.id === 'fire') ?? null;
    const drawn = (o: PlayOptions, element: unknown = null): { bytes: Buffer; warnings: string[] } => {
      const warnings: string[] = [];
      const vfx = createVfx({ theme: neon, element: element as Element | null, effects: [def], unit: 1, on: { warn: (m) => warnings.push(m) } });
      const handle = vfx.play(def, { seed: 3, ...o });
      assert.equal(handle.alive, true);
      vfx.setTime(0.2);
      return { bytes: bytes(vfx.frame()), warnings };
    };
    const plain = drawn({});
    const burning = drawn({ element: fire });
    assert.notDeepEqual(burning.bytes, plain.bytes, 'the fire element changes the colour');
    assert.equal(burning.warnings.length, 0);

    // A play that names its element is drawn with the game's element, and says so once.
    const named = drawn({ element: 'fire' as unknown as Element });
    assert.deepEqual(named.bytes, plain.bytes);
    assert.equal(named.warnings.length, 1, named.warnings.join(' | '));
    assert.match(named.warnings[0] ?? '', /element given to the play of "aura\.probe" is the name "fire", not an element.*elements\/index\.ts/);
    assert.deepEqual(drawn({ element: 'fire' as unknown as Element }, fire).bytes, burning.bytes, "the game's element stays");

    // The same for the game's own element, and for anything else that is not one.
    const game = drawn({}, 'ice');
    assert.deepEqual(game.bytes, plain.bytes);
    assert.match(game.warnings[0] ?? '', /element given to createVfx is the name "ice"/);
    for (const wrong of [7, true, ['fire'], {}, { roles: null }, { roles: {}, lift: 'up' }]) {
      const got = drawn({ element: wrong as unknown as Element });
      assert.deepEqual(got.bytes, plain.bytes, JSON.stringify(wrong));
      assert.equal(got.warnings.length, 1, JSON.stringify(wrong));
    }

    // An element a game wrote itself needs only its colours.
    const own = drawn({ element: { roles: { primary: '#00ff00' } } as unknown as Element });
    assert.equal(own.warnings.length, 0, own.warnings.join(' | '));
    assert.notDeepEqual(own.bytes, plain.bytes);
  });

  test('nonsense play options never throw, for every effect', () => {
    const weird: PlayOptions[] = [
      { x: Number.NaN, y: Number.POSITIVE_INFINITY, scale: -1, rotation: Number.NaN },
      { intensity: 1e9, seed: -1, offset: -5, hold: 0 },
      { intensity: Number.NaN, offset: Number.NaN, hold: Number.NaN, params: { a: Number.NaN } },
      { target: [Number.NaN, 0], direction: [0, 0, 0], text: '\u0000'.repeat(500) },
    ];
    for (const def of EFFECTS) {
      for (const o of weird) {
        assert.doesNotThrow(() => {
          const { vfx } = system(def);
          vfx.play(def, o);
          vfx.update(0.1);
          vfx.frame();
          vfx.setTime(5);
          vfx.frame();
        }, `${def.id} ${JSON.stringify(o)}`);
      }
    }
  });

  test('intensity is always within 0.25..3 inside build', () => {
    const seen: number[] = [];
    const def = probe((fx) => {
      seen.push(fx.intensity);
      fx.shape(glow, { size: 1, color: 'core' });
    });
    const { vfx } = system(def);
    for (const intensity of [0, -3, 0.1, 1, 9, Number.POSITIVE_INFINITY, Number.NaN]) vfx.play(def, { intensity });
    for (const v of seen) assert.ok(v >= 0.25 && v <= 3, `intensity ${v}`);
  });

  test('parameters are clamped to their declared range; non-finite values fall back to the default', () => {
    const seen: number[] = [];
    const def = probe((fx) => {
      seen.push(fx.p.n ?? Number.NaN);
      fx.shape(glow, { size: 1, color: 'core' });
    }, 'once', { params: { n: { default: 5, min: 2, max: 8, about: 'A number for the test.' } } });
    const { vfx } = system(def);
    for (const n of [100, -100, 3.5, Number.NaN, Number.POSITIVE_INFINITY]) vfx.play(def, { params: { n, unknown: 4 } });
    assert.deepEqual(seen, [8, 2, 3.5, 5, 5]);
  });

  test('cue() plays the bound effect with the binding\'s parameters; the play call\'s own parameters win', () => {
    const def = effect('impact.hit-spark');
    const seen: number[] = [];
    const spy: EffectDef = { ...def, build: (fx) => { seen.push(fx.p.sparks ?? -1); def.build(fx); } };
    const vfx = createVfx({ theme: neon, effects: [spy], events: BINDINGS });
    vfx.cue('hit.heavy');
    vfx.cue('hit.heavy', { params: { sparks: 5 } });
    assert.deepEqual(seen, [20, 5]);
  });

  // events/vocabulary.ts: "'moment' events play and end by themselves". When no binding applies, cue() falls back to
  // any installed effect that lists the event, but without a hold: heal.aura lists the moment event 'pickup.health',
  // so cue('pickup.health') starts a sustained aura that nobody will ever stop.
  test('a moment event cued without bindings still ends by itself', () => {
    const vfx = createVfx({ theme: neon, effects: EFFECTS });
    const h = vfx.cue('pickup.health');
    assert.ok(h.alive, 'something answered the event');
    for (let i = 0; i < 300; i += 1) vfx.update(0.1);
    assert.equal(h.alive, false, 'still running 30 s after a pickup');
  });

  test('every binding names an installed effect, a known event, and declared parameters in range; moment events that start a cyclic effect have a hold', () => {
    const names = new Set(EVENTS.map((e) => e.name));
    assert.equal(names.size, EVENTS.length, 'event names are unique');
    for (const [event, b] of Object.entries(BINDINGS)) {
      assert.ok(names.has(event), `binding for unknown event ${event}`);
      const def = effect(b.effect);
      for (const [name, value] of Object.entries(b.params ?? {})) {
        const spec = def.params[name];
        assert.ok(spec, `${event}: ${b.effect} has no parameter ${name}`);
        assert.ok(value >= spec.min && value <= spec.max, `${event}: ${name} = ${value} is outside ${spec.min}..${spec.max}`);
      }
      const kind = EVENTS.find((e) => e.name === event)?.kind;
      if (kind === 'moment' && cyclic(def)) assert.ok(b.hold !== undefined, `${event} is a moment but ${b.effect} runs until stopped`);
    }
    for (const def of EFFECTS) for (const e of def.events) assert.ok(names.has(e), `${def.id} answers unknown event ${e}`);
  });
});

describe('events: sounds, feel and signals', () => {
  // Step through every declared cue with three step sizes. Some loops schedule cues over more
  // than two periods. Hold those until after the last start cue so none is cancelled by the stop.
  test('every declared sound is heard exactly once when stepping, at any step size', () => {
    for (const def of EFFECTS) {
      const declared = describeEffect(def, neon).sounds;
      const last = Math.max(0, ...declared.filter((s) => s.when === 'start').map((s) => s.at));
      const hold = cyclic(def) ? Math.max(standard(def).stopAt, last + 0.1) : undefined;
      const total = hold === undefined ? def.duration : hold + (def.release ?? 0.3);
      for (const dt of [1 / 60, 0.1, 0.35]) {
        const { vfx, log } = system(def);
        vfx.play(def, { seed: 1, hold });
        for (let t = 0; t < total + 0.5; t += dt) vfx.update(dt);
        const heard = log.sounds.map((s) => s.name).sort();
        assert.deepEqual(heard, declared.map((s) => s.name).sort(), `${def.id} with steps of ${dt.toFixed(3)}s`);
      }
    }
  });

  test('seeking over events fires none of them; stepping on afterwards fires only the later ones', () => {
    for (const def of EFFECTS) {
      const { vfx, log } = system(def);
      vfx.play(def, { seed: 1 });
      vfx.setTime(standard(def).total * 0.99);
      vfx.frame();
      assert.equal(log.sounds.length + log.feel.length + log.signals.length, 0, `${def.id} fired while seeking`);
      vfx.update(1 / 60);
      assert.equal(log.sounds.filter((s) => !s.loop).length, 0, `${def.id} fired past events after a seek`);
    }
  });

  test('a transition signals `covered` once, half-way, and only when played through', () => {
    const def = effect('transition.iris');
    const { vfx, log } = system(def);
    vfx.play(def);
    let at = -1;
    for (let i = 0; i < 90; i += 1) {
      vfx.update(1 / 60);
      if (log.signals.length > 0 && at < 0) at = vfx.time;
    }
    assert.deepEqual(log.signals, ['covered']);
    assert.ok(Math.abs(at - def.duration / 2) <= 1 / 60 + 1e-9, `covered at ${at}`);
  });

  // The usual way to end a shield is handle.stop() between two updates. stop() records stopAge = the current age,
  // which is also prevAge, so fire() checks `stopAge + 0 > prevAge`, which is false: a 'stop' sound or feel at
  // at: 0 is never fired. It only works when stop() happens inside update() (hold), which is what the gate tests.
  test('stop() called by the game between updates fires the effect\'s stop sounds and feel', () => {
    const def = effect('shield.bubble');
    const { vfx, log } = system(def);
    const h = vfx.play(def, { seed: 1 });
    for (let i = 0; i < 60; i += 1) vfx.update(1 / 60);
    const feelBefore = log.feel.length;
    h.stop();
    for (let i = 0; i < 60; i += 1) vfx.update(1 / 60);
    assert.ok(log.sounds.some((s) => s.name === 'pop'), `heard: ${log.sounds.map((s) => s.name).join(', ')}`);
    assert.ok(log.feel.length > feelBefore, 'the stop shake never fired');
  });
});

describe('looping sounds', () => {
  test('stop() ends a looping sound once, with the playing effect\'s id; the natural end sends nothing more', () => {
    const def = effect('weather.rain');
    const { vfx, log } = system(def);
    const h = vfx.play(def, { seed: 1 });
    for (let i = 0; i < 30; i += 1) vfx.update(1 / 60);
    assert.equal(log.sounds.filter((s) => s.loop).length, 1);
    h.stop();
    for (let i = 0; i < 120; i += 1) vfx.update(1 / 60);
    assert.deepEqual(log.stops.map((s) => s.id), [h.id]);
    assert.equal(vfx.active, 0);
  });

  test('kill() and clear() end looping sounds; effects without one send no soundStop', () => {
    const rain = effect('weather.rain');
    const spark = effect('impact.hit-spark');
    const { vfx, log } = system([rain, spark]);
    const a = vfx.play(rain);
    vfx.play(spark);
    const c = vfx.play(rain);
    vfx.update(0.1);
    a.kill();
    vfx.clear();
    assert.deepEqual(log.stops.map((s) => s.id).sort(), [a.id, c.id].sort());
    assert.equal(vfx.active, 0);
    assert.equal(vfx.frame().items.length, 0);
  });

  // HostCallbacks.soundStop: "A looping sound's effect has stopped." The player sends it at stop(), before a looping
  // sound with a later `at` has even started; when that sound fires during the release nothing ever stops it.
  test('a looping sound that starts after stop() is stopped too', () => {
    const def = probe((fx) => {
      fx.shape(glow, { size: 1, color: 'core' });
      fx.sound('charge', { loop: true, at: 0.5 });
    }, 'sustained', { release: 1 });
    const { vfx, log } = system(def);
    const h = vfx.play(def);
    for (let i = 0; i < 12; i += 1) vfx.update(1 / 60);
    h.stop();
    for (let i = 0; i < 120; i += 1) vfx.update(1 / 60);
    const started = log.sounds.filter((s) => s.loop).map((s) => s.t);
    const lastStop = Math.max(-1, ...log.stops.map((s) => s.t));
    assert.ok(started.every((t) => t <= lastStop), `loop started at ${started.join(', ')}s, last soundStop at ${lastStop}s`);
  });
});

describe('the flash limiter', () => {
  const flash = probe((fx) => fx.post(screenTint, { dur: 0.3, flash: true, color: 'light', alpha: 0.8 }));
  const screens = (f: Frame): number => f.items.filter((i) => i.kind === 'shape' && i.screen).length;

  test('at most three flashing plays draw their flash in any second', () => {
    const { vfx } = system(flash);
    for (let i = 0; i < 5; i += 1) vfx.play(flash);
    vfx.update(0.1);
    assert.equal(screens(vfx.frame()), 3);
    vfx.update(0.95);
    for (let i = 0; i < 4; i += 1) vfx.play(flash);
    vfx.update(0.05);
    assert.equal(screens(vfx.frame()), 3, 'the window has moved on');
  });

  test('flashSafe: false lets every flash through; reduced motion draws none', () => {
    const free = system(flash, { flashSafe: false }).vfx;
    for (let i = 0; i < 5; i += 1) free.play(flash);
    free.update(0.1);
    assert.equal(screens(free.frame()), 5);
    const calm = system(flash, { reduced: true }).vfx;
    calm.play(flash);
    calm.update(0.1);
    assert.equal(screens(calm.frame()), 0);
  });

  // VfxOptions.flashSafe: "Limit full-screen flashes to three in any second." The limiter counts one flash per play,
  // so one play with four flash layers shows four flashes in a second, and a looping flash is never limited again.
  test('one play with four flash layers in a second shows at most three', () => {
    const four = probe((fx) => {
      for (const at of [0, 0.25, 0.5, 0.75]) fx.post(screenTint, { at, dur: 0.1, flash: true, color: 'light', alpha: 0.8 });
    });
    const { vfx } = system(four);
    vfx.play(four);
    let edges = 0;
    let was = false;
    for (let i = 0; i < 60; i += 1) {
      vfx.update(1 / 60);
      const on = screens(vfx.frame()) > 0;
      if (on && !was) edges += 1;
      was = on;
    }
    assert.ok(edges <= 3, `${edges} flashes in one second`);
  });
});

describe('reduced motion', () => {
  const rough = (fx: Fx): void => {
    fx.shape(glow, { size: 1, color: 'core' });
    fx.feel({ shake: 0.6, zoom: 0.1, hitstop: 200 });
    fx.post(screenTint, { dur: 0.2, flash: true, color: 'light', alpha: 0.5 });
    fx.sound('hit');
  };

  test('derived reduced motion: no shake, no zoom, hit-stop at most 60 ms, no flash, the sound kept', () => {
    const def = probe(rough);
    const { vfx, log } = system(def, { reduced: true });
    vfx.play(def);
    vfx.update(0.1);
    assert.deepEqual(log.feel.map((e) => [e.shake, e.zoom, e.hitstop]), [[0, 0, 60]]);
    assert.equal(vfx.frame().items.filter((i) => i.kind === 'shape' && i.screen).length, 0);
    assert.deepEqual(log.sounds.map((s) => s.name), ['hit']);
  });

  test('a hand-made reduced() is calmed the same way, even if it asks for shake and flashes', () => {
    const def = probe(rough, 'once', { reduced: rough });
    const { vfx, log } = system(def, { reduced: true });
    vfx.play(def);
    vfx.update(0.1);
    assert.deepEqual(log.feel.map((e) => [e.shake, e.zoom]), [[0, 0]]);
    assert.equal(vfx.frame().items.filter((i) => i.kind === 'shape' && i.screen).length, 0);
  });

  test('a scene warp is dropped in reduced motion, and replaced by its fallback when the host has no scene image', () => {
    const warp = defineShape({ name: 'probe-warp', about: 'A probe warp.', params: {}, glsl: 'vec2 warp(vec2 uv) { return vec2(0.0); }', warp: true });
    const def = probe((fx) => fx.post(warp, { fallback: { shape: ring, spec: { size: 1, color: 'primary' } } }));
    const kinds = (o: { reduced?: boolean; scene?: boolean }): string[] => {
      const vfx = createVfx({ theme: neon, effects: [def], reducedMotion: o.reduced, sceneImage: o.scene });
      vfx.play(def);
      vfx.setTime(0.5);
      return vfx.frame().items.map((i) => (i.kind === 'shape' ? i.def.name : i.kind));
    };
    assert.deepEqual(kinds({ scene: true }), ['probe-warp']);
    assert.deepEqual(kinds({}), ['ring']);
    assert.deepEqual(kinds({ reduced: true, scene: true }), []);
  });
});

describe('resolveLook', () => {
  test('dark backdrop: element roles over theme roles; light backdrop: element.onLight, element, theme.onLight, theme', () => {
    const el: Element = { id: 'probe', title: 'Probe', about: 'Probe.', roles: { primary: '#102030' }, onLight: { accent: '#405060' }, lift: 0, jitter: 0, sound: { pitch: 1 } };
    const theme: Theme = { ...neon, roles: { ...neon.roles, primary: '#aaaaaa', accent: '#bbbbbb', core: '#cccccc' }, onLight: { primary: '#111111', accent: '#222222', core: '#333333' } };
    const dark = resolveLook(theme, el, 'dark');
    const light = resolveLook(theme, el, 'light');
    const hexOf = (rgb: readonly number[]): string => `#${rgb.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`;
    assert.equal(hexOf(dark.rgb.primary), '#102030');
    assert.equal(hexOf(dark.rgb.accent), '#bbbbbb');
    assert.equal(hexOf(light.rgb.accent), '#405060', 'element onLight first');
    assert.equal(hexOf(light.rgb.primary), '#102030', 'then the element\'s own role');
    assert.equal(hexOf(light.rgb.core), '#333333', 'then the theme\'s onLight');
    assert.equal(light.glow, neon.glow * 0.25, 'glow is drawn as colour over a light backdrop');
    assert.equal(dark.glow, neon.glow);
  });

  // The gate counts a pixel as seen when a channel differs from the background by more than 24 of 255 (stage.ts).
  // Every role an effect can name must clear that on the backdrop it is resolved for; 'ink' is the outline colour
  // and is meant to be dark.
  test('every role stays visible against its backdrop, in every theme and element', () => {
    const bg = { dark: [17, 19, 27], light: [233, 236, 239] } as const;
    const bad: string[] = [];
    for (const theme of THEMES) {
      for (const el of [null, ...ELEMENTS]) {
        for (const backdrop of ['dark', 'light'] as const) {
          const look = resolveLook(theme, el, backdrop);
          for (const [role, rgb] of Object.entries(look.rgb)) {
            if (role === 'ink' && backdrop === 'dark') continue;
            const d = Math.max(...rgb.map((c, i) => Math.abs(Math.round(c * 255) - (bg[backdrop][i] ?? 0))));
            if (d <= 24) bad.push(`${theme.id}+${el?.id ?? 'none'} on ${backdrop}: ${role}`);
          }
        }
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe('many effects in one frame', () => {
  const view3d: View = { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], groundX: [1, 0, 0], groundY: [0, 0, -1], groundN: [0, 1, 0] };
  const glowFx = probe((fx) => fx.shape(glow, { size: 1, color: 'core' }));
  const ringFx: EffectDef = { ...probe((fx) => fx.shape(ring, { size: 1, color: 'core' })), id: 'aura.probe-ring' };

  test('in a 3D view effects are drawn far to near; equal depths and 2D hosts keep the order of play', () => {
    const vfx = createVfx({ theme: neon, effects: [glowFx, ringFx] });
    vfx.play(glowFx, { z: 5 });
    vfx.play(ringFx, { z: -5 });
    vfx.setTime(0.5);
    const order = (f: Frame): string[] => f.items.map((i) => (i.kind === 'shape' ? i.def.name : i.kind));
    assert.deepEqual(order(vfx.frame(view3d)), ['ring', 'glow'], 'the far ring first');
    const flat = createVfx({ theme: neon, effects: [glowFx, ringFx] });
    flat.play(glowFx, { x: 3 });
    flat.play(ringFx, { x: -3 });
    flat.setTime(0.5);
    assert.deepEqual(order(flat.frame()), ['glow', 'ring'], '2D at z 0: order of play');
    const same = createVfx({ theme: neon, effects: [glowFx, ringFx] });
    same.play(glowFx, { z: 2 });
    same.play(ringFx, { z: 2 });
    same.setTime(0.5);
    assert.deepEqual(order(same.frame(view3d)), ['glow', 'ring'], 'equal depth: order of play');
  });

  test('200 effects at once draw exactly what each draws alone, one after another', () => {
    const defs = EFFECTS.filter((d) => d.timing === 'once');
    const together = createVfx({ theme: toon, effects: defs, unit: 1 });
    const alone: Buffer[] = [];
    for (let i = 0; i < 200; i += 1) {
      const def = defs[i % defs.length];
      assert.ok(def);
      const o: PlayOptions = { seed: 100 + i, x: (i % 20) - 10, y: Math.floor(i / 20) - 5, text: `${i}` };
      together.play(def, o);
      const one = createVfx({ theme: toon, effects: [def], unit: 1 });
      one.play(def, o);
      one.setTime(0.2);
      const f = one.frame();
      alone.push(Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 80));
    }
    together.setTime(0.2);
    const f = together.frame();
    assert.ok(Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 80).equals(Buffer.concat(alone)));
    assert.equal(together.active, 200);
  });

  test('handles of ended effects are dead and harmless; `active` counts only the living', () => {
    const def = effect('impact.hit-spark');
    const { vfx } = system(def);
    const h = vfx.play(def);
    assert.equal(vfx.active, 1);
    vfx.update(def.duration + 0.01);
    assert.equal(h.alive, false);
    assert.equal(vfx.active, 0);
    assert.doesNotThrow(() => {
      h.stop();
      h.kill();
      h.moveTo(1, 1);
      h.aim(0, 0);
      h.set('a', 1);
    });
    assert.equal(vfx.frame().items.length, 0);
  });

  // Not promised by the contract (only play and cue promise not to throw), but with many generated effects in one
  // game a single curve that throws at some age must not take every other effect's drawing down with it.
  test('an effect that throws while drawing is ended and reported once; the others draw exactly as alone', () => {
    const boom = { ...probe((fx) => fx.shape(glow, { size: (u) => { if (u > 0.4) throw new Error('curve broke'); return 1; }, color: 'core' })), id: 'aura.probe-boom' };
    const ok = effect('impact.hit-spark');
    const warnings: string[] = [];
    const vfx = createVfx({ theme: neon, effects: [boom, ok], on: { warn: (m) => warnings.push(m) } });
    const hb = vfx.play(boom);
    const hk = vfx.play(ok, { seed: 5 });
    vfx.setTime(0.3);
    assert.ok(vfx.frame().items.some((i) => i.kind === 'shape'), 'the broken effect draws before it breaks');
    vfx.setTime(0.42);
    const f = vfx.frame();
    const alone = createVfx({ theme: neon, effects: [ok] });
    alone.play(ok, { seed: 5 });
    alone.setTime(0.42);
    const g = alone.frame();
    assert.ok(g.markCount > 0);
    assert.ok(bytes(f).equals(bytes(g)), 'the frame holds exactly what the surviving effect draws alone');
    vfx.frame();
    vfx.update(0.01);
    assert.equal(hb.alive, false);
    assert.equal(hk.alive, true);
    assert.equal(warnings.length, 1, warnings.join(' | '));
    assert.match(warnings[0] ?? '', /aura\.probe-boom.*curve broke/);
  });

  test('an effect whose motion throws is ended in update, setTime and frame; the others keep playing', () => {
    const bad = { ...probe((fx) => {
      fx.shape(glow, { size: 1, color: 'core' });
      fx.motion((age) => { if (age > 0.2) throw new Error('motion broke'); return [age, 0]; });
    }), id: 'aura.probe-moves' };
    const ok = effect('impact.hit-spark');
    for (const how of ['update', 'setTime', 'frame'] as const) {
      const warnings: string[] = [];
      const vfx = createVfx({ theme: neon, effects: [bad, ok], on: { warn: (m) => warnings.push(m) } });
      const h = vfx.play(bad);
      vfx.play(ok, { seed: 5 });
      assert.doesNotThrow(() => {
        if (how === 'update') vfx.update(0.25);
        else if (how === 'setTime') vfx.setTime(0.25);
        else {
          vfx.setTime(0.1);
          vfx.frame();
          vfx.update(0.15);
        }
        vfx.frame();
      }, how);
      assert.equal(h.alive, false, how);
      assert.ok(vfx.frame().markCount > 0, `${how}: the hit spark still draws`);
      assert.equal(warnings.length, 1, `${how}: ${warnings.join(' | ')}`);
    }
  });
});

describe('numbers that are not finite', () => {
  /** Every number a frame holds is finite. */
  function finiteFrame(f: Frame): boolean {
    for (let i = 0; i < f.markCount * 20; i += 1) if (!Number.isFinite(f.marks[i])) return false;
    for (let i = 0; i < f.vertCount * 12; i += 1) if (!Number.isFinite(f.verts[i])) return false;
    for (const item of f.items) {
      if (item.kind === 'shape' && ![...item.pos, ...item.u, ...item.v, ...item.t, ...item.p, ...item.c, item.aspect].every(Number.isFinite)) return false;
      if (item.kind === 'text' && ![...item.pos, ...item.u, ...item.v, ...item.rgba].every(Number.isFinite)) return false;
    }
    return true;
  }

  test('play options that are not finite count as not given: the effect sees finite numbers and draws finite numbers', () => {
    const seen: number[] = [];
    let input = 0;
    const def = probe((fx) => {
      seen.push(fx.intensity, ...(fx.target ?? [0, 0]));
      fx.shape(glow, { size: () => { input = fx.input('a', 7); return 1; }, color: 'core' });
    }, 'sustained');
    const bad = Number.NaN;
    for (const o of [
      { x: bad, y: Number.POSITIVE_INFINITY, z: bad, rotation: bad, scale: bad, seed: bad, offset: bad, target: [bad, 1, bad] as const },
      { intensity: Number.NEGATIVE_INFINITY, scale: Number.POSITIVE_INFINITY, direction: [bad, 0, 1] as const, target: [1, 2, bad] as const, hold: bad },
    ]) {
      const { vfx } = system(def);
      const h = vfx.play(def, o);
      h.moveTo(bad, 3);
      h.aim(Number.POSITIVE_INFINITY, 0);
      h.set('a', bad);
      vfx.update(0.2);
      assert.ok(finiteFrame(vfx.frame()), JSON.stringify(o));
      assert.equal(input, 7, 'a value set to NaN is ignored');
      vfx.setTime(5);
      assert.ok(finiteFrame(vfx.frame()), `${JSON.stringify(o)} at 5 s`);
      assert.equal(h.alive, true, 'a NaN hold counts as no hold');
    }
    assert.ok(seen.every(Number.isFinite), `the effect saw ${seen.join(', ')}`);
  });

  test('a seed that is not finite plays like no seed at all: from the system seed and the play count', () => {
    const def = effect('impact.hit-spark');
    const a = system(def).vfx;
    a.play(def, { seed: Number.NaN });
    const b = system(def).vfx;
    b.play(def);
    a.setTime(0.1);
    b.setTime(0.1);
    assert.ok(bytes(a.frame()).equals(bytes(b.frame())));
  });
});

describe('cue() without a binding', () => {
  test('a loop or sustained effect is held for its duration; hold: Infinity keeps it until stop(); a binding without hold still runs until stopped', () => {
    // The event is answered by the first installed effect that lists it, whichever that is in a library of any size.
    const rain = EFFECTS.find((e) => e.events.includes('weather.rain'));
    assert.ok(rain && (rain.timing === 'loop' || rain.timing === 'sustained'), 'a loop or sustained effect answers weather.rain');
    const run = (vfx: Vfx, o?: PlayOptions): boolean => {
      const h = vfx.cue('weather.rain', o);
      for (let i = 0; i < 100; i += 1) vfx.update(0.1);
      return h.alive;
    };
    assert.equal(run(createVfx({ theme: neon, effects: EFFECTS })), false, 'the fallback play ended by itself');
    assert.equal(run(createVfx({ theme: neon, effects: EFFECTS }), { hold: Number.POSITIVE_INFINITY }), true, 'hold: Infinity');
    assert.equal(run(createVfx({ theme: neon, effects: EFFECTS, events: BINDINGS })), true, 'the binding says nothing about how long');
    const timed = createVfx({ theme: neon, effects: EFFECTS });
    const h = timed.cue('weather.rain');
    let end = 0;
    for (let i = 1; i <= 600 && h.alive; i += 1) {
      timed.update(1 / 60);
      end = timed.time;
    }
    const want = rain.duration + (rain.release ?? 0.3);
    assert.ok(Math.abs(end - want) <= 1 / 60 + 1e-9, `ended at ${end.toFixed(3)} s, expected ${want.toFixed(3)} s`);
  });
});

describe('the flash limiter, flash by flash', () => {
  const screens = (f: Frame): number => f.items.filter((i) => i.kind === 'shape' && i.screen).length;

  test('a looping flash four times a second shows at most three in any second, and a seek back shows the same', () => {
    // One flash layer repeating every 0.25 s, lit for the first fifth of each period.
    const loop = probe((fx) => fx.post(screenTint, { flash: true, color: 'light', alpha: (u) => (u < 0.2 ? 0.8 : 0) }), 'loop', { duration: 0.25, attack: 0 });
    const { vfx } = system(loop);
    vfx.play(loop);
    const starts: number[] = [];
    let was = false;
    for (let i = 0; i < 180; i += 1) {
      vfx.update(1 / 60);
      const on = screens(vfx.frame()) > 0;
      // The limiter counts a flash at the moment its period starts, which the frame that shows it may follow.
      if (on && !was) starts.push(Math.floor(vfx.time / 0.25 + 1e-9) * 0.25);
      was = on;
    }
    for (const t of starts) assert.ok(starts.filter((s) => s > t - 1 + 1e-9 && s <= t + 1e-9).length <= 3, `flashes at ${starts.map((s) => s.toFixed(2)).join(', ')}`);
    assert.ok(starts.length >= 6, `only ${starts.length} flashes in 3 s`);
    // Seeking back to a flash shows what stepping showed.
    for (const t of [0.01, 0.26, 0.51, 0.76, 1.01]) {
      vfx.setTime(t);
      const shown = starts.some((s) => s >= t - 0.06 && s <= t + 1e-9);
      assert.equal(screens(vfx.frame()) > 0, shown, `at ${t} s`);
    }
  });
});

describe('the flash limiter and the clock', () => {
  const screens = (f: Frame): number => f.items.filter((i) => i.kind === 'shape' && i.screen).length;
  const flashAt = (at: number, id: string): EffectDef => ({ ...probe((fx) => fx.post(screenTint, { at, dur: 0.05, flash: true, color: 'light', alpha: 0.8 })), id });
  const four = probe((fx) => {
    for (const at of [0, 0.25, 0.5, 0.75]) fx.post(screenTint, { at, dur: 0.1, flash: true, color: 'light', alpha: 0.8 });
  });

  test('replaying one moment shows its flash every time: after clear(), and after the clock goes back', () => {
    const strike = effect('lightning.strike');
    const cleared = system(strike).vfx;
    const rewound = system(strike).vfx;
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      cleared.clear();
      cleared.setTime(10);
      cleared.play(strike, { seed: 1 });
      cleared.setTime(10.06);
      a.push(screens(cleared.frame()));
      rewound.setTime(10);
      const h = rewound.play(strike, { seed: 1 });
      rewound.setTime(10.06);
      b.push(screens(rewound.frame()));
      h.kill();
    }
    assert.deepEqual(a, [1, 1, 1, 1, 1], 'clear()');
    assert.deepEqual(b, [1, 1, 1, 1, 1], 'setTime back');
  });

  test('flashes are decided as the clock passes them, drawn or not: a seek decides exactly as stepping does', () => {
    // One play with four flashes in a second, stepped with a frame every step, stepped without frames, and seeked.
    const withFrames = system(four).vfx;
    withFrames.play(four);
    const shown: number[] = [];
    for (let i = 1; i <= 60; i += 1) {
      withFrames.update(1 / 60);
      shown.push(screens(withFrames.frame()));
    }
    const noFrames = system(four).vfx;
    noFrames.play(four);
    for (let i = 1; i <= 50; i += 1) noFrames.update(1 / 60);
    assert.equal(screens(noFrames.frame()), shown[49], 'stepped without drawing, then drawn at 0.83 s');
    for (const i of [5, 20, 35, 47, 50]) {
      const seeked = system(four).vfx;
      seeked.play(four);
      seeked.setTime(i / 60);
      assert.equal(screens(seeked.frame()), shown[i - 1], `seeked to ${(i / 60).toFixed(3)} s`);
    }
    assert.equal(shown[47], 0, 'the fourth flash, at 0.75 s, is not shown');
  });

  test('with several plays, a seek decides exactly as stepping did, whatever order the frame draws them in', () => {
    const late = flashAt(0.5, 'aura.probe-late');
    const now = flashAt(0, 'aura.probe-now');
    const defs = [late, now];
    // Stepping: `late` is played at 0 and flashes at 0.5; three `now` are played at 0.2 and flash then.
    const a = system(defs).vfx;
    a.play(late, { z: -1 });
    for (let i = 1; i <= 12; i += 1) a.update(1 / 60);
    for (let i = 0; i < 3; i += 1) a.play(now, { z: 1 });
    for (let i = 13; i <= 31; i += 1) {
      a.update(1 / 60);
      a.frame();
    }
    const view3d: View = { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], groundX: [1, 0, 0], groundY: [0, 0, -1], groundN: [0, 1, 0] };
    const stepped = screens(a.frame(view3d));
    const b = system(defs).vfx;
    b.play(late, { z: -1 });
    b.setTime(a.time - (31 - 12) / 60);
    for (let i = 0; i < 3; i += 1) b.play(now, { z: 1 });
    b.setTime(a.time);
    assert.equal(screens(b.frame(view3d)), stepped);
    assert.equal(stepped, 0, 'the fourth flash in a second (at 0.5 s, after three at 0.2 s) is not shown');
  });
});

describe('soundStop', () => {
  test('is sent only for an effect that has sent a looping sound since the last one', () => {
    const late = probe((fx) => {
      fx.shape(glow, { size: 1, color: 'core' });
      fx.sound('charge', { loop: true, at: 0.5 });
    }, 'sustained');
    const { vfx, log } = system(late);
    const a = vfx.play(late);
    vfx.update(0.1);
    a.kill();
    const b = vfx.play(late);
    vfx.update(0.1);
    b.stop();
    for (let i = 0; i < 10; i += 1) vfx.update(0.1);
    assert.deepEqual(log.stops.map((s) => s.id), [b.id], 'b started its loop during the release; a never started one');
  });
});

describe('setOptions', () => {
  const marks = (f: Frame): Buffer => Buffer.from(f.marks.slice(0, f.markCount * 20).buffer);
  const verts = (f: Frame): Buffer => Buffer.from(f.verts.slice(0, f.vertCount * 12).buffer);
  const screens = (f: Frame): number => f.items.filter((i) => i.kind === 'shape' && i.screen).length;
  const strike = effect('lightning.strike');
  const rain = effect('weather.rain');

  test('reduced motion and density apply to the effects played after the call; running effects keep what they had', () => {
    const given: VfxOptions = { theme: neon, effects: [strike, rain], unit: 1 };
    const live = createVfx(given);
    live.play(rain, { seed: 1 });
    live.setTime(0.28);
    live.play(strike, { seed: 2 });
    live.setTime(0.3);
    live.setOptions({ reducedMotion: true, density: 0.4 });
    assert.notEqual(live.options, given);
    assert.deepEqual([live.options.reducedMotion, live.options.density, live.options.theme], [true, 0.4, neon]);
    assert.deepEqual([given.reducedMotion, given.density], [undefined, undefined], "the caller's object is kept as it was");
    live.play(rain, { seed: 3 });
    live.play(strike, { seed: 4 });
    live.setTime(0.38);
    const both = live.frame();

    // What the two earlier plays draw on a player that never changed, and the two later ones on a player made calm.
    const before = createVfx(given);
    before.play(rain, { seed: 1 });
    before.setTime(0.28);
    before.play(strike, { seed: 2 });
    before.setTime(0.38);
    const a = before.frame();
    const calm = createVfx({ ...given, reducedMotion: true, density: 0.4 });
    calm.setTime(0.3);
    calm.play(rain, { seed: 3 });
    calm.play(strike, { seed: 4 });
    calm.setTime(0.38);
    const b = calm.frame();
    const full = createVfx(given);
    full.setTime(0.3);
    full.play(rain, { seed: 3 });
    full.play(strike, { seed: 4 });
    full.setTime(0.38);
    const c = full.frame();

    assert.ok(marks(both).equals(Buffer.concat([marks(a), marks(b)])), 'marks: the earlier plays as before, the later ones calm');
    assert.ok(verts(both).equals(Buffer.concat([verts(a), verts(b)])), 'ribbons: the same');
    assert.deepEqual([screens(a), screens(b), screens(c), screens(both)], [1, 0, 1, 1], 'the running strike keeps its flash; the new one has none');
    assert.ok(b.markCount < c.markCount, `the later plays drew ${b.markCount} marks calm, ${c.markCount} in full`);
  });

  test('never called, or called with nothing to change, everything stays as it was', () => {
    const given: VfxOptions = { theme: neon, effects: [rain], unit: 1 };
    const vfx = createVfx(given);
    assert.equal(vfx.options, given);
    vfx.setOptions({});
    vfx.setOptions({ density: Number.NaN, reducedMotion: undefined });
    vfx.setOptions({ density: 1, reducedMotion: false });
    assert.equal(vfx.options, given, 'nothing changed, so the options are still the object given');
    vfx.play(rain, { seed: 1 });
    vfx.setTime(0.5);
    const ref = createVfx(given);
    ref.play(rain, { seed: 1 });
    ref.setTime(0.5);
    assert.ok(marks(vfx.frame()).equals(marks(ref.frame())));
  });
});

describe('events at the very start', () => {
  test('reach the host in the first update() after the effect is at age 0, whether it got there by play(), cue() or a seek; never inside those calls', () => {
    const def = probe((fx) => {
      fx.shape(glow, { size: 1, color: 'core' });
      fx.sound('hit');
      fx.feel({ shake: 0.2 });
    }, 'once', { events: ['hit.light'] });
    const starts: [string, (vfx: Vfx) => void][] = [
      ['play()', (vfx) => { vfx.play(def, { seed: 1 }); }],
      ['cue()', (vfx) => { vfx.cue('hit.light', { seed: 1 }); }],
      ['play() and a seek to that moment', (vfx) => { vfx.play(def, { seed: 1 }); vfx.setTime(vfx.time); }],
    ];
    for (const [how, start] of starts) {
      const { vfx, log } = system(def);
      vfx.update(0.5);
      start(vfx);
      vfx.frame();
      assert.equal(log.sounds.length + log.feel.length, 0, `${how}: nothing is sent inside the call`);
      vfx.update(1 / 60);
      assert.deepEqual(log.sounds.map((s) => [s.name, s.t]), [['hit', 0.5 + 1 / 60]], `${how}: the start sound, in the first update`);
      assert.equal(log.feel.length, 1, `${how}: the start feel, in the first update`);
      vfx.update(1 / 60);
      assert.equal(log.sounds.length + log.feel.length, 2, `${how}: and only once`);
    }

    // A seek back to the very start plays the start again, as a seek to just before it does; a seek past it does not.
    const { vfx, log } = system(def);
    vfx.update(0.5);
    vfx.play(def, { seed: 1 });
    for (let i = 0; i < 6; i += 1) vfx.update(0.05);
    for (const [to, heard] of [[0.5, 1], [0.49, 1], [0.501, 0]] as const) {
      log.sounds.length = 0;
      vfx.setTime(to);
      assert.equal(log.sounds.length, 0, `seek to ${to}: nothing is sent inside setTime`);
      vfx.update(1 / 60);
      vfx.update(1 / 60);
      assert.equal(log.sounds.length, heard, `seek to ${to}, then two updates`);
    }
  });
});
