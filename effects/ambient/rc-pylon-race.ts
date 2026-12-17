import { bump, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { fieldToolbox, sunSheenStreak } from '../../shapes/ambient-rc-pylon-race.ts';

type Params =
  | 'oilSheen'
  | 'wipeSpread'
  | 'boxScale'
  | 'lidTilt'
  | 'sunPasses'
  | 'vaporRate'
  | 'glintRate';

// 2.0 s period: exact whole drawings in both 15 fps (toon: 30) and 12 fps (pixel: 24), so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.65;
const ATTACK = 0.25;

function closeBox(e: number): number {
  if (e < 0.14) return 1 + 0.03 * ease.out(e / 0.14);
  return 1.03 * Math.max(0, 1 - ease.in(Math.min(1, (e - 0.14) / 0.64)));
}

function buildRcFieldBox(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const sc = fx.p.boxScale * k;
  const sheen = fx.p.oilSheen;
  const spread = fx.p.wipeSpread;
  const lidTilt = fx.p.lidTilt;
  const passes = Math.max(1, Math.round(fx.p.sunPasses));
  const phase = fx.rand.next();

  const quadSize = 1.44 * sc;
  const closeStand = flat
    ? { size: (e: number) => (closeBox(e) < 0.22 ? 0 : closeBox(e)), p: { wet: keys([0, 1], [0.45, 0]), sheen: keys([0, 1], [0.45, 0.15], [0.7, 0]) } }
    : { size: closeBox, alpha: keys([0, 1], [0.64, 0.24], [0.78, 0]), p: { wet: keys([0, 1], [0.5, 0]), sheen: keys([0, 1], [0.5, 0.15], [0.75, 0]) } };
  const closeStreak = flat
    ? { size: keys([0, 1], [0.52, 0]), p: { width: keys([0, 1], [0.48, 0]) } }
    : { size: keys([0, 1], [0.58, 0]), alpha: keys([0, 1], [0.45, 0.1], [0.62, 0]) };
  const closeParticles = { size: keys([0, 1], [0.35, 0]) };

  // 1) Open metal toolbox on the grass strip with wiped castor-oil sheen across its tray.
  fx.shape(fieldToolbox, {
    name: 'toolbox',
    size: quadSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.96,
    glow: flat ? 0 : 0.16,
    p: {
      sheen: calm ? sheen * 0.65 : sheen,
      spread,
      lidTilt,
      passes,
      phase,
      wet: 1,
      solid: flat ? 1 : 0,
    },
    close: closeStand,
  });

  // Warm airfield morning illumination for lit 3D hosts, sharing the toolbox part name.
  fx.light({
    name: 'toolbox',
    color: 'accent',
    intensity: (u) => (0.45 + 0.45 * pulse(passes)(u)) * Math.min(1.5, 0.55 + 0.45 * sheen),
    radius: 2.8 * sc,
    pos: [-0.08 * sc, -0.18 * sc],
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  // 2) Slow shimmering morning-sun reflection streak & star glint riding across the oily smear.
  fx.shape(sunSheenStreak, {
    name: 'oilStreak',
    size: quadSize,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : 0.92,
    glow: flat ? 0 : Math.min(1, 0.65 + 0.25 * sheen),
    p: {
      sheen: calm ? sheen * 0.55 : sheen,
      spread,
      width: 1,
      passes,
      phase,
      solid: flat ? 1 : 0,
    },
    close: closeStreak,
  });

  // 3) Subtle curved sunlight-shimmer ribbon skimming across the castor-oil tray once per period.
  const arcW = (flat ? 0.068 : 0.060) * sc * (0.6 + 0.4 * sheen);
  fx.ribbon({
    name: 'sheenArc',
    path: (s, u) => {
      const span = 0.52 * sc * Math.min(1.4, 0.65 + 0.35 * spread);
      const x = lerp(-span, span, s) - 0.10 * sc;
      const arch = Math.sin(s * Math.PI) * (calm ? 0.06 : 0.15) * sc;
      const shimmer = calm ? 0 : Math.sin(u * TAU * passes + s * 4.0) * 0.025 * sc;
      const y = -0.28 * sc + arch + shimmer;
      return [x, y];
    },
    head: keys([0, 0], [0.65, 1], [1, 1]),
    tail: keys([0, 0], [0.22, 0], [0.88, 1], [1, 1]),
    width: (u) => arcW * bump(0.45)(u) * (calm ? 0.55 : 1.0),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : (u) => bump(0.45)(u) * 0.85,
    glow: flat ? 0 : 0.82,
    segments: 16,
    close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) },
  });

  // 4) Warm morning castor-oil evaporation motes rising slowly off the tray (max life 1.0 s divides PERIOD 2 s).
  const vapRate = Math.max(2, fx.p.vaporRate * fx.intensity * (calm ? 0.5 : 1) * (pixel ? 0.72 : 1));
  const vapColors: readonly Role[] = ['accent', 'primary', 'secondary'];
  fx.sprites({
    name: 'oilVapor',
    sprite: 'mote',
    rate: vapRate,
    life: [0.55, 1.0],
    from: { shape: 'box', w: 0.92 * sc * Math.min(1.4, 0.65 + 0.35 * spread), h: 0.24 * sc, at: [-0.08 * sc, -0.24 * sc] },
    dir: Math.PI / 2,
    spread: 0.75,
    speed: calm ? [0.14, 0.36] : [0.24, 0.62],
    drag: 1.3,
    gravity: -1.35,
    size: [0.055 * sc, 0.105 * sc],
    sizeOver: flat
      ? keys([0, 0.4], [0.22, 1], [0.72, 0.58], [0.73, 0])
      : keys([0, 0.3], [0.22, 1], [0.76, 0.72], [1, 0]),
    alphaOver: flat ? fade(0, 0) : fade(0.16, 0.36),
    color: vapColors,
    glow: flat ? 0 : 0.75,
    wobble: calm ? undefined : { amp: 0.12, freq: 2.6 },
    close: closeParticles,
  });

  // 5) Crisp sunlight glints hopping off the metallic tray lip & oil smear under real downward gravity (life 0.5 s divides PERIOD 2 s).
  if (fx.p.glintRate >= 1) {
    const gRate = fx.p.glintRate * fx.intensity * (calm ? 0.5 : 1) * (pixel ? 0.7 : 1);
    fx.sprites({
      name: 'sunGlints',
      sprite: 'flare',
      rate: gRate,
      life: [0.28, 0.5],
      from: { shape: 'box', w: 0.96 * sc * Math.min(1.4, 0.65 + 0.35 * spread), h: 0.22 * sc, at: [-0.06 * sc, -0.22 * sc] },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: calm ? [0.35, 0.75] : [0.65, 1.35],
      drag: 1.5,
      gravity: 1.9,
      size: pixel ? [0.075 * sc, 0.13 * sc] : [0.085 * sc, 0.16 * sc],
      sizeOver: flat
        ? keys([0, 0.25], [0.3, 1], [0.70, 0.5], [0.71, 0])
        : bump(0.28),
      rot: pixel ? 0 : [0, 1.57],
      spin: pixel ? 0 : [-2.2, 2.2],
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.36),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.92,
      close: closeParticles,
    });
  }

  // Subtle sun-warmed airfield pit audio & gentle focus.
  fx.sound('sweep', { loop: false, pitch: 1.22, volume: 0.34 });
  fx.sound('charge', { loop: true, pitch: 0.78, volume: 0.20 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.12, volume: 0.34 });
  fx.feel({ at: 0.06, zoom: 0.014 });
}

