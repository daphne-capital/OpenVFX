import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { citrusFruitBody, citrusOilFan, citrusParingBlade } from '../../shapes/ambient-citrus-peel-spiral.ts';

type Params =
  | 'bladeSpeed'
  | 'curlTightness'
  | 'oilSpray'
  | 'fruitSize'
  | 'peelWidth'
  | 'spiralReach'
  | 'bladeSize'
  | 'grooveDepth';

const DURATION = 2.0;

/** Both standard and reduced-motion versions share one builder so timing and parts never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const bSpeed = fx.p.bladeSpeed;
  const tightness = fx.p.curlTightness;
  const fruitR = fx.p.fruitSize;
  const peelW = fx.p.peelWidth;
  const reach = fx.p.spiralReach;
  const bladeSz = fx.p.bladeSize;
  const groove = fx.p.grooveDepth;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const bodyAt = 0.05;
  const bodyDur = 1.82;
  const fruitX = -0.38 * fruitR;
  const fruitY = 0.12 * fruitR;
  const fruitQuad = fruitR * 1.42;

  // Parametric cut curve across the front equator of the bitter orange
  const cutPoint = (c: number): Vec2 => {
    const qx = lerp(-0.56, 0.6, c);
    const gx = (qx + 0.58) / 1.16;
    const qy = -0.22 + 0.22 * Math.sin(gx * Math.PI - 0.4) - 0.1 * gx;
    return [fruitX + qx * fruitQuad, fruitY + qy * fruitQuad];
  };

  const cutProgress = (u: number): number =>
    ease.inOut(clamp01((u - 0.06) / (0.68 / Math.max(0.55, Math.min(1.5, bSpeed)))));

  const shrinkCurve = flat
    ? calm
      ? keys([0, 0.55], [0.1, 1], [0.82, 1], [0.93, 0])
      : keys([0, 0.44], [0.1, 1.05], [0.18, 1], [0.82, 1], [0.93, 0])
    : calm
      ? keys([0, 0.9], [0.12, 1], [0.84, 1], [0.96, 0.78])
      : keys([0, 0.66], [0.1, 1.05], [0.18, 1], [0.84, 1], [0.96, 0.74]);

  const bodyAlpha = flat ? 1 : keys([0, 0], [0.08, 1], [0.84, 0.96], [0.96, 0]);

  // ---- Plump dimpled bitter orange with lengthening exposed pith groove
  fx.shape(citrusFruitBody, {
    name: 'citrusFruit',
    at: bodyAt,
    dur: bodyDur,
    pos: [fruitX, fruitY],
    size: fruitQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.48,
    alpha: bodyAlpha,
    p: {
      cut: cutProgress,
      groove,
      shrink: shrinkCurve,
    },
  });

  // ---- Unbroken curling citrus peel ribbon (outer rind + inner pith backing) lifting & tightening into a spiral
  const peelPath = (offsetNorm: number) => (s: number, u: number): Vec2 => {
    const grow = cutProgress(u);
    const [cx, cy] = cutPoint(grow);
    const len = 0.18 + 0.82 * grow;
    const t = s * len;
    // Spiral centre tracks cleanly ahead/beside the cut point so the peel curls naturally without skewering the fruit
    const liftX = lerp(cx + 0.32 * reach, fruitX + fruitR * 0.94 + reach * (0.5 - 0.08 * clamp01(tightness - 0.6)), ease.out(grow));
    const liftY = lerp(cy + 0.12 * fruitR, fruitY - 0.16 * fruitR, ease.out(grow));
    const startAng = Math.PI * 0.92;
    const totalTurns = (calm ? 1.05 : 1.35) + (1.75 + 1.45 * grow) * tightness;
    const ang = startAng - t * totalTurns * Math.PI;
    const r0 = reach * (0.28 + 0.26 * grow) * (1.08 - 0.16 * clamp01((tightness - 0.4) / 1.3));
    const rad = Math.max(0.06, r0 * (1 - 0.72 * t) + offsetNorm);
    const spX = liftX + Math.cos(ang) * rad;
    const spY = liftY + Math.sin(ang) * rad;
    const blend = ease.out(clamp01(s / 0.24));
    return [lerp(cx, spX, blend), lerp(cy, spY, blend)];
  };

  const ribHead = (u: number): number => ease.outCubic(clamp01((u - 0.1) / (0.62 / Math.max(0.55, Math.min(1.5, bSpeed)))));
  const ribTail = (u: number): number => (u < 0.72 ? 0 : ease.inOut(clamp01((u - 0.72) / 0.18)));
  const ribWidthScale = (u: number): number => (u > 0.82 ? clamp01((0.91 - u) / 0.09) : 1);

  fx.ribbon({
    name: 'peelRibbon',
    at: bodyAt,
    dur: bodyDur,
    path: peelPath(0),
    head: ribHead,
    tail: ribTail,
    width: (u) => peelW * (flat ? 1.18 : 1) * ribWidthScale(u),
    taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI * 0.85 + 0.2),
    color: ['primary', 'accent', 'accent', 'accent'],
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.96], [0.78, 0.92], [0.92, 0]),
    glow: 0.72,
    segments: 34,
  });

  fx.ribbon({
    name: 'peelRibbon',
    at: bodyAt,
    dur: bodyDur,
    path: peelPath(-peelW * 0.26),
    head: ribHead,
    tail: ribTail,
    width: (u) => peelW * 0.64 * (flat ? 1.15 : 1) * ribWidthScale(u),
    taper: (s) => 0.32 + 0.68 * Math.sin(s * Math.PI * 0.85 + 0.2),
    color: ['secondary', 'secondary', 'core'],
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.92], [0.78, 0.86], [0.92, 0]),
    glow: 0.65,
    segments: 34,
  });

  // ---- Glistening oil-spray mist fan riding right at the blade's cut point
  fx.shape(citrusOilFan, {
    name: 'cutGlint',
    at: bodyAt,
    dur: bodyDur,
    pos: (u) => {
      const [cx, cy] = cutPoint(cutProgress(u));
      return [cx + 0.18 * fruitR, cy + 0.14 * fruitR];
    },
    rot: 0.42,
    size: [fruitR * 0.98, fruitR * 0.86],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.92,
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.96], [0.78, 0.86], [0.92, 0]),
    p: {
      spread: 0.78,
      strength: (u) => {
        const active = u > 0.06 && u < 0.86 ? 1 : 0;
        const fadeOut = u > 0.74 ? clamp01((0.86 - u) / 0.12) : 1;
        return active * ease.outCubic(clamp01((u - 0.05) / 0.1)) * fadeOut;
      },
      phase: (u) => (calm ? 0.3 : u * 2.4 * bSpeed),
    },
  });

  // ---- Short curved paring blade carving along the groove around the fruit
  fx.shape(citrusParingBlade, {
    name: 'paringBlade',
    at: bodyAt,
    dur: bodyDur,
    pos: (u) => {
      const [cx, cy] = cutPoint(cutProgress(u));
      return [cx - 0.16 * bladeSz, cy - 0.04 * bladeSz];
    },
    rot: (u) => -0.25 + 0.45 * Math.cos(cutProgress(u) * Math.PI),
    size: [bladeSz * 0.95, bladeSz * 0.42],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: 0.52,
    alpha: bodyAlpha,
    p: {
      shrink: shrinkCurve,
    },
  });

  // ---- Fine luminous citrus oil droplets misting outward along the cut line and falling under real gravity
  if (fx.p.oilSpray > 0) {
    const sprayCount = Math.max(6, Math.round(fx.p.oilSpray * fx.intensity * (calm ? 0.45 : 1)));
    const dropSize = pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [0.78, 0.72], [1, 0]);
    const dropAlpha = pix ? undefined : fade(0.08, 0.34);

    fx.sprites({
      name: 'zestMist',
      sprite: calm ? 'mote' : 'spark',
      at: 0.14,
      count: sprayCount,
      emit: 0.92,
      life: [0.38, 0.66],
      from: { shape: 'line', from: cutPoint(0.08), to: cutPoint(0.95) },
      dir: 0.65,
      spread: calm ? 0.45 : 1.05,
      speed: calm ? [0.5, 0.9] : [1.05, 1.95],
      gravity: calm ? 1.1 : 3.2,
      drag: 0.72,
      size: [0.06, 0.098],
      aspect: calm ? 1 : [1.2, 2.0],
      sizeOver: dropSize,
      alphaOver: dropAlpha,
      color: ['core', 'accent', 'accent'],
      glow: 0.94,
    });
  }

  // ---- Fresh warm citrus highlight over the fruit and oil mist
  fx.light({
    name: 'citrusLight',
    at: bodyAt,
    dur: bodyDur - 0.04,
    color: 'primary',
    intensity: keys([0, 0], [0.18, 0.88], [0.74, 0.75], [0.95, 0]),
    radius: (fruitR + reach) * 1.45,
  });

  // ---- Crisp knife-bite, peel-slice whoosh, and zest mist sparkle sounds
  fx.sound('slash', { at: 0.12, pitch: 1.32, volume: 0.32 });
  fx.sound('whoosh', { at: 0.24, pitch: 1.08 + 0.14 * bSpeed, volume: 0.3 });
  fx.sound('sparkle', { at: 0.56, pitch: 1.18, volume: 0.34 });

  if (!calm) {
    fx.feel({ at: 0.14, shake: 0.04 });
  }
}

export default defineEffect({
  id: 'ambient.citrus-peel-spiral',
  title: 'Citrus Peel Spiral',
  category: 'ambient',
  kind: 'peel',
  objects: ['citrusFruit', 'paringBlade'],
  source: 'citrus-peel-spiral/bitter-orange-spiral-first-cut',
  use: 'A short paring blade carves a groove around a bitter orange, lifting an unbroken ribbon of peel that curls tighter as it grows while fine zest oil mists off the cut line.',
  find: {
    en: ['citrus peel', 'orange peel', 'peel spiral', 'paring knife', 'zest mist', 'bitter orange', 'fruit peeling', 'oil spray'],
    zh: ['柑橘削皮', '橙皮螺旋', '果皮卷', '橘油喷雾', '苦橙削皮', '水果削皮'],
  },
  events: ['pickup.item', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.15,
  extentMax: 3.15,
  elemental: true,
  params: {
    bladeSpeed: { default: 1.0, min: 0.55, max: 1.6, about: 'How swiftly the short paring blade travels around the citrus rind.' },
    curlTightness: { default: 1.0, min: 0.4, max: 1.7, about: 'How tightly the lifted strip of citrus peel winds into a spiral curl as it grows.' },
    oilSpray: { default: 26, min: 0, max: 52, about: 'Fine citrus oil droplets misting outward along the cut line; 0 for none.' },
    fruitSize: { default: 1.05, min: 0.72, max: 1.48, about: 'Radius of the bitter orange being peeled, in units.' },
    peelWidth: { default: 0.22, min: 0.11, max: 0.36, about: 'Width of the lifted ribbon of citrus peel, in units.' },
    spiralReach: { default: 1.25, min: 0.75, max: 1.85, about: 'How far the curling ribbon of peel swings outward from the fruit, in units.' },
    bladeSize: { default: 0.72, min: 0.42, max: 0.96, about: 'Scale of the short paring blade carving along the groove.' },
    grooveDepth: { default: 1.0, min: 0.4, max: 1.6, about: 'Width and clarity of the freshly exposed pale pith groove on the rind.' },
  },
  variants: {
    bitterOrange: {
      about: 'A classic Seville bitter orange with rich tangerine rind, deep green leaf, tight curl and golden zest mist.',
      colors: ['#f97316', '#2f6f3e', '#facc15'],
      params: { curlTightness: 1.35, oilSpray: 34, peelWidth: 0.26 },
    },
    yuzuZest: {
      about: 'A brisk tart yuzu peel carved rapidly into a tight golden spiral with an abundant mist of citrus oil.',
      colors: ['#eab308', '#365314', '#06b6d4'],
      speed: 1.25,
      params: { bladeSpeed: 1.4, curlTightness: 1.55, oilSpray: 46, fruitSize: 0.92 },
    },
    bloodOrange: {
      about: 'A large ruby blood orange peeled slowly into a wide lazy ribbon with deep pith and no airborne oil mist.',
      colors: ['#dc2626', '#4c1d95', '#f59e0b'],
      speed: 0.82,
      params: { fruitSize: 1.32, peelWidth: 0.33, curlTightness: 0.6, oilSpray: 0 },
    },
    yuzuLantern: {
      about: 'A soft circle of dimpled yuzu rind glows gold and fades away.',
      colors: ['#ffb72d', '#df9b29', '#ffc34d', '#f3aa2a'],
      glow: 1.85,
      speed: 0.82,
      params: { fruitSize: 1.3, bladeSpeed: 0.55, grooveDepth: 0.4, oilSpray: 0, spiralReach: 0.75 },
      parts: {
        citrusFruit: { offset: [0.49, -0.16], stretch: [1, 1.08] },
        paringBlade: { off: true },
        peelRibbon: { off: true },
        cutGlint: { off: true },
      },
    },
    limeTwist: {
      about: 'A small emerald lime peeled into a long slender cocktail twist with a compact knife and no mist fan.',
      colors: ['#16a34a', '#1e3a5f', '#ec4899'],
      params: { fruitSize: 0.84, peelWidth: 0.15, spiralReach: 1.55, bladeSize: 0.48 },
      parts: { cutGlint: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
