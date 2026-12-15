import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { badgeRail, badgeTailsRow, rosetteStarBadge, starPopFlash } from '../../shapes/ui-milestone-badge-stars.ts';

type Params =
  | 'starCount'
  | 'popDelay'
  | 'popScale'
  | 'railSpan'
  | 'rosetteSize'
  | 'flashSize'
  | 'shine'
  | 'sparks';

const DURATION = 1.85;

function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.max(3, Math.min(7, Math.round(fx.p.starCount)));
  const delay = fx.p.popDelay;
  const popScale = fx.p.popScale;
  const span = fx.p.railSpan;
  const rosette = fx.p.rosetteSize;
  const flashScale = fx.p.flashSize;
  const shineAmt = fx.p.shine;
  const sparkCount = fx.p.sparks;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const by = (a: number, b: number, s: number): [number, number] => [a * s, b * s];

  // Ensure the whole sequence of star pops finishes early enough to leave ~0.55 s for the settle shine and dim.
  const firstAt = 0.08;
  const maxStepSpan = 0.96;
  const stepDelay = count <= 1 ? 0 : Math.min(delay, maxStepSpan / (count - 1));
  const popAt = (i: number): number => firstAt + i * stepDelay;
  const lastPop = popAt(count - 1);
  const settleAt = lastPop + 0.14;
  const endAt = 1.72;

  const halfSpan = span * 0.5;
  const slotX = (i: number): number => (count <= 1 ? 0 : -halfSpan * 0.78 + (i / (count - 1)) * (halfSpan * 1.56));
  const spacing = count <= 1 ? 0.8 : (halfSpan * 1.56) / (count - 1);
  // Generous rosette badge size so every five-point star & ribbon tail reads crisply even at 96px thumbnails.
  const badgeHalf = Math.min(0.62, spacing * 0.62) * (0.76 + 0.28 * popScale) * (pix ? 1.06 : 1);

  // ---- 1. Horizontal milestone rail with progress track filling as each star arrives.
  const railW = halfSpan * 1.18;
  const railH = Math.max(0.24, badgeHalf * 0.52);
  const railScale = (u: number): number => {
    if (u < 0.08) return 0.25 + 0.75 * ease.outCubic(u / 0.08);
    if (u < 0.76) return 1;
    const s = 1 - ease.in(Math.min(1, (u - 0.76) / 0.24));
    return flat && s < 0.22 ? 0 : s;
  };
  fx.shape(badgeRail, {
    name: 'rail',
    at: 0,
    dur: endAt,
    size: [(u) => railW * railScale(u), (u) => railH * (u < 0.76 ? 1 : railScale(u))],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.25,
    alpha: flat ? 1 : keys([0, 0.3], [0.08, 0.94], [0.72, 0.9], [0.96, 0]),
    p: {
      fillFrac: (u) => ease.outCubic(Math.max(0, Math.min(1, (u * endAt - firstAt) / Math.max(0.18, lastPop - firstAt + 0.12)))),
      shine: shineAmt,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2a. Single batched row of twin V-notched ribbon tails in secondary (1 draw item for all 3..7 badges).
  const tailsDur = endAt - firstAt;
  fx.shape(badgeTailsRow, {
    name: 'badges',
    at: firstAt,
    dur: tailsDur,
    pos: [0, -badgeHalf * 0.05],
    size: [halfSpan, badgeHalf * 1.15],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.32,
    alpha: flat ? 1 : keys([0, 0.4], [0.06, 0.96], [0.72, 0.94], [0.96, 0]),
    p: {
      count,
      progress: (u) => Math.max(0, Math.min(1, (u * tailsDur) / Math.max(0.12, lastPop - firstAt + 0.06))),
      scale: (badgeHalf / (halfSpan / 3.1)) * 0.95,
      solid: flat ? 1 : 0,
      fadeOut: (u) => {
        if (u < 0.74) return 1;
        const s = 1 - ease.in(Math.min(1, (u - 0.74) / 0.26));
        return flat && s < 0.22 ? 0 : s;
      },
    },
  });

  // ---- 2b. Five (or starCount) rosette star badges popping in sequentially from nothing to full size,
  // settling with a sweeping faint shine that dims cleanly over the final half-second.
  for (let i = 0; i < count; i += 1) {
    const atT = popAt(i);
    const durT = Math.max(0.45, endAt - atT);
    const bx = slotX(i);
    const overshoot = calm ? 1.04 : 1 + 0.22 * popScale;
    const shineStart = Math.max(0.15, (settleAt - atT + i * 0.045) / durT);
    const shineSpan = Math.min(0.32, 0.24 / Math.max(0.5, durT));

    const popCurve = (u: number): number => {
      const popEnd = Math.min(0.24, 0.19 / Math.max(0.45, durT));
      if (u < popEnd) {
        const t = u / popEnd;
        const back = ease.outBack(t);
        return Math.max(0.05, back * (1 + (overshoot - 1) * Math.sin(t * Math.PI)));
      }
      if (u < 0.74) return 1;
      const s = 1 - ease.in(Math.min(1, (u - 0.74) / 0.26));
      return flat && s < 0.22 ? 0 : s;
    };

    fx.shape(rosetteStarBadge, {
      name: 'badges',
      at: atT,
      dur: durT,
      pos: [bx, -badgeHalf * 0.14],
      size: (u) => badgeHalf * popCurve(u),
      rot: calm ? 0 : (u) => (1 - ease.outCubic(Math.min(1, u * 5.5))) * (i % 2 === 0 ? -0.28 : 0.28),
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: 0.65,
      alpha: flat ? 1 : keys([0, 0.4], [0.06, 1], [0.7, 0.96], [0.96, 0]),
      p: {
        rosette,
        shineAt: (u) => {
          if (u < shineStart || u > shineStart + shineSpan) return -1.5;
          const t = (u - shineStart) / Math.max(0.01, shineSpan);
          return -0.85 + 1.95 * ease.inOut(t);
        },
        shineStrength: shineAmt,
        solid: flat ? 1 : 0,
        flash: (u) => Math.max(0, 1 - u * 7.5),
      },
    });

    // ---- 3. Crisp bright arrival flash right as each star badge pops from nothing to full size.
    const fDur = Math.min(0.26, Math.max(0.18, endAt - atT - 0.05));
    const fHalf = badgeHalf * (1.28 + 0.42 * flashScale);
    fx.shape(starPopFlash, {
      name: 'popFlashes',
      at: atT,
      dur: fDur,
      pos: [bx, 0],
      size: fHalf,
      rot: (i * 0.45) % Math.PI,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: 0.95,
      alpha: flat ? 1 : keys([0, 0.95], [0.3, 0.88], [1, 0]),
      p: {
        radius: ramp(0.18, 0.74, ease.outCubic),
        width: ramp(flat ? 0.16 : 0.14, 0, ease.out),
        ray: ramp(0.76, 0, ease.outCubic),
        solid: flat ? 1 : 0,
      },
    });
  }

  // ---- 4. Soft settling shine streak gliding across the completed badge row before dimming over half a second.
  const sweepDur = Math.min(0.56, Math.max(0.32, DURATION - 0.12 - settleAt));
  fx.ribbon({
    name: 'shineSweep',
    at: settleAt,
    dur: sweepDur,
    segments: 24,
    path: (s, u): Vec2 => {
      const x = -halfSpan * 0.92 + s * (halfSpan * 1.84);
      const y = Math.sin(s * Math.PI - u * Math.PI) * 0.06;
      return [x, y];
    },
    head: ramp(0.08, 1, ease.outCubic),
    tail: ramp(0, 0.98, ease.inOut),
    width: (u) => (0.045 + 0.045 * shineAmt) * (pix ? 1.25 : 1) * keys([0, 0.6], [0.25, 1], [0.76, 0.4], [0.95, 0])(u),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'primary'],
    alpha: flat ? keys([0, 1], [0.94, 1], [0.96, 0]) : keys([0, 0.85], [0.65, 0.82], [0.96, 0]),
    glow: 0.9,
  });

  // ---- 5. Celebratory star glints popping off the badges under real gravity as the row completes.
  if (sparkCount > 0) {
    const spSizeOver = pix ? keys([0, 0.5], [0.15, 1], [0.75, 0.75], [0.95, 0]) : fall(0.32);
    const spAlphaOver = flat ? undefined : fade(0.08, 0.35);
    const neonBoost = flat ? 1 : 1.2;

    fx.sprites({
      name: 'sparks',
      at: firstAt + 0.02,
      emit: Math.max(0.2, lastPop - firstAt + 0.08),
      sprite: 'spark',
      count: Math.max(2, Math.round(sparkCount * 0.6 * fx.intensity)),
      life: [0.3, 0.58],
      from: { shape: 'line', from: [-halfSpan * 0.78, 0], to: [halfSpan * 0.78, 0] },
      dir: Math.PI * 0.5,
      spread: 2.2,
      speed: by(calm ? 0.4 : 0.85, calm ? 0.95 : 1.9, 0.8 + 0.2 * popScale),
      gravity: 2.8,
      drag: 2.8,
      size: by(0.055, 0.095, neonBoost),
      aspect: pix ? [1, 1.4] : [1.8, 3.0],
      sizeOver: spSizeOver,
      ...(spAlphaOver ? { alphaOver: spAlphaOver } : {}),
      color: ['core', 'accent'],
      glow: 0.9,
    });
    fx.sprites({
      name: 'sparks',
      at: lastPop,
      emit: 0.14,
      sprite: 'flare',
      count: Math.max(2, Math.round(sparkCount * 0.4 * fx.intensity)),
      life: [0.34, Math.min(0.62, DURATION - 0.14 - lastPop)],
      from: { shape: 'line', from: [-halfSpan * 0.75, 0.04], to: [halfSpan * 0.75, 0.04] },
      dir: Math.PI * 0.5,
      spread: 2.4,
      speed: by(calm ? 0.3 : 0.55, calm ? 0.7 : 1.25, 0.8 + 0.2 * shineAmt),
      gravity: 1.9,
      drag: 3.0,
      size: by(0.075, 0.12, neonBoost),
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-6, 6],
      sizeOver: pix ? spSizeOver : bump(0.3),
      ...(spAlphaOver ? { alphaOver: spAlphaOver } : {}),
      color: ['primary', 'core'],
      glow: 0.95,
    });
  }

  // ---- 6. Warm milestone illumination dimming softly over the final half-second.
  fx.light({
    name: 'halo',
    at: firstAt,
    dur: endAt - firstAt,
    color: 'core',
    radius: halfSpan * 1.6 + 0.7,
    intensity: (u) => (0.7 + 0.35 * shineAmt) * k * keys([0, 0.3], [0.55, 1], [0.75, 0.85], [1, 0])(u),
  });
  if (soft) {
    fx.shape(glow, {
      name: 'halo',
      at: firstAt,
      dur: endAt - firstAt,
      size: [halfSpan * 1.25, badgeHalf * 1.9],
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => (0.22 + 0.14 * shineAmt) * keys([0, 0.2], [0.55, 1], [0.75, 0.78], [0.98, 0])(u),
      p: { power: 1.9 },
    });
  }

  // ---- Crisp milestone audio & subtle celebratory punch
  fx.sound('pop', { at: popAt(0), volume: 0.46, pitch: 0.92 });
  fx.sound('coin', { at: popAt(Math.floor(count * 0.5)), volume: 0.5, pitch: 1.1 });
  fx.sound('sparkle', { at: lastPop, volume: 0.62, pitch: 1.32 });
  if (!calm) {
    fx.feel({ at: lastPop, shake: 0.04, zoom: 0.018 });
  }
}

