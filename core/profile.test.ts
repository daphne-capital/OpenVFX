import assert from 'node:assert/strict';
import { test } from 'node:test';
import blast from '../effects/explosion/blast.ts';
import anvil from '../effects/impact/anvil-sparks.ts';
import crumbs from '../effects/impact/bouncing-crumbs.ts';
import hit from '../effects/impact/hit-spark.ts';
import direction from '../effects/screen/damage-direction.ts';
import health from '../effects/screen/low-health.ts';
import column from '../effects/smoke/column.ts';
import warning from '../effects/ui/map-warning-ring.ts';
import progress from '../effects/ui/progress-icon.ts';
import { fire } from '../elements/index.ts';
import { glow, ring } from '../shapes/basic.ts';
import { ripple } from '../shapes/warp.ts';
import { neon } from '../themes/neon.ts';
import { programsOf } from './describe.ts';
import type { Frame } from './frame.ts';
import { MARK_FLOATS } from './glsl.ts';
import { createVfx } from './player.ts';
import { sizeClass } from './profile.ts';
import type { EffectDef, PlayOptions, VfxOptions, View } from './types.ts';

// Use the real build and make the test independent of which definitions have been tagged in the catalogue.
const tagged: EffectDef = { ...hit, roles: { burst: 'ornament', ring: 'cue', sparks: 'physical', light: 'light' } };
const plain: EffectDef = { ...hit, roles: undefined };
const hide = { burst: { off: true }, ring: { off: true } };
const top = { view: 'top' } as const;
const real = { look: 'real' } as const;
const noCues = { ...real, hideCues: true } as const;
const warnings: EffectDef[] = [
  { ...progress, roles: { well: 'cue', fill: 'cue', rim: 'cue', check: 'cue' } },
  { ...health, roles: { vignette: 'cue', veins: 'cue', pulseRim: 'cue' } },
  { ...warning, roles: { rim: 'cue', lining: 'cue', echo: 'cue' } },
  { ...direction, roles: { wedge: 'cue', rim: 'cue', notch: 'cue' } },
];
const impact: EffectDef = { ...hit, roles: { burst: 'cue', ring: 'cue', sparks: 'physical', embers: 'physical', light: 'light' } };

function draw(def: EffectDef, game: Partial<VfxOptions> = {}, play: PlayOptions = {}, t = 0.08, view?: View) {
  const vfx = createVfx({ theme: neon, effects: [def], lights: true, ...game });
  const handle = vfx.play(def.id, { seed: 7, ...play });
  assert.ok(handle.alive);
  vfx.setTime(t);
  return { vfx, handle, frame: vfx.frame(view) };
}

const marks = (frame: Frame) => frame.marks.slice(0, frame.markCount * MARK_FLOATS);
const axis = (frame: Frame, index: number) => Array.from({ length: frame.markCount }, (_, i) => frame.marks[i * MARK_FLOATS + index]!);
const shapes = (frame: Frame) => frame.items.filter(item => item.kind === 'shape').map(item => item.def.name);

test('no profile, an empty profile and the conventional defaults draw the same frame', () => {
  const options = { theme: neon, effects: [tagged] };
  assert.equal(createVfx(options).options, options);
  const base = draw(tagged).frame;
  for (const profile of [{}, { view: 'side', look: 'game', quality: 'high', size: 'normal' }] as const) {
    assert.deepEqual(draw(tagged, { profile }).frame, base);
  }
  assert.deepEqual(shapes(base), ['burst', 'ring']);
  assert.ok(base.lights.length && base.markCount);
});

test('small, tiny and real keep gameplay cues, including effects made entirely of cues', () => {
  for (const profile of [{ size: 'small' }, { size: 'tiny' }, real] as const) {
    for (const def of warnings) {
      const frame = draw(def, { profile }, {}, 0.4).frame;
      const base = draw(def, {}, {}, 0.4).frame;
      assert.ok(base.items.length > 0, def.id);
      assert.deepEqual(frame.items.map(i => i.kind), base.items.map(i => i.kind), def.id);
    }
    assert.deepEqual(shapes(draw(impact, { profile }).frame), ['burst', 'ring']);
  }
  assert.deepEqual(shapes(draw(impact, { profile: { hideCues: true } }).frame), []);
  assert.deepEqual(shapes(draw(impact, { profile: noCues }, { parts: { ring: { off: false } } }).frame), ['ring']);
});

