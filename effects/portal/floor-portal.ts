import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { floorColumn, floorRim, floorWell } from '../../shapes/floor-portal.ts';

type Param = 'radius' | 'spin' | 'arms' | 'depth' | 'rim' | 'column' | 'motes' | 'voidSize';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Radius of the floor disc inside its quad, leaving room outside for the soft halo without border clipping.
const DISC = 0.78;
// Brief: opens from a point in 0.4 s with a ring flash.
const OPEN = 0.4;
// Brief: on stop the disc closes to a point with a pop.
const RELEASE = 0.5;
// Share of the release when the disc finishes pinching to a point and pops, leaving clean silence before RELEASE ends.
const PINCH = 0.56;

/** Pinches the standing floor disc shut to a point over the release, with a brief swell before collapsing. */
function closePinch(e: number): number {
  if (e < 0.12) return 1 + 0.08 * ease.out(e / 0.12);
  if (e >= PINCH) return 0;
  const x = (e - 0.12) / (PINCH - 0.12);
  return 1.08 * (1 - ease.inCubic(x));
}

/** Both normal and reduced-motion versions share one builder; `calm` holds the spiral steady while motes drift gently in. */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const quad = R / DISC;
  const arms = Math.round(fx.p.arms);
  const depth = Math.round(fx.p.depth);
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const sink = calm ? 0 : 2;
  const omega = (TAU * spin) / PERIOD;
  const phase = fx.rand.next();
  const rimW = 0.052 * fx.p.rim;
  const soft = fx.look.edge > 0.2;
  const col = fx.p.column;
  const colH = (1.62 + 0.56 * R) * col;
  const wellBase = { radius: DISC, voidSize: fx.p.voidSize, arms, depth, phase };
  const drain = (u: number): number => u ** 1.4;
  // Drop standing shape alpha cleanly after pinch reaches 0 so nothing lingers in stepped themes.
  const shutAlpha = keys([0, 1], [PINCH, 1], [PINCH + 0.04, 0]);
  const shrinkOut = { size: keys([0, 1], [0.36, 0]) };

  // ---- 1. Opening (0 -> 0.4 s): disc grows from a point on the floor with a bright ring flash.
  // Ends at the standing loop's exact angle and contour phase so the hand-off at OPEN is invisible.
  const introTurn = (u: number): number => spin * (u - 1) * (OPEN / PERIOD) - (calm ? 0 : 0.25 * (1 - u) ** 2);
  const introShift = (u: number): number => sink * (u - 1) * (OPEN / PERIOD);
  const introSize = (u: number): number => quad * (0.04 + 0.96 * ease.outBack(u));

  fx.shape(floorWell, {
    name: 'well',
    space: 'ground',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'dark',
    glow: 0.08,
    alpha: fade(0.08, 0),
    p: { ...wellBase, spin: 0, sink: 0, turn: introTurn, shift: introShift },
  });
  fx.shape(floorRim, {
    name: 'rim',
    space: 'ground',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'primary',
    color2: 'core',
    glow: soft ? 0.85 : 0.15,
    alpha: fade(0.08, 0),
    p: { ...wellBase, rim: rimW, spin: 0, sink: 0, turn: introTurn, shift: introShift },
  });
  // Ring flash expanding outward across the floor as the portal opens from a point.
  fx.shape(ring, {
    name: 'flash',
    space: 'ground',
    loop: false,
    dur: 0.36,
    size: R * 1.48 * Math.min(1.2, 0.85 + 0.15 * k),
    color: 'primary',
    color2: 'core',
    glow: soft ? 1 : 0.25,
    alpha: soft ? fall(0.18, ease.out) : keys([0, 1], [0.85, 1], [1, 0]),
    p: { radius: ramp(0.08, 0.88, ease.outCubic), width: ramp(0.2, 0, ease.out), bloom: soft ? 0.7 : 0 },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'flash',
      space: 'ground',
      loop: false,
      dur: 0.2,
      size: R * 0.95,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: ramp(0.85, 0, ease.out),
    });
  }
  fx.light({ name: 'light', loop: false, dur: 0.42, color: 'primary', intensity: ramp(1.6, 0, ease.out), radius: R * 3.8 });

  // ---- 2. Standing floor portal (at: OPEN, seamless 2 s loop).
  const spinUp = (e: number): number => 1 + (calm ? 0 : (spin || 1) * (RELEASE / PERIOD) * (e + 3.0 * e * e));
  const sinkUp = (e: number): number => 1 + (calm ? 0 : 2.2 * e * e);

  fx.shape(floorWell, {
    name: 'well',
    space: 'ground',
    at: OPEN,
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'dark',
    glow: 0.08,
    p: { ...wellBase, spin, sink, turn: 1, shift: 1 },
    close: { size: closePinch, alpha: shutAlpha, p: { turn: spinUp, shift: sinkUp } },
  });
  fx.shape(floorRim, {
    name: 'rim',
    space: 'ground',
    at: OPEN,
    size: quad,
    color: 'primary',
    color2: 'core',
    glow: soft ? 0.85 : 0.15,
    p: { ...wellBase, rim: rimW, spin, sink, turn: 1, shift: 1 },
    close: { size: closePinch, alpha: shutAlpha, p: { turn: spinUp, shift: sinkUp } },
  });

  // Faint vertical column of light rising upward off the floor opening.
  if (col > 0.04) {
    const colW = R * 1.06;
    const colStr = Math.min(1, 0.62 + 0.28 * col);
    // Opening fade-in column rising smoothly out of the growing floor disc.
    fx.shape(floorColumn, {
      name: 'column',
      loop: false,
      at: 0.06,
      dur: OPEN - 0.06,
      pos: [0, colH * 0.56],
      size: [colW, colH * 0.62],
      color: 'primary',
      color2: 'core',
      glow: soft ? 0.85 : 0.14,
      alpha: fade(0.35, 0),
      p: { width: ramp(0.2, 0.72, ease.outCubic), strength: ramp(0.15, colStr, ease.out), reach: ramp(0.12, 1, ease.outCubic), rise: 0 },
    });
    // Standing looping light column, collapsing downward into the closing floor portal on stop.
    const colClose = PINCH * 0.68;
    fx.shape(floorColumn, {
      name: 'column',
      at: OPEN,
      pos: [0, colH * 0.56],
      size: [colW, colH * 0.62],
      color: 'primary',
      color2: 'core',
      glow: soft ? 0.85 : 0.14,
      p: { width: 0.72, strength: colStr, reach: 1, rise: calm ? 0 : 2 },
      close: {
        alpha: keys([0, 1], [colClose, 1], [colClose + 0.04, 0]),
        p: {
          width: keys([0, 1], [colClose, 0]),
          reach: keys([0, 1], [colClose, 0]),
          strength: keys([0, 1], [colClose * 0.85, 0.5], [colClose, 0]),
        },
      },
    });
  }

  // ---- 3. Motes drawn IN AND DOWN into the floor portal (max life 1.0 s divides PERIOD 2.0 s cleanly).
  if (fx.p.motes >= 1) {
    const airRate = fx.p.motes * 0.62 * n;
    const rimRate = fx.p.motes * 0.38 * n;
    const moteSize = keys([0, 0.15], [0.15, 1], [0.82, 0.65], [1, 0.1]);

    // Elevated motes around and above the portal falling under real gravity while pulled inward into the pit.
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: airRate,
      life: [0.65, 1],
      from: { shape: 'box', w: R * 2.4, h: Math.max(0.95, colH * 0.9), at: [0, Math.max(0.65, colH * 0.62)] },
      speed: 0,
      gravity: 2.2,
      pull: { to: [0, 0], over: drain },
      wobble: { amp: calm ? 0.04 : 0.14 * R, freq: 1.4 },
      size: [0.065, 0.115],
      sizeOver: moteSize,
      alphaOver: fade(0.08, 0.2),
      color: ['core', 'core', 'primary', 'secondary'],
      glow: soft ? 1 : 0.25,
      close: shrinkOut,
    });

    // Ground-plane motes around the rim spiralling inward along the floor into the opening.
    fx.sprites({
      name: 'motes',
      space: 'ground',
      sprite: 'mote',
      rate: rimRate,
      life: [0.6, 1],
      from: { shape: 'ring', r: R * 1.2 },
      speed: 0,
      orbit: calm ? 0 : [omega * 0.9, omega * 1.45],
      pull: { to: [0, 0], over: drain },
      size: [0.056, 0.095],
      sizeOver: moteSize,
      alphaOver: fade(0.06, 0.22),
      color: ['core', 'core', 'primary'],
      glow: soft ? 1 : 0.22,
      close: shrinkOut,
    });
  }

  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 0.85 + 0.15 * Math.cos(u * TAU * 2),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.15, 1.3], [PINCH, 0]) },
  });

  // ---- 4. Closing pop on stop: as the floor disc reaches a point at PINCH, a crisp pop ring and tiny burst snap out.
  const popAt = RELEASE * (PINCH - 0.02);
  const popDur = RELEASE * 0.24;
  fx.shape(ring, {
    name: 'flash',
    space: 'ground',
    when: 'stop',
    at: popAt,
    dur: popDur,
    size: R * 0.95 * Math.min(1.2, 0.85 + 0.15 * k),
    color: 'primary',
    color2: 'core',
    glow: soft ? 1 : 0.25,
    alpha: soft ? keys([0, 0.95], [0.45, 0.7], [1, 0]) : keys([0, 1], [0.74, 1], [0.78, 0], [1, 0]),
    p: { radius: ramp(0.08, 0.82, ease.outCubic), width: soft ? ramp(0.24, 0, ease.out) : ramp(0.24, 0.06, ease.out), bloom: soft ? 0.7 : 0 },
  });
  if (fx.p.motes >= 1) {
    fx.sprites({
      name: 'motes',
      space: 'ground',
      when: 'stop',
      at: popAt,
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.motes * 0.45 * k)),
      emit: 0.015,
      life: [0.08, Math.max(0.09, popDur - 0.02)],
      from: { shape: 'point' },
      speed: [2.2 * R * (calm ? 0.55 : 1), 4.6 * R * (calm ? 0.55 : 1)],
      drag: 6,
      size: [0.055, 0.09],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      alphaOver: soft ? fall(0.35) : keys([0, 1], [0.85, 1], [1, 0]),
      color: ['core', 'primary'],
      glow: soft ? 1 : 0.25,
    });
  }

  fx.sound('whoosh', { at: 0, pitch: 0.88, volume: 0.55 });
  fx.sound('portal', { loop: true, volume: 0.75 });
  fx.sound('pop', { when: 'stop', at: popAt, pitch: 1.05, volume: 0.78 });
}