export default defineEffect({
  id: 'ambient.rc-pylon-race',
  title: 'RC Pylon Race',
  category: 'ambient',
  kind: 'sweep',
  objects: ['toolbox'],
  use: 'An open metal field toolbox rests on a grass strip with a smear of castor oil across its tray, catching the climbing morning sun in a slow shimmering streak before drying to a dull film on stop.',
  find: {
    en: [
      'rc pylon race',
      'field toolbox',
      'castor oil sheen',
      'metal tray',
      'grass strip',
      'morning sun shimmer',
      'pit box',
      'airfield oil film',
    ],
    zh: ['航模竞速', '金属工具箱', '蓖麻油光泽', '草地跑道', '晨光反光', '机务箱'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 1.75,
  extentMax: 2.65,
  center: [0, 0.04],
  elemental: true,
  source: 'rc-pylon-race/tallow-stained-field-box',
  params: {
    oilSheen: {
      default: 1.0,
      min: 0.25,
      max: 1.9,
      about: 'Brightness and iridescence of the castor-oil sheen catching the climbing morning sun.',
    },
    wipeSpread: {
      default: 1.0,
      min: 0.4,
      max: 1.7,
      about: 'Breadth of the wiped castor-oil smear and shimmering streak across the metal tray.',
    },
    boxScale: {
      default: 1.0,
      min: 0.68,
      max: 1.4,
      about: 'Overall size of the open metal field toolbox and grass strip.',
    },
    lidTilt: {
      default: 0.72,
      min: 0.35,
      max: 1.0,
      about: 'How far back the hinged metal toolbox lid lies open; 0.35 half-cracked, 1.0 wide open.',
    },
    sunPasses: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Number of shimmering morning-sun passes sweeping across the tray per 2 s loop; rounded to a whole number.',
    },
    vaporRate: {
      default: 10,
      min: 2,
      max: 26,
      about: 'Rate of warm morning evaporation motes drifting upward off the oily tray per second.',
    },
    glintRate: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Rate of crisp sunlight glints twinkling along the tray and oil smear per second; 0 for none.',
    },
  },
  variants: {
    castorDawn: {
      about: 'Warm honey-amber castor oil gleaming across an olive-steel pit box on dewy morning grass.',
      colors: ['#e3b25b', '#3d4c3b', '#fff0a8'],
      params: { oilSheen: 1.65, wipeSpread: 1.45, vaporRate: 18, glintRate: 22 },
    },
    racingRed: {
      about: 'Classic crimson enameled pit toolbox with brisk double sun passes and bright chrome highlights.',
      colors: ['#ff6b52', '#5c1816', '#ffd966'],
      params: { sunPasses: 2, oilSheen: 1.5, lidTilt: 0.95, boxScale: 1.18, glintRate: 24 },
      speed: 1.2,
    },
    driedFilm: {
      about: 'Late-morning dried brown castor film on a half-closed tin box with faint sheen and no glints.',
      colors: ['#a37b56', '#3b2c20', '#d6b68a'],
      params: { oilSheen: 0.35, wipeSpread: 0.65, lidTilt: 0.42, glintRate: 0, vaporRate: 4 },
      parts: { sheenArc: { off: true } },
      speed: 0.75,
      volume: 0.65,
    },
    methanolFrost: {
      about: 'Cool silver-cyan fuel sheen shimmering across a brushed aluminum field tray in crisp early air.',
      colors: ['#92e3ff', '#28394d', '#d9f8ff'],
      params: { wipeSpread: 1.6, oilSheen: 1.4, sunPasses: 3, vaporRate: 22 },
    },
    coldMorningShimmer: {
      about: 'Crisp pale-blue morning air shimmer with a soft sunlit haze shaft, drifting frost mist, and fine air glints without the toolbox.',
      colors: ['#a6d9f5', '#5a82a6', '#eaf7ff'],
      params: { oilSheen: 0.9, wipeSpread: 1.7, boxScale: 1.32, sunPasses: 2, vaporRate: 26, glintRate: 20 },
      parts: {
        toolbox: { off: true },
        sheenArc: { off: true },
        oilStreak: { offset: [0.04, 0.22], stretch: [1.3, 1.22], saturation: 0.8 },
        oilVapor: { offset: [0, 0.14], size: 1.24, stretch: [1.38, 1.22], saturation: 0.82 },
        sunGlints: { offset: [0, 0.18], size: 0.58, stretch: [1.36, 1.24] },
      },
      speed: 0.68,
      glow: 1.15,
      density: 1.3,
    },
    silverLidShimmer: {
      about: 'A narrow white reflection shimmers across the raised silver lid of a metal toolbox.',
      colors: ['#acbbc9', '#465668', '#f5fcff'],
      params: { lidTilt: 1, oilSheen: 1.12, wipeSpread: 0.88, sunPasses: 2, glintRate: 5 },
      parts: {
        oilVapor: { off: true },
        oilStreak: { offset: [0.08, 0.47], stretch: [1.24, 0.46] },
        sheenArc: { offset: [0.08, 0.49], stretch: [1.04, 0.65] },
        sunGlints: { offset: [0, 0.5], size: 0.65 },
      },
      speed: 0.78,
      glow: 0.85,
    },
    gleamingWipeStreak: {
      about: 'Bright gleaming wipe streak and shimmering highlight arc sweeping across a smooth surface with crisp specular glints.',
      colors: ['#dff4ff', '#6c98b8', '#ffffff'],
      params: { oilSheen: 1.85, wipeSpread: 1.65, boxScale: 1.25, sunPasses: 2, vaporRate: 2, glintRate: 18 },
      parts: {
        toolbox: { off: true },
        oilVapor: { off: true },
        oilStreak: { offset: [0, 0.24], stretch: [1.35, 1.05] },
        sheenArc: { offset: [0, 0.24], stretch: [1.25, 0.85] },
        sunGlints: { offset: [0, 0.24], size: 0.85 },
      },
      speed: 1.15,
      glow: 1.35,
    },
  },
  build(fx) {
    buildRcFieldBox(fx, false);
  },
  reduced(fx) {
    buildRcFieldBox(fx, true);
  },
});
