import { bump, clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cacheTallowCandles, cacheTieredWall } from '../../shapes/light-cache-warm-cascade.ts';

type Param =
  | 'frontGlowSpeed'
  | 'rowGap'
  | 'tileWarmth'
  | 'wallWidth'
  | 'shelfRows'
  | 'tilesPerRow'
  | 'motes'
  | 'sparks';

/** Total play duration in seconds (exact whole frames in both 15 fps toon and 12 fps pixel). */
const DURATION = 1.5;

/**
 * Cache warm cascade: tallow candles on the nearest shelf of a tiered tile wall flare first, each lighting a warm
 * square niche, then the glow climbs back row by row until the farthest shelf holds an amber horizon line and settles.
 * `calm` is the reduced-motion version: smooth unhurried tier warm-up with gentle rising warmth and no shake or sputter sparks.
 */
function buildWarmCascade(fx: Fx<Param>, calm: boolean): void {
  const { frontGlowSpeed, rowGap, tileWarmth, wallWidth, shelfRows, tilesPerRow, motes, sparks } = fx.p;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  const rows = Math.max(3, Math.min(6, Math.round(shelfRows)));
  const cols = Math.max(3, Math.min(7, Math.round(tilesPerRow)));

  // Isotropic quad framing: front shelf fills 0.86 of quadHalfW, height adapts cleanly to wallWidth and rowGap.
  const quadHalfW = wallWidth / (2 * 0.86);
  const quadHalfH = Math.max(1.22, wallWidth * 0.50 * (0.86 + 0.16 * rowGap));
  const ySpanNorm = Math.min(1.62, Math.max(1.16, 1.36 + 0.22 * (rowGap - 1)));
  const yBotWorld = -ySpanNorm * 0.5 * quadHalfH;
  const yTopWorld = ySpanNorm * 0.5 * quadHalfH;

  // Cascade climb timing inside active body duration (1.42 s leaves clean empty buffer before 1.50 s).
  const bodyDur = 1.42;
  const waveDur = Math.min(1.04, Math.max(0.46, (calm ? 0.92 : 0.86) / frontGlowSpeed));
  const waveFrac = clamp01(waveDur / bodyDur);

  const waveAt = (u: number): number => {
    const f = clamp01(u / Math.max(waveFrac, 0.08));
    // Measured smooth climb so each receding shelf row visibly lights in turn rather than all at once.
    const curve = calm ? ease.smooth(f) : lerp(ease.smooth(f), ease.out(f), 0.28);
    return curve * 1.24;
  };

  const settleAt = (u: number): number => {
    const start = Math.max(waveFrac + 0.05, 0.70);
    if (u <= start) return 0;
    return ease.smooth(clamp01((u - start) / (0.96 - start)));
  };

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Perspective-stepped tiered tile wall lighting row-by-row from front to back.
  fx.shape(cacheTieredWall, {
    name: 'tieredWall',
    dur: bodyDur,
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? Math.min(0.42, 0.22 * tileWarmth) : 0,
    p: {
      wave: waveAt,
      settle: settleAt,
      rows,
      cols,
      rowGap,
      warmth: tileWarmth,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 2. Tallow candles and upright teardrop flames seated on the nearest and mid tile shelves.
  fx.shape(cacheTallowCandles, {
    name: 'tallowFlames',
    dur: bodyDur,
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'accent',
    color3: hot('tallowFlames'),
    glow: soft ? Math.min(0.75, 0.40 * tileWarmth) : 0,
    p: {
      wave: waveAt,
      settle: settleAt,
      rows,
      cols,
      rowGap,
      warmth: tileWarmth,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // Exact time & world-space shelf coordinates matching the shader's true perspective curve pow(t, 0.78).
  const shelfYAt = (r: number): number => lerp(yBotWorld, yTopWorld, Math.pow((r + 0.38) / rows, 0.78));
  const shelfHalfWAt = (r: number): number => wallWidth * 0.48 * lerp(1.0, 0.60, r / Math.max(rows - 1, 1));
  const wakeTimeAt = (r: number): number => {
    const wakeNorm = clamp01(((r / Math.max(rows - 1, 1)) * 0.78) / 1.24);
    return waveDur * wakeNorm;
  };
  const share = (total: number, i: number, totalBuckets: number): number =>
    Math.round((total * (i + 1)) / totalBuckets) - Math.round((total * i) / totalBuckets);

  // 3. Sweeping horizontal warm-up wave ribbon gliding flush along the shelves from row 0 to the farthest amber line.
  const ribbonW = (0.058 + 0.052 * tileWarmth) * (flat ? chunk : 1);
  const waveYStart = shelfYAt(0);
  const waveYEnd = shelfYAt(rows - 1);
  fx.ribbon({
    name: 'cascadeWave',
    dur: waveDur * 0.92,
    path: (s, u) => {
      const p = calm ? ease.smooth(u) : lerp(ease.smooth(u), ease.out(u), 0.28);
      const y = lerp(waveYStart, waveYEnd, Math.pow(p, 0.78));
      const halfSpan = wallWidth * 0.49 * lerp(1.0, 0.60, p);
      const x = lerp(-halfSpan, halfSpan, s);
      const arch = Math.sin(s * Math.PI) * 0.025 * quadHalfH * (1 - p);
      return [x, y + arch];
    },
    width: keys([0, ribbonW * 0.45], [0.16, ribbonW], [0.76, ribbonW * 0.68], [0.95, 0]),
    taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI),
    color: own('cascadeWave') ? ['primary', 'secondary'] : ['accent', hot('cascadeWave'), 'accent'],
    alpha: flat ? 1 : fall(0.75),
    glow: soft ? Math.min(0.95, 0.65 * tileWarmth) : 0.15,
    segments: 16,
  });

  // Warm ambient cascade light shared under cascadeWave.
  fx.light({
    name: 'cascadeWave',
    dur: bodyDur * 0.92,
    color: 'primary',
    intensity: keys([0, 0], [0.16, 1.15 * tileWarmth], [0.72, 0.9 * tileWarmth], [1, 0]),
    radius: (1.8 + 0.45 * wallWidth) * (0.75 + 0.25 * tileWarmth),
  });

  // 4. Buoyant warm candle motes lifting gently upward off each shelf as its row ignites.
  const moteTotal = calm ? Math.round(motes * 0.45) : Math.round(motes);
  if (moteTotal >= 1) {
    const moteLifeMax = calm ? 0.34 : 0.46;
    for (let r = 0; r < rows; r += 1) {
      const count = share(moteTotal, r, rows);
      if (count > 0) {
        const at = wakeTimeAt(r);
        const y = shelfYAt(r);
        const hw = shelfHalfWAt(r);
        const maxLife = Math.max(0.16, Math.min(moteLifeMax, bodyDur - at - 0.10));
        fx.sprites({
          name: 'warmMotes',
          sprite: 'mote',
          count: count * n,
          at,
          emit: 0.08,
          life: [maxLife * 0.58, maxLife],
          from: { shape: 'line', from: [-hw, y], to: [hw, y] },
          dir: Math.PI * 0.5,
          spread: 1.15,
          speed: calm ? [0.22, 0.55] : [0.45, 1.05],
          drag: 1.6,
          gravity: calm ? -0.9 : -2.1,
          size: pix ? [0.055, 0.085] : [0.06, 0.11],
          sizeOver: keys([0, 0.35], [0.22, 1], [0.75, 0.8], [1, 0]),
          color: own('warmMotes') ? ['primary', 'secondary'] : [hot('warmMotes'), 'primary', 'accent'],
          alphaOver: pix ? undefined : bump(0.35),
          glow: soft ? 0.78 : 0.15,
        });
      }
    }
  }

  // 5. Crisp tallow wick sparks hopping off the front & mid candle shelves and falling with real gravity.
  const sparkTotal = calm ? Math.round(sparks * 0.30) : Math.round(sparks);
  const candleRows = Math.max(2, rows - 1);
  if (sparkTotal >= 1) {
    const sparkLifeMax = calm ? 0.24 : 0.38;
    for (let r = 0; r < candleRows; r += 1) {
      const count = share(sparkTotal, r, candleRows);
      if (count > 0) {
        const at = wakeTimeAt(r) + 0.02;
        const y = shelfYAt(r) + 0.08;
        const hw = shelfHalfWAt(r) * 0.92;
        const maxLife = Math.max(0.14, Math.min(sparkLifeMax, bodyDur - at - 0.10));
        fx.sprites({
          name: 'waxSparks',
          sprite: 'spark',
          count: count * n,
          at,
          emit: 0.06,
          life: [maxLife * 0.55, maxLife],
          from: { shape: 'line', from: [-hw, y], to: [hw, y] },
          dir: Math.PI * 0.5,
          spread: 1.65,
          speed: calm ? [0.45, 0.95] : [1.15, 2.35],
          drag: 1.5,
          gravity: calm ? 3.2 : 6.8,
          size: pix ? [0.05, 0.075] : [0.055, 0.085],
          aspect: pix ? [1, 1.2] : [1.3, 2.2],
          sizeOver: keys([0, 0.5], [0.18, 1], [0.76, 0.8], [1, 0]),
          rot: 'velocity',
          color: ['accent', 'primary', 'secondary'],
          alphaOver: pix ? undefined : fall(0.65),
          glow: soft ? 0.65 : 0.1,
        });
      }
    }
  }

  // 6. Crisp amber horizon glints twinkling along the farthest top shelf once the cascade reaches the back row.
  const glintCount = Math.max(4, Math.min(16, Math.round(cols * (0.95 + 0.55 * tileWarmth))));
  const topAt = Math.min(0.86, wakeTimeAt(rows - 1) + 0.03);
  const topLife = Math.max(0.18, Math.min(0.38, bodyDur - topAt - 0.08));
  const gs = (0.72 + 0.34 * tileWarmth) * (soft ? 1.28 : 1);
  const farY = shelfYAt(rows - 1);
  const farHW = shelfHalfWAt(rows - 1);
  fx.sprites({
    name: 'horizonGlints',
    sprite: 'flare',
    count: glintCount * n,
    at: topAt,
    emit: 0.12,
    life: [topLife * 0.6, topLife],
    from: { shape: 'line', from: [-farHW, farY], to: [farHW, farY] },
    dir: Math.PI * 0.5,
    spread: 0.7,
    speed: [0.08, 0.26],
    drag: 2.5,
    gravity: -0.9,
    size: [0.058 * gs, 0.098 * gs],
    sizeOver: keys([0, 0.2], [0.28, 1], [0.72, 0.78], [1, 0]),
    color: own('horizonGlints') ? ['primary', 'secondary'] : [hot('horizonGlints'), 'accent'],
    alphaOver: pix ? undefined : bump(0.35),
    glow: soft ? 0.85 : 0.2,
  });

  if (!calm) {
    fx.feel({ at: 0.06, shake: 0.07 });
  }
  fx.sound('rise', { at: 0.03, pitch: 0.86 + 0.24 * frontGlowSpeed, volume: 0.68 });
  fx.sound('sparkle', { at: waveDur * 0.45, pitch: 1.0, volume: 0.52 });
  fx.sound('sparkle', { at: Math.min(0.96, waveDur * 0.92), pitch: 1.24, volume: 0.70 });
}

export default defineEffect({
  id: 'light.cache-warm-cascade',
  title: 'Cache warm cascade',
  category: 'light',
  kind: 'lamprow',
  objects: ['tieredWall'],
  use: 'Play on a tiered shrine wall, ledger bank or warm-up sequence when tallow lights flare on the nearest shelf first and climb back row by row to an amber horizon line.',
  find: {
    en: [
      'cache warm', 'warm cascade', 'tallow candles', 'tiered shelves', 'lamp stack',
      'row cascade', 'shrine lights', 'warm up', 'amber horizon', 'candle wall',
    ],
    zh: ['缓存预热级联', '烛火阶梯壁', '层级点亮', '暖光波浪', '蜡烛架', '逐行预热'],
  },
  events: ['level.start', 'ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // At wallWidth 4.6 (quadHalfW ~2.67, quadHalfH ~2.6) + rising motes & sparks, everything stays inside 3.8 units.
  extentMax: 3.8,
  elemental: true,
  params: {
    frontGlowSpeed: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'How quickly the warm-up glow climbs from the nearest shelf back to the farthest amber line.',
    },
    rowGap: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'Vertical spacing and stone shelf ledge thickness separating each receding tier.',
    },
    tileWarmth: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Warmth of the illuminated tile squares, candle flame flare height and far horizon glow.',
    },
    wallWidth: {
      default: 3.5,
      min: 2.2,
      max: 4.6,
      about: 'Width of the nearest front shelf of the tiered tile wall, in units.',
    },
    shelfRows: {
      default: 4,
      min: 3,
      max: 6,
      about: 'Number of receding horizontal tile shelves from nearest to farthest; rounded to a whole number.',
    },
    tilesPerRow: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of illuminated tile squares and tallow candles across each shelf; rounded to a whole number.',
    },
    motes: {
      default: 20,
      min: 0,
      max: 46,
      about: 'Warm glowing candle motes drifting upward off each shelf as it ignites; 0 for none.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Crisp tallow wick sparks hopping off the front candles and falling with gravity; 0 for none.',
    },
  },
  variants: {
    tallowShrine: {
      about: 'Warm beeswax amber flames climbing a terracotta shrine wall with dense drifting candle motes.',
      colors: ['#ffb84d', '#7d3f1d', '#ffe88a', '#fffbe6'],
      params: { tileWarmth: 1.35, motes: 36, rowGap: 1.15 },
    },
    lanternCrypt: {
      about: 'Cool spirit-cyan lamps lighting a tall six-tier narrow stone crypt stack at a brisk cascade pace.',
      colors: ['#5ce6ff', '#1e426e', '#c2f7ff', '#f0ffff'],
      params: { shelfRows: 6, wallWidth: 2.6, frontGlowSpeed: 1.55, tilesPerRow: 6 },
    },
    kilnPreheat: {
      about: 'Wide blazing vermilion-gold kiln shelves flaring intensely with heavy falling embers and thick ledges.',
      colors: ['#ff6a2b', '#691c14', '#ffd84d', '#fff4cc'],
      params: { wallWidth: 4.1, tileWarmth: 1.65, rowGap: 1.45, sparks: 30 },
    },
    quietLedger: {
      about: 'Compact three-tier silver-gold archive shelf settling softly with slim gaps and zero loose particles.',
      colors: ['#d4b26a', '#484d5e', '#f5e7b8'],
      params: { shelfRows: 3, wallWidth: 2.3, rowGap: 0.65, motes: 0, sparks: 0 },
      parts: { warmMotes: { off: true }, waxSparks: { off: true } },
    },
    amberPanel: {
      about: 'A stepped panel lights up row by row in warm amber and fades away.',
      colors: ['#ff9f21', '#71320d', '#ffcf64', '#fff0b8'],
      speed: 0.8,
      params: { shelfRows: 6, tilesPerRow: 6, rowGap: 0.86, tileWarmth: 1.24, motes: 0, sparks: 0 },
      parts: { tallowFlames: { off: true }, cascadeWave: { off: true }, horizonGlints: { off: true } },
    },
    peachHorizon: {
      about: 'Rows of small lamps fade beneath a band of peach light on the horizon.',
      colors: ['#ff9161', '#67343d', '#ffaf85', '#ffe4cf'],
      speed: 0.72,
      params: { shelfRows: 3, tilesPerRow: 7, rowGap: 0.52, wallWidth: 4.2, frontGlowSpeed: 1.24, motes: 0, sparks: 0 },
      parts: { cascadeWave: { off: true } },
    },
    mosaicWall: {
      about: 'Turquoise mosaic tiles light up one row at a time from the bottom of a stepped wall.',
      colors: ['#55ffdf', '#0b1832', '#174979'],
      speed: 0.76,
      params: {
        shelfRows: 4, tilesPerRow: 7, rowGap: 0.84, wallWidth: 4.2,
        frontGlowSpeed: 0.85, tileWarmth: 1.5, motes: 0, sparks: 0,
      },
      parts: { tallowFlames: { off: true }, cascadeWave: { off: true }, horizonGlints: { off: true } },
    },
    scoreboardFlash: {
      about: 'Rows of amber scoreboard lamps flash upward to a red strip at the top.',
      colors: ['#ffbd23', '#0a1528', '#ff431a', '#fffad6'],
      speed: 1.5,
      params: {
        shelfRows: 5, tilesPerRow: 7, rowGap: 0.82, wallWidth: 4.3,
        frontGlowSpeed: 0.84, tileWarmth: 1.45, motes: 0, sparks: 0,
      },
      parts: { tallowFlames: { off: true }, cascadeWave: { off: true }, horizonGlints: { off: true } },
    },
    warmWallPulse: {
      about: 'A pulse of honey-colored light rises up a tiled wall and fades.',
      colors: ['#eb883d', '#522b21', '#a4552e', '#ffe3a5'],
      speed: 1.2,
      glow: 1.8,
      params: {
        shelfRows: 6, tilesPerRow: 4, rowGap: 1.2, wallWidth: 3.2,
        frontGlowSpeed: 0.91, tileWarmth: 1.3, motes: 0, sparks: 0,
      },
      parts: {
        tallowFlames: { off: true }, horizonGlints: { off: true },
        cascadeWave: { colors: ['#ffad44', '#ffebbb'], size: 2.6 },
      },
    },
    steelWallScan: {
      about: 'A blue-white band of light climbs a wall of steel panels.',
      colors: ['#93a6b8', '#495969', '#546b81', '#f6ffff'],
      speed: 0.8,
      params: {
        shelfRows: 6, tilesPerRow: 4, rowGap: 1.08, wallWidth: 3.2,
        frontGlowSpeed: 0.84, tileWarmth: 1.4, motes: 0, sparks: 0,
      },
      parts: {
        tallowFlames: { off: true }, horizonGlints: { off: true },
        cascadeWave: { colors: ['#20cdff', '#f6ffff'], size: 2 },
      },
    },
  },
  source: 'cache-warm-cascade/tallow-stack-first-row',
  build(fx) {
    buildWarmCascade(fx, false);
  },
  reduced(fx) {
    buildWarmCascade(fx, true);
  },
});
