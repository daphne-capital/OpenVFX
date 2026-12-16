import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { dropRing, dropTarget } from '../../shapes/drop-in.ts';

type Params = 'streakWidth' | 'dust' | 'height' | 'ringRadius' | 'sparks' | 'dustSpread' | 'markerSize' | 'flashSize';

const DURATION = 1.0;
// Vertical streak drops from the top of the view onto (0, 0) in exactly 0.15 s (0.07 s -> 0.22 s).
const STREAK_AT = 0.07;
const DROP_TIME = 0.15;
const IMPACT_AT = STREAK_AT + DROP_TIME; // 0.22 s
const UP = Math.PI / 2;

/**
 * Dust puffs glow brightly when kicked up by the touchdown flash and cool into matte dust as they roll out.
 * Applied only when the game has not requested an explicit blend.
 */
const coolingDust = (p: Particle): void => {
  p.glow *= 1 - p.u;
};

/** Shared builder for normal and reduced-motion versions; `calm` softens the flash and slows the dust/sparks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const wStreak = fx.p.streakWidth;
  const ringR = fx.p.ringRadius;
  const markerR = fx.p.markerSize;
  const dustSpread = fx.p.dustSpread;
  const flashScale = fx.p.flashSize;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0.2 ? 1 : 0;
  const chunk = soft ? 1 : 1 + 0.3 * (fx.look.chunk - 1);
  // Puffs are large already; keep neon lush while countering part of flat-theme chunk scaling so toon/pixel stay crisp.
  const puffScale = soft ? 1.1 : 1 / Math.sqrt(fx.look.chunk);
  const cool = fx.look.blend === undefined ? coolingDust : undefined;
  // Subtle per-play angle offset for the impact burst and target lock.
  const rotSeed = fx.rand.next();

  // ---- 1. Shrinking landing-spot target ring on the floor (0.00 s -> 0.22 s)
  const targetQuad = markerR / 0.78;
  fx.shape(dropTarget, {
    name: 'marker',
    space: 'ground',
    dur: IMPACT_AT,
    size: targetQuad,
    color: 'accent',
    color2: 'core',
    alpha: soft ? keys([0, 0.25], [0.16, 0.95], [0.92, 1], [1, 0]) : keys([0, 1], [0.95, 1], [1, 0]),
    glow: soft ? 0.85 : 0.25,
    p: {
      radius: ramp(0.82, 0.12, ease.in),
      width: (u) => 0.046 * chunk * (0.75 + 0.45 * u),
      turn: (u) => (calm ? rotSeed * 0.25 : rotSeed * 0.25 + 0.18 * u),
      solid,
    },
  });

  // ---- 2. Thin, bright vertical arrival streak plunging from y = H to (0, 0) in 0.15 s (0.07 s -> 0.28 s)
  const streakDur = 0.21;
  const impactU = DROP_TIME / streakDur; // ~0.714
  const streakPath = (s: number): [number, number] => [0, lerp(H, 0, s)];
  // Enters clearly from the top of the frame and accelerates hard onto the origin in 0.15 s.
  const streakHead = (u: number): number => {
    if (u >= impactU) return 1;
    const x = u / impactU;
    return 0.38 * x + 0.62 * x * x;
  };
  const streakTail = keys([0, 0], [impactU * 0.78, 0.06], [0.95, 1], [1, 1]);
  const bodyW = (u: number): number => {
    if (u < impactU) return wStreak * (0.82 + 0.32 * ease.out(u / impactU));
    if (u >= 0.96) return 0;
    return wStreak * 1.14 * (1 - ease.in((u - impactU) / (0.96 - impactU)));
  };
  const streakAlpha = keys([0, 1], [0.9, 1], [0.97, 0], [1, 0]);
  const taper = (s: number): number => {
    const body = 0.18 + 0.82 * Math.sqrt(Math.max(0, s));
    return s > 0.92 ? body * (1 - 0.45 * ((s - 0.92) / 0.08)) : body;
  };

  fx.ribbon({
    name: 'streak',
    at: STREAK_AT,
    dur: streakDur,
    path: streakPath,
    head: streakHead,
    tail: streakTail,
    width: bodyW,
    taper,
    color: ['secondary', 'secondary', 'primary', 'core'],
    alpha: streakAlpha,
    glow: soft ? (calm ? 0.65 : 0.88) : 0.25,
    segments: 18,
  });
  // Hot narrow white-core filament inside the plunging streak.
  fx.ribbon({
    name: 'streak',
    at: STREAK_AT,
    dur: streakDur * 0.94,
    path: streakPath,
    head: streakHead,
    tail: streakTail,
    width: (u) => bodyW(u) * 0.44,
    taper,
    color: ['primary', 'core', 'core'],
    alpha: streakAlpha,
    glow: calm ? 0.75 : 1,
    segments: 16,
  });
  // Bright falling comet head riding the tip of the vertical streak into touchdown, kept inside y <= H.
  if (soft) {
    const headTop = Math.max(0.5, H - wStreak * 1.1);
    fx.shape(glow, {
      name: 'streak',
      at: STREAK_AT,
      dur: DROP_TIME,
      pos: (u) => [0, lerp(headTop, 0.12, streakHead(u * impactU))],
      size: [wStreak * 1.35, wStreak * 2.1],
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0.45], [0.15, calm ? 0.72 : 0.95], [1, calm ? 0.75 : 1]),
      glow: calm ? 0.75 : 1,
      p: { power: 2.0 },
    });
  }

  // ---- 3. Touchdown impact flash at (0, 0) (at: 0.22 s), lifted slightly so it erupts off the floor in side view
  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      at: IMPACT_AT,
      dur: calm ? 0.24 : 0.22,
      pos: [0, 0.22],
      size: [
        (u) => (1.28 * flashScale * (0.65 + 0.7 * ease.outCubic(u))) * k,
        (u) => (0.9 * flashScale * (0.65 + 0.55 * ease.outCubic(u))) * k,
      ],
      color: 'primary',
      color2: 'core',
      glow: calm ? 0.75 : 1,
      alpha: calm ? keys([0, 0.42], [0.22, 0.35], [1, 0]) : keys([0, 0.95], [0.18, 0.72], [1, 0]),
      p: { power: 1.75 },
    });
  }
  // Crisp hot core flash right at touchdown so neon, toon and pixel all read an unmistakable impact punch.
  const coreSize = (calm ? 0.48 : 0.64) * flashScale * k;
  fx.shape(disc, {
    name: 'flash',
    at: IMPACT_AT,
    dur: 0.1,
    pos: [0, 0.22],
    size: [
      (u) => coreSize * 1.3 * keys([0, 1], [0.35, 0.85], [0.85, 0.2], [1, 0])(u),
      (u) => coreSize * 0.78 * keys([0, 1], [0.35, 0.85], [0.85, 0.2], [1, 0])(u),
    ],
    color: 'core',
    color2: 'primary',
    alpha: soft ? fall(0.25, ease.out) : keys([0, 1], [0.8, 1], [1, 0]),
    glow: calm ? 0.65 : 1,
    p: { radius: 0.82, bloom: soft ? 0.45 : 0, hole: -1 },
  });
  if (!calm) {
    const starSize = 1.15 * flashScale * k;
    fx.shape(burst, {
      name: 'flash',
      at: IMPACT_AT,
      dur: 0.16,
      pos: [0, 0.26],
      size: [
        (u) => starSize * 1.24 * keys([0, 0.85], [0.14, 1.05], [0.58, 0.45], [0.86, 0.12], [1, 0])(u),
        (u) => starSize * 0.72 * keys([0, 0.85], [0.14, 1.05], [0.58, 0.45], [0.86, 0.12], [1, 0])(u),
      ],
      rot: rotSeed * Math.PI * 2,
      color: 'primary',
      color2: 'core',
      alpha: soft ? fall(0.32, ease.out) : keys([0, 1], [0.84, 1], [1, 0]),
      glow: 0.95,
      p: { spikes: 8, sharp: 2.2, inner: ramp(0.3, 0.1), jitter: 0.4 },
    });
  }

  // ---- 4. Expanding floor shockwave ring (space: 'ground', 0.22 s -> 0.62 s)
  const ringDur = calm ? 0.46 : 0.4;
  const ringQuad = (ringR / 0.78) * Math.min(1.25, Math.sqrt(k));
  const ringBaseW = 0.088 * chunk;
  fx.shape(dropRing, {
    name: 'ring',
    space: 'ground',
    at: IMPACT_AT,
    dur: ringDur,
    size: ringQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    alpha: soft ? keys([0, 1], [0.55, 0.82], [0.95, 0], [1, 0]) : keys([0, 1], [0.92, 1], [1, 0]),
    glow: soft ? (calm ? 0.6 : 0.85) : 0.25,
    p: {
      radius: ramp(0.14, 0.84, ease.outCubic),
      width: (u) => (u >= 0.92 ? 0 : ringBaseW * (1 - 0.65 * ease.in(u / 0.92))),
      progress: ramp(0, 1),
      breakup: (u) => (u < 0.54 ? 0 : ease.in(Math.min(1, (u - 0.54) / 0.38))),
      solid,
    },
  });

  // ---- 5. Rolling skirt of dust spreading outward along the floor and settling cleanly by 1.0 s
  const dustRate = fx.p.dust * fx.intensity;
  const dustSpd = (calm ? 0.65 : 1) * dustSpread * (0.7 + 0.3 * (ringR / 1.75));
  // 5a. Ground-plane billowing dust skirt rolling outward 360° behind the shockwave ring.
  fx.sprites({
    name: 'dust',
    space: 'ground',
    at: IMPACT_AT,
    emit: 0.05,
    sprite: 'puff',
    count: Math.max(3, Math.round(dustRate * 0.88)),
    life: [0.46, 0.68],
    from: { shape: 'ring', r: 0.34 },
    speed: [4.2 * dustSpd, 7.2 * dustSpd],
    drag: 3.4,
    size: [0.4 * puffScale, 0.64 * puffScale],
    sizeOver: keys([0, 0.38], [0.16, 0.95], [0.6, 1.24], [1, 0]),
    rot: [0, 6.28],
    spin: [-1.1, 1.1],
    alpha: soft ? 0.88 : 1,
    alphaOver: fade(0.06, 0.36),
    color: ['primary', 'secondary', 'secondary'],
    glow: soft ? 0.55 : 0.05,
    each: cool,
  });
  // 5b. Low wide dust collar kicked sideways off the impact rim and settling back down under real gravity.
  fx.sprites({
    name: 'dust',
    at: IMPACT_AT + 0.01,
    emit: 0.05,
    sprite: 'puff',
    count: Math.max(2, Math.round(dustRate * 0.34)),
    life: [0.42, 0.64],
    from: { shape: 'line', from: [-0.46, 0.08], to: [0.46, 0.08] },
    dir: UP,
    spread: 2.95,
    speed: [2.2 * dustSpd, 4.4 * dustSpd],
    drag: 3.2,
    gravity: 5.2,
    size: [0.3 * puffScale, 0.5 * puffScale],
    sizeOver: keys([0, 0.38], [0.16, 0.92], [0.62, 1.1], [1, 0]),
    rot: [0, 6.28],
    spin: [-1.4, 1.4],
    alpha: soft ? 0.8 : 1,
    alphaOver: fade(0.08, 0.36),
    color: ['core', 'primary', 'secondary', 'secondary'],
    glow: soft ? 0.45 : 0.04,
    each: cool,
  });

  // ---- 6. Impact sparks arcing upward and outward under gravity
  if (fx.p.sparks >= 1) {
    const sparkSpd = (calm ? 0.65 : 1) * (0.75 + 0.25 * (ringR / 1.75));
    fx.sprites({
      name: 'sparks',
      at: IMPACT_AT,
      emit: 0.03,
      sprite: 'spark',
      count: fx.p.sparks * fx.intensity,
      life: [0.24, 0.44],
      from: { shape: 'disc', r: 0.22, at: [0, 0.1] },
      dir: UP,
      spread: 2.55,
      speed: [4.8 * sparkSpd, 9.2 * sparkSpd],
      drag: 3.0,
      gravity: 12,
      size: [0.08, 0.125],
      aspect: [2.8, 5.0],
      sizeOver: keys([0, 0.6], [0.14, 1], [0.76, 0.55], [1, 0]),
      alphaOver: fade(0.05, 0.28),
      color: ['core', 'accent', 'accent'],
      glow: 1,
    });
  }

  // ---- 7. Dynamic light, strong impact shake and arrival/touchdown audio
  fx.light({
    name: 'light',
    at: IMPACT_AT,
    dur: 0.36,
    pos: [0, 0.3],
    color: 'primary',
    intensity: keys([0, calm ? 1.4 : 2.5], [0.25, calm ? 0.9 : 1.5], [1, 0]),
    radius: ringR * 3.0 + 1.2,
  });
  fx.feel({ at: IMPACT_AT, shake: 0.55, hitstop: 35, zoom: 0.045 });
  fx.sound('whoosh', { at: STREAK_AT - 0.01, pitch: 1.3, volume: 0.55 });
  fx.sound('heavy', { at: IMPACT_AT, pitch: 0.92, volume: 0.9 });
}

export default defineEffect({
  id: 'spawn.drop-in',
  title: 'Drop in',
  category: 'spawn',
  kind: 'trail',
  objects: [],
  use: 'A hero, supply crate or reinforcement slams down from the sky: play it at the landing spot on the ground.',
  find: {
    en: ['drop in', 'sky drop', 'hero landing', 'supply drop', 'reinforcement', 'spawn landing', 'orbital drop', 'pod land'],
    zh: ['空降', '天降', '英雄落地', '空投落地', '增援降落', '降临'],
  },
  events: ['spawn', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  center: [0, 1.3],
  // Combined max (height 6.8 + ringRadius 3.0 + dustSpread 1.7 + streakWidth 0.55) reaches ~5.9 from center [0, 1.3].
  extentMax: 6.2,
  elemental: true,
  params: {
    streakWidth: { default: 0.22, min: 0.08, max: 0.55, about: 'Width in units of the bright vertical streak plunging from above.' },
    dust: { default: 18, min: 4, max: 40, about: 'Number of rolling dust puffs billowing outward on touchdown.' },
    height: { default: 4.6, min: 3.0, max: 6.8, about: 'Height in units from which the arrival streak drops onto the origin.' },
    ringRadius: { default: 1.75, min: 0.8, max: 3.0, about: 'Final radius in units of the impact shockwave ring on the floor.' },
    sparks: { default: 12, min: 0, max: 30, about: 'Number of bright sparks thrown upward on impact; 0 for none.' },
    dustSpread: { default: 1.0, min: 0.5, max: 1.7, about: 'How far outward the skirt of impact dust rolls before settling.' },
    markerSize: { default: 1.25, min: 0.6, max: 2.2, about: 'Starting radius in units of the shrinking landing-spot ring.' },
    flashSize: { default: 1.0, min: 0.4, max: 1.8, about: 'Size multiplier of the impact starburst flash at touchdown.' },
  },
  variants: {
    hero: {
      about: 'A golden superhero landing: a wide shock ring, dense dust skirt, heavy spark fountain and extra punch.',
      colors: ['#ffd24c', '#c96200', '#fff5c2'],
      shake: 1.35,
      params: { streakWidth: 0.36, dust: 30, ringRadius: 2.4, sparks: 22, flashSize: 1.4 },
    },
    supply: {
      about: 'A tactical supply crate drop: a wide cyan target lock, crisp narrow streak and compact low dust.',
      colors: ['#3ce6ff', '#006da8', '#d9faff'],
      params: { markerSize: 1.8, streakWidth: 0.14, dust: 14, sparks: 6, ringRadius: 1.4 },
    },
    meteor: {
      about: 'A fiery meteor arrival: a thick burning streak slamming down in flame hues with fierce sparks and dust.',
      colors: ['#ff5a1f', '#9e1900', '#ffe36e'],
      params: { streakWidth: 0.48, dust: 28, dustSpread: 1.4, sparks: 26, ringRadius: 2.3 },
    },
    stealth: {
      about: 'A quiet reinforcement drop: a slender violet arrival streak, light dust and no floor shock ring or sparks.',
      colors: ['#9b6bff', '#3b1585', '#e3d4ff'],
      shake: 0.3,
      params: { streakWidth: 0.1, dust: 8, dustSpread: 0.65, sparks: 0, flashSize: 0.55 },
      parts: { ring: { off: true }, sparks: { off: true } },
    },
    mech: {
      about: 'A colossal steel war-machine drop: a towering slow-cadence plunge, massive shock ring and billowing dust cloud.',
      colors: ['#a8c8f0', '#38587a', '#f2f8ff'],
      speed: 0.82,
      shake: 1.5,
      params: { height: 6.4, streakWidth: 0.48, dust: 36, dustSpread: 1.55, ringRadius: 2.8, sparks: 18, flashSize: 1.55 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
