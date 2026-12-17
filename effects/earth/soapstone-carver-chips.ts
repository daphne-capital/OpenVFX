import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { quarryFace, quarryFerns } from '../../shapes/earth-soapstone-carver-chips.ts';

type Params =
  | 'dustSpread'
  | 'windPull'
  | 'faceTint'
  | 'wallScale'
  | 'cutDepth'
  | 'fernReach'
  | 'powderPuffs'
  | 'chipCount';

const DURATION = 1.72;

/** Shared builder for full and reduced-motion versions (`calm` softens breeze sway, particle jitter and camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const spread = fx.p.dustSpread;
  const wind = fx.p.windPull;
  const tint = fx.p.faceTint;
  const sc = fx.p.wallScale;
  const depth = fx.p.cutDepth;
  const fernSc = fx.p.fernReach;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;

  // Spatial layout: stepped soapstone quarry wall on left, ferns nestled downhill at the quarry foot on right.
  const wallX = -0.5 * sc;
  const wallY = 0.06 * sc;
  const kerfX = wallX + 0.1 * sc;
  const kerfTopY = wallY + 0.66 * sc;
  const fernX = (0.34 + 0.38 * wind) * sc;
  const fernY = -0.38 * sc;

  // Helper so flat/pixel themes snap cleanly to 0 on exit with zero leftover specks.
  const closeScale = (u: number, closeAt: number): number => {
    if (u <= closeAt) return 1;
    const p = Math.min(1, (u - closeAt) / Math.max(0.05, 1 - closeAt));
    const s = 1 - ease.inCubic(p);
    return flat && s < 0.24 ? 0 : s;
  };

  // Saw bite progress over world time (0.06s..0.92s)
  const cutAt = 0.06;
  const cutDur = 0.84;
  const cutProg = (wt: number): number => {
    if (wt <= cutAt) return 0;
    return ease.outCubic(Math.min(1, (wt - cutAt) / cutDur));
  };

  // ---- 1. Stepped soapstone quarry wall with diagonal mineral veins and descending saw kerf
  fx.shape(quarryFace, {
    name: 'quarryWall',
    at: 0,
    dur: 1.54,
    pos: [wallX, wallY],
    size: (u) => {
      const openS = 0.5 + 0.5 * ease.outCubic(Math.min(1, u / 0.12));
      return 1.44 * sc * openS * closeScale(u, 0.79);
    },
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.09, 0.98], [0.79, 0.96], [1, 0]),
    p: {
      cut: (u) => cutProg(u * 1.54),
      tint,
      depth,
      solid: solidFlag,
    },
  });

  // ---- 2. Quarry-floor fern cluster gradually dusted with pale soapstone talc
  fx.shape(quarryFerns, {
    name: 'ferns',
    at: 0,
    dur: 1.56,
    pos: [fernX, fernY],
    size: (u) => {
      const openS = 0.52 + 0.48 * ease.outCubic(Math.min(1, u / 0.14));
      return 1.06 * sc * fernSc * openS * closeScale(u, 0.8);
    },
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    glow: soft ? 0.24 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.98], [0.8, 0.95], [1, 0]),
    p: {
      // Talc settles onto the ferns once the drifting dust sheet reaches them (~0.30s..1.05s)
      dustCoat: (u) => ease.inOut(Math.max(0, Math.min(1, (u * 1.56 - 0.3) / 0.78))),
      sway: (u) => (calm ? 0 : Math.sin(u * Math.PI * 3) * 0.5 * wind),
      solid: solidFlag,
    },
  });

  // ---- 3. Slow drifting sheet of fine soapstone talc lifting off the saw kerf and curving downhill
  const sheets: readonly [number, number, number][] = [
    [0.18, 0.0, 0.95],   // upper lifted talc veil
    [0.0, 0.09, 1.2],    // main dense kerf dust sheet
    [-0.16, 0.18, 0.9],  // lower settling powder stream
  ];
  for (let i = 0; i < sheets.length; i += 1) {
    const cfg = sheets[i];
    if (!cfg) {
      throw new Error('Missing dust sheet config');
    }
    const yOff = cfg[0] * spread * sc;
    const delay = cfg[1];
    const weight = cfg[2];

    const sheetAt = cutAt + 0.05 + delay;
    const sheetDur = 1.06 - delay * 0.35;
    const startX = kerfX + 0.05 * sc;
    const startY = kerfTopY - (0.18 + 0.18 * i) * depth * sc * 0.6 + yOff * 0.4;
    const endX = fernX + (i - 1) * 0.26 * sc * fernSc + 0.08 * sc * Math.min(1.35, wind);
    const endY = fernY + (0.14 - 0.07 * i) * sc + yOff * 0.35;

    fx.ribbon({
      name: 'dustSheet',
      at: sheetAt,
      dur: sheetDur,
      head: (u) => ease.outCubic(Math.min(1, u / 0.44)),
      tail: (u) => (u < 0.5 ? 0 : ease.inCubic((u - 0.5) / 0.5)),
      path: (s, u): Vec2 => {
        // Lifts gently off the saw cut, then drifts smoothly downhill in a wind-carried sheet onto the ferns
        const sx = startX + (endX - startX) * Math.pow(s, 0.96);
        const lift = Math.sin(s * Math.PI) * (0.14 * spread + 0.06 * wind) * sc;
        const flutter = calm ? 0 : Math.sin(s * 6.5 - u * 6 + i * 1.9) * 0.035 * spread * sc;
        const sy = startY + (endY - startY) * (0.45 * s + 0.55 * s * s) + lift + flutter;
        return [sx, sy];
      },
      width: (u) => {
        const env = keys([0, 0], [0.2, 1], [0.64, 0.82], [0.9, 0], [1, 0])(u);
        if (flat && env < 0.25) return 0;
        return (0.088 + 0.072 * spread) * weight * sc * env;
      },
      taper: (s) => 0.3 + 0.78 * Math.sin(s * Math.PI * 0.85),
      color: i === 1 ? ['primary', 'core'] : ['core', 'accent'],
      glow: soft ? 0.52 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.18, 0.68], [0.68, 0.58], [1, 0]),
    });
  }

  // ---- 4. Billowing fine talc powder cloud drifting downhill on the quarry breeze
  // Buoyant negative gravity so the fine talc lifts slowly and responds cleanly to gravity: 0 & wind.
  if (fx.p.powderPuffs > 0) {
    const puffCount = Math.max(1, Math.round(fx.p.powderPuffs * fx.intensity));
    const puffSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.7, 0.62], [1, 0])
      : keys([0, 0.35], [0.24, 1], [0.82, 0.78], [1, 0.18]);
    fx.sprites({
      name: 'talcCloud',
      sprite: 'puff',
      at: cutAt + 0.05,
      emit: 0.64,
      count: puffCount,
      life: [0.34, 0.5],
      from: {
        shape: 'box',
        w: 0.42 * sc,
        h: 0.64 * sc * spread,
        at: [kerfX + 0.2 * sc, wallY + 0.14 * sc],
      },
      dir: -0.26,
      spread: 0.65 * Math.min(1.5, 0.6 + 0.4 * spread),
      speed: [0.95 * wind * sc, 2.2 * wind * sc],
      drag: 1.55,
      gravity: -1.15,
      size: [0.16 * sc * (0.7 + 0.3 * spread), 0.32 * sc * (0.7 + 0.3 * spread)],
      sizeOver: puffSizeOver,
      alpha: soft ? 0.6 : 0.88,
      alphaOver: pix ? undefined : fade(0.14, 0.46),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.32 : 0,
    });
  }

  // ---- 5. Carved soapstone chips & flecks flicking out of the saw kerf under real gravity
  if (fx.p.chipCount > 0) {
    const chips = Math.max(1, Math.round(fx.p.chipCount * fx.intensity));
    const chipSizeOver = pix
      ? keys([0, 0.45], [0.2, 1], [0.72, 0.6], [1, 0])
      : keys([0, 0.42], [0.18, 1], [0.76, 0.64], [1, 0.15]);
    fx.sprites({
      name: 'chips',
      sprite: 'spark',
      at: cutAt + 0.02,
      emit: 0.68,
      count: chips,
      life: [0.24, 0.44],
      from: {
        shape: 'box',
        w: 0.16 * sc,
        h: 0.52 * sc * Math.min(1.4, depth),
        at: [kerfX + 0.06 * sc, wallY + 0.16 * sc],
      },
      dir: 0.12,
      spread: 1.05,
      speed: [0.95 * sc, 2.25 * sc * Math.min(1.5, 0.65 + 0.35 * wind)],
      drag: 1.6,
      gravity: 4.8,
      size: [0.045 * (0.75 + 0.25 * sc), 0.088 * (0.75 + 0.25 * sc)],
      aspect: [1.5, 2.9],
      sizeOver: chipSizeOver,
      alphaOver: pix ? undefined : fade(0.08, 0.36),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.82 : 0,
    });
  }

  // ---- 6. Quarry ledge daylight pool, gentle saw-bite feel and timed sound cues
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.56,
    pos: [kerfX + 0.3 * sc, wallY + 0.08 * sc],
    color: 'primary',
    intensity: keys([0, 0], [0.16, 0.85 * k], [0.56, 1.08 * k], [1, 0]),
    radius: 2.3 * sc + wind * 0.9,
  });

  if (!calm) {
    fx.feel({ at: cutAt + 0.03, shake: 0.026, zoom: 0.014 });
  }

  fx.sound('hit', { at: cutAt + 0.02, volume: 0.38, pitch: 0.72 });
  fx.sound('whoosh', { at: cutAt + 0.1, volume: 0.5, pitch: 0.86 + 0.18 * wind });
  fx.sound('rise', { at: cutAt + 0.34, volume: 0.34, pitch: 1.16 });
}

export default defineEffect({
  id: 'earth.soapstone-carver-chips',
  title: 'Soapstone Carving Chips',
  category: 'earth',
  kind: 'spray',
  objects: ['quarryWall', 'ferns'],
  source: 'soapstone-carver-chips/soapstone-quarry-face-dust',
  use: 'A saw bites into a stepped soapstone quarry wall, throwing carved stone chips and lifting a slow pale sheet of talc powder downhill onto the ferns below; play it for quarrying, stone-carving or earth strikes.',
  find: {
    en: [
      'soapstone carving',
      'quarry dust',
      'stone chips',
      'talc powder',
      'steatite wall',
      'quarry ferns',
      'saw kerf',
      'stone dust',
    ],
    zh: ['皂石雕刻', '采石场粉尘', '石屑飞溅', '滑石粉雾', '锯切石壁', '蕨草落灰'],
  },
  events: ['break.stone', 'hit.light', 'spawn'],
  timing: 'once',
  duration: DURATION,
  center: [0.06, -0.04],
  extent: 2.25,
  // At wallScale 1.45, windPull 1.9, dustSpread 1.8 and fernReach 1.65, the wall, drifting sheet and ferns stay inside 4.2.
  extentMax: 4.2,
  elemental: true,
  params: {
    dustSpread: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'Vertical breadth and fullness of the pale soapstone powder sheet lifting off the quarry face.',
    },
    windPull: {
      default: 1,
      min: 0.4,
      max: 1.9,
      about: 'Strength of the downhill breeze stretching the talc dust sheet and clouds out across the ferns.',
    },
    faceTint: {
      default: 1,
      min: 0.2,
      max: 1.8,
      about: 'Tone of the soapstone quarry wall from deep wet slate (0.2) to bright pearlescent talc-stone (1.8).',
    },
    wallScale: {
      default: 1,
      min: 0.6,
      max: 1.45,
      about: 'Overall size of the stepped soapstone quarry wall and fern footing, in units.',
    },
    cutDepth: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Length and bite brightness of the saw kerf slicing down into the soapstone shelf.',
    },
    fernReach: {
      default: 1,
      min: 0.5,
      max: 1.65,
      about: 'Spread of the quarry-floor fern fronds catching the settling talc powder below.',
    },
    powderPuffs: {
      default: 20,
      min: 0,
      max: 42,
      about: 'Fine soapstone powder puffs drifting downhill on the quarry breeze; 0 for none.',
    },
    chipCount: {
      default: 24,
      min: 0,
      max: 52,
      about: 'Carved soapstone chips and flecks flicking out of the saw kerf; 0 for none.',
    },
  },
  variants: {
    morningQuarry: {
      about: 'A sunlit pale pearl-grey soapstone ledge with lush emerald ferns, a broad talc sheet and steady downhill breeze.',
      colors: ['#dce8e6', '#5e7078', '#52c47a', '#ffffff'],
      params: { faceTint: 1.55, dustSpread: 1.4, windPull: 1.35, powderPuffs: 30 },
    },
    wetSteatite: {
      about: 'A rain-darkened slate quarry face bitten by a deep brisk saw cut throwing bright stone chips with no loose powder haze.',
      colors: ['#8ce0ff', '#2c4154', '#ff9b42', '#eefbff'],
      speed: 1.25,
      params: { faceTint: 0.3, cutDepth: 1.65, chipCount: 44, powderPuffs: 0 },
    },
    roseAlabaster: {
      about: 'A slow warm rose-stone carving shelf with wide sweeping talc curtains settling thickly onto broad golden ferns.',
      colors: ['#ffe3d6', '#7d4f58', '#f5b841', '#fffaf5'],
      speed: 0.78,
      params: { wallScale: 1.28, dustSpread: 1.6, fernReach: 1.45, windPull: 1.55 },
    },
    bluePowderPuff: {
      about: 'A compact puff of cobalt powder blooms against grey stone and drifts off the edge.',
      colors: ['#2464ed', '#193fa4', '#548eff', '#79c8ff'],
      speed: 1.35,
      glow: 0.15,
      params: { wallScale: 1.32, cutDepth: 0.4, dustSpread: 0.94, windPull: 0.62, powderPuffs: 42, chipCount: 0 },
      parts: {
        quarryWall: { colors: ['#acaea9', '#565965', '#d5cec0', '#f4f1ed'] },
        talcCloud: { size: 2.55 },
        ferns: { off: true },
        dustSheet: { off: true },
        light: { off: true },
      },
    },
    greyRockPuff: {
      about: 'A puff of fine grey powder billows from a dark rock face and thins as it drifts away.',
      colors: ['#a2a4a6', '#727477', '#898b8e', '#cdced0'],
      speed: 1.6,
      glow: 0,
      params: { wallScale: 1.32, cutDepth: 0.35, dustSpread: 0.9, windPull: 1.55, powderPuffs: 38, chipCount: 0 },
      parts: {
        quarryWall: { size: 0.86, colors: ['#827e79', '#454446', '#a49e95', '#bcb7af'] },
        talcCloud: { size: 2.95 },
        ferns: { off: true },
        dustSheet: { off: true },
        light: { off: true },
      },
    },
    settlingPowder: {
      about: 'A pale ivory cloud of fine powder drifts to the right and settles as it thins.',
      colors: ['#eee6d5', '#bcb6ab', '#e1d6c1', '#fffdf4'],
      speed: 0.62,
      glow: 0,
      scale: 1.4,
      params: { wallScale: 1.4, dustSpread: 0.48, windPull: 1.9, powderPuffs: 42, chipCount: 0 },
      parts: {
        quarryWall: { off: true },
        ferns: { off: true },
        dustSheet: { off: true },
        light: { off: true },
        talcCloud: { size: 2.35 },
      },
    },
    tinyWoodChips: {
      about: 'Tiny wood chips fly out in a short spray and settle downward as they fade.',
      colors: ['#985023', '#66371c', '#cf843e', '#ffda92'],
      speed: 0.72,
      glow: 0,
      scale: 2.15,
      density: 2.2,
      params: { wallScale: 1.4, cutDepth: 0.82, windPull: 1.85, powderPuffs: 0, chipCount: 48 },
      parts: {
        quarryWall: { off: true },
        ferns: { off: true },
        dustSheet: { off: true },
        light: { off: true },
        chips: { size: 0.66 },
      },
    },
    benchOffcut: {
      about: 'A compact quiet studio soapstone trim: smaller stone block, gentle narrow drift and zero flying chips.',
      speed: 1.15,
      params: { wallScale: 0.72, windPull: 0.55, dustSpread: 0.65, chipCount: 0, powderPuffs: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
