import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  abyssalDomeFrame,
  abyssalDomeGlass,
  abyssalDomeHalo,
  abyssalPulseWave,
} from '../../shapes/water-abyssal-city-dome-lights.ts';

type Params = 'radius' | 'rimWidth' | 'haloPulse' | 'glassTint' | 'ribs' | 'lampGlow' | 'bubbles' | 'glints';

// Two seconds: a whole number of drawings in stepped themes (30 at 15 fps, 24 at 12 fps), so the night-shift pulse loops cleanly.
const PERIOD = 2;
// Opening trace duration: the pale ring traces from the sea-floor collar up to the crown and thickens into the standing halo.
const OPEN = 0.4;
// Shutdown release duration after stop().
const RELEASE = 0.65;
// Dome radius inside its quad; the remaining margin holds the pulsing rim halo and expanding water wave without clipping.
const DOME_R = 0.65;
const BASE_Y = -0.18;
const TILT = 0.3;
const UP = Math.PI / 2;

/** Soft-theme closing scale: settles slightly then contracts cleanly before the release finishes. */
function closeSoft(e: number): number {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.66)));
}

/** Flat-theme closing scale: shrinks solid to zero before the end so no faint ghost or dithered scrap remains. */
function closeFlat(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  const s = 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.68)));
  return s < 0.18 ? 0 : s;
}

