import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  bentCandleFlame,
  curvedCausticBands,
  curvedMetalSurface,
  curvedRimEcho,
} from '../../shapes/light-candle-metal-reflection.ts';

type Params =
  | 'bend'
  | 'flameHeight'
  | 'flameWidth'
  | 'flicker'
  | 'flickerRate'
  | 'metalWidth'
  | 'causticReach'
  | 'glintRate';

// Two seconds: exact whole frames at 15 fps (toon: 30) and 12 fps (pixel: 24) for a stutter-free loop.
const PERIOD = 2;
const RELEASE = 0.6;
const TAU = Math.PI * 2;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion versions so parts, colours and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const bend = fx.p.bend;
  const flameH = fx.p.flameHeight * (0.88 + 0.12 * k);
  const flameW = fx.p.flameWidth * (0.88 + 0.12 * k);
  const flickerAmp = fx.p.flicker;
  const cycles = calm ? 1 : Math.max(1, Math.min(4, Math.round(fx.p.flickerRate)));
  const metalW = fx.p.metalWidth * (0.88 + 0.12 * k);
  const causticReach = fx.p.causticReach;
  const glintRate = fx.p.glintRate * fx.intensity * (calm ? 0.42 : 1);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  // Per-play organic variation: curvature handedness, brushed grain and seamless flicker phase.
  const grainSeed = fx.rand.next();
  const bendDir = fx.rand.next() < 0.5 ? 1 : -1;
  const swayPhase = fx.rand.next() * TAU;

  // Strictly periodic C1 flicker & sway curves over the 2 s cycle (f(0) === f(1) for every integer `cycles`).
  const flickerCurve = (u: number): number => {
    const a1 = Math.sin(u * cycles * TAU + swayPhase);
    const a2 = Math.sin(u * (cycles * 2) * TAU + swayPhase * 1.6 + 0.85);
    const a3 = Math.sin(u * TAU - swayPhase * 0.5 + 1.3);
    const raw = 0.5 + 0.30 * a1 + 0.13 * a2 + 0.07 * a3;
    const amp = calm ? flickerAmp * 0.25 : flickerAmp;
    return clamp01(0.5 + (raw - 0.5) * amp * 1.85);
  };
  const swayCurve = (u: number): number => {
    const s1 = Math.sin(u * cycles * TAU + swayPhase + 0.6);
    const s2 = Math.cos(u * (cycles + 1) * TAU - swayPhase * 0.75);
    const amp = calm ? flickerAmp * 0.18 : flickerAmp;
    return (0.66 * s1 + 0.34 * s2) * amp;
  };

  // Clean closing curves on stop(): flat themes shrink solid geometry to 0 well before release ends (zero ghosts).
  const shrinkShut = keys([0, 1], [0.08, 1.03], [0.54, 0], [1, 0]);
  const shrinkFast = keys([0, 1], [0.30, 0], [1, 0]);
  const fadeDim = keys([0, 1], [0.72, 0], [1, 0]);

  const shapeClose = flat ? { size: shrinkShut } : { size: ramp(1, 0.35, ease.in), alpha: fadeDim };

  // ---- 1. Curved polished metal surface (`metalSurface`, declared in `objects` so games can use their own surface).
  const plateQuadW = (metalW * 0.5) / 0.84;
  const plateQuadH = Math.max(flameH * 0.88, 1.02) / 0.76;
  fx.shape(curvedMetalSurface, {
    name: 'metalSurface',
    pos: [0, 0],
    size: [plateQuadW, plateQuadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.08,
    p: {
      flicker: flickerCurve,
      sway: swayCurve,
      bend,
      dir: bendDir,
      halfW: 0.84,
      halfH: 0.76,
      grainSeed,
    },
    close: shapeClose,
  });

  // ---- 2. Secondary curved rim echo crescent caught along the opposite curved metal flank.
  const reachFactor = clamp01((causticReach - 0.45) / 1.1);
  const echoQuadW = metalW * 0.52 * lerp(0.84, 1.12, reachFactor);
  const echoQuadH = Math.max(flameH * 0.92, 0.95);
  fx.shape(curvedRimEcho, {
    name: 'rimEcho',
    pos: [0, 0],
    size: [echoQuadW, echoQuadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.34,
    p: {
      flicker: flickerCurve,
      sway: swayCurve,
      bend,
      dir: bendDir,
      thick: lerp(0.068, 0.125, reachFactor) * (pix ? 1.2 : 1),
      rimX: 0.56,
    },
    close: shapeClose,
  });

  // ---- 3. Curved horizontal anisotropic metallic caustic bands wrapping sideways across the metal contour.
  const causticQuadW = metalW * 0.54 * lerp(0.76, 1.16, reachFactor);
  const causticQuadH = Math.max(flameH * 0.84, 0.88);
  const causticSpine: Role = own('causticBands') ? 'primary' : 'core';
  fx.shape(curvedCausticBands, {
    name: 'causticBands',
    pos: [0, 0],
    size: [causticQuadW, causticQuadH],
    color: 'accent',
    color2: 'primary',
    color3: causticSpine,
    glow: flat ? 0 : 0.42,
    p: {
      flicker: flickerCurve,
      sway: swayCurve,
      bend,
      dir: bendDir,
      reach: lerp(0.56, 0.90, reachFactor),
      thick: lerp(0.068, 0.122, reachFactor) * (pix ? 1.18 : 1),
    },
    close: shapeClose,
  });

  // ---- 4. Anamorphically bent flickering candle flame & reflected wax collar (`bentReflection`).
  const flameQuadW = Math.max(flameW * 2.25, 0.94) + bend * 0.30;
  const flameQuadH = flameH * 1.02;
  const bellyUv = clamp01((flameW * 0.56) / Math.max(flameQuadW, 0.45));
  const flameCore: Role = own('bentReflection') ? 'primary' : 'core';
  fx.shape(bentCandleFlame, {
    name: 'bentReflection',
    pos: [0, 0],
    size: [flameQuadW, flameQuadH],
    color: 'primary',
    color2: 'accent',
    color3: flameCore,
    glow: flat ? 0 : 0.48,
    p: {
      flicker: flickerCurve,
      sway: swayCurve,
      bend,
      dir: bendDir,
      belly: Math.max(0.15, Math.min(0.38, bellyUv)),
      grainSeed,
    },
    close: shapeClose,
  });

  // Dynamic light cast in sync with the bent candle reflection (shares part name `bentReflection`).
  fx.light({
    name: 'bentReflection',
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => 0.75 + 0.95 * flickerCurve(u),
    radius: Math.max(2.4, metalW * 1.15 + flameH * 0.7),
    close: { alpha: fall(0, ease.out) },
  });

  // ---- 5. Specular metallic glint flares and warm buoyant drifting air motes (`glints`).
  if (glintRate > 0) {
    const moteRate = glintRate * 0.58;
    const flareRate = glintRate * 0.42;
    const moteSizeOver = pix
      ? keys([0, 0.42], [0.20, 1], [0.72, 0.78], [1, 0])
      : flat
        ? keys([0, 0.36], [0.20, 1], [0.74, 0.72], [1, 0])
        : keys([0, 0.24], [0.20, 1], [0.76, 0.68], [1, 0.1]);

    // Warm buoyant air motes drifting gently upward off the candle-lit metal (real negative gravity for forces-kept).
    // Longest life 1.0 s divides PERIOD = 2.0 s for a seamless loop.
    fx.sprites({
      name: 'glints',
      sprite: 'mote',
      rate: moteRate,
      life: [0.5, 1],
      from: { shape: 'box', w: metalW * 0.66, h: flameH * 0.56, at: [0, 0] },
      dir: UP,
      spread: 0.9,
      speed: [0.16, 0.36],
      gravity: -0.62,
      drag: 0.65,
      wobble: { amp: 0.05, freq: 1.2 },
      size: [0.058, 0.098],
      sizeOver: moteSizeOver,
      alphaOver: flat ? undefined : fade(0.16, 0.36),
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.82,
      close: { size: shrinkFast },
    });

    // Crisp specular metal bevel glint flares winking along the curved sheen.
    // Longest life 0.5 s divides PERIOD = 2.0 s cleanly.
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: flareRate,
      life: [0.25, 0.5],
      from: { shape: 'box', w: metalW * 0.70, h: flameH * 0.62, at: [0, 0] },
      dir: UP,
      spread: 1.1,
      speed: [0.06, 0.18],
      gravity: -0.35,
      drag: 1.3,
      size: [0.078, 0.135],
      sizeOver: keys([0, 0.22], [0.26, 1], [0.74, 0.68], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.34),
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.88,
      close: { size: shrinkFast },
    });
  }

  // ---- Audio: soft shimmering warmth and quiet flicker sparkles.
  fx.sound('shield', { loop: true, volume: 0.15, pitch: 1.32 });
  for (let i = 0; i < cycles; i += 1) {
    fx.sound('sparkle', {
      at: (i / cycles) * PERIOD + 0.08,
      volume: calm ? 0.16 : 0.24,
      pitch: 1.08,
    });
  }
  fx.sound('whoosh', { when: 'stop', volume: 0.22, pitch: 0.92 });
}

