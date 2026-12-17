import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { leatherPouch, membraneLeaf, windowShaft } from '../../shapes/ambient-gold-beating-stacks.ts';

type Params =
  | 'membraneSheen'
  | 'foldSpeed'
  | 'packetCount'
  | 'sheetSize'
  | 'fanSpread'
  | 'beamWidth'
  | 'moteCount';

function buildGoldBeating(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const s = fx.p.sheetSize * k;
  const sheen = fx.p.membraneSheen;
  const speed = fx.p.foldSpeed;
  const count = Math.round(fx.p.packetCount);
  const spread = fx.p.fanSpread;
  const beamW = fx.p.beamWidth;

  // Cascade timing across duration (1.55 s): fills the whole beat cleanly at default speed (~1.42 s),
  // speeds up visibly at high foldSpeed, and still finishes cleanly before 1.55 s at slowest speed (0.5).
  const cascadeSpan = Math.min(0.68, 0.56 / Math.pow(speed, 0.55));
  const unfoldDur = Math.min(0.54, 0.44 / Math.pow(speed, 0.62));
  const holdAfter = calm ? 0.42 : Math.min(0.54, 0.52 / Math.pow(speed, 0.40));
  const totalEnd = Math.min(1.46, 0.08 + cascadeSpan * 0.62 + unfoldDur + holdAfter);

  // Slanted workshop window-light shaft falling across the bench (opens right as the pouch lifts open).
  const shaftW = (flat ? 0.34 : 0.46) * beamW;
  const shaftStart = 0.06;
  const shaftDur = Math.max(0.5, totalEnd - shaftStart - 0.06);
  fx.shape(windowShaft, {
    name: 'windowBeam',
    at: shaftStart,
    dur: shaftDur,
    pos: [0.14 * s, 0.22 * s],
    size: [1.30 * s * (0.72 + 0.28 * beamW), 1.42 * s],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat
      ? keys([0, 0.88], [0.80, 0.88], [0.92, 0])
      : keys([0, 0], [0.14, 0.72 * Math.min(1.25, 0.55 + 0.45 * sheen)], [0.78, 0.66 * Math.min(1.25, 0.55 + 0.45 * sheen)], [1, 0]),
    glow: flat ? 0 : 0.78,
    p: {
      width: flat
        ? keys([0, 0.14 * shaftW], [0.14, shaftW], [0.76, shaftW], [0.90, 0])
        : keys([0, 0.55 * shaftW], [0.16, shaftW], [0.78, shaftW], [1, 0.18 * shaftW]),
      angle: -0.44,
      sheen,
      solid: flat ? 1 : 0,
    },
  });

  // Bench illumination for lit 3D hosts, sharing the windowBeam part name.
  fx.light({
    name: 'windowBeam',
    at: shaftStart,
    dur: shaftDur,
    color: 'accent',
    intensity: keys([0, 0], [0.18, 0.9 * sheen], [0.78, 0.72 * sheen], [1, 0]),
    radius: 2.8 * s,
    pos: [0.12 * s, 0.12 * s],
  });

  // Wooden bench top & stitched leather pouch resting on the lower-left edge.
  const pouchDur = Math.min(1.46, totalEnd);
  const pouchAnchor: readonly [number, number] = [0.02 * s, -0.34 * s];
  const pouchMouth: readonly [number, number] = [-0.52 * s, -0.22 * s];
  const pouchSizeCurve = flat
    ? keys([0, 0.45], [0.08, 1], [0.84, 1], [0.94, 0.48], [0.945, 0])
    : keys([0, 0.52], [0.10, 1], [0.84, 1], [1, 0.74]);
  fx.shape(leatherPouch, {
    name: 'pouch',
    at: 0,
    dur: pouchDur,
    pos: pouchAnchor,
    size: [(u) => 1.28 * s * pouchSizeCurve(u), (u) => 0.80 * s * pouchSizeCurve(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? fade(0, 0) : fade(0.06, 0.20),
    glow: flat ? 0 : 0.14,
    p: {
      open: calm
        ? keys([0, 0.72], [0.18, 0.96], [0.82, 0.96], [1, 0.4])
        : keys([0, 0.15], [0.12, 1.0], [0.80, 1.0], [0.93, 0.28], [1, 0.12]),
      clasp: 0.68 + 0.35 * sheen,
      solid: flat ? 1 : 0,
    },
  });

  // Ox-gut membrane leaves lifted from the leather pouch and unfolded one layer at a time across the bench.
  const nLeaves = Math.max(2, count);
  for (let i = 0; i < nLeaves; i += 1) {
    const frac = nLeaves > 1 ? i / (nLeaves - 1) : 0.5;
    const tStart = 0.05 + frac * cascadeSpan * 0.62;
    const leafEnd = Math.min(1.46, Math.max(tStart + unfoldDur + 0.34, totalEnd - (1 - frac) * 0.05));
    const leafDur = Math.max(0.42, leafEnd - tStart);
    const unfoldU = clamp01(unfoldDur / leafDur);

    // Step leaves across the wooden bench from center-left to right-upper so every unfolded layer stays readable.
    const tx = (-0.12 + frac * 0.76 * spread) * s;
    const ty = (-0.24 + frac * 0.42 * (0.55 + 0.45 * spread)) * s;
    const sx = pouchMouth[0];
    const sy = pouchMouth[1] + 0.06 * s;
    const liftAmp = (calm ? 0.14 : 0.54) * s * (0.85 + 0.3 * frac);
    const baseLeafSize = (1.0 + 0.05 * (1 - frac)) * s;
    const tilt = (frac - 0.45) * 0.12 * spread;

    const leafScale = (u: number): number => {
      if (u < 0.12) return baseLeafSize * lerp(0.32, 1.0, ease.outCubic(u / 0.12));
      if (u > 0.84) {
        const out = (u - 0.84) / 0.16;
        if (flat) return out > 0.76 ? 0 : baseLeafSize * lerp(1.0, 0.46, out / 0.76);
        return baseLeafSize * lerp(1.0, 0.82, ease.in(out));
      }
      return baseLeafSize;
    };

    fx.shape(membraneLeaf, {
      name: 'membranes',
      at: tStart,
      dur: leafDur,
      pos: (u) => {
        const travel = clamp01(u / Math.max(0.18, unfoldU * 0.80));
        const e = ease.outCubic(travel);
        const arc = Math.sin(travel * Math.PI) * liftAmp;
        const settleDrop = u > 0.84 ? -0.09 * s * ((u - 0.84) / 0.16) : 0;
        return [lerp(sx, tx, e), lerp(sy, ty, e) + arc + settleDrop];
      },
      size: leafScale,
      rot: (u) => {
        const travel = clamp01(u / Math.max(0.2, unfoldU));
        return calm ? tilt : lerp(-0.20, tilt, ease.outCubic(travel));
      },
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: flat ? fade(0, 0) : keys([0, 0], [0.08, 0.95], [0.84, 0.92], [1, 0]),
      glow: flat ? 0 : 0.32 * Math.min(1.4, 0.65 + 0.35 * sheen),
      p: {
        fold: (u) => {
          if (calm) return lerp(0.68, 1.0, ease.outCubic(clamp01(u / Math.max(0.25, unfoldU))));
          const f = clamp01((u - 0.06) / Math.max(0.2, unfoldU * 0.90));
          return lerp(0.06, 1.0, ease.outCubic(f));
        },
        sheen: (u) => {
          const peak = Math.sin(clamp01(u / Math.max(0.25, unfoldU * 1.15)) * Math.PI);
          return sheen * (0.55 + 0.88 * peak);
        },
        sweep: (u) => lerp(-1.0, 1.1, ease.inOut(clamp01(u / Math.max(0.3, unfoldU * 1.25)))),
        curl: (u) => (calm ? 0.1 : Math.sin(clamp01(u / Math.max(0.2, unfoldU)) * Math.PI)),
        solid: flat ? 1 : 0,
      },
    });
  }

  // Graceful pearly unfold-arc ribbons tracing the lifting edge of the unfolding sheets.
  const arcCount = calm ? 2 : Math.min(4, Math.max(2, Math.round(nLeaves * 0.65)));
  for (let i = 0; i < arcCount; i += 1) {
    const frac = arcCount > 1 ? i / (arcCount - 1) : 0.5;
    const aStart = 0.10 + frac * cascadeSpan * 0.58;
    const aDur = Math.min(0.54, unfoldDur * 0.98);
    const rx = (0.58 + 0.24 * spread) * s;
    const ry = (calm ? 0.26 : 0.60) * s;
    const ox = (-0.06 + frac * 0.64 * spread) * s;
    const oy = (-0.12 + frac * 0.36 * (0.6 + 0.4 * spread)) * s;
    const ribbonW = (flat ? 0.095 : 0.08) * s * (0.65 + 0.35 * sheen);

    fx.ribbon({
      name: 'foldArcs',
      at: aStart,
      dur: aDur,
      path: (t, u) => {
        const ang = lerp(Math.PI * 0.94, Math.PI * 0.04, t);
        const swell = 1.0 + 0.14 * Math.sin(u * Math.PI);
        return [ox + Math.cos(ang) * rx * swell, oy + Math.sin(ang) * ry * swell];
      },
      head: ramp(0, 1, ease.outCubic),
      tail: keys([0, 0], [0.26, 0], [1, 1]),
      width: (u) => ribbonW * bump(0.36)(u) * (1 - u * 0.85),
      taper: (t) => Math.sin(t * Math.PI),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : fade(0.12, 0.35),
      glow: flat ? 0 : 0.78,
      segments: 16,
    });
  }

  // Pearly light-catch glints rising gently into the window shaft as leaves unfold (real negative gravity).
  const glintCount = Math.max(3, Math.round((5 + nLeaves * 1.5) * (0.5 + 0.5 * sheen) * fx.intensity * (pixel ? 0.7 : 1)));
  const glintEmit = Math.min(0.76, cascadeSpan * 0.62 + unfoldDur * 0.36);
  const glintColors: readonly Role[] = ['core', 'accent', 'primary'];
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    at: 0.12,
    count: calm ? Math.max(2, glintCount * 0.5) : glintCount,
    emit: glintEmit,
    life: [0.32, 0.54],
    from: { shape: 'box', w: 0.92 * s * (0.65 + 0.35 * spread), h: 0.50 * s, at: [0.12 * s, 0.04 * s] },
    dir: Math.PI / 2,
    spread: 1.5,
    speed: calm ? [0.25, 0.65] : [0.5, 1.35],
    drag: 2.2,
    gravity: -1.5,
    size: pixel ? [0.09 * s, 0.15 * s] : [0.10 * s, 0.20 * s],
    sizeOver: flat ? keys([0, 0.2], [0.3, 1], [0.7, 0.5], [0.71, 0]) : bump(0.28),
    rot: pixel ? 0 : [0, 1.57],
    spin: pixel ? 0 : [-2.2, 2.2],
    color: glintColors,
    glow: flat ? 0 : 0.88,
    alphaOver: flat ? fade(0, 0) : fade(0.12, 0.38),
  });

  // Workshop bench dust motes lofted by the unfolding draft and settling back under real gravity.
  if (fx.p.moteCount >= 1) {
    const dustN = fx.p.moteCount * fx.intensity * (calm ? 0.55 : 1) * (pixel ? 0.75 : 1);
    const dustSize = flat
      ? keys([0, 0.4], [0.22, 1], [0.68, 0.65], [0.80, 0.45], [0.805, 0])
      : keys([0, 0.35], [0.22, 1], [0.72, 0.8], [1, 0]);
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      at: 0.10,
      count: dustN,
      emit: Math.min(0.64, cascadeSpan * 0.58 + 0.18),
      life: [0.42, 0.68],
      from: { shape: 'box', w: 1.05 * s * (0.65 + 0.35 * spread), h: 0.36 * s, at: [0.10 * s, -0.10 * s] },
      dir: Math.PI / 2,
      spread: 1.85,
      speed: calm ? [0.6, 1.25] : [1.15, 2.35],
      drag: 1.35,
      gravity: 2.6,
      size: [0.06 * s, 0.115 * s],
      sizeOver: dustSize,
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.72,
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.35),
      wobble: calm ? undefined : { amp: 0.14, freq: 3.5 },
    });
  }

  // Quiet tactile workshop audio & subtle focus breath.
  fx.sound('whoosh', { at: 0.06, pitch: 1.25, volume: 0.42 });
  fx.sound('sweep', { at: 0.22, pitch: 1.4, volume: 0.38 });
  fx.sound('sparkle', { at: Math.min(0.95, 0.18 + unfoldDur * 0.75), pitch: 1.18, volume: 0.34 });
  fx.feel({ at: 0.10, shake: 0.02, zoom: 0.018 });
}