export default defineEffect({
  id: 'ui.milestone-badge-stars',
  title: 'Milestone Badge Stars',
  category: 'ui',
  use: 'A row of rosette star badges pops sequentially onto a horizontal milestone rail with bright arrival flashes and a settling shine that dims smoothly.',
  find: {
    en: [
      'milestone stars',
      'star badges',
      'rosette stars',
      'achievement row',
      'progress stars',
      'rating stars',
      'badge pop',
      'reward rail',
    ],
    zh: ['里程碑星徽', '星星徽章', '成就星标', '星级评定', '奖励星排', '勋章弹出'],
  },
  events: ['achievement', 'level.complete', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  extentMax: 3.1,
  source: 'milestone-badge-stars/rosette-star-pop-row',
  params: {
    starCount: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of rosette star badges popping along the horizontal rail; rounded to a whole number.',
    },
    popDelay: {
      default: 0.14,
      min: 0.06,
      max: 0.22,
      about: 'Seconds between each star badge popping in along the row.',
    },
    popScale: {
      default: 1,
      min: 0.5,
      max: 1.6,
      about: 'Badge size and elastic overshoot punch as each star pops into place.',
    },
    railSpan: {
      default: 2.6,
      min: 1.7,
      max: 3.6,
      about: 'Horizontal span of the milestone rail and star row in units.',
    },
    rosetteSize: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'Width of the scalloped rosette medallion framing each five-point star.',
    },
    flashSize: {
      default: 1,
      min: 0.45,
      max: 1.7,
      about: 'Reach of the bright starburst flash behind each badge as it pops.',
    },
    shine: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Strength and breadth of the settling shine sweep across the completed row.',
    },
    sparks: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Celebratory glints bursting off the badges as they pop; 0 for none.',
    },
  },
  variants: {
    creamGold: {
      about: 'Warm cream-and-gold rosette stars with bright ivory flashes and a gentle golden settle shine.',
      colors: ['#ffd25a', '#c98832', '#fff4cc'],
      params: { starCount: 5, popScale: 1.15, rosetteSize: 1.2, shine: 1.4 },
    },
    royalRibbon: {
      about: 'Seven emerald-and-gold rosettes snapping briskly across a wide rail with lively sparks.',
      colors: ['#3ee8a5', '#1d6b66', '#ffd166'],
      params: { starCount: 7, popDelay: 0.09, railSpan: 3.3, popScale: 1.25, sparks: 36 },
      pitch: 1.15,
    },
    threeStar: {
      about: 'A compact three-star stage rating row with oversized bold rosettes and crisp arrival flashes.',
      colors: ['#ff6b8b', '#7b4dff', '#ffe066'],
      params: { starCount: 3, popDelay: 0.2, railSpan: 2.0, popScale: 1.45, rosetteSize: 1.35, flashSize: 1.4 },
      shake: 1.4,
    },
    quietRow: {
      about: 'A calm five-star progress row with soft flashes and no sparks or halo, for subtle UI feedback.',
      params: { starCount: 5, popScale: 0.75, flashSize: 0.6, sparks: 0 },
      parts: { sparks: { off: true }, halo: { off: true } },
      volume: 0.55,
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
