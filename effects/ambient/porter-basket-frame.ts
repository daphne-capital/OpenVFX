import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { porterCaneFrame, porterEarthShadow, porterWrappedBundle } from '../../shapes/ambient-porter-basket-frame.ts';

type Params =
  | 'liftSpeed'
  | 'caneGap'
  | 'shadowDepth'
  | 'liftHeight'
  | 'frameScale'
  | 'bundleFill'
  | 'staveCount'
  | 'earthDust';

const DURATION = 2.0;
const UP = Math.PI / 2;

/** Both standard and reduced-motion versions share one builder so timing and parts never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const lSpeed = fx.p.liftSpeed;
  const caneGap = fx.p.caneGap;
  const shadowDepth = fx.p.shadowDepth;
  const liftH = fx.p.liftHeight;
  const scale = fx.p.frameScale;
  const fill = fx.p.bundleFill;
  const staves = Math.round(fx.p.staveCount);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const bodyAt = 0.05;
  const bodyDur = 1.84;
  const groundY = -0.82 * scale;
  const baseY = groundY + 0.66 * scale;

  const liftEndU = clamp01(0.14 + 0.52 / Math.max(0.5, Math.min(1.65, lSpeed)));
  const liftCurve = (u: number): number => {
    const rise = ease.outCubic(clamp01((u - 0.14) / Math.max(0.16, liftEndU - 0.14)));
    // Subtle natural carrying bob once aloft (omitted in reduced motion)
    const bob = calm || u < liftEndU ? 0 : 0.04 * Math.sin((u - liftEndU) * Math.PI * 3.0) * (1 - clamp01((u - 0.78) / 0.16));
    return clamp01(rise + bob);
  };

  // Bundle settles snugly deeper into the woven cone as the load rises
  const settleCurve = (u: number): number => ease.outCubic(clamp01((u - 0.16) / Math.max(0.18, (liftEndU - 0.14) * 0.9)));
  const squashCurve = (u: number): number => {
    const p = clamp01((u - 0.18) / 0.34);
    return calm ? 0.06 * settleCurve(u) : 0.18 * Math.sin(p * Math.PI) + 0.06 * settleCurve(u);
  };

  // Tension wave sweeping up the woven split-cane rings from base to rim
  const waveCurve = (u: number): number => lerp(-0.12, 1.24, ease.inOut(clamp01((u - 0.18) / Math.max(0.24, liftEndU - 0.08))));

  const shrinkCurve = flat
    ? calm
      ? keys([0, 0.55], [0.1, 1], [0.82, 1], [0.93, 0])
      : keys([0, 0.44], [0.1, 1.04], [0.18, 1], [0.82, 1], [0.93, 0])
    : calm
      ? keys([0, 0.9], [0.12, 1], [0.84, 1], [0.96, 0.78])
      : keys([0, 0.68], [0.1, 1.04], [0.18, 1], [0.84, 1], [0.96, 0.74]);

  const bodyAlpha = flat ? 1 : keys([0, 0], [0.08, 1], [0.84, 0.96], [0.96, 0]);
  const basketY = (u: number): number => baseY + liftH * liftCurve(u);

  // ---- Packed-earth shadow beneath the basket that visibly shortens as the load rises
  fx.shape(porterEarthShadow, {
    name: 'groundShadow',
    space: 'ground',
    at: bodyAt,
    dur: bodyDur,
    pos: [0, groundY],
    size: [scale * (0.88 + 0.22 * shadowDepth), scale * (0.42 + 0.12 * shadowDepth)],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0.28,
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.92], [0.82, 0.85], [0.95, 0]),
    p: {
      rx: (u) => lerp(0.8, 0.34, liftCurve(u)),
      ry: (u) => lerp(0.38, 0.16, liftCurve(u)),
      depth: (u) => shadowDepth * lerp(1.0, 0.52, liftCurve(u)),
      shrink: shrinkCurve,
    },
  });

  // ---- Plump cloth-wrapped market bundle settling down into the open woven backframe
  fx.shape(porterWrappedBundle, {
    name: 'bundleLoad',
    at: bodyAt,
    dur: bodyDur,
    pos: (u) => [0, basketY(u) + scale * (0.34 - 0.12 * settleCurve(u))],
    size: scale * 0.94,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.44,
    alpha: bodyAlpha,
    p: {
      fill,
      squash: squashCurve,
      shrink: shrinkCurve,
    },
  });

  // ---- Tapered woven split-cane backframe whose horizontal rings tighten sequentially as it rises
  fx.shape(porterCaneFrame, {
    name: 'caneBackframe',
    at: bodyAt,
    dur: bodyDur,
    pos: (u) => [0, basketY(u)],
    size: scale * 1.06,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.74,
    alpha: bodyAlpha,
    p: {
      gap: caneGap,
      staves,
      wave: waveCurve,
      tighten: settleCurve,
      shrink: shrinkCurve,
    },
  });

  // ---- Two crossed carrying lashing straps cinching taut across the rising woven backframe
  for (let side = -1; side <= 1; side += 2) {
    fx.ribbon({
      name: 'lashingStraps',
      at: bodyAt,
      dur: bodyDur,
      path: (s, u): Vec2 => {
        const cy = basketY(u);
        const taut = settleCurve(u);
        const x = lerp(-0.46 * scale * side, 0.34 * scale * side, s);
        const sag = (1 - 0.75 * taut) * 0.12 * scale * Math.sin(s * Math.PI);
        const y = cy + lerp(0.42 * scale, -0.52 * scale, s) - sag;
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01((u - 0.04) / 0.16)),
      tail: (u) => (u < 0.7 ? 0 : ease.inOut(clamp01((u - 0.7) / 0.13))),
      width: (u) => 0.078 * scale * (flat ? 1.15 : 1) * (u > 0.76 ? clamp01((0.83 - u) / 0.07) : 1),
      taper: (s) => 0.55 + 0.45 * Math.sin(s * Math.PI),
      color: ['secondary', 'secondary', 'accent'],
      alpha: flat ? 1 : keys([0, 0], [0.09, 0.84], [0.74, 0.78], [0.85, 0]),
      glow: 0.42,
      segments: 16,
    });
  }

  // ---- Packed-earth dust specks and dry cane fibres lifted off the ground as the basket rises
  if (fx.p.earthDust > 0) {
    const dustCount = Math.max(5, Math.round(fx.p.earthDust * fx.intensity * (calm ? 0.45 : 1)));
    const dustSize = pix ? keys([0, 0.4], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.78, 0.72], [1, 0]);
    const dustAlpha = pix ? undefined : fade(0.08, 0.36);

    fx.sprites({
      name: 'earthDust',
      sprite: calm ? 'mote' : 'puff',
      at: 0.26,
      count: dustCount,
      emit: 0.42,
      life: [0.42, 0.72],
      from: { shape: 'line', from: [-0.52 * scale, groundY], to: [0.52 * scale, groundY] },
      dir: UP,
      spread: calm ? 0.45 : 1.15,
      speed: calm ? [0.45, 0.85] : [0.85, 1.65],
      gravity: calm ? 1.1 : 3.0,
      drag: 0.8,
      size: [0.065, 0.115],
      sizeOver: dustSize,
      alphaOver: dustAlpha,
      color: ['core', 'secondary', 'accent'],
      glow: 0.65,
    });
  }

  // ---- Warm ground-to-load light rising gently with the woven cane frame
  fx.light({
    name: 'frameLight',
    at: bodyAt,
    dur: bodyDur - 0.04,
    color: 'primary',
    intensity: keys([0, 0], [0.22, 0.86], [0.74, 0.72], [0.95, 0]),
    radius: scale * 2.2 + 0.8,
  });

  // ---- Woven cane creak, lift whoosh, and bundle settle thump
  fx.sound('whoosh', { at: 0.24, pitch: 0.84 + 0.14 * lSpeed, volume: 0.36 });
  fx.sound('pop', { at: 0.38, pitch: 0.78, volume: 0.3 });
  fx.sound('sparkle', { at: Math.min(1.4, bodyAt + liftEndU * bodyDur), pitch: 0.96, volume: 0.28 });

  if (!calm) {
    fx.feel({ at: 0.28, shake: 0.05 });
  }
}

export default defineEffect({
  id: 'ambient.porter-basket-frame',
  title: 'Porter Basket Frame',
  category: 'ambient',
  source: 'porter-basket-frame/backframe-cane-rise',
  use: 'A woven split-cane porter backframe lifts off packed earth as its wrapped bundle settles into the cone, each cane ring tightening in turn while the ground shadow shortens beneath it.',
  find: {
    en: ['porter basket', 'cane backframe', 'woven basket', 'split cane', 'carrying frame', 'bundle settle', 'wicker lift', 'market basket'],
    zh: ['背篓', '竹编背架', '搬运篮', '藤编背筐', '起吊包袱', '编织背框'],
  },
  events: ['jump', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  extentMax: 3.15,
  elemental: true,
  params: {
    liftSpeed: { default: 1.0, min: 0.5, max: 1.65, about: 'How briskly the woven cane backframe lifts off the packed earth and cinches its rings.' },
    caneGap: { default: 0.24, min: 0.14, max: 0.38, about: 'Spacing between horizontal woven split-cane rings; smaller values weave tighter rows.' },
    shadowDepth: { default: 1.0, min: 0.4, max: 1.6, about: 'Breadth and strength of the ground shadow beneath the basket as it shortens during lift.' },
    liftHeight: { default: 0.72, min: 0.35, max: 1.2, about: 'Height the woven backframe rises above the packed earth, in units.' },
    frameScale: { default: 1.25, min: 0.85, max: 1.75, about: 'Overall scale of the split-cane backframe and wrapped bundle, in units.' },
    bundleFill: { default: 1.0, min: 0.55, max: 1.45, about: 'Plumpness of the cloth bundle settling into the top of the woven cone.' },
    staveCount: { default: 6, min: 4, max: 9, about: 'Number of vertical split-cane staves framing the basket; rounded to a whole number.' },
    earthDust: { default: 18, min: 0, max: 40, about: 'Packed-earth dust puffs and dry fibres kicked up as the frame lifts; 0 for none.' },
  },
  variants: {
    marketCane: {
      about: 'Warm golden split cane lifting a plump crimson cloth bundle off terracotta earth with a deep shortening shadow.',
      colors: ['#e5a93c', '#7c4a2d', '#d9483b'],
      params: { caneGap: 0.19, bundleFill: 1.3, shadowDepth: 1.35 },
    },
    mountainPack: {
      about: 'A tall heavy alpine porter load with dense vertical staves, indigo wrapped pack, slow lift and extra earth dust.',
      colors: ['#c08457', '#334155', '#3b82f6'],
      speed: 0.82,
      params: { frameScale: 1.55, liftHeight: 1.05, staveCount: 8, earthDust: 32 },
    },
    lightWicker: {
      about: 'An airy open-weave wicker basket with wide cane gaps, brisk lift, emerald wrap and no ground dust.',
      colors: ['#eab308', '#365314', '#10b981'],
      speed: 1.25,
      params: { caneGap: 0.34, liftSpeed: 1.45, bundleFill: 0.75, earthDust: 0 },
    },
    duskCarry: {
      about: 'A compact twilight basket with slate-violet weave, bold amber bundle, low lift and no front lashing straps.',
      colors: ['#8b5cf6', '#4c1d95', '#f59e0b'],
      params: { frameScale: 0.98, liftHeight: 0.45, shadowDepth: 0.65 },
      parts: { lashingStraps: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
