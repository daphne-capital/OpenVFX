import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  submergedRuneStones,
  submergedStoneRunes,
  submergedWaterPool,
  waterCausticsWeb,
  waterSurfaceRipples,
} from '../../shapes/water-stone-runes.ts';

type Params =
  | 'radius'
  | 'stones'
  | 'stoneSize'
  | 'runeWidth'
  | 'waveAmp'
  | 'causticDepth'
  | 'pulseRate'
  | 'bubbles';

/** 3 s is a whole number of frames in both stepped themes (45 at 15 fps toon, 36 at 12 fps pixel) and divides bubble life 0.75 s evenly. */
const PERIOD = 3;
const OPEN = 0.36;
const RELEASE = 0.55;

function make(fx: Fx<Params>, calm: boolean): void {
  const { radius: R, stoneSize, runeWidth, causticDepth } = fx.p;
  const stones = Math.round(fx.p.stones);
  const pulseRate = calm ? 1 : Math.round(fx.p.pulseRate);
  const waveAmp = calm ? fx.p.waveAmp * 0.32 : fx.p.waveAmp;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0 ? 1 : 0;
  const seed = fx.rand.next();

  // Quad half-size leaves comfortable margin around the 0.90 pool rim and soft underwater bloom.
  const quad = R * 1.16;
  const baseRuneW = 0.024 * runeWidth * (soft ? 1 : 1 + 0.22 * (fx.look.chunk - 1));
  const baseRippleW = 0.017 * (0.75 + 0.25 * waveAmp) * (soft ? 1 : 1 + 0.18 * (fx.look.chunk - 1));

  // Seamless periodic phase 0..1 over PERIOD; held calm in reduced motion.
  const phase = calm ? 0.25 : (u: number): number => u;
  const reveal = (u: number): number => 0.25 + 0.75 * ease.outCubic(u);
  const stonesRecol = fx.recoloured('stones') || fx.recoloured() ? 1 : 0;

  // Flat themes end by shrinking solidly to zero before release ends, preventing ghosts or checkerboards.
  const closeShape = soft
    ? { size: keys([0, 1], [0.65, 0.86], [0.85, 0]), alpha: keys([0, 1], [0.62, 0]) }
    : { size: keys([0, 1], [0.64, 0]), alpha: keys([0, 1], [0.66, 1], [0.70, 0]) };
  const closeBubbles = { size: keys([0, 1], [0.34, 0]) };

  // ---- 1. Clear submerged water pool lying on the ground plane
  fx.shape(submergedWaterPool, {
    name: 'water',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    glow: soft ? 0.30 : 0.12,
    alpha: 1,
    p: { radius: 0.90, phase, waveAmp, solid, seed },
    close: closeShape,
  });

  // ---- 2. Submerged carved stone slabs (the effect's `stones` object part; off when objects: false)
  fx.shape(submergedRuneStones, {
    name: 'stones',
    space: 'ground',
    loop: false,
    dur: OPEN,
    size: (u) => quad * (0.82 + 0.18 * ease.outCubic(u)),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0,
    alpha: soft ? keys([0, 0.2], [0.55, 1], [1, 1]) : 1,
    p: { stones, stoneSize, phase: 0, waveAmp, reveal, solid, recol: stonesRecol, seed },
  });
  fx.shape(submergedRuneStones, {
    name: 'stones',
    space: 'ground',
    at: OPEN,
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0,
    alpha: 1,
    p: { stones, stoneSize, phase, waveAmp, reveal: 1, solid, recol: stonesRecol, seed },
    close: closeShape,
  });

  // ---- 3. Shimmering underwater caustic light web dancing over the submerged stones and pool
  fx.shape(waterCausticsWeb, {
    name: 'caustics',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.82 : 0.28,
    alpha: soft ? (calm ? 0.65 : 0.85) : 1,
    p: { radius: 0.86, phase, depth: causticDepth, waveAmp, solid, seed },
    close: closeShape,
  });

  // ---- 4. Water-refracted glowing ancient runes carved into the submerged stones (drawn cleanly above caustics)
  const runeCommon = {
    name: 'runes',
    space: 'ground' as const,
    color: 'primary' as const,
    color2: 'core' as const,
    color3: 'secondary' as const,
    glow: soft ? 0.96 : 0.38,
  };
  fx.shape(submergedStoneRunes, {
    ...runeCommon,
    loop: false,
    dur: OPEN,
    size: quad,
    alpha: soft ? keys([0, 0.35], [0.55, 1], [1, 1]) : 1,
    p: {
      stones,
      stoneSize,
      width: baseRuneW,
      phase: 0,
      pulseRate,
      waveAmp,
      reveal,
      solid,
      seed,
    },
  });
  fx.shape(submergedStoneRunes, {
    ...runeCommon,
    at: OPEN,
    dur: PERIOD,
    size: quad,
    alpha: 1,
    p: {
      stones,
      stoneSize,
      width: baseRuneW,
      phase,
      pulseRate,
      waveAmp,
      reveal: 1,
      solid,
      seed,
    },
    close: closeShape,
  });

  // ---- 5. Expanding concentric water surface ripples radiating from the glowing rune stones
  fx.shape(waterSurfaceRipples, {
    name: 'ripples',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.84 : 0.32,
    alpha: soft ? (calm ? 0.68 : 0.9) : 1,
    p: { radius: 0.90, width: baseRippleW, phase, waveAmp, solid, seed },
    close: closeShape,
  });

  // ---- 6. Rising luminous water bubbles & glowing motes drifting upward off the submerged rune stones
  if (fx.p.bubbles > 0) {
    fx.sprites({
      name: 'bubbles',
      dur: PERIOD,
      sprite: 'mote',
      rate: fx.p.bubbles * fx.intensity,
      // Max life 0.75 s divides PERIOD (3 s) evenly so the looping stream closes seamlessly.
      life: [0.45, 0.75],
      from: { shape: 'disc', r: R * 0.72 },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: calm ? [0.08, 0.22] : [0.22, 0.58],
      gravity: calm ? -0.45 : -1.45,
      drag: 2.8,
      wobble: calm ? undefined : { amp: 0.14 * waveAmp, freq: 5.5 },
      size: [0.055, 0.095],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.78, 0.82], [1, 0]),
      alphaOver: fade(0.15, 0.32),
      color: ['core', 'accent', 'secondary'],
      glow: 0.9,
      close: closeBubbles,
    });
  }

  // ---- 7. Dynamic underwater light pulsing with the carved runes, plus water and arcane ambience
  fx.light({
    name: 'runes',
    dur: PERIOD,
    color: 'primary',
    intensity: (u) => (calm ? 0.85 : 0.95 + 0.28 * Math.sin(u * Math.PI * 2 * pulseRate)) * k,
    radius: R * 2.4 + 0.5,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  fx.sound('sparkle', { at: 0.02, pitch: 0.92, volume: 0.4 });
  fx.sound('rain', { at: 0.05, pitch: 0.82, volume: 0.24, loop: true });
  fx.sound('portal', { at: 0.08, pitch: 0.74, volume: 0.2, loop: true });
  fx.sound('whoosh', { when: 'stop', pitch: 0.68, volume: 0.32 });
}

export default defineEffect({
  id: 'water.stone-runes',
  title: 'Stone runes in water',
  category: 'water',
  use: 'Glowing ancient runes carved into submerged stone slabs beneath rippling water and caustics; place it in a sunken temple pool, sacred spring or flooded ruin and stop it when the runes dim.',
  find: {
    en: [
      'glowing stone runes in water',
      'submerged glowing runes',
      'underwater stone runes',
      'water runes caustics',
      'sunken temple rune pool',
      'glowing carved stones underwater',
      'magic rune pond',
      'rippling water runes',
    ],
    zh: ['水中发光石符文', '水下发光符文石', '水波焦散符文池', '沉没神庙符文', '水面涟漪发光符文'],
  },
  events: ['objective', 'portal.open', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.4,
  release: RELEASE,
  extent: 2.25,
  extentMax: 3.1,
  elemental: true,
  kind: 'glyph',
  objects: ['stones'],
  params: {
    radius: {
      default: 1.65,
      min: 1.1,
      max: 2.3,
      about: 'Outer radius of the submerged rune pool and stone ring, in units.',
    },
    stones: {
      default: 6,
      min: 4,
      max: 8,
      about: 'Number of carved submerged stone slabs arranged around the central keystone. Rounded to a whole number.',
    },
    stoneSize: {
      default: 1.0,
      min: 0.65,
      max: 1.35,
      about: 'Scale of the submerged carved stone tablets and their inlaid runes.',
    },
    runeWidth: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Stroke thickness of the glowing carved stone runes.',
    },
    waveAmp: {
      default: 1.0,
      min: 0.35,
      max: 1.65,
      about: 'Strength of the water wave refraction bending the submerged runes and ripples.',
    },
    causticDepth: {
      default: 1.0,
      min: 0.35,
      max: 1.65,
      about: 'Prominence of the shimmering underwater caustic light web dancing over the stones.',
    },
    pulseRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Number of luminous glow pulses sweeping outward through the runes each cycle. Rounded to a whole number.',
    },
    bubbles: {
      default: 14,
      min: 0,
      max: 30,
      about: 'Rate of rising luminous water bubbles drifting off the submerged stones per second; 0 for none.',
    },
  },
  variants: {
    abyssalTide: {
      about: 'Deep bioluminescent ocean-cyan submerged runes with thick glowing strokes, rich caustics and dense rising bubbles.',
      colors: ['#26e8ff', '#0c3b66', '#72fff0', '#e6ffff'],
      glow: 1.25,
      params: { stones: 7, runeWidth: 1.35, causticDepth: 1.5, waveAmp: 1.3, bubbles: 26 },
    },
    sunlitShrine: {
      about: 'Warm golden-amber temple basin with wide carved stones, vivid sunlit caustics and calm surface ripples.',
      colors: ['#ffbe3b', '#7a3f10', '#ffe98a', '#fffce0'],
      speed: 0.8,
      params: { stones: 5, stoneSize: 1.25, causticDepth: 1.55, waveAmp: 0.7, bubbles: 10 },
    },
    arcaneFlood: {
      about: 'Charged violet-magenta flooded sanctuary with rapid triple rune pulses, strong water refraction and lively bubbles.',
      colors: ['#d442ff', '#3a0e6e', '#ff66d4', '#fce8ff'],
      speed: 1.2,
      params: { radius: 1.9, stones: 8, pulseRate: 3, waveAmp: 1.55, runeWidth: 1.2, bubbles: 24 },
    },
    quietWell: {
      about: 'Still emerald-jade moonlit well with four large carved rune stones, subtle surface ripples and no rising bubbles.',
      colors: ['#3ef09a', '#104a38', '#9effce', '#eafff5'],
      speed: 0.65,
      parts: { caustics: { brightness: 0.75 } },
      params: { stones: 4, stoneSize: 1.3, waveAmp: 0.45, causticDepth: 0.5, bubbles: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
