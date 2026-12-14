import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { flameIcon } from '../../shapes/flame-icon.ts';

type Params = 'size' | 'height' | 'flicker' | 'lick' | 'width' | 'embers' | 'emberLift' | 'smoke';

const UP = Math.PI / 2;
// Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24), and exactly three
// 2/3 s (0.667 s) ember beats per period, so both the flame and the spitting embers loop without a seam.
const PERIOD = 2;
const EMBER_BEAT = PERIOD / 3;
// Snappy ignition pop-in before the standing loop takes over seamlessly.
const OPEN = 0.2;
// Release after stop(): the flame shrinks away first while a wisp of smoke curls up and clears before the end.
const RELEASE = 0.7;

/** Closing curve for the standing flame: a tiny pinch, then a brisk solid shrink to nothing by halfway through release. */
function closeFlame(e: number): number {
  if (e < 0.12) return 1 + 0.06 * ease.out(e / 0.12);
  const x = Math.min(1, (e - 0.12) / 0.42);
  return 1.06 * (1 - ease.in(x));
}

/** Both normal and reduced-motion versions share one builder so they stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const H = fx.p.height;
  const n = fx.intensity;
  const flicker = calm ? 0 : Math.round(fx.p.flicker);
  const lick = fx.p.lick;
  const width = fx.p.width;
  const emberCount = Math.round(fx.p.embers);
  const emberLift = fx.p.emberLift;
  const smokeCount = Math.round(fx.p.smoke);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Split width between the quad aspect and the shader width so the flame never approaches its quad border.
  const wSqrt = Math.sqrt(width);
  const quadW = S * 1.32 * wSqrt;
  const quadH = S * 1.48;
  const motion = calm ? 0 : 1;
  const baseP = { lick, width: wSqrt, motion, bloom: 1 };

  // Faint warm glow cushion sitting just under the flame on soft-light themes; flat themes keep to crisp shapes.
  const underY = H - 0.34 * S;
  const breathe = pulse(calm ? 1 : flicker);
  if (soft) {
    fx.shape(glow, {
      name: 'glow', loop: false, dur: OPEN, pos: [0, underY],
      size: [quadW * 1.38, S * 0.78], color: 'secondary', color2: 'primary', glow: 0.95,
      alpha: (u) => 0.44 * ease.out(u), p: { radius: 0.92, power: 1.9 },
    });
    fx.shape(glow, {
      name: 'glow', at: OPEN, pos: [0, underY],
      size: [quadW * 1.38, S * 0.78], color: 'secondary', color2: 'primary', glow: 0.95,
      alpha: (u) => 0.44 + (calm ? 0.05 : 0.14) * breathe(u), p: { radius: 0.92, power: 1.9 },
      close: { size: keys([0, 1], [0.55, 0.25], [0.75, 0]), alpha: keys([0, 1], [0.65, 0]) },
    });
  }

  // When the game supplies its own colours (including a three-colour list), paint the hot inner flame kernel with
  // `accent` so all three list colours read clearly across neon, toon and pixel; otherwise use `core` so un-recoloured
  // flat themes keep an authentic fire palette instead of their blue UI accent.
  const innerRole = fx.recoloured('flame') ? 'accent' : 'core';

  // Opening pop-in of the flame: grows solidly by size (no alpha ghosting in flat themes) and hands off phase and
  // angular rate cleanly into the standing loop at OPEN.
  const introPhase = (u: number): number => phase + (u - 1) * (OPEN / PERIOD) * flicker;
  const introScale = (u: number): number => 0.14 + 0.86 * ease.outBack(u);
  fx.shape(flameIcon, {
    name: 'flame', loop: false, dur: OPEN, pos: [0, H],
    size: [(u) => quadW * introScale(u), (u) => quadH * introScale(u)],
    color: 'primary', color2: innerRole, color3: 'secondary', glow: 0.72,
    p: { ...baseP, flicker: 0, phase: introPhase },
  });

  // Standing flickering flame icon: repeats seamlessly every PERIOD, shrinks shut cleanly on stop.
  fx.shape(flameIcon, {
    name: 'flame', at: OPEN, pos: [0, H],
    size: calm ? [(u) => quadW * (1 + 0.03 * breathe(u)), (u) => quadH * (1 + 0.04 * breathe(u))] : [quadW, quadH],
    color: 'primary', color2: innerRole, color3: 'secondary', glow: 0.72,
    p: { ...baseP, flicker, phase },
    close: { size: closeFlame },
  });

  // Spitting embers: every 2/3 s (0.667 s) beat, pops upward from the flame's licking tip on buoyant negative gravity
  // so Styling.gravity and Styling.wind act on them naturally. Uses spark (streak/triangle/square) so toon never reads
  // as bubbles; flat themes pop and leave cleanly by size only (no grey ghosts or pixel checkerboards).
  if (emberCount > 0) {
    const scaleS = Math.sqrt(S / 0.55);
    const lift = (calm ? 0.55 : 1) * emberLift * scaleS;
    const emberSz = scaleS / Math.pow(fx.look.chunk, 0.35);
    fx.sprites({
      name: 'embers', sprite: 'spark', at: OPEN * 0.5, dur: EMBER_BEAT,
      count: emberCount * n, emit: emberCount > 1 ? 0.16 : 0.02,
      life: [0.46, 0.58],
      from: { shape: 'box', w: 0.42 * S * width, h: 0.16 * S, at: [0, H + 0.52 * S] },
      dir: UP, spread: calm ? 0.25 : 0.62,
      speed: [0.72 * lift, 1.3 * lift], gravity: -2.4 * lift, drag: 1.9,
      size: [0.052 * emberSz, 0.08 * emberSz], aspect: pixel ? 1 : [1.35, 1.85],
      sizeOver: keys([0, 0.25], [0.16, 1], [0.72, 0.85], [1, 0]),
      alphaOver: flat ? 1 : fade(0.08, 0.32),
      wobble: calm ? undefined : { amp: 0.06, freq: 3.2 },
      color: ['core', 'primary', 'secondary'], glow: 1,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // Stop wisp of smoke: curls upward out of the shrinking flame on gentle buoyancy and clears before RELEASE ends.
  // Flat themes stay solid and shrink cleanly by size so toon has no grey smudge and pixel has no checkerboard.
  if (smokeCount > 0) {
    const smScale = Math.sqrt(S / 0.55);
    const puffBase = (0.145 * smScale) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'smoke', when: 'stop', sprite: 'puff', at: 0.02,
      count: smokeCount * n, emit: 0.14,
      life: [0.32, 0.42],
      from: { shape: 'disc', r: 0.16 * S, at: [0, H + 0.24 * S] },
      dir: UP, spread: 0.48,
      speed: [0.6 * smScale, 1.0 * smScale], gravity: -1.9 * smScale, drag: 1.5,
      size: [puffBase * 0.85, puffBase * 1.2],
      sizeOver: keys([0, 0.3], [0.22, 1], [0.76, 0.9], [1, 0]),
      rot: [0, 6.28], spin: calm ? 0 : [-1.2, 1.2],
      wobble: calm ? undefined : { amp: 0.07, freq: 2.5 },
      color: ['secondary', 'dark', 'dark', 'dark'],
      alpha: flat ? 1 : 0.72,
      alphaOver: flat ? 1 : fade(0.12, 0.42),
      glow: soft ? 0.28 : 0.04,
    });
  }

  // Warm flickering point light above the head for lit hosts.
  fx.light({
    name: 'light', pos: [0, H], color: 'primary', radius: 2.2 * S + 0.6,
    intensity: (u) => (0.65 + (calm ? 0.06 : 0.22) * breathe(u)) * Math.sqrt(n),
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // Ignition whoosh, soft looping crackle, and snuff-out pop on stop.
  fx.sound('whoosh', { volume: 0.35, pitch: 1.35 });
  fx.sound('rain', { loop: true, volume: 0.2, pitch: 1.8 });
  fx.sound('pop', { when: 'stop', volume: 0.35, pitch: 0.9 });
}

export default defineEffect({
  id: 'status.burn-icon',
  title: 'Burn icon',
  category: 'status',
  use: 'A compact overhead status marker showing a character is burning; place it on the character and stop it when the burn ends.',
  find: {
    en: ['burn icon', 'burning status', 'fire debuff', 'flame indicator', 'on fire icon', 'burn debuff', 'overhead flame', 'status burn'],
    zh: ['灼烧图标', '燃烧状态', '火焰标记', '持续灼烧', '头顶火焰', '着火状态'],
  },
  events: ['debuff.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.15,
  center: [0, 0.72],
  extentMax: 2.6,
  elemental: true,
  params: {
    size: { default: 0.55, min: 0.32, max: 1.05, about: 'Half-height of the flame icon in units; 0.55 is a compact sign above a character.' },
    height: { default: 0.5, min: 0, max: 1.4, about: 'How high above the origin the flame icon hovers, in units.' },
    flicker: { default: 2, min: 1, max: 4, about: 'Flicker cycles per 2 s loop; rounded to a whole number so the loop never jumps.' },
    lick: { default: 1, min: 0.25, max: 1.75, about: 'Height and liveliness of the side tongues and tip motion: 0.25 is a sleek teardrop, 1.75 a wild blaze.' },
    width: { default: 1, min: 0.65, max: 1.45, about: 'Width of the flame relative to its height: 0.65 is tall and narrow, 1.45 broad and squat.' },
    embers: { default: 1, min: 0, max: 5, about: 'Embers spat upward every 0.66 s beat; rounded to a whole number, 0 turns embers off.' },
    emberLift: { default: 1, min: 0.4, max: 1.8, about: 'How high and briskly spat embers pop above the flame.' },
    smoke: { default: 4, min: 0, max: 10, about: 'Smoke puffs curling up when the burn stops; rounded to a whole number, 0 leaves no smoke wisp.' },
  },
  variants: {
    wildfire: {
      about: 'A fierce roaring burn: hot orange-gold blaze with tall restless tongues and rapid ember sparks.',
      colors: ['#ff8811', '#d92600', '#fff08a'],
      params: { size: 0.78, flicker: 4, lick: 1.65, embers: 4, emberLift: 1.4 },
    },
    witchfire: {
      about: 'An eerie violet-magenta curse flame: tall, narrow and fast, spitting bright spectral embers.',
      colors: ['#c43dff', '#5c0fa8', '#ffe0ff'],
      params: { width: 0.72, lick: 1.35, flicker: 3, embers: 2, emberLift: 1.3 },
    },
    toxic: {
      about: 'An acidic green chemical burn: broad squat flame flickering slowly with low heavy embers.',
      colors: ['#8ef028', '#2c8a14', '#f4ff9c'],
      params: { width: 1.32, flicker: 1, lick: 0.65, embers: 2, emberLift: 0.55 },
    },
    smolder: {
      about: 'A small dying burn: a compact low-lick flame with no under-glow and a thicker wisp of smoke on stop.',
      params: { size: 0.38, flicker: 1, lick: 0.4, smoke: 9 },
      parts: { glow: { off: true } },
    },
    overhead: {
      about: 'A bold high-floating marker for tall characters or busy fights, hovering higher with no embers.',
      params: { height: 1.15, size: 0.72, width: 1.15, embers: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
