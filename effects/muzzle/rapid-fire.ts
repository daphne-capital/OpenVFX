import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { muzzleFlash } from '../../shapes/muzzle.ts';

type Params = 'rounds' | 'tracerEvery' | 'smoke' | 'flashSize' | 'tracerReach' | 'casings' | 'sparks' | 'spread';

/**
 * 1 s loop: three 1/3 s beats, a whole number of drawings in toon (15 fps) and pixel (12 fps).
 * At default 12 rounds per period, shots fire every 0.083 s (4 per 1/3 s) and cycle cleanly through all 3 shapes
 * and every-third-round tracers without any seam.
 */
const PERIOD = 1;
/** Seconds after stop() for the last curl of smoke to rise from the hot barrel and finish cleanly. */
const RELEASE = 0.85;

/** Fresh barrel smoke catches a touch of flash glow near the muzzle, then cools into solid smoke as it rises. */
const coolSmoke = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/**
 * Shared builder for normal and reduced-motion versions.
 * When `calm` is true, the rapid 12 Hz flash holds a steady muted barrel flame (no strobing), recoil shake is omitted,
 * tracers and sparks slow slightly, and smoke still rises gently.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const rounds = Math.max(1, Math.round(fx.p.rounds));
  const tracerEvery = Math.max(1, Math.round(fx.p.tracerEvery));
  const flashScale = fx.p.flashSize * Math.sqrt(fx.intensity);
  const reach = fx.p.tracerReach;
  const spread = fx.p.spread;
  const k = fx.intensity;
  const cadence = rounds / 12;
  const softCrisp = 1 + 0.35 * fx.look.edge;

  // ---- 1. Rolling barrel smoke: builds into a thin stream drifting up and back behind the flash
  const smokeRate = 18 * fx.p.smoke * k * Math.sqrt(cadence);
  if (smokeRate > 0) {
    const ash = fx.recoloured('smoke') ? 'primary' : 'dark';
    fx.sprites({
      name: 'smoke',
      sprite: 'puff',
      at: 0.06,
      rate: smokeRate,
      life: [0.68, PERIOD],
      from: { shape: 'box', w: 0.28, h: 0.14, at: [-0.05, 0.16] },
      dir: 2.18,
      spread: 0.38,
      speed: [1.05, 1.85],
      gravity: -2.6,
      drag: 1.55,
      wobble: { amp: calm ? 0.05 : 0.16, freq: 2.3 },
      size: [0.14, 0.24],
      sizeOver: ramp(0.42, 1.55, ease.outCubic),
      rot: [0, TAU],
      spin: calm ? [-0.4, 0.4] : [-1.8, 1.8],
      alpha: fx.look.theme.pixel > 0 ? 1 : 0.52,
      alphaOver: fade(0.12, 0.42),
      color: ['secondary', ash, ash],
      glow: 0.25,
      each: coolSmoke,
      close: { size: keys([0, 1], [0.45, 0.78], [0.82, 0]) },
    });

    // On stop, a thin last curl of barrel smoke drifts up and gently back from the muzzle, finishing before release ends.
    fx.sprites({
      name: 'smoke',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(5, 10 * fx.p.smoke * k),
      emit: 0.26,
      life: [0.36, 0.46],
      from: { shape: 'box', w: 0.2, h: 0.1, at: [0.02, 0.1] },
      dir: Math.PI / 2 + 0.34,
      spread: 0.28,
      speed: [0.75, 1.35],
      gravity: -2.8,
      drag: 1.45,
      wobble: { amp: calm ? 0.06 : 0.18, freq: 3.1 },
      size: [0.09, 0.16],
      sizeOver: keys([0, 0.32], [0.22, 1.0], [0.75, 1.18], [1, 0]),
      rot: [0, TAU],
      spin: calm ? [-0.3, 0.3] : [-1.5, 1.5],
      alpha: fx.look.theme.pixel > 0 ? 1 : 0.54,
      alphaOver: fade(0.08, 0.42),
      color: ['secondary', ash, ash],
      glow: 0.1,
      each: coolSmoke,
    });
  }

  // ---- 2. Spent casings flicking out to one side and arcing down under real gravity
  const casingRate = rounds * fx.p.casings * k;
  if (casingRate > 0) {
    fx.sprites({
      name: 'casings',
      sprite: 'shard',
      rate: casingRate,
      life: [0.44, PERIOD / 2],
      from: { shape: 'point', at: [-0.26, 0.04] },
      dir: 2.22,
      spread: 0.26,
      speed: calm ? [2.1, 2.8] : [2.8, 3.9],
      gravity: 12.6,
      drag: 0.45,
      size: [0.068 * softCrisp, 0.092 * softCrisp],
      aspect: [1.75, 2.25],
      rot: [0, TAU],
      spin: calm ? [-3, -1.5] : [-15, -9],
      sizeOver: keys([0, 0.95], [0.8, 0.95], [1, 0.18]),
      alpha: 0.98,
      alphaOver: fade(0.03, 0.18),
      color: ['gold', 'gold', 'secondary'],
      glow: 0.3,
      close: { size: keys([0, 1], [0.5, 0.8], [0.82, 0]) },
    });
  }

  // ---- 3. Tracer streaks: every Nth round sends a bright streak racing along +x
  const tracerRate = (rounds / tracerEvery) * k;
  const tracerLife = PERIOD / 4; // 0.25 s divides 1 s period evenly
  if (tracerRate > 0) {
    const tracerSpeed = reach / tracerLife;
    fx.sprites({
      name: 'tracers',
      sprite: 'spark',
      rate: tracerRate,
      life: tracerLife,
      from: { shape: 'point', at: [0.4, 0] },
      dir: 0,
      spread: 0.045 * spread,
      speed: [tracerSpeed * 0.94, tracerSpeed * 1.04],
      drag: 0.22,
      size: [0.062 * softCrisp, 0.088 * softCrisp],
      aspect: [7.0, 10.5],
      rot: 'velocity',
      sizeOver: keys([0, 0.45], [0.12, 1], [0.78, 0.9], [1, 0.2]),
      alpha: 1,
      alphaOver: fade(0.05, 0.24),
      color: ['core', 'core', 'primary', 'secondary'],
      glow: 1,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // ---- 4. Hot powder sparks spraying forward from the muzzle
  const sparkRate = 26 * fx.p.sparks * cadence * k;
  if (sparkRate > 0) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      rate: sparkRate,
      life: [0.14, PERIOD / 4],
      from: { shape: 'point', at: [0.14, 0] },
      dir: 0,
      spread: 0.72 * spread,
      speed: calm ? [3.4, 6.2] : [5.4, 10.4],
      drag: 4.4,
      gravity: 4.0,
      size: [0.05 * softCrisp, 0.082 * softCrisp],
      aspect: [2.4, 4.0],
      rot: 'velocity',
      sizeOver: keys([0, 0.4], [0.15, 1], [0.7, 0.78], [1, 0.1]),
      alpha: 0.98,
      alphaOver: fade(0.05, 0.3),
      color: ['core', 'primary', 'secondary'],
      glow: 1,
      close: { size: keys([0, 1], [0.24, 0]) },
    });
  }

  // ---- 5. Cycling 3-shape muzzle flash right at the barrel tip; cuts off cleanly on stop
  fx.shape(muzzleFlash, {
    name: 'flash',
    pos: [0.88 * flashScale, 0],
    size: [1.34 * flashScale, 0.96 * flashScale],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    alpha: calm ? 0.78 : 1,
    glow: calm ? 0.45 : 0.92,
    p: {
      rounds,
      steady: calm ? 1 : 0,
      bloom: calm ? 0.35 : 0.95,
    },
    close: { size: keys([0, 1], [0.08, 0]), alpha: keys([0, 1], [0.08, 0]) },
  });

  // ---- 6. Muzzle light, subtle recoil feel, and looping gunfire sound
  fx.light({
    name: 'light',
    pos: [0.45, 0],
    color: 'primary',
    intensity: calm
      ? 0.75
      : (u) => {
          const su = (u * rounds) % 1;
          return su < 0.72 ? 1.8 * Math.sin((su / 0.72) * Math.PI) : 0.1;
        },
    radius: 3.6 * flashScale,
    close: { alpha: keys([0, 1], [0.1, 0]) },
  });

  fx.feel({ shake: 0.14 });
  fx.sound('shoot', { loop: true, pitch: Math.max(0.5, Math.min(2, 1 + (rounds - 12) * 0.025)), volume: 0.78 });
}

export default defineEffect({
  id: 'muzzle.rapid-fire',
  title: 'Machine gun fire',
  category: 'muzzle',
  use: 'Automatic gunfire while the trigger is held: place it at the muzzle pointing along +x and stop it when firing ends.',
  find: {
    en: ['machine gun', 'rapid fire', 'automatic fire', 'muzzle flash', 'minigun', 'gunfire', 'tracers', 'shell casings', 'assault rifle'],
    zh: ['机枪开火', '连射', '枪口火焰', '连发枪火', '曳光弹', '抛壳', '自动步枪'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.05,
  extent: 2.85,
  center: [0.95, 0.2],
  // At tracerReach 6.5 (and flashSize 2), tracers reach ~6.9 units from origin = ~5.95 from centre [0.95, 0.2].
  extentMax: 6.2,
  elemental: true,
  params: {
    rounds: { default: 12, min: 3, max: 21, about: 'Rounds fired per 1 s period (12 is one round every 0.083 s); rounded to a whole number.' },
    tracerEvery: { default: 3, min: 1, max: 6, about: 'Rounds between each tracer streak (3 fires every third round as a tracer); rounded to a whole number.' },
    smoke: { default: 1, min: 0, max: 2.5, about: 'How thickly gunsmoke builds while firing and curls off the barrel on stop; 0 leaves none.' },
    flashSize: { default: 1, min: 0.5, max: 2, about: 'Size of the cycling muzzle flash stars at the barrel.' },
    tracerReach: { default: 3.6, min: 1.5, max: 6.5, about: 'How far each glowing tracer streak travels along +x, in units.' },
    casings: { default: 1, min: 0, max: 2, about: 'How many brass casings flick out to the side; 0 for caseless or energy fire.' },
    sparks: { default: 1, min: 0, max: 2.5, about: 'How many hot powder sparks spray forward from the muzzle; 0 removes them.' },
    spread: { default: 1, min: 0.2, max: 2.5, about: 'How wide the tracer and spark spray fans out from +x.' },
  },
  variants: {
    minigun: {
      about: 'A rotary minigun: furious 21-round fire rate, huge flashes, dense tracers and heavy smoke.',
      colors: ['#ffae2b', '#e04810', '#fff4b8'],
      shake: 1.5,
      params: { rounds: 21, tracerEvery: 2, flashSize: 1.45, smoke: 1.8, casings: 1.8, sparks: 2.0, spread: 1.4 },
    },
    suppressed: {
      about: 'A silenced SMG: tiny muted flashes, gentle smoke wisps, brisk casings and no tracers.',
      colors: ['#ffd27d', '#8a5a3a', '#fff6dc'],
      volume: 0.45,
      pitch: 1.45,
      params: { rounds: 15, flashSize: 0.55, smoke: 0.65, sparks: 0.35 },
      parts: { tracers: { off: true } },
    },
    plasmaRepeater: {
      about: 'A sci-fi plasma repeater: bright cyan bolts on every second round with no brass casings or gunsmoke.',
      colors: ['#3ef2ff', '#1b5eff', '#d4ffff'],
      glow: 1.3,
      pitch: 1.35,
      params: { rounds: 9, tracerEvery: 2, tracerReach: 5.2, flashSize: 1.2, casings: 0, smoke: 0 },
      parts: { casings: { off: true }, smoke: { off: true } },
    },
    heavyAuto: {
      about: 'A heavy autocannon: slower 6-round cadence, massive broad flashes, long tracers and thick rolling smoke.',
      colors: ['#ff881a', '#b32808', '#ffe880'],
      pitch: 0.7,
      shake: 1.8,
      params: { rounds: 6, tracerEvery: 2, flashSize: 1.85, tracerReach: 5.8, smoke: 2.2, sparks: 1.6 },
    },
    laserBurst: {
      about: 'A crimson pulse blaster: tight zero-spread red streaks on every round with no spent casings.',
      colors: ['#ff3b5c', '#9c0d2e', '#ffd6de'],
      glow: 1.25,
      pitch: 1.6,
      params: { rounds: 12, tracerEvery: 1, spread: 0.25, tracerReach: 5.5, smoke: 0.2, casings: 0 },
      parts: { casings: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