export default defineEffect({
  id: 'portal.floor-portal',
  title: 'Floor portal',
  category: 'portal',
  kind: 'vortex',
  objects: [],
  use: 'A flat glowing portal opens on the ground for characters or objects to drop into or rise out of. Play it on the floor and stop it to close it with a pop.',
  find: {
    en: ['floor portal', 'ground portal', 'trapdoor portal', 'warp pad', 'sinkhole portal', 'teleport circle', 'floor vortex', 'drop portal'],
    zh: ['地面传送门', '地板传送门', '地面漩涡', '传送阵', '坠落传送门', '地面光门'],
  },
  events: ['teleport.gate', 'spawn.portal'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.5,
  center: [0, 0.55],
  // At radius 2.6 and column 2, the rising light column reaches ~7.2 units above the floor (~6.65 from center).
  extentMax: 6.8,
  elemental: true,
  params: {
    radius: { default: 1.25, min: 0.55, max: 2.6, about: 'Radius of the floor portal disc in units; 1.25 is wide enough for a character to drop through.' },
    spin: {
      default: 1, min: -3, max: 3,
      about: 'Whole turns the sinking spiral makes per 2 s loop; negative turns the other way, 0 holds it still. Rounded to a whole number so the loop has no jump.',
    },
    arms: { default: 4, min: 2, max: 8, about: 'Number of spiral currents winding down into the pit; rounded to a whole number.' },
    depth: { default: 3, min: 1, max: 6, about: 'How many concentric sinking depth contours fall inward toward the dark centre; rounded to a whole number.' },
    rim: { default: 1, min: 0.35, max: 2.4, about: 'Width of the glowing portal rim around the floor opening, as a share of the usual width.' },
    column: { default: 1, min: 0, max: 2, about: 'Height and strength of the faint column of light rising off the portal; 0 leaves the floor disc alone.' },
    motes: { default: 16, min: 0, max: 40, about: 'Motes drawn in and down into the floor portal per second; 0 for none.' },
    voidSize: { default: 0.34, min: 0.12, max: 0.62, about: 'Size of the dark sinking centre, as a share of the portal radius.' },
  },
  variants: {
    abyss: {
      about: 'A deep dark trapdoor to the void: violet-black pit with a wide dark centre, slender rim and no rising light column.',
      colors: ['#7c3aed', '#1d0b3a', '#d8b4fe'],
      params: { voidSize: 0.56, rim: 0.55, column: 0, arms: 5, depth: 4 },
      parts: { well: { colors: { dark: '#05020d' } }, column: { off: true } },
    },
    beacon: {
      about: 'A radiant teleport pad: golden-white summoning disc with a tall, bright vertical column of light and abundant drawn-in motes.',
      colors: ['#ffd24c', '#c96f16', '#fff5cc', '#ffffff'],
      params: { column: 1.85, rim: 1.5, motes: 30, voidSize: 0.18 },
    },
    infernal: {
      about: 'A fiery underworld sinkhole: fast-spinning crimson-orange spiral pulling embers downward with a broad burning rim.',
      colors: ['#ff5722', '#7a1200', '#ffd54f'],
      params: { spin: 2, arms: 6, depth: 5, rim: 1.7, motes: 26 },
    },
    trapdoor: {
      about: 'A small sudden floor drop: compact opening with tight fast spin, narrow column and quick pacing.',
      speed: 1.35,
      params: { radius: 0.7, spin: -2, column: 0.55, motes: 10 },
    },
    monolith: {
      about: 'A huge boss arena gate: wide floor aperture with five deep sinking contours, tall column and rich motes.',
      params: { radius: 2.2, depth: 5, arms: 6, column: 1.6, motes: 34 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
