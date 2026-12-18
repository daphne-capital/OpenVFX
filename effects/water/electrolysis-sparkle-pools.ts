import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  electrolysisBasin,
  poolElectrodes,
  poolRippleArcs,
  poolSkinSheen,
} from '../../shapes/water-electrolysis-sparkle-pools.ts';

type Params =
  | 'sheenWidth'
  | 'rippleCalm'
  | 'blueDepth'
  | 'poolRadius'
  | 'rippleBands'
  | 'sheenAngle'
  | 'electrodes'
  | 'bubbles'
  | 'sparkles';

const UP = Math.PI / 2;
// Two seconds: 30 exact frames at 15 fps (toon) and 24 exact frames at 12 fps (pixel), so loops never stutter.
const PERIOD = 2;
const RELEASE = 0.65;
const ATTACK = 0.2;
// Basin half-width and half-height inside its isotropic square quad, leaving room for the outer soft halo.
const RX = 0.88;
const RY = 0.62;

/** Closing size curve over the release: gently settles, then shrinks cleanly shut before the release ends. */
function closePool(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14 ? 1 + 0.03 * ease.out(e / 0.14) : 1.03 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.72)));
    // On flat themes cut cleanly once very small so no single-pixel speck lingers.
    return flat && s < 0.14 ? 0 : Math.max(0, s);
  };
}

