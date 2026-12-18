import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { dawnCounter, tumblerGlass } from '../../shapes/water-hydration-glass-bubbles.ts';

type Params =
  | 'fillRate'
  | 'bubbleCount'
  | 'morningGlow'
  | 'glassSize'
  | 'fillLevel'
  | 'streamWidth'
  | 'effervescence';

function buildHydrationGlass(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const sc = fx.p.glassSize * k;
  const rate = fx.p.fillRate;
  const glow = fx.p.morningGlow;
  const targetFill = fx.p.fillLevel;
  const streamW = fx.p.streamWidth;
  const fizz = fx.p.effervescence;

  // Timing across duration (1.50 s): fills cleanly, lingers with bubbles and dawn glow, and clears before 1.50 s.
  const fillStart = 0.05;
  const fillDur = Math.min(0.82, 0.66 / Math.pow(rate, 0.58));
  const holdAfter = calm ? 0.48 : Math.min(0.58, 0.56 / Math.pow(rate, 0.35));
  const totalEnd = Math.min(1.40, fillStart + fillDur + holdAfter);

  const glassH = 1.08 * sc;
  const glassW = 0.98 * sc;
  const glassY = -0.09 * sc;

  const fillAtTime = (t: number): number => {
    const f = clamp01((t - fillStart) / Math.max(0.18, fillDur));
    return targetFill * ease.outCubic(f);
  };
  const meniscusY = (t: number): number => glassY + lerp(-0.44, 0.48, fillAtTime(t)) * glassH;

  // 1) Kitchen counter & slanted pale dawn light wash crossing behind and over the counter.
  const shaftW = (flat ? 0.42 : 0.48) * (0.72 + 0.28 * glow);
  const counterDur = totalEnd;
  const counterScale = flat
    ? keys([0, 0.38], [0.09, 1], [0.84, 1], [0.94, 0.48], [0.945, 0])
    : keys([0, 0.55], [0.10, 1], [0.84, 1], [1, 0.78]);
  fx.shape(dawnCounter, {
    name: 'dawnLight',
    at: 0,
    dur: counterDur,
    pos: [0.02 * sc, -0.04 * sc],
    size: [(u) => 1.50 * sc * counterScale(u), (u) => 1.32 * sc * counterScale(u)],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? fade(0, 0) : fade(0.08, 0.22),
    glow: flat ? 0 : 0.55 * Math.min(1.3, 0.5 + 0.5 * glow),
    p: {
      glow,
      width: flat
        ? keys([0, 0.16 * shaftW], [0.14, shaftW], [0.78, shaftW], [0.90, 0])
        : keys([0, 0.5 * shaftW], [0.14, shaftW], [0.80, shaftW], [1, 0.18 * shaftW]),
      fill: (u) => fillAtTime(u * counterDur),
      solid: flat ? 1 : 0,
    },
  });

  // Dawn illumination for lit 3D hosts, sharing the dawnLight part name.
  fx.light({
    name: 'dawnLight',
    at: 0.02,
    dur: Math.max(0.5, counterDur - 0.04),
    color: 'accent',
    intensity: keys([0, 0], [0.18, 0.85 * glow], [0.8, 0.72 * glow], [1, 0]),
    radius: 2.8 * sc,
    pos: [-0.08 * sc, 0.2 * sc],
  });

  // 2) Plain glass drinking tumbler with climbing water column, meniscus, clinging bubbles & dawn reflection.
  const tumblerScale = flat
    ? keys([0, 0.38], [0.09, 1], [0.84, 1], [0.94, 0.48], [0.945, 0])
    : keys([0, 0.55], [0.10, 1], [0.84, 1], [1, 0.78]);
  fx.shape(tumblerGlass, {
    name: 'tumbler',
    at: 0,
    dur: counterDur,
    pos: [0, glassY],
    size: [(u) => glassW * tumblerScale(u), (u) => glassH * tumblerScale(u)],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? fade(0, 0) : fade(0.08, 0.20),
    glow: flat ? 0 : 0.35 * Math.min(1.3, 0.6 + 0.4 * glow),
    p: {
      fill: (u) => fillAtTime(u * counterDur),
      ripple: (u) => {
        const t = u * counterDur;
        const pouring = t < fillStart + fillDur ? 1.0 : Math.max(0.15, 1.0 - (t - fillStart - fillDur) * 2.4);
        return (calm ? 0.25 : 0.95) * fizz * pouring;
      },
      glow,
      bubbles: fx.p.bubbleCount >= 1 ? Math.min(1, 0.45 + fx.p.bubbleCount / 28) : 0.35,
      solid: flat ? 1 : 0,
    },
  });

  // 3) Smooth vertical tap water column pouring straight down into the rising meniscus while filling.
  const pourDur = Math.max(0.28, fillDur + 0.05);
  const tapTopY = glassY + 1.16 * sc;
  const pourBaseW = (flat ? 0.115 : 0.095) * sc * streamW;
  fx.ribbon({
    name: 'pourStream',
    at: fillStart,
    dur: pourDur,
    path: (s, u) => {
      const t = fillStart + u * pourDur;
      const surfaceY = meniscusY(t);
      const y = lerp(tapTopY, surfaceY, s);
      const sway = calm ? 0 : Math.sin(s * 5.0 - u * 14.0) * 0.011 * sc * s;
      return [sway, y];
    },
    head: keys([0, 0], [0.14, 1], [1, 1]),
    tail: keys([0, 0], [0.78, 0], [1, 1]),
    width: (u) => {
      const env = keys([0, 0.35], [0.12, 1], [0.78, 0.92], [0.96, 0.08], [1, 0])(u);
      return pourBaseW * env;
    },
    taper: (s) => lerp(1.08, 0.68, s),
    color: ['core', 'primary', 'primary'],
    alpha: flat ? 1 : fade(0.08, 0.20),
    glow: flat ? 0 : 0.72,
    segments: 14,
  });

  // 4) Buoyant tiny bubbles rising smoothly up inside the water column (real negative gravity!), finishing before tumbler exit.
  if (fx.p.bubbleCount >= 1) {
    const bubN = fx.p.bubbleCount * fx.intensity * (calm ? 0.55 : 1) * (pixel ? 0.72 : 1);
    const bubStart = fillStart + 0.14;
    const bubEmit = Math.max(0.22, Math.min(totalEnd - bubStart - 0.44, fillDur * 0.85));
    const bubColors: readonly Role[] = ['core', 'primary', 'accent'];
    fx.sprites({
      name: 'risingBubbles',
      sprite: 'mote',
      at: bubStart,
      count: bubN,
      emit: bubEmit,
      life: [0.28, 0.42],
      from: { shape: 'box', w: 0.46 * sc, h: 0.18 * sc, at: [0, glassY - 0.34 * sc] },
      dir: Math.PI / 2,
      spread: 0.28,
      speed: calm ? [0.18, 0.42] : [0.35, 0.72],
      drag: 1.5,
      gravity: -2.2,
      size: [0.045 * sc, 0.085 * sc],
      sizeOver: flat
        ? keys([0, 0.4], [0.22, 1], [0.70, 0.55], [0.71, 0])
        : keys([0, 0.35], [0.22, 1], [0.78, 0.72], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.32),
      color: bubColors,
      glow: flat ? 0 : 0.85,
      wobble: calm ? undefined : { amp: 0.08, freq: 4.5 },
    });
  }

  // 5) Crisp effervescent droplets & morning glints hopping off the meniscus under real downward gravity.
  const dropCount = Math.max(4, Math.round((8 + 6 * fizz) * fx.intensity * (calm ? 0.5 : 1) * (pixel ? 0.7 : 1)));
  const dropStart = fillStart + 0.10;
  const dropEmit = Math.max(0.22, Math.min(totalEnd - dropStart - 0.44, fillDur * 0.85));
  fx.sprites({
    name: 'splashDrops',
    sprite: 'flare',
    at: dropStart,
    count: dropCount,
    emit: dropEmit,
    life: [0.24, 0.40],
    from: { shape: 'box', w: 0.42 * sc, h: 0.14 * sc, at: [0, glassY + lerp(-0.22, 0.30, targetFill) * sc] },
    dir: Math.PI / 2,
    spread: 1.45,
    speed: calm ? [0.55, 1.1] : [1.0 * (0.7 + 0.3 * fizz), 2.05 * (0.7 + 0.3 * fizz)],
    drag: 1.4,
    gravity: 4.2,
    size: pixel ? [0.07 * sc, 0.13 * sc] : [0.08 * sc, 0.15 * sc],
    sizeOver: flat
      ? keys([0, 0.25], [0.3, 1], [0.68, 0.5], [0.69, 0])
      : bump(0.28),
    rot: pixel ? 0 : [0, 1.57],
    spin: pixel ? 0 : [-2.4, 2.4],
    color: ['core', 'primary', 'accent'],
    glow: flat ? 0 : 0.88,
    alphaOver: flat ? fade(0, 0) : fade(0.10, 0.36),
  });

  // Gentle kitchen-morning audio & subtle focus breath.
  fx.sound('rain', { at: fillStart, pitch: 1.45, volume: 0.36 });
  fx.sound('pop', { at: Math.min(1.0, fillStart + fillDur * 0.55), pitch: 1.55, volume: 0.30 });
  fx.sound('sparkle', { at: Math.min(1.15, fillStart + fillDur * 0.95), pitch: 1.22, volume: 0.34 });
  fx.feel({ at: fillStart + 0.04, zoom: 0.016 });
}

