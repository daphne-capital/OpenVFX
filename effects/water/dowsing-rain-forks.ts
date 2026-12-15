import { bump, clamp01, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { dampRipple, dowsingFork } from '../../shapes/water-dowsing-rain-forks.ts';

type Params =
  | 'tiltArc'
  | 'glowTint'
  | 'forkLength'
  | 'tipGlow'
  | 'ribbonWidth'
  | 'sparkRate'
  | 'dropRate'
  | 'poolRadius';

// Two seconds: a whole number of frames in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.55;
const DOWN = -Math.PI / 2;
const UP = Math.PI / 2;

/** Clean shrink-out multiplier during release (0 at stop, 1 at end), cutting off cleanly on flat themes. */
function makeCloseSize(flat: boolean): (e: number) => number {
  return (e) => {
    const s = 1 - ease.in(clamp01(e / 0.72));
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion loops. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const arc = fx.p.tiltArc;
  const tint = fx.p.glowTint;
  const forkLen = fx.p.forkLength * k;
  const glowAmt = fx.p.tipGlow;
  const ribW = fx.p.ribbonWidth * k;
  const poolR = fx.p.poolRadius * k;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const closeS = makeCloseSize(flat);

  // Slight seeded lean toward the damp side of the field; fork handles stay anchored on the left
  // while the glowing tip dips downward and eases back up across a clear curved arc on the right.
  const baseLean = -0.18 + (fx.rand.next() - 0.5) * 0.14;
  const handPos: Vec2 = [-0.66, 0.24];
  const poolPos: Vec2 = [0.46, -0.62];
  const poolSquash = 0.44;

  // Seamless periodic tilt & elastic tip flex:
  // Uses -cos(u * TAU) so u = 0..0.5 sweeps monotonically UP from the damp dip,
  // and u = 0.5..1.0 sweeps monotonically DOWN back toward the damp spring!
  // At u = 0 and u = 1: angle === baseLean - arc * 0.5 (lowest dip), bend === 0.
  const startAngle = baseLean - (calm ? 0 : arc * 0.5);
  const forkAngle = (u: number): number => baseLean - (calm ? 0 : arc * 0.5 * Math.cos(u * TAU));
  const forkBend = (u: number): number => (calm ? 0 : -0.24 * Math.min(1.2, arc) * Math.sin(u * TAU));

  // Inside dowsingFork (q = uv * 1.44), handle grip centre sits at q = (-0.48, 0) and tip at q = (+0.82, bend * 0.42).
  // Shifting quad pos around handPos keeps the twin handles steady in the wielder's hands while the tip sweeps!
  const dc = (0.48 / 1.44) * forkLen;
  const forkPos = (u: number): Vec2 => {
    const a = forkAngle(u);
    return [handPos[0] + dc * Math.cos(a), handPos[1] + dc * Math.sin(a)];
  };

  // Exact world-space position of the glowing willow tip for any loop phase u.
  const tipWorld = (u: number): Vec2 => {
    const a = forkAngle(u);
    const b = forkBend(u);
    const lx = ((0.82 + 0.48) / 1.44) * forkLen;
    const ly = ((b * 0.42) / 1.44) * forkLen;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return [handPos[0] + lx * ca - ly * sa, handPos[1] + lx * sa + ly * ca];
  };

  // Midpoint of the tip's sweeping arc (u = 0.25 where cos === 0 -> baseLean) for emitters and light anchor.
  const tipMid = tipWorld(0.25);

  // ---- 1. Damp water-sense ripple ring shimmering on the ground beneath the dipping fork tip.
  const poolW = 0.125 + 0.03 * fx.look.chunk;
  fx.shape(dampRipple, {
    name: 'dampPool',
    loop: false,
    dur: OPEN,
    pos: poolPos,
    size: [
      (u) => poolR * 1.38 * (0.3 + 0.7 * ease.outCubic(u)),
      (u) => poolR * 1.38 * poolSquash * (0.3 + 0.7 * ease.outCubic(u)),
    ],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: flat ? 1 : (u) => 0.85 * ease.out(u),
    glow: 0.56,
    p: { radius: 0.72, width: poolW, pulse: 0 },
  });
  fx.shape(dampRipple, {
    name: 'dampPool',
    at: OPEN,
    pos: poolPos,
    size: [poolR * 1.38, poolR * 1.38 * poolSquash],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: flat ? 1 : (u) => 0.82 + 0.14 * Math.cos(u * TAU * 2),
    glow: 0.62,
    p: {
      radius: 0.72,
      width: poolW,
      // Two smooth spring pulses per period, wrapping seamlessly at u = 0 and u = 1.
      pulse: (u) => (u * 2) % 1,
    },
    close: {
      size: closeS,
      p: { width: (e) => (flat && closeS(e) <= 0 ? 0 : 1) },
    },
  });

  // ---- 2. The tilting horizontal Y-shaped sallow willow dowsing fork.
  const forkW = 0.084 + 0.018 * fx.look.chunk;
  const startPos = forkPos(0);
  fx.shape(dowsingFork, {
    name: 'willowFork',
    loop: false,
    dur: OPEN,
    pos: (u): Vec2 => [lerp(handPos[0], startPos[0], ease.out(u)), lerp(handPos[1], startPos[1], ease.out(u))],
    size: (u) => forkLen * (0.28 + 0.72 * ease.outBack(u)),
    rot: (u) => lerp(baseLean, startAngle, ease.out(u)),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: flat ? 1 : (u) => ease.out(clamp01(u / 0.45)),
    glow: 0.86,
    p: {
      bend: 0,
      glow: glowAmt,
      tint,
      width: forkW,
    },
  });
  fx.shape(dowsingFork, {
    name: 'willowFork',
    at: OPEN,
    pos: forkPos,
    size: forkLen,
    rot: forkAngle,
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: 1,
    glow: 0.9,
    p: {
      bend: forkBend,
      // Tip glows brightest at u = 0 / u = 1 when dipped closest to the damp ground.
      glow: (u) => glowAmt * (0.86 + 0.28 * (0.5 + 0.5 * Math.cos(u * TAU))),
      tint,
      width: forkW,
    },
    close: {
      size: closeS,
      p: { width: (e) => (flat && closeS(e) <= 0 ? 0 : 1) },
    },
  });

  // ---- 3. Luminous sparkwater ribbons tracing the sweeping arc behind each swing of the glowing tip.
  const ribbonClose = {
    size: keys([0, 1], [0.48, 0]),
    alpha: keys([0, 1], [0.44, 1], [0.56, 0]),
  };
  for (let half = 0; half < 2; half += 1) {
    // Half 0 sweeps across the downward dip (u = 0.24..0.74); half 1 sweeps the upward return (u = 0.74..0.98 + calm arc).
    const uStart = half === 0 ? 0.04 : 0.52;
    const uSpan = 0.44;
    fx.ribbon({
      name: 'tipRibbon',
      at: OPEN,
      segments: 18,
      path: (s): Vec2 => {
        if (calm) {
          const a = baseLean + (s - 0.5) * arc * 0.95;
          const r = ((0.82 + 0.48) / 1.44) * forkLen;
          return [handPos[0] + r * Math.cos(a), handPos[1] + r * Math.sin(a)];
        }
        // Trace the exact curved arc of the dipping fork tip during this half-period.
        const phase = uStart + s * uSpan;
        const pt = tipWorld(phase);
        return [pt[0] + 0.04 * Math.sin(s * Math.PI), pt[1]];
      },
      head: (u) => ease.outCubic(clamp01((u - uStart) / (uSpan * 0.72))),
      tail: (u) => {
        const w = (u - (uStart + uSpan * 0.22)) / (uSpan * 0.78);
        return w <= 0 ? 0 : ease.in(clamp01(w));
      },
      width: (u) => {
        const local = clamp01((u - uStart) / uSpan);
        const env = u < uStart || u > uStart + uSpan ? 0 : bump(0.42)(local);
        const w = ribW * env;
        return flat && w < 0.022 ? 0 : w;
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.65,
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.94,
      glow: 0.92,
      close: ribbonClose,
    });
  }

  // ---- 4. Thin line of pale dowsing sparks trailing along the tilting tip arc (real buoyant rise).
  const arcSpanY = Math.max(0.42, 2 * Math.sin(Math.min(1.2, arc * 0.52)) * ((0.82 + 0.48) / 1.44) * forkLen);
  if (fx.p.sparkRate >= 1) {
    fx.sprites({
      name: 'sparkTrail',
      at: OPEN * 0.5,
      sprite: 'spark',
      rate: fx.p.sparkRate * fx.intensity,
      life: [0.45, 0.82],
      from: { shape: 'box', w: 0.28 * forkLen, h: arcSpanY, at: [tipMid[0], tipMid[1]] },
      dir: UP,
      spread: 1.25,
      speed: [0.45, 1.15],
      gravity: -1.15,
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.7 },
      rot: 'velocity',
      size: [0.052 * k, 0.095 * k],
      aspect: [1.8, 3.2],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.76, 0.75], [1, 0]) : keys([0, 0.3], [0.16, 1], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.08, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // ---- 5. First coaxed raindrops beading and falling around the damp ground under real gravity.
  if (fx.p.dropRate >= 1) {
    fx.sprites({
      name: 'rainDrops',
      at: OPEN,
      sprite: 'drop',
      rate: fx.p.dropRate * fx.intensity,
      life: [0.48, 0.78],
      from: { shape: 'box', w: poolR * 1.45, h: 0.28, at: [poolPos[0] - 0.1, tipMid[1] + 0.55] },
      dir: DOWN,
      spread: 0.2,
      speed: [0.6, 1.35],
      gravity: 3.1,
      drag: 0.35,
      rot: 'velocity',
      size: [0.072 * k, 0.12 * k],
      aspect: [1.25, 1.8],
      sizeOver: pix ? keys([0, 0.4], [0.16, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.82, 0.9], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.08, 0.22),
      color: ['accent', 'primary', 'core'],
      glow: 0.78,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // ---- 6. Tip light illuminating the damp side of the field where the fork dips.
  fx.light({
    name: 'tipLight',
    at: OPEN,
    pos: tipMid,
    color: 'primary',
    intensity: (u) => (0.58 + 0.55 * glowAmt) * (0.82 + 0.22 * pulse(2)(u)),
    radius: (1.9 + 1.2 * forkLen) * k,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Closing flourish when stop() is called: a brief lift of sparkwater motes off the resting tip.
  if (fx.p.sparkRate >= 1) {
    fx.sprites({
      name: 'sparkTrail',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.sparkRate * 0.4 * k)),
      emit: 0.1,
      life: [0.2, 0.3],
      from: { shape: 'box', w: 0.4 * forkLen, h: 0.25, at: tipMid },
      dir: UP,
      spread: 0.9,
      speed: [0.8, 1.5],
      gravity: -1.4,
      drag: 1.5,
      size: [0.055 * k, 0.092 * k],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.18),
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
    });
  }

  // ---- Subtle dowsing audio cues (opening chime, quiet stop shimmer).
  fx.sound('sparkle', { at: 0.04, pitch: 1.08, volume: 0.42 });
  fx.sound('whoosh', { at: OPEN, pitch: 0.88, volume: 0.25 });
  fx.sound('sparkle', { when: 'stop', pitch: 1.22, volume: 0.36 });
}

export default defineEffect({
  id: 'water.dowsing-rain-forks',
  title: 'Dowsing Rain Forks',
  category: 'water',
  source: 'dowsing-rain-forks/sallow-fork-tilt',
  use: 'A forked sallow willow wand tilts back and forth toward damp ground with a glowing silver-water tip, trailing pale sparkwater ribbons and coaxing the first drops of rain. Play while dowsing or summoning rain and stop when finished.',
  find: {
    en: ['dowsing fork', 'rain fork', 'willow wand', 'divining rod', 'water dowsing', 'rain coaxing', 'sparkwater wand'],
    zh: ['寻水叉', '唤雨柳叉', '探水杖', '柳枝探水', '唤雨术', '水脉寻踪'],
  },
  events: ['weather.rain', 'charge.gather', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  attack: OPEN,
  release: RELEASE,
  extent: 2.15,
  center: [0.1, 0.05],
  // Max params: forkLength 1.95 + poolRadius 1.85 + tiltArc 1.15 + rising sparks & falling drops.
  extentMax: 3.4,
  elemental: true,
  params: {
    tiltArc: {
      default: 0.78, min: 0.18, max: 1.15,
      about: 'Angular swing in radians of the sallow fork as it eases back and forth toward the damp ground.',
    },
    glowTint: {
      default: 0.62, min: 0.1, max: 1.0,
      about: 'How far the luminous silver-water glow creeps back from the fork tip along the willow wood.',
    },
    forkLength: {
      default: 1.42, min: 0.85, max: 1.95,
      about: 'Length and scale of the forked willow dowsing wand, in units.',
    },
    tipGlow: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'Size and radiance of the water-seeking glow bead at the tip of the fork.',
    },
    ribbonWidth: {
      default: 0.14, min: 0.05, max: 0.26,
      about: 'Thickness in units of the luminous sparkwater ribbon trailing behind each swing of the tip.',
    },
    sparkRate: {
      default: 18, min: 0, max: 42,
      about: 'Pale dowsing sparks shed per second along the tilting tip arc; 0 for none.',
    },
    dropRate: {
      default: 12, min: 0, max: 32,
      about: 'First coaxed raindrops falling per second around the dowsing fork; 0 for none.',
    },
    poolRadius: {
      default: 1.18, min: 0.68, max: 1.85,
      about: 'Radius in units of the damp water-sense ring shimmering beneath the fork.',
    },
  },
  variants: {
    silverWillow: {
      about: 'Classic sallow willow fork with cool silver-aqua tip glow, gentle swing, pale sparks and fine rain.',
      colors: ['#7ce8ff', '#6c5a3f', '#c9f6ff', '#ffffff'],
      params: { tiltArc: 0.72, glowTint: 0.68, tipGlow: 1.25, sparkRate: 22, dropRate: 14 },
    },
    droughtSeeker: {
      about: 'Parched golden-ochre hazel rod sweeping wide over a dry basin with brisk sparks and no rain yet.',
      colors: ['#ffca52', '#7a4b26', '#ffe999', '#fffbe6'],
      params: { tiltArc: 1.08, glowTint: 0.42, poolRadius: 1.65, sparkRate: 34, dropRate: 0 },
    },
    stormCaller: {
      about: 'Long electric-indigo rain wand with broad sparkwater ribbons, fast cadence and heavy coaxed raindrops.',
      colors: ['#4d9eff', '#263a70', '#8ef4ff', '#ffffff'],
      speed: 1.25,
      params: { forkLength: 1.75, ribbonWidth: 0.22, tipGlow: 1.55, dropRate: 28, sparkRate: 26 },
    },
    quietCompass: {
      about: 'Compact slow-swaying emerald twig with a narrow arc, clear ribbon trail and no ground damp pool.',
      colors: ['#1eb86e', '#2f5e3b', '#2ec4b6', '#eafff0'],
      speed: 0.78,
      params: { tiltArc: 0.36, forkLength: 1.22, tipGlow: 0.95, ribbonWidth: 0.16, sparkRate: 16, dropRate: 6 },
      parts: { dampPool: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
