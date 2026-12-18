import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { pendantLamp, waxBench, waxIron } from '../../shapes/smoke-ski-wax-iron-steam.ts';

type Params =
  | 'lampWarmth'
  | 'benchLength'
  | 'shadowDepth'
  | 'ironGlide'
  | 'steamRate'
  | 'steamHeight'
  | 'waxDrops'
  | 'hazeMotes';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
/** Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps). */
const PERIOD = 2;
/** Seconds for the bench heater & hanging lamp to click on and warm up. */
const OPEN = 0.28;
/** Seconds for the workshop lamp, steam and iron heat to cool down cleanly on stop(). */
const RELEASE = 0.48;
/** Share of the release at which standing shapes finish closing to zero. */
const GONE = 0.74;

/** Smooth cool-down close curve over the release: crisp shut-off with zero ghosts. */
function coolOff(e: number): number {
  const x = Math.min(1, e / GONE);
  return 1 - ease.inCubic(x);
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.benchLength;
  const warmth = fx.p.lampWarmth;
  const shadow = fx.p.shadowDepth;
  const glide = (calm ? 0.22 : 1) * fx.p.ironGlide;
  const H = fx.p.steamHeight;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const lampY = 0.44 * L;
  const benchY = -0.58 * L;
  const ironY = -0.24 * L;

  const lampW = 0.88 * L;
  const lampH = 0.72 * L;
  const benchW = 1.12 * L;
  const benchH = 0.44 * L;
  const ironW = 0.42 * L;
  const ironH = 0.27 * L;

  // Subtle heater-thermostat warmth swell over the 2 s cycle (matches at u=0 and u=1).
  const heaterSwell = (u: number): number => 0.5 - 0.5 * Math.cos(u * TAU);
  const warmAt = (u: number): number => warmth * (0.86 + 0.22 * heaterSwell(u));
  const ironX = (u: number): number => 0.54 * L * glide * Math.sin(u * TAU);

  const shrinkOut = { size: keys([0, 1], [0.3, 0]) };
  const steamSize = pix
    ? keys([0, 0.48], [0.22, 1], [0.74, 0.86], [1, 0])
    : keys([0, 0.4], [0.24, 1.02], [0.76, 1.1], [1, 0.22]);
  const steamAlpha = pix ? undefined : fade(0.14, 0.38);
  const dropSize = pix
    ? keys([0, 0.65], [0.25, 1], [0.78, 0.8], [1, 0])
    : keys([0, 0.55], [0.22, 1], [0.78, 0.8], [1, 0.15]);
  const hazeSize = pix ? keys([0, 0.45], [0.28, 1], [0.76, 0.84], [1, 0]) : bump(0.4);
  const steamPaint: Paint = 'primary';
  const dropPaint: Paint = 'accent';
  const hazePaint: Paint = 'accent';

  // ---- 1. Warm hanging lamp light pool fanning down over the pine workbench (`lamp`, soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'lamp',
      loop: false,
      dur: OPEN,
      pos: [0, -0.02 * L],
      size: [
        (u) => L * (0.72 + 0.68 * ease.outCubic(u)),
        (u) => L * (0.64 + 0.58 * ease.outCubic(u)),
      ],
      color: 'primary',
      color2: 'secondary',
      glow: 0.86,
      alpha: (u) => (u < 1 ? 0.3 * Math.min(warmth, 1.3) * ease.out(u) : 0),
      p: { power: 1.8 },
    });
    fx.shape(glow, {
      name: 'lamp',
      at: OPEN,
      pos: [0, -0.02 * L],
      size: [
        (u) => L * (1.36 + 0.1 * heaterSwell(u)),
        (u) => L * (1.18 + 0.08 * heaterSwell(u)),
      ],
      color: 'primary',
      color2: 'secondary',
      glow: 0.86,
      alpha: (u) => (0.24 + 0.09 * heaterSwell(u)) * Math.min(warmth, 1.3),
      p: { power: 1.8 },
      close: { size: coolOff, alpha: coolOff },
    });
  }

  // ---- 2. Long pine ski-tuning workbench, clamped ski and gleaming wall wax tins (`bench`)
  const benchBase = { shadow, span: 0.9, bloom: 0.85 };
  fx.shape(waxBench, {
    name: 'bench',
    loop: false,
    dur: OPEN,
    pos: [0, benchY],
    size: [
      (u) => benchW * (0.68 + 0.32 * ease.outCubic(u)),
      (u) => benchH * (0.68 + 0.32 * ease.outCubic(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.78,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...benchBase, warmth: (u) => warmth * (0.35 + 0.65 * ease.out(u)) },
  });
  fx.shape(waxBench, {
    name: 'bench',
    at: OPEN,
    pos: [0, benchY],
    size: [benchW, benchH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.78,
    p: { ...benchBase, warmth: warmAt },
    close: flat
      ? { size: (e) => (coolOff(e) < 0.3 ? 0 : coolOff(e)) }
      : { size: coolOff, alpha: coolOff },
  });

  // ---- 3. Hanging enamel workshop pendant lamp (`lamp`)
  const lampBase = { shadow, cone: 0.9, bloom: 0.92 };
  fx.shape(pendantLamp, {
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    size: [
      (u) => lampW * (0.62 + 0.38 * ease.outBack(u)),
      (u) => lampH * (0.62 + 0.38 * ease.outBack(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: 0.86,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...lampBase, warmth: (u) => warmth * (0.3 + 0.7 * ease.out(u)) },
  });
  fx.shape(pendantLamp, {
    name: 'lamp',
    at: OPEN,
    pos: [0, lampY],
    size: [lampW, lampH],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: 0.86,
    p: { ...lampBase, warmth: warmAt },
    close: flat
      ? { size: (e) => (coolOff(e) < 0.3 ? 0 : coolOff(e)) }
      : { size: coolOff, alpha: coolOff },
  });

  // Workshop bench light paired with `lamp`.
  fx.light({
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: [0, lampY - 0.1 * L],
    color: 'primary',
    intensity: ramp(0.2, 1.15 * warmth, ease.out),
    radius: 2.5 * L + 0.9,
  });
  fx.light({
    name: 'lamp',
    at: OPEN,
    pos: [0, lampY - 0.1 * L],
    color: 'primary',
    intensity: (u) => (0.9 + 0.25 * heaterSwell(u)) * warmth,
    radius: 2.5 * L + 0.9,
    close: { alpha: coolOff },
  });

  // ---- 4. Curling warm wax-iron steam plumes rising behind the iron into the lamp cone (`steam`)
  if (fx.p.steamRate > 0) {
    const puffMin = (soft ? 0.165 : 0.11) * (0.82 + 0.26 * H);
    const puffMax = (soft ? 0.31 : 0.205) * (0.82 + 0.26 * H);
    // Opening hiss puff as the heated iron touches the wax bar.
    fx.sprites({
      name: 'steam',
      loop: false,
      at: 0.05,
      sprite: 'puff',
      count: Math.max(3, fx.p.steamRate * 0.42 * k),
      emit: 0.16,
      life: [0.42, 0.68],
      from: { shape: 'box', w: 1.02 * L, h: 0.14 * L, at: [0, ironY + 0.16 * L] },
      dir: UP,
      spread: 0.9,
      speed: [0.28 * H, 0.64 * H],
      gravity: -1.1 * H,
      drag: 1.1,
      wobble: calm ? undefined : { amp: 0.18 * L, freq: 1.4 },
      size: [puffMin, puffMax],
      sizeOver: steamSize,
      alphaOver: steamAlpha,
      spin: calm ? 0 : [-1.4, 1.4],
      color: steamPaint,
      glow: 0.72,
    });
    // Sustained curling wax steam rising through the warm lamp beam (max life 1 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'steam',
      sprite: 'puff',
      rate: fx.p.steamRate * n,
      life: [0.6, 1],
      from: { shape: 'box', w: 1.2 * L * (0.55 + 0.45 * glide), h: 0.16 * L, at: [0, ironY + 0.18 * L] },
      dir: UP,
      spread: 0.85,
      speed: [0.26 * H, 0.56 * H],
      gravity: -1.08 * H,
      drag: 0.95,
      wobble: calm ? undefined : { amp: 0.2 * L, freq: 1.25 },
      size: [puffMin, puffMax],
      sizeOver: steamSize,
      alphaOver: steamAlpha,
      spin: calm ? 0 : [-1.2, 1.2],
      color: steamPaint,
      glow: 0.72,
      close: shrinkOut,
    });
    // Final release puff lifting off as the iron is lifted on stop() — finishes well before RELEASE ends.
    fx.sprites({
      name: 'steam',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(3, fx.p.steamRate * 0.35 * k),
      emit: 0.05,
      life: [0.14, 0.23],
      from: { shape: 'box', w: 0.95 * L, h: 0.12 * L, at: [0, ironY + 0.16 * L] },
      dir: UP,
      spread: 0.9,
      speed: [0.35 * H, 0.72 * H],
      gravity: -1.2 * H,
      drag: 1.3,
      size: [puffMin * 0.95, puffMax * 0.92],
      sizeOver: keys([0, 0.85], [0.5, 1], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.24),
      color: steamPaint,
      glow: 0.72,
    });
  }

  // ---- 5. Heated ski-waxing iron gliding smoothly in front of the steam across the pine bench (`iron`)
  fx.shape(waxIron, {
    name: 'iron',
    loop: false,
    dur: OPEN,
    pos: [0, ironY],
    size: [
      (u) => ironW * (0.45 + 0.55 * ease.outBack(u)),
      (u) => ironH * (0.45 + 0.55 * ease.outBack(u)),
    ],
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: 0.96,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { warmth: (u) => warmth * ease.out(u), bloom: 0.95 },
  });
  fx.shape(waxIron, {
    name: 'iron',
    at: OPEN,
    pos: (u) => [ironX(u), ironY],
    size: [ironW, ironH],
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: 0.96,
    p: { warmth: warmAt, bloom: 0.95 },
    close: flat
      ? { size: (e) => (coolOff(e) < 0.32 ? 0 : coolOff(e)) }
      : { size: coolOff, alpha: coolOff },
  });

  // ---- 6. Melted amber wax droplets dripping downward off the bench & iron edge (`waxDrops`)
  if (fx.p.waxDrops > 0) {
    fx.sprites({
      name: 'waxDrops',
      sprite: 'drop',
      rate: fx.p.waxDrops * n,
      life: [0.42, 0.64],
      from: { shape: 'box', w: 1.2 * L * (0.55 + 0.45 * glide), h: 0.1 * L, at: [0, ironY - 0.12 * L] },
      dir: DOWN,
      spread: 0.55,
      speed: [0.14, 0.38],
      gravity: 2.4,
      drag: 0.45,
      size: [0.095, 0.155],
      sizeOver: dropSize,
      alphaOver: pix ? undefined : fade(0.08, 0.25),
      color: dropPaint,
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 7. Sweet pine-wax resin haze motes drifting lazily inside the lamp beam (`haze`)
  if (fx.p.hazeMotes > 0) {
    fx.sprites({
      name: 'haze',
      sprite: 'flare',
      rate: fx.p.hazeMotes * n,
      life: [0.6, 1],
      from: { shape: 'box', w: 1.45 * L, h: 0.95 * L, at: [0, 0.12 * L] },
      dir: UP,
      spread: 1.4,
      speed: [0.14, 0.36],
      gravity: -0.45,
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.14 * L, freq: 1.1 },
      size: [0.085, 0.145],
      sizeOver: hazeSize,
      alphaOver: pix ? undefined : bump(0.42),
      spin: calm ? 0 : [-2.2, 2.2],
      color: hazePaint,
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- Audio & subtle heater-click feel
  fx.sound('pop', { volume: 0.5, pitch: 1.1 });
  fx.sound('whoosh', { loop: true, volume: 0.18, pitch: 0.72 });
  fx.sound('pop', { when: 'stop', volume: 0.44, pitch: 0.82 });
  if (!calm) {
    fx.feel({ zoom: 0.008 });
    fx.feel({ when: 'stop', zoom: 0.006 });
  }
}

export default defineEffect({
  id: 'smoke.ski-wax-iron-steam',
  title: 'Ski Wax Iron Steam',
  source: 'ski-wax-iron-steam/waxroom-bench-lamp',
  category: 'smoke',
  kind: 'vapour',
  objects: ['lamp', 'bench', 'iron'],
  use: 'A ski workshop waxing bench is warm and active before the first lift: place over a crafting bench or cabin lamp while warm light, curling wax steam and molten drips hold until stopped.',
  find: {
    en: [
      'ski wax iron steam',
      'waxroom bench lamp',
      'ski workshop',
      'waxing iron',
      'curling steam',
      'pine workbench',
      'wax drips',
      'cabin lamp haze',
      'craft bench steam',
      'warm steam plume',
    ],
    zh: ['滑雪打蜡蒸汽', '熨斗蒸汽', '工作台吊灯', '松木长凳', '蜡油滴落', '工坊雾气'],
  },
  events: ['ambient.dust', 'weather.fog', 'fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.1,
  center: [0, 0.05],
  extentMax: 3.6,
  elemental: true,
  params: {
    lampWarmth: {
      default: 0.9,
      min: 0.35,
      max: 1.35,
      about: 'Warmth and brightness of the hanging workshop lamp, spreading pine-bench light pool and wax-tin sheen.',
    },
    benchLength: {
      default: 1.35,
      min: 0.85,
      max: 1.95,
      about: 'Horizontal span of the pine ski-tuning workbench, lamp cone and iron stroke, in units.',
    },
    shadowDepth: {
      default: 0.65,
      min: 0.15,
      max: 1.15,
      about: 'Depth of the cold workshop shadows under the pine bench and around the enamel lamp shade.',
    },
    ironGlide: {
      default: 0.55,
      min: 0.08,
      max: 0.95,
      about: 'How far the heated waxing iron sweeps back and forth along the ski base on each 2 s pass.',
    },
    steamRate: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Curling warm wax-iron steam puffs rising into the lamp beam per second; 0 for none.',
    },
    steamHeight: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'Buoyant climb height and puff fullness of the curling wax steam above the bench.',
    },
    waxDrops: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Melted amber wax droplets dripping downward off the bench and iron edge per second; 0 for none.',
    },
    hazeMotes: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Floating pine-resin scent motes catching the warm hanging lamp beam per second; 0 for none.',
    },
  },
  variants: {
    amberBench: {
      about: 'Pre-dawn ski waxroom bathed in rich amber bench light with generous curling steam and gleaming tins.',
      colors: ['#ffb347', '#733b1d', '#ffe17d'],
      params: { lampWarmth: 1.18, shadowDepth: 0.85, steamRate: 22, hazeMotes: 16 },
    },
    coldDawn: {
      about: 'A frosty blue workshop just as the heater ticks on, with pale drifting mist, deep shadows and no wax drips.',
      colors: ['#8ad4ff', '#28476e', '#d8f4ff'],
      params: { lampWarmth: 0.52, shadowDepth: 1.08, steamRate: 10, waxDrops: 0 },
      parts: { waxDrops: { off: true } },
      speed: 0.8,
    },
    hotRaceWax: {
      about: 'A high-heat race-day wax tune with brisk full-bench iron passes, tall steam plumes and steady molten drips.',
      colors: ['#ff6829', '#5e2112', '#ffdc4a'],
      params: { lampWarmth: 1.3, ironGlide: 0.9, steamRate: 32, steamHeight: 1.4, waxDrops: 22 },
      speed: 1.25,
    },
    pineResin: {
      about: 'A deep forest-cabin workbench with pine shadows, dense warm resin motes and gentle low-curling vapour.',
      colors: ['#d6a84b', '#224f38', '#8ce8a8'],
      params: { benchLength: 1.55, shadowDepth: 0.9, hazeMotes: 24, steamRate: 12, steamHeight: 0.78 },
    },
    compactVise: {
      about: 'A tight single-ski vise setup with a short plank span, calm iron stroke and light steam wisps.',
      params: { benchLength: 0.95, ironGlide: 0.28, steamRate: 8, waxDrops: 5, hazeMotes: 6 },
      volume: 0.65,
    },
    warmBenchHalo: {
      about: 'A warm golden light halo glowing through thick drifting haze over a lit workshop bench, with no iron or drips.',
      colors: ['#ffb84d', '#753b16', '#ffe9a8'],
      glow: 1.4,
      speed: 0.85,
      params: { lampWarmth: 1.35, benchLength: 1.55, shadowDepth: 0.55, steamRate: 30, steamHeight: 1.12, waxDrops: 0, hazeMotes: 26 },
      parts: {
        iron: { off: true },
        waxDrops: { off: true },
        lamp: { size: 1.22, glow: 1.45, colors: ['#ffca66', '#693414', '#fff5d1'] },
        steam: { size: 1.28, stretch: [1.2, 1.0], colors: ['#ffa93b', '#804116', '#ffe399'] },
        haze: { size: 1.22 },
      },
    },
    snuffedWick: {
      about: 'Thin trails of ash-grey smoke curl upward from a freshly extinguished lamp wick.',
      colors: ['#778394', '#485262', '#d1d6d9'],
      speed: 0.56,
      glow: 0,
      volume: 0,
      params: { benchLength: 0.85, ironGlide: 0.08, steamRate: 20, steamHeight: 1.5, waxDrops: 0, hazeMotes: 0 },
      parts: {
        bench: { off: true },
        iron: { off: true },
        lamp: { off: true },
        steam: { size: 1.14, stretch: [0.75, 1.75] },
      },
    },
    goldenPlume: {
      about: 'A warm golden halo surrounds a rising plume of amber vapour.',
      colors: ['#ffae26', '#351c0b', '#ffda80'],
      speed: 0.68,
      glow: 1.35,
      volume: 0,
      params: { lampWarmth: 1.35, benchLength: 0.94, ironGlide: 0.08, steamRate: 20, steamHeight: 1.3, waxDrops: 0, hazeMotes: 0 },
      parts: {
        bench: { off: true },
        iron: { off: true },
        lamp: { size: 1.54, colors: ['#ffae26', '#271807', '#ffe59b'] },
        steam: { size: 1.22, stretch: [0.86, 1.55], colors: ['#d2be92', '#a8723a', '#fff5dc'], glow: 0.46 },
      },
    },
    warmBenchSheen: {
      about: 'A pendant lamp casts a soft honey-gold sheen across a wooden workbench.',
      colors: ['#ffc46a', '#71391e', '#ffe6a8'],
      speed: 0.55,
      volume: 0,
      params: { lampWarmth: 1.2, benchLength: 1.5, shadowDepth: 0.78, steamRate: 0, waxDrops: 0, hazeMotes: 0 },
      parts: {
        iron: { off: true },
        lamp: { off: false, stretch: [1.12, 1.48], glow: 0.65 },
        bench: { off: false, glow: 1.25, stretch: [1.18, 1.1], colors: ['#ffba50', '#713919', '#ffda88'] },
      },
    },
    flickeringWaxDrips: {
      about: 'Golden wax beads flicker as they drip over the edge of a wooden table.',
      colors: ['#e99342', '#572919', '#ffdf82'],
      speed: 1.35,
      volume: 0,
      params: { lampWarmth: 1.08, benchLength: 1.42, shadowDepth: 0.95, ironGlide: 0.78, steamRate: 0, waxDrops: 14, hazeMotes: 0 },
      parts: {
        lamp: { off: true },
        iron: { off: true },
        bench: { glow: 0.78, stretch: [1.18, 1.12], colors: ['#f3a35c', '#88462c', '#c16832'] },
        waxDrops: { size: 1.48, stretch: [1.05, 1.18], glow: 1.25 },
      },
    },
    coldBlueIronFog: {
      about: 'Dense cold blue fog billowing around a pulsing frost-lit iron under a surging blue lamp glow, with no wax drips.',
      colors: ['#0080ff', '#0b2447', '#7ad8ff'],
      glow: 1.3,
      speed: 1.45,
      params: { lampWarmth: 1.35, benchLength: 1.25, shadowDepth: 1.1, ironGlide: 0.72, steamRate: 36, steamHeight: 1.22, waxDrops: 0, hazeMotes: 24 },
      parts: {
        waxDrops: { off: true },
        bench: { brightness: 0.42 },
        lamp: { size: 1.15, glow: 1.4, colors: ['#0080ff', '#071b38', '#9be2ff'] },
        steam: { size: 1.38, stretch: [1.15, 1.0], colors: ['#0080ff', '#1658cc', '#8cd6ff'] },
        iron: { size: 1.18, colors: ['#66c2ff', '#0080ff', '#e6f8ff'] },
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
