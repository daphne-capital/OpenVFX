import { bump, clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { furrowBed, wheatRow } from '../../shapes/debuff-withering-field-edge-hex.ts';

type Params =
  | 'browningSpeed'
  | 'edgeWidth'
  | 'sheenLoss'
  | 'stalkCount'
  | 'fieldSpan'
  | 'droopAmount'
  | 'chaffCount'
  | 'sporeCount';

const UP = Math.PI / 2;
const DUR = 1.65;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const bSpeed = fx.p.browningSpeed;
  const eWidth = fx.p.edgeWidth;
  const sLoss = fx.p.sheenLoss;
  const count = Math.round(fx.p.stalkCount);
  const span = fx.p.fieldSpan;
  const droop = fx.p.droopAmount;
  const chaff = fx.p.chaffCount;
  const spores = fx.p.sporeCount;

  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const halfW = span * 0.5;
  const startT = 0.05;
  // Time for the blight front to march all the way from both outer hedge edges into the centre.
  const marchDur = Math.max(0.42, Math.min(1.18, 0.88 / bSpeed));
  const marchEndT = startT + marchDur;

  const marchAt = (u: number): number => {
    const t = u * DUR;
    const raw = clamp01((t - startT) / marchDur);
    return (calm ? raw : ease.inOut(raw)) * 1.18;
  };

  const exitScale = (u: number): number => {
    const enter = flat ? 0.58 + 0.42 * ease.out(clamp01(u / 0.06)) : 0.82 + 0.18 * ease.out(clamp01(u / 0.07));
    const exit = 1 - ease.in(clamp01((u - 0.78) / 0.11));
    return flat && exit < 0.22 ? 0 : enter * exit;
  };
  const exitAlpha = (u: number): number => {
    const inA = flat ? (u < 0.005 ? 0 : 1) : ease.out(clamp01(u / 0.05));
    const outA = flat ? (u > 0.88 ? 0 : 1) : 1 - ease.in(clamp01((u - 0.77) / 0.13));
    return inA * outA;
  };

  // ---- 1. Tilled field-edge furrow rim beneath the wheat roots ----
  const bedQuadX = halfW / 0.76;
  const bedQuadY = 0.62;
  fx.shape(furrowBed, {
    name: 'furrowBed',
    space: 'ground',
    pos: [0, -0.58],
    size: [(u) => bedQuadX * exitScale(u), (u) => bedQuadY * exitScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: exitAlpha,
    glow: soft ? 0.55 : 0.06,
    p: {
      march: marchAt,
      edgeW: eWidth,
      fade: exitAlpha,
    },
  });

  // ---- 2. Standing band of bearded wheat stalks bowing and browning inward ----
  const wheatQuadX = halfW / 0.76;
  const wheatQuadY = 1.16;
  fx.shape(wheatRow, {
    name: 'wheatRow',
    pos: (u) => [0, -0.58 + 0.8 * exitScale(u)],
    size: [(u) => wheatQuadX * exitScale(u), (u) => wheatQuadY * exitScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: exitAlpha,
    glow: soft ? 0.62 : 0.08,
    p: {
      stalks: count,
      march: marchAt,
      edgeW: eWidth,
      sheenLoss: sLoss,
      droop: calm ? droop * 0.55 : droop,
      fade: exitAlpha,
    },
  });

  // ---- 3. Creeping cursed blight-front tendrils marching inward from both outer hedge edges ----
  const ribW = 0.074 * (0.62 + 0.48 * eWidth) * Math.sqrt(chunk);
  const ribDur = Math.min(marchDur + 0.24, DUR - startT - 0.18);
  for (let side = 0; side < 2; side += 1) {
    const dir = side === 0 ? -1 : 1; // left hedge (-1) & right hedge (+1)
    fx.ribbon({
      name: 'blightFront',
      at: startT,
      dur: ribDur,
      path: (s, u) => {
        const globalU = (startT + u * ribDur) / DUR;
        const m = clamp01(marchAt(globalU));
        const sc = exitScale(globalU);
        // Crest sweeps inward from outer edge (dir * halfW) to centre (0).
        const frontX = dir * halfW * (1 - m);
        const wave = calm ? 0 : Math.sin(s * Math.PI * 2.5 - globalU * 14 + side * 2.1) * 0.08 * eWidth;
        const y = -0.58 + s * 1.48;
        const x = frontX + wave * Math.sin(s * Math.PI);
        return [x * sc, y * sc + (1 - sc) * 0.12];
      },
      width: (u) => {
        const globalU = (startT + u * ribDur) / DUR;
        const popIn = 0.45 + 0.55 * ease.out(clamp01(u / 0.12));
        const endFade = 1 - ease.in(clamp01((u - 0.68) / 0.32));
        const gFade = 1 - ease.in(clamp01((globalU - 0.77) / 0.12));
        const wMul = popIn * endFade * gFade;
        return flat && wMul < 0.2 ? 0 : ribW * wMul;
      },
      taper: (s) => Math.pow(Math.sin(s * Math.PI), 0.55),
      color: side === 0 ? ['accent', 'core', 'secondary'] : ['primary', 'core', 'accent'],
      alpha: (u) => {
        const globalU = (startT + u * ribDur) / DUR;
        const endA = 1 - ease.in(clamp01((u - 0.65) / 0.35));
        const gA = flat ? (globalU > 0.87 ? 0 : 1) : 1 - ease.in(clamp01((globalU - 0.76) / 0.13));
        return flat ? (endA * gA < 0.25 ? 0 : 1) : endA * gA;
      },
      glow: soft ? 0.92 : 0.14,
      segments: 20,
    });
  }

  // ---- 4. Dry wheat chaff & brittle husks flaking off bowing stalks under real gravity ----
  if (chaff > 0) {
    const emitDur = Math.min(marchDur, DUR - 0.64);
    fx.sprites({
      name: 'chaffDust',
      sprite: 'petal',
      at: startT + 0.04,
      dur: emitDur,
      rate: (chaff / emitDur) * n,
      life: [0.24, 0.38],
      from: { shape: 'box', w: span * 0.9, h: 0.75, at: [0, 0.35] },
      dir: UP,
      spread: 2.3,
      speed: [0.45, 1.35],
      gravity: 3.1,
      drag: 1.65,
      wobble: { amp: calm ? 0.04 : 0.22, freq: 4.0 },
      size: [0.055 * Math.sqrt(eWidth), 0.105 * Math.sqrt(eWidth)],
      aspect: [1.5, 2.4],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.76, 0.72], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.08, 0.42),
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.55 : 0.06,
    });
  }

  // ---- 5. Pale blight spores & dry curse motes drifting upward off the hexed edge ----
  if (spores > 0) {
    const emitDur = Math.min(marchDur, DUR - 0.64);
    fx.sprites({
      name: 'blightSpores',
      sprite: 'mote',
      at: startT + 0.03,
      dur: emitDur,
      rate: (spores / emitDur) * n,
      life: [0.24, 0.38],
      from: { shape: 'box', w: span * 0.92, h: 0.95, at: [0, 0.15] },
      dir: UP,
      spread: 1.35,
      speed: [0.3, 0.85],
      gravity: -1.25,
      drag: 1.5,
      wobble: { amp: calm ? 0.03 : 0.18, freq: 3.0 },
      size: [0.058 * Math.sqrt(eWidth), 0.105 * Math.sqrt(eWidth)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.76, 0.72], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.12, 0.44),
      color: ['accent', 'core', 'secondary'],
      glow: soft ? 0.88 : 0.1,
    });
  }

  // ---- 6. Moody inward-creeping blight light pulsing across the wheat edge ----
  fx.light({
    name: 'light',
    pos: [0, 0.1],
    color: 'accent',
    intensity: (u) => {
      const up = ease.out(clamp01(u / 0.16));
      const dn = 1 - ease.in(clamp01((u - 0.74) / 0.16));
      return 0.78 * up * dn * Math.min(1.35, 0.75 + 0.3 * eWidth);
    },
    radius: span * 0.95,
  });

  // ---- Dry rustling wind, stalk snap, and hollow blight-convergence chime ----
  fx.sound('sweep', { at: 0.04, pitch: 0.78 * Math.min(1.2, 0.72 + 0.28 * bSpeed), volume: 0.34 });
  fx.sound('zap', { at: 0.18, pitch: 0.82, volume: 0.24 });
  fx.sound('sparkle', { at: Math.min(marchEndT, DUR * 0.75), pitch: 0.74, volume: 0.28 });

  if (!calm) {
    fx.feel({ at: startT, shake: 0.05 });
  }
}

