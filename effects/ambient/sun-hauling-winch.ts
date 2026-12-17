import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  haulPulleyBlock,
  ridgeSunBeacon,
  sunCapstanWheel,
} from '../../shapes/ambient-sun-hauling-winch.ts';

type Params =
  | 'crewCount'
  | 'heaveRate'
  | 'sunGlow'
  | 'winchScale'
  | 'sunHeight'
  | 'ropeTension'
  | 'ropeDust'
  | 'sunSparks';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Opening reveal before the seamless capstan heave loop hands over at OPEN.
const OPEN = 0.35;
// Smooth settle and shrink after stop().
const RELEASE = 0.65;
const GONE = 0.82;

/** Standing close curve: holds briefly as the last heave settles, then shrinks cleanly to 0 before GONE. */
function closeWinch(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.16) return 1 + 0.03 * ease.out(e / 0.16);
    const x = Math.min(1, (e - 0.16) / (GONE - 0.16));
    const v = 1.03 * (1 - ease.in(x));
    return v < (flat ? 0.18 : 0.025) ? 0 : v;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const crew = Math.round(fx.p.crewCount);
  const turns = calm ? 0 : Math.round(fx.p.heaveRate);
  const glowAmt = fx.p.sunGlow;
  const W = fx.p.winchScale;
  const sHeight = fx.p.sunHeight;
  const tension = fx.p.ropeTension;
  const dustRate = fx.p.ropeDust * fx.intensity;
  const sparkRate = fx.p.sunSparks * fx.intensity;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const pixScale = pix ? 0.78 : 1;

  // Scenic layout: capstan winch lower-left -> snatch-block pulley upper-center -> heavy rising sun right-above ridge.
  const capstanX = -0.94 * W;
  const capstanY = -0.36 * W;
  const pulleyX = 0.02 * W;
  const pulleyY = 0.44 * W;
  const sunQuadX = 0.96 * W;
  const sunQuadY = 0.04 * W;
  const sunQuadSize = 1.34 * W;
  const sunYWorld = (u: number): number => {
    const bob = turns > 0 ? 0.025 * Math.sin((turns * u + phase) * TAU * 2) : 0;
    return sunQuadY + (-0.2 + 0.34 * sHeight + bob) * sunQuadSize;
  };

  const breathe = pulse(1);
  const shut = closeWinch(flat);
  const introAlpha = (u: number): number => (u < 1 ? (flat ? 1 : fade(0.14, 0)(u)) : 0);
  const introScale = (u: number): number => 0.25 + 0.75 * ease.outCubic(u);

  const sealThin = keys([0, 1], [0.16, 1], [0.48, 0]);
  const sealRibbon = keys([0, 1], [0.16, 1.12], [0.46, 0]);
  const sealRibbonAlpha = keys([0, 1], [0.46, 1], [0.48, 0]);
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // ---- 1. Rotating wooden capstan drum & leaning crew (`capstanWinch`) ----
  const capstanSize = 1.2 * W;
  fx.shape(sunCapstanWheel, {
    name: 'capstanWinch',
    loop: false,
    dur: OPEN,
    pos: [capstanX, capstanY],
    size: (u) => capstanSize * introScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.34 : 0,
    alpha: introAlpha,
    p: { crew, turns: 0, tension, open: introScale, phase },
  });
  fx.shape(sunCapstanWheel, {
    name: 'capstanWinch',
    at: OPEN,
    pos: [capstanX, capstanY],
    size: capstanSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.34 : 0,
    p: { crew, turns, tension, open: 1, phase },
    close: { size: shut, p: { open: sealThin } },
  });

  // ---- 2. Spinning snatch-block pulley wheel (`pulleyBlock`) ----
  const pulleySize = 0.56 * W;
  fx.shape(haulPulleyBlock, {
    name: 'pulleyBlock',
    loop: false,
    dur: OPEN,
    pos: [pulleyX, pulleyY],
    size: (u) => pulleySize * introScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    alpha: introAlpha,
    p: { turns: 0, tension, open: introScale, phase },
  });
  fx.shape(haulPulleyBlock, {
    name: 'pulleyBlock',
    at: OPEN,
    pos: [pulleyX, pulleyY],
    size: pulleySize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    p: { turns, tension, open: 1, phase },
    close: { size: shut, p: { open: sealThin } },
  });

  // ---- 3. Heavy golden sun climbing over the dawn ridge (`risingSun`) ----
  fx.shape(ridgeSunBeacon, {
    name: 'risingSun',
    loop: false,
    dur: OPEN,
    pos: [sunQuadX, sunQuadY],
    size: (u) => sunQuadSize * introScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.72 : 0.14,
    alpha: introAlpha,
    p: { glow: glowAmt, height: sHeight, turns: 0, open: introScale, phase },
  });
  fx.shape(ridgeSunBeacon, {
    name: 'risingSun',
    at: OPEN,
    pos: [sunQuadX, sunQuadY],
    size: sunQuadSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.72 : 0.14,
    p: { glow: glowAmt, height: sHeight, turns, open: 1, phase },
    close: { size: shut, p: { open: sealThin } },
  });
  fx.light({
    name: 'risingSun',
    at: OPEN,
    pos: [sunQuadX, sunQuadY + (-0.2 + 0.34 * sHeight) * sunQuadSize],
    color: 'accent',
    intensity: (u) => (0.65 + 0.35 * breathe(u)) * glowAmt,
    radius: (1.8 + 0.9 * glowAmt) * W,
    close: { alpha: keys([0, 1], [0.2, 1.2], [0.64, 0]) },
  });

  // ---- 4. Taut hemp haul line & climbing luminous tension bead (`haulRope`) ----
  const ropeW = (0.056 + 0.028 * tension) * (0.75 + 0.25 * W) * (flat ? 1.1 : 1);
  // Two-span path: capstan drum edge -> over pulley sheave top -> into the climbing sun orb.
  const ropePoint = (s: number, u: number): Vec2 => {
    const startX = capstanX + 0.18 * W;
    const startY = capstanY + 0.1 * W;
    const midX = pulleyX;
    const midY = pulleyY + 0.22 * W;
    const endX = sunQuadX - 0.14 * W;
    const endY = sunYWorld(u);
    const vib = calm
      ? 0
      : 0.018 * (1.8 - Math.min(1.5, tension * 0.75)) * Math.sin(s * Math.PI * 3 + (turns * u + phase) * TAU * 4) * Math.sin(s * Math.PI);
    if (s <= 0.5) {
      const t = s * 2;
      return [startX + (midX - startX) * t, startY + (midY - startY) * t + vib];
    }
    const t = (s - 0.5) * 2;
    return [midX + (endX - midX) * t, midY + (endY - midY) * t + vib];
  };

  // Main taut braided hemp haul rope.
  fx.ribbon({
    name: 'haulRope',
    loop: false,
    dur: OPEN,
    path: (s, u) => ropePoint(s * ease.outCubic(u), 0),
    width: (u) => (u < 1 ? ropeW * ease.outCubic(u) : 0),
    taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent'],
    alpha: 1,
    glow: soft ? 0.52 : 0.08,
    segments: 20,
  });
  fx.ribbon({
    name: 'haulRope',
    at: OPEN,
    path: (s, u) => ropePoint(s, u),
    width: ropeW,
    taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent'],
    alpha: 1,
    glow: soft ? 0.52 : 0.08,
    segments: 20,
    close: { size: sealRibbon, alpha: sealRibbonAlpha },
  });

  // Travelling warm bead of heave light climbing along the haul line from capstan to sun on each push.
  const beadW = ropeW * 1.35;
  const beadSpan = (u: number): { s0: number; s1: number; vis: number } => {
    const ph = ((turns > 0 ? turns * u : 0.45) + phase) % 1;
    const s0 = Math.max(0.02, ph - 0.14);
    const s1 = Math.min(0.98, ph + 0.14);
    const edge = Math.min(ph / 0.1, (1 - ph) / 0.1, 1);
    return { s0, s1: Math.max(s0 + 0.02, s1), vis: Math.max(0, edge) };
  };
  fx.ribbon({
    name: 'haulRope',
    at: OPEN,
    path: (s, u) => {
      const { s0, s1 } = beadSpan(u);
      return ropePoint(s0 + (s1 - s0) * s, u);
    },
    width: (u) => beadW * beadSpan(u).vis,
    taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['primary', 'accent', 'core'],
    alpha: 1,
    glow: soft ? 0.94 : 0.18,
    segments: 12,
    close: { size: sealRibbon, alpha: sealRibbonAlpha },
  });

  // ---- 5. Hemp rope dust & gravel puffs around the walking capstan crew (`ropeDust`) ----
  // Real downward gravity lets the game's gravity & wind steer how kicked-up dust & frost clouds settle on the ridge.
  const dustSizeOver = pix
    ? keys([0, 0.42], [0.18, 1], [0.74, 0.84], [1, 0])
    : keys([0, 0.28], [0.2, 1], [0.76, 0.8], [1, 0.1]);
  const dustAlphaOver = pix ? undefined : fade(0.12, 0.34);

  if (dustRate > 0) {
    fx.sprites({
      name: 'ropeDust',
      loop: false,
      sprite: 'puff',
      count: Math.max(4, 0.4 * dustRate),
      emit: 0.18,
      life: [0.45, 0.75],
      from: { shape: 'ring', r: 0.56 * W, at: [capstanX, capstanY - 0.08 * W] },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.28, 0.78],
      gravity: 0.95,
      drag: 1.3,
      size: [0.095 * W * pixScale, 0.17 * W * pixScale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.11, freq: 1.2 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.28 : 0,
    });
    // Standing stream: max life 1.0 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'ropeDust',
      sprite: 'puff',
      rate: dustRate * 0.65,
      life: [0.58, 1.0],
      from: { shape: 'ring', r: 0.58 * W, at: [capstanX, capstanY - 0.08 * W] },
      dir: Math.PI / 2,
      spread: 2.1,
      speed: [0.26, 0.74],
      gravity: 0.98,
      drag: 1.25,
      size: [0.092 * W * pixScale, 0.165 * W * pixScale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.12, freq: 1.2 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.28 : 0,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'ropeDust',
      sprite: 'mote',
      rate: dustRate * 0.35,
      life: [0.5, 1.0],
      from: { shape: 'line', from: [capstanX + 0.14 * W, capstanY + 0.08 * W], to: [pulleyX, pulleyY + 0.14 * W] },
      dir: Math.PI * 0.4,
      spread: 1.8,
      speed: [0.24, 0.68],
      gravity: 0.85,
      drag: 1.25,
      size: [0.052 * Math.sqrt(chunk) * pixScale, 0.086 * Math.sqrt(chunk) * pixScale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.6 : 0.12,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'ropeDust',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(4, 0.4 * dustRate),
      emit: 0.1,
      life: [0.16, 0.26],
      from: { shape: 'ring', r: 0.52 * W, at: [capstanX, capstanY - 0.06 * W] },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.35, 0.88],
      gravity: 1.05,
      drag: 1.3,
      size: [0.09 * W * pixScale, 0.155 * W * pixScale],
      sizeOver: keys([0, 0.8], [0.2, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0),
      color: ['primary', 'secondary'],
      glow: soft ? 0.28 : 0,
    });
  }

  // ---- 6. Buoyant dawn sun glints & snatch-block sparks (`sunSparks`) ----
  // Buoyant negative gravity lifts warm dawn sparkles softly above the climbing sun and spinning pulley block.
  const sparkSizeOver = pix
    ? keys([0, 0.46], [0.18, 1], [0.74, 0.84], [1, 0])
    : keys([0, 0.3], [0.2, 1], [0.76, 0.72], [1, 0.1]);
  const sparkAlphaOver = pix ? undefined : fade(0.12, 0.34);
  const sunMidY = sunQuadY + (-0.2 + 0.34 * sHeight) * sunQuadSize;

  if (sparkRate > 0) {
    fx.sprites({
      name: 'sunSparks',
      loop: false,
      sprite: 'flare',
      count: Math.max(4, 0.42 * sparkRate),
      emit: 0.18,
      life: [0.24, 0.44],
      from: { shape: 'ring', r: 0.36 * W, at: [sunQuadX, sunMidY] },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.26, 0.78],
      gravity: -1.15,
      drag: 1.5,
      size: [0.062 * Math.sqrt(chunk) * pixScale, 0.105 * Math.sqrt(chunk) * pixScale],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    // Standing stream: max life 0.5 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'sunSparks',
      sprite: 'flare',
      rate: sparkRate * 0.65,
      life: [0.3, 0.5],
      from: { shape: 'ring', r: 0.38 * W, at: [sunQuadX, sunMidY] },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.24, 0.7],
      gravity: -1.15,
      drag: 1.5,
      size: [0.058 * Math.sqrt(chunk) * pixScale, 0.1 * Math.sqrt(chunk) * pixScale],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'sunSparks',
      sprite: 'spark',
      rate: sparkRate * 0.35,
      life: [0.26, 0.5],
      from: { shape: 'disc', r: 0.18 * W, at: [pulleyX, pulleyY + 0.12 * W] },
      dir: Math.PI * 0.62,
      spread: 1.6,
      speed: [0.42, 1.05],
      gravity: -0.95,
      drag: 1.4,
      rot: 'velocity',
      aspect: [1.5, 2.6],
      size: [0.052 * Math.sqrt(chunk) * pixScale, 0.088 * Math.sqrt(chunk) * pixScale],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'sunSparks',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(5, 0.5 * sparkRate),
      emit: 0.12,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: 0.34 * W, at: [sunQuadX, sunMidY] },
      dir: Math.PI / 2,
      spread: 2.4,
      speed: [0.35, 0.92],
      gravity: -1.25,
      drag: 1.55,
      size: [0.06 * Math.sqrt(chunk) * pixScale, 0.102 * Math.sqrt(chunk) * pixScale],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- Sound & camera feel ----
  fx.feel({ shake: 0.035, zoom: 0.008 });
  fx.sound('whoosh', { volume: 0.38 });
  fx.sound('charge', { loop: true, pitch: 0.92, volume: 0.26 });
  fx.sound('sweep', { when: 'stop', volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.sun-hauling-winch',
  title: 'Sun Hauling Winch',
  category: 'ambient',
  kind: 'sky',
  objects: ['capstanWinch', 'pulleyBlock', 'haulRope'],
  source: 'sun-hauling-winch/capstan-bar-crew-heave',
  use: 'A whimsical dawn crew leans into wooden capstan bars to wind a taut hemp line over a snatch block, hoisting a heavy glowing sun orb higher over a mountain ridge until settled on stop.',
  find: {
    en: [
      'sun hauling winch',
      'capstan winch',
      'dawn crew heave',
      'raising the sun',
      'sunrise pulley',
      'wooden capstan',
      'hemp rope hoist',
      'weather crafting',
    ],
    zh: ['绞盘升日', '晨光绞车', '拉日绞盘', '麻绳滑轮', '日出绞盘', '晨曦拉索', '山脊升阳'],
  },
  events: ['charge.gather', 'ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.55,
  extentMax: 4.35,
  elemental: true,
  params: {
    crewCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of radial wooden push-bars and workers walking the capstan winch in a circle; rounded to a whole number.',
    },
    heaveRate: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Full capstan rotations per 2 s loop; 0 holds the crew paused under taut rope tension. Rounded to a whole number.',
    },
    sunGlow: {
      default: 1.1,
      min: 0.3,
      max: 1.9,
      about: 'Radiance, sunburst ray reach and halo warmth of the heavy golden sun hoisted over the ridge.',
    },
    winchScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Overall scale of the capstan winch, spinning pulley block and dawn ridge scene.',
    },
    sunHeight: {
      default: 0.55,
      min: 0.1,
      max: 1.0,
      about: 'Elevation of the hoisted sun orb above the silhouetted mountain ridge crest.',
    },
    ropeTension: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Thickness and glowing strain of the braided hemp haul line stretching from capstan to sun.',
    },
    ropeDust: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Warm hemp fibres and gravel dust puffs lifted around the turning capstan per second; 0 for none.',
    },
    sunSparks: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Buoyant dawn motes and snatch-block glints rising off the heavy sun and pulley per second; 0 for none.',
    },
  },
  variants: {
    dawnWatch: {
      about: 'First-light ridge heave: warm gold sun peeking low over a deep indigo crest with four steady workers and frost dust.',
      colors: ['#ffbe5c', '#2c3566', '#fff2a6'],
      params: { crewCount: 4, sunHeight: 0.28, sunGlow: 1.35, ropeDust: 22, sunSparks: 16 },
    },
    highNoon: {
      about: 'Brisk zenith hoist: six workers turning fast to hold a blazing amber-crimson sun high above the ridge with dense sparks.',
      colors: ['#ff7d3b', '#522238', '#ffe97a'],
      speed: 1.25,
      params: { crewCount: 6, heaveRate: 2, sunHeight: 0.94, sunGlow: 1.8, winchScale: 1.22, sunSparks: 30 },
    },
    frostShift: {
      about: 'Chill pre-dawn turn: pale glacier-blue morning mist with two slow workers, heavy taut hemp line and no sun sparks.',
      colors: ['#9ce6ff', '#27466e', '#e3fbff'],
      speed: 0.82,
      params: { crewCount: 2, ropeTension: 1.65, sunGlow: 0.55, ropeDust: 26, sunSparks: 0 },
    },
    ironCounterweight: {
      about: 'A brass pulley turns slowly as a winch balances a broad iron weight on a taut cable.',
      colors: ['#e4a047', '#61778b', '#ffe2a2'],
      speed: 0.7,
      glow: 0,
      params: { crewCount: 4, heaveRate: 1, sunHeight: 0.1, sunGlow: 0.3, winchScale: 1.24, ropeTension: 1.55, ropeDust: 0, sunSparks: 0 },
      parts: {
        pulleyBlock: { size: 1.29 },
        capstanWinch: { size: 0.84 },
        haulRope: { colors: ['#adbcc4', '#b8cbd5', '#879bab'] },
        risingSun: { colors: ['#536675', '#718595', '#405362'], size: 0.94, stretch: [0.59, 1.12] },
      },
    },
    silentHoist: {
      about: 'Calm twilight hold: compact paused capstan keeping a serene violet-rose sun poised mid-ridge with glints and no dust.',
      colors: ['#f0a3ff', '#3a225c', '#ffd4a3'],
      params: { heaveRate: 0, winchScale: 0.78, sunHeight: 0.64, ropeDust: 0, sunSparks: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
