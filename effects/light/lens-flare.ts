import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lensGhosts, lensHalo, lensStar, lensStreak } from '../../shapes/lens-flare.ts';

type Params =
  | 'streakLength'
  | 'ghostCount'
  | 'starSize'
  | 'rays'
  | 'streakHeight'
  | 'ghostScale'
  | 'ghostSpread'
  | 'shimmer';

// Two seconds: exact whole number of frames at 15 fps (toon) and 12 fps (pixel) so the shimmer loop never stutters.
const PERIOD = 2;
const RELEASE = 0.45;
// Smooth close curve that reaches 0 cleanly before the last 12 fps pixel step so nothing ever pops or ghosts.
const CLOSE_SIZE = keys([0, 1], [0.76, 0]);
const CLOSE_ALPHA = keys([0, 1], [0.76, 0]);

/** Shared builder for normal and reduced-motion versions. Reads live `strength` input (default 1). */
function make(fx: Fx<Params>, calm: boolean): void {
  const streakLen = fx.p.streakLength;
  const streakH = fx.p.streakHeight;
  const starR = fx.p.starSize;
  const rays = Math.round(fx.p.rays);
  const ghostCount = Math.round(fx.p.ghostCount);
  const ghostScale = fx.p.ghostScale;
  const ghostSpread = fx.p.ghostSpread;
  const shimmer = calm ? 0 : fx.p.shimmer;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const px = fx.look.theme.pixel;

  // Per-play tiny seed angle variation so repeated plays do not look stamped, while holding still across periods.
  const rot0 = fx.rand.range(-0.14, 0.14);

  /** Live brightness & scale response to the game's `strength` input (0 dims out, 1 normal, up to 2.5 dazzling). */
  const strength = (): number => Math.max(0, Math.min(2.5, fx.input('strength', 1)));
  /** Seamless periodic breathing shimmer over the 2 s period (exact match at u=0 and u=1). */
  const breathe = (u: number, phase = 0): number => 1 + shimmer * Math.cos(u * TAU + phase);
  const alphaGain = (base: number, u: number, phase = 0): number => {
    const s = strength();
    if (s <= 0.002) return 0;
    return Math.min(1, base * Math.min(1.35, s) * (1 + shimmer * 0.45 * Math.cos(u * TAU + phase)));
  };
  const sizeGain = (base: number, u: number, phase = 0): number => {
    const s = strength();
    if (s <= 0.002) return 0;
    return base * (0.35 + 0.65 * Math.sqrt(s)) * breathe(u, phase);
  };

  // ---- 1. Mirrored screen-space lens ghosts & rings: chain along the line from ANCHOR through screen centre (0, 0).
  const ghostParams = {
    count: ghostCount,
    scale: ghostScale * Math.min(1.4, k),
    span: ghostSpread,
    axisAngle: -0.52,
    px,
    pulse: (u: number) => breathe(u, 0.8),
  };

  fx.post(lensGhosts, {
    name: 'ghosts',
    anchored: true,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: (u) => alphaGain(soft ? 0.88 : 0.76, u, 0.8),
    p: { ...ghostParams, discs: 1, rings: 0 },
    close: { alpha: CLOSE_ALPHA },
  });

  fx.post(lensGhosts, {
    name: 'rings',
    anchored: true,
    color: 'accent',
    color2: 'secondary',
    color3: 'accent',
    alpha: (u) => alphaGain(soft ? 0.92 : 0.82, u, 1.4),
    p: { ...ghostParams, discs: 0, rings: 1 },
    close: { alpha: CLOSE_ALPHA },
  });

  // Flat themes end world shapes cleanly by shrinking to 0 (no alpha fade -> zero toon grey / pixel checker).
  const worldClose = soft ? { size: CLOSE_SIZE, alpha: CLOSE_ALPHA } : { size: CLOSE_SIZE };

  // ---- 2. Soft origin bloom (soft themes only) + clean un-inked optical iris halo at the source.
  if (soft) {
    fx.shape(glow, {
      name: 'halo',
      size: (u) => sizeGain(starR * 1.15 * k, u, 0.3),
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => alphaGain(0.55, u, 0.3),
      p: { radius: 0.92, power: 2.3 },
      close: { size: CLOSE_SIZE, alpha: CLOSE_ALPHA },
    });
  }

  fx.shape(lensHalo, {
    name: 'halo',
    size: (u) => sizeGain(starR * 0.92 * k, u, 0.5),
    color: 'secondary',
    color2: 'core',
    glow: soft ? 0.85 : 0.4,
    alpha: (u) => alphaGain(soft ? 0.68 : 1, u, 0.5),
    p: {
      radius: 0.72,
      width: soft ? 0.058 : 0.074,
      bloom: soft ? 0.9 : 0,
    },
    close: worldClose,
  });

  // ---- 3. Long horizontal anamorphic streak across the light source.
  fx.shape(lensStreak, {
    name: 'streak',
    size: [
      (u) => sizeGain(streakLen * k, u, 0.2),
      (u) => sizeGain(streakH * (soft ? 1 : 1.1) * k, u, 0.2),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 1,
    alpha: (u) => alphaGain(soft ? 0.94 : 1, u, 0.2),
    p: {
      thick: soft ? 0.44 : 0.48,
      bloom: 1,
      pulse: (u) => breathe(u, 0.2),
    },
    close: worldClose,
  });

  // ---- 4. Bright star-shaped diffraction glow right at the origin.
  fx.shape(lensStar, {
    name: 'star',
    size: (u) => sizeGain(starR * k, u),
    rot: calm ? rot0 : (u) => rot0 + 0.06 * Math.sin(u * TAU),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 1,
    alpha: (u) => alphaGain(1, u),
    p: {
      radius: 0.78,
      inner: soft ? 0.16 : 0.24,
      rays,
      bloom: 1,
      pulse: (u) => breathe(u),
    },
    close: worldClose,
  });

  // ---- 5. Dynamic scene light driven by `strength`.
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 1.2 * strength() * breathe(u),
    radius: starR * 3.5,
    close: { alpha: CLOSE_ALPHA },
  });

  // Quiet, airy harmonic shimmer while the lens flare stays active; stops cleanly on stop().
  fx.sound('sparkle', { loop: true, volume: 0.22, pitch: 1.45 });
}

