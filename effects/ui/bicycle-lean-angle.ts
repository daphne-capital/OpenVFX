import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { leanBike, leanHorizon, leanNeedle, leanProtractor, leanSweep } from '../../shapes/bicycle-lean-angle.ts';

type Params =
  | 'radius'
  | 'maxLean'
  | 'warnAngle'
  | 'arcWidth'
  | 'ticks'
  | 'bikeScale'
  | 'needleSize'
  | 'sparks';

// Two seconds: exact whole frames in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel)
// and divisible by 0.5 s particle life so the sustained loop closes with zero seam.
const PERIOD = 2;
const OPEN = 0.2;
const RELEASE = 0.45;
const RING = 0.78;
const PIVOT_UV_Y = -0.38;
const DEG = Math.PI / 180;

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const quad = R / RING;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;

  const maxDeg = fx.p.maxLean;
  const maxRad = maxDeg * DEG;
  // Dial arc spans slightly past maxLean so the peak bank and bike bars sit neatly inside the redline ends.
  const dialSpan = Math.min(82 * DEG, Math.max(36 * DEG, maxRad * 1.15));
  // Keep warning start cleanly below dialSpan even when arbitrary parameter mixes set warnAngle high.
  const effWarnDeg = Math.min(fx.p.warnAngle, maxDeg * 0.92);
  const warnRad = effWarnDeg * DEG;

  const scaleThick = fx.p.arcWidth * (0.8 + 0.2 * chunk);
  const trackW = 0.056 * scaleThick;
  const sweepW = 0.118 * scaleThick;
  const horizonW = 0.052 * scaleThick;
  const ticks = Math.round(fx.p.ticks);
  const tickLen = 0.11 * (0.88 + 0.12 * chunk);
  const tickW = 0.036 * (0.85 + 0.15 * chunk);
  const bikeScale = fx.p.bikeScale;
  const needleW = 0.042 * fx.p.needleSize * (0.84 + 0.16 * chunk);
  const needleTip = 0.125 * fx.p.needleSize * (0.88 + 0.12 * chunk);

  // Subtle seed-driven phase keeps preview sweeps varied per seed while staying 100% periodic (f(0) === f(1)).
  const phase = 0.48 + (fx.rand.next() - 0.5) * 0.45;

  // Live normalised lean from input('lean', 99) in -1..1 (negative left bank, positive right bank).
  // When no live input is supplied, sweeps smoothly through a right corner apex and left switchback.
  const leanNormAt = (u: number): number => {
    const live = fx.input('lean', 99);
    if (Math.abs(live) <= 2) return Math.max(-1, Math.min(1, live));
    const wave = Math.sin(u * TAU + phase);
    return calm ? wave * 0.78 : wave;
  };
  const leanRadAt = (u: number): number => leanNormAt(u) * maxRad;
  const warnAt = (u: number): number => {
    const absRad = Math.abs(leanRadAt(u));
    const margin = Math.max(0.05, warnRad * 0.14);
    return clamp01((absRad - (warnRad - margin)) / (2 * margin));
  };
  const pulseAt = (u: number): number => {
    if (calm) return 0;
    const w = warnAt(u);
    if (w <= 0) return 0;
    return w * (0.5 - 0.5 * Math.cos(u * 4 * TAU)) * 0.7;
  };

  // Avoid washed-out white when a single part is recoloured on its own.
  const sweepHot: Role = fx.recoloured('sweep', true) ? 'accent' : 'core';
  const needleHot: Role = fx.recoloured('needle', true) ? 'primary' : 'core';

  // Clean shrink/thin close curves so flat themes (toon/pixel) leave zero grey patches or checker dither.
  const closeHorizon = {
    size: keys([0, 1], [0.24, 1.04], [0.34, 0]),
    p: { width: keys([0, 1], [0.22, 0]) },
  };
  const closeArc = {
    size: keys([0, 1], [0.24, 1.04], [0.34, 0]),
    p: { width: keys([0, 1], [0.22, 0]), tickLen: keys([0, 1], [0.2, 0]), tickW: keys([0, 1], [0.2, 0]) },
  };
  const closeSweep = {
    size: keys([0, 1], [0.24, 1.06], [0.34, 0]),
    p: { width: keys([0, 1], [0.2, 0]) },
  };
  const closeBike = {
    size: keys([0, 1], [0.1, 1.08], [0.28, 0]),
  };
  const closeNeedle = {
    size: keys([0, 1], [0.1, 1.08], [0.28, 0]),
    p: { width: keys([0, 1], [0.22, 0]), tipSize: keys([0, 1], [0.24, 0]) },
  };
  const closeParticles = { size: keys([0, 1], [0.24, 0]) };
  const particleSize = flat
    ? keys([0, 0.5], [0.18, 1], [0.72, 0.8], [1, 0])
    : keys([0, 0.3], [0.2, 1], [0.75, 0.72], [1, 0.15]);
  const particleAlpha = flat ? undefined : fade(0.12, 0.35);

  const grow = (u: number): number => 0.52 + 0.48 * ease.outBack(u);
  const startLean = (): number => leanRadAt(0);
  const openLean = (u: number): number => startLean() * ease.outCubic(u);

  // ---- Opening (0..OPEN): the protractor unfolds and the bike banks cleanly into the initial angle.
  fx.shape(leanHorizon, {
    name: 'horizon', loop: false, dur: OPEN, size: (u) => quad * grow(u),
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.36,
    p: { width: horizonW, span: 0.78, lean: openLean, warn: 0, solid },
    close: closeHorizon,
  });
  fx.shape(leanProtractor, {
    name: 'arc', loop: false, dur: OPEN, size: (u) => quad * grow(u),
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.38,
    p: { radius: RING, width: trackW, span: dialSpan, warnSpan: warnRad, ticks, tickLen, tickW, solid },
    close: closeArc,
  });
  fx.shape(leanSweep, {
    name: 'sweep', loop: false, dur: OPEN, size: (u) => quad * grow(u),
    color: 'primary', color2: 'accent', color3: sweepHot,
    glow: flat ? 0.14 : 0.72,
    p: { radius: RING, width: sweepW, lean: openLean, warnSpan: warnRad, warn: 0, pulse: 0, solid },
    close: closeSweep,
  });
  fx.shape(leanNeedle, {
    name: 'needle', loop: false, dur: OPEN, size: (u) => quad * grow(u),
    color: 'accent', color2: needleHot, color3: 'primary',
    glow: flat ? 0.16 : 0.78,
    p: { radius: RING, lean: openLean, width: needleW, tipSize: needleTip, warn: 0, pulse: 0, solid },
    close: closeNeedle,
  });
  fx.shape(leanBike, {
    name: 'bike', loop: false, dur: OPEN, size: (u) => quad * grow(u),
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: flat ? 0 : 0.32,
    p: { lean: openLean, scale: bikeScale, warn: 0, solid },
    close: closeBike,
  });

  // ---- Standing (at: OPEN): live reactive lean-angle protractor, tilting bike, needle and traction sparks.
  fx.shape(leanHorizon, {
    name: 'horizon', at: OPEN, size: quad,
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.32,
    p: { width: horizonW, span: 0.78, lean: leanRadAt, warn: warnAt, solid },
    close: closeHorizon,
  });
  fx.shape(leanProtractor, {
    name: 'arc', at: OPEN, size: quad,
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: flat ? 0 : 0.32,
    p: { radius: RING, width: trackW, span: dialSpan, warnSpan: warnRad, ticks, tickLen, tickW, solid },
    close: closeArc,
  });
  fx.shape(leanSweep, {
    name: 'sweep', at: OPEN, size: quad,
    color: 'primary', color2: 'accent', color3: sweepHot,
    glow: flat ? 0.14 : 0.72,
    p: { radius: RING, width: sweepW, lean: leanRadAt, warnSpan: warnRad, warn: warnAt, pulse: pulseAt, solid },
    close: closeSweep,
  });
  fx.shape(leanNeedle, {
    name: 'needle', at: OPEN, size: quad,
    color: 'accent', color2: needleHot, color3: 'primary',
    glow: flat ? 0.16 : 0.78,
    p: { radius: RING, lean: leanRadAt, width: needleW, tipSize: needleTip, warn: warnAt, pulse: pulseAt, solid },
    close: closeNeedle,
  });
  fx.shape(leanBike, {
    name: 'bike', at: OPEN, size: quad,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: flat ? 0 : 0.32,
    p: { lean: leanRadAt, scale: bikeScale, warn: warnAt, solid },
    close: closeBike,
  });

  // Cornering traction sparks shedding from the tire contact patch with real gravity (responds to gravity & wind).
  // Longest life 0.5 s cleanly divides PERIOD (2 s) for a seamless loop.
  const pivotY = PIVOT_UV_Y * quad;
  const sparkScale = flat ? 0.78 : 1;
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: fx.p.sparks * fx.intensity, life: [0.26, 0.5],
    from: { shape: 'line', from: [-0.28 * R, pivotY], to: [0.28 * R, pivotY] },
    dir: Math.PI * 0.5, spread: Math.PI * 0.82,
    speed: calm ? [0.45, 1.0] : [0.95, 1.9], gravity: 3.4, drag: 2.2,
    size: [0.055 * sparkScale, 0.09 * sparkScale], aspect: [1.4, 2.3],
    sizeOver: particleSize, alphaOver: particleAlpha,
    color: ['core', 'accent', 'primary'], glow: 0.92, close: closeParticles,
  });

  // Subtle cornering telemetry glow sharing the `sweep` part name so every part visibly renders in 2D and 3D.
  fx.light({
    name: 'sweep', pos: [0, pivotY + R * 0.5], color: 'primary', radius: R * 2.8,
    intensity: (u) => 0.55 + 0.45 * warnAt(u) + 0.3 * pulseAt(u),
    close: { alpha: keys([0, 1], [0.35, 0]) },
  });

  // ---- Ending (when: 'stop'): crisp settle burst of cornering sparks from the contact patch.
  fx.sprites({
    name: 'sparks', when: 'stop', at: 0.01, sprite: 'mote',
    count: Math.round(fx.p.sparks * 0.75 * k), emit: 0.04, life: [0.14, 0.24],
    from: { shape: 'arc', r: R * 0.85, a0: Math.PI * 0.15, a1: Math.PI * 0.85, at: [0, pivotY] },
    speed: calm ? [0.45, 0.9] : [0.8, 1.65], drag: 3.6, gravity: 2.2,
    size: [0.065 * sparkScale, 0.1 * sparkScale],
    sizeOver: keys([0, 0.85], [0.2, 1], [0.7, 0.78], [1, 0]),
    alphaOver: particleAlpha, color: ['core', 'primary', 'secondary'], glow: 0.9,
  });

  fx.sound('sweep', { volume: 0.48, pitch: 1.15 });
  fx.sound('pop', { when: 'stop', volume: 0.62, pitch: 1.05 });
  if (!calm) {
    fx.feel({ zoom: 0.008 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
}

export default defineEffect({
  id: 'ui.bicycle-lean-angle',
  title: 'Bicycle lean angle',
  category: 'ui',
  use: 'Shows a bicycle cornering bank angle on a degree-ticked inclinometer arc around a tilting rear-view bike silhouette: feed input lean (-1 left to +1 right) while cornering and call stop when upright.',
  find: {
    en: [
      'bicycle lean angle indicator',
      'bike lean gauge',
      'cycling bank angle',
      'lean angle meter',
      'inclinometer dial',
      'bicycle tilt hud',
      'cornering lean arc',
      'bike banking indicator',
    ],
    zh: ['自行车倾角指示器', '单车压弯角度表', '倾斜角度仪', '骑行倾角指示', '压弯倾角HUD', '车体倾斜表'],
  },
  events: ['slide', 'buff.speed', 'graze'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.75,
  extentMax: 2.85,
  elemental: true,
  kind: 'hud',
  objects: ['bike'],
  params: {
    radius: { default: 1.28, min: 0.7, max: 2.0, about: 'Radius of the lean angle protractor arc in units.' },
    maxLean: { default: 50, min: 25, max: 70, about: 'Maximum bank angle in degrees shown on the dial and swept in the preview.' },
    warnAngle: { default: 35, min: 15, max: 60, about: 'Bank angle in degrees where the outer redline danger zone and warning pulse start.' },
    arcWidth: { default: 1, min: 0.55, max: 1.8, about: 'Thickness of the protractor rail, active lean sweep and road horizon bar.' },
    ticks: { default: 8, min: 0, max: 16, about: 'Degree tick marks distributed across the protractor arc; 0 leaves a smooth dial.' },
    bikeScale: { default: 1, min: 0.62, max: 1.22, about: 'Size of the tilting rear-view bicycle silhouette inside the dial.' },
    needleSize: { default: 1, min: 0.6, max: 1.7, about: 'Width and apex chevron size of the inclinometer pointer needle.' },
    sparks: { default: 12, min: 0, max: 30, about: 'Cornering traction sparks emitted per second from the contact patch; 0 for none.' },
  },
  variants: {
    crit: {
      about: 'A punchy urban criterium gauge in electric lime and cyan with a thick sweep and early redline.',
      colors: ['#32ff8a', '#1668b8', '#ff3d6e'],
      params: { warnAngle: 26, arcWidth: 1.45, sparks: 24, needleSize: 1.25 },
    },
    downhill: {
      about: 'A wide high-bank mountain downhill dial in fiery amber and crimson for steep 68-degree leans.',
      colors: ['#ff9e2c', '#7d2a1b', '#ff2e55'],
      params: { maxLean: 68, warnAngle: 48, bikeScale: 1.18, needleSize: 1.35, sparks: 20 },
    },
    minimal: {
      about: 'A sleek broadcast telemetry arc with a slim rail, no degree ticks and no cornering sparks.',
      params: { arcWidth: 0.65, ticks: 0, sparks: 0 },
      parts: { sparks: { off: true } },
      volume: 0.5,
    },
    velodrome: {
      about: 'A compact banked-track indicator in gold and cobalt tuned for steep sustained cornering.',
      colors: ['#ffd43b', '#224fb5', '#ff5c4d'],
      params: { radius: 0.85, maxLean: 60, ticks: 12, bikeScale: 0.82 },
    },
    telemetry: {
      about: 'A large pro-broadcast HUD overlay with twelve degree ticks, oversized pointer and brisk sparks.',
      colors: ['#2ef2ff', '#2556b8', '#ff4d6d'],
      params: { radius: 1.6, ticks: 12, needleSize: 1.45, sparks: 22 },
      pitch: 0.9,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
