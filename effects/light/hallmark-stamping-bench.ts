import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { benchLampBeam, hallmarkGlint, hallmarkPunches, hallmarkRack } from '../../shapes/light-hallmark-stamping-bench.ts';

type Params =
  | 'letterHeight'
  | 'rackGap'
  | 'glintSweep'
  | 'punchCount'
  | 'punchHeight'
  | 'glintSize'
  | 'beamWidth'
  | 'dustCount';

const DURATION = 1.35;

/** Reveal curve for the rack: opens slightly ahead of the punches and stays steady until they retract. */
function rackReveal(u: number, flat: boolean): number {
  if (u < 0.11) return ease.outCubic(u / 0.11);
  if (u < 0.82) return 1;
  if (u < 0.94) {
    const k = 1 - ease.inCubic((u - 0.82) / 0.12);
    return flat && k < 0.16 ? 0 : k;
  }
  return 0;
}

/** Reveal curve for the upright punches: slides cleanly out of the rack slots and retracts back inside before the rack closes. */
function punchReveal(u: number, flat: boolean): number {
  if (u < 0.15) return ease.outCubic(u / 0.15);
  if (u < 0.77) return 1;
  if (u < 0.90) {
    const k = 1 - ease.inCubic((u - 0.77) / 0.13);
    return flat && k < 0.16 ? 0 : k;
  }
  return 0;
}