/** Shared builder for full and reduced-motion plays. `calm` quiets the shimmer sweep and softens the pulse. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const quad = R / DOME_R;
  const scale = Math.sqrt(R / 1.2);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const pulseDepth = calm ? fx.p.haloPulse * 0.3 : fx.p.haloPulse;
  const ribs = Math.round(fx.p.ribs);
  const phase = fx.rand.next();
  const breath = pulse(1);

  const common = { radius: DOME_R, baseY: BASE_Y, tilt: TILT, pulse: pulseDepth, solid: flat ? 1 : 0 };
  const closeScale = flat ? closeFlat : closeSoft;
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const riseSize = pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.15, 1], [0.75, 0.85], [1, 0.2]);
  const riseAlpha = pix ? undefined : fade(0.12, 0.32);

  // ---- Opening (0..OPEN): the glass dome settles in as a pale ring of light traces from the sea-floor collar
  // up both sides to the crown and thickens to its standing halo width, handing off seamlessly at OPEN.
  const openScale = (u: number): number => quad * (flat ? 0.35 + 0.65 * ease.outCubic(u) : 0.86 + 0.14 * ease.outCubic(u));
  const openReveal = flat ? 1 : ramp(0, 1, ease.outCubic);

  fx.shape(abyssalDomeGlass, {
    name: 'glassDome',
    loop: false,
    dur: OPEN,
    size: openScale,
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: flat ? 0.1 : 0.45,
    p: { ...common, pulse: 0, tint: fx.p.glassTint, lamp: fx.p.lampGlow, reveal: openReveal, phase },
  });

  fx.shape(abyssalDomeFrame, {
    name: 'domeFrame',
    loop: false,
    dur: OPEN,
    size: openScale,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.55,
    p: { ...common, pulse: 0, ribs, lamp: fx.p.lampGlow, line: chunk, reveal: openReveal },
  });

  fx.shape(abyssalDomeHalo, {
    name: 'rimHalo',
    loop: false,
    dur: OPEN,
    size: openScale,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.25 : 0.9,
    p: {
      ...common,
      pulse: 0,
      width: (u) => fx.p.rimWidth * (0.42 + 0.58 * ease.outCubic(u)),
      trace: ramp(0.08, 1, ease.outCubic),
      sweep: calm ? 0 : 1,
      phase,
    },
  });

  // ---- Standing loop (at OPEN, repeating every PERIOD = 2 s): steady night-shift dome pulse.
  fx.shape(abyssalDomeGlass, {
    name: 'glassDome',
    at: OPEN,
    size: quad,
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: flat ? 0.1 : 0.45,
    p: { ...common, tint: fx.p.glassTint, lamp: fx.p.lampGlow, reveal: 1, phase },
    close: flat
      ? { size: closeFlat, p: { reveal: keys([0, 1], [0.76, 1], [0.8, 0]) } }
      : { size: closeSoft, alpha: keys([0, 1], [0.48, 0.45], [0.78, 0]) },
  });

  fx.shape(abyssalDomeFrame, {
    name: 'domeFrame',
    at: OPEN,
    size: quad,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.15 : 0.55,
    p: { ...common, ribs, lamp: fx.p.lampGlow, line: chunk, reveal: 1 },
    close: flat
      ? { size: closeFlat, p: { reveal: keys([0, 1], [0.74, 1], [0.78, 0]) } }
      : { size: closeSoft, alpha: keys([0, 1], [0.45, 0.42], [0.76, 0]) },
  });

  fx.shape(abyssalDomeHalo, {
    name: 'rimHalo',
    at: OPEN,
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.25 : 0.9,
    p: { ...common, width: fx.p.rimWidth, trace: 1, sweep: calm ? 0 : 1, phase },
    close: flat
      ? { size: closeFlat, p: { width: keys([0, 1], [0.15, 1.15], [0.72, 0]) } }
      : { size: closeSoft, alpha: keys([0, 1], [0.22, 0.85], [0.8, 0]), p: { width: keys([0, 1], [0.15, 1.2], [0.8, 0]) } },
  });

  // Expanding dome-arched caustic halo wave radiated once per night-shift pulse into the dark water.
  // Skipped in reduced-motion so the dome breathes calmly in place without expanding waves.
  const waveReach = 0.1 + 0.12 * Math.min(pulseDepth, 2);
  const waveBaseW = (flat ? 0.042 * chunk : 0.048) * (0.65 + 0.35 * fx.p.rimWidth);
  if (!calm) {
    fx.shape(abyssalPulseWave, {
      name: 'pulseRing',
      at: OPEN,
      size: quad,
      color: 'primary',
      color2: 'accent',
      glow: flat ? 0.1 : 0.8,
      alpha: flat ? 1 : keys([0, 0], [0.16, 0.56 * (0.55 + 0.35 * Math.min(pulseDepth, 1.6))], [0.82, 0], [1, 0]),
      p: {
        ...common,
        expand: (u) => 0.015 + waveReach * ease.outCubic(Math.min(1, u / 0.85)),
        width: flat
          ? keys([0, 0], [0.1, waveBaseW], [0.78, 0], [1, 0])
          : keys([0, waveBaseW * 0.9], [0.85, waveBaseW * 0.25], [1, 0]),
      },
      close: { size: closeScale, p: { width: keys([0, 1], [0.45, 0]) } },
    });
  }

  // Buoyant abyssal bubbles rising in the dark outer water around the dome flanks (real negative gravity).
  // Longest life is 1 s, dividing the 2 s period evenly so the loop closes seamlessly.
  const baseWorldY = BASE_Y * quad;
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: fx.p.bubbles * fx.intensity,
    life: [0.55, 1],
    from: { shape: 'box', w: 2.25 * R, h: 0.5 * R, at: [0, baseWorldY + 0.18 * R] },
    dir: UP,
    spread: 0.24,
    speed: [0.18 * R, 0.4 * R],
    gravity: -1.65 * R,
    drag: 0.32,
    wobble: calm ? undefined : { amp: 0.09 * scale, freq: 1.4 },
    size: [0.06 * scale, 0.105 * scale],
    sizeOver: riseSize,
    alphaOver: riseAlpha,
    color: ['core', 'primary', 'secondary'],
    glow: flat ? 0.2 : 0.9,
    close: shrinkOut,
  });

  // Lamp glints catching the outer rim of the glass dome arch and seabed collar.
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: fx.p.glints * fx.intensity,
    life: [0.5, 1],
    from: { shape: 'arc', r: R * 1.02, a0: -0.1, a1: Math.PI + 0.1, at: [0, baseWorldY] },
    dir: UP,
    spread: 0.6,
    speed: [0.06 * R, 0.16 * R],
    gravity: -0.22 * R,
    drag: 0.8,
    size: [0.085 * scale, 0.145 * scale],
    sizeOver: pix ? keys([0, 0.4], [0.22, 1], [0.75, 0.8], [1, 0]) : bump(0.4),
    alphaOver: pix ? undefined : bump(0.4),
    spin: calm ? 0 : [-1.8, 1.8],
    color: ['core', 'accent'],
    glow: flat ? 0.25 : 1,
    close: shrinkOut,
  });

  // Ambient dome light pulsing gently over the sea floor.
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, baseWorldY + 0.35 * R],
    color: 'primary',
    intensity: (u) => 0.65 + 0.3 * Math.min(pulseDepth, 1.8) * breath(u),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.2, 0.9], [0.85, 0]) },
  });

  // ---- Closing (when: 'stop'): one gentle final pulse wave and a brief lift of rising bubbles as the dome dims.
  if (!calm) {
    fx.shape(abyssalPulseWave, {
      name: 'pulseRing',
      when: 'stop',
      dur: 0.36,
      size: quad,
      color: 'primary',
      color2: 'accent',
      glow: flat ? 0.1 : 0.7,
      alpha: flat ? 1 : keys([0, 0.48], [0.22, 0.52], [1, 0]),
      p: {
        ...common,
        expand: ramp(0.02, 0.18, ease.outCubic),
        width: flat ? ramp(0.044 * chunk, 0) : ramp(0.044, 0.012, ease.out),
      },
    });
  }

  if (fx.p.bubbles > 0) {
    fx.sprites({
      name: 'bubbles',
      when: 'stop',
      sprite: 'mote',
      count: Math.min(12, Math.max(4, fx.p.bubbles * 0.5)) * k,
      emit: 0.08,
      life: [0.22, 0.36],
      from: { shape: 'arc', r: R * 0.95, a0: 0.2, a1: Math.PI - 0.2, at: [0, baseWorldY] },
      dir: UP,
      spread: 0.35,
      speed: [0.35 * R, 0.7 * R],
      gravity: -1.4 * R,
      drag: 0.5,
      size: [0.05 * scale, 0.085 * scale],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'primary'],
      glow: flat ? 0.2 : 0.9,
    });
  }

  // ---- Sound & camera feel
  fx.sound('shield', { volume: 0.45, pitch: 0.85 });
  fx.sound('portal', { loop: true, volume: 0.35, pitch: 0.7 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 0.8 });
  if (!calm) {
    fx.feel({ zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'water.abyssal-city-dome-lights',
  title: 'Abyssal City Dome Lights',
  category: 'water',
  kind: 'rim',
  objects: ['glassDome', 'domeFrame'],
  use: 'An underwater sea-floor glass dome lights up for the night shift: a pale halo traces the rim and settles into a slow, even pulse while warm lamplight glows inside.',
  find: {
    en: ['abyssal dome', 'underwater city', 'seafloor glass dome', 'dome rim halo', 'deep sea lights', 'submerged sanctuary', 'night shift dome'],
    zh: ['深海穹顶灯', '海底城市', '玻璃穹顶光环', '深海光晕', '海底基地灯光'],
  },
  events: ['objective', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  // At radius 2.2 the dome quad reaches 2.2 / 0.65 = 3.385 units; during close swell (1.04x) and rising bubbles it stays within 3.8.
  extentMax: 3.8,
  elemental: true,
  source: 'abyssal-city-dome-lights/sablewick-dome-rim-halo',
  params: {
    radius: { default: 1.2, min: 0.6, max: 2.2, about: 'Radius of the sea-floor glass dome in units; 1.2 frames a single sanctuary dome.' },
    rimWidth: { default: 1.0, min: 0.4, max: 2.0, about: 'Thickness of the pale halo tracing the dome rim; 0.4 is a fine filament, 2 a broad luminous band.' },
    haloPulse: { default: 1.0, min: 0.15, max: 2.0, about: 'Depth and outward reach of the slow night-shift halo pulse; 0.15 holds nearly steady, 2 breathes deeply.' },
    glassTint: { default: 0.85, min: 0.2, max: 1.8, about: 'Strength of the dome glass tint and curved pane sheen; 0.2 is faint clear glass, 1.8 rich deep-water tint.' },
    ribs: { default: 5, min: 2, max: 9, about: 'Number of arched steel ribs framing the glass dome; rounded to a whole number.' },
    lampGlow: { default: 1.0, min: 0.2, max: 2.0, about: 'Brightness and height of the warm promenade lamplight glowing inside the dome floor.' },
    bubbles: { default: 10, min: 0, max: 28, about: 'Buoyant abyssal bubbles rising in the outer water per second; 0 for none.' },
    glints: { default: 6, min: 0, max: 18, about: 'Lamp glints twinkling along the dome rim per second; 0 for none.' },
  },
  variants: {
    nightWatch: {
      about: 'Quiet deep-night shift: a slender indigo-cyan rim halo with dim interior lamps, few bubbles and no outward pulse wave.',
      colors: ['#6be3ff', '#1c4f9c', '#45ffd6'],
      speed: 0.7,
      params: { rimWidth: 0.65, haloPulse: 0.5, lampGlow: 0.55, bubbles: 4 },
      parts: { pulseRing: { off: true } },
    },
    amberHaven: {
      about: 'Warm golden sanctuary: rich amber promenade lamplight glowing through a thick-ribbed glass dome with a broad halo.',
      colors: ['#ffd26a', '#c96b20', '#fff0b3'],
      params: { glassTint: 1.5, lampGlow: 1.8, ribs: 7, rimWidth: 1.35, glints: 12 },
    },
    surgeAlert: {
      about: 'Deep-sea pressure warning: an urgent crimson-amber halo pulsing rapidly with a wide wave and vigorous rising bubbles.',
      colors: ['#ff5a36', '#9e1c2e', '#ffbe42'],
      speed: 1.5,
      params: { rimWidth: 1.7, haloPulse: 1.9, bubbles: 22 },
    },
    bioluminescent: {
      about: 'Bioluminescent abyssal reef: panoramic two-ribbed glass glowing teal and violet with abundant bubbles and rim glints.',
      colors: ['#38ffd0', '#5e42ff', '#ff64d8'],
      params: { ribs: 2, bubbles: 24, glints: 14, glassTint: 1.3 },
    },
    outpost: {
      about: 'Compact sea-floor research pod: a smaller, densely ribbed glass dome with a tighter halo and calmer water.',
      params: { radius: 0.7, ribs: 8, rimWidth: 0.85, bubbles: 6, glints: 4 },
      volume: 0.7,
    },
    glassEdgeHalo: {
      about: 'Pearl bubbles widen as they appear and rise through a turquoise halo along the edge of clear glass.',
      colors: ['#69edff', '#2873ac', '#a0ffe3'],
      speed: 0.55,
      glow: 0.55,
      params: { rimWidth: 0.9, haloPulse: 0.7, glassTint: 0.4, lampGlow: 0.2, bubbles: 14, glints: 0 },
      parts: { domeFrame: { off: true }, pulseRing: { off: true }, bubbles: { size: 2.7 } },
    },
    greenhouseDome: {
      about: 'Botanical glass greenhouse dome: emerald-tinted panes and warm brass ribs lit by glowing amber terrace lamps, a sweeping rim light and twinkling glints.',
      colors: ['#f2e6a2', '#229650', '#ffae2b'],
      speed: 0.85,
      glow: 0.75,
      params: { glassTint: 1.35, lampGlow: 1.6, ribs: 6, rimWidth: 0.5, haloPulse: 0.45, bubbles: 0, glints: 15 },
      parts: { pulseRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
