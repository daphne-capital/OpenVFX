import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { diffusionHalo, diffusionRays } from '../../shapes/light-soft-focus-diffusion-glow.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'bleedRadius' | 'bloomWarmth' | 'weaveAmount' | 'rayCount' | 'rayLength' | 'breathDepth' | 'motes' | 'glints';

// Two seconds: exact 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
const OPEN = 0.35;
const RELEASE = 0.6;
const ROOM = 1.18;
const UP = Math.PI / 2;

/** Both full and reduced-motion versions share one builder; `calm` steadies the breath and holds glints still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.bleedRadius;
  const warmth = fx.p.bloomWarmth;
  const weave = fx.p.weaveAmount;
  const rays = Math.max(4, Math.round(fx.p.rayCount / 2) * 2);
  const rayLen = fx.p.rayLength;
  const breath = calm ? fx.p.breathDepth * 0.25 : fx.p.breathDepth;
  const moteRate = fx.p.motes * fx.intensity;
  const glintRate = fx.p.glints * fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();
  const baseAngle = phase * (Math.PI / rays);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = soft && fx.look.backdrop === 'light' ? 1 : 0;
  const breathe = pulse(1);

  const haloQuad = R / 0.84;
  const rayQuad = R * (0.72 + 0.32 * rayLen);
  const haloBase = { radius: 0.84, warmth, weave, breath, phase, solid: flat ? 1 : 0, onLight };
  const rayBase = { rays, reach: 0.86, breath, spin: 0, angle: baseAngle, solid: flat ? 1 : 0, onLight };

  // Closing curves: as the candle burns down on stop(), the diffusion haze tightens and warms into a final clinging halo, then vanishes.
  const haloClose = {
    size: keys([0, 1], [0.22, 0.82], [0.58, 0.38], [0.86, 0]),
    p: { warmth: keys([0, 1], [0.35, 1.32], [0.82, 0.6]) },
  };
  const rayClose = {
    size: keys([0, 1], [0.16, 1.1], [0.72, 0]),
  };

  // ---- 1. Opening & Standing Soft-Focus Edge-Bleed Diffusion Halo + Warm Light
  fx.shape(diffusionHalo, {
    name: 'halo',
    loop: false,
    dur: OPEN,
    size: (u) => haloQuad * (0.22 + 0.78 * ease.outCubic(u)),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.72 : 0.14,
    alpha: (u) => (u < 1 ? (flat ? 1 : fade(0.2, 0)(u)) : 0),
    p: haloBase,
  });
  fx.shape(diffusionHalo, {
    name: 'halo',
    at: OPEN,
    size: haloQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.72 : 0.14,
    p: haloBase,
    close: haloClose,
  });
  fx.light({
    name: 'halo',
    loop: false,
    dur: OPEN,
    color: 'primary',
    intensity: ramp(0.25, 0.7 + 0.35 * warmth, ease.out),
    radius: R * 2.8,
  });
  fx.light({
    name: 'halo',
    at: OPEN,
    color: 'primary',
    intensity: (u) => (0.7 + 0.35 * warmth) * (0.86 + 0.18 * breath * breathe(u)),
    radius: R * 2.8,
    close: { alpha: keys([0, 1], [0.3, 0.9], [0.86, 0]) },
  });

  // ---- 2. Gauze / Soft-Focus Diffraction Star Rays (bold accent share in every theme)
  fx.shape(diffusionRays, {
    name: 'rays',
    loop: false,
    dur: OPEN,
    size: (u) => rayQuad * (0.18 + 0.82 * ease.outBack(u)),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.88 : 0.2,
    alpha: (u) => (u < 1 ? (flat ? 1 : fade(0.18, 0)(u)) : 0),
    p: rayBase,
  });
  fx.shape(diffusionRays, {
    name: 'rays',
    at: OPEN,
    size: rayQuad,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.88 : 0.2,
    p: rayBase,
    close: rayClose,
  });

  // ---- 3. Breathing Edge-Bleed Halo Ring (opening bloom, gentle rhythmic pulse, and tightening close on stop)
  const ringQuad = R * (flat ? 1.02 : 1.02 * ROOM);
  const ringScale = flat ? 1 : 1 / ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'bleedRing',
      loop: false,
      dur: 0.42,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.2, 0.88, ease.outCubic), width: ramp(0.08 * chunk, 0) },
    });
    fx.shape(solidRing, {
      name: 'bleedRing',
      at: OPEN,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: (u) => 0.28 + 0.6 * ease.out(Math.max(0, (u - 0.14) / 0.86)),
        width: keys([0, 0], [0.14, 0], [0.22, 0.064 * chunk * (0.7 + 0.3 * breath)], [0.8, 0]),
      },
      close: { size: keys([0, 1], [0.35, 0]) },
    });
    fx.shape(solidRing, {
      name: 'bleedRing',
      when: 'stop',
      dur: 0.44,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.84, 0.12, ease.inOut), width: keys([0, 0.075 * chunk], [0.65, 0.055 * chunk], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'bleedRing',
      loop: false,
      dur: 0.42,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.85,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.2 * ringScale, 0.88 * ringScale, ease.outCubic), width: ramp(0.12 * ringScale, 0.025 * ringScale, ease.out) },
    });
    fx.shape(ring, {
      name: 'bleedRing',
      at: OPEN,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.78,
      alpha: keys([0, 0], [0.14, 0], [0.32, 0.46 + 0.18 * Math.min(1, breath * 0.6)], [0.95, 0]),
      p: {
        radius: (u) => (0.28 + 0.6 * ease.out(Math.max(0, (u - 0.14) / 0.86))) * ringScale,
        width: ramp(0.09 * ringScale, 0.022 * ringScale, ease.out),
        bloom: 0.85,
      },
      close: { size: keys([0, 1], [0.38, 0]) },
    });
    fx.shape(ring, {
      name: 'bleedRing',
      when: 'stop',
      dur: 0.44,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.88,
      alpha: keys([0, 0.7], [0.35, 0.82], [1, 0]),
      p: { radius: ramp(0.84 * ringScale, 0.12 * ringScale, ease.inOut), width: ramp(0.1 * ringScale, 0.025 * ringScale, ease.out) },
    });
  }

  // ---- 4. Warm Buoyant Dust Motes drifting lazily upward through the diffused glow
  const moteSizeOver = pix ? keys([0, 0.35], [0.18, 1], [0.76, 0.85], [1, 0]) : bump(0.35);
  const moteAlphaOver = pix ? undefined : fade(0.16, 0.36);
  const quickShrink = { size: keys([0, 1], [0.3, 0]) };

  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate * 0.7,
      life: [0.65, 1.0],
      from: { shape: 'disc', r: R * 0.85 },
      dir: UP,
      spread: 0.7,
      speed: [0.08, 0.28],
      gravity: -0.75,
      drag: 1.8,
      size: [0.06, 0.105],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      wobble: calm ? { amp: 0.02, freq: 0.5 } : { amp: 0.09, freq: 1.0 },
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.85 : 0.18,
      close: quickShrink,
    });
    fx.sprites({
      name: 'motes',
      sprite: 'puff',
      rate: moteRate * 0.3,
      life: [0.6, 1.0],
      from: { shape: 'disc', r: R * 0.75 },
      dir: UP,
      spread: 0.9,
      speed: [0.05, 0.18],
      gravity: -0.55,
      drag: 2.2,
      size: [0.1, 0.16],
      sizeOver: moteSizeOver,
      alpha: soft ? 0.42 : 1,
      alphaOver: moteAlphaOver,
      wobble: calm ? { amp: 0.015, freq: 0.5 } : { amp: 0.07, freq: 0.9 },
      color: ['secondary', 'primary'],
      glow: soft ? 0.55 : 0.05,
      close: quickShrink,
    });
    // Final soft wisp of warm motes lifting as the candle halo extinguishes on stop().
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.min(20, 0.9 * fx.p.motes * k),
      emit: 0.1,
      life: [0.18, 0.28],
      from: { shape: 'disc', r: R * 0.52 },
      dir: UP,
      spread: 0.55,
      speed: [0.35, 0.95],
      gravity: -1.6,
      drag: 1.8,
      size: [0.055, 0.095],
      sizeOver: keys([0, 0.5], [0.2, 1], [0.72, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: ['core', 'secondary', 'primary'],
      glow: soft ? 0.9 : 0.18,
    });
  }

  // ---- 5. Fine Highlight Star-Glints riding on the brightest rim & woven highlights
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: glintRate * 0.65,
      life: [0.55, 1.0],
      from: { shape: 'ring', r: R * 0.52 },
      dir: UP,
      spread: 1.4,
      speed: [0.06, 0.22],
      gravity: -0.55,
      drag: 2.2,
      size: [0.1, 0.175],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : bump(0.38),
      spin: calm ? 0 : [-1.8, 1.8],
      wobble: calm ? { amp: 0.015, freq: 0.5 } : { amp: 0.06, freq: 0.9 },
      color: ['accent', 'core', 'primary'],
      glow: soft ? 1 : 0.2,
      close: quickShrink,
    });
    fx.sprites({
      name: 'glints',
      sprite: 'spark',
      rate: glintRate * 0.35,
      life: [0.45, 1.0],
      from: { shape: 'disc', r: R * 0.72 },
      dir: UP,
      spread: 1.8,
      speed: [0.08, 0.24],
      gravity: -0.45,
      drag: 2.4,
      size: [0.05, 0.08],
      aspect: [1.6, 2.5],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['accent', 'secondary'],
      glow: soft ? 0.95 : 0.2,
      close: quickShrink,
    });
  }

  // ---- Audio and subtle feel
  fx.sound('heal', { volume: 0.42, pitch: 1.04 });
  fx.sound('sparkle', { loop: true, volume: 0.22, pitch: 0.9 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.85 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'light.soft-focus-diffusion-glow',
  title: 'Soft Focus Diffusion Glow',
  category: 'light',
  kind: 'glow',
  objects: [],
  use: 'A warm candle rim bleeds a soft-focus diffusion haze and gauze diffraction rays across woven linen; stop it to tighten the halo down and extinguish it cleanly.',
  find: {
    en: ['soft focus', 'diffusion glow', 'candle halo', 'edge bleed', 'bloom glow', 'warm haze', 'star filter', 'linen light'],
    zh: ['柔焦光晕', '漫射柔光', '烛光光晕', '边缘溢光', '星芒柔焦'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  extentMax: 3.3,
  elemental: true,
  source: 'soft-focus-diffusion-glow/candle-edge-bleed-on-linen',
  params: {
    bleedRadius: { default: 1.45, min: 0.85, max: 2.3, about: 'Outer reach of the soft-focus edge-bleed halo across the surface, in units.' },
    bloomWarmth: { default: 1, min: 0.35, max: 1.9, about: 'Richness and luminous depth of the warm haze bleeding from the bright rim.' },
    weaveAmount: { default: 1, min: 0.15, max: 2, about: 'Visibility of the woven linen cross-grain texture catching the diffused light.' },
    rayCount: { default: 4, min: 4, max: 8, about: 'Number of soft-focus gauze diffraction rays radiating from the bright rim; rounded to an even whole number.' },
    rayLength: { default: 1, min: 0.35, max: 1.75, about: 'Reach and fullness of the star-filter diffusion rays across the halo.' },
    breathDepth: { default: 1, min: 0.2, max: 2, about: 'How deeply the candle haze swells and tightens with each 2 s breath.' },
    motes: { default: 12, min: 0, max: 28, about: 'Warm dust motes drifting up through the hazy glow per second; 0 for none.' },
    glints: { default: 10, min: 0, max: 26, about: 'Fine highlight star-sparkles twinkling across the bright rim per second; 0 for none.' },
  },
  variants: {
    candlelight: {
      about: 'Warm beeswax amber on coarse linen: deep honey bleed, textured weave and abundant floating dust motes.',
      colors: ['#ffb84d', '#b85418', '#ffe49e'],
      params: { bloomWarmth: 1.6, weaveAmount: 1.6, motes: 22, rayCount: 4 },
    },
    moonHaze: {
      about: 'A cool silver-indigo lunar mist halo: wide six-rayed veil breathing slowly with quieted glints.',
      colors: ['#8cb8ff', '#3b5299', '#d8f0ff'],
      speed: 0.7,
      params: { bleedRadius: 2, rayCount: 6, rayLength: 1.45, breathDepth: 0.55, glints: 6 },
    },
    rosePortrait: {
      about: 'A nostalgic soft-focus rose wash: tight velvety bloom with delicate highlight glints and no dust motes.',
      colors: ['#ff8fb8', '#a83c6c', '#ffd6a5'],
      params: { bleedRadius: 1.15, bloomWarmth: 1.4, rayLength: 0.65, motes: 0, glints: 18 },
      parts: { motes: { off: true } },
    },
    starFilter: {
      about: 'A crisp cinematic eight-point lens star: long shimmering diffraction rays with high sparkle and no bleed ring.',
      colors: ['#5ce6ff', '#2868b8', '#fff07c'],
      params: { rayCount: 8, rayLength: 1.65, weaveAmount: 0.35, glints: 24 },
      parts: { bleedRing: { off: true } },
    },
    amberRose: {
      about: 'A soft amber glow spreads into a rose fringe across the woven threads of a blanket.',
      colors: ['#ff9b40', '#ff3876', '#ff906f'],
      speed: 0.68,
      params: { bleedRadius: 1.78, bloomWarmth: 1.46, weaveAmount: 0.65, breathDepth: 0.54, motes: 0, glints: 0 },
      parts: { rays: { off: true }, bleedRing: { off: true } },
    },
    spreadingMist: {
      about: 'A pale seafoam halo spreads out slowly and swells like a bank of mist.',
      colors: ['#aeece4', '#6286c8', '#defafa'],
      speed: 0.45,
      params: { bleedRadius: 2.1, bloomWarmth: 0.74, weaveAmount: 0.15, breathDepth: 1.9, motes: 0, glints: 0 },
      parts: { rays: { off: true }, bleedRing: { off: true } },
    },
    lensCircles: {
      about: 'A bright cyan lens ring floats inside a wider violet halo.',
      colors: ['#9893ff', '#5539ad', '#6bf2ff'],
      params: { bleedRadius: 1.72, weaveAmount: 0.15, breathDepth: 0.35, motes: 0, glints: 0 },
      parts: { rays: { off: true }, bleedRing: { size: 0.72 } },
    },
    linenBulge: {
      about: 'A swelling bulge of woven linen cloth framed by a bright glowing light ring.',
      colors: ['#e8d4ad', '#82674d', '#ffea8f'],
      glow: 1.15,
      params: { bleedRadius: 1.6, bloomWarmth: 0.95, weaveAmount: 2, breathDepth: 1.85, motes: 0, glints: 0 },
      parts: { rays: { off: true }, motes: { off: true }, glints: { off: true } },
    },
    warmCrystal: {
      about: 'A soft warm amber-peach crystal glow with subtle six-point facet shimmer and gentle inner glints.',
      colors: ['#ffaa55', '#e8683a', '#fff1c7'],
      speed: 0.6,
      glow: 1.2,
      params: { bleedRadius: 1.55, bloomWarmth: 1.85, weaveAmount: 0.15, rayCount: 6, rayLength: 0.4, breathDepth: 0.5, motes: 0, glints: 14 },
      parts: { rays: { opacity: 0.22, size: 0.68 }, bleedRing: { off: true }, motes: { off: true }, glints: { size: 0.82 } },
    },
    brassLensGreen: {
      about: 'A vivid green optical halo glowing inside a warm burnished brass lens rim.',
      colors: ['#1ee850', '#c8922c', '#f2c352'],
      speed: 0.72,
      glow: 1.15,
      params: { bleedRadius: 1.5, bloomWarmth: 1.55, weaveAmount: 0.15, breathDepth: 0.4, motes: 0, glints: 0 },
      parts: {
        rays: { off: true },
        motes: { off: true },
        glints: { off: true },
        bleedRing: { size: 1.02, colors: ['#b87c1e', '#6e450c', '#f5c84e'] },
      },
    },
    roseGoldThroat: {
      about: 'A small rose-gold glow at the throat swells gently with each breath.',
      colors: ['#ffa66b', '#fa527f', '#ffd79e'],
      speed: 0.55,
      glow: 0.86,
      params: { bleedRadius: 0.9, bloomWarmth: 1.32, weaveAmount: 0.15, breathDepth: 1.24, motes: 0, glints: 0 },
      parts: { rays: { off: true }, bleedRing: { off: true } },
    },
    ceilingHalo: {
      about: 'A steady soft warm-white ceiling light halo diffusing smoothly through a frosted shade.',
      colors: ['#fff2cc', '#e8c882', '#fffbe8'],
      speed: 0.45,
      glow: 1.1,
      params: { bleedRadius: 1.95, bloomWarmth: 1.25, weaveAmount: 0.15, breathDepth: 0.2, motes: 0, glints: 0 },
      parts: { rays: { off: true }, bleedRing: { off: true }, motes: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