function buildBench(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const count = Math.round(fx.p.punchCount);
  const gap = fx.p.rackGap;
  const halfSpan = 0.5 * (count - 1) * gap;
  const punchH = fx.p.punchHeight;
  const letterH = fx.p.letterHeight;
  const sweepRate = fx.p.glintSweep;
  const beamW = fx.p.beamWidth;
  const glintSz = fx.p.glintSize * (calm ? 0.68 : 1);

  // Vertical layout centered cleanly around y = 0, with generous quad margins so no shape clips its border.
  const rackY = -0.88;
  const rackHalfH = 0.38;
  const rackHalfW = (halfSpan + 0.54) / 0.78;
  const punchHalfW = Math.min(gap * 0.42, 0.25);
  const punchBaseY = rackY + rackHalfH * 0.52;
  const punchHalfH = (punchH * 0.58) / 0.84;
  const punchCenterY = punchBaseY + punchH * 0.52;
  const rowHalfW = halfSpan + 0.64;
  const tipY = punchBaseY + punchH * 0.76;

  // Sweep window in seconds: faster glintSweep speeds up the left-to-right lamp swing.
  const sweepStart = 0.12;
  const sweepDur = (calm ? 0.84 : 0.78) / Math.pow(sweepRate, 0.45);
  const sweepEnd = Math.min(1.04, sweepStart + sweepDur);
  const sweepTravel = halfSpan + 0.54;

  // Exact inverse of ease.inOut so every glint star fires at the exact millisecond the lamp cone crosses punch i.
  const invInOut = (y: number): number => {
    const c = clamp01(y);
    return c < 0.5 ? Math.sqrt(c * 0.5) : 1 - Math.sqrt((1 - c) * 0.5);
  };
  const lampProgress = (tSec: number): number =>
    ease.inOut(clamp01((tSec - sweepStart) / Math.max(0.18, sweepEnd - sweepStart)));
  const lampWorldX = (tSec: number): number => lerp(-sweepTravel, sweepTravel, lampProgress(tSec));

  // Normalized beam width in row UV space.
  const beamUvW = ((0.40 + 0.10 * sweepRate) * beamW) / Math.max(rowHalfW, 0.6);
  const rackBeamUvW = ((0.46 + 0.10 * sweepRate) * beamW) / Math.max(rackHalfW, 0.6);
  const rackSpanRatio = halfSpan / Math.max(rackHalfW, 0.4);
  const rowSpanRatio = halfSpan / Math.max(rowHalfW, 0.4);

  // 1. Swinging overhead bench lamp shade and angled light cone (behind punches).
  const beamBoxW = rowHalfW + 0.62;
  const beamBoxH = 1.32 + 0.26 * (punchH - 1.2);
  const beamCenterY = 0.28 + 0.14 * (punchH - 1.2);
  const beamDur = Math.min(1.16, sweepEnd + 0.16);
  fx.shape(benchLampBeam, {
    name: 'lampBeam',
    at: 0.04,
    dur: beamDur,
    pos: [0, beamCenterY],
    size: [beamBoxW, beamBoxH],
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: calm ? 0.45 : 0.78,
    alpha: flat ? fade(0.06, 0) : fade(0.12, 0.24),
    p: {
      swing: (u) => lampProgress(0.04 + u * beamDur) * 2 - 1,
      width: 0.58 * beamW,
      sweepSpan: Math.min(beamBoxW / Math.max(beamBoxH, 0.5) * 0.84, sweepTravel / Math.max(beamBoxH, 0.6)),
      strength: (u) => {
        const env = u < 0.16 ? ease.outCubic(u / 0.16) : u < 0.80 ? 1 : 1 - ease.inCubic((u - 0.80) / 0.20);
        const s = env * (calm ? 0.78 : 1);
        return flat && s < 0.16 ? 0 : s;
      },
    },
  });

  // 2. Slotted wooden rack on the bench.
  const benchDur = 1.24;
  fx.shape(hallmarkRack, {
    name: 'rack',
    at: 0,
    dur: benchDur,
    pos: [0, rackY],
    size: [rackHalfW, rackHalfH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.22,
    alpha: flat ? 1 : fade(0.08, 0.18),
    p: {
      count,
      spanRatio: rackSpanRatio,
      slotW: punchHalfW / Math.max(rackHalfW, 0.4),
      lampX: (u) => lampWorldX(u * benchDur) / Math.max(rackHalfW, 0.4),
      beamW: rackBeamUvW,
      reveal: (u) => rackReveal(u, flat),
    },
  });

  // 3. Row of short upright steel punches with raised hallmark letters catching the light left to right.
  fx.shape(hallmarkPunches, {
    name: 'punches',
    at: 0.03,
    dur: benchDur - 0.06,
    pos: [0, punchCenterY],
    size: [rowHalfW, punchHalfH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.52,
    alpha: flat ? 1 : fade(0.08, 0.18),
    p: {
      count,
      spanRatio: rowSpanRatio,
      slotW: punchHalfW / Math.max(rowHalfW, 0.4),
      letterH,
      lampX: (u) => lampWorldX(0.03 + u * (benchDur - 0.06)) / Math.max(rowHalfW, 0.4),
      beamW: beamUvW,
      reveal: (u) => punchReveal(u, flat),
    },
  });

  // 4. Specular highlight ribbon gliding cleanly across the crest of the raised letter faces from left to right.
  const ribbonDur = Math.max(0.32, sweepEnd - sweepStart);
  const ribWidth = (0.16 + 0.09 * glintSz) * (pixel ? 1.15 : 1);
  fx.ribbon({
    name: 'glintSweep',
    at: sweepStart,
    dur: ribbonDur,
    segments: 24,
    path: (s) => [lerp(-halfSpan - 0.16, halfSpan + 0.16, s), tipY + Math.sin(s * Math.PI) * 0.05],
    head: ramp(0.08, 1, ease.inOut),
    tail: ramp(0, 0.98, ease.inOut),
    width: (u) => {
      const env = u < 0.15 ? ease.out(u / 0.15) : u < 0.78 ? 1 : 1 - ease.in((u - 0.78) / 0.22);
      const w = ribWidth * env * (calm ? 0.65 : 1);
      return flat && w < 0.04 ? 0 : w;
    },
    taper: (s) => Math.sin(clamp01(s) * Math.PI),
    color: ['secondary', 'accent', 'core'],
    alpha: flat ? 1 : fade(0.08, 0.22),
    glow: 0.92,
  });

  // 5. Pinned four-point specular glints popping one after another on each letter face from left to right.
  const glintDur = calm ? 0.22 : 0.28;
  const glintRadius = (0.46 + 0.10 * letterH) * glintSz * (pixel ? 0.95 : 1) * k;
  const rotBase = fx.rand.range(-0.18, 0.18);
  for (let i = 0; i < count; i += 1) {
    const px = -halfSpan + i * gap;
    const normX = (px + sweepTravel) / (2 * sweepTravel);
    const hitAt = lerp(sweepStart, sweepEnd, invInOut(normX));
    const safeDur = Math.min(glintDur, Math.max(0.12, 1.20 - hitAt));
    fx.shape(hallmarkGlint, {
      name: 'glints',
      at: hitAt,
      dur: safeDur,
      pos: [px, tipY],
      size: glintRadius,
      rot: calm ? 0 : ramp(rotBase - 0.25, rotBase + 0.35, ease.outCubic),
      color: 'core',
      color2: 'accent',
      color3: 'primary',
      glow: 1,
      alpha: flat ? 1 : fade(0.08, 0.35),
      p: {
        open: (u) => {
          const v = u < 0.24 ? ease.outCubic(u / 0.24) : 1 - ease.in((u - 0.24) / 0.76);
          return flat && v < 0.18 ? 0 : v;
        },
        sharp: 1.8,
      },
    });
  }

  // 6. Lit silver specks and floating bench dust motes catching the swinging lamp light (real gravity & wind).
  const dustTotal = fx.p.dustCount * fx.intensity * (calm ? 0.45 : 1);
  if (dustTotal >= 0.5) {
    const speckCount = Math.max(1, dustTotal * 0.55);
    const moteCount = Math.max(1, dustTotal * 0.45);
    const emitWin = Math.max(0.24, sweepEnd - sweepStart - 0.12);
    const speckSize = flat
      ? keys([0, 0.4], [0.22, 1], [0.68, 0.55], [0.681, 0])
      : keys([0, 0.35], [0.2, 1], [1, 0]);
    const moteSize = flat
      ? keys([0, 0.5], [0.25, 1], [0.72, 0.5], [0.721, 0])
      : keys([0, 0.4], [0.25, 1], [1, 0]);

    // Falling silver filing specks glinting off the raised tips onto the bench.
    fx.sprites({
      name: 'dust',
      sprite: 'spark',
      at: sweepStart + 0.04,
      emit: emitWin,
      count: speckCount,
      life: [0.26, 0.44],
      from: { shape: 'line', from: [-halfSpan, tipY], to: [halfSpan, tipY] },
      dir: Math.PI * 0.38,
      spread: 1.5,
      speed: [0.45, 1.35],
      drag: 2.2,
      gravity: 3.6,
      size: [0.06, 0.10],
      aspect: pixel ? [1, 1.2] : [1.4, 2.4],
      sizeOver: speckSize,
      color: ['core', 'primary', 'accent'],
      alphaOver: flat ? fade(0, 0) : fall(0.35),
      glow: 0.95,
    });

    // Buoyant warm dust motes drifting up gently inside the lamp beam.
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      at: sweepStart,
      emit: emitWin,
      count: moteCount,
      life: [0.32, 0.50],
      from: { shape: 'box', w: halfSpan * 1.9, h: 0.55, at: [0, tipY + 0.18] },
      dir: Math.PI * 0.5,
      spread: 1.8,
      speed: [0.25, 0.85],
      drag: 2.4,
      gravity: -0.9,
      size: [0.065, 0.115],
      sizeOver: moteSize,
      color: ['accent', 'primary', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.35),
      glow: 0.8,
    });
  }

  // 7. Bench lamp light, subtle tactile feel, and sequential chime audio.
  fx.light({
    name: 'lampLight',
    at: sweepStart,
    dur: Math.min(1.08, sweepEnd - sweepStart + 0.16),
    pos: [0, tipY + 0.2],
    color: 'accent',
    intensity: (u) => 1.45 * fade(0.18, 0.3)(u),
    radius: 4.5,
  });

  if (!calm) {
    fx.feel({ at: lerp(sweepStart, sweepEnd, 0.5), shake: 0.04, zoom: 0.018 });
  }

  fx.sound('sweep', { at: sweepStart, pitch: 0.95, volume: 0.35 });
  const chimeCount = 3;
  for (let c = 0; c < chimeCount; c += 1) {
    const f = (c + 0.5) / chimeCount;
    fx.sound('sparkle', {
      at: lerp(sweepStart + 0.04, sweepEnd - 0.06, f),
      pitch: 0.96 + c * 0.16,
      volume: 0.42,
    });
  }
}