export default defineEffect({
  id: 'debuff.withering-field-edge-hex',
  title: 'Withering Field Edge Hex',
  category: 'debuff',
  source: 'withering-field-edge-hex/wheat-edge-browning-march',
  use: 'A crop-blight curse creeps inward from the outer hedge edges of a wheat band, draining its living sheen, browning each stalk, and bowing the ears into dry straw.',
  find: {
    en: ['wheat blight', 'withering hex', 'crop curse', 'field edge', 'browning wheat', 'dry stalks', 'wilt curse', 'harvest blight'],
    zh: ['枯萎田缘咒', '麦田枯萎', '田埂枯咒', '庄稼枯萎', '枯草诅咒'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DUR,
  extent: 2.05,
  center: [0, 0.1],
  extentMax: 2.95,
  elemental: true,
  params: {
    browningSpeed: { default: 1.0, min: 0.55, max: 1.75, about: 'How swiftly the withering blight marches inward from the outer hedge edges across the wheat stalks.' },
    edgeWidth: { default: 1.0, min: 0.45, max: 1.85, about: 'Breadth and boldness of the glowing blight-front band and creeping hedge-hex tendrils.' },
    sheenLoss: { default: 1.0, min: 0.25, max: 1.85, about: 'How starkly the living sheen drains from the wheat ears as the blight dims them to dry straw.' },
    stalkCount: { default: 7, min: 3, max: 7, about: 'Number of tall wheat stalks standing along the field edge; rounded to a whole number.' },
    fieldSpan: { default: 2.35, min: 1.45, max: 3.1, about: 'Horizontal width of the wheat edge band and tilled furrow rim, in units.' },
    droopAmount: { default: 1.0, min: 0.25, max: 1.8, about: 'How deeply each wheat stalk bends and wilts once the browning front passes over it.' },
    chaffCount: { default: 20, min: 0, max: 42, about: 'Dry husks and withered grain chaff flaking off the bowing wheat under gravity; 0 for none.' },
    sporeCount: { default: 16, min: 0, max: 36, about: 'Pale blight spores and dry curse motes rising off the hexed field edge; 0 for none.' },
  },
  variants: {
    wheatBlight: {
      about: 'Classic hedge-line wheat hex: sunlit gold stalks turning rust-brown inward with drifting dry chaff.',
      colors: ['#e8c448', '#784220', '#96e85a'],
      params: { stalkCount: 7, droopAmount: 1.35, chaffCount: 28 },
    },
    violetMildew: {
      about: 'Supernatural dusk curse: pale rye stalks overtaken by a brisk violet-and-crimson creeping hex edge.',
      colors: ['#c8ff7a', '#522266', '#ff4791'],
      params: { browningSpeed: 1.5, edgeWidth: 1.65, sporeCount: 32 },
      speed: 1.15,
    },
    frostWilt: {
      about: 'Sudden black-frost snap sweeping swiftly from the hedge rims, draining icy sheen with heavy falling chaff.',
      colors: ['#74e8ff', '#274263', '#e8faff'],
      params: { browningSpeed: 1.65, sheenLoss: 1.75, chaffCount: 38, sporeCount: 0 },
      parts: { blightSpores: { off: true } },
    },
    droughtCrawl: {
      about: 'Slow sun-baked drought wilting five tall stalks deeply across a wide field edge with parched dust.',
      colors: ['#d4b84a', '#5c3c1e', '#ffb84d'],
      params: { stalkCount: 5, fieldSpan: 2.95, browningSpeed: 0.65, droopAmount: 1.7 },
      speed: 0.85,
    },
    bareStalks: {
      about: 'Pure standing wheat stalks bowing and browning in mid-air with the furrow bed and spores switched off.',
      params: { stalkCount: 7, droopAmount: 1.45, edgeWidth: 1.4, sporeCount: 0 },
      parts: { furrowBed: { off: true }, blightSpores: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