export default defineEffect({
  id: 'water.hydration-glass-bubbles',
  title: 'Hydration Glass Bubbles',
  category: 'water',
  kind: 'liquid',
  objects: ['tumbler'],
  use: 'A plain glass tumbler on a sunlit kitchen counter fills from a smooth tap stream while tiny bubbles cling to the glass and rise to the shimmering surface.',
  find: {
    en: [
      'hydration glass bubbles',
      'tumbler fill',
      'pouring water',
      'dawn glass',
      'rising bubbles',
      'morning water',
      'kitchen counter',
      'drinking glass',
    ],
    zh: ['水杯气泡', '清晨倒水', '玻璃杯注水', '气泡上升', '晨光水杯', '饮水特效'],
  },
  events: ['pickup.health', 'pickup.item', 'ui.ready'],
  timing: 'once',
  duration: 1.50,
  extent: 1.62,
  extentMax: 2.55,
  center: [0, 0.02],
  elemental: true,
  source: 'hydration-glass-bubbles/dawn-tumbler-first-fill',
  params: {
    fillRate: {
      default: 1.0,
      min: 0.55,
      max: 1.8,
      about: 'How quickly water from the tap climbs up the tumbler; higher fills faster and settles earlier.',
    },
    bubbleCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'How many buoyant bubbles detach and rise through the water column; 0 for none.',
    },
    morningGlow: {
      default: 1.0,
      min: 0.25,
      max: 1.9,
      about: 'Strength of the pale dawn light wash, counter caustic pool and vertical glass reflection.',
    },
    glassSize: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Overall size of the drinking tumbler, kitchen counter and pouring tap stream.',
    },
    fillLevel: {
      default: 0.80,
      min: 0.35,
      max: 0.94,
      about: 'How full the tumbler fills: 0.35 a shallow pour, 0.94 nearly to the brim.',
    },
    streamWidth: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Thickness of the smooth water column pouring down from the tap.',
    },
    effervescence: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Liveliness of the meniscus ripple and sparkling droplets hopping off the water surface.',
    },
  },
  variants: {
    sunlitSpring: {
      about: 'Crisp spring water sparkling in warm golden-blue dawn light with brisk bubbles and a lively pour.',
      colors: ['#56d8ff', '#5c4b3a', '#ffe7a6'],
      params: { morningGlow: 1.65, bubbleCount: 28, effervescence: 1.55, fillLevel: 0.88 },
    },
    sparklingSeltzer: {
      about: 'Briskly poured carbonated water brimming to the rim with a flurry of rising bubbles and energetic fizz.',
      colors: ['#a8f4ff', '#2c425c', '#ffffff'],
      params: { fillRate: 1.55, bubbleCount: 36, effervescence: 1.85, fillLevel: 0.92, streamWidth: 1.4 },
      speed: 1.2,
    },
    eveningTea: {
      about: 'A slow, serene pour of warm amber herbal infusion into a tall glass with gentle light and scarce bubbles.',
      colors: ['#e89b42', '#4a2e1b', '#ffd78a'],
      params: { fillRate: 0.65, bubbleCount: 4, morningGlow: 0.65, glassSize: 1.2, fillLevel: 0.72, effervescence: 0.45 },
      speed: 0.85,
    },
    quickSip: {
      about: 'A compact half-glass pour with no dawn light shaft, suited for subtle hydration pings.',
      params: { glassSize: 0.76, fillLevel: 0.48, fillRate: 1.6, bubbleCount: 8, streamWidth: 0.65 },
      parts: { dawnLight: { off: true } },
      speed: 1.3,
      volume: 0.7,
    },
    pouringLight: {
      about: 'A beam of golden light fills a glass almost to the rim as sparks glint above the surface.',
      colors: ['#ffd640', '#382357', '#fff7ad'],
      glow: 1.45,
      params: { fillRate: 0.68, fillLevel: 0.92, streamWidth: 1.8, morningGlow: 1.55, bubbleCount: 3, effervescence: 0.65 },
      speed: 0.85,
    },
  },
  build(fx) {
    buildHydrationGlass(fx, false);
  },
  reduced(fx) {
    buildHydrationGlass(fx, true);
  },
});
