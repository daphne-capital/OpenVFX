import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cauldronSurface } from '../../shapes/cauldron.ts';

type Params = 'radius' | 'bubbleRate' | 'bubbleSize' | 'vapour' | 'vapourHeight' | 'splash' | 'swirl' | 'underglow';

const UP = Math.PI / 2;
// Two seconds: a whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
const RELEASE = 0.6;
// Pool radius inside its quad, leaving generous room for soft rim glow without clipping the quad edge.
const POOL = 0.76;

/** Smooth solid shrink on stop: swells slightly, then closes cleanly to 0 by 72% of the release so stepped themes end spotless. */
const closePool = (e: number): number => {
  if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.6)));
};

/** Shared builder for normal and reduced-motion versions so both stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.edge < 0.25;
  const quad = R / POOL;
  const bSize = fx.p.bubbleSize;
  const rise = fx.p.vapourHeight * (calm ? 0.65 : 1);
  const swirl = calm ? 0 : Math.round(fx.p.swirl);
  const underglow = fx.p.underglow;
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Glowing simmering liquid surface lying on the ground plane (ellipse in side view, disc in top-down).
  fx.shape(cauldronSurface, {
    name: 'surface', space: 'ground', size: quad, color: 'primary', color2: 'core', color3: 'secondary',
    glow: soft ? 0.45 : 0.08, alpha: 1,
    p: { radius: POOL, swirl, underglow, bloom: 1 },
    close: { size: closePool },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'surface', space: 'ground', size: R * 1.12, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => Math.min(0.55, (0.18 + 0.08 * Math.sin(u * TAU)) * underglow),
      p: { radius: 0.92, power: 2.0 },
      close: { size: closePool, alpha: keys([0, 1], [0.72, 0]) },
    });
  }

  // ---- 2. Bubbles of mixed size swelling and snapping open directly on the liquid surface (space: 'ground').
  // In inked themes (outline > 0.05), a thin 'ring' mark gets swallowed by its ink outline into a black O, so use
  // filled inked 'disc' bubble domes there; un-inked themes (neon, pixel) get crisp hollow glossy 'ring' bubbles.
  // Life max = 1.0 s divides PERIOD (2 s) cleanly so the loop closes seamlessly.
  const rate = fx.p.bubbleRate * n;
  const inked = fx.look.outline > 0.05;
  const bubbleSwell = keys([0, 0.16], [0.58, 0.88], [0.82, 1.18], [0.91, 1.32], [0.97, 0], [1, 0]);
  fx.sprites({
    name: 'bubbles', space: 'ground', sprite: 'disc', rate: rate * 0.6, life: [0.55, 1.0],
    from: { shape: 'disc', r: R * 0.72 }, speed: 0,
    size: [0.065 * bSize, 0.145 * bSize], sizeOver: bubbleSwell, alphaOver: fade(0.06, 0.08),
    color: ['primary', 'core', 'core'], glow: soft ? 0.55 : 0.1,
    close: shrinkOut,
  });
  fx.sprites({
    name: 'bubbles', space: 'ground', sprite: inked ? 'disc' : 'ring', rate: rate * 0.8, life: [0.5, 1.0],
    from: { shape: 'disc', r: R * 0.74 }, speed: 0,
    size: inked ? [0.095 * bSize, 0.18 * bSize] : [0.095 * bSize, 0.22 * bSize],
    sizeOver: bubbleSwell, alphaOver: fade(0.05, 0.08),
    color: ['core', 'core', 'primary'], glow: soft ? 0.9 : 0.15,
    close: shrinkOut,
  });

  // ---- 3. Tiny liquid splash droplets kicked up as bubbles pop, arcing under real downward gravity.
  // Life max = 0.5 s divides PERIOD (2 s) four times cleanly.
  const splashRate = rate * 1.6 * fx.p.splash;
  if (splashRate > 0) {
    const sp = Math.sqrt(Math.max(0.25, fx.p.splash)) * (calm ? 0.6 : 1);
    fx.sprites({
      name: 'splashes', sprite: 'drop', rate: splashRate, life: [0.28, 0.5],
      from: { shape: 'box', w: R * 1.35, h: R * 0.36, at: [0, 0.08] },
      dir: UP, spread: 1.35, speed: [1.5 * sp, 3.2 * sp], gravity: 7.5, drag: 0.35,
      size: [0.052, 0.092], aspect: [1.35, 2.1],
      sizeOver: keys([0, 0.5], [0.16, 1], [0.78, 0.72], [1, 0]),
      alphaOver: fade(0.05, 0.25),
      color: ['core', 'primary', 'primary'], glow: soft ? 0.75 : 0.12,
      close: shrinkOut,
    });
  }

  // ---- 4. Curls of main-colour vapour rising buoyantly off the brew, swaying gently and fading as they climb.
  // Soft themes use silky soft glows; flat themes use dainty crisp steam puffs that rise clear above the bubbles.
  // Life max = 1.0 s divides PERIOD (2 s) cleanly and higher drag keeps elemental lift (fire) naturally bounded.
  const vapourRate = fx.p.vapour * n;
  if (vapourRate > 0) {
    fx.sprites({
      name: 'vapour', sprite: soft ? 'glow' : 'puff', rate: vapourRate, life: [0.7, 1.0],
      from: { shape: 'box', w: R * 1.15, h: R * 0.24, at: [0, R * 0.24] },
      dir: UP, spread: 0.34, speed: [1.1 * rise, 1.85 * rise], gravity: -1.45 * rise, drag: 1.15,
      size: soft ? [0.26 * k, 0.48 * k] : [0.11 * k, 0.21 * k],
      sizeOver: keys([0, 0.25], [0.24, 0.9], [0.7, 1.15], [1, 0.12]),
      rot: [0, TAU], spin: calm ? [-0.35, 0.35] : [-1.0, 1.0],
      alpha: flat ? 0.88 : 0.34,
      alphaOver: fade(0.15, 0.42),
      wobble: { amp: calm ? 0.08 : 0.26, freq: calm ? 0.85 : 1.75 },
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.55 : 0.05,
      close: shrinkOut,
    });
  }

  // ---- 5. Luminous fizz motes drifting upward through the vapour curls.
  // Life max = 1.0 s divides PERIOD (2 s) cleanly.
  fx.sprites({
    name: 'fumes', sprite: 'mote', rate: rate * 0.9, life: [0.6, 1.0],
    from: { shape: 'box', w: R * 1.25, h: R * 0.3, at: [0, 0.12] },
    dir: UP, spread: 0.4, speed: [0.95 * rise, 1.65 * rise], gravity: -1.4 * rise, drag: 0.95,
    size: [0.042, 0.078],
    sizeOver: keys([0, 0.32], [0.16, 1], [0.76, 0.76], [1, 0]),
    alphaOver: fade(0.08, 0.34),
    wobble: { amp: calm ? 0.05 : 0.2, freq: calm ? 0.9 : 2.1 },
    color: ['core', 'primary', 'primary'], glow: 0.95,
    close: shrinkOut,
  });

  // ---- 6. Subsurface brew light and simmering sounds.
  fx.light({
    name: 'light', pos: [0, 0.45], color: 'primary',
    intensity: (u) => (0.65 + 0.2 * Math.sin(u * TAU)) * underglow,
    radius: R * 2.8 + 1.2,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  fx.sound('rain', { loop: true, pitch: 0.68, volume: 0.26 });
  fx.sound('pop', { at: 0.2, pitch: 1.05, volume: 0.34 });
  fx.sound('pop', { at: 0.85, pitch: 1.3, volume: 0.28 });
  fx.sound('pop', { at: 1.45, pitch: 0.92, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.85, volume: 0.32 });
}

export default defineEffect({
  id: 'liquid.cauldron-bubbles',
  title: 'Bubbling cauldron',
  category: 'liquid',
  kind: 'bubbles',
  objects: [],
  use: 'A cauldron, swamp pool or alchemist\'s vat simmering and bubbling; place it on the liquid surface and stop it when the brew settles.',
  find: {
    en: ['cauldron', 'bubbling cauldron', 'bubbles', 'potion brew', 'alchemist vat', 'swamp bubbles', 'boiling liquid', 'simmer'],
    zh: ['坩埚', '沸腾坩埚', '冒泡', '药水锅', '沼泽气泡', '炼金锅', '沸腾液体'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.4,
  // With radius 2.2, vapourHeight 1.7, bubbleSize 1.8 and splash 2.2 together, reach from center is ~3.7 units.
  extentMax: 4.0,
  center: [0, 0.75],
  elemental: true,
  params: {
    radius: { default: 1.15, min: 0.5, max: 2.2, about: 'Radius of the bubbling liquid surface in units; 1.15 suits a wide cauldron or vat.' },
    bubbleRate: { default: 10, min: 2, max: 28, about: 'Bubbles rising, swelling and popping on the liquid surface per second.' },
    bubbleSize: { default: 1, min: 0.5, max: 1.8, about: 'Size multiplier for the swelling surface bubbles.' },
    vapour: { default: 9, min: 0, max: 24, about: 'Curls of coloured vapour drifting upward off the brew per second.' },
    vapourHeight: { default: 1, min: 0.5, max: 1.7, about: 'How high the rising vapour curls and fumes climb above the cauldron.' },
    splash: { default: 1, min: 0, max: 2.2, about: 'Strength and spray of the tiny droplets kicked up as bubbles pop.' },
    swirl: { default: 1, min: -2, max: 2, about: 'Whole turns the slow liquid swirl makes per 2 s loop; negative turns the other way, 0 holds it still.' },
    underglow: { default: 1, min: 0.2, max: 2, about: 'Strength of the soft glowing light rising from beneath the liquid surface.' },
  },
  variants: {
    witchBrew: {
      about: 'A classic witch\'s cauldron: vivid emerald potion churning with big bubbles and curling green steam.',
      colors: ['#5cff47', '#136b24', '#d6ff9e'],
      params: { bubbleRate: 16, bubbleSize: 1.35, vapour: 14, vapourHeight: 1.3, underglow: 1.5 },
    },
    swamp: {
      about: 'A murky swamp pool: slow, heavy olive-moss bubbles popping with low mist and no glowing fumes.',
      colors: ['#7c9930', '#2f3d14', '#c5d678'],
      speed: 0.7,
      params: { radius: 1.5, bubbleRate: 6, bubbleSize: 1.4, vapour: 5, vapourHeight: 0.65, splash: 0.5, swirl: 0, underglow: 0.4 },
      parts: { fumes: { off: true } },
    },
    alchemist: {
      about: 'An alchemist\'s arcane vat: luminous violet-cyan elixir swirling fast with fine fizzing bubbles and tall fumes.',
      colors: ['#a855ff', '#311473', '#73f0ff'],
      params: { radius: 0.85, bubbleRate: 20, bubbleSize: 0.72, vapour: 16, vapourHeight: 1.55, swirl: 2, underglow: 1.8 },
    },
    stew: {
      about: 'A hearty cooking pot: warm amber-gold broth simmering gently with small bubbles and soft steam.',
      colors: ['#f5a638', '#8a4312', '#fff0c2'],
      params: { radius: 0.75, bubbleRate: 7, bubbleSize: 0.7, vapour: 12, vapourHeight: 1.1, splash: 0.45, underglow: 0.5 },
      parts: { fumes: { off: true } },
    },
    claySlip: {
      about: 'Large bubbles swell and pop in thick red clay, flinging wet flecks across the surface.',
      colors: ['#ac593b', '#593327', '#da926c', '#f2bd98'],
      speed: 0.72,
      glow: 0,
      params: { radius: 1.32, bubbleRate: 11, bubbleSize: 1.65, vapour: 0, splash: 0.72, swirl: 0, underglow: 0.2 },
      parts: { fumes: { off: true }, light: { off: true }, splashes: { size: 1.85 } },
    },
    boiling: {
      about: 'A furious rolling boil: rapid churning bubbles, high splashing droplets and a thick billowing vapour plume.',
      colors: ['#ff5e3a', '#8c190a', '#ffe07a'],
      params: { radius: 1.4, bubbleRate: 26, bubbleSize: 1.3, vapour: 22, vapourHeight: 1.6, splash: 2, swirl: -2, underglow: 1.7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
