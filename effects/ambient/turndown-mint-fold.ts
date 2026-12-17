import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { carpetSeamStrip, turndownBrassRing, turndownWheelGlint } from '../../shapes/ambient-turndown-mint-fold.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'ringSpread'
  | 'ringGlow'
  | 'dustCount'
  | 'ringWidth'
  | 'seamLength'
  | 'echoDelay'
  | 'shimmerLobes'
  | 'glintCount';

const DURATION = 1.45;
const UP = Math.PI / 2;

/**
 * Shared builder for normal and reduced-motion plays.
 * `calm` slows the wheel crossing and keeps a serene expanding brass floor pool while preserving every part and sound.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.ringSpread;
  const glowAmt = fx.p.ringGlow;
  const widthAmt = fx.p.ringWidth;
  const seamL = fx.p.seamLength;
  const echoAt = fx.p.echoDelay;
  const lobes = Math.round(fx.p.shimmerLobes);
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;
  const chunk = fx.look.chunk;

  const hotRole: Role = fx.look.backdrop === 'light' ? 'accent' : 'core';
  const dustColors: readonly Role[] = ['accent', 'primary', 'secondary'];
  const glintColors: readonly Role[] = fx.look.backdrop === 'light' ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];

  // ---- 1. Carpet threshold seam catching the cart wheel pass, then settling early so the thinning brass ring owns the finale ----
  const seamScale = (u: number): number => {
    if (u < 0.08) return 0.35 + 0.65 * ease.outCubic(u / 0.08);
    if (u < 0.66) return 1;
    const sc = 1 - ease.in(Math.min(1, (u - 0.66) / 0.22));
    return flat && sc < 0.2 ? 0 : sc;
  };
  fx.shape(carpetSeamStrip, {
    name: 'carpetSeam',
    space: 'ground',
    dur: DURATION * 0.74,
    size: [(u) => (seamL / 0.78) * seamScale(u), (u) => (seamL * 0.38) * seamScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.08 : 0.32,
    alpha: flat ? keys([0, 1], [0.87, 1], [0.88, 0]) : keys([0, 0.2], [0.08, 1], [0.6, 0.85], [0.92, 0]),
    p: {
      pass: calm ? 0.5 : ramp(0.05, 0.95, ease.inOut),
      glow: glowAmt,
      phase,
      px,
    },
  });

  // ---- 2. Gliding brass caster-wheel glint crossing the carpet seam ----
  const glideSpan = Math.min(seamL * 0.65, R * 0.45);
  fx.shape(turndownWheelGlint, {
    name: 'wheelContact',
    space: 'ground',
    at: 0.02,
    dur: 0.46,
    pos: (u) => [calm ? 0 : (-glideSpan + 2 * glideSpan * ease.inOut(u)), 0],
    size: 0.52 * Math.sqrt(R),
    color: 'accent',
    color2: hotRole,
    color3: 'primary',
    glow: flat ? 0.2 : 0.92,
    alpha: flat ? keys([0, 1], [0.84, 1], [0.87, 0]) : keys([0, 0.25], [0.24, 1], [0.65, 0.85], [1, 0]),
    p: {
      open: keys([0, 0.25], [0.28, 1], [0.62, 0.85], [0.88, 0]),
      glow: glowAmt,
      px,
    },
  });

  // ---- 3. Hero spreading brass ring of light that thins and fades across the floor ----
  const ringQuad = R / 0.76;
  const baseW = 0.078 * widthAmt * (flat ? Math.min(1.4, chunk * 0.85) : 1);
  fx.shape(turndownBrassRing, {
    name: 'brassRing',
    space: 'ground',
    at: 0.06,
    dur: DURATION - 0.14,
    size: ringQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0.15 : 0.85,
    alpha: flat ? keys([0, 1], [0.88, 1], [0.9, 0]) : keys([0, 0.4], [0.1, 1], [0.62, 0.78], [0.92, 0]),
    p: {
      radius: ramp(0.08, 0.76, ease.outCubic),
      // Thins gracefully all the way down to zero as it reaches the foot of the bed!
      width: (u) => {
        if (u > 0.88) return 0;
        const thin = 1 - ease.in(Math.min(1, u / 0.88));
        return baseW * (0.15 + 0.85 * thin) * (u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.1) : 1);
      },
      glow: glowAmt,
      lobes,
      phase,
      px,
    },
  });

  // ---- 4. Quieter secondary floor echo ripple trailing behind the main brass ring ----
  const echoDur = Math.max(0.55, DURATION - echoAt - 0.14);
  const echoRoom = 1.18;
  if (flat) {
    fx.shape(solidRing, {
      name: 'echoRing',
      space: 'ground',
      at: echoAt,
      dur: echoDur,
      size: R * 0.95,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.1, 0.84, ease.outCubic),
        width: ramp(0.055 * widthAmt * chunk, 0),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'echoRing',
      space: 'ground',
      at: echoAt,
      dur: echoDur,
      size: R * 0.95 * echoRoom,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: 0.75,
      alpha: keys([0, 0.3], [0.14, 0.78], [0.68, 0.45], [0.94, 0]),
      p: {
        radius: ramp(0.1 / echoRoom, 0.84 / echoRoom, ease.outCubic),
        width: ramp((0.062 * widthAmt) / echoRoom, 0.012 / echoRoom, ease.out),
        bloom: 0.45,
      },
    });
  }

  // ---- 5. Warm lamplight carpet dust motes lifted gently off the seam & floor (buoyant negative gravity) ----
  const dustSize = pix ? keys([0, 0.55], [0.18, 1], [0.7, 0.72], [1, 0]) : keys([0, 0.28], [0.18, 1], [0.74, 0.62], [1, 0]);
  fx.sprites({
    name: 'carpetDust',
    sprite: 'mote',
    at: 0.08,
    count: fx.p.dustCount * k,
    emit: 0.44,
    life: [0.42, 0.72],
    from: { shape: 'disc', r: Math.min(R * 0.58, seamL * 0.8) },
    dir: UP,
    spread: 1.25,
    speed: [0.24, 0.7],
    gravity: -0.78,
    drag: 0.78,
    size: [0.068, 0.12],
    sizeOver: dustSize,
    alphaOver: pix ? undefined : fade(0.16, 0.4),
    wobble: calm ? undefined : { amp: 0.14, freq: 1.6 },
    color: dustColors,
    glow: flat ? 0.18 : 0.82,
  });

  // ---- 6. Delicate brass rim sparkles catching the evening lamp light (gentle downward settle) ----
  const glintSize = pix ? keys([0, 0.55], [0.22, 1], [0.68, 0.7], [1, 0]) : keys([0, 0.2], [0.24, 1], [0.72, 0.65], [1, 0]);
  fx.sprites({
    name: 'brassGlints',
    sprite: 'flare',
    at: 0.12,
    count: fx.p.glintCount * k,
    emit: 0.44,
    life: [0.26, 0.48],
    from: { shape: 'ring', r: R * 0.58 },
    dir: UP,
    spread: 2.2,
    speed: [0.16, 0.48],
    gravity: 0.72,
    drag: 1.8,
    size: [0.075 * Math.sqrt(glowAmt), 0.135 * Math.sqrt(glowAmt)],
    sizeOver: glintSize,
    alphaOver: pix ? undefined : fade(0.16, 0.36),
    rot: [-0.4, 0.4],
    spin: calm ? 0 : [-1.1, 1.1],
    color: glintColors,
    glow: flat ? 0.25 : 0.95,
  });

  // ---- 7. Warm brass floor light ----
  fx.light({
    name: 'light',
    at: 0.04,
    dur: DURATION * 0.85,
    pos: [0, 0.1],
    color: 'primary',
    intensity: keys([0, 0.3], [0.18, 1.1 * Math.sqrt(glowAmt)], [0.68, 0.55], [1, 0]),
    radius: R * 2.6,
  });

  // ---- Soft evening wheel bump & warm shimmer sounds ----
  fx.sound('pop', { at: 0.05, pitch: 0.68, volume: 0.38 });
  fx.sound('sparkle', { at: 0.1, pitch: 1.12, volume: 0.45 });
  fx.sound('sweep', { at: 0.16, pitch: 0.86, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.turndown-mint-fold',
  title: 'Turndown Mint Fold',
  category: 'ambient',
  kind: 'rings',
  objects: ['carpetSeam', 'wheelContact'],
  use: 'A quiet floor light ripple for a passing cart, step or room interaction: a warm brass ring spreads across a carpet seam, lifting fine evening dust motes before thinning away.',
  find: {
    en: ['brass ring', 'carpet seam', 'floor ripple', 'turndown', 'hotel ambient', 'warm ring', 'dust motes', 'evening floor light'],
    zh: ['黄铜光环', '地毯缝隙', '地面涟漪', '夜床服务', '微尘光晕', '氛围波纹'],
  },
  events: ['footstep', 'checkpoint', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  extentMax: 3.6,
  elemental: true,
  source: 'turndown-mint-fold/turndown-cart-brass-ring',
  params: {
    ringSpread: {
      default: 1.65,
      min: 0.85,
      max: 2.5,
      about: 'Outer radius the brass floor ring spreads to before thinning away, in units.',
    },
    ringGlow: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'Warmth, rim shimmer and floor light strength of the expanding brass ring.',
    },
    dustCount: {
      default: 20,
      min: 0,
      max: 46,
      about: 'Warm lamplight carpet dust motes lifted from the seam as the wheel rolls over; 0 for none.',
    },
    ringWidth: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'Initial thickness of the spreading brass ring before it thins toward the edge.',
    },
    seamLength: {
      default: 1.35,
      min: 0.7,
      max: 2.1,
      about: 'Half-length of the brass carpet threshold seam strip across the floor, in units.',
    },
    echoDelay: {
      default: 0.18,
      min: 0.08,
      max: 0.38,
      about: 'Seconds after the main brass ring that the quieter inner echo ripple leaves the seam.',
    },
    shimmerLobes: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of subtle warm brass glint lobes dancing round the spreading ring; rounded to a whole number.',
    },
    glintCount: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Tiny lamplight brass sparkles flashing along the seam and ring rim; 0 for none.',
    },
  },
  variants: {
    grandSuite: {
      about: 'A grand evening suite: wide burnished-gold brass ring over plush burgundy carpet with abundant drifting dust motes.',
      colors: ['#f2c14e', '#592338', '#ffe999'],
      params: { ringSpread: 2.25, ringGlow: 1.6, dustCount: 38, ringWidth: 1.35 },
    },
    mintTurndown: {
      about: 'Cool pillow-mint hospitality: crisp mint-emerald and silver-brass ripples over deep slate with fine evening glints.',
      colors: ['#52e5b8', '#254252', '#c8fff0'],
      params: { ringGlow: 1.35, shimmerLobes: 8, glintCount: 24, echoDelay: 0.24 },
    },
    quietCorridor: {
      about: 'A hushed late-night hallway pass: narrow, slow, dim amber ring with light dust and no rim sparkles.',
      colors: ['#d49a4a', '#3d3345', '#ffdf9e'],
      speed: 0.78,
      params: { ringSpread: 1.15, ringWidth: 0.7, ringGlow: 0.65, glintCount: 0 },
      parts: { brassGlints: { off: true } },
    },
    briskTrolley: {
      about: 'A quick housekeeping pass at nearly twice the speed, snapping a tight double ripple across a short carpet seam.',
      colors: ['#ffb84d', '#3a4a66', '#fff2b2'],
      speed: 1.65,
      params: { ringSpread: 1.3, seamLength: 0.9, echoDelay: 0.1 },
    },
    pureRipple: {
      about: 'Clean floor ring without the carpet seam bar: pure concentric brass light ripples spreading across any floor.',
      colors: ['#e8b648', '#483c59', '#ffe88a'],
      params: { ringSpread: 1.9, ringWidth: 1.25, shimmerLobes: 7 },
      parts: { carpetSeam: { off: true } },
    },
    snowRipples: {
      about: 'Soft concentric snow-white and pale ice-blue ripples spreading and fading across the ground with light drifting frost dust.',
      colors: ['#cfe6fa', '#76a9d6', '#f2f9ff'],
      speed: 0.8,
      glow: 0.55,
      params: { ringSpread: 2, ringGlow: 0.62, dustCount: 30, ringWidth: 1.4, echoDelay: 0.28, shimmerLobes: 4, glintCount: 8 },
      parts: { carpetSeam: { off: true }, wheelContact: { off: true } },
    },
    torchlightRing: {
      about: 'A ring of warm torchlight spreads across the ground as orange embers rise and fade.',
      colors: ['#ff7415', '#a83e09', '#ffcd5b'],
      glow: 1.35,
      params: { ringSpread: 2.1, ringGlow: 1.65, ringWidth: 1.05, shimmerLobes: 5, dustCount: 18 },
      parts: { carpetSeam: { off: true }, wheelContact: { off: true }, echoRing: { off: true }, brassGlints: { off: true } },
    },
    softLightCircle: {
      about: 'A clean expanding soft light circle that blooms smoothly outward with a gentle luminous halo and fades away.',
      colors: ['#ffe29c', '#dfb86b', '#fff9e8'],
      speed: 0.85,
      glow: 1.55,
      params: { ringSpread: 1.9, ringGlow: 2, dustCount: 0, ringWidth: 1.85, echoDelay: 0.08, shimmerLobes: 3, glintCount: 0 },
      parts: { carpetSeam: { off: true }, wheelContact: { off: true }, carpetDust: { off: true }, brassGlints: { off: true } },
    },
    chalkBreeze: {
      about: 'A soft breeze lifts fine white chalk dust from a fading line on the floor.',
      colors: ['#d6d5cf', '#757e89', '#fffaf0'],
      speed: 0.68,
      scale: 1.3,
      glow: 0,
      density: 2.5,
      params: { ringSpread: 0.85, ringWidth: 0.75, seamLength: 0.82, ringGlow: 0.3, dustCount: 46, glintCount: 0 },
      parts: {
        wheelContact: { off: true }, brassRing: { stretch: [1, 0.2] }, echoRing: { off: true },
        brassGlints: { off: true }, light: { off: true },
        carpetDust: { size: 0.85, offset: [0, 0.22], stretch: [1.35, 0.72] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
