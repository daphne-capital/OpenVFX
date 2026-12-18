import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { tyreBlanket } from '../../shapes/vehicle-tyre-warmer-blankets.ts';

type Param =
  | 'glowIntensity'
  | 'pulseCycles'
  | 'weaveContrast'
  | 'tyreRadius'
  | 'quiltPanels'
  | 'steamRate'
  | 'heatMotes'
  | 'heatWave';

// Two seconds: whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops stay smooth.
const PERIOD = 2;
const RELEASE = 0.6;
const OPEN = 0.24;
const BLANKET_R = 0.7;

/** Solid shrink-out over the release (0 at stop, 1 at end) so flat themes show zero ghosts. */
function closeBlanket(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.1 ? 1 + 0.06 * ease.out(e / 0.1) : 1.06 * (1 - ease.in(clamp01((e - 0.1) / 0.62)));
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const glowLevel = fx.p.glowIntensity;
  const cycles = calm ? 1 : Math.round(fx.p.pulseCycles);
  const weave = fx.p.weaveContrast;
  const R = fx.p.tyreRadius;
  const panels = Math.round(fx.p.quiltPanels);
  const waveScale = fx.p.heatWave;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const sizeK = Math.min(1.16, 0.86 + 0.14 * k);
  const quad = (R / BLANKET_R) * sizeK;
  const shut = closeBlanket(flat);
  const blanketParams = { radius: BLANKET_R, hole: 0.3, cycles, glowLevel, weave, panels };
  const swell = pulse(cycles);

  // ---- 1. Opening wrap-on (0..OPEN, loop: false): quilted blanket cinches snugly around the slick
  const introSize = (u: number): number => quad * (0.3 + 0.7 * (calm ? ease.outCubic(u) : ease.outBack(u)));
  fx.shape(tyreBlanket, {
    name: 'blanket', loop: false, dur: OPEN, size: introSize,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.45,
    alpha: flat ? 1 : fade(0.08, 0),
    p: { ...blanketParams, cycles: 0 },
  });

  // ---- 2. Standing quilted heated tyre warmer (at: OPEN, seamless PERIOD = 2 s loop)
  fx.shape(tyreBlanket, {
    name: 'blanket', at: OPEN, size: quad,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
    p: blanketParams,
    close: { size: shut },
  });

  // ---- 3. Thermal heat-wave ring swelling off the heated tread once per period (`heatWave`)
  const waveQuad = quad * (0.88 + 0.34 * waveScale);
  if (flat) {
    fx.shape(solidRing, {
      name: 'heatWave', at: OPEN, size: waveQuad, color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: (u) => 0.52 + 0.4 * ease.out(clamp01((u - 0.12) / 0.64)),
        width: keys([0, 0], [0.12, 0], [0.22, 0.12 * Math.min(1.3, glowLevel)], [0.68, 0.055], [0.74, 0], [1, 0]),
      },
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'heatWave', at: OPEN, size: waveQuad, color: 'accent', color2: 'core', glow: 0.85,
      alpha: (u) => keys([0, 0], [0.12, 0], [0.34, 0.52 * Math.min(1.35, glowLevel)], [0.88, 0], [1, 0])(u),
      p: {
        radius: (u) => 0.52 + 0.4 * ease.out(clamp01((u - 0.12) / 0.74)),
        width: ramp(0.11, 0.03),
        bloom: 0.9,
      },
      close: { size: keys([0, 1], [0.45, 0]) },
    });
  }

  // ---- 4. Heater power cable lead plugged into the lower-right rim with pulsing current (`heaterLead`)
  const plugX = R * 0.68 * sizeK;
  const plugY = -R * 0.38 * sizeK;
  const endX = R * 1.32 * sizeK;
  const endY = -R * 0.86 * sizeK;
  fx.ribbon({
    name: 'heaterLead', at: OPEN, segments: 16,
    path: (s, u): Vec2 => {
      const sag = -0.18 * R * Math.sin(s * Math.PI * 1.15);
      const hum = calm ? 0 : 0.022 * Math.sin(s * 8 - u * TAU * cycles) * Math.sin(s * Math.PI);
      return [lerp(plugX, endX, s), lerp(plugY, endY, s) + sag + hum];
    },
    width: (u) => (flat ? 0.125 : 0.108) * (0.78 + 0.28 * swell(u)),
    taper: (s) => 0.72 + 0.28 * (1 - s * 0.45),
    color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : 0.94,
    glow: 0.8,
    close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) },
  });

  // ---- 5. Warm rubber steam curling upward off the heated slick shoulder (`heatSteam`, max life 1 divides PERIOD 2)
  if (fx.p.steamRate >= 0.5) {
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    const puffSize = (0.16 + 0.06 * R) * puffScale;
    fx.sprites({
      name: 'heatSteam', sprite: 'puff', rate: fx.p.steamRate * n, life: [0.55, 1],
      from: { shape: 'arc', r: R * 0.96 * sizeK, a0: 0.45, a1: Math.PI - 0.45 },
      dir: Math.PI / 2, spread: 0.55,
      speed: calm ? [0.2, 0.45] : [0.35, 0.75], drag: 1.3, gravity: -2.1,
      size: [puffSize * 0.65, puffSize * 1.2],
      sizeOver: pix ? keys([0, 0.4], [0.22, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.35], [0.28, 1.0], [0.8, 1.25], [1, 0.15]),
      rot: [0, TAU], spin: [-1.1, 1.1], wobble: { amp: 0.06, freq: 1.6 },
      color: ['core', 'primary', 'secondary'], alpha: flat ? 0.92 : 0.66,
      alphaOver: pix ? undefined : fade(0.15, 0.45), glow: 0.25,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 6. Radiant thermal shimmer motes rising off the glowing quilt stitch lines (`heatMotes`, max life 1 divides PERIOD 2)
  if (fx.p.heatMotes >= 0.5) {
    fx.sprites({
      name: 'heatMotes', sprite: 'mote', rate: fx.p.heatMotes * n, life: [0.5, 1],
      from: { shape: 'ring', r: R * 0.8 * sizeK },
      dir: Math.PI / 2, spread: 0.7, speed: [0.25, 0.65], drag: 1.2, gravity: -1.8,
      size: [0.05, 0.088],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.76, 0.7], [1, 0]) : bump(0.32),
      alphaOver: pix ? undefined : fade(0.12, 0.4),
      wobble: { amp: 0.05, freq: 1.8 },
      color: ['core', 'accent'], glow: 0.95,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 7. Unplug / blanket-lift release burst when stopped (`when: 'stop'`)
  if (flat) {
    fx.shape(solidRing, {
      name: 'heatWave', when: 'stop', dur: 0.22, size: waveQuad, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.55, 0.9, ease.outCubic), width: keys([0, 0.16], [0.65, 0.065], [0.76, 0], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'heatWave', when: 'stop', dur: 0.32, size: waveQuad, color: 'primary', color2: 'core', glow: 0.85,
      alpha: fall(0.22, ease.out),
      p: { radius: ramp(0.52, 0.94, ease.outCubic), width: ramp(0.14, 0.025, ease.out) },
    });
  }
  if (fx.p.steamRate >= 0.5) {
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'heatSteam', when: 'stop', sprite: 'puff', count: Math.max(5, fx.p.steamRate * 0.55) * k, emit: 0.08,
      life: [0.22, 0.38], from: { shape: 'ring', r: R * 0.92 * sizeK },
      speed: calm ? [0.6, 1.3] : [1.2, 2.4], drag: 2.8, gravity: -1.8,
      size: [0.14 * puffScale, 0.24 * puffScale],
      sizeOver: pix ? keys([0, 0.5], [0.25, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.4], [0.3, 1.05], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.1, 0.45),
      color: ['core', 'primary', 'secondary'], glow: 0.3,
    });
  }

  // ---- 8. Breathing thermal light and looping pit-heater hum
  fx.light({
    name: 'light', at: OPEN, color: 'primary',
    intensity: (u) => (0.55 + 0.65 * swell(u)) * Math.min(1.4, glowLevel),
    radius: 2.8 * R,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });
  fx.sound('charge', { loop: true, volume: 0.32, pitch: 0.8 });
  fx.sound('whoosh', { when: 'stop', volume: 0.65, pitch: 0.95 });
}

export default defineEffect({
  id: 'vehicle.tyre-warmer-blankets',
  title: 'Tyre Warmer Blankets',
  category: 'vehicle',
  kind: 'glow',
  objects: ['blanket', 'heaterLead'],
  source: 'tyre-warmer-blankets/tyre-warmer-orange-glow-pulse',
  use: 'A heated quilted pit-lane warmer blanket wrapped around a racing slick tyre glows in slow thermal pulses until removed; place centred on the wheel.',
  find: {
    en: ['tyre warmer', 'tire blanket', 'pit lane', 'racing slick', 'heated wrap', 'quilted glow', 'motorsport warm up', 'thermal blanket'],
    zh: ['暖胎毯', '赛车轮胎加热', '维修区暖胎', '绗缝发热', '热熔胎预热', '电热胎套'],
  },
  events: ['charge.gather', 'buff.speed'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 2.15,
  center: [0, 0.2],
  // At tyreRadius 1.85 and heatWave 1.75 the heat wave ring and rising steam reach ~3.9 units from center.
  extentMax: 4.3,
  elemental: true,
  params: {
    glowIntensity: {
      default: 1, min: 0.4, max: 1.8,
      about: 'Strength of the embedded heating element glowing through the quilted fabric and thermal wave.',
    },
    pulseCycles: {
      default: 1, min: 1, max: 4,
      about: 'Slow thermal glow pulses per 2 s loop (1 is a 2 s breath, 4 a rapid warm-up pulse); rounded to a whole number for seamless looping.',
    },
    weaveContrast: {
      default: 1, min: 0.3, max: 2,
      about: 'Sharpness and prominence of the quilted baffle stitch lines standing out during each heat rise.',
    },
    tyreRadius: {
      default: 1.15, min: 0.65, max: 1.85,
      about: 'Outer radius of the wrapped racing slick tyre, in units.',
    },
    quiltPanels: {
      default: 10, min: 6, max: 16,
      about: 'Number of radial quilted fabric baffle panels stitched around the warmer wrap; rounded to a whole number.',
    },
    steamRate: {
      default: 10, min: 0, max: 26,
      about: 'Warm rubber steam wisps lifting off the tyre shoulder per second; 0 for none.',
    },
    heatMotes: {
      default: 12, min: 0, max: 28,
      about: 'Radiant thermal shimmer motes rising from the glowing stitch seams per second; 0 for none.',
    },
    heatWave: {
      default: 1, min: 0.5, max: 1.75,
      about: 'Outward reach of the pulsing thermal wave ring radiating around the heated wrap.',
    },
  },
  variants: {
    pitOrange: {
      about: 'Classic motorsport orange warmer: glowing tangerine elements behind deep crimson quilt baffles with crisp stitching and warm steam.',
      colors: ['#ff7b1a', '#8c2208', '#ffe166', '#fff7db'],
      params: { glowIntensity: 1.35, weaveContrast: 1.5, steamRate: 18, heatMotes: 18 },
    },
    qualifyingHot: {
      about: 'Overdriven crimson-gold qualifying preheat: rapid triple pulses, wide heat waves and thick rising steam.',
      colors: ['#ff3b24', '#7a0d16', '#ffd94a', '#ffffff'],
      glow: 1.35,
      params: { pulseCycles: 3, glowIntensity: 1.65, heatWave: 1.5, steamRate: 24, heatMotes: 24 },
    },
    wetTrack: {
      about: 'Damp pit-lane rain-slick warmer in cool electric cyan: slow rhythm and heavy steam boiling off wet rubber.',
      colors: ['#2bb8ff', '#14428a', '#9ef5ff', '#f0fcff'],
      speed: 0.8,
      params: { steamRate: 26, heatMotes: 8, weaveContrast: 0.7, glowIntensity: 0.85 },
    },
    compactKart: {
      about: 'Compact karting slick warmer in lime and amber: smaller eight-panel quilted wrap pulsing briskly with no steam.',
      colors: ['#8ce82e', '#266b18', '#fff066', '#f7ffeb'],
      params: { tyreRadius: 0.75, quiltPanels: 8, pulseCycles: 2, heatMotes: 8 },
      parts: { heatSteam: { off: true } },
    },
    orangeHeatRing: {
      about: 'A glowing orange ring sends out a soft heat wave with each pulse as tiny embers rise.',
      colors: ['#ff680a', '#ed4b04', '#ff8418', '#ffbe40'],
      speed: 1.4,
      glow: 1.15,
      params: { glowIntensity: 1.35, weaveContrast: 0.3, heatWave: 0.8, steamRate: 0, heatMotes: 6 },
      parts: { heaterLead: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
