import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { praiseShimmer } from '../../shapes/praise-shimmer.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'rating' | 'rise' | 'wordSize' | 'bounce' | 'sparkles' | 'ring' | 'shimmer' | 'streaks';

const DURATION = 0.9;
const WORD_AT = 0;
const WORD_DUR = 0.88;
const SHIMMER_AT = 0.17;
const SHIMMER_DUR = 0.42;
const UP = Math.PI / 2;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Springy entry pop: 0 -> (1 + bounce) -> subtle dip -> 1, holds proud, then exits cleanly without ghosts. */
function wordScale(bounce: number, flat: boolean, calm: boolean): (u: number) => number {
  return (u) => {
    let s = 1;
    if (calm) {
      s = u < 0.15 ? 0.65 + 0.35 * ease.outCubic(u / 0.15) : 1;
    } else if (u < 0.14) {
      s = 0.12 + (0.88 + bounce) * ease.outCubic(u / 0.14);
    } else if (u < 0.27) {
      const k = (u - 0.14) / 0.13;
      const dip = bounce * 0.16;
      s = 1 + bounce - (bounce + dip) * ease.inOut(k);
    } else if (u < 0.36) {
      const k = (u - 0.27) / 0.09;
      const dip = bounce * 0.16;
      s = 1 - dip + dip * ease.out(k);
    }
    if (flat) {
      // Flat themes shrink cleanly over two stepped frames and vanish before the end, leaving zero checkerboard or speck.
      if (u >= 0.895) return 0;
      if (u > 0.68) return s * (1 - 0.64 * ease.in((u - 0.68) / 0.215));
      return s;
    }
    if (u > 0.72) return s * (1 - 0.08 * ease.in((u - 0.72) / 0.28));
    return s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const r = fx.p.rating;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const rise = calm ? fx.p.rise * 0.25 : fx.p.rise;

  // Rating tier selects stronger roles and richer celebratory accents:
  // 0..0.5 -> GOOD (good), 0.5..1.5 -> GREAT (primary + accent), 1.5..2 -> PERFECT (gold + accent).
  const mainRole: Role = r < 0.5 ? 'good' : r < 1.5 ? 'primary' : 'gold';
  const accentRole: Role = r < 0.5 ? 'primary' : 'accent';
  // Over a light background some themes darken `core` into an ink colour; keep highlights brighter than the body.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb[mainRole]) ? 'core' : mainRole;
  const defaultWord = r < 0.5 ? 'GOOD' : r < 1.5 ? 'GREAT' : 'PERFECT';
  const label = fx.label || defaultWord;

  // Continuous scaling with rating so every point in 0..2 feels distinct.
  const tierScale = 0.88 + 0.12 * r;
  const tierSparkles = 0.55 + 0.45 * r;
  const wordH = fx.p.wordSize * tierScale;
  const ringR = fx.p.ring * (0.86 + 0.14 * r);

  // Word vertical motion: gentle ease-out lift from the origin.
  const wordY = (u: number): number => rise * ease.outCubic(u);
  const wordUAt = (t: number): number => Math.max(0, Math.min(1, (t - WORD_AT) / WORD_DUR));

  // ---- 1. Opening judgement ring & soft backlight tracking the early lift of the word
  const ringDur = calm ? 0.42 : 0.34;
  const ringPos = (u: number): readonly [number, number] => [0, rise * 0.32 * ease.outCubic(u)];
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', dur: ringDur, pos: ringPos, size: ringR * 1.12, color: 'secondary', color2: mainRole, glow: 0,
      p: { radius: ramp(0.22, 0.88, ease.outCubic), width: ramp(0.16 + 0.04 * r, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', dur: ringDur, pos: ringPos, size: ringR * 1.15, color: mainRole, color2: 'secondary', glow: 0.85,
      alpha: fall(0.22, ease.out),
      p: { radius: ramp(0.22, 0.88, ease.outCubic), width: ramp(0.15 + 0.04 * r, 0.024, ease.out), bloom: 0.85 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'ring', at: 0.02, dur: 0.34, pos: (u) => [0, wordY(wordUAt(0.02 + u * 0.34))],
        size: [ringR * 0.95, ringR * 0.62], color: 'secondary', color2: mainRole, glow: 0.9,
        alpha: keys([0, 0], [0.18, 0.38 + 0.12 * r], [1, 0]), p: { power: 1.9 },
      });
    }
  }
  // Higher ratings add a celebratory outer echo ring a beat after the first.
  if (r >= 0.8 && !calm) {
    const echoStrength = Math.min(1, (r - 0.5) / 1.5);
    const echoPos = (u: number): readonly [number, number] => [0, rise * (0.14 + 0.24 * ease.outCubic(u))];
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: 0.09, dur: 0.28, pos: echoPos, size: ringR * 1.26, color: accentRole, color2: accentRole, glow: 0,
        p: { radius: ramp(0.42, 0.94, ease.outCubic), width: ramp(0.095 + 0.055 * echoStrength, 0, ease.in) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', at: 0.08, dur: 0.36, pos: echoPos, size: ringR * 1.26, color: accentRole, color2: accentRole, glow: 0.82,
        alpha: (u) => (0.62 + 0.32 * echoStrength) * fall(0.24, ease.out)(u),
        p: { radius: ramp(0.38, 0.94, ease.outCubic), width: ramp(0.115 + 0.03 * echoStrength, 0.026, ease.out), bloom: 0.72 },
      });
    }
  }

  // ---- 2. Balanced radial burst streaks flanking both sides of the word so rays never clump on one side
  const totalStreaks = calm ? Math.round(fx.p.streaks * 0.35 * k) : Math.round(fx.p.streaks * (0.7 + 0.3 * r) * k);
  const halfStreaks = Math.ceil(totalStreaks / 2);
  if (halfStreaks > 0) {
    const streakBase = {
      name: 'streaks', at: 0.02, sprite: 'spark' as const, life: calm ? ([0.22, 0.32] as const) : ([0.22, 0.38] as const),
      speed: calm ? ([0.6, 1.2] as const) : ([2.6 * ringR, 4.4 * ringR] as const),
      drag: calm ? 4.5 : 4.4, size: [0.055, 0.09] as const, aspect: [2.6, 4.4] as const, sizeOver: fall(0.22),
      alphaOver: fade(0.05, 0.35), color: [hot, accentRole, accentRole] as readonly Role[], glow: 0.95,
    };
    const arcR = ringR * 0.48;
    const arcAt = [0, rise * 0.2] as const;
    fx.sprites({ ...streakBase, count: halfStreaks, from: { shape: 'arc', r: arcR, a0: -1.1, a1: 1.1, at: arcAt } });
    fx.sprites({
      ...streakBase, count: Math.max(1, totalStreaks - halfStreaks),
      from: { shape: 'arc', r: arcR, a0: Math.PI - 1.1, a1: Math.PI + 1.1, at: arcAt },
    });
  }

  // ---- 3. Twinkling star sparkles bursting around the perimeter of the word (never burying the letters)
  const sparkCount = Math.round(fx.p.sparkles * tierSparkles * fx.intensity);
  const chunkSpread = Math.sqrt(fx.look.chunk);
  const sparkScale = pixel ? 0.68 : 1;
  if (sparkCount > 0) {
    const sparkRing = Math.max(wordH * 0.62, ringR * 0.56);
    fx.sprites({
      name: 'sparkles', at: 0.03, sprite: 'flare', count: sparkCount, emit: 0.18, life: [0.42, 0.64],
      from: { shape: 'ring', r: sparkRing, at: [0, rise * 0.3] },
      speed: calm ? [0.25, 0.65] : [1.1 * ringR * chunkSpread, 2.25 * ringR * chunkSpread],
      drag: 3.8, gravity: -1.25,
      size: [(0.13 + 0.025 * r) * sparkScale, (0.23 + 0.035 * r) * sparkScale], sizeOver: bump(0.28),
      rot: [0, 1.57], spin: calm ? 0 : [-2.6, 2.6],
      color: [hot, accentRole, accentRole], glow: 0.9, alphaOver: fade(0.06, 0.34),
    });
  }

  // ---- 4. Soft rising motes framing the word as it floats upward and fades out
  const moteCount = Math.round((5 + 3.5 * r) * fx.intensity);
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes', at: 0.1, sprite: 'mote', count: moteCount, emit: 0.18, life: [0.32, 0.44],
      from: { shape: 'ring', r: Math.max(wordH * 0.68, ringR * 0.52), at: [0, rise * 0.38] },
      dir: UP, spread: 1.15, speed: calm ? [0.2, 0.5] : [0.55, 1.35], gravity: -1.45, drag: 1.9,
      size: [0.05, 0.088], sizeOver: keys([0, 0.2], [0.22, 1], [0.75, 0.65], [1, 0]),
      wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
      color: [mainRole, 'secondary'], glow: 0.95, alphaOver: fade(0.08, 0.35),
    });
  }

  // ---- 5. The praise word itself: bold hero typography with springy pop and gentle rise
  const pop = wordScale(fx.p.bounce, flat, calm);
  fx.text({
    name: 'word', at: WORD_AT, dur: WORD_DUR, text: label,
    size: (u) => wordH * pop(u),
    pos: (u) => [0, wordY(u)],
    color: mainRole,
    alpha: flat ? fade(0.04, 0) : fade(0.04, 0.26),
  });

  // ---- 6. Sleek diagonal shimmer sweeping strictly across the letters (scales with rating & shimmer param)
  const shim = fx.p.shimmer * (0.45 + 0.4 * r);
  if (shim > 0.02) {
    const widthCurve = keys([0, 0], [0.18, 1], [0.82, 1], [1, 0]);
    const barHalfW = Math.min(0.145, 0.066 * shim);
    const wordHalfW = Math.max(wordH * 0.85, wordH * (0.28 * label.length + 0.14));
    fx.shape(praiseShimmer, {
      name: 'shimmer', at: SHIMMER_AT, dur: SHIMMER_DUR,
      pos: (u) => [0, wordY(wordUAt(SHIMMER_AT + u * SHIMMER_DUR))],
      size: [wordHalfW, wordH * 0.46],
      color: accentRole, color2: hot, glow: soft ? 0.88 : 0.25,
      alpha: flat ? 1 : fade(0.14, 0.24),
      p: {
        sweep: ramp(-0.78, 0.78, ease.inOut),
        width: (u) => barHalfW * widthCurve(u),
        slant: 0.34,
        twin: Math.max(0, Math.min(1, (r - 0.35) * 0.65 * Math.min(1.4, fx.p.shimmer))),
        glint: calm ? 0.25 : Math.min(1, 0.4 + 0.35 * r),
      },
    });
  }

  // ---- 7. Light pulse, feel and celebratory chime
  fx.light({
    name: 'light', dur: 0.52, pos: [0, rise * 0.35], color: mainRole,
    intensity: keys([0, 0], [0.12, 1.0 + 0.45 * r], [1, 0]), radius: ringR * 3.0,
  });

  fx.feel({
    at: 0.02,
    shake: (0.04 + 0.05 * r) * Math.min(1.6, fx.intensity),
    zoom: (0.012 + 0.014 * r) * Math.min(1.6, fx.intensity),
  });

  fx.sound('pop', { at: 0, pitch: 0.9 + 0.14 * r, volume: 0.68 + 0.14 * r });
  fx.sound('sparkle', { at: 0.06, pitch: 0.95 + 0.16 * r, volume: 0.48 + 0.18 * r });
  if (r >= 1.2) {
    fx.sound('coin', { at: 0.13, pitch: 1.18 + 0.1 * (r - 1.2), volume: 0.36 });
  }
}

