import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { thoughtCloud } from '../../shapes/arcane-mind-read-thought-bubbles.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'bubbleCount'
  | 'popSpread'
  | 'fadeSpeed'
  | 'liftHeight'
  | 'bubbleSize'
  | 'shimmerCount'
  | 'wobble'
  | 'iridescence';

const UP = Math.PI / 2;
// Crisp one-shot choreography in seconds: three staggered thought puffs lift, swell and pop cleanly.
const DUR = 1.38;
// Queue head height where thought puffs lift off.
const HEAD_Y = -0.78;
// Extra quad margin for soft pop rings so their outer bloom never clips against quad edges.
const RING_ROOM = 1.25;

interface BubbleSpec {
  readonly xFrac: number;
  readonly yOff: number;
  readonly startFrac: number;
  readonly lifeFrac: number;
  readonly scale: number;
  readonly liftMul: number;
  readonly phaseOff: number;
}

// Three staggered thought puffs lifting from heads in the queue in a musical pop-pop-pop cascade.
const MAIN_BUBBLES: readonly BubbleSpec[] = [
  { xFrac: -0.78, yOff: -0.06, startFrac: 0.0, lifeFrac: 0.64, scale: 0.84, liftMul: 0.88, phaseOff: 2.1 },
  { xFrac: 0.04, yOff: 0.1, startFrac: 0.08, lifeFrac: 0.66, scale: 1.04, liftMul: 1.02, phaseOff: 0.0 },
  { xFrac: 0.8, yOff: -0.02, startFrac: 0.18, lifeFrac: 0.62, scale: 0.88, liftMul: 0.94, phaseOff: 4.2 },
];

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const spread = fx.p.popSpread;
  const pace = fx.p.fadeSpeed;
  const lift = fx.p.liftHeight;
  const bSize = fx.p.bubbleSize;
  const wob = calm ? 0 : fx.p.wobble;
  const sheen = fx.p.iridescence;
  const k = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;

  const hot: Role = onLight ? 'accent' : 'core';
  const puffPaint: readonly Role[] = onLight ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];
  const shimmerPaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent'];
  const wispPaint: readonly Role[] = ['secondary', 'accent'];

  // Scale active timeline cleanly with `fadeSpeed` (0.65..1.6) while always ending cleanly before DUR.
  const timeScale = Math.min(1.12, 0.84 / pace + 0.14);
  const phase0 = fx.rand.next() * Math.PI * 2;
  const jitterX = (fx.rand.next() - 0.5) * 0.18;

  // ---- 1. Soft psychic mind-read glow behind the lifting thought puffs (soft themes only) ----
  if (soft) {
    fx.shape(glow, {
      name: 'aura', dur: Math.min(DUR * 0.9, 1.18 * timeScale),
      pos: [0, HEAD_Y + 0.5 * lift],
      size: [1.15 * spread + 0.5 * bSize, 0.85 * lift + 0.6 * bSize],
      color: 'accent', color2: hot, glow: 0.85,
      alpha: keys([0, 0], [0.16, 0.22 + 0.06 * sheen], [0.68, 0.15], [1, 0]),
      p: { power: 1.9 },
    });
  }

  // ---- 2. Main scalloped soap-film thought bubbles lifting & popping ----
  for (let i = 0; i < MAIN_BUBBLES.length; i++) {
    const b = MAIN_BUBBLES[i]!;
    const at = Math.min(0.38, b.startFrac * DUR * timeScale);
    const dur = Math.min(DUR - 0.24 - at, b.lifeFrac * DUR * timeScale);
    const bx = b.xFrac * spread * 0.9 + (i === 1 ? jitterX : -jitterX * 0.5);
    const by0 = HEAD_Y + b.yOff + 0.28 * bSize;
    const rise = lift * b.liftMul;
    const quad = 0.86 * bSize * b.scale;
    const popAt = at + dur * 0.74;
    const popX = bx + (wob > 0 ? Math.sin(0.76 * 5.0 + b.phaseOff + phase0) * 0.13 * wob : 0);
    const popY = by0 + rise * ease.outCubic(0.76) + 0.16 * quad;

    fx.shape(thoughtCloud, {
      name: 'bubbles', at, dur,
      pos: (u) => {
        const sx = wob > 0 ? Math.sin(u * 5.0 + b.phaseOff + phase0) * 0.13 * wob : 0;
        return [bx + sx, by0 + rise * ease.outCubic(clamp01(u / 0.84))];
      },
      size: (u) => {
        const enter = 0.28 + 0.72 * ease.outBack(clamp01(u / 0.22));
        const swell = 1 + 0.14 * ease.inOut(clamp01((u - 0.64) / 0.22));
        const popLeave = flat && u > 0.92 ? 0 : 1;
        return quad * enter * swell * popLeave;
      },
      rot: (u) => (wob > 0 ? Math.sin(u * 4.2 + b.phaseOff + phase0) * 0.1 * wob : 0),
      color: 'primary', color2: 'secondary', color3: hot,
      glow: soft ? 0.68 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.1, 1], [0.8, 1], [0.97, 0], [1, 0]),
      p: {
        sheen,
        wobble: (u) => u * 6.0 + b.phaseOff + phase0,
        wobbleAmp: wob,
        pop: (u) => ease.inCubic(clamp01((u - 0.7) / 0.27)),
        bloom: soft ? 0.9 : 0,
      },
    });

    // ---- 3. Crisp soap-film pop ring snapping open where each thought bubble bursts ----
    const ringDur = Math.min(DUR - 0.14 - popAt, 0.28 * Math.max(0.72, timeScale));
    const ringSize = 0.78 * bSize * b.scale;
    const flatW = Math.max(0.085 * chunk, pix ? 0.11 / Math.max(ringSize, 0.35) : 0);
    if (flat) {
      fx.shape(solidRing, {
        name: 'popRings', at: popAt, dur: ringDur, pos: [popX, popY],
        size: ringSize, color: 'accent', color2: 'primary', glow: 0,
        p: { radius: ramp(0.28, 0.92, ease.outCubic), width: ramp(flatW, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'popRings', at: popAt, dur: ringDur, pos: [popX, popY],
        size: ringSize * RING_ROOM, color: 'accent', color2: hot, glow: 1,
        alpha: keys([0, 0], [0.14, 0.95], [0.72, 0], [1, 0]),
        p: {
          radius: ramp(0.26 / RING_ROOM, 0.9 / RING_ROOM, ease.outCubic),
          width: ramp(0.15 / RING_ROOM, 0.04 / RING_ROOM, ease.out),
          bloom: 0.82,
        },
      });
    }

    // ---- 4. Tiny shimmer burst spraying out of each popped soap-film bubble ----
    const perPop = Math.round((fx.p.shimmerCount / MAIN_BUBBLES.length) * k);
    if (perPop > 0) {
      const shimmerLifeMax = Math.min(0.28, Math.max(0.16, DUR - 0.16 - popAt));
      const starBoost = soft ? 1.25 : 1;
      fx.sprites({
        name: 'shimmer', at: popAt, sprite: 'flare', count: perPop, emit: 0.03,
        life: [shimmerLifeMax * 0.55, shimmerLifeMax],
        from: { shape: 'ring', r: 0.3 * bSize * b.scale, at: [popX, popY] },
        speed: [1.6 * bSize, 3.0 * bSize], gravity: 3.4, drag: 3.2,
        size: [0.075 * starBoost * Math.sqrt(bSize), 0.125 * starBoost * Math.sqrt(bSize)],
        sizeOver: pix ? keys([0, 0.6], [0.22, 1], [0.72, 0.7], [1, 0]) : keys([0, 0.45], [0.18, 1], [1, 0]),
        rot: [-0.4, 0.4], spin: calm ? 0 : [-4, 4],
        alpha: pix ? 1 : 0.98, alphaOver: pix ? undefined : fade(0.05, 0.4),
        color: shimmerPaint, glow: soft ? 1 : 0,
      });
    }
  }

  // ---- 5. Auxiliary small soap-film thought puffs lifting from the crowd ----
  const auxCount = Math.round(fx.p.bubbleCount * k);
  const auxEmit = Math.min(0.45, 0.4 * timeScale);
  const auxLifeMax = Math.min(0.68, Math.max(0.4, DUR - 0.16 - auxEmit));
  fx.sprites({
    name: 'puffs', at: 0.02, sprite: 'puff', count: auxCount, emit: auxEmit,
    life: [auxLifeMax * 0.58, auxLifeMax],
    from: { shape: 'box', w: spread * 1.65, h: 0.36, at: [0, HEAD_Y + 0.06] },
    dir: UP, spread: 0.42, speed: [0.55 * lift, 1.1 * lift],
    gravity: -2.4 * lift, drag: 1.0,
    wobble: wob > 0 ? { amp: 0.17 * wob, freq: 1.75 } : undefined,
    size: [0.095 * bSize, 0.165 * bSize],
    sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.8, 1.1], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.85, 1.2], [1, 0]),
    alpha: pix ? 1 : 0.88, alphaOver: pix ? undefined : fade(0.1, 0.32),
    color: puffPaint, glow: soft ? 0.78 : 0,
  });

  // ---- 6. Rising trailing psychic wisps / thought beads ----
  const wispCount = Math.max(6, Math.round(0.65 * fx.p.bubbleCount * k));
  fx.sprites({
    name: 'wisps', at: 0.02, sprite: 'mote', count: wispCount, emit: auxEmit * 0.85,
    life: [auxLifeMax * 0.48, auxLifeMax * 0.82],
    from: { shape: 'box', w: spread * 1.45, h: 0.26, at: [0, HEAD_Y - 0.08] },
    dir: UP, spread: 0.36, speed: [0.65 * lift, 1.25 * lift],
    gravity: -1.9 * lift, drag: 0.95,
    wobble: wob > 0 ? { amp: 0.15 * wob, freq: 2.0 } : undefined,
    size: [0.055, 0.095],
    sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.78, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [1, 0]),
    alpha: pix ? 1 : 0.9, alphaOver: pix ? undefined : fade(0.08, 0.38),
    color: wispPaint, glow: soft ? 0.82 : 0,
  });

  // ---- 7. Light, gentle feel and timed pop-shimmer sounds ----
  fx.light({
    name: 'light', dur: Math.min(DUR * 0.88, 1.12 * timeScale),
    pos: [0, HEAD_Y + 0.72 * lift], color: 'primary',
    intensity: keys([0, 0], [0.18, 0.9], [0.74, 0.6], [1, 0]),
    radius: 2.8 * bSize + spread,
  });
  fx.feel({ shake: 0.04, zoom: 0.012 });
  fx.sound('rise', { at: 0.02, volume: 0.4 });
  fx.sound('pop', { at: Math.min(0.85, 0.66 * DUR * timeScale * 0.74), volume: 0.55 });
  fx.sound('sparkle', { at: Math.min(0.95, 0.66 * DUR * timeScale * 0.74 + 0.06), volume: 0.48 });
}

