import { clamp01, defineEffect, ease, fade, keys, lerp, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  stoneBlinkFlares,
  stoneBlinkLights,
  stoneGroundPool,
  stonePileMound,
} from '../../shapes/light-blinking-stone-pile.ts';

type Params =
  | 'pileSize'
  | 'stoneCount'
  | 'lightCount'
  | 'blinkRate'
  | 'dutyCycle'
  | 'bulbSize'
  | 'flareSize'
  | 'motes';

const UP = Math.PI / 2;
// Two seconds: whole frames at 15 fps (toon: 30) and 12 fps (pixel: 24); divides 1 s mote life cleanly.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.55;

/** Closing scale curve: slight pop then shrink cleanly to zero well before release ends. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
  return 1.06 * (1 - ease.in(clamp01((e - 0.14) / 0.64)));
}

/** Shared builder for normal and reduced-motion plays. In reduced motion (`calm`), lights breathe smoothly without sharp blinking. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const scale = p.pileSize;
  const stones = Math.round(p.stoneCount);
  const lights = Math.round(p.lightCount);
  const rate = calm ? 1 : Math.round(p.blinkRate);
  const duty = p.dutyCycle;
  const bulb = p.bulbSize;
  const flare = p.flareSize;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onDark = fx.look.backdrop !== 'light';
  const breathe = pulse(rate);

  const hot = (part: string): Role => (fx.recoloured(part, true) || !onDark ? 'accent' : 'core');

  const pileHalf = 1.6 * scale * (0.94 + 0.06 * k);
  const groundW = 1.42 * scale * (0.94 + 0.06 * k);
  const groundH = (flat ? 0.36 : 0.56) * scale * (0.94 + 0.06 * k);
  const groundY = -0.62 * scale;
  const closeBody = flat
    ? { size: (e: number) => (closeIn(e) < 0.28 ? 0 : closeIn(e)) }
    : { size: closeIn };
  const closeFast = flat
    ? { size: (e: number) => (e < 0.44 ? 1 - ease.in(e / 0.44) : 0) }
    : { size: keys([0, 1], [0.48, 0]), alpha: keys([0, 1], [0.48, 0]) };

  // ---- 1. Ground light pool (low elliptical pool of bounced light beneath the stone pile base) ----
  const groundParams = {
    radius: 0.86,
    pulse: (u: number) => (calm ? 0.35 + 0.35 * breathe(u) : 0.25 + 0.75 * breathe(u)),
    bloom: soft ? 0.8 : 1,
  };
  fx.shape(stoneGroundPool, {
    name: 'groundGlow',
    space: 'ground',
    loop: false,
    dur: OPEN,
    pos: [0, groundY],
    size: [(u) => groundW * (0.25 + 0.75 * ease.out(u)), (u) => groundH * (0.25 + 0.75 * ease.out(u))],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.62 : 0,
    alpha: (u) => (u < 1 ? (soft ? 0.84 : 1) : 0),
    p: groundParams,
  });
  fx.shape(stoneGroundPool, {
    name: 'groundGlow',
    space: 'ground',
    at: OPEN,
    pos: [0, groundY],
    size: [groundW, groundH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.62 : 0,
    alpha: soft ? 0.84 : 1,
    p: groundParams,
    close: closeFast,
  });
  fx.light({
    name: 'groundGlow',
    at: OPEN,
    pos: [0, 0.05 * scale],
    color: 'accent',
    intensity: (u) => (0.75 + 0.55 * breathe(u)) * k,
    radius: 2.2 * scale,
    close: { alpha: keys([0, 1], [0.68, 0]) },
  });

  // ---- 2. Stone pile (object prop: stacked faceted boulders catching blinking rim-bounce light) ----
  const pileParams = {
    stones,
    blinkRate: rate,
    duty,
    calm: calm ? 1 : 0,
    vis: 1,
    bloom: soft ? 0.3 : 0,
  };
  fx.shape(stonePileMound, {
    name: 'stonePile',
    loop: false,
    dur: OPEN,
    size: (u) => pileHalf * (0.3 + 0.7 * ease.outBack(u)),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.14 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...pileParams, vis: (u) => lerp(0.55, 1, ease.out(u)) },
  });
  fx.shape(stonePileMound, {
    name: 'stonePile',
    at: OPEN,
    size: pileHalf,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.14 : 0,
    p: pileParams,
    close: closeBody,
  });

  // ---- 3. Lights (discrete blinking bulbs nestled in the crevices and ledges of the stone pile) ----
  const bulbScaled = bulb * Math.sqrt(chunk);
  const lightParams = {
    count: lights,
    blinkRate: rate,
    duty,
    bulb: bulbScaled,
    calm: calm ? 1 : 0,
    bloom: soft ? 0.94 : 0,
  };
  fx.shape(stoneBlinkLights, {
    name: 'lights',
    loop: false,
    dur: OPEN,
    size: (u) => pileHalf * (0.3 + 0.7 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.92 : 0.12,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: lightParams,
  });
  fx.shape(stoneBlinkLights, {
    name: 'lights',
    at: OPEN,
    size: pileHalf,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.92 : 0.12,
    p: lightParams,
    close: closeBody,
  });

  // ---- 4. Flares (crisp four-point star flares popping off whichever lights are currently lit) ----
  const flareParams = {
    count: lights,
    blinkRate: rate,
    duty,
    flare: flare * (0.88 + 0.12 * Math.sqrt(chunk)),
    calm: calm ? 1 : 0,
    bloom: soft ? 0.9 : 0,
  };
  fx.shape(stoneBlinkFlares, {
    name: 'flares',
    loop: false,
    dur: OPEN,
    size: (u) => pileHalf * (0.35 + 0.65 * ease.out(u)),
    color: 'accent',
    color2: hot('flares'),
    color3: 'primary',
    glow: soft ? 0.96 : 0.18,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: flareParams,
  });
  fx.shape(stoneBlinkFlares, {
    name: 'flares',
    at: OPEN,
    size: pileHalf,
    color: 'accent',
    color2: hot('flares'),
    color3: 'primary',
    glow: soft ? 0.96 : 0.18,
    p: flareParams,
    close: closeFast,
  });

  // ---- 5. Motes (buoyant light motes rising from the blinking stone pile under real negative gravity) ----
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };
  const moteSize: readonly [number, number] = pix ? [0.054, 0.088] : [0.064, 0.115];
  const moteSizeOver = pix
    ? keys([0, 0.35], [0.18, 1], [0.74, 0.8], [1, 0])
    : keys([0, 0.25], [0.18, 1], [0.76, 0.72], [1, 0.12]);
  const moteAlphaOver = pix ? undefined : fade(0.12, 0.34);
  const motePaint: readonly Role[] = onDark ? ['accent', 'primary', 'secondary'] : ['accent', 'primary'];

  if (p.motes > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: p.motes * fx.intensity,
      life: [0.55, 1],
      from: { shape: 'box', w: 1.35 * scale, h: 0.72 * scale, at: [0, -0.02 * scale] },
      dir: UP,
      spread: 0.7,
      speed: [0.24, 0.58],
      gravity: -1.45,
      drag: 1.15,
      wobble: { amp: calm ? 0.02 : 0.09, freq: 1.4 },
      size: moteSize,
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: motePaint,
      glow: soft ? 0.92 : 0.15,
      close: shrinkOut,
    });
    // Opening sparkle flick as the stone lights power on.
    fx.sprites({
      name: 'motes',
      loop: false,
      sprite: 'spark',
      count: Math.min(10, Math.max(4, Math.round(p.motes * 0.45))) * k,
      emit: 0.12,
      life: [0.22, 0.36],
      from: { shape: 'disc', r: 0.65 * scale, at: [0, 0.04 * scale] },
      dir: UP,
      spread: 1.5,
      speed: [0.55, 1.25],
      gravity: 2.2,
      drag: 1.8,
      size: pix ? [0.045, 0.07] : [0.044, 0.075],
      aspect: pix ? 1 : [1.8, 3],
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.74, 0.45], [0.75, 0]) : keys([0, 0.3], [0.2, 1], [1, 0]),
      alphaOver: moteAlphaOver,
      color: [hot('motes'), 'primary', 'secondary'],
      glow: soft ? 0.9 : 0.15,
    });
    // Crisp parting puff when stopped.
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.min(8, Math.max(3, Math.round(p.motes * 0.35))) * k,
      emit: 0.08,
      life: [0.16, 0.24],
      from: { shape: 'disc', r: 0.6 * scale, at: [0, 0.05 * scale] },
      dir: UP,
      spread: 1.1,
      speed: [0.42, 0.85],
      gravity: -1.1,
      drag: 1.5,
      size: moteSize,
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: motePaint,
      glow: soft ? 0.9 : 0.15,
    });
  }

  // ---- Feel & sound ----
  if (!calm) {
    fx.feel({ at: 0, shake: 0.05, zoom: 0.01 });
  }
  fx.sound('sparkle', { at: 0, pitch: 1.18, volume: 0.45 });
  fx.sound('charge', { loop: true, pitch: 0.88 + 0.1 * rate, volume: 0.32 });
  fx.sound('pop', { when: 'stop', pitch: 0.84, volume: 0.42 });
}

export default defineEffect<Params>({
  id: 'light.blinking-stone-pile',
  title: 'Blinking Stone Pile Lights',
  category: 'light',
  use: 'A stacked pile of stones studded with small blinking lights that pulse on and off in staggered rhythm: place it as a trail cairn, cave marker, rubble beacon or shrine landmark, or pass objects: false to blink lights over your own rocks.',
  find: {
    en: [
      'blinking stone pile lights',
      'stone pile lights',
      'blinking cairn',
      'cairn lights',
      'glowing rock pile',
      'blinking rocks',
      'beacon cairn',
      'flashing stone mound',
      'rubble lights',
      'stone marker lights',
    ],
    zh: ['闪烁石堆灯', '石堆灯光', '玛尼堆灯', '闪烁岩石灯', '路标石堆', '发光石堆'],
  },
  events: ['objective', 'ambient.fireflies', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  attack: OPEN,
  release: RELEASE,
  extent: 1.85,
  center: [0, 0.1],
  extentMax: 2.95,
  elemental: true,
  kind: 'lamprow',
  objects: ['stonePile'],
  params: {
    pileSize: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the stacked stone pile and the cluster of blinking lights nestled on it.',
    },
    stoneCount: {
      default: 7,
      min: 4,
      max: 8,
      about: 'Number of stacked faceted stones forming the mound; rounded to a whole number.',
    },
    lightCount: {
      default: 6,
      min: 3,
      max: 8,
      about: 'Number of discrete blinking lights tucked across the stone pile; rounded to a whole number.',
    },
    blinkRate: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Full blink cycles per 2 s loop for each light; rounded to a whole number so the loop stays seamless.',
    },
    dutyCycle: {
      default: 0.42,
      min: 0.2,
      max: 0.78,
      about: 'Share of each blink cycle a light stays brightly lit before winking dim.',
    },
    bulbSize: {
      default: 1.0,
      min: 0.6,
      max: 1.55,
      about: 'Size of each glowing lamp orb nestled among the stones.',
    },
    flareSize: {
      default: 1.0,
      min: 0.45,
      max: 1.7,
      about: 'Reach of the four-point star flares popping off each actively lit bulb.',
    },
    motes: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Buoyant light motes drifting upward off the blinking stone pile per second; 0 for none.',
    },
  },
  variants: {
    cairnBeacon: {
      about: 'A warm golden trail cairn with slow deliberate beacon blinks, large bulbs and bright star flares.',
      colors: ['#ffbe42', '#6b4728', '#fff0a6'],
      params: {
        stoneCount: 8,
        lightCount: 6,
        blinkRate: 1,
        dutyCycle: 0.56,
        bulbSize: 1.38,
        flareSize: 1.45,
      },
    },
    crystalCluster: {
      about: 'A vivid cyan-violet cavern rock pile studded with eight briskly blinking crystal lights and dense rising motes.',
      colors: ['#4be6ff', '#4b3b7a', '#d28cff'],
      params: {
        pileSize: 1.18,
        stoneCount: 8,
        lightCount: 8,
        blinkRate: 3,
        dutyCycle: 0.34,
        flareSize: 1.28,
        motes: 20,
      },
    },
    hazardRubble: {
      about: 'A compact rubble heap fitted with crisp crimson-amber caution beacons blinking sharply with no drifting motes.',
      colors: ['#ff4733', '#5c2c24', '#ffd24c'],
      params: {
        pileSize: 0.85,
        stoneCount: 5,
        lightCount: 5,
        blinkRate: 3,
        dutyCycle: 0.26,
        bulbSize: 1.3,
        motes: 0,
      },
    },
    fairyMound: {
      about: 'A gentle emerald-mint woodland stone stack pulsing softly with long-lit mossy glow lights.',
      colors: ['#56e694', '#2e5946', '#dcff9c'],
      speed: 0.8,
      params: {
        stoneCount: 6,
        lightCount: 7,
        blinkRate: 1,
        dutyCycle: 0.7,
        bulbSize: 1.15,
        flareSize: 0.8,
        motes: 14,
      },
    },
    sunlitSteppingStones: {
      about: 'Flat sunlit grey stepping stones flashing with brisk golden-white sun glints and no lamp bulbs or drifting motes.',
      colors: ['#ffd84d', '#96a3b0', '#fffef0'],
      stretch: [1.38, 0.62],
      glow: 1.15,
      params: {
        pileSize: 1.05,
        stoneCount: 4,
        lightCount: 4,
        blinkRate: 3,
        dutyCycle: 0.3,
        bulbSize: 0.6,
        flareSize: 0.85,
        motes: 0,
      },
      parts: {
        lights: { off: true },
        stonePile: { brightness: 1.35 },
        groundGlow: { brightness: 0.65 },
        flares: { brightness: 1.2 },
      },
    },
    snowyStoneGlow: {
      about: 'A frost-dusted snowy stone mound glowing softly with slow icy-blue light, no sharp flares and gentle drifting motes.',
      colors: ['#80d0ff', '#b4cde3', '#f0faff'],
      speed: 0.65,
      glow: 1.1,
      params: {
        pileSize: 1.0,
        stoneCount: 6,
        lightCount: 3,
        blinkRate: 1,
        dutyCycle: 0.78,
        bulbSize: 0.68,
        flareSize: 0.45,
        motes: 7,
      },
      parts: {
        flares: { off: true },
        stonePile: { brightness: 1.2 },
        lights: { brightness: 0.75 },
        groundGlow: { size: 1.15 },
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
