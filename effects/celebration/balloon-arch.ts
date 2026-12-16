import { bump, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { balloonArchBodies, balloonArchFrame, balloonArchHighlights } from '../../shapes/balloon-arch.ts';

type Params =
  | 'count'
  | 'archWidth'
  | 'archHeight'
  | 'balloonSize'
  | 'bounce'
  | 'bounceSpeed'
  | 'highlight'
  | 'streamers'
  | 'confetti'
  | 'sparkles';

const DURATION = 2;
const RELEASE = 0.45;
const CENTER_Y = 1.55;
const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;

/** Shared builder for full and reduced-motion versions (`calm` softens bounce and halves confetti/sparkles). */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;

  const count = Math.max(10, Math.min(24, Math.round(fx.p.count)));
  const batches = Math.ceil(count / 8);
  const cycles = calm ? 1 : Math.max(1, Math.min(4, Math.round(fx.p.bounceSpeed)));
  const bounceWorld = 0.4 * fx.p.bounce * (calm ? 0.22 : 1);

  const halfW = 1.02 * fx.p.archWidth;
  const colH = 1.32 * fx.p.archHeight;
  const crownH = 1.02 * fx.p.archHeight;
  const radWorld = 0.29 * fx.p.balloonSize;
  const archTop = colH + crownH;

  const windWorld = Math.max(-0.55, Math.min(0.55, fx.look.wind * 0.012));
  const grav = Math.max(-1, Math.min(2, fx.look.gravity));

  // Square quad centred at (0, CENTER_Y) sized with generous margin for bounce, stagger and wind.
  const qx = (halfW + radWorld * 1.65 + bounceWorld * 0.6 + Math.abs(windWorld)) * 1.1;
  const qTop = archTop + radWorld * 1.55 + bounceWorld * 0.85 - CENTER_Y;
  const qBot = CENTER_Y + 0.12;
  const quad = Math.max(qx, qTop * 1.08, qBot * 1.08);

  const uHalfW = halfW / quad;
  const uBaseY = -CENTER_Y / quad;
  const uColH = colH / quad;
  const uCrownH = crownH / quad;
  const uRad = radWorld / quad;
  const uBounce = bounceWorld / quad;
  const uWind = windWorld / quad;

  const bloom = fx.look.backdrop === 'light' ? 0.16 : 0.34;
  const opening = 0.22;

  // Closing curve: brief celebratory pop swell then crisp shrink to zero well before the release ends.
  const closePop = {
    size: keys([0, 1], [0.52, 1], [0.62, 0]),
    p: { close: keys([0, 1], [0.15, 1.16], [0.5, 0]) },
  };
  const closeFrame = {
    size: keys([0, 1], [0.42, 1], [0.5, 0]),
    p: { close: keys([0, 1], [0.4, 0]) },
  };

  const shared = {
    count,
    halfW: uHalfW,
    baseY: uBaseY,
    colH: uColH,
    crownH: uCrownH,
    radius: uRad,
    bounce: uBounce,
    cycles,
    wind: uWind,
    grav,
    opening,
    close: 1,
    solid: flat ? 1 : 0,
  };

  // Doorway jamb frame, arched lintel and weighted stands anchoring the balloon columns (objects part).
  fx.shape(balloonArchFrame, {
    name: 'doorFrame',
    pos: [0, CENTER_Y],
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.22,
    p: {
      halfW: uHalfW,
      baseY: uBaseY,
      colH: uColH,
      crownH: uCrownH,
      radius: uRad,
      opening,
      close: 1,
      solid: flat ? 1 : 0,
    },
    close: closeFrame,
  });

  // Curling festive party streamers hanging from the left and right shoulders of the bouncing arch.
  if (fx.p.streamers > 0) {
    const ribbonLen = (0.88 + 0.44 * fx.p.archHeight) * fx.p.streamers;
    const ribbonW = (pixel ? 0.14 : 0.125) * (0.78 + 0.22 * fx.p.balloonSize);
    const seedPhase = fx.rand.next() * TAU;
    const sides: readonly { dir: number; yOff: number; phase: number; flareMul: number; colors: readonly Role[] }[] = [
      { dir: -1, yOff: 0.14, phase: 0, flareMul: 1.25, colors: ['accent', 'primary', 'secondary'] },
      { dir: -1, yOff: -0.18, phase: 1.7, flareMul: 0.85, colors: ['core', 'accent', 'primary'] },
      { dir: 1, yOff: 0.14, phase: 0.9, flareMul: 1.25, colors: ['accent', 'secondary', 'primary'] },
      { dir: 1, yOff: -0.18, phase: 2.5, flareMul: 0.85, colors: ['core', 'primary', 'accent'] },
    ];
    for (const st of sides) {
      fx.ribbon({
        name: 'streamers',
        segments: 16,
        width: ribbonW,
        taper: (s) => Math.max(0.32, 1 - 0.58 * s),
        color: st.colors,
        alpha: flat ? 1 : 0.94,
        glow: flat ? 0 : 0.36,
        close: { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.36, 1], [0.42, 0]) },
        path: (s, u) => {
          const hop = Math.pow(Math.abs(Math.sin(Math.PI * cycles * u + seedPhase * 0.2)), 0.68);
          const anchorBounce = (hop - 0.36) * bounceWorld * 0.78;
          const ax = st.dir * (halfW + radWorld * 0.85) + windWorld * 0.55;
          const ay = colH + crownH * 0.34 + st.yOff + anchorBounce;
          const wave = Math.sin(u * TAU * cycles - s * 4.8 + st.phase + seedPhase) * (calm ? 0.08 : 0.24) * s;
          const flare = st.dir * (0.22 + 0.26 * s) * s * st.flareMul * Math.min(1.4, fx.p.streamers);
          const windBend = windWorld * 0.95 * s * s;
          return [ax + flare + wave + windBend, Math.max(0.08, ay - s * ribbonLen)];
        },
      });
    }
  }

  // Plump bouncing balloons cycling primary, secondary and accent roles, paired per batch with glossy highlights.
  for (let b = 0; b < batches; b += 1) {
    fx.shape(balloonArchBodies, {
      name: 'balloons',
      pos: [0, CENTER_Y],
      size: quad,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: flat ? 0 : 0.24,
      p: { ...shared, batch: b, bloom },
      close: closePop,
    });
    if (fx.p.highlight > 0) {
      fx.shape(balloonArchHighlights, {
        name: 'highlights',
        pos: [0, CENTER_Y],
        size: quad,
        color: 'core',
        color2: 'accent',
        glow: flat ? 0 : 0.55,
        p: { ...shared, batch: b, strength: fx.p.highlight },
        close: closePop,
      });
    }
  }

  // Cheerful archway light pulsing gently in sync with the bounce.
  fx.light({
    name: 'balloons',
    pos: [0, CENTER_Y + 0.2],
    color: 'primary',
    intensity: (u) => (0.5 + 0.25 * Math.abs(Math.sin(Math.PI * cycles * u))) * k,
    radius: quad * 1.45,
    close: { alpha: fall(0, ease.out) },
  });

  // Colourful confetti pieces fluttering downward around the doorway arch under real gravity.
  if (fx.p.confetti > 0) {
    const rate = Math.max(3, Math.round(16 * fx.p.confetti * (calm ? 0.5 : 1) * fx.intensity));
    fx.sprites({
      name: 'confetti',
      sprite: 'shard',
      rate,
      life: [0.5, 1],
      from: { shape: 'box', w: halfW * 2.5, h: 0.45, at: [0, archTop + 0.42] },
      dir: DOWN,
      spread: 1.15,
      speed: [0.35, 0.85],
      gravity: 1.85,
      drag: 1.85,
      wobble: { amp: calm ? 0.1 : 0.28, freq: 2.3 },
      size: flat ? [0.048, 0.068] : [0.068, 0.105],
      aspect: flat ? [1, 1.3] : [1.3, 1.85],
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-6, 6],
      sizeOver: flat ? keys([0, 0.5], [0.16, 1], [0.78, 0.85], [1, 0]) : fade(0.12, 0.35),
      alpha: flat ? 1 : 0.94,
      alphaOver: flat ? 1 : fade(0.1, 0.35),
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.45,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
  }

  // Buoyant celebration sparkles rising around the arch, plus crisp pop bursts when opening and closing.
  if (fx.p.sparkles > 0) {
    const sparkColor: readonly Role[] = fx.recoloured('sparkles', true)
      ? ['primary', 'secondary']
      : ['core', 'accent', 'primary'];
    const sparkRate = Math.max(2, Math.round(7 * fx.p.sparkles * (calm ? 0.5 : 1) * fx.intensity));
    fx.sprites({
      name: 'sparkles',
      sprite: 'flare',
      rate: sparkRate,
      life: [0.5, 1],
      from: { shape: 'arc', r: Math.max(halfW, crownH) * 1.05, a0: 0, a1: Math.PI, at: [0, colH] },
      dir: UP,
      spread: 0.95,
      speed: [0.22, 0.58],
      gravity: -0.95,
      drag: 1.4,
      size: [0.075, 0.135],
      sizeOver: bump(0.35),
      alpha: flat ? 1 : 0.9,
      alphaOver: flat ? 1 : bump(0.35),
      spin: calm || pixel ? 0 : [-2.5, 2.5],
      color: sparkColor,
      glow: flat ? 0 : 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });

    const popCount = Math.max(4, Math.round(12 * fx.p.sparkles * (calm ? 0.5 : 1) * k));
    fx.sprites({
      name: 'sparkles',
      loop: false,
      at: 0.06,
      sprite: 'flare',
      count: popCount,
      life: [0.22, 0.4],
      from: { shape: 'arc', r: Math.max(halfW, crownH) * 1.02, a0: 0, a1: Math.PI, at: [0, colH] },
      speed: [0.55, 1.35],
      drag: 3.4,
      gravity: -0.6,
      size: [0.08, 0.15],
      sizeOver: bump(0.28),
      alphaOver: flat ? 1 : fall(0.35),
      color: sparkColor,
      glow: flat ? 0 : 0.9,
    });

    fx.sprites({
      name: 'sparkles',
      when: 'stop',
      at: 0.04,
      sprite: 'flare',
      count: popCount,
      life: [0.14, 0.23],
      from: { shape: 'arc', r: Math.max(halfW, crownH) * 1.02, a0: 0, a1: Math.PI, at: [0, colH] },
      speed: [0.7, 1.55],
      drag: 3.8,
      gravity: 1.6,
      size: [0.08, 0.14],
      sizeOver: fall(0.32),
      alphaOver: flat ? 1 : fall(0.45),
      color: sparkColor,
      glow: flat ? 0 : 0.9,
    });
  }

  if (!calm) {
    fx.feel({ at: 0.06, zoom: 0.02 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
  fx.sound('pop', { at: 0.04, volume: 0.55, pitch: 1.05 });
  fx.sound('sparkle', { at: 0.16, volume: 0.4, pitch: 1.15 });
  fx.sound('pop', { when: 'stop', at: 0.04, volume: 0.62, pitch: 1.25 });
}

export default defineEffect({
  id: 'celebration.balloon-arch',
  title: 'Balloon doorway arch',
  category: 'celebration',
  use: 'A festive bouncing balloon arch frames a doorway or stage entrance: place it at the bottom centre of the doorway threshold.',
  find: {
    en: [
      'balloon doorway arch bouncing',
      'balloon arch',
      'bouncing balloon arch',
      'balloon doorway',
      'party doorway arch',
      'celebration arch',
      'balloon garland',
      'festive entrance',
      'party gate',
    ],
    zh: ['气球门拱', '弹跳气球拱门', '彩色气球拱门', '派对门框', '庆祝拱门', '气球花环'],
  },
  events: ['portal.open', 'teleport.gate', 'objective'],
  timing: 'sustained',
  duration: DURATION,
  release: RELEASE,
  attack: 0.14,
  extent: 2.4,
  center: [0, CENTER_Y],
  // At max archWidth (1.45), archHeight (1.45), balloonSize (1.35), bounce (1.8) and streamers (1.8), quad reaches ~3.55.
  extentMax: 3.8,
  kind: 'jolt',
  objects: ['doorFrame'],
  params: {
    count: {
      default: 16,
      min: 10,
      max: 24,
      about: 'Number of balloons packed around the doorway arch; rounded to a whole number.',
    },
    archWidth: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Horizontal width of the doorway opening framed by the arch.',
    },
    archHeight: {
      default: 1,
      min: 0.7,
      max: 1.45,
      about: 'Height of the doorway arch from the floor stands to the top crown.',
    },
    balloonSize: {
      default: 1,
      min: 0.65,
      max: 1.35,
      about: 'Size of each plump balloon along the arch.',
    },
    bounce: {
      default: 1,
      min: 0.25,
      max: 1.8,
      about: 'How strongly the balloon arch bounces, squashes and stretches.',
    },
    bounceSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Elastic bounce cycles per 2-second loop; rounded to a whole number.',
    },
    highlight: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Size and brightness of the glossy highlight on each balloon; 0 for none.',
    },
    streamers: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Length and sweep of the curling party streamers hanging from the arch shoulders; 0 for none.',
    },
    confetti: {
      default: 1,
      min: 0,
      max: 2.2,
      about: 'Density of colourful confetti fluttering down around the doorway arch; 0 for none.',
    },
    sparkles: {
      default: 1,
      min: 0,
      max: 2.2,
      about: 'Buoyant celebration sparkles rising around the arch and popping on open and close; 0 for none.',
    },
  },
  variants: {
    pastel: {
      about: 'Soft pastel pink, sky blue and butter yellow doorway arch bouncing gently with long streamers.',
      colors: ['#ff8fb8', '#78ccff', '#ffe26a'],
      speed: 0.9,
      params: { bounce: 0.85, bounceSpeed: 1, streamers: 1.45, confetti: 1.4 },
    },
    grand: {
      about: 'A wide, towering ceremonial balloon doorway packed with 22 plump balloons and rich confetti.',
      params: { count: 22, archWidth: 1.35, archHeight: 1.3, balloonSize: 1.15, confetti: 1.9, sparkles: 1.7 },
    },
    carnival: {
      about: 'High-energy coral, turquoise and gold arcade doorway arch with fast, exaggerated rubbery bounces.',
      colors: ['#ff4757', '#1dd1a1', '#feca57'],
      glow: 1.25,
      params: { bounce: 1.65, bounceSpeed: 3, balloonSize: 1.1, sparkles: 1.8 },
    },
    golden: {
      about: 'Glittering gold, amber and ivory VIP entrance arch with bright glossy highlights and no confetti.',
      colors: ['#ffd23f', '#e68a1e', '#fff4c2'],
      glow: 1.2,
      params: { highlight: 1.65, streamers: 1.3, confetti: 0, sparkles: 1.9 },
    },
    compact: {
      about: 'A tight, clean balloon garland for a small doorway with the frame and streamers switched off.',
      params: { count: 12, archWidth: 0.72, archHeight: 0.78, balloonSize: 0.85, streamers: 0 },
      parts: { doorFrame: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