export default defineEffect({
  id: 'arcane.mind-read-thought-bubbles',
  title: 'Mind Read Thought Bubbles',
  category: 'arcane',
  kind: 'bubbles',
  objects: [],
  source: 'mind-read-thought-bubbles/bakery-queue-thought-pop',
  use: 'Pale soap-film thought bubbles lift from heads in a crowd, drift upward and burst in a tiny shimmer. Play it above a character or NPC group for mind-reading, telepathy or overheard thoughts.',
  find: {
    en: [
      'thought bubbles', 'mind read', 'telepathy', 'soap bubbles', 'thought pop', 'psychic',
      'overheard thoughts', 'daydream', 'mind reading', 'crowd thoughts', 'bubble pop',
    ],
    zh: ['读心术', '思维泡泡', '气泡', '心灵感应', '想法', '幻想', '泡泡破裂'],
  },
  events: ['spell.cast', 'enemy.alert', 'ui.select'],
  timing: 'once',
  duration: DUR,
  attack: 0.14,
  extent: 2.35,
  center: [0, 0.25],
  extentMax: 3.4,
  elemental: true,
  params: {
    bubbleCount: { default: 18, min: 4, max: 44, about: 'Small auxiliary soap-film thought puffs lifting alongside the main bubbles.' },
    popSpread: { default: 1.15, min: 0.55, max: 2, about: 'Horizontal width across which the thought bubbles lift and pop, in units.' },
    fadeSpeed: { default: 1, min: 0.65, max: 1.6, about: 'How briskly each thought bubble swells, pops and clears away.' },
    liftHeight: { default: 1.2, min: 0.5, max: 1.9, about: 'How high the thought bubbles drift before popping, in units.' },
    bubbleSize: { default: 1, min: 0.6, max: 1.55, about: 'Size of the main scalloped thought bubbles and pop rings.' },
    shimmerCount: { default: 26, min: 0, max: 60, about: 'Shimmering soap-film sparkles bursting out when the bubbles pop; 0 for none.' },
    wobble: { default: 1, min: 0, max: 2, about: 'Gentle sideways drift and jelly wobble of the rising thought bubbles; 0 rises straight.' },
    iridescence: { default: 1, min: 0.25, max: 2, about: 'Strength of the soap-film rim sheen and glossy crescent highlight on each bubble.' },
  },
  variants: {
    daydreamPastel: {
      about: 'Soft pastel-pink and lavender daydream bubbles drifting high and slow with rich soap-film iridescence.',
      colors: ['#ff9be2', '#7c6bff', '#fff2a6'],
      params: { liftHeight: 1.6, fadeSpeed: 0.74, iridescence: 1.75, wobble: 1.5 },
    },
    crowdChatter: {
      about: 'A busy bakery queue of many small, rapid thought pops scattered across a wide crowd.',
      colors: ['#8ce8ff', '#3a78c4', '#ffffff'],
      params: { bubbleCount: 40, popSpread: 1.85, fadeSpeed: 1.45, bubbleSize: 0.78 },
    },
    eurekaFlash: {
      about: 'A bright golden revelation puff with oversized bubbles, straight rise and a shower of pop sparkles.',
      colors: ['#ffd94a', '#d96b18', '#fff8c4'],
      glow: 1.3,
      params: { bubbleSize: 1.4, shimmerCount: 54, wobble: 0.2, popSpread: 0.7 },
    },
    whisperEcho: {
      about: 'A quiet, compact teal murmur with gentle bubbles and no bursting sparkles.',
      colors: ['#52e3c2', '#1d6b73', '#d4fff5'],
      speed: 0.82,
      params: { bubbleCount: 8, shimmerCount: 0, bubbleSize: 0.85, liftHeight: 0.85 },
    },
    telepathySurge: {
      about: 'A brisk violet-magenta psychic scan snapping open wide with glowing rings and rapid pops.',
      colors: ['#d44dff', '#5c14a6', '#ff8af5'],
      speed: 1.25,
      params: { fadeSpeed: 1.35, iridescence: 1.85, shimmerCount: 44, popSpread: 1.5 },
    },
    slowBubbleClouds: {
      about: 'Slow-rising clouds of pale pearly bubbles drifting lazily upward in soft billowing clusters.',
      colors: ['#9ee4ff', '#4389bd', '#e4f8ff'],
      speed: 0.52,
      glow: 0.8,
      density: 1.25,
      params: {
        bubbleCount: 42,
        popSpread: 1.65,
        fadeSpeed: 0.65,
        liftHeight: 1.75,
        bubbleSize: 1.38,
        shimmerCount: 0,
        wobble: 1.5,
        iridescence: 1.35,
      },
      parts: {
        popRings: { off: true },
        puffs: { off: true },
        wisps: { size: 2.3, speed: 0.78 },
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
