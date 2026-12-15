import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { achievementMedal } from '../../shapes/medal.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'medalSize' | 'stars' | 'starSpread' | 'ringSize' | 'twinkles' | 'emblem' | 'shineWidth' | 'labelSize';

const DURATION = 1.7;
const MEDAL_DUR = 1.62;
/** Disc radius inside its quad, leaving generous room for the golden halo so the quad never clips. */
const DISC = 0.78;
const ROOM = 1.24;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Scale of the round medal over MEDAL_DUR: pops 0 -> 1.15 -> 1 in 0.25 s, holds 1 s, then shrinks cleanly away. */
function medalScale(u: number, flat: boolean): number {
  const t = u * MEDAL_DUR;
  if (t < 0.15) return 0.06 + 1.09 * ease.outCubic(t / 0.15);
  if (t < 0.25) return 1.15 - 0.15 * ease.inOut((t - 0.15) / 0.1);
  if (t < 1.25) return 1;
  const e = Math.min(1, (t - 1.25) / (MEDAL_DUR - 1.25));
  if (flat) {
    if (e < 0.16) return 1 + 0.06 * ease.out(e / 0.16);
    return Math.max(0, 1.06 * (1 - ease.in(Math.min(1, (e - 0.16) / 0.76))));
  }
  return 1 - 0.65 * ease.in(e);
}

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.medalSize;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Keep highlights lighter than gold; over light backdrops neon's core turns dark ink, so gold carries the stars.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const quad = R / DISC;
  const coloured = fx.recoloured('medal');
  const gleam: Role = fx.recoloured('ring') ? 'secondary' : 'gold';

  // ---- 1. Warm golden halo blooming behind the medal (soft themes only, part: 'glow')
  if (soft) {
    fx.shape(glow, {
      name: 'glow', dur: MEDAL_DUR, size: (u) => R * (1.85 + 0.35 * Math.sin(u * Math.PI)) * Math.min(1.15, medalScale(u, false)),
      color: 'gold', color2: hot, glow: 0.95,
      alpha: keys([0, 0], [0.09, 0.72], [0.22, 0.44], [0.76, 0.36], [1, 0]),
      p: { power: 1.75 },
    });
  }

  // ---- 2. Ring of light popping out from behind the medal (part: 'ring')
  // Vary how far the ring clears the edge, keeping room for the medal's
  // opening overshoot before the ring thins away.
  const ringQuad = R * (1 + 0.72 * fx.p.ringSize) * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', at: 0.04, dur: 0.42, size: ringQuad, color: gleam, color2: fx.recoloured('ring') ? 'accent' : hot, glow: 0,
      p: { radius: ramp(0.32 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: 0.04, dur: 0.44, size: ringQuad, color: gleam, color2: fx.recoloured('ring') ? 'accent' : hot, glow: 0.9,
      alpha: keys([0, 0], [0.12, 0.92], [1, 0]),
      p: { radius: ramp(0.3 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.15 / ROOM, 0.025 / ROOM, ease.out), bloom: 0.85 },
    });
  }

  // ---- 3. Burst of small stars popping out from behind the medal (part: 'stars')
  // Real gentle gravity so Styling.gravity and Styling.wind act naturally on the star burst.
  const sp = fx.p.starSpread * Math.sqrt(chunk);
  fx.sprites({
    name: 'stars', sprite: 'star', at: 0.06, count: fx.p.stars * n, emit: 0.05, life: [0.42, 0.68],
    from: { shape: 'ring', r: R * 0.82 },
    speed: calm ? [1.6 * sp, 3.0 * sp] : [3.2 * sp, 5.6 * sp], drag: 3.7, gravity: 1.5,
    size: [0.14, 0.24], sizeOver: bump(0.24), rot: [0, TAU], spin: calm ? 0 : [-6, 6],
    alphaOver: fade(0.06, 0.36), color: fx.recoloured('stars') ? ['accent', 'secondary', 'primary'] : [hot, 'gold', 'gold'], glow: 0.95,
  });

  // ---- 4. The gleaming round gold medal with embossed star/crest and diagonal shine sweep (part: 'medal')
  fx.shape(achievementMedal, {
    name: 'medal', dur: MEDAL_DUR,
    size: (u) => quad * medalScale(u, flat),
    color: coloured ? 'primary' : 'gold', color2: coloured ? 'accent' : 'core', color3: 'secondary',
    glow: soft ? 0.32 : 0,
    alpha: flat ? 1 : keys([0, 0.4], [0.05, 1], [0.77, 1], [0.98, 0]),
    p: {
      radius: DISC,
      tinted: coloured ? 1 : 0,
      shine: (u) => {
        const t = u * MEDAL_DUR;
        // Diagonal metallic sheen sweeps across the medal face from 0.24 s to 0.74 s.
        if (t < 0.22) return -1.75;
        if (t > 0.76) return 1.75;
        return -1.75 + 3.5 * ease.inOut((t - 0.22) / 0.54);
      },
      shineWidth: fx.p.shineWidth,
      emblem: Math.round(fx.p.emblem),
      glint: (u) => {
        const t = u * MEDAL_DUR;
        return t > 0.25 && t < 1.25 ? 0.5 - 0.5 * Math.cos(((t - 0.25) / 1) * TAU) : 0;
      },
      solid: flat ? 1 : 0,
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 5. Bright twinkles circling evenly around the medal during its 1 s hold (part: 'twinkles')
  const twinkleCount = fx.p.twinkles * k;
  if (twinkleCount > 0) {
    fx.sprites({
      name: 'twinkles', sprite: 'flare', at: 0.18, count: twinkleCount, emit: 0.74, life: [0.44, 0.64],
      from: { shape: 'ring', r: R * 1.3 }, speed: 0, orbit: calm ? 0 : [1.15, 1.8],
      size: pixel ? [0.12, 0.16] : [0.17, 0.26], sizeOver: bump(0.42), alphaOver: bump(0.42),
      spin: calm ? 0 : [-2.4, 2.4], color: fx.recoloured('twinkles') ? ['accent', 'secondary'] : [hot, 'gold'], glow: 1,
    });
  }

  // ---- 6. Achievement label sitting neatly beneath the medal (part: 'label')
  const labelDur = 1.48;
  // Approximate glyph advances in cap heights so long award names fit beneath the disc.
  let advances = 0;
  for (const letter of fx.label) advances += (letter.codePointAt(0) ?? 0) > 255 ? 1.44 : 0.93;
  const labelHeight = Math.min(fx.p.labelSize, 3.85 / Math.max(1, advances));
  const labelScale = flat
    ? keys([0, 0.1], [0.12, 1.08], [0.2, 1], [0.78, 1], [0.92, 0.28], [0.925, 0])
    : keys([0, 0.1], [0.12, 1.08], [0.2, 1], [0.78, 1], [1, 0.7]);
  fx.text({
    name: 'label', at: 0.1, dur: labelDur,
    size: (u) => labelHeight * labelScale(u),
    color: fx.recoloured('label') ? 'secondary' : 'gold',
    pos: (u) => [0, -R * 1.12 - 0.6 * labelHeight - 0.18 * (1 - ease.outCubic(Math.min(1, u / 0.14)))],
    alpha: flat ? fade(0.04, 0) : keys([0, 0], [0.1, 1], [0.78, 1], [1, 0]),
  });

  // ---- 7. Warm golden light around the medal (part: 'light')
  fx.light({
    name: 'light', dur: MEDAL_DUR, color: 'gold',
    intensity: keys([0, 0], [0.1, 1.6], [0.28, 1.1], [0.77, 0.9], [1, 0]),
    radius: R * 3.8,
  });

  // ---- Ceremonial sound & subtle pop feel
  fx.sound('coin', { volume: 0.58, pitch: 0.95 });
  fx.sound('sparkle', { at: 0.24, volume: 0.72, pitch: 1.15 });
  fx.sound('pop', { at: 1.28, volume: 0.34, pitch: 1.2 });
  if (!calm) {
    fx.feel({ at: 0.08, shake: 0.07, zoom: 0.025 });
  }
}

export default defineEffect({
  id: 'reward.achievement',
  title: 'Achievement unlocked',
  category: 'reward',
  use: 'An achievement, milestone or trophy is earned: a gold medal pops in with a diagonal shine sweep, star burst and circling twinkles, with the label beneath it. Pass the award title or points as text.',
  find: {
    en: ['achievement', 'trophy', 'medal', 'badge', 'award', 'milestone', 'unlock achievement', 'gold medal', 'reward'],
    zh: ['成就', '成就解锁', '奖章', '奖杯', '勋章', '荣誉', '奖励'],
  },
  events: ['achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // The label sits beneath the medal, so framing shifts slightly downward to keep medal, ring and label balanced.
  center: [0, -0.16],
  // At medalSize 1.65, ringSize 1.7 and starSpread 1.7 together, the outer ring and burst stars stay within 6.0 units.
  extentMax: 6.0,
  needs: ['text'],
  params: {
    medalSize: { default: 0.95, min: 0.5, max: 1.65, about: 'Radius of the round gold medal in units.' },
    stars: { default: 14, min: 4, max: 32, about: 'Number of small stars bursting out from behind the medal.' },
    starSpread: { default: 1, min: 0.5, max: 1.7, about: 'How far the burst of stars pops outward behind the medal.' },
    ringSize: { default: 1, min: 0.6, max: 1.7, about: 'How far the ring of light expands beyond the medal rim.' },
    twinkles: { default: 7, min: 0, max: 16, about: 'Number of bright twinkles circling the medal while it holds. Use 0 for none.' },
    emblem: { default: 1, min: 0, max: 2, about: 'Embossed medal face: 0 is a plain bevelled medallion, 1 a five-point star, 2 an eight-point crest.' },
    shineWidth: { default: 1, min: 0.4, max: 2, about: 'Width and boldness of the diagonal metallic shine sweeping across the face.' },
    labelSize: { default: 0.52, min: 0.25, max: 0.95, about: 'Height of the label beneath the medal, in units.' },
  },
  variants: {
    platinum: {
      about: 'A gleaming silver-platinum trophy medal with an eight-point crest, cool star burst and dense circling twinkles.',
      colors: ['#d6ecff', '#5c7ea8', '#ffffff'],
      pitch: 1.2,
      params: { emblem: 2, twinkles: 14, stars: 22, shineWidth: 1.5 },
    },
    bronze: {
      about: 'A modest copper-bronze badge: compact medal, clean bevelled face, fewer stars and a softer chime.',
      colors: ['#d47d3a', '#733512', '#ffdcb8'],
      volume: 0.7,
      pitch: 0.85,
      params: { medalSize: 0.72, emblem: 0, stars: 7, twinkles: 3, ringSize: 0.75 },
    },
    grandTrophy: {
      about: 'A grand milestone award: oversized radiant gold crest with a wide ring, huge star burst and bold label.',
      colors: ['#ffd43b', '#c46200', '#fff8cc'],
      shake: 1.8,
      zoom: 1.8,
      params: { medalSize: 1.45, emblem: 2, stars: 30, starSpread: 1.5, ringSize: 1.5, twinkles: 14, labelSize: 0.8 },
    },
    emerald: {
      about: 'A verdant emerald mastery badge with diamond sparkles and a broad diagonal gleam.',
      colors: ['#3ef08a', '#0c7848', '#e6fff0'],
      shapes: { flare: 'diamond' },
      params: { stars: 18, shineWidth: 1.7, twinkles: 11 },
    },
    minimal: {
      about: 'A clean medal pop with no text label or background glow, for HUDs that draw their own toast text.',
      parts: { label: { off: true }, glow: { off: true } },
      volume: 0.65,
      shake: 0,
      params: { stars: 8, twinkles: 4, ringSize: 0.85 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
