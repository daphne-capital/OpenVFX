import { defineEffect, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  breathRhythmRings,
  hempMatBorder,
  hempTrainingMat,
  matCenterMedallion,
} from '../../shapes/energy-breathing-rhythm-pulse.ts';

type Params =
  | 'ringCount'
  | 'swellDepth'
  | 'glowSoftness'
  | 'matSize'
  | 'weaveDepth'
  | 'borderWidth'
  | 'motes';

// Two seconds: exact multiple of 1/3 s (30 drawings in toon at 15 fps, 24 in pixel at 12 fps).
const PERIOD = 2;
const RELEASE = 0.45;

/** Shared builder for full-motion and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const quad = fx.p.matSize / 0.75;
  const rings = Math.max(1, Math.min(5, Math.round(fx.p.ringCount)));
  const swell = fx.p.swellDepth;
  const soft = fx.p.glowSoftness;
  const weave = fx.p.weaveDepth;
  const borderW = 0.056 * fx.p.borderWidth * (fx.look.solid > 0 ? 1.12 : 1);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;

  // Per-part single-colour recolour handling for parts whose default main role is not `primary`.
  const matMain = fx.recoloured('hempMat', true) ? 'primary' : 'secondary';
  const borderMain = fx.recoloured('matBorder', true) ? 'primary' : 'accent';
  const centerMain = fx.recoloured('centerMark', true) ? 'primary' : 'core';

  // Expanding ring phase 0..1 across one 2 s breath cycle (in calm mode holds a serene poised ring).
  const ringPhase = calm ? () => 0.35 : (u: number): number => u;
  // Center medallion & border glow breathe smoothly in rhythm with each ring count!
  const countPulse = calm
    ? () => 0.48
    : (u: number): number => 0.5 + 0.5 * Math.cos(u * rings * TAU);
  const borderGlow = calm
    ? () => 0.45
    : (u: number): number => 0.5 - 0.5 * Math.cos(u * rings * TAU);

  // Clean release closing curves (finishing completely by e = 0.54 with zero ghosts in toon or pixel).
  const closeSize = keys([0, 1], [0.12, 1.03], [0.54, 0], [1, 0]);
  const closeOpen = keys([0, 1], [0.48, 0], [1, 0]);
  const closeSoftAlpha = flat ? undefined : keys([0, 1], [0.26, 0.85], [0.5, 0], [1, 0]);
  const shapeClose = {
    size: closeSize,
    ...(closeSoftAlpha ? { alpha: closeSoftAlpha } : {}),
    p: { open: closeOpen },
  };

  // ---- 1. Woven hemp training mat lying on the practice floor
  fx.shape(hempTrainingMat, {
    name: 'hempMat',
    space: 'ground',
    size: quad,
    color: matMain,
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.2,
    p: { weave, ringCount: rings, phase: ringPhase, open: 1, solid },
    close: shapeClose,
  });

  // ---- 2. Stitched cloth/rope border framing all four edges of the hemp mat
  fx.shape(hempMatBorder, {
    name: 'matBorder',
    space: 'ground',
    size: quad,
    color: borderMain,
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0.05 : 0.48,
    p: { width: borderW, edgeGlow: borderGlow, open: 1, solid },
    close: shapeClose,
  });

  // ---- 3. Pale luminous breath rings rising from centre, swelling outward and fading at the border
  fx.shape(breathRhythmRings, {
    name: 'breathRings',
    space: 'ground',
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.1 : 0.68,
    p: { rings, phase: ringPhase, swell, soft, open: 1, solid },
    close: shapeClose,
  });
  fx.light({
    name: 'breathRings',
    color: 'primary',
    intensity: (u) => (0.4 + 0.65 * countPulse(u)) * Math.sqrt(swell),
    radius: fx.p.matSize * 2.4,
    close: { alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- 4. Calm stitched centre focus medallion pulsing on each breath count
  fx.shape(matCenterMedallion, {
    name: 'centerMark',
    space: 'ground',
    size: quad,
    color: centerMain,
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.08 : 0.78,
    p: { pulse: countPulse, open: 1, solid },
    close: shapeClose,
  });

  // ---- 5. Pale breath motes rising slowly from the centre of the mat (real buoyant negative gravity & wind)
  if (fx.p.motes > 0) {
    const sc = fx.p.matSize / 1.2;
    // Longest life 0.5 s divides PERIOD (2 s) cleanly for exact seamless loops.
    fx.sprites({
      name: 'breathMotes',
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity * (calm ? 0.45 : 1),
      life: [0.3, 0.5],
      from: { shape: 'disc', r: fx.p.matSize * 0.55 },
      dir: Math.PI * 0.5,
      spread: Math.PI * 0.85,
      speed: [0.22 * sc, 0.68 * sc],
      gravity: -1.65,
      drag: 2.2,
      size: [0.055 * sc, 0.098 * sc],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.2], [0.22, 1], [1, 0]),
      ...(flat ? {} : { alphaOver: fade(0.12, 0.35) }),
      color: ['core', 'primary', 'accent'],
      glow: flat ? 0.14 : 0.9,
      close: { size: keys([0, 1], [0.3, 0]) },
    });

    // Gentle exhale lift of motes when the breath practice stops.
    fx.sprites({
      name: 'breathMotes',
      when: 'stop',
      at: 0.02,
      sprite: 'flare',
      count: Math.max(3, Math.round(fx.p.motes * 0.85 * k)),
      life: [0.14, 0.24],
      from: { shape: 'ring', r: fx.p.matSize * 0.62 },
      dir: Math.PI * 0.5,
      spread: Math.PI * 1.1,
      speed: [0.45 * sc, 1.15 * sc],
      gravity: -1.9,
      drag: 2.4,
      size: [0.052 * sc, 0.088 * sc],
      sizeOver: fall(0.25),
      ...(flat ? {} : { alphaOver: fall(0.4) }),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.12 : 0.86,
    });
  }

  // ---- Sound & camera feel
  fx.sound('heal', { loop: true, volume: 0.26, pitch: 0.94 });
  fx.sound('sparkle', { at: 0.08, volume: 0.36, pitch: 1.06 });
  fx.sound('pop', { when: 'stop', volume: 0.42, pitch: 0.86 });
  if (!calm) {
    fx.feel({ at: 0.05, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'energy.breathing-rhythm-pulse',
  title: 'Breathing Rhythm Pulse',
  category: 'energy',
  use: 'A calm martial-arts breath-pacing aura on a woven hemp training mat: pale luminous rings rise slowly from the centre, widen toward the stitched border and fade cleanly on every count.',
  find: {
    en: [
      'breathing rhythm',
      'breath pulse',
      'hemp mat',
      'training mat',
      'meditation ring',
      'expanding ring',
      'pacing aura',
      'dojo mat',
      'calm pulse',
    ],
    zh: ['呼吸节奏', '律动光环', '麻编训练垫', '冥想光圈', '练功垫', '呼吸光晕', '静心脉冲'],
  },
  events: ['heal', 'buff.regen', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 2.1,
  // At matSize 1.7 the ground mat quad reaches 2.27 and buoyant breath motes reach ~2.9 units.
  extentMax: 3.15,
  elemental: true,
  source: 'breathing-rhythm-pulse/hemp-mat-ring-swell',
  params: {
    ringCount: {
      default: 2,
      min: 1,
      max: 5,
      about: 'Number of concentric pale breath rings expanding across the hemp mat at once; rounded to a whole number.',
    },
    swellDepth: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'How boldly each breath ring swells in width and brightness as it rises from the centre toward the edge.',
    },
    glowSoftness: {
      default: 1,
      min: 0.35,
      max: 1.9,
      about: 'Softness and luminous halo spread trailing around each widening breath ring.',
    },
    matSize: {
      default: 1.2,
      min: 0.75,
      max: 1.7,
      about: 'Half-size of the woven hemp training mat in units; 1.2 frames a single practitioner stance cleanly.',
    },
    weaveDepth: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Contrast and texture richness of the criss-cross woven hemp fibres across the training mat.',
    },
    borderWidth: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'Thickness of the stitched cloth border trim framing the four edges of the hemp mat.',
    },
    motes: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Pale breath motes rising slowly from the centre of the mat per second; 0 for none.',
    },
  },
  variants: {
    dojoHemp: {
      about: 'Warm sun-bleached straw hemp mat with woven olive trim and soft golden breath rings.',
      colors: ['#ffe8a3', '#a68246', '#6e8c4a'],
      params: { weaveDepth: 1.55, swellDepth: 1.35, glowSoftness: 1.35, motes: 12 },
    },
    deepBreath: {
      about: 'A slow single wide breath ring swelling deeply across a tranquil indigo-and-teal meditation mat.',
      colors: ['#5ce6ff', '#27468c', '#8cffd8'],
      params: { ringCount: 1, swellDepth: 1.75, glowSoftness: 1.7, matSize: 1.48 },
      speed: 0.7,
      pitch: 0.85,
    },
    cadenceDrill: {
      about: 'Four brisk amber-and-crimson pacing rings pulsing steadily across a bold bordered sparring mat.',
      colors: ['#ff8844', '#7a2e22', '#ffdf6b'],
      params: { ringCount: 4, borderWidth: 1.5, swellDepth: 1.2, motes: 18 },
      speed: 1.3,
      pitch: 1.15,
    },
    stillMat: {
      about: 'A compact quiet practice mat with one gentle ring and no rising motes for subtle stance cues.',
      params: { matSize: 0.85, ringCount: 1, swellDepth: 0.55, motes: 0 },
      volume: 0.5,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
