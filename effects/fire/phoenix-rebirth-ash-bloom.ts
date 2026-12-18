import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ashBloomHalo, cinderMound, heatShimmerWave } from '../../shapes/fire-phoenix-rebirth-ash-bloom.ts';

type Param = 'glowDepth' | 'ashDrift' | 'heatShimmer' | 'radius' | 'veins' | 'breathRate' | 'gritRate' | 'emberRate';

const UP = Math.PI / 2;
/** Two seconds: exact whole number of drawings at 15 fps (toon) and 12 fps (pixel) so the loop never stutters. */
const PERIOD = 2;
/** Seconds the cooling release takes after stop(). */
const RELEASE = 0.65;
/** Seconds the opening kindling takes before handing off seamlessly to the breathing standing loop. */
const GROW = 0.35;

/**
 * Cooling close curve over the release (0 at stop, 1 at end): flares briefly as night air hits the coals,
 * then draws down cleanly to zero well before the release ends so flat themes never leave a ghost.
 */
function closeMound(e: number): number {
  if (e < 0.14) return 1 + 0.07 * ease.out(e / 0.14);
  const t = Math.min(1, (e - 0.14) / 0.68);
  return 1.07 * (1 - ease.in(t));
}

/** Shared builder for normal and reduced-motion plays. `calm` holds the heat shimmer still and calms the pulse. */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const depth = fx.p.glowDepth;
  const drift = fx.p.ashDrift;
  const shimmer = fx.p.heatShimmer;
  const veins = Math.round(fx.p.veins);
  const breaths = Math.max(1, Math.round(fx.p.breathRate));
  const k = fx.intensity;
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;
  const whole = fx.recoloured('mound') ? 1 : 0;

  // Seamless periodic pulse: 0 at u=0 and u=1, 1 at peaks; calm mode holds a quiet steady glow.
  const breathe = calm ? 0.35 : pulse(breaths);

  // Over light backdrops core turns deep/ink-like; keep veins bright with accent/primary while still reading core on dark.
  const hotRole: Role = fx.look.backdrop === 'light' ? 'accent' : 'core';
  const gritColors: readonly Role[] = ['secondary', 'primary', 'accent'];
  const emberColors: readonly Role[] = fx.look.backdrop === 'light' ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];

  // Particle envelopes: pixel themes shrink away solidly instead of dithering into checkerboards.
  const riseSize = pix ? keys([0, 0.35], [0.15, 1], [0.72, 0.78], [1, 0]) : keys([0, 0.25], [0.15, 1], [0.78, 0.75], [1, 0.15]);
  const riseAlpha = pix ? undefined : fade(0.14, 0.32);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Grounded radiant ash-bloom halo hugging the ash mound slope ----
  const bloomSize = R * (1.28 + 0.08 * depth);
  const bloomIntroSize = (u: number): number => bloomSize * (0.28 + 0.72 * ease.outCubic(u));
  fx.shape(ashBloomHalo, {
    name: 'bloom',
    loop: false,
    dur: GROW,
    pos: [0, 0.02 * R],
    size: bloomIntroSize,
    color: 'accent',
    color2: 'primary',
    color3: hotRole,
    glow: flat ? 0.12 : 0.85,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(u)) : 0),
    p: { depth: (u) => depth * (0.35 + 0.65 * ease.out(u)), pulse: 0, veins, phase, px },
  });
  fx.shape(ashBloomHalo, {
    name: 'bloom',
    at: GROW,
    pos: [0, 0.02 * R],
    size: bloomSize,
    color: 'accent',
    color2: 'primary',
    color3: hotRole,
    glow: flat ? 0.12 : 0.85,
    p: { depth, pulse: breathe, veins, phase, px },
    close: { size: closeMound },
  });

  // ---- 2. Wide volcanic ash mound with glowing fissures brightening from the centre outward ----
  const moundSize = R * 1.2;
  const moundIntroSize = (u: number): number => moundSize * (0.5 + 0.5 * ease.outCubic(u));
  fx.shape(cinderMound, {
    name: 'mound',
    loop: false,
    dur: GROW,
    pos: [0, 0.04 * R],
    size: moundIntroSize,
    color: 'primary',
    color2: 'secondary',
    color3: hotRole,
    glow: flat ? 0.1 : 0.35,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: {
      spread: (u) => 0.16 + 0.84 * ease.outCubic(u),
      depth,
      veins,
      pulse: 0,
      phase,
      whole,
      px,
    },
  });
  fx.shape(cinderMound, {
    name: 'mound',
    at: GROW,
    pos: [0, 0.04 * R],
    size: moundSize,
    color: 'primary',
    color2: 'secondary',
    color3: hotRole,
    glow: flat ? 0.1 : 0.35,
    p: { spread: 1, depth, veins, pulse: breathe, phase, whole, px },
    close: { size: closeMound },
  });

  // ---- 3. Organic rising heat-shimmer haze lifting off the glowing mound surface ----
  // Starts slightly after the mound appears so the coals kindle first, then heat haze rises out of them.
  const shimW = R * (0.95 + 0.12 * shimmer);
  const shimH = R * (0.72 + 0.24 * drift);
  const shimY = 0.05 * R + shimH * 0.65;
  fx.shape(heatShimmerWave, {
    name: 'shimmer',
    loop: false,
    at: GROW * 0.35,
    dur: GROW * 0.65,
    pos: [0, shimY],
    size: [shimW, (u) => shimH * (0.25 + 0.75 * ease.outCubic(u))],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.7,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(u)) : 0),
    p: { strength: shimmer, pulse: 0, phase, calm: calm ? 1 : 0, px },
  });
  fx.shape(heatShimmerWave, {
    name: 'shimmer',
    at: GROW,
    pos: [0, shimY],
    size: [shimW, shimH],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.7,
    p: { strength: shimmer, pulse: breathe, phase, calm: calm ? 1 : 0, px },
    close: { size: closeMound },
  });

  // ---- 4. Warm ash grit lifting gently off the mound surface (buoyant negative gravity, divides PERIOD=2) ----
  const liftScale = drift * (0.62 + 0.32 * R);
  fx.sprites({
    name: 'ashGrit',
    sprite: 'mote',
    rate: fx.p.gritRate * k,
    life: [0.65, 1],
    from: { shape: 'box', w: 1.55 * R, h: 0.38 * R, at: [0, -0.02 * R] },
    dir: UP,
    spread: 0.48,
    speed: [0.35 * liftScale, 0.76 * liftScale],
    gravity: -0.92 * liftScale,
    drag: 0.45,
    size: [0.068, 0.12],
    sizeOver: riseSize,
    alphaOver: riseAlpha,
    wobble: calm ? undefined : { amp: 0.14, freq: 1.4 },
    color: gritColors,
    glow: flat ? 0.15 : 0.6,
    close: shrinkOut,
  });

  // ---- 5. Bright phoenix cinder sparks rising from the glowing centre veins ----
  fx.sprites({
    name: 'embers',
    sprite: 'spark',
    rate: fx.p.emberRate * k,
    life: [0.55, 1],
    from: { shape: 'box', w: 1.15 * R, h: 0.28 * R, at: [0, 0.02 * R] },
    dir: UP,
    spread: 0.4,
    speed: [0.55 * liftScale, 1.05 * liftScale],
    gravity: -1.1 * liftScale,
    drag: 0.35,
    size: [0.058, 0.095],
    aspect: [1.5, 2.6],
    rot: 'velocity',
    sizeOver: riseSize,
    alphaOver: riseAlpha,
    wobble: calm ? undefined : { amp: 0.1, freq: 2.0 },
    color: emberColors,
    glow: flat ? 0.25 : 0.95,
    close: shrinkOut,
  });

  // ---- Opening kindle puff: subtle burst of warm grit as the veins first catch ----
  if (fx.p.gritRate > 0) {
    fx.sprites({
      name: 'ashGrit',
      loop: false,
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.gritRate * 0.35)) * Math.sqrt(k),
      emit: 0.14,
      life: [0.45, 0.72],
      from: { shape: 'box', w: 1.15 * R, h: 0.28 * R, at: [0, 0.02 * R] },
      dir: UP,
      spread: 0.78,
      speed: [0.45 * liftScale, 0.92 * liftScale],
      gravity: -0.75 * liftScale,
      drag: 0.8,
      size: [0.065, 0.11],
      sizeOver: riseSize,
      alphaOver: riseAlpha,
      color: gritColors,
      glow: flat ? 0.15 : 0.55,
    });
  }

  // ---- Closing breath on stop(): final warm lift of cinders drifting up as the heap cools ----
  const endShrink = keys([0, 1], [0.68, 0.88], [1, 0]);
  if (fx.p.emberRate > 0) {
    fx.sprites({
      name: 'embers',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.emberRate * 0.5)) * Math.sqrt(k),
      emit: 0.12,
      life: [0.24, 0.36],
      from: { shape: 'box', w: 0.95 * R, h: 0.26 * R, at: [0, 0.04 * R] },
      dir: UP,
      spread: 0.45,
      speed: [0.85 * liftScale, 1.5 * liftScale],
      gravity: -1.05 * liftScale,
      drag: 0.6,
      size: [0.055, 0.095],
      aspect: [1.5, 2.5],
      rot: 'velocity',
      sizeOver: endShrink,
      alphaOver: pix ? undefined : fade(0.06, 0),
      color: emberColors,
      glow: flat ? 0.25 : 0.95,
    });
  }

  // ---- 6. Breathing cinder-heap light ----
  fx.light({
    name: 'light',
    loop: false,
    dur: GROW,
    pos: [0, 0.15 * R],
    color: 'primary',
    intensity: ramp(0.25, 0.85 * (0.7 + 0.3 * depth), ease.out),
    radius: R * 3.2,
  });
  fx.light({
    name: 'light',
    at: GROW,
    pos: [0, 0.15 * R],
    color: 'primary',
    intensity: (u) => (0.85 + 0.35 * (typeof breathe === 'function' ? breathe(u) : breathe)) * (0.7 + 0.3 * depth),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.15, 1.15], [0.82, 0]) },
  });

  // ---- Sounds ----
  fx.sound('rise', { pitch: 0.68, volume: 0.55 });
  fx.sound('sparkle', { at: GROW, pitch: 0.72, volume: 0.35, loop: true });
  fx.sound('whoosh', { when: 'stop', pitch: 0.78, volume: 0.45 });
}

