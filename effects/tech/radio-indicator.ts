import { defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  radioBulbGlints,
  radioChassis,
  radioIndicatorBulb,
  radioIndicatorHalo,
  radioSignalArcs,
} from '../../shapes/radio-indicator.ts';

type Params =
  | 'blinkRate'
  | 'duty'
  | 'lampSize'
  | 'radioScale'
  | 'haloReach'
  | 'waveReach'
  | 'glintScale'
  | 'motes';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps),
// and exact integer cycles for blinkRate 1..4 (0.5 to 2.0 Hz, well under the 3 Hz flash limit).
const PERIOD = 2;
const RELEASE = 0.45;
const HALO_ROOM = 1.12;
const WAVE_ROOM = 1.12;

/** Periodic beat phase in [0, 1), repeating `beats` integer times per loop with exact u=0 / u=1 match. */
function beatPhase(u: number, beats: number, offset: number): number {
  const x = u * beats + offset;
  return x - Math.floor(x);
}

/**
 * Electronic LED indicator blink envelope over one beat (0..1):
 * crisp electronic rise, steady bright hold over `duty`, brief phosphor decay back to 0.
 * Strictly 0 at pu = 0 and pu = 1 so the loop closes with zero jump.
 */
function ledBlink(pu: number, duty: number): number {
  if (pu <= 0 || pu >= 1) return 0;
  const rise = Math.min(0.10, duty * 0.25);
  const holdEnd = Math.min(0.84, Math.max(rise + 0.04, duty));
  const tailEnd = Math.min(0.95, holdEnd + Math.max(0.10, (1 - holdEnd) * 0.55));
  if (pu < rise) return ease.outCubic(pu / rise);
  if (pu <= holdEnd) return 1 - 0.04 * ((pu - rise) / Math.max(1e-4, holdEnd - rise));
  if (pu < tailEnd) {
    const t = (pu - holdEnd) / Math.max(1e-4, tailEnd - holdEnd);
    return 0.96 * (0.5 + 0.5 * Math.cos(t * Math.PI));
  }
  return 0;
}