export default defineEffect({
  id: 'ambient.gold-beating-stacks',
  title: 'Gold Beating Stacks',
  category: 'ambient',
  kind: 'peel',
  objects: ['pouch', 'membranes'],
  use: 'A bundle of thin ox-gut membranes lifts from a leather pouch and unfolds one layer at a time on a wooden bench, catching window light with a pearly sheen before settling flat.',
  find: {
    en: [
      'gold beating stacks',
      'ox-gut membranes',
      'leather pouch',
      'unfolding parchment',
      'pearly sheen',
      'workshop bench',
      'gold leaf craft',
      'packet opening',
    ],
    zh: ['捶金箔叠层', '牛肠膜包', '皮囊展膜', '珍珠光泽', '工坊木案', '金箔工艺'],
  },
  events: ['chest.open', 'pickup.item'],
  timing: 'once',
  duration: 1.55,
  extent: 1.68,
  extentMax: 2.75,
  center: [0.06, -0.02],
  elemental: true,
  source: 'gold-beating-stacks/gut-membrane-packet-opening',
  params: {
    membraneSheen: {
      default: 1.0,
      min: 0.25,
      max: 1.9,
      about: 'Strength and brightness of the pearly window-light sheen across each unfolding membrane and shaft.',
    },
    foldSpeed: {
      default: 1.0,
      min: 0.5,
      max: 1.8,
      about: 'How briskly each membrane leaf lifts and unfolds flat onto the bench; higher finishes unfolding earlier.',
    },
    packetCount: {
      default: 4,
      min: 2,
      max: 7,
      about: 'How many ox-gut membrane layers lift out of the pouch and unfold one after another.',
    },
    sheetSize: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Size of the leather pouch, unfolding membranes and window-light shaft on the bench.',
    },
    fanSpread: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'How wide the unfolded membranes fan out across the bench as they settle.',
    },
    beamWidth: {
      default: 1.0,
      min: 0.35,
      max: 1.7,
      about: 'Width of the slanted window-light shaft falling across the bench.',
    },
    moteCount: {
      default: 14,
      min: 0,
      max: 30,
      about: 'How many fine workshop dust motes lift off the bench and settle back under gravity; 0 for none.',
    },
  },
  variants: {
    gilded: {
      about: 'A warm gold-leaf workshop finish with amber membranes, rich pearly sheen and bright dust in a wide sunbeam.',
      colors: ['#ffd66b', '#8f5222', '#fff4c2'],
      params: { membraneSheen: 1.65, beamWidth: 1.45, moteCount: 24, packetCount: 5 },
    },
    silverVellum: {
      about: 'Cool silver-blue parchment leaves unfolding briskly in a narrow moonlit shaft for arcane or cold craft benches.',
      colors: ['#cfe6ff', '#4b5b7a', '#8cf0ff'],
      params: { foldSpeed: 1.55, beamWidth: 0.55, fanSpread: 1.4, membraneSheen: 1.4 },
      speed: 1.2,
    },
    grandBundle: {
      about: 'A ceremonial stack of seven wide membranes fanning slowly across the bench with abundant workshop dust.',
      params: { packetCount: 7, sheetSize: 1.25, fanSpread: 1.55, foldSpeed: 0.7, moteCount: 26 },
      scale: 1.15,
      volume: 1.2,
    },
    quickInspect: {
      about: 'A compact, rapid peek at two sheets with the window beam turned off, for brisk crafting previews.',
      params: { packetCount: 2, sheetSize: 0.78, fanSpread: 0.6, foldSpeed: 1.75, moteCount: 4 },
      parts: { windowBeam: { off: true } },
      speed: 1.35,
      volume: 0.7,
    },
    wrappingSheets: {
      about: 'Pale crinkly wrapping paper sheets peeling open and flattening one after another, with a soft sheen and no window beam.',
      colors: ['#f1e6d0', '#a8946f', '#ffffff'],
      params: { packetCount: 5, sheetSize: 1.15, fanSpread: 1.3, foldSpeed: 1.4, membraneSheen: 0.55, moteCount: 3 },
      parts: { windowBeam: { off: true } },
      speed: 1.25,
    },
    dampSheet: {
      about: 'A damp blue-green sheet slowly opens in two folds as a watery highlight slides across it.',
      colors: ['#87c4c0', '#365f69', '#e4fffb'],
      params: { packetCount: 2, sheetSize: 0.84, fanSpread: 0.35, foldSpeed: 0.5, membraneSheen: 1.75, moteCount: 0 },
      parts: {
        membranes: { size: 2 },
        pouch: { off: true }, windowBeam: { off: true }, foldArcs: { off: true }, glints: { off: true },
      },
      speed: 0.55,
      glow: 0.04,
    },
    creasedParchment: {
      about: 'Warm aged parchment sheets unfolding flat with crisp creases, matte paper tones and light dust, with no pouch or window beam.',
      colors: ['#e8d5b0', '#8c6e46', '#f7ebd2'],
      params: { packetCount: 2, sheetSize: 1.35, fanSpread: 0.55, foldSpeed: 0.85, membraneSheen: 0.35, moteCount: 6 },
      parts: { pouch: { off: true }, windowBeam: { off: true }, glints: { off: true } },
      glow: 0.15,
    },
  },
  build(fx) {
    buildGoldBeating(fx, false);
  },
  reduced(fx) {
    buildGoldBeating(fx, true);
  },
});
