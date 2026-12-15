import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stompArc, stompBurst, stompRing } from '../../shapes/stomp-pop.ts';

type Params = 'size' | 'stars' | 'starSize' | 'bounce' | 'squash' | 'spikes' | 'ringWidth' | 'sparks';

const DURATION = 0.36;

/** Shared builder for full and reduced motion (`calm` softens bounce height, drops spin and camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const bounce = calm ? fx.p.bounce * 0.68 : fx.p.bounce;
  // Allow a second row of cells for the smallest flattened poses.
  const squash = fx.look.theme.pixel > 0 ? 0.16 + 0.78 * fx.p.squash : fx.p.squash;
  const spikes = Math.round(fx.p.spikes);
  const rw = fx.p.ringWidth;
  const starS = fx.p.starSize;
  const solid = fx.look.solid > 0;
  const glow = solid ? 0 : 0.85;
  const spriteGlow = solid ? 0 : 0.95;

  // ---- Squashed cartoony starburst popping flat under the character's feet.
  // Snaps wide with cartoon overshoot, holds punchy, then collapses cleanly before 0.22 s so flat themes never fade to ghosts.
  const popScale = (u: number): number => (u < 0.36 ? 0.28 + 0.72 * ease.outBack(u / 0.36) : Math.max(0, 1 - ease.in((u - 0.36) / 0.64)));
  const popW = S * 1.36 * (0.88 + 0.12 * k);
  const popH = popW * squash;
  fx.shape(stompBurst, {
    name: 'pop', dur: 0.22,
    size: [(u) => popW * popScale(u), (u) => popH * popScale(u)],
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: solid ? 1 : fall(0.55),
    glow,
    p: { radius: 0.78, spikes, sharp: 1.35, inner: ramp(0.52, 0.38), jitter: 0.22, solid: solid ? 1 : 0 },
  });

  // ---- Quick flat bounce ring expanding horizontally under the feet and thinning cleanly away.
  // Uses ease.in on width so flat and pixel rings stay bold and unbroken across the middle frames before snapping shut.
  const ringW = S * 1.62 * (0.88 + 0.12 * k);
  const ringH = ringW * squash;
  const ringPeak = Math.min(0.36, (solid ? 0.24 : 0.2) * rw);
  fx.shape(stompRing, {
    name: 'ring', at: 0.01, dur: 0.27,
    size: [ringW, ringH],
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: solid ? 1 : fall(0.3, ease.out),
    glow,
    p: {
      radius: ramp(0.24, 0.85, ease.outCubic),
      width: ramp(ringPeak, 0, ease.in),
      solid: solid ? 1 : 0,
    },
  });

  // ---- Snappy upward rebound crescent arching above the stomp, carrying the vertical springy energy.
  const arcW = S * 1.06 * (0.88 + 0.12 * k);
  const arcH = S * 0.78 * (0.88 + 0.12 * k);
  const arcPeak = Math.min(0.32, (solid ? 0.22 : 0.18) * rw);
  fx.shape(stompArc, {
    name: 'rebound', at: 0.015, dur: 0.27,
    pos: (u) => [0, 0.1 + 0.54 * bounce * ease.outCubic(u)],
    size: [arcW, arcH],
    color: 'accent', color2: 'core', color3: 'primary',
    alpha: solid ? 1 : fall(0.32, ease.out),
    glow,
    p: {
      radius: ramp(0.34, 0.84, ease.outCubic),
      width: ramp(arcPeak, 0, ease.in),
      span: 1.12,
      solid: solid ? 1 : 0,
    },
  });

  // ---- Small stars popping up and out along an upper semicircle fan with real gravity and cartoon spin.
  // Omitting `dir` launches radially outward from the upper arc (left, up, right) so even 3 stars separate cleanly.
  // Uses the themed 'flare' sprite (star in neon/toon, pixel cross-star in pixel) so custom game pictures reach it too.
  const starCount = fx.p.stars * k;
  fx.sprites({
    name: 'stars', at: 0.015, sprite: 'flare', count: starCount, emit: 0.012, life: [0.23, 0.275],
    from: { shape: 'arc', r: 0.38 * S, a0: 0.4, a1: Math.PI - 0.4, at: [0, 0.04] },
    spread: 0.26, speed: [4.2 * bounce, 5.6 * bounce], gravity: 9.5, drag: 1.2,
    size: [0.18 * starS, 0.26 * starS],
    sizeOver: keys([0, 0.55], [0.14, 1.15], [0.8, 0.95], [1, 0]),
    rot: [-0.5, 0.5], spin: calm ? 0 : [-10, 10],
    alphaOver: solid ? undefined : fall(0.68),
    color: ['core', 'accent', 'accent'], glow: spriteGlow,
  });

  // ---- Brisk upward/outward comic impact streaks popping off the bounce.
  fx.sprites({
    name: 'sparks', at: 0.01, sprite: 'spark', count: fx.p.sparks * k, emit: 0.015, life: [0.16, 0.25],
    from: { shape: 'arc', r: 0.44 * S, a0: 0.15, a1: Math.PI - 0.15 },
    spread: 0.35, speed: [3.4 * bounce, 5.8 * bounce], gravity: 6.5, drag: 5,
    size: [0.06, 0.095], aspect: [2.2, 3.8],
    sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
    alphaOver: solid ? undefined : fall(0.45),
    color: ['core', 'primary', 'accent'], glow: spriteGlow,
  });

  // ---- Brief impact light under the feet.
  fx.light({ name: 'light', dur: 0.22, color: 'primary', intensity: fall(0, ease.out), radius: 3 * S });

  // ---- Springy platformer bounce audio and snappy hitstop feel.
  fx.sound('pop', { pitch: 1.25, volume: 0.9 });
  fx.sound('rise', { at: 0.02, pitch: 1.55, volume: 0.58 });
  fx.sound('sparkle', { at: 0.06, pitch: 1.35, volume: 0.45 });

  if (!calm) {
    fx.feel({ shake: 0.14, hitstop: 35, zoom: 0.03 });
  }
}

export default defineEffect({
  id: 'jump.stomp',
  title: 'Stomp',
  category: 'jump',
  use: 'A character bounces off an enemy\'s head in a platformer: play it right under the feet for a flat cartoony pop, rebound ring and flying stars.',
  find: {
    en: ['stomp', 'head stomp', 'bounce', 'enemy bounce', 'head bounce', 'platformer jump', 'squash pop', 'boing'],
    zh: ['踩踏', '踩怪', '弹跳', '踩头', '平台跳跃', '弹起'],
  },
  events: ['hit.light', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  center: [0, 0.4],
  // At size 2, bounce 1.7 and squash 0.72 the squashed bounce ring and soaring stars stay within 3.3 units of center.
  extentMax: 3.3,
  elemental: true,
  params: {
    size: { default: 1.15, min: 0.6, max: 2, about: 'Width of the squashed starburst and bounce ring under the feet, in units.' },
    stars: { default: 3, min: 0, max: 10, about: 'Small stars popping up and out from the stomp; 0 for none. Rounded to a whole number.' },
    starSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the flying bounce stars; 1.8 makes chunky comic stars.' },
    bounce: { default: 1, min: 0.6, max: 1.7, about: 'How high the stars, rebound arc and streaks spring upward off the stomp.' },
    squash: { default: 0.42, min: 0.24, max: 0.58, about: 'Vertical flattening of the starburst and ring: 0.24 is flat, 0.58 plumper.' },
    spikes: { default: 9, min: 5, max: 14, about: 'Number of pointed spikes around the cartoony starburst; rounded to a whole number.' },
    ringWidth: { default: 1, min: 0.45, max: 2, about: 'Thickness of the quick horizontal bounce ring and rebound arc; 2 makes bold comic bands.' },
    sparks: { default: 8, min: 0, max: 20, about: 'Quick upward impact streaks popping out around the stomp; 0 for none.' },
  },
  variants: {
    superBounce: {
      about: 'A big golden power-stomp: oversized starburst, seven chunky soaring stars, bold ring and stronger punch.',
      colors: ['#ffd83d', '#ff6e1a', '#fff07a'],
      params: { size: 1.6, stars: 7, starSize: 1.35, bounce: 1.45, ringWidth: 1.4, sparks: 14 },
      shake: 1.5,
      hitstop: 1.4,
    },
    miniHop: {
      about: 'A quick light hop off a small enemy: compact flat pop, two tiny stars, few streaks and softer bounce.',
      params: { size: 0.75, stars: 2, starSize: 0.7, bounce: 0.75, sparks: 4 },
      volume: 0.7,
      pitch: 1.2,
    },
    critical: {
      about: 'A fiery magenta-gold heavy bounce: jagged 13-spike burst, thick ring, eight bold stars and lively streaks.',
      colors: ['#ff3b7f', '#9c1eff', '#ffe44d'],
      params: { spikes: 13, squash: 0.52, ringWidth: 1.65, stars: 8, starSize: 1.25, sparks: 16 },
    },
    spring: {
      about: 'A high-rebound cyan trampoline bounce: pancake-flat wide ring, soaring stars and a bright springy pitch.',
      colors: ['#38e8ff', '#1b6bff', '#8bffb0'],
      params: { squash: 0.3, bounce: 1.65, stars: 5, ringWidth: 1.3 },
      pitch: 1.3,
    },
    clean: {
      about: 'A crisp minimalist platformer pop: bold squashed starburst and three stars with no extra impact streaks.',
      params: { sparks: 0, ringWidth: 0.85 },
      parts: { sparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
