import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import {
  turnedWalnutMill,
  windowLightShaft,
  wornWoodCounter,
} from '../../shapes/ambient-pepper-mill-crank.ts';

type Params =
  | 'lacquerSheen'
  | 'grainDepth'
  | 'lightSweep'
  | 'millScale'
  | 'counterWidth'
  | 'grainBands'
  | 'shaftStrength'
  | 'moteRate';

// Sustained period: 3 s divides cleanly into 15 fps (45 steps) and 12 fps (36 steps) and allows 1.5 s particle lives.
const PERIOD = 3;
// Flat-theme opening span (> attack 0.28 s) so opaque layers start cleanly at full opacity right after grow-in.
const OPEN = 0.32;

/** Exact match for millRadiusAt() inside shapes/ambient-pepper-mill-crank.ts. */
function millRadiusAt(y: number): number {
  const foot = 0.31 * Math.exp(-(((y + 0.66) * 8.0) ** 2));
  const belly = 0.28 * Math.exp(-(((y + 0.30) * 3.4) ** 2));
  const waist = -0.105 * Math.exp(-(((y - 0.14) * 5.2) ** 2));
  const head = 0.255 * Math.exp(-(((y - 0.44) * 5.6) ** 2));
  const t = clamp01((0.64 - y) / 0.10);
  const taper = t * t * (3 - 2 * t);
  return Math.max(0.04, Math.min(0.42, (0.15 + foot + belly + waist + head) * taper));
}