export default defineEffect({
  id: 'text.praise-word',
  title: 'Praise word',
  category: 'text',
  kind: 'glyph',
  objects: [],
  use: 'A judgement word pops in to reward timing or skill (GOOD, GREAT, PERFECT); pass the word as text and place it over the note or match.',
  find: {
    en: ['praise word', 'judgement', 'perfect', 'great', 'good', 'rhythm rating', 'timing feedback', 'grade popup', 'skill reward', 'floating text'],
    zh: ['评价文字', '判定文字', '完美', '极好', '节奏判定', '飘字奖励', '评分弹出'],
  },
  events: ['combo', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [0, 0.25],
  extentMax: 3.2,
  needs: ['text'],
  params: {
    rating: {
      default: 1, min: 0, max: 2,
      about: 'Judgement tier: 0 is GOOD (green, modest burst), 1 is GREAT (primary colour, shimmer), 2 is PERFECT (gold, full sparkles and double sheen).',
    },
    rise: {
      default: 0.4, min: 0.1, max: 1.0,
      about: 'How far the praise word floats upward over its life, in units.',
    },
    wordSize: {
      default: 0.86, min: 0.5, max: 1.25,
      about: 'Settled cap height of the praise word in units.',
    },
    bounce: {
      default: 0.2, min: 0, max: 0.5,
      about: 'Spring overshoot on entry as a share of settled size: 0.2 pops to 1.2 times size, 0 enters flat.',
    },
    sparkles: {
      default: 10, min: 2, max: 26,
      about: 'Number of twinkling star flares bursting around the word.',
    },
    ring: {
      default: 1.15, min: 0.5, max: 2.0,
      about: 'Radius of the opening judgement ring behind the word, in units.',
    },
    shimmer: {
      default: 1, min: 0, max: 2,
      about: 'Boldness of the diagonal sheen sweeping across the letters: 0 hides it, 2 is a bold double glint.',
    },
    streaks: {
      default: 10, min: 0, max: 18,
      about: 'Number of crisp radial burst streaks flashing behind the word on entry; 0 for none.',
    },
  },
  variants: {
    perfect: {
      about: 'A radiant golden PERFECT judgement with a wide ring, abundant sparkles, strong rays and a bold double shimmer.',
      params: { rating: 2, ring: 1.5, sparkles: 20, streaks: 14, shimmer: 1.8, bounce: 0.32 },
      volume: 1.2, pitch: 1.12,
    },
    good: {
      about: 'A crisp, restrained GOOD judgement in green with a tighter ring, fewer sparkles and a subtle glint.',
      params: { rating: 0, ring: 0.78, sparkles: 5, streaks: 4, shimmer: 0.5, bounce: 0.1, rise: 0.25 },
      volume: 0.85, pitch: 0.92,
    },
    fever: {
      about: 'An electric magenta-and-gold rhythm fever burst with a huge springy bounce and rapid starburst streaks.',
      colors: ['#ff2d95', '#ff9f1c', '#fff36b'],
      params: { rating: 2, bounce: 0.45, sparkles: 22, streaks: 16, shimmer: 1.6 },
      speed: 1.15,
    },
    zen: {
      about: 'A calm, dreamy cyan judgement floating higher in slow motion with no streaks and gentle sparkles.',
      colors: ['#4ce0ff', '#5c7cff', '#e8fbff'],
      speed: 0.65, gravity: 0.4,
      params: { rise: 0.95, bounce: 0.05, sparkles: 6, shimmer: 0.7 },
      parts: { streaks: { off: true } },
    },
    clean: {
      about: 'A tidy minimal word pop with only the letters, shimmer and a tight ring for busy puzzle boards.',
      params: { ring: 0.7, wordSize: 0.76, bounce: 0.18, shimmer: 1.2 },
      parts: { sparkles: { off: true }, streaks: { off: true }, motes: { off: true } },
      volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
