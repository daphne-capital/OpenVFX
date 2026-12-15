import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, disc, ring } from '../../shapes/basic.ts';
import { triFlightStair } from '../../shapes/portal-staircase-loop-impossible.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'flightLength'
  | 'lapSpeed'
  | 'steps'
  | 'stairWidth'
  | 'railTrail'
  | 'tilt'
  | 'motes'
  | 'sparks';

const UP = Math.PI / 2;
const DURATION = 2.0;
const CLIMB_DUR = DURATION * 0.9;
// Margin around the staircase quad so the wide sawtooth treads, corner landings and glow never clip.
const QUAD_ROOM = 1.46;
const SQRT3_HALF = 0.86602540378;

/**
 * Evaluates a point along the three-flight Penrose triangle perimeter for normalised loop coordinate `s` (wraps 0..1),
 * matching the exact vertex positions and `tilt` rotation of `triFlightStair`.
 */
function triPath(s: number, radius: number, tilt: number): Vec2 {
  const w = ((s % 1) + 1) % 1;
  const seg = w * 3;
  let x: number;
  let y: number;
  if (seg < 1) {
    const t = seg;
    x = -SQRT3_HALF * radius * t;
    y = radius * (1 - 1.5 * t);
  } else if (seg < 2) {
    const t = seg - 1;
    x = SQRT3_HALF * radius * (2 * t - 1);
    y = -0.5 * radius;
  } else {
    const t = seg - 2;
    x = SQRT3_HALF * radius * (1 - t);
    y = radius * (-0.5 + 1.5 * t);
  }
  const c = Math.cos(tilt);
  const sn = Math.sin(tilt);
  return [x * c - y * sn, x * sn + y * c];
}

/**
 * Smooth invertible climb progress over normalised climb time `t` in 0..1: starts steady, gently accelerates
 * into the impossible loop (`0.82 * t + 0.18 * t^2`), so corner arrival times are exact for any `lapSpeed`.
 */
function climbProgress(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.82 * c + 0.18 * c * c;
}

/** Exact inverse of `climbProgress`: returns time in seconds when progress hits `target` (0..1). */
function timeAtProgress(target: number): number {
  const c = (-0.82 + Math.sqrt(0.82 * 0.82 + 4 * 0.18 * target)) / (2 * 0.18);
  return c * CLIMB_DUR;
}