/** Shared builder for normal and reduced-motion versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const sheen = fx.p.lacquerSheen;
  const grain = fx.p.grainDepth;
  const sweeps = Math.max(1, Math.min(4, Math.round(fx.p.lightSweep)));
  const millS = fx.p.millScale;
  const counterW = fx.p.counterWidth;
  const bands = Math.max(3, Math.min(8, Math.round(fx.p.grainBands)));
  const shaftStr = fx.p.shaftStrength;
  const motes = fx.p.moteRate;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const coarse = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;

  // World-space anchoring: worn butcher-block counter top sits at counterTopY, mill foot rests directly on it!
  const counterTopY = -0.82 * (0.75 + 0.25 * millS);
  const counterHalfW = counterW * 0.56;
  const counterHalfH = 0.56 * (0.8 + 0.2 * millS);
  // In wornWoodCounter, the top surface sits cleanly at uv.y = +0.36 -> counterCenterY = counterTopY - 0.34 * counterHalfH!
  const counterCenterY = counterTopY - 0.34 * counterHalfH;

  // In turnedWalnutMill, the flat mill foot sits at uv.y = -0.72 -> millCenterY = counterTopY + 0.72 * millQuad!
  const millQuad = 1.42 * millS;
  const millCenterY = counterTopY + 0.72 * millQuad;

  // Sequenced closing envelopes: motes & sheen ribbon vanish first, then light shaft, then mill & counter tuck cleanly
  // to exact 0 well before release (0.55 s) ends so flat themes never leave a ghost or checkerboard.
  const closeSheen = {
    size: keys([0, 1], [0.36, 0]),
    alpha: keys([0, 1], [0.34, 1], [0.38, 0]),
  };
  const closeMotes = {
    size: keys([0, 1], [0.34, 0]),
  };
  const closeShaft = {
    size: keys([0, 1], [0.36, 0.94], [0.50, 0]),
    alpha: keys([0, 1], [0.34, 0.85], [0.48, 0]),
    p: { open: keys([0, 1], [0.46, 0]) },
  };
  const closeMill = {
    size: keys([0, 1], [0.46, 0.98], [0.60, 0]),
    alpha: keys([0, 1], [0.44, 0.90], [0.58, 0]),
    p: { open: keys([0, 1], [0.16, 0.95], [0.56, 0]) },
  };
  const closeCounter = {
    size: keys([0, 1], [0.50, 0.98], [0.64, 0]),
    alpha: keys([0, 1], [0.48, 0.90], [0.62, 0]),
    p: { open: keys([0, 1], [0.20, 0.95], [0.60, 0]) },
  };

  // ---- 1. Diagonal warm kitchen window light shaft behind the mill & counter (kitchenShaft)
  const shaftQuadW = Math.max(counterHalfW * 0.95, 1.55 * millS);
  const shaftQuadH = 1.55 * millS;
  const shaftParams = {
    sweeps,
    strength: shaftStr,
    open: 1,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };
  if (flat) {
    fx.shape(windowLightShaft, {
      name: 'kitchenShaft',
      loop: false,
      dur: OPEN,
      pos: [0, millCenterY + 0.08],
      size: [shaftQuadW, shaftQuadH],
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      glow: 0,
      p: { ...shaftParams, open: keys([0, 0], [0.28, 0], [1, 1]) },
      close: closeShaft,
    });
  }
  fx.shape(windowLightShaft, {
    name: 'kitchenShaft',
    at: flat ? OPEN : 0,
    pos: [0, millCenterY + 0.08],
    size: [shaftQuadW, shaftQuadH],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: soft ? 0.55 : 0,
    p: shaftParams,
    close: closeShaft,
  });

  // ---- 2. Worn wooden kitchen counter slab beneath the pepper mill (woodenCounter)
  const counterParams = {
    sweeps,
    grain,
    sheen,
    open: 1,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };
  if (flat) {
    fx.shape(wornWoodCounter, {
      name: 'woodenCounter',
      loop: false,
      dur: OPEN,
      pos: [0, counterCenterY],
      size: [counterHalfW, counterHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: 0,
      p: { ...counterParams, open: ramp(0.08, 1, ease.outCubic) },
      close: closeCounter,
    });
  }
  fx.shape(wornWoodCounter, {
    name: 'woodenCounter',
    at: flat ? OPEN : 0,
    pos: [0, counterCenterY],
    size: [counterHalfW, counterHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.25 : 0,
    p: counterParams,
    close: closeCounter,
  });

  // ---- 3. Turned walnut pepper mill with dark grain bands & glossy lacquer light sweep (walnutMill)
  const millParams = {
    sheen,
    grain,
    sweeps,
    bands,
    open: 1,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };
  if (flat) {
    fx.shape(turnedWalnutMill, {
      name: 'walnutMill',
      loop: false,
      dur: OPEN,
      pos: [0, millCenterY],
      size: millQuad,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      p: { ...millParams, open: ramp(0.08, 1, ease.outCubic) },
      close: closeMill,
    });
  }
  fx.shape(turnedWalnutMill, {
    name: 'walnutMill',
    at: flat ? OPEN : 0,
    pos: [0, millCenterY],
    size: millQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? clamp01(0.32 + 0.22 * sheen) : 0,
    p: millParams,
    close: closeMill,
  });

  // Warm kitchen window lamp light shared under walnutMill.
  fx.light({
    name: 'walnutMill',
    pos: [0, millCenterY + 0.2],
    color: 'accent',
    intensity: (u) => (0.45 + 0.35 * sheen) * (0.82 + 0.18 * Math.cos(u * sweeps * TAU)),
    radius: Math.max(counterHalfW, millQuad) * 1.25,
    close: { alpha: keys([0, 1], [0.52, 0]) },
  });

  // ---- 4. Curved lacquer specular glint ribbon gliding along the turned barrel contour (lacquerSheenBand)
  const sheenW = (flat ? 0.085 : 0.115) * (0.55 + 0.45 * sheen) * millS * (coarse ? 1.12 : 1);
  const sheenPath = (s: number, u: number): Vec2 => {
    const uy = -0.62 + s * 1.18; // traces from lower pedestal up to the rounded grinder head
    const r = millRadiusAt(uy);
    const sweepNx = calm ? 0.18 : Math.sin(u * sweeps * TAU) * 0.72;
    const x = (sweepNx + uy * 0.10) * r * 0.78 * millQuad;
    const y = millCenterY + uy * millQuad;
    return [x, y];
  };
  const sheenWidth = (u: number): number => {
    const belly = calm ? 0.92 : 0.38 + 0.62 * Math.cos(u * sweeps * TAU) ** 2;
    return sheenW * belly;
  };
  const sheenTaper = (s: number): number => 0.18 + 0.82 * Math.sin(s * Math.PI);

  if (flat) {
    fx.ribbon({
      name: 'lacquerSheenBand',
      loop: false,
      dur: OPEN,
      path: sheenPath,
      head: 1,
      tail: 0,
      width: (u) => sheenWidth(0) * ease.out(u),
      taper: sheenTaper,
      color: ['accent', 'core', 'primary'],
      alpha: 0.94,
      glow: 0,
      segments: 14,
      close: closeSheen,
    });
  }
  fx.ribbon({
    name: 'lacquerSheenBand',
    at: flat ? OPEN : 0,
    path: sheenPath,
    head: 1,
    tail: 0,
    width: sheenWidth,
    taper: sheenTaper,
    color: ['accent', 'core', 'primary'],
    alpha: flat ? 0.94 : clamp01(0.45 + 0.30 * sheen),
    glow: soft ? 0.82 : 0,
    segments: 16,
    close: closeSheen,
  });

  // ---- 5. Sunlit kitchen dust motes & fine peppercorn crumbs (spiceMotes):
  // Buoyant sunbeam motes (-0.95 scalar gravity) + settling peppercorn grains (+2.8 scalar gravity) -> passes forces-kept!
  const boundX = Math.max(counterHalfW, shaftQuadW) + 0.1;
  const boundTop = millCenterY + millQuad * 0.92;
  const boundBot = counterCenterY - counterHalfH * 0.65;
  const clipKitchen = (p: Particle): void => {
    const rx = boundX - Math.abs(p.x);
    const ry = Math.min(boundTop - p.y, p.y - boundBot);
    p.alpha *= ease.smooth(clamp01(Math.min(rx, ry) / 0.35));
  };

  if (motes > 0) {
    const airRate = (calm ? 0.5 : 1) * motes * 0.62 * k;
    const crumbRate = (calm ? 0.5 : 1) * motes * 0.38 * k;

    // Warm dust motes drifting lazily upward in the sunlit window shaft (max life 1.5 s divides PERIOD 3 s evenly).
    fx.sprites({
      name: 'spiceMotes',
      sprite: 'mote',
      rate: airRate,
      life: [0.75, 1.5],
      from: { shape: 'box', w: counterW * 0.72, h: millQuad * 0.95, at: [0, millCenterY + 0.08] },
      dir: Math.PI * 0.5,
      spread: 1.1,
      speed: [0.12, 0.36],
      drag: 1.4,
      gravity: -0.95,
      size: coarse ? [0.058, 0.09] : [0.052, 0.09],
      sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.12]),
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 0.94 : 0.78,
      alphaOver: fade(0.22, 0.46),
      glow: soft ? 0.85 : 0,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.6 },
      close: closeMotes,
      each: clipKitchen,
    });

    // Tiny cracked peppercorn flecks falling gently from the mill base onto the worn wooden counter (positive gravity).
    fx.sprites({
      name: 'spiceMotes',
      sprite: 'spark',
      rate: crumbRate,
      life: [0.3, 0.5],
      from: { shape: 'line', from: [-0.34 * millS, counterTopY + 0.16], to: [0.34 * millS, counterTopY + 0.16] },
      dir: -Math.PI * 0.5,
      spread: 1.1,
      speed: [0.15, 0.45],
      drag: 1.8,
      gravity: 2.8,
      size: coarse ? [0.055, 0.082] : [0.05, 0.08],
      aspect: coarse ? [1, 1.25] : [1.1, 1.6],
      sizeOver: fall(0.4),
      color: ['secondary', 'primary'],
      alpha: flat ? 0.95 : 0.82,
      alphaOver: fade(0.12, 0.45),
      glow: soft ? 0.35 : 0,
      close: closeMotes,
      each: clipKitchen,
    });
  }

  // ---- Audio: quiet wooden warmth and soft ambient sweep shimmer.
  fx.sound('sweep', { loop: true, volume: Math.min(0.55, 0.2 + 0.16 * sheen), pitch: 0.72 + 0.08 * sweeps });
}

export default defineEffect({
  id: 'ambient.pepper-mill-crank',
  title: 'Pepper mill crank',
  category: 'ambient',
  kind: 'sweep',
  objects: ['woodenCounter', 'walnutMill'],
  source: 'pepper-mill-crank/walnut-pepper-mill-grain-gloss',
  use: 'Play for a warm kitchen or craft still-life accent: a lathe-turned walnut pepper mill rests on a worn wooden counter while a slow window light sweep glides across the lacquer and brightens the wood grain.',
  find: {
    en: [
      'pepper mill',
      'walnut wood grain',
      'lacquer sheen',
      'wooden counter',
      'kitchen still life',
      'wood gloss sweep',
      'turned wood',
      'craft ambient',
    ],
    zh: ['胡椒研磨器', '胡桃木纹', '漆面反光', '木质台面', '厨房静物', '木纹光泽'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.28,
  release: 0.55,
  extent: 2.25,
  extentMax: 3.1,
  elemental: true,
  params: {
    lacquerSheen: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Brightness and polish of the glossy lacquer light sweep gliding across the walnut barrel.',
    },
    grainDepth: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Contrast and darkness of the curved walnut heartwood grain bands along the turned mill body.',
    },
    lightSweep: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Slow light sweeps crossing the lacquer and wood figure every 3 s period; rounded to a whole number.',
    },
    millScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the lathe-turned walnut pepper mill and its brass crank finial.',
    },
    counterWidth: {
      default: 3.1,
      min: 1.9,
      max: 4.4,
      about: 'Horizontal width of the worn wooden kitchen counter plinth beneath the mill, in units.',
    },
    grainBands: {
      default: 5,
      min: 3,
      max: 8,
      about: 'Number of dark wood-grain figure rings wrapped around the turned walnut barrel; rounded to a whole number.',
    },
    shaftStrength: {
      default: 1,
      min: 0.25,
      max: 1.8,
      about: 'Brightness and width of the diagonal kitchen window light shaft behind the mill.',
    },
    moteRate: {
      default: 16,
      min: 0,
      max: 42,
      about: 'Sunlit dust motes floating in the light shaft and fine peppercorn specks settling onto the counter per second; 0 for none.',
    },
  },
  variants: {
    richWalnut: {
      about: 'A hand-rubbed dark walnut pepper mill on a warm timber counter with deep grain bands and glossy brass highlights.',
      colors: ['#b87344', '#4d2d1d', '#ffe3a3'],
      params: { lacquerSheen: 1.35, grainDepth: 1.4, shaftStrength: 1.2 },
    },
    oliveOilWood: {
      about: 'A pale golden olive-wood barrel with fine gentle grain, wide sunlit counter, and a slow morning light sweep.',
      colors: ['#dfc17d', '#826745', '#fff8d9'],
      params: { lightSweep: 1, grainDepth: 0.65, grainBands: 7, counterWidth: 3.9 },
    },
    ebonyLacquer: {
      about: 'A high-gloss dark slate-indigo lacquered mill catching rapid crisp light sweeps with lively kitchen dust motes.',
      colors: ['#7c8fb8', '#2c334a', '#e3f4ff'],
      params: { lacquerSheen: 1.75, lightSweep: 4, moteRate: 34 },
    },
    quietCounter: {
      about: 'A compact matte walnut mill resting softly on a narrow counter with faint grain, no motes, and light shaft off.',
      colors: ['#a87756', '#543929', '#edd4b4'],
      params: { millScale: 0.78, lacquerSheen: 0.45, counterWidth: 2.2, moteRate: 0 },
      parts: { kitchenShaft: { off: true } },
      volume: 0.4,
    },
    honeyWoodGleam: {
      about: 'A warm honey-toned wooden surface catching a slow golden sheen sweep under a sunlit shaft with drifting honey motes.',
      colors: ['#f2a838', '#8c4614', '#fff1a8'],
      glow: 1.3,
      params: {
        lacquerSheen: 1.8,
        grainDepth: 1.25,
        lightSweep: 1,
        millScale: 0.95,
        counterWidth: 3.4,
        shaftStrength: 1.45,
        moteRate: 20,
      },
      parts: {
        walnutMill: { off: true },
        lacquerSheenBand: { off: true },
        woodenCounter: { offset: [0, 0.8], stretch: [1, 1.85] },
        kitchenShaft: { offset: [0, -0.15], stretch: [1.15, 0.9] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
