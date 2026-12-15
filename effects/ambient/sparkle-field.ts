import { defineEffect, fade, keys, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'density' | 'area' | 'starSize' | 'glints' | 'shimmer' | 'motes' | 'drift' | 'spin';

const UP = Math.PI / 2;
/** Three seconds: a whole number of drawings at both 15 fps (toon) and 12 fps (pixel), so the loop never stutters. */
const PERIOD = 3;
/** Seconds the ending takes after stop(): no new twinkles appear, and those already visible shrink cleanly away. */
const RELEASE = 0.6;

/** Shared by normal and reduced-motion builds so parts, colours and sounds never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const area = fx.p.area;
  const density = fx.p.density;
  const drift = fx.p.drift * (calm ? 0.45 : 1);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  // Pixel crosses stay upright on the art-pixel grid so their four points never break into jagged diagonal chunks.
  const spin = calm || pix ? 0 : fx.p.spin;
  // Share the available space between the layers. In a small, busy field,
  // trade some of the extra count for room between stars, then ease their
  // radii toward that spacing. Both controls keep increasing independently.
  const fill = 0.4 + 0.24 * fx.p.glints + 0.22 * fx.p.shimmer + 0.14 * fx.p.motes;
  const requested = density * fx.intensity;
  const crowd = requested * fill * (1.8 / area) ** 2;
  const k = requested / Math.max(1, crowd / (pix ? 1 : 1.8)) ** 0.48;
  const footprint = fx.p.starSize * Math.sqrt(k * fill) * (1.8 / area);
  const shrink = Math.max(1, footprint / (pix ? 1 : 1.35)) ** 0.78;
  const starSize = fx.p.starSize / shrink;
  // Soft themes feather thin four-point arms and do not get the flat themes' chunk boost, so scale stars up by edge
  // softness to keep equal visual weight across neon, toon and pixel; keep drifting motes delicate beside the stars.
  const starWeight = (1 + 0.85 * fx.look.edge) * starSize;
  const shimmerWeight = (1 + 0.55 * fx.look.edge) * starSize;
  const moteWeight = (1 + 0.45 * fx.look.edge) / Math.sqrt(fx.look.chunk * shrink);
  // Flat themes (toon, pixel) draw solid opaque paint rather than additive light, so keep glow moderate there while
  // letting soft themes shine at full light.
  const lightGlow = flat ? 0.45 : 1;
  // Flat themes turn half-transparent marks into grey ghosts or checkerboards, so there every sparkle enters and
  // leaves purely by size while staying solid.
  const shrinkOut = { size: keys([0, 1], [0.42, 0]) };

  // Scattered soft twinkle-blooms across the field on soft themes (never a static central orb), plus an ambient light.
  if (soft) {
    fx.sprites({
      name: 'bloom',
      sprite: 'glow',
      rate: (calm ? 5 : 8) * k,
      life: calm ? [1, 1.5] : [0.6, 1],
      from: { shape: 'disc', r: area * 0.9 },
      speed: 0,
      size: [0.42 * starSize, 0.8 * starSize],
      sizeOver: keys([0, 0.35], [0.35, 1], [1, 0.45]),
      alpha: (calm ? 0.22 : 0.24) / Math.sqrt(shrink),
      alphaOver: keys([0, 0], [0.3, 1], [1, 0]),
      color: ['secondary', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
  }
  fx.light({
    name: 'bloom',
    color: 'primary',
    intensity: calm ? 0.55 : (u) => 0.45 + 0.2 * pulse(2)(u),
    radius: area * 2.4,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // Hero four-point stars popping into view in place, growing, flashing and shrinking over 0.5 s (divides 3 s).
  const starTwinkle = calm
    ? keys([0, 0], [0.28, 0.85], [0.5, 1], [0.78, 0.65], [1, 0])
    : keys([0, 0], [0.15, 0.72], [0.28, 1], [0.52, 0.85], [0.82, 0.3], [1, 0]);
  const starAlpha = flat ? 1 : keys([0, 0], [0.16, 1], [0.55, 0.95], [1, 0]);
  fx.sprites({
    name: 'stars',
    sprite: 'flare',
    rate: (calm ? 8.5 : 15) * k,
    life: calm ? [0.75, 1] : [0.375, 0.5],
    from: { shape: 'disc', r: area },
    speed: 0,
    size: [0.2 * starWeight, 0.36 * starWeight],
    sizeOver: starTwinkle,
    rot: spin === 0 ? 0 : [-0.22 * spin, 0.22 * spin],
    spin: spin === 0 ? 0 : [-1.5 * spin, 1.5 * spin],
    color: ['core', 'primary', 'primary'],
    alphaOver: starAlpha,
    glow: lightGlow,
    close: shrinkOut,
  });

  // Accent four-point glints flashing crisply between the main stars (angled 45 degrees on smooth themes). Over a
  // light backdrop `core` is tinted warm or dark, so paint glints in pure accent there to keep their jewel colour clean.
  if (fx.p.glints > 0) {
    const glintTwinkle = calm
      ? keys([0, 0], [0.3, 0.88], [0.52, 1], [0.8, 0.55], [1, 0])
      : keys([0, 0], [0.14, 0.75], [0.26, 1], [0.48, 0.76], [0.8, 0.22], [1, 0]);
    const glintAlpha = flat ? 1 : keys([0, 0], [0.16, 1], [0.48, 0.92], [1, 0]);
    const baseRot = pix ? 0 : Math.PI / 4;
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: (calm ? 7.5 : 13) * fx.p.glints * k,
      life: calm ? [0.75, 1] : [0.3, 0.5],
      from: { shape: 'disc', r: area * 0.95 },
      speed: 0,
      size: [0.15 * starWeight, 0.27 * starWeight],
      sizeOver: glintTwinkle,
      rot: spin === 0 ? baseRot : [baseRot - 0.18 * spin, baseRot + 0.18 * spin],
      spin: spin === 0 ? 0 : [-1.8 * spin, 1.8 * spin],
      color: onLight ? 'accent' : ['core', 'accent', 'accent'],
      alphaOver: glintAlpha,
      glow: lightGlow,
      close: shrinkOut,
    });
  }

  // Secondary diamond shimmer specks popping in place for faceted jewel depth and strong secondary colour.
  if (fx.p.shimmer > 0) {
    const shimmerPulse = calm
      ? keys([0, 0], [0.28, 0.85], [0.58, 0.95], [1, 0])
      : keys([0, 0], [0.2, 0.85], [0.36, 1], [0.68, 0.55], [1, 0]);
    const shimmerAlpha = flat ? 1 : keys([0, 0], [0.2, 0.95], [0.55, 0.85], [1, 0]);
    fx.sprites({
      name: 'shimmer',
      sprite: 'diamond',
      rate: (calm ? 7 : 12.5) * fx.p.shimmer * k,
      life: calm ? [0.75, 1] : [0.4, 0.6],
      from: { shape: 'disc', r: area * 0.92 },
      speed: 0,
      size: [0.115 * shimmerWeight, 0.19 * shimmerWeight],
      sizeOver: shimmerPulse,
      rot: spin === 0 ? 0 : [-0.25 * spin, 0.25 * spin],
      spin: spin === 0 ? 0 : [-1.1 * spin, 1.1 * spin],
      color: onLight ? 'secondary' : ['core', 'secondary', 'secondary'],
      alphaOver: shimmerAlpha,
      glow: flat ? 0.45 : 0.9,
      close: shrinkOut,
    });
  }

  // Slow buoyant motes drifting gently between the twinkling stars; negative gravity lets the game's gravity and wind
  // steer them naturally while drag keeps elemental lift comfortably inside the area.
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: (calm ? 4 : 6.5) * fx.p.motes * k,
      life: [0.75, 1],
      from: { shape: 'disc', r: area * 0.85, at: [0, -area * 0.15] },
      dir: UP,
      spread: 0.9,
      speed: [0.12 * drift, 0.28 * drift],
      gravity: -0.65 * drift,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.12 * drift, freq: 1.1 },
      size: [0.065 * moteWeight, 0.115 * moteWeight],
      sizeOver: keys([0, 0], [0.18, 1], [0.76, 0.85], [1, 0]),
      alphaOver: flat ? 1 : fade(0.18, 0.3),
      color: ['secondary', 'primary', 'secondary'],
      glow: flat ? 0.45 : 0.95,
      close: shrinkOut,
    });
  }

  fx.sound('sparkle', { loop: true, volume: Math.min(1, 0.28 + 0.24 * density) });
}

export default defineEffect({
  id: 'ambient.sparkle-field',
  title: 'Magic sparkles',
  category: 'ambient',
  use: 'An enchanted place glitters with four-point stars twinkling in place and slow drifting motes. Place it over a magical area and stop it when the enchantment fades.',
  find: {
    en: ['magic sparkles', 'sparkle field', 'glitter', 'twinkle', 'enchanted', 'fairy dust', 'shimmer', 'magic area', 'stars', 'ambient sparkles'],
    zh: ['魔法闪光', '星光闪烁', '闪耀区域', '附魔光效', '仙尘', '星点'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.3,
  // At area 4.5, starSize 2 and drift 2.2, stars span 4.5 and buoyant motes reach about 4.7.
  extentMax: 5.0,
  elemental: true,
  params: {
    density: { default: 1, min: 0.25, max: 2.5, about: 'How many sparkles twinkle at once: 0.25 is a sparse shimmer, 1 a gentle glitter, 2.5 a dense enchanted field.' },
    area: { default: 1.8, min: 0.6, max: 4.5, about: 'Radius of the glittering area in units; 1.8 covers an enchanted patch, 4.5 a wide clearing.' },
    starSize: { default: 1, min: 0.5, max: 2, about: 'Size of the four-point stars and glints. In a crowded field they grow more slowly so the tips stay separate.' },
    glints: { default: 1, min: 0, max: 2.5, about: 'How many angled accent four-point glints flash between the main stars; 0 for none.' },
    shimmer: { default: 1, min: 0, max: 2.5, about: 'How many secondary diamond shimmer specks twinkle across the field; 0 for none.' },
    motes: { default: 1, min: 0, max: 2.5, about: 'How many slow buoyant motes drift between the twinkling stars; 0 for none.' },
    drift: { default: 1, min: 0.2, max: 2.2, about: 'How fast the drifting motes rise and sway through the field.' },
    spin: { default: 0.6, min: 0, max: 2.5, about: 'How much the four-point stars gently turn as they twinkle; 0 holds them upright.' },
  },
  variants: {
    fairy: {
      about: 'Warm golden fairy dust: larger four-point stars with rich drifting motes and gentle golden shimmer.',
      colors: ['#ffd94a', '#ff8c42', '#fff6a8'],
      params: { density: 1.4, starSize: 1.35, motes: 2, shimmer: 1.5, spin: 1.2 },
    },
    frost: {
      about: 'Crisp icy glitter: sharp pale-blue glints and crystal shimmer with upright stars and no drifting motes.',
      colors: ['#7ce8ff', '#3a7bff', '#e8fbff'],
      params: { glints: 2.2, shimmer: 2, motes: 0, spin: 0, starSize: 0.85 },
      parts: { bloom: { off: true } },
    },
    arcane: {
      about: 'Arcane enchantment: deep violet and magenta sparkles spinning briskly over a wide enchanted clearing.',
      colors: ['#b85cff', '#5c24d9', '#ff5ce8'],
      params: { area: 2.8, density: 1.5, spin: 2.2, drift: 1.6 },
    },
    subtle: {
      about: 'A quiet, sparse shimmer: slow-paced floating stars with no accent glints, for gentle background magic.',
      speed: 0.7,
      params: { density: 0.63, starSize: 1.16, glints: 0, motes: 0.75, drift: 0.55, spin: 0.2 },
    },
    dense: {
      about: 'A rich glittering cloud: packed with large twinkling stars, bright glints and lively rising motes.',
      params: { density: 2.2, starSize: 1.3, glints: 2, motes: 1.8, drift: 1.5 },
      volume: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