export default defineEffect({
  id: 'light.candle-metal-reflection',
  title: 'Bent candle reflection on metal',
  category: 'light',
  use: 'A flickering candle flame reflects bent across curved polished metal with arched specular bands and glints; place on a brass goblet, kettle or armour and stop when the candle goes out.',
  find: {
    en: [
      'bent candle reflection on metal',
      'candle reflection on metal',
      'curved metal reflection',
      'bent flame reflection',
      'warped candle reflection',
      'brass goblet reflection',
      'metallic flame sheen',
      'anamorphic metal reflection',
      'candlelight on curved steel',
    ],
    zh: [
      '金属上的弯曲烛光倒影',
      '弯曲金属烛光反射',
      '金属曲面烛火倒影',
      '烛光金属反光',
      '扭曲烛影金属',
      '黄铜器皿烛光反射',
    ],
  },
  events: ['fire.burn', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.65,
  extentMax: 2.35,
  elemental: true,
  kind: 'reflect',
  objects: ['metalSurface'],
  params: {
    bend: {
      default: 0.68,
      min: 0.15,
      max: 1.25,
      about: 'How strongly the curved metal bends and arcs the reflected candle flame and caustic bands.',
    },
    flameHeight: {
      default: 1.25,
      min: 0.7,
      max: 1.85,
      about: 'Vertical height of the reflected candle flame stretched along the metal, in units.',
    },
    flameWidth: {
      default: 0.48,
      min: 0.26,
      max: 0.78,
      about: 'Horizontal width of the bent candle flame belly and collar reflection, in units.',
    },
    flicker: {
      default: 0.55,
      min: 0.12,
      max: 1,
      about: 'Strength of the candle flame sway, bend shift and brightness flicker across each loop.',
    },
    flickerRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of primary flicker swells per 2 s loop; rounded to a whole number for a seamless cycle.',
    },
    metalWidth: {
      default: 2.2,
      min: 1.4,
      max: 3.1,
      about: 'Horizontal span of the curved polished metal surface and its specular wrap, in units.',
    },
    causticReach: {
      default: 1,
      min: 0.45,
      max: 1.55,
      about: 'Horizontal stretch and boldness of the arched metallic specular bands and curved rim echo.',
    },
    glintRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Specular bevel glint flares and warm buoyant air motes per second; 0 for none.',
    },
  },
  variants: {
    brassChalice: {
      about: 'Deep amber-gold candle reflection bent tightly around a burnished brass goblet with rich specular wrap.',
      colors: ['#ffb833', '#5c3818', '#ffe680', '#fff9e0'],
      params: { bend: 0.95, causticReach: 1.32, flameHeight: 1.35 },
      glow: 1.15,
    },
    silverMirror: {
      about: 'Crisp pale-silver and ivory candle reflection stretched tall on sterling silver with lively bevel glints.',
      colors: ['#dce8f5', '#4b5f75', '#ffefb8', '#ffffff'],
      params: { bend: 0.42, flameHeight: 1.65, flameWidth: 0.40, glintRate: 18 },
    },
    copperKettle: {
      about: 'Wide squat distortion on hammered copper with strong red-gold curvature, triple flicker and broad caustics.',
      colors: ['#ff7a38', '#4f2216', '#ffcc66', '#fff2d6'],
      params: { bend: 1.15, flameWidth: 0.70, flickerRate: 3, causticReach: 1.4 },
    },
    draftySteel: {
      about: 'Nervous cold-steel candlelight guttering rapidly in a breeze across a wide gunmetal plate.',
      colors: ['#7bc4ff', '#2c3b4d', '#ffd478', '#f2faff'],
      params: { flicker: 0.95, flickerRate: 4, metalWidth: 2.75, glintRate: 6 },
      speed: 1.15,
    },
    bareReflection: {
      about: 'Bent candle flame, curved caustic bands and rim echo alone with the metal surface hidden for your own art.',
      colors: ['#ffae2b', '#8f3f12', '#ffe073', '#fff8d9'],
      params: { bend: 0.85, causticReach: 1.25 },
      parts: { metalSurface: { off: true } },
    },
    curvedMirrorWobble: {
      about: 'Pale bands of reflected light wobble across a curved silver mirror.',
      colors: ['#adceed', '#344e69', '#d8f5ff', '#ffffff'],
      params: { bend: 1.25, flicker: 1, flickerRate: 1, metalWidth: 2.8, causticReach: 1.08, glintRate: 0 },
      parts: { bentReflection: { off: true } },
      speed: 1.35,
      glow: 0.35,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
