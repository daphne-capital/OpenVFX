import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role, SpritesSpec } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { cleanseBand, cleanseStar } from '../../shapes/cleanse.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'sweepTime' | 'darkMotes' | 'height' | 'width' | 'bandThickness' | 'throw' | 'shimmer' | 'sparkleSize';

const UP = Math.PI / 2;
const DURATION = 0.9;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion versions. `calm` slows outward fling, drops spin and removes shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const sweepTime = fx.p.sweepTime;
  const H = fx.p.height;
  const W = fx.p.width;
  const T = fx.p.throw;
  const S = fx.p.sparkleSize;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;

  // Over a light backdrop some themes flip core to deep ink; keep the purifying highlight clean and bright.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const bandHot = fx.recoloured('sweepBand') ? 'accent' : hot;
  const headHot = fx.recoloured('headSparkle') ? 'accent' : hot;
  const rim = fx.recoloured('floorRing') ? 'secondary' : 'primary';
  const sweepY = (u: number): number => H * ease.inOut(clamp01(u));

  // Keep every trailing particle and the head sparkle finishing cleanly before DURATION even at max sweepTime.
  const trailLifeMax = Math.max(0.24, Math.min(0.42, 0.85 - sweepTime));
  const trailLifeMin = Math.max(0.16, trailLifeMax * 0.62);

  // ---- 1. Brief purifying floor ripple launching the sweep at the character's feet.
  const ringDur = Math.min(0.26, sweepTime * 0.65);
  if (flat) {
    fx.shape(solidRing, {
      name: 'floorRing', space: 'ground', dur: ringDur, size: 1.05 * W, color: rim, color2: hot, glow: 0,
      p: { radius: ramp(0.22, 0.88, ease.outCubic), width: ramp(0.12, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'floorRing', space: 'ground', dur: ringDur, size: 1.12 * W, color: rim, color2: hot, glow: 0.85,
      alpha: keys([0, 0.15], [0.22, 0.78], [1, 0]),
      p: { radius: ramp(0.2, 0.86, ease.outCubic), width: ramp(0.13, 0.025, ease.out) },
    });
  }

  // ---- 2. Signature knocked-off debuff impurities: small dark motes & wisps in the `dark` and `bad` roles
  // knocked briskly outward left and right at the exact height of the rising band, spinning outward and dissolving.
  const darkCount = fx.p.darkMotes * k;
  const wispCount = Math.max(2, Math.round(darkCount * 0.36));
  const speckCount = Math.max(4, Math.round(darkCount * 0.64));
  // Emit from short sections of the sweep. Movement after birth belongs to the particle system.
  const shed = (spec: SpritesSpec, lag = 1): void => {
    const count = Math.max(1, Math.round(spec.count ?? 1));
    const steps = Math.min(8, count);
    const from = spec.from;
    if (from?.shape !== 'box') return;
    const emit = (spec.emit ?? 0) / steps;
    for (let i = 0; i < steps; i++) {
      const at = (spec.at ?? 0) + i * emit;
      fx.sprites({
        ...spec, at, emit,
        count: Math.round(count * (i + 1) / steps) - Math.round(count * i / steps),
        from: { ...from, at: [0, sweepY((at + emit * 0.5) / sweepTime) * lag] },
      });
    }
  };

  const shadow = fx.recoloured('darkMotes') ? 'secondary' : 'dark';

  // Dark curse wisps curling and spinning off the torso as the purifying band washes past.
  shed({
    name: 'darkMotes', at: 0.01, sprite: 'puff', count: wispCount, emit: sweepTime * 0.92,
    life: [trailLifeMin, trailLifeMax],
    from: { shape: 'box', w: 0.94 * W, h: 0.09, at: [0, 0] },
    speed: calm ? [1.2 * T, 2.2 * T] : [2.4 * T, 4.5 * T], drag: 2.9, gravity: 1.8,
    wobble: calm ? undefined : { amp: 0.16 * T, freq: 3.4 },
    size: flat ? [0.095, 0.155] : [0.16, 0.26], rot: [0, TAU], spin: calm ? 0 : [-10, 10],
    sizeOver: keys([0, 0.45], [0.18, 1], [0.68, 0.85], [1, 0]),
    alpha: soft ? 0.85 : 0.96, alphaOver: fade(0.05, 0.45),
    color: ['bad', shadow, shadow], glow: soft ? 0.24 : 0,
  });

  // Sharp dark & bad motes knocked outward off the body, spinning briskly as they dissolve.
  shed({
    name: 'darkMotes', at: 0, sprite: 'shard', count: speckCount, emit: sweepTime * 0.94,
    life: [trailLifeMin, trailLifeMax],
    from: { shape: 'box', w: 0.96 * W, h: 0.08, at: [0, 0] },
    speed: calm ? [1.5 * T, 2.8 * T] : [3.0 * T, 5.8 * T], drag: 2.8, gravity: 2.2,
    wobble: calm ? undefined : { amp: 0.15 * T, freq: 3.8 },
    size: [0.082, 0.145], aspect: [1.15, 2.1], rot: [0, TAU], spin: calm ? 0 : [-16, 16],
    sizeOver: keys([0, 0.4], [0.15, 1], [0.68, 0.82], [1, 0]),
    alphaOver: fade(0.04, 0.45),
    color: ['bad', 'bad', shadow], glow: soft ? 0.35 : 0,
  });

  // ---- 3. Clean shimmer of light motes rising behind the purifying band.
  shed({
    name: 'shimmer', at: 0.04, sprite: 'mote', count: Math.round(fx.p.shimmer * 0.72 * k), emit: sweepTime * 0.9,
    life: [trailLifeMin, trailLifeMax],
    from: { shape: 'box', w: 0.95 * W, h: 0.16, at: [0, 0] },
    dir: UP, spread: 0.28, speed: [0.55, 1.3], gravity: -1.55, drag: 1.5,
    wobble: calm ? undefined : { amp: 0.09, freq: 2.2 },
    size: [0.064, 0.115], sizeOver: keys([0, 0.25], [0.18, 1], [0.74, 0.85], [1, 0]),
    alphaOver: fade(0.08, 0.4),
    color: fx.recoloured('shimmer') ? ['accent', 'primary', 'secondary'] : [hot, 'primary', 'good'], glow: soft ? 1 : 0.25,
  }, 0.86);
  shed({
    name: 'shimmer', at: 0.06, sprite: 'flare', count: Math.max(3, Math.round(fx.p.shimmer * 0.32 * k)), emit: sweepTime * 0.88,
    life: [trailLifeMin, trailLifeMax],
    from: { shape: 'box', w: 0.86 * W, h: 0.14, at: [0, 0] },
    dir: UP, spread: 0.22, speed: [0.65, 1.4], gravity: -1.7, drag: 1.4,
    size: [0.09, 0.15], spin: calm ? 0 : [-4, 4],
    sizeOver: keys([0, 0.2], [0.24, 1], [0.72, 0.85], [1, 0]),
    alphaOver: fade(0.08, 0.4),
    color: [fx.recoloured('shimmer') ? 'accent' : hot, 'primary'], glow: soft ? 1 : 0.2,
  }, 0.82);

  // ---- 4. The bright band of purifying light sweeping up the body from feet (y = 0) to head (y = H).
  const bandW = 1.24 * W;
  const bandH = (0.58 + 0.36 * fx.p.bandThickness) * Math.sqrt(W);
  if (soft) {
    fx.shape(glow, {
      name: 'sweepBand', dur: sweepTime, pos: (u) => [0, sweepY(u)],
      size: [bandW * 1.15, bandH * 1.1], color: fx.recoloured('sweepBand') ? 'secondary' : 'primary',
      color2: bandHot, glow: 0.95,
      alpha: keys([0, 0.25], [0.14, 0.48], [0.82, 0.42], [1, 0]), p: { power: 1.7 },
    });
  }
  fx.shape(cleanseBand, {
    name: 'sweepBand', dur: sweepTime, pos: (u) => [0, sweepY(u)],
    size: [bandW, bandH], color: 'primary', color2: bandHot, color3: fx.recoloured('sweepBand') ? 'secondary' : 'good', glow: soft ? 0.9 : 0.1,
    alpha: flat ? 1 : keys([0, 0.55], [0.12, 1], [0.85, 1], [1, 0]),
    p: {
      open: keys([0, 0.35], [0.12, 1], [0.84, 1], [1, 0]),
      thick: 0.23 * fx.p.bandThickness * Math.sqrt(chunk),
      curve: 0.24,
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // ---- 5. Finishing chime sparkle popping crisply at the character's head (y = H).
  const headAt = Math.max(0.14, sweepTime - 0.03);
  const headDur = Math.max(0.24, Math.min(0.36, 0.86 - headAt));
  if (soft) {
    fx.shape(glow, {
      name: 'headSparkle', at: headAt, dur: headDur * 0.78, pos: [0, H], size: 0.72 * S,
      color: fx.recoloured('headSparkle') ? 'secondary' : 'primary', color2: headHot, glow: 1, alpha: keys([0, 0], [0.22, 0.78], [1, 0]), p: { power: 1.5 },
    });
  }
  fx.shape(cleanseStar, {
    name: 'headSparkle', at: headAt, dur: headDur, pos: [0, H],
    size: (u) => 0.72 * S * keys([0, 0.05], [0.22, 1.12], [0.46, 0.96], [0.82, 0.5], [1, 0])(u),
    color: 'primary', color2: headHot, glow: soft ? 0.95 : 0.15,
    p: { radius: 0.66, sharp: 0.25, spin: calm ? 0 : ramp(-0.22, 0.35, ease.outCubic), solid: flat ? 1 : 0 },
  });
  fx.sprites({
    name: 'headSparkle', at: headAt + 0.02, sprite: 'flare', count: Math.max(3, Math.round(6 * k)), emit: 0.04,
    life: [headDur * 0.55, headDur * 0.9], from: { shape: 'ring', r: 0.15 * S, at: [0, H] },
    speed: calm ? [0.5 * S, 1.0 * S] : [1.0 * S, 2.2 * S], drag: 4.5, gravity: -0.4,
    size: [0.072 * S, 0.125 * S], spin: calm ? 0 : [-5, 5],
    sizeOver: keys([0, 0.4], [0.22, 1], [0.7, 0.85], [1, 0]), alphaOver: fall(0.45),
    color: [headHot, 'primary'], glow: soft ? 1 : 0.2,
  });

  // ---- 6. Light, soft chime sound & subtle feel.
  fx.light({
    name: 'light', dur: Math.min(0.84, sweepTime + 0.32), pos: [0, H * 0.55], color: 'primary',
    intensity: keys([0, 0.2], [0.45, 1.35], [0.72, 1.15], [1, 0]), radius: 2.8 * W + 1.2,
  });

  fx.sound('rise', { pitch: 1.15, volume: 0.6 });
  fx.sound('whoosh', { at: 0.04, pitch: 1.35, volume: 0.4 });
  fx.sound('sparkle', { at: headAt + 0.01, pitch: 1.25, volume: 0.78 });

  if (!calm) {
    fx.feel({ at: headAt, shake: 0.04, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'heal.cleanse',
  title: 'Cleanse',
  category: 'heal',
  use: 'Poisons, curses or other debuffs are washed off a character: play it at their feet when a bad status is removed.',
  find: {
    en: ['cleanse', 'dispel', 'purify', 'cure', 'antidote', 'remove debuff', 'debuff clear', 'status clear', 'wash off curse'],
    zh: ['净化', '驱散', '解毒', '解除异常', '清除减益', '洗净', '祛除诅咒'],
  },
  events: ['debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  // The sweep travels from the feet (y = 0) up to the head sparkle (y = 1.8), so the framing square sits at torso height.
  center: [0, 0.95],
  // At height 2.6, width 1.7, throw 1.8 and sparkleSize 2, the knocked-off specks and head star reach about 4.0 units from center.
  extentMax: 4.3,
  source: 'healing/venom-drawn-from-a-wound',
  params: {
    sweepTime: { default: 0.4, min: 0.2, max: 0.6, about: 'Seconds the purifying band of light takes to sweep from feet to head.' },
    darkMotes: { default: 24, min: 6, max: 48, about: 'Small dark motes and wisps knocked off the body as the band passes.' },
    height: { default: 1.8, min: 1.1, max: 2.6, about: 'Height of the sweep from feet to head in units; 1.8 fits a standing character.' },
    width: { default: 1, min: 0.6, max: 1.7, about: 'Width of the purifying band wrapping around the body in units.' },
    bandThickness: { default: 1, min: 0.45, max: 2, about: 'Thickness and wash depth of the rising band of light; 0.45 is a crisp ribbon, 2 a broad wash.' },
    throw: { default: 1, min: 0.4, max: 1.8, about: 'How briskly and far the knocked-off dark motes and wisps spin outward from the body.' },
    shimmer: { default: 18, min: 4, max: 40, about: 'Clean light motes rising behind the purifying band.' },
    sparkleSize: { default: 1, min: 0.4, max: 2, about: 'Size of the finishing chime star and glints popping at the head.' },
  },
  variants: {
    purify: {
      about: 'A radiant golden divine purification: a thick, unhurried wash of gold with lush shimmer and a grand head star.',
      colors: ['#ffe484', '#e89d28', '#ffffff'],
      params: { sweepTime: 0.5, bandThickness: 1.7, shimmer: 32, sparkleSize: 1.7 },
      pitch: 1.1,
    },
    antidote: {
      about: 'Herbal venom cure: crisp emerald-mint light washing off dense toxic wisps in a brisk upward sweep.',
      colors: ['#5cf29c', '#1c9e64', '#e6fff0'],
      parts: { darkMotes: { colors: { bad: '#a8e61d', secondary: '#273d14' } } },
      params: { sweepTime: 0.32, darkMotes: 38, throw: 1.4, shimmer: 24 },
    },
    exorcise: {
      about: 'Banishing a heavy curse: vivid violet-white light flinging a swarm of dark wisps wide with punchy impact feel.',
      colors: ['#c7a6ff', '#5d3fd3', '#ffffff'],
      parts: { darkMotes: { colors: { bad: '#ff2d6a', secondary: '#180a26' } } },
      params: { darkMotes: 44, throw: 1.6, width: 1.3, sparkleSize: 1.5 },
      shake: 1.8,
      pitch: 0.9,
    },
    waterWash: {
      about: 'Cool cleansing water: a brisk aqua wave lifting droplet motes with a gentle chime sparkle at the head.',
      colors: ['#4cd9ff', '#1b78d6', '#e6fbff'],
      shapes: { mote: 'drop' },
      params: { sweepTime: 0.35, bandThickness: 1.4, darkMotes: 16, shimmer: 28, sparkleSize: 0.7 },
      pitch: 1.2,
    },
    quickClear: {
      about: 'A fast, minimal debuff clear: a narrow rapid light sweep with no floor ring and few specks, for busy combat.',
      params: { sweepTime: 0.22, width: 0.75, bandThickness: 0.6, darkMotes: 12, shimmer: 8, sparkleSize: 0.75 },
      parts: { floorRing: { off: true } },
      volume: 0.7,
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
