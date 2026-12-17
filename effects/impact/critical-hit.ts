import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';
import { critStar } from '../../shapes/crit-star.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'starLength' | 'lineCount' | 'starRatio' | 'starWidth' | 'ringSize' | 'sparks' | 'motes' | 'flash';

const DURATION = 0.6;
// Margin inside the star quad so its tapered halo never clips against the quad border.
const STAR_ROOM = 1.2;
// Margin inside the ring quad so the shock ring's glow never clips.
const RING_ROOM = 1.22;

/** Shared builder for normal and reduced-motion (`calm`) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const L = fx.p.starLength * k;
  const ratio = fx.p.starRatio;
  const sw = fx.p.starWidth;

  const lineColors: readonly Role[] = ['core', 'accent', 'accent'];
  const sparkColors: readonly Role[] = ['secondary', 'secondary', 'secondary'];
  const moteColors: readonly Role[] = ['core', 'accent', 'accent'];
  const softGlow = flat ? 0 : 0.72;

  // ---- 1. Signature four-point star glint: snaps open, holds razor-crisp for ~0.12 s, then shrinks cleanly to a
  // point by 0.22 s (no alpha fade ghost in flat themes).
  const starDur = 0.23;
  const starQuad = L * STAR_ROOM;
  const maxLen = 1 / STAR_ROOM;
  const baseWidth = (0.11 * sw * (flat ? Math.sqrt(chunk) * 1.15 : 1)) / STAR_ROOM;

  const starLenCurve = keys([0, maxLen * 0.4], [0.1, maxLen], [0.64, maxLen], [0.94, 0], [1, 0]);
  const starWidthCurve = keys([0, baseWidth * 0.7], [0.1, baseWidth], [0.62, baseWidth * 0.9], [0.94, 0], [1, 0]);
  const starBloom = flat ? 0 : keys([0, 0.75], [0.15, 1.1], [0.64, 0.9], [0.95, 0], [1, 0]);

  fx.shape(critStar, {
    name: 'star', dur: starDur, size: starQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: flat ? 0 : 0.75,
    alpha: flat ? 1 : keys([0, 1], [0.7, 1], [0.96, 0], [1, 0]),
    p: {
      len: starLenCurve,
      ratio,
      width: starWidthCurve,
      hub: 0.15 * (0.75 + 0.25 * sw),
      solid: flat ? 1 : 0,
      bloom: starBloom,
    },
  });

  // ---- 2. Thin radial camera-burst lines streaking crisply outward around the star while it holds (~0.17 s).
  const lineSpeed = (calm ? 0.52 : 1) * (5.6 + 2.4 * fx.p.starLength);
  fx.sprites({
    name: 'lines', at: 0.008, sprite: 'spark', count: Math.round(fx.p.lineCount * fx.intensity),
    emit: 0.02, life: [0.11, 0.17],
    from: { shape: 'ring', r: 0.48 * k }, speed: [lineSpeed * 0.58, lineSpeed], drag: 5.8,
    size: [0.044, 0.064], aspect: [6.2, 11.2],
    sizeOver: keys([0, 0.35], [0.18, 1], [0.72, 0.65], [1, 0]),
    alphaOver: flat ? 1 : fall(0.32),
    color: lineColors, glow: softGlow,
  });

  // ---- 3. Sharp shock ring firing out cleanly from the contact point.
  const ringQuad = fx.p.ringSize * k * RING_ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', at: 0.01, dur: 0.22, size: ringQuad,
      color: 'accent', color2: 'secondary', glow: 0,
      p: {
        radius: ramp(0.14 / RING_ROOM, 0.92 / RING_ROOM, ease.outExpo),
        width: ramp(0.11 * Math.sqrt(chunk), 0, ease.out),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: 0.01, dur: 0.22, size: ringQuad,
      color: 'accent', color2: 'secondary', glow: 0.75,
      alpha: keys([0, 0.95], [0.35, 0.8], [0.92, 0], [1, 0]),
      p: {
        radius: ramp(0.14 / RING_ROOM, 0.92 / RING_ROOM, ease.outExpo),
        width: ramp(0.095 / RING_ROOM, 0.014 / RING_ROOM, ease.out),
        bloom: 0.8,
      },
    });
  }

  // ---- 4. Short burst of directional sparks leaving along +x under real gravity.
  fx.sprites({
    name: 'sparks', at: 0.01, sprite: 'spark', count: Math.round(fx.p.sparks * fx.intensity),
    emit: 0.025, life: [0.16, 0.34],
    from: { shape: 'arc', r: 0.28 * k, a0: -0.55, a1: 0.55 },
    dir: 0, spread: 1.05, speed: calm ? [3.6, 6.8] : [6.5, 12.2], drag: 4.8, gravity: 5.8,
    size: [0.06, 0.095], aspect: [2.6, 4.8],
    sizeOver: fall(0.28), alphaOver: flat ? 1 : fall(0.38),
    color: sparkColors, glow: softGlow,
  });

  // ---- 5. Whole-screen brighten once at low strength (flash: true, single pulse; dropped in reduced motion).
  if (fx.p.flash > 0.01) {
    fx.post(screenTint, {
      name: 'flash', dur: 0.13, color: 'primary', flash: true,
      alpha: keys([0, 0], [0.18, Math.min(0.26, 0.15 * fx.p.flash)], [1, 0]),
      p: { radial: 0.2 },
    });
  }

  // ---- 6. Pinch pop & lingering motes: as the star shrinks to a point around 0.19 s, it pops into an airy
  // constellation of motes that drift gently upward and hang cleanly to 0.59 s.
  fx.sprites({
    name: 'motes', at: 0.18, sprite: 'flare', count: 1, life: 0.11,
    from: { shape: 'point' }, speed: 0,
    size: 0.22 * k, sizeOver: bump(0.28), alphaOver: flat ? 1 : bump(0.28),
    spin: calm ? 0 : 2.5, color: ['core', 'accent'], glow: softGlow,
  });
  fx.sprites({
    name: 'motes', at: 0.19, emit: 0.04, sprite: 'mote', count: Math.round(fx.p.motes * fx.intensity),
    life: [0.27, 0.36],
    from: { shape: 'disc', r: 0.32 * k }, speed: calm ? [0.7, 1.5] : [1.4, 3.2], drag: 3.4, gravity: -0.75,
    size: [0.075, 0.125],
    sizeOver: keys([0, 0.3], [0.16, 1], [0.72, 0.85], [1, 0]),
    alphaOver: flat ? 1 : fade(0.08, 0.38),
    wobble: { amp: 0.07, freq: 2.2 },
    color: moteColors, glow: softGlow,
  });

  // ---- Light, audio & camera feel.
  fx.light({
    name: 'light', dur: 0.24, color: 'primary',
    intensity: keys([0, 2.1], [0.45, 1.5], [1, 0]), radius: 3.8 * k,
  });

  fx.sound('heavy', { volume: 0.82, pitch: 1.18 });
  fx.sound('sparkle', { at: 0.02, volume: 0.72, pitch: 1.32 });
  fx.sound('coin', { at: 0.18, volume: 0.35, pitch: 1.55 });

  if (!calm) {
    fx.feel({ shake: 0.28, hitstop: 55, zoom: 0.035 });
  }
}

export default defineEffect({
  id: 'impact.critical-hit',
  title: 'Critical hit',
  category: 'impact',
  kind: 'glints',
  objects: [],
  use: 'A rare, extra-damage strike lands on a target: a sharp golden four-point star glint holds crisp amid radial camera-burst lines and +x sparks, brightens the screen once, and pops into lingering gold motes.',
  find: {
    en: ['critical hit', 'crit', 'crit spark', 'critical strike', 'gold glint', 'star flash', 'heavy crit', 'super hit'],
    zh: ['暴击', '会心一击', '致命一击', '金色闪光', '十字星芒', '暴击特效'],
  },
  events: ['hit.crit'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At starLength 3.2 the star quad reaches 3.2 x 1.2 = 3.84 units; radial lines reach ~4.2 units.
  extentMax: 4.4,
  params: {
    starLength: { default: 1.85, min: 0.8, max: 3.2, about: 'Half-length of the star glint horizontal ray in units; the vertical ray stays shorter.' },
    lineCount: { default: 16, min: 6, max: 32, about: 'Number of thin radial camera-burst lines streaking outward around the star.' },
    starRatio: { default: 0.55, min: 0.25, max: 1, about: 'Vertical ray length as a share of the horizontal ray: 0.25 is a wide slash glint, 1 is an equal four-point star.' },
    starWidth: { default: 1, min: 0.5, max: 1.8, about: 'Thickness of the four-point star blades and central diamond hub.' },
    ringSize: { default: 1.3, min: 0.5, max: 2.2, about: 'Radius the sharp shock ring expands to, in units.' },
    sparks: { default: 14, min: 4, max: 32, about: 'Directional sparks thrown forward along +x from the contact point.' },
    motes: { default: 10, min: 2, max: 24, about: 'Gold motes that pop out as the star shrinks to a point and hang to the end.' },
    flash: { default: 1, min: 0, max: 1.8, about: 'Strength of the single low-strength whole-screen brighten pulse; 0 disables it.' },
  },
  variants: {
    royal: {
      about: 'A grand golden critical: an extra-long horizontal glint, a wide halo of camera-burst lines and lush lingering motes.',
      colors: ['#ffd94a', '#ff9914', '#fff8d4'],
      params: { starLength: 2.6, lineCount: 26, ringSize: 1.8, motes: 18 },
      shake: 1.5, zoom: 1.5,
    },
    crimson: {
      about: 'A lethal crimson-gold strike: a wide, razor-flat blade glint in red and gold with fierce directional sparks.',
      colors: ['#ff3855', '#8c0c24', '#ffd86b'],
      params: { starRatio: 0.35, starWidth: 1.25, sparks: 26, lineCount: 20 },
      pitch: 0.85, shake: 1.6,
    },
    precision: {
      about: 'A surgical sniper crit: a needle-thin, equal four-point ice-cyan star with no screen flash and minimal motes.',
      colors: ['#5cf0ff', '#1b6be8', '#e6ffff'],
      params: { starLength: 2.1, starRatio: 0.95, starWidth: 0.6, lineCount: 12, motes: 4, flash: 0 },
      parts: { flash: { off: true } },
      pitch: 1.3,
    },
    cosmic: {
      about: 'An arcane star-break: a broad violet cross glint bursting into diamond motes and a wide shock ring.',
      colors: ['#c06bff', '#5b14b8', '#ff8af5'],
      shapes: { mote: 'diamond', spark: 'star' },
      params: { starLength: 2.2, starRatio: 0.8, ringSize: 2, motes: 20, sparks: 18 },
      pitch: 1.2,
    },
    subtle: {
      about: 'A crisp, restrained amber crit for rapid combos: a shorter, punchier glint, fewer lines and no screen flash or shock ring.',
      colors: ['#ff8c1a', '#b83200', '#ffe066'],
      blend: 'normal',
      params: { starLength: 1.45, starRatio: 0.65, starWidth: 1.25, lineCount: 10, sparks: 10, motes: 8, flash: 0 },
      parts: { ring: { off: true }, flash: { off: true } },
      shake: 0.4, hitstop: 0.4, volume: 0.7,
    },
    fishScaleGlint: {
      about: 'A sharp white glint flashes across a fish’s flank and pinches down to a point.',
      colors: ['#ffffff', '#b6e8fa', '#f5fdff'],
      params: { starLength: 1.9, starRatio: 0.25, starWidth: 0.5, flash: 0 },
      parts: {
        lines: { off: true }, ring: { off: true }, sparks: { off: true },
        flash: { off: true }, motes: { off: true }, light: { off: true },
      },
      speed: 1.4, glow: 0.3, shake: 0, hitstop: 0, zoom: 0, volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