/** Shared builder for the normal and calm reduced-motion versions. */
function make(fx: Fx<Params>, calmMode: boolean): void {
  const R = fx.p.poolRadius;
  const quad = R / RX;
  const n = fx.intensity;
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const shut = closePool(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const rippleCalm = calmMode ? Math.max(fx.p.rippleCalm, 0.86) : fx.p.rippleCalm;
  const cycles = calmMode ? 0 : 1;
  const bands = Math.round(fx.p.rippleBands);
  const rodCount = Math.round(fx.p.electrodes);

  // ---- 1. Sealed colony pool basin on the floor: shallow rim shading into deep water (`blueDepth`).
  fx.shape(electrolysisBasin, {
    name: 'pool',
    space: 'ground',
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.18,
    p: { rx: RX, ry: RY, depth: fx.p.blueDepth, calm: rippleCalm, phase },
    close: { size: shut },
  });

  // ---- 2. Calm sweeping surface ripple arcs (`accent` main colour so 3-colour recolours shine clearly).
  fx.shape(poolRippleArcs, {
    name: 'ripples',
    space: 'ground',
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.52,
    p: { rx: RX, ry: RY, calm: rippleCalm, bands, angle: fx.p.sheenAngle, cycles, phase },
    close: { size: shut },
  });

  // ---- 3. Signature pale overhead sheen band bent by slow ripples into moving rows of pale arcs.
  fx.shape(poolSkinSheen, {
    name: 'sheen',
    space: 'ground',
    size: quad,
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: 0.78,
    p: {
      rx: RX,
      ry: RY,
      width: fx.p.sheenWidth,
      angle: fx.p.sheenAngle,
      calm: rippleCalm,
      bands,
      cycles,
      phase,
    },
    close: { size: shut },
  });

  // ---- 4. Symmetric electrode rod emitters inset along the pool rails, pulsing gently in sequence.
  if (rodCount > 0) {
    fx.shape(poolElectrodes, {
      name: 'electrodes',
      space: 'ground',
      size: quad,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: 0.72,
      p: { rx: RX, ry: RY, count: rodCount, cycles, phase },
      close: { size: shut },
    });
  }

  // ---- 5. Fine electrolysis gas bubbles rising buoyantly from the pool (real negative gravity).
  // Longest life (1.0 s) divides the 2 s period cleanly so loops repeat seamlessly.
  const bubbleRate = fx.p.bubbles * n;
  if (bubbleRate > 0) {
    fx.sprites({
      name: 'bubbles',
      at: 0.14,
      sprite: 'mote',
      rate: bubbleRate,
      life: [0.65, 1.0],
      from: { shape: 'box', w: R * 1.42, h: R * 0.78, at: [0, -R * 0.04] },
      dir: UP,
      spread: 0.24,
      speed: calmMode ? [0.14, 0.28] : [0.28, 0.56],
      gravity: calmMode ? -0.45 : -1.05,
      drag: 0.45,
      wobble: calmMode ? undefined : { amp: 0.08, freq: 1.8 },
      size: [0.065, 0.11],
      sizeOver: pix
        ? keys([0, 0.35], [0.16, 1], [0.76, 0.8], [1, 0])
        : keys([0, 0.28], [0.16, 1], [0.8, 0.84], [1, 0.16]),
      alphaOver: pix ? undefined : fade(0.12, 0.3),
      color: ['core', 'accent', 'primary'],
      glow: 0.85,
      close: shrinkOut,
    });
  }

  // ---- 6. Pale electrolysis sparkles twinkling over the pool skin and electrode tips.
  // Longest life (0.5 s) divides the 2 s period cleanly.
  const sparkleRate = fx.p.sparkles * n;
  if (sparkleRate > 0) {
    fx.sprites({
      name: 'sparkles',
      at: 0.14,
      sprite: 'flare',
      rate: sparkleRate,
      life: [0.3, 0.5],
      from: { shape: 'box', w: R * 1.5, h: R * 0.92, at: [0, R * 0.12] },
      dir: UP,
      spread: 0.85,
      speed: calmMode ? [0.06, 0.14] : [0.15, 0.36],
      gravity: calmMode ? -0.2 : -0.45,
      drag: 1.5,
      rot: [-0.35, 0.35],
      size: [0.1, 0.16],
      sizeOver: keys([0, 0.2], [0.28, 1], [0.72, 0.84], [1, 0]),
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      color: ['core', 'accent'],
      glow: 1,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- 7. Soft calm hall pool light breathing gently with the ripple cycle.
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => (calmMode ? 0.72 : 0.68 + 0.18 * Math.cos(u * TAU)),
    radius: R * 2.8,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // ---- Sounds: hushed pool ambience loop, subtle entry sparkle, and quiet settle on stop.
  fx.sound('rain', { loop: true, pitch: 0.9, volume: 0.24 });
  fx.sound('sparkle', { at: 0.1, pitch: 1.15, volume: 0.38 });
  fx.sound('pop', { when: 'stop', pitch: 0.92, volume: 0.3 });
}

export default defineEffect({
  id: 'water.electrolysis-sparkle-pools',
  title: 'Electrolysis Sparkle Pool',
  category: 'water',
  kind: 'reflect',
  objects: ['electrodes'],
  use: 'A calm sealed colony pool with a pale overhead sheen bent by slow ripples, glowing perimeter electrodes, and rising gas bubbles; place it on a chamber floor and stop it when leaving.',
  find: {
    en: [
      'electrolysis pool',
      'sparkle pool',
      'pool skin sheen',
      'water sheen',
      'colony pool',
      'still water ripples',
      'glowing pool',
      'bubbling pool',
      'sci-fi water',
    ],
    zh: ['电解闪光池', '水池光泽', '水面波纹', '气泡水池', '静水反光', '科幻水池'],
  },
  events: ['ambient.fireflies', 'buff.regen'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.05,
  extentMax: 3.4,
  elemental: true,
  source: 'electrolysis-sparkle-pools/tessaly-pool-skin-sheen',
  params: {
    sheenWidth: {
      default: 0.34,
      min: 0.14,
      max: 0.65,
      about: 'Width of the pale overhead sheen band across the still pool surface.',
    },
    rippleCalm: {
      default: 0.45,
      min: 0,
      max: 1,
      about: 'How still the pool skin is: 0 sends strong bending ripples across the sheen, 1 holds the water nearly glassy flat.',
    },
    blueDepth: {
      default: 0.55,
      min: 0.1,
      max: 1,
      about: 'Visual depth of the pool basin: 0.1 is bright shallow water, 1 is a deep basin shading heavily toward the secondary colour.',
    },
    poolRadius: {
      default: 1.5,
      min: 0.8,
      max: 2.6,
      about: 'Half-width of the colony pool basin in units.',
    },
    rippleBands: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Number of slow ripple arcs crossing the sheen band at once; rounded to a whole number.',
    },
    sheenAngle: {
      default: 0.32,
      min: -1.1,
      max: 1.1,
      about: 'Tilt of the overhead light reflection band across the pool, in radians.',
    },
    electrodes: {
      default: 6,
      min: 0,
      max: 8,
      about: 'Pale electrode rod tips glowing along the pool rails; 0 for none. Rounded to a whole number.',
    },
    bubbles: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Fine electrolysis gas bubbles rising from the pool per second; 0 for none.',
    },
    sparkles: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Surface sparkles twinkling over the pool skin per second; 0 for none.',
    },
  },
  variants: {
    deepBasin: {
      about: 'A deep serene colony basin: rich midnight water, a narrow razor sheen, calm ripples and gentle bubbles.',
      colors: ['#1ec8ff', '#0b2d8a', '#7cf7ff'],
      params: { blueDepth: 0.95, sheenWidth: 0.18, rippleCalm: 0.8, bubbles: 10, sparkles: 7 },
    },
    activeCell: {
      about: 'A high-current electrolysis cell: lively ripple arcs bending a broad sheen, eight bright electrodes and brisk fizzing bubbles.',
      colors: ['#45f0ff', '#1b5bff', '#c8ff6b'],
      params: { rippleCalm: 0.05, rippleBands: 5, sheenWidth: 0.52, electrodes: 8, bubbles: 32, sparkles: 24 },
    },
    nightHush: {
      about: 'A quiet night-shift pool: dim cool slate-blue water moving in slow motion with few electrodes and glassy still skin.',
      colors: ['#6e8cff', '#1f235e', '#b5d4ff'],
      speed: 0.6,
      params: { rippleCalm: 0.92, blueDepth: 0.82, electrodes: 2, bubbles: 6, sparkles: 5 },
    },
    amberBath: {
      about: 'A warm sunlit mineral bath: golden-amber water with a slanted wide sheen and no electrodes.',
      colors: ['#ff9d2e', '#9e380c', '#ffe074'],
      params: { sheenAngle: -0.75, sheenWidth: 0.44, blueDepth: 0.62, electrodes: 0, bubbles: 20 },
    },
    compactTank: {
      about: 'A small laboratory electrolysis tank: compact basin with brisk four-band ripples and four corner electrodes.',
      params: { poolRadius: 0.9, rippleBands: 4, rippleCalm: 0.22, electrodes: 4 },
    },
    tankBubbles: {
      about: 'Glowing turquoise bubbles drift upward through the water of a tank.',
      colors: ['#19bef4', '#1766ac', '#64ffec'],
      glow: 1.08,
      speed: 0.8,
      scale: 1.7,
      params: {
        poolRadius: 0.8, electrodes: 0, bubbles: 21, sparkles: 0,
        sheenWidth: 0.45, sheenAngle: 1.06, rippleCalm: 0.65, rippleBands: 3,
      },
      parts: {
        pool: { off: true }, ripples: { off: true }, light: { off: true },
        sheen: { colors: ['#0b3f62', '#0a254d', '#0b596c'] },
        bubbles: { size: 1.55 },
      },
    },
    bandedSheen: {
      about: 'Ripples break a silver reflection into moving bands across deep blue water.',
      colors: ['#168cb2', '#072c54', '#64bed2'],
      glow: 0.45,
      parts: { ripples: { off: true } },
      params: {
        sheenWidth: 0.29, sheenAngle: 0.08, rippleCalm: 0, rippleBands: 6,
        blueDepth: 0.86, electrodes: 0, bubbles: 0, sparkles: 0,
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
