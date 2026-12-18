import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { radPlacard, radRimWave } from '../../shapes/light-rad-zone-geiger-shimmer.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'signGlow' | 'flickerRate' | 'edgeWidth' | 'sway' | 'waveReach' | 'ticks' | 'motes';

// Two seconds: 30 frames in toon (15 fps) and 24 in pixel (12 fps), so every stepped loop closes without a stutter.
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.55;
const UP = Math.PI / 2;

/** Solid shrink-shut curve over the release: slight swell then collapses cleanly to zero well before the release ends. */
function closeShut(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
    const v = 1.05 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.64)));
    if (flat && v < 0.24) return 0;
    return v > 0 ? v : 0;
  };
}

/** Shared builder for normal and reduced-motion versions so they stay visually aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const signGlow = fx.p.signGlow;
  const pulses = calm ? 1 : Math.max(1, Math.round(fx.p.flickerRate));
  const edgeW = fx.p.edgeWidth;
  const swayAmp = calm ? 0 : fx.p.sway;
  const waveSize = S * fx.p.waveReach * k;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const shut = closeShut(flat);

  // Seamless pendulum sway around the top fence hook (0 at u=0 and u=1, matching the intro handoff).
  const swayAngle = (u: number): number => swayAmp * Math.sin(u * TAU);
  const pivotArm = 0.55 * S;
  const placardPos = (u: number): Vec2 => {
    const a = swayAngle(u);
    return [Math.sin(a) * pivotArm, pivotArm * (1 - Math.cos(a)) + 0.08 * S];
  };
  const restPos: Vec2 = [0, 0.08 * S];

  // Periodic Geiger shimmer wave envelope (0..1 repeated `pulses` times per period).
  const wavePhase = (u: number): number => {
    const p = u * pulses;
    return p - Math.floor(p);
  };
  const breathe = pulse(pulses);

  // ---- 1. Ground radiation field shimmer tucked under the hanging fence placard.
  const fieldSize = 1.04 * S * k;
  const fieldPos: Vec2 = [0, -0.34 * S];
  const fieldClose = { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.45, 0]) };
  if (flat) {
    fx.shape(solidRing, {
      name: 'field', at: 0, space: 'ground', pos: fieldPos, size: fieldSize,
      color: 'secondary', color2: 'accent', glow: 0,
      p: {
        radius: (u) => 0.52 + 0.34 * ease.out(wavePhase(u)),
        width: (u) => (0.12 * edgeW * Math.min(chunk, 1.35)) * keys([0, 0], [0.12, 1], [0.82, 0])(wavePhase(u)),
      },
      close: { size: keys([0, 1], [0.45, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'field', at: 0, space: 'ground', pos: fieldPos, size: fieldSize,
      color: 'secondary', color2: 'accent', glow: 0.75,
      alpha: (u) => Math.min(1, 0.48 + 0.38 * signGlow) * keys([0, 0], [0.12, 1], [0.92, 0])(wavePhase(u)),
      p: {
        radius: (u) => 0.48 + 0.38 * ease.out(wavePhase(u)),
        width: (u) => (0.11 * edgeW) * ramp(1, 0.32, ease.out)(wavePhase(u)),
        bloom: 0.78 * signGlow,
      },
      close: fieldClose,
    });
  }

  // ---- 2. Soft atmospheric Geiger haze behind the sign (shares the `shimmer` part name).
  // Transitions from bright accent shimmer near the placard out into deep secondary dusk haze.
  if (soft) {
    fx.shape(glow, {
      name: 'shimmer', at: 0, pos: placardPos, size: S * (1.2 + 0.24 * signGlow) * k,
      color: 'secondary', color2: 'accent', glow: 0.9,
      alpha: (u) => Math.min(0.64, (0.2 + 0.2 * signGlow) * (0.65 + 0.35 * breathe(u))),
      p: { power: 1.65 },
      close: { size: shut, alpha: keys([0, 1], [0.72, 0]) },
    });
  }

  // ---- 3. Ionised dust motes drifting upward behind/around the placard so they never obscure the trefoil emblem.
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const moteSize = pix ? keys([0, 0.45], [0.18, 1], [0.74, 0.78], [1, 0]) : keys([0, 0.28], [0.18, 1], [0.8, 0.85], [1, 0.2]);
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.55, 1.0],
    from: { shape: 'ring', r: 0.78 * S, at: restPos }, dir: UP, spread: 0.85,
    speed: [0.35 * S, 0.8 * S], drag: 0.4, gravity: -1.35 * S, wobble: { amp: calm ? 0.03 : 0.12, freq: 1.1 },
    size: [0.052, 0.092], sizeOver: moteSize, alphaOver: flat ? undefined : fade(0.14, 0.34),
    color: ['secondary', 'secondary', 'accent'], glow: soft ? 0.85 : 0.12, close: shrinkOut,
  });

  // ---- 4. Expanding triangular Geiger shimmer wave radiating off the swaying placard.
  const waveWidthBase = (flat ? 0.095 * Math.min(chunk, 1.35) : 0.07) * edgeW;
  fx.shape(radRimWave, {
    name: 'shimmer', at: OPEN, pos: placardPos, rot: swayAngle, size: waveSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.92 : 0.12,
    alpha: flat ? 1 : (u) => Math.min(1, 0.55 + 0.35 * signGlow) * keys([0, 0], [0.1, 1], [0.92, 0])(wavePhase(u)),
    p: {
      scale: (u) => 0.4 + 0.32 * ease.outCubic(wavePhase(u)),
      round: 0.07,
      width: (u) => waveWidthBase * keys([0, 0], [0.1, 1], [0.84, 0])(wavePhase(u)),
      bloom: 0.75 * signGlow,
    },
    close: { size: shut },
  });

  // Opening triangular shimmer pulse as the sign settles into view.
  fx.shape(radRimWave, {
    name: 'shimmer', loop: false, at: 0.14, dur: 0.42, pos: restPos, size: waveSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.92 : 0.12,
    alpha: flat ? 1 : keys([0, 0], [0.14, Math.min(1, 0.68 + 0.24 * signGlow)], [1, 0]),
    p: {
      scale: ramp(0.42, 0.72, ease.outCubic),
      round: 0.07,
      width: keys([0, 0], [0.14, waveWidthBase * 1.1], [0.88, 0]),
      bloom: 0.85 * signGlow,
    },
  });

  // ---- 5. The hanging warning triangle placard with trefoil emblem and pulsing radioactive rim.
  const placardParams = { scale: 0.58, round: 0.065, edge: edgeW, glow: signGlow, pulses, calm: calm ? 1 : 0 };
  fx.shape(radPlacard, {
    name: 'placard', loop: false, dur: OPEN, pos: restPos,
    size: (u) => S * k * (0.28 + 0.72 * ease.outBack(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.16 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: placardParams,
  });
  fx.shape(radPlacard, {
    name: 'placard', at: OPEN, pos: placardPos, rot: swayAngle, size: S * k,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.16 : 0,
    p: placardParams,
    close: { size: shut },
  });

  // ---- 6. Geiger counter crackle ticks: crisp sparks snapping off the placard edges and falling with gravity.
  fx.sprites({
    name: 'ticks', sprite: 'spark', rate: fx.p.ticks * fx.intensity, life: [0.22, 0.5],
    from: { shape: 'ring', r: 0.68 * S, at: restPos }, speed: [1.15 * S, 2.35 * S], drag: 2.2, gravity: 8.5,
    size: [0.055, 0.095], aspect: [2.2, 4.0],
    sizeOver: pix ? keys([0, 0.6], [0.18, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.5], [0.18, 1], [1, 0.2]),
    alphaOver: flat ? undefined : fade(0.06, 0.32),
    color: ['core', 'accent', 'primary'], glow: soft ? 0.95 : 0.15, close: shrinkOut,
  });
  fx.sprites({
    name: 'ticks', when: 'stop', sprite: 'spark', count: Math.min(12, fx.p.ticks * 0.55) * fx.intensity, emit: 0.08,
    life: [0.18, 0.26], from: { shape: 'ring', r: 0.6 * S, at: restPos }, speed: [1.4 * S, 2.6 * S], drag: 2.4, gravity: 8.5,
    size: [0.055, 0.095], aspect: [2.2, 3.8], sizeOver: keys([0, 1], [0.72, 0.8], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.25), color: ['core', 'accent'], glow: soft ? 0.95 : 0.15,
  });

  // ---- Light & sounds (looping Geiger hum, opening crackle, closing whoosh).
  fx.light({
    name: 'light', color: 'accent', pos: restPos,
    intensity: (u) => (0.55 + 0.5 * signGlow) * (0.65 + 0.35 * breathe(u)),
    radius: (2.8 + 1.1 * signGlow) * S,
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });

  fx.sound('charge', { loop: true, volume: 0.42, pitch: 0.88 });
  fx.sound('zap', { at: 0, volume: 0.4, pitch: 1.25 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5, pitch: 0.9 });
}

export default defineEffect({
  id: 'light.rad-zone-geiger-shimmer',
  title: 'Rad Zone Geiger Shimmer',
  category: 'light',
  kind: 'glow',
  objects: ['placard'],
  use: 'A radiation warning sign hangs at the edge of a contaminated industrial zone, swaying slowly while its trefoil emblem pulses with Geiger shimmer until the zone clears.',
  find: {
    en: ['rad zone', 'geiger shimmer', 'radiation sign', 'warning placard', 'trefoil', 'radioactive glow', 'hazard sign', 'nuclear warning', 'fallout'],
    zh: ['辐射区', '盖革微光', '辐射警告牌', '三叶草标志', '放射性微光', '废土警示'],
  },
  events: ['debuff.poison', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.3,
  center: [0, 0.05],
  // At size 1.9, waveReach 2.2, signGlow 2 and motes 36, the outer shimmer wave and rising motes reach about 4.4 units.
  extentMax: 4.5,
  elemental: true,
  source: 'rad-zone-geiger-shimmer/rad-zone-triangle-placard-glow',
  params: {
    size: { default: 1.15, min: 0.6, max: 1.9, about: 'Half-size of the hanging warning triangle placard in units.' },
    signGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Strength and outer reach of the radioactive shimmer pulsing from the placard.' },
    flickerRate: {
      default: 2, min: 1, max: 4,
      about: 'Number of Geiger shimmer pulses per 2 s loop; rounded to a whole number so the loop has no jump.',
    },
    edgeWidth: { default: 1.0, min: 0.45, max: 2.0, about: 'Thickness of the glowing rim tracing the trefoil emblem, placard border and pulse waves.' },
    sway: { default: 0.14, min: 0, max: 0.36, about: 'How far the hanging placard sways in the wind in radians; 0 holds the sign still.' },
    waveReach: { default: 1.45, min: 0.85, max: 2.2, about: 'How far the expanding triangular Geiger pulse waves reach past the placard, as a share of sign size.' },
    ticks: { default: 14, min: 0, max: 36, about: 'Geiger counter crackle sparks snapping off the placard per second; 0 for none.' },
    motes: { default: 14, min: 0, max: 36, about: 'Ionised dust motes drifting upward through the haze per second; 0 for none.' },
  },
  variants: {
    hazardYellow: {
      about: 'A weathered yellow fence placard with a dark charcoal trefoil and an eerie pulsing radioactive green rim.',
      colors: ['#f2cc26', '#2a3326', '#4dff6a', '#dcffe2'],
      params: { signGlow: 1.35, edgeWidth: 1.25, sway: 0.18 },
    },
    hotZone: {
      about: 'A high-radiation crimson-amber alert pulsing rapidly with wide shimmer waves and intense Geiger crackle sparks.',
      colors: ['#ff9426', '#4a1414', '#ff3352', '#fff0b8'],
      params: { flickerRate: 4, signGlow: 1.85, waveReach: 2.0, ticks: 32, motes: 26 },
    },
    deadLot: {
      about: 'A quiet, eerie dusk fence marker swaying gently in pale sea-green haze with no crackle sparks or ground ring.',
      colors: ['#a8c8b0', '#243836', '#66ffd9', '#e6fff9'],
      speed: 0.72,
      params: { flickerRate: 1, signGlow: 0.65, ticks: 0, motes: 18 },
      parts: { field: { off: true } },
    },
    redTriangle: {
      about: 'A red triangular warning light pulses outward once a second from a soft scarlet glow.',
      colors: ['#ff0911', '#850006', '#ff161c', '#ff9881'],
      glow: 1.25,
      params: { size: 1.4, signGlow: 1.55, edgeWidth: 1.85, sway: 0, waveReach: 1.3, ticks: 0, motes: 0 },
      parts: { placard: { off: true }, field: { off: true } },
    },
    gateBeacon: {
      about: 'A large industrial checkpoint placard swinging boldly in the wind with a broad rim and luminous ground shimmer.',
      params: { size: 1.65, edgeWidth: 1.75, sway: 0.3, waveReach: 1.8, ticks: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
