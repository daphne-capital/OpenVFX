import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { skydiveStar } from '../../shapes/ambient-skydive.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'grip' | 'spin' | 'radius' | 'smoke' | 'curl' | 'tighten' | 'diverSize' | 'link' | 'puff';

/** One lap of the hold. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// How far out the ring starts, as a share of its locked radius, before it tightens.
const OUTER = 1.8;

/** The formation, shared by the full and the calm (reduced-motion) version. */
function formation(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const count = Math.round(fx.p.grip);
  // Whole turns per period, so the loop joins up. The calm version turns once.
  const spin = calm ? 1 : Math.round(fx.p.spin);
  const open = fx.p.tighten;
  // The quad holds the widest ring (before it tightens) with room for the divers and the smoke.
  const S = OUTER * R + 0.5;
  // A diver's body radius in units: at most a third of the gap between neighbours, so the arms always have room.
  const chord = 2 * R * Math.sin(Math.PI / count);
  const body = Math.min(0.2 * fx.p.diverSize, 0.17 * chord) * (1 + 0.2 * fx.look.chunk);
  const diver = { count, body: body / S, link: fx.p.link };
  // The ring locks at `open`; before that its radius draws in from OUTER x R and it turns faster, joining the hold's
  // steady turn exactly (the same angle and the same speed) at the lock.
  const v = spin / PERIOD;
  const openPhase = (u: number): number => v * open * (u - 1) - 0.35 * (1 - u) * (1 - u);
  const openRadius = (u: number): number => (R * (1 + (OUTER - 1) * (1 - ease.outCubic(u)))) / S;
  const omega = TAU * v * fx.p.curl;
  // The formation breaks apart over the release: it drifts out and shrinks solid, rather than fading.
  const apart = { size: keys([0, 1], [0.55, 0.8], [1, 0]), p: { radius: (e: number) => 1 + 0.6 * e } };
  const smokeSize = fx.p.puff * (flat ? 0.9 : 2.2);
  const puffs = pix ? keys([0, 0.5], [0.3, 1], [0.85, 0.8], [1, 0]) : keys([0, 0.5], [0.3, 1], [1, 0.3]);

  // ---- the tightening: the ring draws in and the divers close their grips
  fx.shape(skydiveStar, {
    name: 'star', loop: false, dur: open, size: S, color: 'accent', color2: 'secondary', color3: 'core', alpha: 1,
    p: { ...diver, radius: openRadius, phase: openPhase },
  });
  // The smoke drawn in with it: colours streaming from the wide ring and curling to the middle.
  fx.sprites({
    name: 'smoke', loop: false, sprite: 'puff', count: 26 * fx.p.smoke * n, emit: open * 0.7, life: [open * 0.5, open * 0.9],
    from: { shape: 'ring', r: OUTER * R }, speed: 0, orbit: [omega * 1.4, omega * 1.8], pull: { to: [0, 0], over: ramp(0, 0.75, ease.inCubic) },
    size: [0.14 * smokeSize, 0.26 * smokeSize], sizeOver: puffs, alphaOver: pix || flat ? undefined : fade(0.15, 0.45),
    color: ['primary', 'secondary', 'accent'], glow: 0.6,
  });

  // ---- the lock: a ring flashes out from the formation, with sparks
  const lockAt = open;
  if (flat) {
    fx.shape(solidRing, {
      name: 'lock', loop: false, at: lockAt, dur: 0.4, size: S, color: 'core', color2: 'primary', glow: 0,
      p: { radius: (u) => (R * (1 + 0.6 * ease.outCubic(u))) / S, width: ramp(0.07 * fx.look.chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'lock', loop: false, at: lockAt, dur: 0.4, size: S, color: 'core', color2: 'primary', glow: 0.9, alpha: keys([0, 0.9], [1, 0]),
      p: { radius: (u) => (R * (1 + 0.6 * ease.outCubic(u))) / S, width: ramp(0.06, 0.012), bloom: 0.8 },
    });
  }
  fx.sprites({
    name: 'lock', loop: false, at: lockAt, sprite: 'spark', count: 6 * count * n, life: [0.2, 0.4], from: { shape: 'ring', r: R },
    speed: [1.5, 3.2], drag: 4, size: [0.04, 0.08], aspect: [2.5, 4], sizeOver: ramp(1, 0.2), color: ['core', 'accent'], glow: 1,
  });

  // ---- the hold: the locked star turning, its colours curling in round it
  if (soft) {
    fx.shape(glow, {
      name: 'glow', at: open, size: R * 1.5 + 0.4, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.2 + 0.05 * Math.sin(u * TAU), p: { power: 1.8 }, close: { size: keys([0, 1], [1, 0]), alpha: keys([0, 1], [0.8, 0]) },
    });
  }
  fx.shape(skydiveStar, {
    name: 'star', at: open, size: S, color: 'accent', color2: 'secondary', color3: 'core', alpha: 1,
    p: { ...diver, radius: R / S, phase: (u) => u * spin }, close: apart,
  });
  // Three streams, one to a colour, each born outside the ring and drawn in toward the middle as the star turns under them.
  // Their longest life is a whole period, so a baked loop closes.
  const roles = ['primary', 'secondary', 'accent'] as const;
  roles.forEach((role, i) => {
    fx.sprites({
      name: 'smoke', sprite: 'puff', rate: (15 * fx.p.smoke * n) / 3, life: [1, PERIOD],
      from: { shape: 'arc', r: R * 1.75, a0: (i * TAU) / 3, a1: (i * TAU) / 3 + TAU / 3 - 0.2 }, speed: 0, orbit: [omega * 0.9, omega * 1.1],
      pull: { to: [0, 0], over: ramp(0, 0.88, ease.inOut) }, size: [0.12 * smokeSize, 0.22 * smokeSize], sizeOver: puffs,
      alphaOver: pix || flat ? undefined : bump(0.3), color: [role, role, 'core'], glow: 0.6, close: { size: keys([0, 1], [0.4, 0]) },
    });
  });

  fx.light({ name: 'light', at: open, color: 'primary', intensity: (u) => 0.55 + 0.1 * Math.sin(u * TAU), radius: 2.4 * R + 1 });

  // ---- the break: the grips let go and the colours fly out
  if (flat) {
    fx.shape(solidRing, {
      name: 'lock', when: 'stop', dur: 0.4, size: S, color: 'core', color2: 'primary', glow: 0,
      p: { radius: (u) => (R * (1 + 0.8 * ease.outCubic(u))) / S, width: ramp(0.06 * fx.look.chunk, 0) },
    });
  }
  fx.sprites({
    name: 'smoke', when: 'stop', sprite: 'puff', count: 14 * fx.p.smoke * n, emit: 0.1, life: [0.25, 0.4], from: { shape: 'ring', r: R },
    speed: [1.8, 3.4], drag: 3, size: [0.1 * smokeSize, 0.2 * smokeSize], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
    color: ['primary', 'secondary', 'accent'], glow: 0.6,
  });

  fx.sound('whoosh', { loop: true, volume: 0.22 });
  fx.sound('pop', { at: lockAt, volume: 0.6 });
  fx.sound('sweep', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.extreme-sports',
  title: 'Skydiver star',
  category: 'ambient',
  kind: 'orbit',
  objects: ['star'],
  use: 'Skydivers grip wrists and spin into a flat star while coloured smoke curls in until the formation locks. Play it over the jump scene and stop it when the formation breaks.',
  find: {
    en: ['skydiver formation', 'star formation', 'freefall', 'skydiving ring', 'coloured smoke spin', 'wrist grip', 'sky dive', 'team formation'],
    zh: ['跳伞队形', '自由落体', '星形队形', '彩烟旋转', '空中造型'],
  },
  events: ['absorb', 'charge.gather'],
  source: 'extreme-sports/star-grip-ring',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 2.4,
  extentMax: 4.2,
  params: {
    grip: { default: 4, min: 3, max: 8, about: 'Skydivers in the ring, rounded to a whole number.' },
    spin: { default: 1, min: 1, max: 4, about: 'Turns the locked star makes in each two-second loop, rounded to a whole number so the loop has no jump.' },
    radius: { default: 1, min: 0.6, max: 1.8, about: 'Radius of the locked ring in units, from a tight knot to a wide star.' },
    smoke: { default: 1, min: 0, max: 3, about: 'How much coloured smoke curls round the star; 0 for none.' },
    curl: { default: 1, min: 0.5, max: 2, about: 'How fast the smoke winds round the ring, as a share of the star\'s own turn.' },
    tighten: { default: 0.9, min: 0.4, max: 1.4, about: 'Seconds the ring takes to draw in and lock.' },
    diverSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of each diver: limbs and helmet.' },
    link: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the grips joining the divers.' },
    puff: { default: 1, min: 0.6, max: 1.8, about: 'Size of each puff of smoke.' },
  },
  variants: {
    rainbow: {
      about: 'A six-diver star trailing four bright colours of smoke.',
      colors: ['#ff3b3b', '#ffd23b', '#3bd1ff', '#b13bff'], params: { grip: 6, smoke: 1.6 },
    },
    tight: {
      about: 'A small, fast knot of divers that locks almost at once.',
      params: { radius: 0.7, spin: 4, curl: 2, tighten: 0.5, diverSize: 0.8 },
    },
    lazy: {
      about: 'A wide, slow star with big drifting smoke and a long, easy lock.',
      params: { radius: 1.6, spin: 1, curl: 0.6, tighten: 1.4, smoke: 2, puff: 1.5 },
    },
    gold: {
      about: 'An eight-diver star in gold and white with fine smoke.',
      colors: ['#ffc93c', '#ff9f1c', '#fff2b0', '#ffffff'], params: { grip: 8, radius: 1.4, puff: 0.7, link: 1.4 },
    },
    greenLock: {
      about: 'A fast-spinning ring of divers in green with a bright glow that flashes as it locks.',
      colors: ['#2bff6a', '#9dff3b', '#3bffc8', '#eaffef'], params: { spin: 3, smoke: 0.5, tighten: 0.7, link: 1.5 },
    },
    bare: {
      about: 'Just the divers and their grips: no smoke, a quick lock.',
      params: { smoke: 0, tighten: 0.5 }, parts: { glow: { off: true } },
    },
  },
  build(fx) {
    formation(fx, false);
  },
  // Reduced motion: the star turns once a loop and the smoke thins; the ring still draws in and locks.
  reduced(fx) {
    formation(fx, true);
  },
});