export default defineEffect({
  id: 'light.lens-flare',
  title: 'Lens flare',
  category: 'light',
  kind: 'glints',
  objects: [],
  use: 'A bright light source caught by a camera lens: an origin star glow with a horizontal streak and a chain of bokeh ghosts mirrored through screen centre. Drive brightness live with handle.set("strength", 0..2).',
  find: {
    en: ['lens flare', 'anamorphic', 'sun glare', 'camera flare', 'light flare', 'bokeh ghosts', 'optical glare'],
    zh: ['镜头光晕', '眩光', '炫光', '变形镜头光斑', '太阳光晕'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 2.5,
  // At max streakLength (4.5), shimmer (0.45) and starSize (2.0), world layers stay inside 5.6 units.
  extentMax: 5.6,
  elemental: true,
  params: {
    streakLength: { default: 2.2, min: 0.8, max: 4.5, about: 'Half-length of the horizontal anamorphic lens streak in units.' },
    ghostCount: { default: 5, min: 2, max: 6, about: 'Number of bokeh ghost discs and rings strung through the screen centre; rounded to a whole number.' },
    starSize: { default: 1.05, min: 0.45, max: 2.0, about: 'Radius of the bright star-shaped glow at the light source, in units.' },
    rays: { default: 6, min: 4, max: 10, about: 'Diffraction spikes on the origin star glow; rounded to a whole number.' },
    streakHeight: { default: 0.24, min: 0.1, max: 0.55, about: 'Vertical half-thickness of the horizontal anamorphic streak, in units.' },
    ghostScale: { default: 1, min: 0.5, max: 1.8, about: 'Size multiplier for the mirrored ghost discs and rings.' },
    ghostSpread: {
      default: 0.58, min: 0.25, max: 0.9,
      about: 'How far the ghost chain spreads across the screen when the source is near screen centre.',
    },
    shimmer: { default: 0.16, min: 0, max: 0.4, about: 'Gentle breathing shimmer of the flare over each 2 s cycle; 0 holds it completely steady.' },
  },
  variants: {
    anamorphic: {
      about: 'A widescreen cinema blue flare: an extra-long thin sapphire streak with six cool bokeh ghosts.',
      colors: ['#5ecbff', '#1a52ff', '#a8f0ff', '#ffffff'],
      params: { streakLength: 4.0, streakHeight: 0.14, ghostCount: 6, rays: 4, starSize: 0.95 },
    },
    sunburst: {
      about: 'A warm golden sun glare: a large ten-pointed solar star with big amber ghosts and a short subtle streak.',
      colors: ['#ffd466', '#ff8c24', '#fff2b8', '#ffffff'],
      params: { starSize: 1.7, rays: 10, streakLength: 1.2, ghostScale: 1.45, ghostCount: 5 },
    },
    headlight: {
      about: 'A sharp night headlight glare: crisp four-point cross rays and a bright streak with no aperture rings.',
      colors: ['#d6f7ff', '#5cb8ff', '#ffffff', '#ffffff'],
      params: { rays: 4, streakLength: 3.1, streakHeight: 0.18, ghostCount: 3, shimmer: 0.06 },
      parts: { rings: { off: true } },
    },
    prism: {
      about: 'A vivid prismatic flare: violet and magenta spectral rings and large hexagonal ghosts with no horizontal streak.',
      colors: ['#ff5cd6', '#6b2cff', '#7df2ff', '#ffffff'],
      params: { ghostCount: 6, ghostScale: 1.5, rays: 8, starSize: 1.25 },
      parts: { streak: { off: true } },
    },
    subtle: {
      about: 'A quiet ambient glint: a small, soft star and three faint ghosts with minimal shimmer and no origin ring.',
      opacity: 0.75,
      params: { starSize: 0.6, streakLength: 1.1, ghostCount: 3, ghostScale: 0.72, shimmer: 0.04 },
      parts: { halo: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