/**
 * Shared builder for normal and reduced-motion plays.
 * In calm (reduced motion), the lamp climbs smoothly along a shorter calm circuit without camera shake or
 * starburst flashes, keeping the impossible three-flight geometry, luminous rail wake and all sounds intact.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const L = fx.p.flightLength * k;
  const laps = calm ? Math.min(0.75, fx.p.lapSpeed * 0.5) : fx.p.lapSpeed;
  const steps = Math.round(fx.p.steps);
  const widthScale = fx.p.stairWidth;
  const trailArc = fx.p.railTrail;
  const tilt = fx.p.tilt;
  // Seeded starting landing corner (0, 1/3, or 2/3) so each seed begins cleanly at a landing.
  const startOffset = fx.rand.int(3) / 3;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Staircase quad half-size and its internal triangle vertex radius (matching triPath world radius).
  const quadSize = L * QUAD_ROOM;
  const triRInQuad = 0.64;
  const worldTriR = quadSize * triRInQuad;

  // Lamp coordinate as a function of a layer's `u` when that layer runs over `CLIMB_DUR` starting at `at`.
  const lampAtTime = (sec: number): number => startOffset + laps * climbProgress(sec / CLIMB_DUR);

  // ---- 1. Staircase: the impossible Penrose three-flight triangle with deeply carved treads and looping lamplight.
  const stairDur = DURATION * 0.94;
  const baseW = Math.max(0.225 * widthScale * (flat ? Math.sqrt(chunk) : 1), pix ? 0.16 / quadSize : 0);
  fx.shape(triFlightStair, {
    name: 'staircase',
    dur: stairDur,
    size: (u) => {
      if (u < 0.12) return quadSize * (0.3 + 0.7 * ease.outBack(u / 0.12));
      if (u > 0.85) return quadSize * (1 - 0.16 * ease.in((u - 0.85) / 0.15));
      return quadSize;
    },
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.58 : 0.1,
    alpha: flat ? 1 : keys([0, 0.45], [0.09, 1], [0.84, 0.96], [1, 0]),
    p: {
      radius: triRInQuad,
      width: flat
        ? keys([0, baseW * 0.72], [0.1, baseW], [0.82, baseW], [0.96, 0], [1, 0])
        : keys([0, baseW * 0.7], [0.1, baseW], [0.84, baseW], [1, baseW * 0.28]),
      steps,
      lamp: (u) => lampAtTime(u * stairDur),
      beam: 0.23 + 0.08 * trailArc,
      tilt,
      bloom: soft ? 0.95 : 0,
    },
  });

  // ---- 2. Rail glow: bold luminous banister ribbon trailing behind the travelling lamp around every corner.
  // Kept at alpha 1 and ended by taking width to 0 so flat/pixel themes have zero grey streaks or dithering.
  const railAt = 0.03;
  const railDur = CLIMB_DUR - railAt;
  const ribbonW = (0.17 + 0.085 * widthScale) * (flat ? Math.sqrt(chunk) : 1) * k;
  fx.ribbon({
    name: 'railGlow',
    at: railAt,
    dur: railDur,
    segments: 30,
    path: (s, u) => {
      const sec = railAt + u * railDur;
      const head = lampAtTime(sec);
      const span = trailArc * Math.min(1, u / 0.16) * (1 - Math.max(0, (u - 0.82) / 0.18));
      const posS = head - (1 - s) * span;
      return triPath(posS, worldTriR, tilt);
    },
    width: keys([0, 0], [0.08, ribbonW], [0.8, ribbonW * 0.96], [0.97, 0], [1, 0]),
    taper: (s) => 0.18 + 0.82 * ease.out(s),
    color: ['accent', 'accent', 'core'],
    alpha: 1,
    glow: soft ? 0.9 : 0.22,
  });

  // ---- 3. Lamp orb: the single lantern climbing the flights, locked mathematically to the triangle path.
  const lampSize = (0.28 + 0.09 * widthScale) * k;
  fx.shape(disc, {
    name: 'lampOrb',
    at: railAt,
    dur: railDur,
    pos: (u) => triPath(lampAtTime(railAt + u * railDur), worldTriR, tilt),
    size: flat
      ? keys([0, 0.25 * lampSize], [0.08, lampSize], [0.8, lampSize], [0.96, 0], [1, 0])
      : keys([0, 0.35 * lampSize], [0.08, lampSize * 1.15], [0.82, lampSize], [1, 0]),
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.95 : 0.22,
    alpha: flat ? 1 : keys([0, 0.45], [0.08, 1], [0.82, 0.95], [1, 0]),
    p: { radius: 0.74, bloom: soft ? 1.1 : 0 },
  });

  // Point light following the climbing lamp's intensity arc.
  fx.light({
    name: 'lampOrb',
    at: railAt,
    dur: railDur,
    color: 'accent',
    radius: L * 3.5,
    intensity: keys([0, 0.35], [0.12, calm ? 1.0 : 1.5], [0.82, 1.1], [1, 0]),
  });

  // ---- 4. Corner flash: crisp landing pulses triggered at the EXACT moment the lamp hits each 120-degree bend.
  // Kept strictly inside the staircase's standing window so no stray ring lingers after the stairs fold away.
  const cornerEndLimit = stairDur * 0.88;
  for (let hit = 1; hit <= 4; hit += 1) {
    const progressNeeded = (hit / 3) / laps;
    const cornerAt = progressNeeded <= 0.82 ? timeAtProgress(progressNeeded) : cornerEndLimit;
    const pulseDur = Math.min(0.3, cornerEndLimit - cornerAt);
    if (progressNeeded <= 0.82 && pulseDur >= 0.16) {
      const cornerPos = triPath(startOffset + hit / 3, worldTriR, tilt);
      const pulseSize = (0.56 + 0.18 * widthScale) * k;
      if (flat) {
        fx.shape(solidRing, {
          name: 'cornerFlash',
          at: cornerAt,
          dur: pulseDur,
          pos: cornerPos,
          size: pulseSize,
          color: 'accent',
          color2: 'core',
          glow: 0,
          p: {
            radius: ramp(0.24, 0.92, ease.outCubic),
            width: keys([0, 0.16 * chunk], [0.24, 0.12 * chunk], [0.92, 0], [1, 0]),
          },
        });
      } else {
        fx.shape(ring, {
          name: 'cornerFlash',
          at: cornerAt,
          dur: pulseDur,
          pos: cornerPos,
          size: pulseSize * 1.18,
          color: 'accent',
          color2: 'core',
          glow: 0.9,
          alpha: keys([0, 0], [0.12, calm ? 0.55 : 0.92], [1, 0]),
          p: {
            radius: ramp(0.24 / 1.18, 0.92 / 1.18, ease.outCubic),
            width: ramp(0.16 / 1.18, 0.03 / 1.18, ease.out),
            bloom: 0.95,
          },
        });
      }
      if (!calm && (hit === 1 || hit === 3)) {
        fx.shape(burst, {
          name: 'cornerFlash',
          at: cornerAt,
          dur: Math.min(0.22, pulseDur),
          pos: cornerPos,
          size: flat
            ? keys([0, 0.35 * pulseSize], [0.3, 0.9 * pulseSize], [0.92, 0], [1, 0])
            : ramp(0.28 * pulseSize, 0.96 * pulseSize, ease.outExpo),
          rot: tilt + hit * 1.047,
          color: 'accent',
          color2: 'core',
          alpha: flat ? 1 : keys([0, 0.92], [0.35, 0.82], [1, 0]),
          glow: soft ? 0.9 : 0.2,
          p: { spikes: 6, sharp: 2.0, inner: 0.26, jitter: 0.22 },
        });
      }
    }
  }

  // ---- 5. Stair motes: warm dust motes drifting upward out of the lit stairwell under real buoyancy.
  if (fx.p.motes >= 1) {
    fx.sprites({
      name: 'stairMotes',
      sprite: 'mote',
      at: 0.06,
      count: fx.p.motes * n,
      emit: 0.74,
      life: [0.58, 0.96],
      from: { shape: 'ring', r: worldTriR * 0.74 },
      dir: UP,
      spread: 0.9,
      speed: calm ? [0.22, 0.58] : [0.4, 1.05],
      drag: 1.45,
      gravity: -1.4,
      wobble: { amp: calm ? 0.03 : 0.1, freq: 1.4 },
      size: [0.065, 0.115],
      sizeOver: pix
        ? keys([0, 0.4], [0.18, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.32], [0.18, 1], [0.76, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['secondary', 'secondary', 'primary', 'core'],
      glow: soft ? 0.82 : 0.15,
    });
  }

  // ---- 6. Step sparks: fine luminous flecks spilling off the illuminated stairs under real positive gravity.
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'stepSparks',
      sprite: 'spark',
      at: 0.08,
      count: fx.p.sparks * n,
      emit: 0.7,
      life: [0.42, 0.76],
      from: { shape: 'ring', r: worldTriR * 0.9 },
      speed: calm ? [0.45, 1.1] : [1.1, 2.5],
      drag: 2.3,
      gravity: 3.0,
      size: [0.055, 0.095],
      aspect: calm ? [1.8, 2.6] : [2.4, 4.0],
      sizeOver: pix
        ? keys([0, 0.45], [0.15, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.4], [0.15, 1], [0.75, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.38),
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.88 : 0.25,
    });
  }

  // ---- Feel and sound: resonant portal hum, corner chime and looping whoosh.
  fx.feel(calm ? { hitstop: 25 } : { shake: 0.14, zoom: 0.018 });
  fx.sound('portal', { volume: 0.62, pitch: 1.06 });
  fx.sound('sparkle', { at: 0.34, volume: 0.46, pitch: 1.18 });
  fx.sound('whoosh', { at: 0.72, volume: 0.4, pitch: 0.94 });
}

export default defineEffect({
  id: 'portal.staircase-loop-impossible',
  title: 'Impossible Staircase Loop',
  category: 'portal',
  use: 'A glowing impossible three-flight staircase forms and a single lamplight climbs endlessly round its corners back into its own first step. Play it on a spatial warp, puzzle portal or paradox trigger.',
  find: {
    en: ['impossible staircase', 'penrose stairs', 'escher loop', 'tri flight stair', 'paradox portal', 'endless stairs', 'staircase loop', 'spatial rift'],
    zh: ['不可能楼梯', '彭罗斯阶梯', '埃舍尔循环', '三段回环楼梯', '悖论传送门', '无限阶梯'],
  },
  events: ['teleport.in', 'teleport.out', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  center: [0, 0.05],
  // At flightLength 2.1, stairWidth 1.65, and sparks/motes drifting outward, furthest reach is ~4.8 units.
  extentMax: 4.9,
  elemental: true,
  source: 'staircase-loop-impossible/tri-flight-first-lap',
  params: {
    flightLength: {
      default: 1.48,
      min: 0.8,
      max: 2.1,
      about: 'Length scale of each of the three stair flights in units; 1.48 frames a bold doorway-sized impossible loop.',
    },
    lapSpeed: {
      default: 1.5,
      min: 0.7,
      max: 2.6,
      about: 'How many full three-flight laps the travelling lamplight completes around the staircase during the play.',
    },
    steps: {
      default: 6,
      min: 3,
      max: 11,
      about: 'Number of distinct carved stair treads along each of the three flights; rounded to a whole number.',
    },
    stairWidth: {
      default: 1.0,
      min: 0.55,
      max: 1.65,
      about: 'Width of each stair flight and corner landing as a share of the default band.',
    },
    railTrail: {
      default: 0.44,
      min: 0.16,
      max: 0.78,
      about: 'Length of the luminous banister wake trailing behind the travelling lamp, as a share of one full lap.',
    },
    tilt: {
      default: 0,
      min: -0.52,
      max: 0.52,
      about: 'Rotation angle of the three-flight triangle in radians, tilting the impossible perspective.',
    },
    motes: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Luminous dust motes rising out of the lit stairwell as the lamp climbs; 0 for none.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Crisp glint sparks tumbling off the illuminated stair corners under gravity; 0 for none.',
    },
  },
  variants: {
    escherGold: {
      about: 'A warm brass-and-stone lantern stairwell: nine fine treads per flight, a long golden rail wake and steady climb.',
      colors: ['#f5c256', '#7a4a1f', '#fff0a6', '#fffbe6'],
      params: { steps: 9, railTrail: 0.58, lapSpeed: 1.6, stairWidth: 1.15 },
    },
    voidAscent: {
      about: 'An eerie violet-indigo infinite stairwell: wide flights, a single slow meditative lap and no falling sparks.',
      colors: ['#9b6bff', '#30166e', '#58e8ff', '#f0e6ff'],
      speed: 0.75,
      params: { flightLength: 1.75, lapSpeed: 1.0, stairWidth: 1.35, sparks: 0, motes: 28 },
      parts: { stepSparks: { off: true } },
    },
    sprintLoop: {
      about: 'A frantic high-speed cyan-lime paradox circuit: rapid laps, tilted geometry, chunky treads and a blazing long wake.',
      colors: ['#2ef2d6', '#165e7a', '#c8ff42', '#f7fff0'],
      speed: 1.25,
      params: { lapSpeed: 2.45, railTrail: 0.72, steps: 4, tilt: 0.35, sparks: 24 },
    },
    pocketGlyph: {
      about: 'A compact crimson-amber teleport sigil stair: small tilted frame with brisk corner pulses and no rising motes.',
      colors: ['#ff5e4d', '#7d1b2d', '#ffd166', '#fff2d9'],
      scale: 0.75,
      params: { flightLength: 0.92, tilt: -0.42, motes: 0, stairWidth: 0.85 },
      parts: { stairMotes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