export default defineEffect({
  id: 'fire.phoenix-rebirth-ash-bloom',
  title: 'Phoenix Rebirth Ash Bloom',
  category: 'fire',
  kind: 'glow',
  objects: ['mound'],
  use: 'A smouldering ash mound on a volcanic slope kindles from the centre outward with glowing veins, rising warm grit and heat shimmer until the game stops it.',
  find: {
    en: ['ash bloom', 'cinder heap', 'phoenix ash', 'glowing embers', 'volcanic mound', 'smouldering coals', 'heat shimmer', 'ember veins'],
    zh: ['灰烬余烬', '凤凰重生', '炭堆发光', '火山灰', '热浪微光', '余火'],
  },
  events: ['fire.burn', 'ambient.dust', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.35,
  center: [0, 0.45],
  extentMax: 5.2,
  elemental: true,
  source: 'phoenix-rebirth-ash-bloom/cinder-heap-slow-glow',
  params: {
    glowDepth: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'How deeply the glowing veins brighten and spread outward across the ash mound.',
    },
    ashDrift: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'How high and briskly the warm ash grit and cinder sparks lift off the mound surface.',
    },
    heatShimmer: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Strength and waviness of the rising thermal shimmer haze above the glowing ash heap.',
    },
    radius: {
      default: 1.35,
      min: 0.7,
      max: 2.1,
      about: 'Half-width of the volcanic ash mound in units; 1.35 suits a ground pyre or rebirth hearth.',
    },
    veins: {
      default: 7,
      min: 3,
      max: 12,
      about: 'Number of branching ember veins radiating across the ash crust; rounded to a whole number.',
    },
    breathRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Slow glowing breaths per 2 s loop; rounded to a whole number so the loop has no jump.',
    },
    gritRate: {
      default: 22,
      min: 0,
      max: 48,
      about: 'Warm ash grit specks lifting off the mound surface per second; 0 for none.',
    },
    emberRate: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Glowing cinder sparks rising from the cracked veins per second; 0 for none.',
    },
  },
  variants: {
    smoulderingPyre: {
      about: 'A quiet, deep-cooling ash heap with sparse crimson veins, gentle rising grit and subtle heat shimmer.',
      colors: ['#ff4a1c', '#45262b', '#ff9b42'],
      speed: 0.75,
      params: { glowDepth: 0.55, ashDrift: 0.65, heatShimmer: 0.5, emberRate: 6 },
    },
    phoenixKindle: {
      about: 'The moment before rebirth: golden-orange veins flaring wide across a large mound with dense sparks and strong shimmer.',
      colors: ['#ff881a', '#7a1f0e', '#ffe04a'],
      params: { radius: 1.85, glowDepth: 1.9, veins: 11, ashDrift: 1.5, heatShimmer: 1.8, emberRate: 30 },
    },
    blueCinder: {
      about: 'A volcanic-sulphur cinder heap glowing electric cyan and indigo with rapid double breaths and bright rising grit.',
      colors: ['#2ce6ff', '#281d59', '#9c5cff'],
      params: { breathRate: 2, veins: 9, gritRate: 40, heatShimmer: 1.4 },
    },
    dyingBed: {
      about: 'A compact bed of old coals pulsing softly with no rising cinder sparks, suited to a lingering hearth.',
      colors: ['#e85a2a', '#4a3538', '#ffb86c'],
      params: { radius: 0.85, glowDepth: 0.75, ashDrift: 0.55, emberRate: 0 },
      parts: { embers: { off: true } },
    },
    ashGale: {
      about: 'A wind-fanned cinder mound throwing up a tall column of pale ash grit and triple-pulsing heat haze.',
      colors: ['#ff6830', '#54464e', '#ffd470'],
      params: { breathRate: 3, ashDrift: 1.7, gritRate: 46, heatShimmer: 1.9, glowDepth: 1.5 },
    },
    roseBloom: {
      about: 'A rose-pink glowing bloom of petal-like veins on a dusky mound, with soft sparks drifting upward.',
      colors: ['#ff4f8b', '#4a2038', '#ffb3d1'],
      speed: 0.85,
      params: { veins: 12, glowDepth: 1.5, radius: 1.3, ashDrift: 1.2, heatShimmer: 1.1, emberRate: 20 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
