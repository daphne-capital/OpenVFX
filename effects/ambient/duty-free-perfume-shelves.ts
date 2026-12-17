import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  bottleMirrorEchoes,
  mirrorShelfBackdrop,
  perfumeBottleRow,
} from '../../shapes/ambient-duty-free-perfume-shelves.ts';

type Params =
  | 'shelfWidth'
  | 'echoCount'
  | 'shelfTilt'
  | 'reflectFade'
  | 'slideSpan'
  | 'bottleCount'
  | 'glints'
  | 'scentMist';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Smooth showcase reveal before the seamless mirrored loop hands over at OPEN.
const OPEN = 0.35;
// Clean release fade & shrink after stop().
const RELEASE = 0.65;
const GONE = 0.82;

/** Standing close curve: brief boutique glint swell, then shrinks cleanly to 0 before GONE. */
function closeShelf(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.16) return 1 + 0.04 * ease.out(e / 0.16);
    const x = Math.min(1, (e - 0.16) / (GONE - 0.16));
    const v = 1.04 * (1 - ease.in(x));
    return v < (flat ? 0.18 : 0.025) ? 0 : v;
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.shelfWidth;
  const echoes = Math.round(fx.p.echoCount);
  const tilt = fx.p.shelfTilt;
  const reflectFade = fx.p.reflectFade;
  const slide = fx.p.slideSpan;
  const bottles = Math.round(fx.p.bottleCount);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Mirrored display shelf quad half-dimensions in world units.
  const halfW = W * 1.15;
  const halfH = W * 0.92;
  const waveCycles = calm ? 0 : 1;

  const breathe = pulse(1);
  const introAlpha = (u: number): number => (u < 1 ? (flat ? 1 : fade(0.14, 0)(u)) : 0);
  const introW = (u: number): number => halfW * (0.2 + 0.8 * ease.outBack(u));
  const introH = (u: number): number => halfH * (0.2 + 0.8 * ease.outBack(u));
  const shut = closeShelf(flat);

  const sealRibbon = keys([0, 1], [0.16, 1.15], [0.46, 0]);
  const sealRibbonAlpha = keys([0, 1], [0.46, 1], [0.48, 0]);
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // Match GLSL rot2(-p_tilt) column-major sign so ribbons and cap glints align flush with the tilted shelf.
  const cosT = Math.cos(tilt);
  const sinT = -Math.sin(tilt);
  const rotTilt = (xUv: number, yUv: number): Vec2 => [
    (xUv * cosT - yUv * sinT) * halfW,
    (xUv * sinT + yUv * cosT) * halfH,
  ];

  // ---- 1. Mirrored display wall & bevelled glass shelf ledge (`mirrorWall`) ----
  fx.shape(mirrorShelfBackdrop, {
    name: 'mirrorWall',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.24 : 0,
    alpha: introAlpha,
    p: { tilt, fade: reflectFade, wave: 0, phase },
  });
  fx.shape(mirrorShelfBackdrop, {
    name: 'mirrorWall',
    at: OPEN,
    size: [halfW, halfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.24 : 0,
    p: { tilt, fade: reflectFade, wave: waveCycles, phase },
    close: { size: shut },
  });

  // ---- 2. Sliding doubled mirror reflections & under-shelf glass echoes (`mirrorEchoes`) ----
  fx.shape(bottleMirrorEchoes, {
    name: 'mirrorEchoes',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.45 : 0,
    alpha: introAlpha,
    p: { bottles, echoes, tilt, fade: ramp(0.2, reflectFade, ease.outCubic), slide, wave: 0, phase },
  });
  fx.shape(bottleMirrorEchoes, {
    name: 'mirrorEchoes',
    at: OPEN,
    size: [halfW, halfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.45 : 0,
    p: { bottles, echoes, tilt, fade: reflectFade, slide, wave: waveCycles, phase },
    close: { size: shut },
  });

  // ---- 3. Tall upright invented perfume bottles on the glass shelf (`perfumeRow`) ----
  fx.shape(perfumeBottleRow, {
    name: 'perfumeRow',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.55 : 0.08,
    alpha: introAlpha,
    p: { bottles, tilt, wave: 0, phase },
  });
  fx.shape(perfumeBottleRow, {
    name: 'perfumeRow',
    at: OPEN,
    size: [halfW, halfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.55 : 0.08,
    p: { bottles, tilt, wave: waveCycles, phase },
    close: { size: shut },
  });

  // ---- 4. Glass shelf-lip glint & mirror sheen sweep ribbons (`shelfSheen`) ----
  const ribbonW = (0.042 + 0.022 * reflectFade) * (0.72 + 0.28 * W) * (flat ? 1.08 : 1);
  const introReach = (u: number): number => 0.25 + 0.75 * ease.outCubic(u);

  const ledgePath = (s: number, t: number): Vec2 => {
    const glide = 0.22 * Math.sin(t * TAU * waveCycles + phase * TAU);
    const x = -0.58 + s * 1.16 + glide * 0.22;
    return rotTilt(Math.max(-0.72, Math.min(0.72, x)), -0.06);
  };
  const mirrorSweepPath = (s: number, t: number): Vec2 => {
    const pass = 0.44 * Math.sin(t * TAU * waveCycles + phase * TAU);
    const x = pass + (s - 0.5) * 0.34;
    const y = -0.36 + s * 0.80;
    return rotTilt(Math.max(-0.66, Math.min(0.66, x)), y);
  };

  fx.ribbon({
    name: 'shelfSheen',
    loop: false,
    dur: OPEN,
    path: (s, u) => {
      const pt = ledgePath(s, 0);
      const sc = introReach(u);
      return [pt[0] * sc, pt[1] * sc];
    },
    width: (u) => (u < 1 ? ribbonW * ease.outCubic(u) : 0),
    taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['secondary', 'primary', 'core'],
    alpha: 1,
    glow: soft ? 0.92 : 0.22,
    segments: 18,
  });
  fx.ribbon({
    name: 'shelfSheen',
    at: OPEN,
    path: (s, u) => ledgePath(s, u),
    width: ribbonW,
    taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['secondary', 'primary', 'core'],
    alpha: 1,
    glow: soft ? 0.92 : 0.22,
    segments: 18,
    close: { size: sealRibbon, alpha: sealRibbonAlpha },
  });

  fx.ribbon({
    name: 'shelfSheen',
    loop: false,
    dur: OPEN,
    path: (s, u) => {
      const pt = mirrorSweepPath(s, 0);
      const sc = introReach(u);
      return [pt[0] * sc, pt[1] * sc];
    },
    width: (u) => (u < 1 ? ribbonW * 0.72 * ease.outCubic(u) : 0),
    taper: (s) => Math.sin(s * Math.PI) ** 0.75,
    color: ['primary', 'accent', 'core'],
    alpha: 1,
    glow: soft ? 0.85 : 0.18,
    segments: 16,
  });
  fx.ribbon({
    name: 'shelfSheen',
    at: OPEN,
    path: (s, u) => mirrorSweepPath(s, u),
    width: ribbonW * 0.72,
    taper: (s) => Math.sin(s * Math.PI) ** 0.75,
    color: ['primary', 'accent', 'core'],
    alpha: 1,
    glow: soft ? 0.85 : 0.18,
    segments: 16,
    close: { size: sealRibbon, alpha: sealRibbonAlpha },
  });

  fx.light({
    name: 'shelfSheen',
    at: OPEN,
    color: 'accent',
    intensity: (u) => 0.65 + 0.35 * breathe(u),
    radius: W * 2.5,
    close: { alpha: keys([0, 1], [0.2, 1.3], [0.65, 0]) },
  });

  // ---- 5. Faceted bottle-stopper prism glints (`stopperGlints`) ----
  // Buoyant negative gravity lifts crisp prism glints softly above the bottle stoppers.
  const glintRate = fx.p.glints * fx.intensity;
  const glintSizeOver = pix
    ? keys([0, 0.42], [0.18, 1], [0.74, 0.84], [1, 0])
    : keys([0, 0.25], [0.2, 1], [0.76, 0.72], [1, 0.1]);
  const glintAlphaOver = pix ? undefined : fade(0.12, 0.34);
  const capLineFrom = rotTilt(-0.52, 0.40);
  const capLineTo = rotTilt(0.52, 0.40);

  if (glintRate > 0) {
    fx.sprites({
      name: 'stopperGlints',
      loop: false,
      sprite: 'flare',
      count: Math.max(4, 0.4 * glintRate),
      emit: 0.18,
      life: [0.24, 0.42],
      from: { shape: 'line', from: capLineFrom, to: capLineTo },
      dir: Math.PI / 2,
      spread: 2.0,
      speed: [0.25, 0.75],
      gravity: -1.15,
      drag: 1.6,
      size: [0.06 * Math.sqrt(chunk), 0.105 * Math.sqrt(chunk)],
      sizeOver: glintSizeOver,
      alphaOver: glintAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    // Standing stream: max life 0.5 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'stopperGlints',
      sprite: 'flare',
      rate: glintRate,
      life: [0.3, 0.5],
      from: { shape: 'line', from: capLineFrom, to: capLineTo },
      dir: Math.PI / 2,
      spread: 1.9,
      speed: [0.22, 0.65],
      gravity: -1.15,
      drag: 1.55,
      size: [0.058 * Math.sqrt(chunk), 0.1 * Math.sqrt(chunk)],
      sizeOver: glintSizeOver,
      alphaOver: glintAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'stopperGlints',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(5, 0.5 * glintRate),
      emit: 0.12,
      life: [0.18, 0.28],
      from: { shape: 'line', from: capLineFrom, to: capLineTo },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.35, 0.95],
      gravity: -1.25,
      drag: 1.6,
      size: [0.06 * Math.sqrt(chunk), 0.105 * Math.sqrt(chunk)],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Drifting perfume spray mist droplets (`scentMist`) ----
  // Real downward gravity lets the game's gravity & wind steer the settling boutique scent mist.
  const mistRate = fx.p.scentMist * fx.intensity;
  const mistSizeOver = pix
    ? keys([0, 0.36], [0.18, 1], [0.74, 0.85], [1, 0])
    : keys([0, 0.26], [0.18, 1], [0.78, 0.8], [1, 0.12]);
  const mistAlphaOver = pix ? undefined : fade(0.14, 0.34);

  if (mistRate > 0) {
    fx.sprites({
      name: 'scentMist',
      loop: false,
      sprite: 'mote',
      count: Math.max(4, 0.38 * mistRate),
      emit: 0.2,
      life: [0.45, 0.75],
      from: { shape: 'box', w: halfW * 1.25, h: halfH * 0.85 },
      dir: -Math.PI / 2,
      spread: 2.1,
      speed: [0.22, 0.7],
      gravity: 0.82,
      drag: 1.2,
      size: [0.052 * Math.sqrt(chunk), 0.088 * Math.sqrt(chunk)],
      sizeOver: mistSizeOver,
      alphaOver: mistAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.11, freq: 1.15 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.55 : 0.12,
    });
    // Standing stream: max life 1.0 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'scentMist',
      sprite: 'mote',
      rate: mistRate * 0.68,
      life: [0.6, 1.0],
      from: { shape: 'box', w: halfW * 1.32, h: halfH * 0.92 },
      dir: -Math.PI / 2,
      spread: 2.0,
      speed: [0.2, 0.65],
      gravity: 0.85,
      drag: 1.15,
      size: [0.05 * Math.sqrt(chunk), 0.085 * Math.sqrt(chunk)],
      sizeOver: mistSizeOver,
      alphaOver: mistAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.12, freq: 1.1 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.52 : 0.12,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'scentMist',
      sprite: 'puff',
      rate: mistRate * 0.32,
      life: [0.55, 1.0],
      from: { shape: 'box', w: halfW * 1.2, h: halfH * 0.8 },
      dir: -Math.PI / 2,
      spread: 2.1,
      speed: [0.2, 0.6],
      gravity: 0.72,
      drag: 1.25,
      size: [0.075 * (0.8 + 0.2 * W), 0.13 * (0.8 + 0.2 * W)],
      sizeOver: mistSizeOver,
      alphaOver: mistAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.09, freq: 0.95 },
      color: ['secondary', 'primary', 'secondary'],
      glow: soft ? 0.26 : 0,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'scentMist',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, 0.42 * mistRate),
      emit: 0.12,
      life: [0.22, 0.34],
      from: { shape: 'box', w: halfW * 1.1, h: halfH * 0.75 },
      dir: -Math.PI / 2,
      spread: 2.2,
      speed: [0.25, 0.78],
      gravity: 0.88,
      drag: 1.25,
      size: [0.05 * Math.sqrt(chunk), 0.085 * Math.sqrt(chunk)],
      sizeOver: keys([0, 0.8], [0.2, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0),
      color: ['primary', 'secondary'],
      glow: soft ? 0.5 : 0.12,
    });
  }

  // ---- Sound & camera feel ----
  fx.feel({ shake: 0.03, zoom: 0.008 });
  fx.sound('sparkle', { loop: true, volume: 0.34 });
  fx.sound('sweep', { when: 'stop', volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.duty-free-perfume-shelves',
  title: 'Duty Free Perfume Shelves',
  category: 'ambient',
  kind: 'echo',
  objects: ['perfumeRow', 'mirrorWall'],
  source: 'duty-free-perfume-shelves/duty-free-mirror-shelf-echo',
  use: 'A row of tall invented glass perfume bottles stands on a mirrored departure-shop shelf, doubling into parallax reflections that slide sideways as a shopper walks past and settle upright.',
  find: {
    en: [
      'duty free perfume shelves',
      'mirror shelf echo',
      'perfume bottles',
      'glass reflection',
      'boutique display',
      'parallax mirror',
      'faceted glass',
      'departure shop',
    ],
    zh: ['免税店香水架', '镜面货架倒影', '香水瓶阵列', '玻璃折射', '视差反射', '精品陈列', '香氛微雾'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.3,
  extentMax: 4.0,
  elemental: true,
  params: {
    shelfWidth: {
      default: 1.6,
      min: 0.9,
      max: 2.5,
      about: 'Half-width of the mirrored glass perfume display shelf in units.',
    },
    echoCount: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of doubled mirror reflection layers sliding behind the bottles; rounded to a whole number.',
    },
    shelfTilt: {
      default: 0.08,
      min: -0.28,
      max: 0.28,
      about: 'Tilt angle of the glass shelf and bottle row in radians; negative slopes left, positive right.',
    },
    reflectFade: {
      default: 0.85,
      min: 0.25,
      max: 1.5,
      about: 'Visibility and contrast of the sliding mirror echoes and under-shelf glass reflections.',
    },
    slideSpan: {
      default: 0.9,
      min: 0.2,
      max: 1.7,
      about: 'How far sideways the mirror reflections slide when a shopper walks past before settling upright.',
    },
    bottleCount: {
      default: 4,
      min: 3,
      max: 5,
      about: 'Number of tall invented perfume flacons standing along the glass shelf; rounded to a whole number.',
    },
    glints: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Faceted glass stopper prism glints twinkling along the bottle caps per second; 0 for none.',
    },
    scentMist: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Fine drifting perfume mist droplets settling around the display shelf per second; 0 for none.',
    },
  },
  variants: {
    champagneGold: {
      about: 'Warm departure-lounge showcase: gilded amber flacons, deep bronze mirror echoes and dense golden cap sparkles.',
      colors: ['#f0c25b', '#5c3c22', '#fff0a8'],
      params: { echoCount: 3, reflectFade: 1.25, bottleCount: 5, glints: 26, scentMist: 16 },
    },
    crystalNocturne: {
      about: 'After-hours duty-free hall: cool sapphire-violet bottles sliding slowly across a wide tilted mirror with no glints.',
      colors: ['#7eb8ff', '#262b66', '#d4a6ff'],
      speed: 0.72,
      params: { shelfWidth: 2.1, shelfTilt: -0.18, slideSpan: 1.45, echoCount: 3, glints: 0, scentMist: 24 },
    },
    roseBoutique: {
      about: 'Compact floral tester bay: three tall rose-quartz bottles on a briskly tilted glass shelf with crisp single echoes.',
      colors: ['#ff80a8', '#6e2348', '#ffe082'],
      params: { shelfWidth: 1.05, echoCount: 1, shelfTilt: 0.22, bottleCount: 3, reflectFade: 1.15, glints: 20, scentMist: 8 },
    },
    emeraldElixir: {
      about: 'Deep botanical glass vitrine: vivid jade-mint flacons with broad sweeping echoes, bright prism sparks and no mist.',
      colors: ['#47e8a8', '#144f42', '#c8ff66'],
      params: { echoCount: 2, slideSpan: 1.3, reflectFade: 1.35, bottleCount: 4, glints: 28, scentMist: 0 },
    },
    glassCover: {
      about: 'Standalone bevelled glass cover pane with broad glossy reflections and a crisp specular streak shifting smoothly across the glass, without bottles or mist.',
      colors: ['#bce8ff', '#4b7896', '#ffffff'],
      speed: 0.8,
      glow: 0.75,
      params: { shelfWidth: 1.75, shelfTilt: 0, reflectFade: 1.45, glints: 0, scentMist: 0 },
      parts: {
        perfumeRow: { off: true },
        mirrorEchoes: { off: true },
        stopperGlints: { off: true },
        scentMist: { off: true },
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