export default defineEffect({
  id: 'light.hallmark-stamping-bench',
  title: 'Hallmark Stamping Bench',
  category: 'light',
  kind: 'sweep',
  objects: ['rack', 'punches'],
  use: 'A silversmith bench lamp sweeps across a wooden rack of upright steel letter punches so their raised tips glint left to right.',
  find: {
    en: ['hallmark stamping bench', 'punch rack', 'steel punches', 'raised letters', 'lamp sweep', 'glint row', 'silversmith'],
    zh: ['印记打标台', '钢印排架', '字母钢印', '台灯扫光', '金属反光'],
  },
  events: ['ui.confirm', 'ui.select', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  extentMax: 4.1,
  source: 'hallmark-stamping-bench/punch-rack-letter-row',
  params: {
    letterHeight: { default: 1, min: 0.55, max: 1.45, about: 'Height of the raised hallmark letters on each steel punch tip.' },
    rackGap: { default: 0.60, min: 0.42, max: 0.78, about: 'Spacing between adjacent upright punches along the wooden rack, in units.' },
    glintSweep: { default: 1, min: 0.55, max: 1.65, about: 'Speed and sweep breadth of the swinging bench lamp across the letter row.' },
    punchCount: { default: 6, min: 4, max: 8, about: 'How many upright steel punches stand in the wooden rack, from 4 to 8.' },
    punchHeight: { default: 1.22, min: 0.80, max: 1.65, about: 'How tall the upright steel punches stand above the wooden rack, in units.' },
    glintSize: { default: 1, min: 0.5, max: 1.75, about: 'Size of the specular starburst glints and highlight ribbon across the letter tips.' },
    beamWidth: { default: 1, min: 0.5, max: 1.6, about: 'Width of the swinging overhead bench lamp cone; wider bathes more punches at once.' },
    dustCount: { default: 14, min: 0, max: 28, about: 'How many glinting silver specks and lamp dust motes drift around the bench; 0 for none.' },
  },
  variants: {
    goldsmith: {
      about: 'Warm burnished gold light with broad glints across a tall master row of eight punches.',
      colors: ['#ffd15c', '#9c5618', '#fff0a6', '#ffffff'],
      params: { punchCount: 8, letterHeight: 1.3, glintSize: 1.4, beamWidth: 1.35, dustCount: 22 },
      glow: 1.25,
    },
    moonlight: {
      about: 'A cool silver-blue narrow spotlight sweeping slowly over five compact punches with fine dust.',
      colors: ['#90c4ff', '#354d7a', '#d8f3ff', '#ffffff'],
      params: { punchCount: 5, rackGap: 0.48, glintSweep: 0.65, beamWidth: 0.6, dustCount: 8 },
      speed: 0.75,
    },
    quickInspect: {
      about: 'A brisk, crisp pass over four wide-spaced punches with no floating dust for fast UI feedback.',
      colors: ['#7cf5d4', '#2a5f6b', '#ffe86b', '#ffffff'],
      params: { punchCount: 4, rackGap: 0.74, glintSweep: 1.55, punchHeight: 0.92, dustCount: 0 },
      parts: { dust: { off: true } },
      speed: 1.35,
      volume: 0.7,
    },
    forgeAmber: {
      about: 'Deep forge-lit copper and ember tones with dramatic tall punches, dense sparks, and a warm lamp sweep.',
      colors: ['#ff7a33', '#7a2c16', '#ffd266', '#fff6dc'],
      params: { punchCount: 7, punchHeight: 1.5, letterHeight: 1.35, glintSize: 1.5, dustCount: 24 },
      parts: { lampBeam: { brightness: 1.2 } },
    },
    warmBenchLamp: {
      about: 'Warm amber overhead lamplight rocking gently across an empty wooden bench with a broad golden beam.',
      colors: ['#ff8c24', '#6e3a1a', '#ffb838', '#ffebb0'],
      params: { punchCount: 6, rackGap: 0.62, glintSweep: 0.55, punchHeight: 0.88, beamWidth: 1.58, dustCount: 0 },
      parts: {
        punches: { off: true },
        glints: { off: true },
        glintSweep: { off: true },
        dust: { off: true },
        lampBeam: { saturation: 1.25, brightness: 1.05 },
      },
      speed: 0.78,
      glow: 1.15,
    },
  },
  build(fx) {
    buildBench(fx, false);
  },
  reduced(fx) {
    buildBench(fx, true);
  },
});
