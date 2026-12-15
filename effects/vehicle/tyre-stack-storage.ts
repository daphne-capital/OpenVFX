import { clamp01, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bayFloorMark, overheadLamp, plumbLine, tyreColumn } from '../../shapes/vehicle-tyre-stack-storage.ts';

type Param =
  | 'stackHeight'
  | 'tyreCount'
  | 'leanAmount'
  | 'sway'
  | 'tyreWidth'
  | 'lampGlow'
  | 'dust'
  | 'specks';

// Two seconds: an exact whole number of drawings in both 15 fps (toon) and 12 fps (pixel), so sustained loops stay smooth.
const PERIOD = 2;
const OPEN = 0.32;
const RELEASE = 0.5;

/** Clean shrink-shut curve over the release: slight settle pop, then crisp collapse to zero by e = 0.82. */
function closeShut(e: number): number {
  if (e < 0.16) return 1 + 0.06 * ease.out(e / 0.16);
  const x = clamp01((e - 0.16) / 0.66);
  return 1.06 * (1 - ease.inCubic(x));
}

/** Shared builder for full and reduced-motion (`calm` holds the tyre column steady without sway). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { stackHeight, leanAmount, sway, tyreWidth, lampGlow, dust, specks } = fx.p;
  const count = Math.max(3, Math.min(7, Math.round(fx.p.tyreCount)));
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // When a single part is recoloured on its own, paint its bright highlights in primary so that colour leads.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const breathe = pulse(1);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  const closeFlat = flat ? (e: number): number => (closeShut(e) < 0.22 ? 0 : closeShut(e)) : closeShut;

  // Shared quad dimensions so the tyre stack and vertical plumb line align 1-to-1 in world coordinates
  const colQuadH = stackHeight * 0.68 * k;
  const colQuadW = (tyreWidth * 1.48 + Math.abs(leanAmount) + sway + 0.45) * k;
  const colCenterY = stackHeight * 0.5 * k;

  // Convert world lean & tyre width into tyreColumn / plumbLine uv fractions
  const leanUv = (u: number): number => {
    const dyn = calm ? 0 : Math.sin(u * TAU) * sway;
    return clamp01(Math.abs(leanAmount + dyn) / Math.max(0.25, colQuadW)) * Math.sign(leanAmount + dyn || 1);
  };
  const tyreWUv = Math.min(0.52, Math.max(0.24, (tyreWidth * k) / Math.max(0.3, colQuadW)));
  // Side of the top rim where the pale plumb line drops straight down to the concrete floor
  const rimSide = leanAmount < 0 ? -1 : 1;
  const plumbTopX = (u: number): number => {
    const dyn = calm ? 0 : Math.sin(u * TAU) * sway;
    const worldTopX = leanAmount + dyn + rimSide * (tyreWidth * 0.88 + 0.14);
    return Math.max(-0.78, Math.min(0.78, (worldTopX * k) / Math.max(0.3, colQuadW)));
  };
  const plumbBaseX = Math.max(-0.78, Math.min(0.78, (rimSide * (tyreWidth * 0.88 + 0.14) * k) / Math.max(0.3, colQuadW)));
  const floorQuad = (tyreWidth * 1.65 + Math.abs(leanAmount) * 0.55) * k;
  const floorBobOffset = Math.max(-0.48, Math.min(0.48, ((leanAmount + rimSide * (tyreWidth * 0.88 + 0.14)) * k) / Math.max(0.3, floorQuad)));

  // ---- 1. Perspective-flattened concrete storage bay floor pad & plumb target (space: 'ground') ----
  const floorH = floorQuad * 0.44;
  fx.shape(bayFloorMark, {
    name: 'bayFloor',
    loop: false,
    space: 'ground',
    dur: OPEN,
    pos: [0, 0],
    size: [(u) => floorQuad * (0.2 + 0.8 * ease.outBack(u)), (u) => floorH * (0.2 + 0.8 * ease.outBack(u))],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.35 : 0.05,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { offset: floorBobOffset, glow: ramp(0.2, 0.85, ease.out) },
  });

  fx.shape(bayFloorMark, {
    name: 'bayFloor',
    at: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [floorQuad, floorH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.35 : 0.05,
    alpha: 1,
    p: { offset: floorBobOffset, glow: (u) => 0.78 + 0.2 * breathe(u) },
    close: { size: closeFlat },
  });

  // ---- 2. Tall stacked column of grooved rubber tyre rings ----
  const staticLeanUv = Math.max(-0.38, Math.min(0.38, (leanAmount * k) / Math.max(0.3, colQuadW)));
  fx.shape(tyreColumn, {
    name: 'stack',
    loop: false,
    dur: OPEN,
    pos: [0, colCenterY],
    size: [(u) => colQuadW * (0.35 + 0.65 * ease.outBack(u)), (u) => colQuadH * (0.25 + 0.75 * ease.outBack(u))],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.28 : 0.04,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { count, lean: ramp(0, staticLeanUv, ease.outCubic), tyreW: tyreWUv },
  });

  fx.shape(tyreColumn, {
    name: 'stack',
    at: OPEN,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.28 : 0.04,
    alpha: 1,
    p: {
      count,
      lean: (u) => Math.max(-0.38, Math.min(0.38, leanUv(u))),
      tyreW: tyreWUv,
    },
    close: { size: closeFlat },
  });

  // ---- 3. Taut pale vertical plumb line & pointed plumb bob dropping from top rim to floor ----
  const plumbIntroAt = OPEN * 0.4;
  fx.shape(plumbLine, {
    name: 'plumb',
    loop: false,
    at: plumbIntroAt,
    dur: OPEN - plumbIntroAt,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: hot('plumb'),
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.85 : 0.15,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { topX: plumbTopX(0), baseX: plumbBaseX, drop: ramp(0.05, 1, ease.outCubic) },
  });

  fx.shape(plumbLine, {
    name: 'plumb',
    at: OPEN,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: hot('plumb'),
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.85 : 0.15,
    alpha: 1,
    p: { topX: plumbTopX, baseX: plumbBaseX, drop: 1 },
    close: { size: closeFlat },
  });

  // ---- 4. Overhead garage bay lamp hood & downward light cone (optional: lampGlow 0 for none) ----
  if (lampGlow > 0) {
    const lampW = (tyreWidth * 1.45 + 0.35 * lampGlow) * k;
    const lampH = (0.74 + 0.24 * lampGlow) * k;
    const lampY = stackHeight * k + lampH * 0.14;

    fx.shape(overheadLamp, {
      name: 'lamp',
      loop: false,
      dur: OPEN,
      pos: [0, lampY],
      size: [(u) => lampW * (0.3 + 0.7 * ease.outBack(u)), (u) => lampH * (0.3 + 0.7 * ease.outBack(u))],
      color: 'primary',
      color2: hot('lamp'),
      color3: 'accent',
      glow: soft ? 0.88 : 0.15,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { glow: ramp(0.2, Math.min(1, lampGlow * 0.8), ease.out) },
    });

    fx.shape(overheadLamp, {
      name: 'lamp',
      at: OPEN,
      pos: [0, lampY],
      size: [lampW, lampH],
      color: 'primary',
      color2: hot('lamp'),
      color3: 'accent',
      glow: soft ? 0.88 : 0.15,
      alpha: 1,
      p: { glow: (u) => Math.min(1, (0.76 + 0.22 * breathe(u)) * (0.65 + 0.35 * lampGlow)) },
      close: { size: closeFlat },
    });
  }

  // ---- 5. Rubber-air dust motes drifting through the overhead lamp cone (life max 1s divides PERIOD=2s) ----
  if (dust > 0) {
    const dSize = pix ? [0.06, 0.095] as const : [0.065, 0.11] as const;
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: dust * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: tyreWidth * 2.2, h: stackHeight * 0.72, at: [leanAmount * 0.5, stackHeight * 0.58] },
      dir: Math.PI * 0.5,
      spread: 0.9,
      speed: [0.18, 0.48],
      gravity: -0.95,
      drag: 0.7,
      wobble: calm ? undefined : { amp: 0.07, freq: 1.3 },
      size: dSize,
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.76, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.3),
      color: own('dust') ? ['primary', 'secondary'] : [hot('dust'), 'primary', 'accent'],
      glow: soft ? 0.88 : 0.18,
      close: shrinkOut,
    });

    // Brief settling puff on stop()
    fx.sprites({
      name: 'dust',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(dust * 0.65)) * n,
      emit: 0.06,
      life: [0.2, 0.3],
      from: { shape: 'disc', r: tyreWidth * 0.85, at: [leanAmount * 0.6, stackHeight * 0.8] },
      dir: Math.PI * 0.5,
      spread: 1.8,
      speed: [0.8, 1.8],
      gravity: -1.2,
      drag: 2.0,
      size: dSize,
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: own('dust') ? ['primary', 'secondary'] : [hot('dust'), 'primary', 'accent'],
      glow: soft ? 0.9 : 0.18,
    });
  }

  // ---- 6. Loose rubber crumbs & grit falling from the tyre rims (real downward gravity; life max 1s divides PERIOD=2s) ----
  if (specks > 0) {
    const sSize = pix ? [0.055, 0.09] as const : [0.065, 0.105] as const;
    fx.sprites({
      name: 'specks',
      sprite: 'shard',
      rate: specks * n,
      life: [0.55, 1.0],
      from: { shape: 'box', w: tyreWidth * 1.6, h: stackHeight * 0.45, at: [leanAmount * 0.5, stackHeight * 0.62] },
      dir: -Math.PI * 0.5,
      spread: 1.4,
      speed: [0.15, 0.55],
      gravity: 3.4,
      drag: 1.0,
      spin: [-3.5, 3.5],
      size: sSize,
      sizeOver: keys([0, 0.35], [0.18, 1], [0.74, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.28),
      color: own('specks') ? ['primary', 'secondary'] : ['secondary', 'accent', 'primary'],
      glow: soft ? 0.5 : 0.1,
      close: shrinkOut,
    });
  }

  // ---- 7. Overhead bay light & subtle storage-bay audio ----
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, stackHeight * 0.95],
    color: 'primary',
    intensity: (u) => (0.8 + 0.25 * breathe(u)) * k,
    radius: (stackHeight + tyreWidth) * 1.45,
    close: { alpha: keys([0, 1], [0.2, 1.1], [0.84, 0]) },
  });

  fx.sound('pop', { loop: false, volume: 0.42 });
  fx.sound('portal', { loop: true, volume: 0.14 });
  fx.sound('whoosh', { when: 'stop', volume: 0.52 });
}

export default defineEffect({
  id: 'vehicle.tyre-stack-storage',
  title: 'Tyre Stack Storage',
  category: 'vehicle',
  use: 'A tall column of stacked rubber tyre rings stands in a garage storage bay under an overhead lamp while a taut pale plumb line drops from the top rim to reveal any lean. Place on the bay floor and call stop() when cleared.',
  find: {
    en: ['tyre stack', 'tire stack', 'plumb line', 'garage storage', 'rubber rings', 'pit lane', 'warehouse bay', 'leaning stack', 'tyres'],
    zh: ['轮胎堆叠', '轮胎塔', '铅垂线', '车库仓储', '维修区轮胎', '胎墙'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.35,
  center: [0, 1.35],
  extentMax: 3.95,
  elemental: true,
  source: 'tyre-stack-storage/tyre-stack-plumb-line',
  params: {
    stackHeight: {
      default: 2.35,
      min: 1.45,
      max: 3.35,
      about: 'Total height of the stacked tyre column from floor to top rim, in units.',
    },
    tyreCount: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of rubber tyre rings stacked in the column; rounded to a whole number.',
    },
    leanAmount: {
      default: 0.28,
      min: -0.65,
      max: 0.65,
      about: 'Sideways lean of the top of the tyre column in units; 0 is dead plumb, negative leans left.',
    },
    sway: {
      default: 0.08,
      min: 0,
      max: 0.22,
      about: 'Gentle periodic settling sway of the tall column over each 2 s cycle; 0 holds rigid.',
    },
    tyreWidth: {
      default: 0.72,
      min: 0.48,
      max: 1.05,
      about: 'Half-width of each stacked tyre ring, in units.',
    },
    lampGlow: {
      default: 1.0,
      min: 0,
      max: 1.7,
      about: 'Breadth and brightness of the overhead garage bay lamp and light cone; 0 for none.',
    },
    dust: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Fine rubber-air dust motes drifting through the overhead lamp light per second; 0 for none.',
    },
    specks: {
      default: 8,
      min: 0,
      max: 24,
      about: 'Loose rubber crumbs and grit specks dropping off the tyre rims per second; 0 for none.',
    },
  },
  variants: {
    nightBay: {
      about: 'A night-shift race bay: warm amber sodium lamp over charcoal rubber rings with a bright pale plumb line.',
      colors: ['#ffae42', '#4a525e', '#fff0b3', '#ffffff'],
      params: { tyreCount: 6, leanAmount: 0.34, dust: 18 },
    },
    pitSlicks: {
      about: 'Fresh pit-lane racing slicks: wide crimson-banded tyres stacked straight under crisp white bay light.',
      colors: ['#e6f2ff', '#4d3a46', '#ff3b4e', '#ffffff'],
      params: { tyreCount: 4, tyreWidth: 0.96, leanAmount: 0.05, sway: 0.02 },
    },
    tippingHazard: {
      about: 'A precarious tall tyre tower: seven stacked rings leaning sharply with heavy sway and falling grit.',
      colors: ['#ff7a29', '#5e493d', '#ffe047', '#fff8d6'],
      speed: 1.2,
      params: { tyreCount: 7, stackHeight: 3.1, leanAmount: 0.58, sway: 0.18, specks: 20 },
    },
    coldYard: {
      about: 'A cold dawn storage yard: cool silver-blue light over a modest stack with drifting mist and no falling grit.',
      colors: ['#7ad6ff', '#4b5e73', '#d4f4ff', '#ffffff'],
      speed: 0.8,
      params: { stackHeight: 1.9, leanAmount: -0.22, dust: 16, specks: 0 },
    },
    compactBay: {
      about: 'A compact low bay stack: three tyres, floor target and crisp plumb line with the overhead lamp switched off.',
      scale: 0.78,
      params: { tyreCount: 3, stackHeight: 1.55, lampGlow: 0, dust: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
