import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  magnetArcs,
  magnetDrum,
  magnetHalo,
  magnetRipple,
} from '../../shapes/ambient-salvage-yard-magnet-crane.ts';

type Params =
  | 'drumRadius'
  | 'fieldRadius'
  | 'coilGlow'
  | 'humRate'
  | 'windings'
  | 'rippleWidth'
  | 'arcStrength'
  | 'scrapRate';

// Two seconds: exact integer frames at 15 fps (30) and 12 fps (24), and evenly divisible by 1, 2 or 3 hum beats.
const PERIOD = 2;
// Opening energise window before the standing hum loop takes over seamlessly.
const OPEN = 0.25;
// Release duration after stop() as the coil powers down and loose scrap drops away.
const RELEASE = 0.6;
const DRUM_IN_QUAD = 0.54;
const UP = Math.PI / 2;

/** Closing size multiplier over the release: a slight inductive kick then crisp collapse shut. */
function closeScale(e: number): number {
  if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
  const t = Math.min(1, (e - 0.14) / 0.68);
  return 1.06 * (1 - ease.in(t));
}

/** Shared builder for normal and reduced-motion versions so both read as the same magnet drum. */
function make(fx: Fx<Params>, calm: boolean): void {
  const drumR = fx.p.drumRadius;
  // Guarantee field ripples always extend cleanly past the drum even in extreme parameter mixes.
  const fieldR = Math.max(fx.p.fieldRadius, drumR + 0.5);
  const coilGlow = fx.p.coilGlow;
  const beats = Math.round(fx.p.humRate);
  const windings = Math.round(fx.p.windings);
  const ripMul = fx.p.rippleWidth;
  const arcStr = fx.p.arcStrength;
  const scrapRate = fx.p.scrapRate * fx.intensity;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const beatCurve = pulse(beats);
  const phase = fx.rand.next();
  const lugTurn = phase * TAU;

  const drumQuad = drumR / DRUM_IN_QUAD + 0.18 + 0.08 * coilGlow;
  const drumUv = drumR / drumQuad;

  const shutDrum = flat
    ? { size: (e: number): number => (closeScale(e) < 0.22 ? 0 : closeScale(e)) }
    : { size: closeScale };

  // ---- Opening (0..OPEN): the round electromagnet settles in and powers up its copper coils.
  const introSize = (u: number): number => drumQuad * (0.55 + 0.45 * ease.outBack(u));
  fx.shape(magnetDrum, {
    name: 'drum',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0.42,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u / 0.35))) : 0),
    p: { radius: drumUv, windings, glow: coilGlow * 0.75, beat: 0, lugTurn },
  });

  // ---- Standing electromagnet drum: bolted round casing with tightly wound glowing copper coil turns.
  fx.shape(magnetDrum, {
    name: 'drum',
    at: OPEN,
    size: drumQuad,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0.45,
    p: {
      radius: drumUv,
      windings,
      glow: coilGlow,
      beat: (u) => (calm ? 0.35 + 0.25 * beatCurve(u) : beatCurve(u)),
      lugTurn,
    },
    close: shutDrum,
  });

  // ---- Luminous magnetic rim halo: glowing blue-field collar and slowly orbiting flux brackets outside the lugs.
  const haloQuad = drumR * 1.56 + 0.34 + 0.16 * coilGlow;
  const haloUv = (drumR * 1.08) / haloQuad;
  const haloW = (0.068 * (0.65 + 0.55 * coilGlow) * (flat ? 0.85 + 0.3 * chunk : 1)) / (haloQuad / 1.85);

  fx.shape(magnetHalo, {
    name: 'halo',
    at: OPEN,
    size: haloQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.9,
    p: {
      radius: (u) => haloUv * (1 + (calm ? 0.012 : 0.032) * beatCurve(u)),
      width: (u) => haloW * (0.82 + (calm ? 0.18 : 0.42) * beatCurve(u)),
      glow: (u) => (0.09 + 0.12 * coilGlow) * (0.65 + 0.55 * beatCurve(u)),
      arcs: 4,
      spin: calm ? 0 : 1,
      beat: (u) => (calm ? 0.35 + 0.25 * beatCurve(u) : beatCurve(u)),
      phase,
    },
    close: { size: closeScale, p: { width: keys([0, 1], [0.55, 0]) } },
  });

  // ---- Expanding round magnetic hum ripples: one slow outward wave per beat of the hum.
  const ripQuad = fieldR + 0.3 + 0.08 * coilGlow;
  const ripStartUv = (drumR * 1.05) / ripQuad;
  const ripEndUv = fieldR / ripQuad;
  const ripW = (0.065 * ripMul * (0.72 + 0.36 * coilGlow) * (flat ? Math.sqrt(chunk) : 1)) / (ripQuad / 2.1);
  const beatDur = PERIOD / beats;

  // Initial energise ripple as the coil snaps on.
  fx.shape(magnetRipple, {
    name: 'ripples',
    loop: false,
    at: OPEN * 0.45,
    dur: Math.min(0.65, beatDur * 0.88),
    size: ripQuad,
    color: 'primary',
    color2: 'core',
    glow: 0.88,
    alpha: flat ? 1 : keys([0, 0.88], [0.24, 0.82], [0.88, 0], [1, 0]),
    p: {
      radius: ramp(ripStartUv, ripEndUv, ease.outCubic),
      width: flat ? keys([0, ripW * 1.32], [0.76, 0], [1, 0]) : ramp(ripW * 1.25, ripW * 0.2, ease.out),
      bloom: 0.06 + 0.06 * coilGlow,
      lobes: 8,
      shimmer: calm ? 0.1 : 0.3,
      phase,
    },
  });

  // Standing rhythmic hum waves pulsing outward once per beat.
  fx.shape(magnetRipple, {
    name: 'ripples',
    at: OPEN,
    dur: beatDur,
    size: ripQuad,
    color: 'primary',
    color2: 'core',
    glow: 0.86,
    alpha: flat
      ? 1
      : calm
        ? (u) => 0.32 + 0.36 * pulse(1)(u)
        : keys([0, 0], [0.08, 0.92], [0.62, 0.52], [0.92, 0], [1, 0]),
    p: {
      radius: calm
        ? (u) => ripStartUv + (ripEndUv - ripStartUv) * (0.38 + 0.15 * pulse(1)(u))
        : (u) => ripStartUv + (ripEndUv - ripStartUv) * ease.outCubic(Math.min(1, u / 0.92)),
      width: flat
        ? calm
          ? (u) => ripW * (0.65 + 0.3 * pulse(1)(u))
          : keys([0, 0], [0.08, ripW * 1.32], [0.76, 0], [1, 0])
        : calm
          ? (u) => ripW * (0.72 + 0.28 * pulse(1)(u))
          : keys([0, 0], [0.09, ripW * 1.25], [0.92, ripW * 0.18], [1, 0]),
      bloom: 0.055 + 0.07 * coilGlow,
      lobes: 8,
      shimmer: calm ? 0.1 : 0.3,
      phase,
    },
    close: { size: closeScale, p: { width: keys([0, 1], [0.45, 0]) } },
  });

  // ---- Inductive corona arcs crackling gently around the rim of the energized coil.
  const arcReach = arcStr > 0 ? (0.1 + 0.09 * arcStr) / (haloQuad / 1.85) : 0;
  const arcW = arcStr > 0 ? (0.036 * (0.65 + 0.4 * arcStr) * (flat ? Math.sqrt(chunk) : 1)) / (haloQuad / 1.85) : 0;
  fx.shape(magnetArcs, {
    name: 'arcs',
    at: OPEN,
    size: haloQuad,
    color: 'accent',
    color2: 'core',
    glow: 0.96,
    p: {
      radius: haloUv * 1.04,
      reach: arcReach,
      width: arcW,
      count: 6,
      beat: (u) => (calm ? 0.3 + 0.2 * beatCurve(u) : beatCurve(u)),
      laps: calm ? 1 : beats,
      phase,
    },
    close: { size: closeScale, p: { width: keys([0, 1], [0.45, 0]) } },
  });

  // ---- Iron grit and rust sparks stirred upward into the magnetic field (longest life 0.5 s divides PERIOD 2 s).
  const gritSizeOver = pix ? keys([0, 0.55], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.35], [0.18, 1], [1, 0.15]);
  const gritAlphaOver = pix ? undefined : fade(0.1, 0.35);

  fx.sprites({
    name: 'scrap',
    sprite: 'shard',
    rate: scrapRate * 0.55,
    life: [0.3, 0.5],
    from: { shape: 'ring', r: Math.min(fieldR * 0.78, drumR + 0.95) },
    dir: UP,
    spread: 1.4,
    speed: calm ? [0.22, 0.55] : [0.4, 0.95],
    gravity: -2.0,
    drag: 1.2,
    pull: { to: [0, 0], over: (u) => 0.45 * ease.in(u) },
    size: [0.068, 0.11],
    aspect: [1.1, 1.8],
    rot: [0, TAU],
    spin: calm ? [-1, 1] : [-4, 4],
    sizeOver: gritSizeOver,
    alphaOver: gritAlphaOver,
    color: ['secondary', 'accent'],
    glow: 0.55,
    close: { size: keys([0, 1], [0.28, 0]) },
  });

  fx.sprites({
    name: 'scrap',
    sprite: 'spark',
    rate: scrapRate * 0.45,
    life: [0.25, 0.5],
    from: { shape: 'ring', r: drumR * 1.18 },
    dir: UP,
    spread: 2.2,
    speed: calm ? [0.3, 0.65] : [0.55, 1.25],
    gravity: -1.65,
    drag: 1.6,
    size: [0.055, 0.088],
    aspect: [1.8, 3.2],
    rot: 'velocity',
    sizeOver: gritSizeOver,
    alphaOver: gritAlphaOver,
    color: ['core', 'primary', 'accent'],
    glow: 0.95,
    close: { size: keys([0, 1], [0.28, 0]) },
  });

  // ---- Dynamic host lighting synchronized to the hum beat.
  fx.light({
    name: 'light',
    at: OPEN,
    color: 'primary',
    intensity: (u) => (0.45 + 0.55 * coilGlow) * (0.65 + 0.45 * beatCurve(u)),
    radius: fieldR * 2.2,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // ---- Power-down release: when the crane cuts the coil, a brief discharge ring fades and loose scrap drops under gravity.
  fx.shape(magnetRipple, {
    name: 'ripples',
    when: 'stop',
    dur: RELEASE * 0.62,
    size: ripQuad,
    color: 'primary',
    color2: 'core',
    glow: 0.88,
    alpha: flat ? 1 : keys([0, 0.85], [0.65, 0.25], [0.92, 0], [1, 0]),
    p: {
      radius: ramp(ripStartUv, ripEndUv * 0.88, ease.outCubic),
      width: flat ? keys([0, ripW * 1.3], [0.68, 0], [1, 0]) : ramp(ripW * 1.25, ripW * 0.15, ease.out),
      bloom: 0.06 + 0.05 * coilGlow,
      lobes: 8,
      shimmer: 0.25,
      phase,
    },
  });

  fx.sprites({
    name: 'scrap',
    when: 'stop',
    sprite: 'shard',
    count: fx.p.scrapRate > 0 ? Math.max(4, Math.round(fx.p.scrapRate * 0.45 * k)) : 0,
    emit: 0.06,
    life: [0.18, 0.28],
    from: { shape: 'ring', r: drumR * 0.92 },
    dir: -UP,
    spread: 1.0,
    speed: [0.45, 1.15],
    gravity: 6.2,
    drag: 0.5,
    size: [0.065, 0.1],
    aspect: [1.1, 1.7],
    rot: [0, TAU],
    spin: [-5, 5],
    sizeOver: keys([0, 1], [0.6, 0.85], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0.25),
    color: ['secondary', 'accent'],
    glow: 0.45,
  });

  // ---- Audio & subtle industrial crane thrum feel.
  fx.feel({ shake: 0.04 });
  fx.sound('charge', { loop: true, volume: 0.45 });
  fx.sound('zap', { volume: 0.35 });
  fx.sound('pop', { when: 'stop', volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.salvage-yard-magnet-crane',
  title: 'Salvage Yard Magnet Crane',
  category: 'ambient',
  use: 'An energized industrial electromagnet hangs from a crane with its wound copper coil humming and pulsing magnetic ripples; place at the magnet drum and stop when power is cut.',
  find: {
    en: ['magnet crane', 'electromagnet', 'salvage yard', 'copper coil', 'magnetic field', 'coil hum', 'scrap magnet', 'field ripple'],
    zh: ['电磁起重机', '电磁铁', '废料场', '铜线圈', '磁场波纹', '电磁嗡鸣'],
  },
  events: ['charge.gather', 'absorb'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.3,
  extentMax: 3.6,
  elemental: true,
  source: 'salvage-yard-magnet-crane/magnet-drum-coil-hum',
  params: {
    drumRadius: {
      default: 0.85,
      min: 0.5,
      max: 1.35,
      about: 'Radius of the round electromagnet drum in units; 0.85 suits an industrial yard crane magnet.',
    },
    fieldRadius: {
      default: 1.85,
      min: 1.0,
      max: 2.8,
      about: 'Outer reach of the rippling magnetic hum waves in units.',
    },
    coilGlow: {
      default: 1.0,
      min: 0.3,
      max: 2.0,
      about: 'Brightness and thickness of the energized copper coil glow and magnetic rim halo.',
    },
    humRate: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of electromagnetic hum beats and outward ripples per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    windings: {
      default: 5,
      min: 3,
      max: 9,
      about: 'Number of visible concentric copper coil rings wound inside the magnet drum; rounded to a whole number.',
    },
    rippleWidth: {
      default: 1.0,
      min: 0.45,
      max: 2.0,
      about: 'Thickness of each outward magnetic ripple band as a share of the standard width.',
    },
    arcStrength: {
      default: 1.0,
      min: 0,
      max: 2.0,
      about: 'Intensity and reach of the inductive corona arcs crackling around the drum rim; 0 for none.',
    },
    scrapRate: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Loose iron grit and rust sparks stirred by the magnetic field per second; 0 for none.',
    },
  },
  variants: {
    overdrive: {
      about: 'An overloaded crane coil humming at triple rate with fierce cyan-amber discharge arcs, wide field reach and heavy swirling scrap.',
      colors: ['#38d9ff', '#2c4a66', '#ff8c2b'],
      params: { humRate: 3, coilGlow: 1.85, fieldRadius: 2.5, arcStrength: 1.9, rippleWidth: 1.45, scrapRate: 30 },
    },
    idleStandby: {
      about: 'A quiet standby hum between lifts: slow single pulse, dim copper coil, compact halo and no floating iron grit.',
      colors: ['#6ba3d6', '#3d5166', '#c47b47'],
      params: { humRate: 1, coilGlow: 0.45, fieldRadius: 1.25, arcStrength: 0.3, rippleWidth: 0.65, scrapRate: 0 },
    },
    heavyLift: {
      about: 'A massive salvage magnet under full load: broad drum, tight copper windings, thick golden-amber hum waves and dense iron filings.',
      colors: ['#ffb340', '#5e4433', '#ffe07d'],
      params: { drumRadius: 1.25, windings: 8, coilGlow: 1.5, rippleWidth: 1.7, scrapRate: 28, fieldRadius: 2.2 },
    },
    degauss: {
      about: 'A rapid violet-indigo degaussing pulse sweeping wide harmonic waves out of a compact coil with crisp electric arcs.',
      colors: ['#8f6bff', '#3b2466', '#56f0ff'],
      speed: 1.25,
      params: { drumRadius: 0.65, fieldRadius: 2.4, humRate: 2, arcStrength: 1.7, windings: 4, scrapRate: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