test('hideCues keeps a ring when the warp has no drawable fallback', () => {
  const wave = (withShape: boolean): EffectDef => ({
    ...hit, roles: { signal: 'cue', wave: 'physical' },
    build(fx) {
      fx.shape(ring, { name: 'signal', size: 1, color: 'primary' });
      fx.post(ripple, { name: 'wave', anchored: true, fallback: withShape ? { shape: glow, spec: { size: 1, color: 'primary' } } : 'none' });
    },
  });
  assert.deepEqual(shapes(draw(wave(false), { profile: noCues }).frame), [ring.name]);
  assert.deepEqual(shapes(draw(wave(false), { profile: noCues, sceneImage: true }).frame), [ripple.name]);
  assert.deepEqual(shapes(draw(wave(true), { profile: noCues }).frame), [glow.name]);
});

test('profile switches cannot remove the last visible part, even when cues are explicitly hidden', () => {
  for (const def of warnings) {
    assert.ok(draw(def, { profile: noCues }, {}, 0.4).frame.items.length > 0, def.id);
  }
  const ornaments: EffectDef = { ...warning, roles: { rim: 'ornament', lining: 'ornament', echo: 'ornament' } };
  assert.ok(draw(ornaments, { profile: real }, {}, 0.4).frame.items.length > 0);
  const mixed: EffectDef = { ...warning, roles: { rim: 'ornament', lining: 'cue', echo: 'physical' } };
  for (const play of [{ params: { embers: 0 }, parts: { sparks: { off: true } } }, { density: 0 }]) {
    const frame = draw(impact, { profile: noCues }, play).frame;
    assert.equal(frame.markCount, 0);
    assert.deepEqual(shapes(frame), ['burst', 'ring']);
  }
  const play = { parts: { echo: { off: true } } };
  assert.deepEqual(draw(mixed, { profile: noCues }, play, 0.4).frame,
    draw(mixed, {}, { saturation: 0.85, parts: { ...play.parts, rim: { off: true } } }, 0.4).frame);
});

test('real is equivalent to a named part restyle, preserves lights and matter, and skips untagged definitions', () => {
  const withCue = draw(tagged, { profile: real }).frame;
  assert.deepEqual(shapes(withCue), ['ring']);
  assert.deepEqual(withCue, draw(tagged, {}, { parts: { burst: { off: true } }, saturation: 0.85 }).frame);
  const { frame } = draw(tagged, { profile: noCues });
  assert.deepEqual(frame, draw(tagged, {}, { parts: hide, saturation: 0.85 }).frame);
  assert.deepEqual(shapes(frame), []);
  assert.equal(frame.lights.length, 1);
  assert.notDeepEqual(marks(frame), marks(draw(tagged).frame));
  for (const def of [plain, { ...plain, roles: {} }]) assert.deepEqual(draw(def, { profile: real }).frame, draw(def).frame);
});

test('an explicit style, a binding, a play and a live restyle can replace profile defaults, including with 1', () => {
  const styles = Object.freeze({ '*': { saturation: 1, parts: { ring: { off: false } } }, [tagged.id]: { gravity: 1 } });
  const vfx = createVfx({ theme: neon, effects: [], lights: true, profile: { ...top, ...noCues }, styles,
    events: { blow: { effect: tagged.id, parts: { burst: { off: false } } } } });
  vfx.add(tagged);
  const handle = vfx.cue('blow', { seed: 7 });
  vfx.setTime(0.08);
  assert.deepEqual(vfx.frame(), draw(tagged).frame);
  assert.equal(vfx.options.styles, styles);
  const play = draw(tagged, { profile: { ...top, ...noCues } }, { gravity: 1, saturation: 1 });
  assert.deepEqual(play.frame, draw(tagged, {}, { parts: hide }).frame);
  play.handle.style({ parts: { ring: { off: false } } });
  assert.deepEqual(shapes(play.vfx.frame()), ['ring']);
  handle.kill();
  const run = draw(tagged, { profile: top });
  run.handle.style({ gravity: 1 });
  assert.deepEqual(run.vfx.frame(), draw(tagged).frame);
});

test('warm-up follows profile part switches and the styles that override them', () => {
  const game = { theme: neon, effects: [tagged], profile: noCues };
  const programs = (options: VfxOptions) => [...programsOf(options)].map(p => p.shape?.name ?? p.kind);
  assert.deepEqual(programs({ ...game, profile: real }), ['ring', 'marks']);
  assert.deepEqual(programs(game), ['marks']);
  // The chip variant switches the ring off explicitly, leaving the burst as its only fallback.
  assert.deepEqual(programs({ ...game, density: 0 }), ['ring', 'marks', 'burst']);
  assert.deepEqual(programs({ ...game, effects: [impact], density: 0 }), ['burst', 'ring', 'marks']);
  assert.deepEqual(programs({ ...game, styles: { '*': { parts: { ring: { off: false } } } } }), ['ring', 'marks']);
});

