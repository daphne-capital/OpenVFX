import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { rakingSunbeam, tactileTileStrip, truncatedDomes } from '../../shapes/ambient-platform-edge-tactile-strips.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'domeSpacing'
  | 'glintStrength'
  | 'domeHeight'
  | 'stripLength'
  | 'stripWidth'
  | 'sweepPasses'
  | 'flashRate'
  | 'dustRate';

// 2 seconds: exact whole frames in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.55;
const GONE = 0.78;
const ROOM = 1.22;
const UP = Math.PI / 2;

/** Clean settling close over the release: shrinks cleanly to 0 before GONE with zero flat-theme ghosts. */
function closeStrip(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
    if (e >= GONE) return 0;
    const x = (e - 0.12) / (GONE - 0.12);
    const s = 1.04 * (1 - ease.inCubic(x));
    return flat && s < 0.22 ? 0 : s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.stripLength * Math.sqrt(fx.intensity);
  const W = fx.p.stripWidth * Math.sqrt(fx.intensity);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const passes = calm ? 1 : Math.round(fx.p.sweepPasses);
  const glint = fx.p.glintStrength;
  const height = fx.p.domeHeight;
  const cols = Math.max(4, Math.min(11, Math.round(fx.p.stripLength / (0.4 * fx.p.domeSpacing))));
  const rows = fx.p.stripWidth >= 1.35 ? 3 : 2;
  const slant = 0.42 + 0.16 * fx.p.sweepPasses;

  // Tile strip quad half-dimensions so tile spans [-L/2, +L/2] horizontally and [-W/2, +W/2] vertically
  const tileHW = (L * 0.5) / 0.88;
  const tileHH = (W * 0.5) / 0.44;
  const shut = closeStrip(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const introAlpha = flat ? 1 : fade(0.1, 0);
  const introGrow = (u: number): number => 0.48 + 0.52 * ease.outBack(u);

  // ====================================================================
  // 1. TILE STRIP (space: 'ground'): modular paving & front safety edge
  // ====================================================================
  fx.shape(tactileTileStrip, {
    name: 'tileStrip', loop: false, dur: OPEN, space: 'ground',
    size: [(u) => tileHW * introGrow(u), (u) => tileHH * (0.4 + 0.6 * ease.outCubic(u))],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.12,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { halfW: 0.88, halfH: 0.44, passes: 1, glint: glint * 0.5, relief: height },
  });
  fx.shape(tactileTileStrip, {
    name: 'tileStrip', at: OPEN, space: 'ground',
    size: [tileHW, tileHH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.12,
    p: { halfW: 0.88, halfH: 0.44, passes, glint, relief: height },
    close: { size: shut },
  });

  // ====================================================================
  // 2. DOMES (space: 'ground'): raised truncated tactile blister grid
  // ====================================================================
  fx.shape(truncatedDomes, {
    name: 'domes', loop: false, dur: OPEN, space: 'ground',
    size: [(u) => tileHW * introGrow(u), (u) => tileHH * (0.4 + 0.6 * ease.outCubic(u))],
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.35,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { halfW: 0.82, halfH: 0.25, offsetY: 0.09, cols, rows, height, glint: glint * 0.45, passes: 1 },
  });
  fx.shape(truncatedDomes, {
    name: 'domes', at: OPEN, space: 'ground',
    size: [tileHW, tileHH],
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.35,
    p: { halfW: 0.82, halfH: 0.25, offsetY: 0.09, cols, rows, height, glint, passes },
    close: { size: shut },
  });

  // ====================================================================
  // 3. SUN SWEEP (space: 'ground'): slanted winter light gliding on tile
  // ====================================================================
  fx.shape(rakingSunbeam, {
    name: 'sunSweep', at: OPEN, space: 'ground',
    size: [tileHW, tileHH],
    color: 'accent', color2: 'core', color3: 'primary', glow: 0.72,
    p: { halfW: 0.88, halfH: 0.44, passes, glint, slant },
    close: { size: shut },
  });
  fx.light({
    name: 'sunSweep', at: OPEN, pos: [0, 0.1],
    color: 'accent',
    intensity: (u) => {
      const ph = (u * passes) % 1;
      const env = Math.sin(ph * Math.PI);
      return (0.35 + 0.65 * env) * glint;
    },
    radius: L * 1.15,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ====================================================================
  // 4. DOME FLASHES: specular star glints popping off lit dome crowns
  // ====================================================================
  if (fx.p.flashRate > 0) {
    const flashBoost = 0.75 + 0.25 * glint;
    fx.sprites({
      name: 'domeFlashes', at: OPEN, sprite: 'flare',
      rate: fx.p.flashRate * n,
      life: [0.32, 0.5],
      from: { shape: 'box', w: L * 0.9, h: W * 0.46, at: [0, 0.08 * W] },
      dir: UP, spread: 0.7, speed: [0.18 * flashBoost, 0.48 * flashBoost],
      // Buoyant light glints lift softly above the lit dome tops
      gravity: -0.95, drag: 1.2,
      size: [0.085 * Math.sqrt(flashBoost), 0.15 * Math.sqrt(flashBoost)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.72, 0.85], [1, 0]) : bump(0.32),
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      spin: calm || pix ? 0 : [-3, 3],
      color: ['core', 'accent', 'primary'], glow: 1,
      close: shrinkOut,
    });
    // Crisp final glint lift on stop
    fx.sprites({
      name: 'domeFlashes', when: 'stop', sprite: 'flare',
      count: Math.max(4, fx.p.flashRate * 0.5) * k, emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'box', w: L * 0.85, h: W * 0.4, at: [0, 0.08 * W] },
      dir: UP, spread: 0.8, speed: [0.5, 1.1], gravity: -1.1, drag: 1.4,
      size: [0.08, 0.13],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: ['core', 'accent'], glow: 1,
    });
  }

  // ====================================================================
  // 5. DUST MOTES: calm winter platform air dust settling through sun
  // ====================================================================
  if (fx.p.dustRate > 0) {
    fx.sprites({
      name: 'dustMotes', at: OPEN, sprite: 'mote',
      rate: fx.p.dustRate * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: L * 0.96, h: Math.max(0.7, W * 0.8), at: [0, 0.32 * W] },
      dir: 0, spread: 1.2, speed: [0.25, 0.65],
      // Fine winter platform dust drifts gently down under real gravity (scaled by io.gravity)
      gravity: 1.65, drag: 1.5,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.0 },
      size: [0.055, 0.095],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.15, 0.38),
      color: ['accent', 'secondary', 'primary'], glow: 0.75,
      close: shrinkOut,
    });
  }

  // ====================================================================
  // 6. EDGE PULSE: calm boundary marker ring on awaken and on settle
  // ====================================================================
  const pulseSize = Math.max(L * 0.45, W * 0.92);
  if (flat) {
    fx.shape(solidRing, {
      name: 'edgePulse', loop: false, dur: 0.32, space: 'ground',
      size: pulseSize, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.28, 0.92, ease.outCubic), width: ramp(0.1 * Math.sqrt(chunk), 0) },
    });
    fx.shape(solidRing, {
      name: 'edgePulse', when: 'stop', dur: 0.3, space: 'ground',
      size: pulseSize, color: 'accent', color2: 'primary', glow: 0,
      p: { radius: ramp(0.88, 0.3, ease.outCubic), width: ramp(0.1 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'edgePulse', loop: false, dur: 0.34, space: 'ground',
      size: pulseSize * ROOM, color: 'primary', color2: 'core', glow: 0.8,
      alpha: keys([0, 0.2], [0.25, 0.72], [1, 0]),
      p: { radius: ramp(0.25 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.095 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(ring, {
      name: 'edgePulse', when: 'stop', dur: 0.32, space: 'ground',
      size: pulseSize * ROOM, color: 'accent', color2: 'primary', glow: 0.75,
      alpha: keys([0, 0.15], [0.25, 0.68], [1, 0]),
      p: { radius: ramp(0.88 / ROOM, 0.3 / ROOM, ease.outCubic), width: ramp(0.09 / ROOM, 0.03 / ROOM, ease.out) },
    });
  }

  // ====================================================================
  // SOUND & SUBTLE FEEL
  // ====================================================================
  fx.sound('sparkle', { volume: 0.42, pitch: 1.15 });
  fx.sound('rain', { loop: true, volume: 0.16, pitch: 0.82 });
  fx.sound('whoosh', { when: 'stop', volume: 0.32, pitch: 0.9 });

  if (!calm) {
    fx.feel({ zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'ambient.platform-edge-tactile-strips',
  title: 'Platform Edge Tactile Strips',
  category: 'ambient',
  kind: 'sweep',
  objects: ['tileStrip', 'domes'],
  source: 'platform-edge-tactile-strips/truncated-dome-tile-glint',
  use: 'Low raking light slides along a raised tactile dome paving strip at a station platform edge, flashing each dome top in sequence until settling on stop; place along a walkway or platform lip.',
  find: {
    en: [
      'tactile strip', 'platform edge', 'truncated dome', 'blister paving', 'train platform', 'warning tile',
      'station paving', 'raking light', 'dome glint', 'guide strip', 'yellow nosing', 'tactile paving',
    ],
    zh: ['站台盲道', '触觉地砖', '圆点盲道', '站台黄线', '月台边缘', '冬日斜阳', '凸点反光', '引导条带'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.9,
  // At stripLength 3.8, stripWidth 1.45, edgePulse & raking beam stay inside 3.0.
  extentMax: 3.0,
  elemental: true,
  params: {
    domeSpacing: {
      default: 1.0, min: 0.6, max: 1.65,
      about: 'Spacing between raised tactile domes along the tile row: 0.6 packs a dense grid, 1.65 spreads wide studs.',
    },
    glintStrength: {
      default: 1.0, min: 0.3, max: 2.0,
      about: 'Brightness and reach of the sliding winter-sun flash across each truncated dome top.',
    },
    domeHeight: {
      default: 1.0, min: 0.35, max: 2.0,
      about: 'Apparent relief height of the raised domes and length of their raking cast shadows.',
    },
    stripLength: {
      default: 2.6, min: 1.5, max: 3.8,
      about: 'Length of the tactile platform paving strip in units.',
    },
    stripWidth: {
      default: 1.15, min: 0.65, max: 1.65,
      about: 'Depth of the tactile paving strip from platform edge lip to inner guide rib, in units.',
    },
    sweepPasses: {
      default: 1, min: 1, max: 3,
      about: 'Times the raking light slides across the dome row per 2 s loop; rounded to a whole number.',
    },
    flashRate: {
      default: 10, min: 0, max: 26,
      about: 'Specular star glints popping off lit dome tops per second; 0 for none.',
    },
    dustRate: {
      default: 12, min: 0, max: 28,
      about: 'Calm winter platform dust motes drifting through the raking sunbeam per second; 0 for none.',
    },
  },
  variants: {
    winterSun: {
      about: 'Crisp pale winter sunlight raking across slate-grey blister tiles with a high-contrast safety yellow nosing.',
      colors: ['#f4c430', '#5a6472', '#fff1b8'],
      params: { glintStrength: 1.6, domeHeight: 1.45, flashRate: 18, dustRate: 16 },
    },
    sodiumNight: {
      about: 'Warm amber station-lamp haze washing over a long, dense tactile edge strip with slow drifting dust motes.',
      colors: ['#ff9f1c', '#3d3448', '#ffd166'],
      speed: 0.7,
      params: { stripLength: 3.4, domeSpacing: 0.7, dustRate: 24, flashRate: 8 },
    },
    frostPlatform: {
      about: 'Icy morning rime along a compact silver-blue tactile strip with sharp crystalline dome glints and no dust.',
      colors: ['#74c0fc', '#3b5bdb', '#e7f5ff'],
      params: { stripLength: 2.0, domeHeight: 1.3, glintStrength: 1.8, flashRate: 22, dustRate: 0 },
      parts: { dustMotes: { off: true } },
    },
    quietGuide: {
      about: 'A calm, narrow tactile guide strip with gentle dim raking light and no star flashes or dust motes.',
      params: { stripWidth: 0.65, glintStrength: 0.55, flashRate: 0, dustRate: 0 },
      parts: { domeFlashes: { off: true }, dustMotes: { off: true } },
      volume: 0.45,
    },
    trainLightDust: {
      about: 'A sweeping train headlight beam washes across a dim station platform edge and lifts warm sunlit dust motes into the air.',
      colors: ['#d4a13e', '#262b34', '#ffefc2'],
      gravity: -0.65,
      wind: 0.75,
      glow: 1.25,
      params: {
        stripLength: 3.4,
        stripWidth: 1.55,
        domeHeight: 0.5,
        domeSpacing: 1.4,
        glintStrength: 2.0,
        sweepPasses: 1,
        flashRate: 0,
        dustRate: 28,
      },
      parts: {
        tileStrip: { opacity: 0.42, brightness: 0.55 },
        domes: { off: true },
        sunSweep: { colors: ['#ffe8a8', '#fff7dc', '#d9a44e'], brightness: 1.45, glow: 1.5 },
        dustMotes: {
          colors: ['#ffebb0', '#d8a65a', '#9e7c4c'],
          density: 2.4,
          size: 1.15,
          opacity: 0.88,
          brightness: 0.95,
          glow: 0.95,
          offset: [0, -0.22],
        },
        domeFlashes: { off: true },
        edgePulse: { off: true },
      },
    },
    clearFlatGlint: {
      about: 'A translucent flat clear strip with crisp silver-white light glinting smoothly across its surface.',
      colors: ['#e6f4ff', '#bcd6eb', '#ffffff'],
      glow: 1.15,
      params: {
        stripLength: 3.0,
        stripWidth: 0.75,
        domeHeight: 0.35,
        glintStrength: 1.9,
        sweepPasses: 2,
        flashRate: 6,
        dustRate: 0,
      },
      parts: {
        tileStrip: { opacity: 0.36, brightness: 1.25 },
        domes: { off: true },
        sunSweep: { colors: ['#ffffff', '#f0f8ff', '#cde6ff'], brightness: 1.4, glow: 1.3 },
        domeFlashes: { colors: ['#ffffff', '#e6f5ff'], size: 0.75, opacity: 0.85 },
        dustMotes: { off: true },
        edgePulse: { off: true },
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