/** Shared builder for normal and reduced-motion versions so parts, colours and sounds never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const beats = calm ? 1 : Math.max(1, Math.min(4, Math.round(fx.p.blinkRate)));
  const duty = fx.p.duty;
  const lampR = fx.p.lampSize * (0.9 + 0.1 * k);
  const radioS = fx.p.radioScale;
  const haloR = fx.p.haloReach * (0.9 + 0.1 * k);
  const waveR = fx.p.waveReach * (0.9 + 0.1 * k);
  const glintS = fx.p.glintScale;
  const moteRate = fx.p.motes * fx.intensity * (calm ? 0.45 : 1);

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  // Per-play deterministic variation in blink phase offset, glint tilt and broadcast cone angle.
  const beatOffset = 0.12 + (fx.rand.next() - 0.5) * 0.08;
  const glintTilt = (fx.rand.next() - 0.5) * 0.32;
  const waveAngle = 0.68 + (fx.rand.next() - 0.5) * 0.16;

  const blinkAt = (u: number): number => {
    const pu = beatPhase(u, beats, beatOffset);
    const raw = ledBlink(pu, duty);
    return calm ? 0.46 + 0.22 * Math.sin(u * TAU) : raw;
  };

  // Hot filament/specular core:
  // - when a part is individually recoloured, keep its own primary colour so it doesn't bleach white;
  // - in soft themes over light backdrops, core is dark ink, so use luminous accent instead for a bright LED center.
  const hot = (part: string): Role => {
    if (fx.recoloured(part, true)) return 'primary';
    if (soft && fx.look.backdrop === 'light') return 'accent';
    return 'core';
  };

  // Clean close curves on stop(): flat themes shrink solid shapes cleanly to 0 (no grey ghost or checkerboard);
  // soft themes contract and fade cleanly before the release finishes.
  const shrinkShut = keys([0, 1], [0.08, 1.04], [0.58, 0], [1, 0]);
  const shrinkFast = keys([0, 1], [0.32, 0], [1, 0]);
  const fadeDim = keys([0, 1], [0.72, 0], [1, 0]);

  // ---- 1. Radio housing object ('radio', listed in objects[] so games can turn it off with objects: false).
  // Quad is centered right at world (0, 0) (the LED socket) so release shrink keeps radio and bulb locked together.
  const radioQhx = 1.30 * radioS;
  const radioQhy = 1.06 * radioS;
  fx.shape(radioChassis, {
    name: 'radio',
    pos: [0, 0],
    size: [radioQhx, radioQhy],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: flat ? 0 : 0.25,
    p: {
      bx: -0.38,
      by: -0.15,
      hw: 0.74,
      hh: 0.49,
      round: 0.11,
      blink: blinkAt,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.55, ease.in), alpha: fadeDim },
  });

  // ---- 2. Radial LED halo cushion + dynamic host point light sharing part name 'halo'.
  const haloQuad = haloR * HALO_ROOM;
  fx.shape(radioIndicatorHalo, {
    name: 'halo',
    pos: [0, 0],
    size: haloQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: flat ? 0 : 0.74,
    p: {
      radius: Math.min(0.56, Math.max(0.24, (lampR * 1.15) / haloQuad)),
      blink: blinkAt,
      rest: 0.14,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.42, ease.in), alpha: fadeDim },
  });
  fx.light({
    name: 'halo',
    pos: [0, 0],
    color: 'primary',
    radius: haloR * 2.8,
    intensity: (u) => (0.3 + 0.9 * lerp(0.14, 1, blinkAt(u))) * (0.85 + 0.15 * k),
    close: { alpha: fadeDim },
  });

  // ---- 3. Hero blinking LED bezel and domed jewel bulb at (0, 0).
  const bulbQuad = lampR * 1.52;
  fx.shape(radioIndicatorBulb, {
    name: 'bulb',
    pos: [0, 0],
    size: bulbQuad,
    color: 'primary',
    color2: 'secondary',
    color3: hot('bulb'),
    glow: flat ? 0 : 0.8,
    p: {
      radius: 0.64,
      blink: blinkAt,
      rest: 0.16,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.3, ease.in), alpha: fadeDim },
  });

  // ---- 4. Pulsing curved radio broadcast signal arcs radiating outward on each blink beat.
  const waveQuad = waveR * WAVE_ROOM;
  const startFrac = Math.min(0.42, Math.max(0.16, (lampR * 1.12) / waveQuad));
  const waveWidth = (pix ? 0.12 : flat ? 0.098 : 0.092) * Math.max(0.75, Math.min(1.25, 0.9 / waveR));
  const waveProgress = (u: number, delay: number): number => {
    if (calm) return delay < 0.05 ? 0.34 + 0.06 * Math.sin(u * TAU) : 0.66 + 0.06 * Math.sin(u * TAU);
    const pu = beatPhase(u, beats, beatOffset);
    const start = 0.05 + delay;
    const span = 0.72;
    if (pu <= start || pu >= start + span) return 0;
    return (pu - start) / span;
  };
  fx.shape(radioSignalArcs, {
    name: 'waves',
    pos: [0, 0],
    size: waveQuad,
    color: 'accent',
    color2: 'primary',
    color3: hot('waves'),
    glow: flat ? 0 : 0.82,
    p: {
      wave1: (u) => waveProgress(u, 0),
      wave2: (u) => waveProgress(u, 0.18),
      startR: startFrac,
      endR: 0.88,
      width: waveWidth,
      angle: waveAngle,
      halfSpan: 0.94,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.55, ease.in), alpha: fadeDim },
  });

  // ---- 5. Crisp 4-point optical cross-glint flashing across the bulb at each blink peak.
  if (glintS > 0) {
    const glintQuad = lampR * (1.45 + 1.35 * glintS);
    fx.shape(radioBulbGlints, {
      name: 'glints',
      pos: [0, 0],
      size: glintQuad,
      color: 'accent',
      color2: hot('glints'),
      color3: 'primary',
      glow: flat ? 0 : 0.86,
      p: {
        blink: blinkAt,
        scale: Math.min(1.8, Math.max(0.35, glintS)),
        angle: glintTilt,
        solid: flat ? 1 : 0,
      },
      close: flat ? { size: shrinkShut } : { size: ramp(1, 0.25, ease.in), alpha: fadeDim },
    });
  }

  // ---- 6. Tiny buoyant radio-static / light motes drifting upward off the blinking indicator.
  // Longest life (0.5 s) divides PERIOD (2 s) cleanly so the looping stream closes with zero seam.
  if (moteRate > 0) {
    const moteScale = flat ? 0.72 : 1;
    const minS = Math.max(0.058, lampR * 0.24) * moteScale;
    const maxS = Math.max(0.095, lampR * 0.40) * moteScale;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.25, 0.5],
      from: { shape: 'ring', r: lampR * 1.2 },
      speed: calm ? [0.12, 0.24] : [0.24, 0.48],
      gravity: -1.05,
      drag: 2.2,
      size: [minS, maxS],
      sizeOver: flat
        ? keys([0, 0.45], [0.2, 1], [0.72, 0.8], [1, 0])
        : keys([0, 0.3], [0.22, 1], [0.74, 0.68], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.34),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.78,
      close: { size: shrinkFast },
    });
  }

  // Crisp electronic indicator blink cue (kept in reduced motion) and power-off click on stop().
  fx.sound('pop', { at: 0, volume: 0.3, pitch: 1.55 });
  fx.sound('zap', { when: 'stop', volume: 0.26, pitch: 1.1 });
}

export default defineEffect({
  id: 'tech.radio-indicator',
  title: 'Radio indicator light',
  category: 'tech',
  use: 'A blinking LED indicator light mounted on a portable radio with pulsing halo and signal arcs. Place at the indicator position (or set objects: false to drop the blinking light onto your own radio) and stop when transmission ends.',
  find: {
    en: [
      'blinking indicator light on radio',
      'radio indicator light',
      'blinking radio light',
      'radio led',
      'transceiver indicator',
      'walkie talkie light',
      'radio status light',
      'blinking led on radio',
      'radio signal light',
      'radio beacon led',
    ],
    zh: ['收音机指示灯', '电台闪烁灯', '对讲机指示灯', '无线电提示灯', '闪烁指示灯', '收音机信号灯'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.4,
  center: [-0.08, 0.08],
  extentMax: 2.15,
  elemental: false,
  kind: 'glow',
  objects: ['radio'],
  params: {
    blinkRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Blinks per 2 s loop (0.5 to 2 Hz), rounded to a whole number for a seamless cycle.',
    },
    duty: {
      default: 0.42,
      min: 0.22,
      max: 0.78,
      about: 'Share of each blink beat the indicator light stays brightly lit before dimming to standby.',
    },
    lampSize: {
      default: 0.20,
      min: 0.13,
      max: 0.32,
      about: 'Radius of the glowing indicator bulb lens and bezel in units.',
    },
    radioScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Scale of the radio housing and antenna around the indicator light.',
    },
    haloReach: {
      default: 0.85,
      min: 0.45,
      max: 1.45,
      about: 'How far the pulsing LED halo spreads around the indicator light in units.',
    },
    waveReach: {
      default: 1.05,
      min: 0.55,
      max: 1.65,
      about: 'How far the curved radio broadcast arcs expand outward from the blinking light in units.',
    },
    glintScale: {
      default: 1.0,
      min: 0,
      max: 1.8,
      about: 'Size of the 4-point optical cross-glint flashing over the bulb at each blink peak; 0 for none.',
    },
    motes: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Tiny luminous static motes drifting upward off the indicator light per second; 0 for none.',
    },
  },
  variants: {
    standbyRed: {
      about: 'Classic crimson standby LED on a slate radio with slow one-beat blinks and a compact halo.',
      colors: ['#ff2e3b', '#3a4252', '#ff8c66', '#ffe8e8'],
      params: { blinkRate: 1, duty: 0.36, haloReach: 0.72, waveReach: 0.82, motes: 4 },
    },
    distressBeacon: {
      about: 'Urgent amber-orange emergency radio blinking briskly four times per loop with wide broadcast arcs and bright glints.',
      colors: ['#ff9d1c', '#4d3626', '#ffe14d', '#fff8d6'],
      params: { blinkRate: 4, duty: 0.3, haloReach: 1.25, waveReach: 1.5, glintScale: 1.5, motes: 18 },
    },
    tacticalGreen: {
      about: 'Field-radio active-comms emerald LED with long duty hold, sturdy chassis and steady signal pings.',
      colors: ['#2eff7b', '#2c4036', '#94ffc2', '#ebfff2'],
      params: { blinkRate: 2, duty: 0.68, radioScale: 1.25, lampSize: 0.26, waveReach: 1.2, motes: 8 },
    },
    cyberCyan: {
      about: 'High-frequency cyan transceiver indicator with broad halo, rapid three-beat broadcast arcs and abundant motes.',
      colors: ['#24e5ff', '#1e2c54', '#b86bff', '#f0fdff'],
      params: { blinkRate: 3, haloReach: 1.35, waveReach: 1.45, glintScale: 1.6, motes: 22 },
      glow: 1.2,
    },
    fadingTowerPulse: {
      about: 'A red beacon for a radio tower tip sends out two signal arcs that fade as they spread.',
      colors: ['#ff3547', '#611c32', '#ff995e', '#fff2ce'],
      parts: { radio: { off: true } },
      params: { blinkRate: 1, duty: 0.22, lampSize: 0.13, haloReach: 0.85, waveReach: 1.22, glintScale: 0, motes: 0 },
    },
    twinArcFlash: {
      about: 'Two thin arcs of icy blue light flash in quick succession and fade as they spread outward.',
      colors: ['#3caaff', '#194378', '#8ceaff', '#f4fdff'],
      parts: { radio: { off: true }, bulb: { off: true }, halo: { off: true }, waves: { size: 0.68 } },
      params: { blinkRate: 3, lampSize: 0.32, waveReach: 1.65, glintScale: 0, motes: 0 },
      glow: 0.3,
    },
    bareLed: {
      about: 'Standalone blinking indicator bulb with the radio housing hidden, ready to mount on a game sprite.',
      colors: ['#ff4757', '#6b2030', '#ffbe76', '#fff2f2'],
      parts: { radio: { off: true } },
      params: { blinkRate: 2, lampSize: 0.28, haloReach: 1.1, waveReach: 1.25, motes: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