test('size and quality multiply the global budget without changing the unit; small views omit detail only', () => {
  for (const [size, pixels, detail] of [['tiny', 11.9, 0.5], ['small', 12, 0.75], ['normal', 32, 1], ['large', 80, 1], ['huge', 160, 1]] as const) {
    assert.equal(sizeClass(pixels), size);
    for (const [quality, factor] of [['low', 0.5], ['mid', 0.75], ['high', 1]] as const) {
      const density = detail * factor;
      const expected = draw(tagged, { density, unit: 48 }, size === 'tiny' ? { parts: { burst: { off: true } } } : {}).frame;
      const hidden = draw(tagged, { density, unit: 48 }, { parts: hide, saturation: 0.85 }).frame;
      for (const value of [size, pixels]) {
        const { vfx, frame } = draw(tagged, { unit: 48, profile: { size: value, quality } });
        assert.equal(vfx.options.density, density);
        assert.deepEqual(frame, expected);
        assert.deepEqual(draw(tagged, { unit: 48, profile: { ...noCues, size: value, quality } }).frame, hidden);
      }
    }
  }
  assert.deepEqual(draw(plain, { profile: { size: 9 } }).frame, draw(plain, { density: 0.5 }).frame);
  assert.deepEqual(draw(plain, { profile: { quality: 'low' }, density: 0 }).frame, draw(plain, { density: 0 }).frame);
});

test('invalid profile values warn once per field and fall back without mutating the caller', () => {
  const bad = Object.freeze({ view: 'TOP', look: 'photo', quality: 'ultra', size: 'medium', backdrop: 'grey', ambient: 'red', hideCues: 'yes' });
  const messages: string[] = [];
  const profile = bad as unknown as VfxOptions['profile'];
  const { vfx, frame, handle } = draw(impact, { profile, on: { warn: m => messages.push(m) } });
  assert.deepEqual(frame, draw(impact).frame);
  assert.deepEqual(vfx.options.profile, {});
  handle.style({ gravity: 1 });
  vfx.play(impact.id);
  vfx.setTime(0.1);
  vfx.frame();
  assert.equal(messages.length, Object.keys(bad).length);
  for (const [field, value] of Object.entries(bad)) {
    assert.equal(messages.filter(m => m.includes(`profile.${field}`) && m.includes(value)).length, 1);
  }
});

test('size needs a known class or positive finite pixels; other valid defaults survive fallback', () => {
  assert.equal(sizeClass(undefined), 'normal');
  assert.equal(sizeClass(0.1), 'tiny');
  for (const size of [0, -3, NaN, Infinity, -Infinity, 'medium', null] as const) {
    const profile = { size, view: 'top', quality: 'mid' } as unknown as NonNullable<VfxOptions['profile']>;
    assert.equal(sizeClass(profile.size), 'normal');
    const warnings: string[] = [];
    const { vfx, frame } = draw(tagged, { profile, on: { warn: m => warnings.push(m) } });
    assert.deepEqual(vfx.options.profile, { view: 'top', quality: 'mid' });
    assert.deepEqual(frame, draw(tagged, { profile: { view: 'top', quality: 'mid' } }).frame);
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0]!.includes('profile.size') && warnings[0]!.includes(String(size)));
  }
});

test('backdrop resolves before theme colours; auto waits for the host, and ambient reaches the frame without a recolour', () => {
  const profile = Object.freeze({ backdrop: 'light', ambient: '#aBcDEF' } as const);
  const { vfx, frame } = draw(hit, { profile });
  assert.equal(vfx.options.backdrop, 'light');
  assert.equal(vfx.look.backdrop, 'light');
  assert.equal(frame.ambient, profile.ambient);
  assert.deepEqual(marks(frame), marks(draw(hit, { backdrop: 'light' }).frame));
  assert.notDeepEqual(marks(frame), marks(draw(hit).frame));
  vfx.setOptions({ density: 0.6 });
  assert.equal(vfx.options.profile?.ambient, profile.ambient);
  assert.equal(vfx.frame().ambient, profile.ambient);
  const messages: string[] = [];
  const automatic = draw(hit, { profile: { backdrop: 'auto', ambient: '#abc' }, on: { warn: m => messages.push(m) } });
  assert.equal(messages.length, 1);
  assert.match(messages[0]!, /profile\.ambient.*#abc/);
  assert.equal(automatic.vfx.options.profile?.backdrop, 'auto');
  assert.deepEqual(automatic.frame, draw(hit).frame);
  assert.deepEqual(draw(hit, { profile: { backdrop: 'dark' } }).frame, draw(hit).frame);
  assert.deepEqual(draw(hit, { profile: { backdrop: 'light' }, backdrop: 'dark' }).frame, draw(hit).frame);
});

test('iso flattens only the ground; a 3D host supplies its own ground and view axes', () => {
  const iso = draw(blast, { profile: { view: 'iso' } });
  assert.equal(iso.vfx.options.groundSquash, 0.5);
  assert.deepEqual(iso.frame, draw(blast, { groundSquash: 0.5 }).frame);
  const ground = iso.frame.items.find(item => item.kind === 'shape' && item.def.name === 'ring');
  assert.ok(ground?.kind === 'shape');
  assert.equal(ground.v[1], ground.u[0] * 0.5);
  assert.deepEqual(draw(blast, { profile: { view: 'iso' }, groundSquash: 1 }).frame, draw(blast).frame);
  const camera: View = { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], groundX: [1, 0, 0], groundY: [0, 0, -1], groundN: [0, 1, 0] };
  const world = draw(blast, { profile: { view: '3d' } }, {}, 0.08, camera).frame;
  assert.deepEqual(world, draw(blast, {}, {}, 0.08, camera).frame);
  assert.deepEqual(world.ground, camera.groundN);
  assert.ok(world.items.some(item => item.kind === 'shape' && item.def.name === 'ring' && item.v[2] < 0));
});

test('top removes gravity from aimed sprites and stepped sims; explicit gravity overrides it', () => {
  for (const def of [hit, crumbs]) {
    const play = { rotation: 0.4 };
    const zero = draw(def, {}, { ...play, gravity: 0 }, 0.14).frame;
    const normal = draw(def, {}, play, 0.14).frame;
    assert.notDeepEqual(marks(normal), marks(zero));
    assert.deepEqual(draw(def, { profile: top }, play, 0.14).frame, zero);
    assert.deepEqual(draw(def, { profile: top, gravity: 1 }, play, 0.14).frame, normal);
    assert.deepEqual(draw(def, { profile: top, styles: { '*': { gravity: 1 } } }, play, 0.14).frame, normal);
  }
});

test('top spreads rising smoke and upward flecks across both axes, deterministically on replay', () => {
  for (const [def, age, play] of [[column, 1.35, {}], [anvil, 0.2, { parts: { sparks: { off: true } } }]] as const) {
    const side = draw(def, {}, { ...play, gravity: 0 }, age).frame;
    const { vfx, frame } = draw(def, { profile: top }, play, age);
    assert.ok(axis(side, 1).every(y => y > 0));
    assert.equal(frame.markCount, side.markCount);
    for (const i of [0, 1]) {
      const values = axis(frame, i);
      assert.ok(Math.min(...values) < -0.1 && Math.max(...values) > 0.1);
    }
    const snapshot = marks(frame);
    vfx.setTime(0.04); vfx.frame(); vfx.setTime(age);
    assert.deepEqual(marks(vfx.frame()), snapshot);
  }
});

test('top does not turn lift into sideways drift on aimed fire shots', () => {
  for (const [dir, space] of [[0, undefined], [0.4, undefined], [Math.PI / 2, 'ground']] as const) {
    const shot: EffectDef = { ...hit, build(fx) {
      fx.sprites({ name: 'bolt', sprite: 'spark', count: 16, life: 1, dir, space, spread: 0, speed: 3, color: 'primary', size: 0.1 });
    } };
    const game = { profile: top, element: fire };
    const { frame } = draw(shot, game, { jitter: 0 }, 0.2);
    assert.equal(frame.markCount, 16);
    assert.deepEqual(marks(frame), marks(draw(shot, game, { jitter: 0, lift: 0 }, 0.2).frame));
    assert.ok(axis(frame, 0).every(x => Math.abs(x - 0.6 * Math.cos(dir)) < 1e-6));
    assert.ok(axis(frame, 1).every(y => Math.abs(y - 0.6 * Math.sin(dir)) < 1e-6));
  }
});

test('top turns even lift alone into radial acceleration, keeps wind, and respects ground bearings', () => {
  const puff: EffectDef = { ...hit, build(fx) {
    fx.sprites({ name: 'puff', sprite: 'puff', count: 32, life: 1, color: 'primary', size: 0.1 });
  } };
  const { frame } = draw(puff, { profile: top, element: fire }, { wind: 2, jitter: 0 }, 0.25);
  const x = axis(frame, 0);
  const y = axis(frame, 1);
  assert.ok(Math.min(...y) < 0 && Math.max(...y) > 0);
  for (let i = 0; i < x.length; i++) {
    assert.ok(Math.abs(Math.hypot(x[i]! - 0.0625, y[i]!) - 0.5 * fire.lift * 0.25 ** 2) < 1e-6);
  }
  const ground: EffectDef = { ...hit, build(fx) {
    fx.sprites({ name: 'north', sprite: 'spark', space: 'ground', dir: Math.PI / 2, spread: 0, speed: 2, life: 1, color: 'primary', size: 0.1 });
  } };
  assert.deepEqual(draw(ground, { profile: top }).frame, draw(ground).frame);
});
