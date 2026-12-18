import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lampBulb, lampPool, lampRays } from '../../shapes/lamp.ts';

type Params = 'radius' | 'flicker' | 'bulbSize' | 'rays' | 'rayCount' | 'motes' | 'sparks' | 'caustic';

const UP = Math.PI / 2;
/** Four-second loop: a whole number of drawings in toon (60 at 15 fps) and pixel (48 at 12 fps). */
const PERIOD = 4;
/** Seconds the lamp takes to die out after stop(). */
const RELEASE = 0.6;
/** Pool radius inside its quad, leaving headroom for the soft falloff so quad edges never clip. */
const POOL_R = 0.78;

/** Smooth bell pulse in 0..1: 0 outside [a, b], peaking at 1 in the middle. */
function bell(x: number, a: number, b: number): number {
  if (x <= a || x >= b) return 0;
  const t = (x - a) / (b - a);
  return 0.5 - 0.5 * Math.cos(t * TAU);
}

/** Smooth trapezoid plateau in 0..1: rises a..b, holds b..c, falls c..d. */
function plateau(x: number, a: number, b: number, c: number, d: number): number {
  if (x <= a || x >= d) return 0;
  if (x < b) return ease.smooth((x - a) / Math.max(1e-5, b - a));
  if (x <= c) return 1;
  return ease.smooth((d - x) / Math.max(1e-5, d - c));
}

/**
 * Uneven failing-lamp brightness curve over u in 0..1 (4 s loop):
 * mostly steady -> quick stutter dip 1 -> sharper dip 2 -> long dim sag -> brief warm surge -> steady.
 * At most two dips per second (strictly under WCAG 3 flashes/s), seamless at u = 0 and u = 1.
 */
function makeLevel(flicker: number, calm: boolean, shift: number, dipBias: number): (u: number) => number {
  if (calm) {
    // Reduced motion: calm steady glow with < 5% gentle breath, never flashing.
    return (u) => 0.96 + 0.04 * Math.cos(u * TAU);
  }
  return (u) => {
    const s = ((u - shift) % 1 + 1) % 1;
    // Gentle electrical/wick hum across the cycle (strictly periodic).
    const hum = 0.025 * Math.sin(s * TAU * 3) * (0.4 + 0.6 * flicker);
    // Quick stutter dip 1 (around 1.36 s), then sharper dip 2 (around 1.84 s).
    const d1 = bell(s, 0.29, 0.39) * (0.58 + 0.1 * dipBias);
    const d2 = bell(s, 0.41, 0.51) * (0.80 - 0.06 * dipBias);
    // Long uneasy dim sag (2.24..3.16 s) with a tiny hesitant tremor inside the sag.
    const sag = plateau(s, 0.55, 0.61, 0.74, 0.81) * (0.89 - 0.05 * Math.sin(s * TAU * 4));
    const drop = Math.max(d1, d2, sag);
    // Brief warm re-strike surge as the lamp catches back on (around 3.36 s).
    const surge = bell(s, 0.80, 0.90) * 0.09 * flicker;
    return clamp01(0.98 + hum - drop * flicker) + surge;
  };
}

/** Shrink curve over the release: contracts cleanly to zero before the release ends. */
const closeShut = (e: number): number => (e >= 0.74 ? 0 : 1 - ease.in(e / 0.74));

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const flicker = fx.p.flicker;
  const bulbR = fx.p.bulbSize;
  const rayScale = fx.p.rays;
  const rayCount = Math.round(fx.p.rayCount);
  const caustic = fx.p.caustic;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Per-play rhythm offset (small enough that all stutter bursts stay cleanly inside (0.8s, 3.92s) of the 4s period).
  const shift = (fx.rand.next() - 0.5) * 0.08;
  const dipBias = fx.rand.next() * 2 - 1;
  const phase = fx.rand.next();
  const tilt = (fx.rand.next() - 0.5) * 0.35;

  const level = makeLevel(flicker, calm, shift, dipBias);
  const poolQuad = R / POOL_R;
  const bulbQuad = bulbR * 2.15;
  const rayQuad = Math.max(bulbR * 2.1, R * 0.80) * rayScale;

  // ---- Cast floor pool of light: primary inner pool, secondary outer penumbra, accent caustic ring.
  fx.shape(lampPool, {
    name: 'pool',
    space: 'ground',
    size: poolQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.65,
    p: { radius: POOL_R, level, caustic, shimmer: calm ? 0.25 : 1, phase },
    close: { size: closeShut, alpha: flat ? 1 : keys([0, 1], [0.72, 0]) },
  });

  // ---- Starlight glint rays radiating from the bulb (accent -> primary -> core).
  if (rayScale > 0.01) {
    fx.shape(lampRays, {
      name: 'rays',
      size: rayQuad,
      color: 'accent',
      color2: 'primary',
      color3: 'core',
      glow: flat ? 0 : 0.85,
      p: { reach: 0.87, width: flat ? 0.18 : 0.12, rays: rayCount, level, tilt },
      close: { size: keys([0, 1], [0.46, 0]), alpha: flat ? 1 : keys([0, 1], [0.46, 0]) },
    });
  }

  // ---- Small glowing bulb / filament at the origin (core centre -> primary body -> secondary outer corona).
  fx.shape(lampBulb, {
    name: 'bulb',
    size: bulbQuad,
    color: 'core',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    p: { radius: 0.44, level, phase },
    close: { size: keys([0, 1], [0.14, 0.86], [0.72, 0]), alpha: flat ? 1 : keys([0, 1], [0.72, 0]) },
  });

  // ---- Dust motes drifting lazily upward in the warm light.
  // Longest life (2 s) divides PERIOD (4 s) cleanly for a seamless loop. Real buoyant negative gravity responds to
  // Styling.gravity, wind and floor.
  const moteRate = fx.p.motes * fx.intensity;
  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [1.0, 2.0],
      from: { shape: 'disc', r: R * 0.72 },
      dir: UP,
      spread: 1.8,
      speed: calm ? [0.03, 0.08] : [0.06, 0.18],
      gravity: -0.34,
      drag: 1.85,
      size: [0.06, 0.105],
      sizeOver: pix ? keys([0, 0.4], [0.16, 1], [0.8, 0.85], [1, 0]) : keys([0, 0.15], [0.16, 1], [0.82, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.18, 0.34),
      wobble: { amp: calm ? 0.04 : 0.11, freq: 0.85 },
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.9,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- Tiny sputter sparks thrown off during the flicker dips and re-strike surge.
  // Each burst stays strictly inside (1.0 s, 3.9 s) mod PERIOD so nothing crosses the 4 s boundary.
  // Real downward gravity makes sparks arc and bounce on any floor.
  const sparkTotal = fx.p.sparks * k;
  if (sparkTotal > 0) {
    const dip1At = (0.33 + shift) * PERIOD;
    const dip2At = (0.45 + shift) * PERIOD;
    const catchAt = (0.81 + shift) * PERIOD;
    const burstScale = calm ? 0.4 : 1;
    const sparkSizeOver = pix ? keys([0, 0.6], [0.2, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.8], [0.2, 1], [1, 0.15]);
    const sparkAlphaOver = pix ? undefined : fade(0.05, 0.45);
    const bursts: readonly [number, number][] = [
      [dip1At, Math.max(1, Math.round(sparkTotal * 0.30 * burstScale))],
      [dip2At, Math.max(1, Math.round(sparkTotal * 0.42 * burstScale))],
      [catchAt, Math.max(1, Math.round(sparkTotal * 0.28 * burstScale))],
    ];
    for (const [at, count] of bursts) {
      fx.sprites({
        name: 'sputter',
        at,
        dur: PERIOD,
        sprite: 'spark',
        count,
        emit: 0.12,
        life: [0.2, 0.38],
        from: { shape: 'ring', r: Math.max(0.08, bulbR * 0.35) },
        dir: UP,
        spread: 2.3,
        speed: calm ? [0.45, 0.95] : [0.85, 1.85],
        gravity: 2.6,
        drag: 1.8,
        size: [0.04, 0.07],
        aspect: [1.8, 3.0],
        rot: 'velocity',
        sizeOver: sparkSizeOver,
        alphaOver: sparkAlphaOver,
        color: ['core', 'accent', 'secondary'],
        glow: flat ? 0 : 0.95,
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    }
    // One last tiny dying spark burst when the game stops the lamp.
    fx.sprites({
      name: 'sputter',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(2, Math.round(sparkTotal * 0.3 * burstScale)),
      emit: 0.08,
      life: [0.16, 0.28],
      from: { shape: 'disc', r: Math.max(0.08, bulbR * 0.3) },
      dir: UP,
      spread: 2.2,
      speed: [0.6, 1.4],
      gravity: 2.6,
      drag: 2.0,
      size: [0.04, 0.065],
      aspect: [1.6, 2.6],
      rot: 'velocity',
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 0.9,
    });
  }

  // ---- Dynamic scene light tracking the exact flicker curve.
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => (0.25 + 0.95 * level(u)) * fx.intensity,
    radius: R * 2.6,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  // ---- Subtle camera micro-shudder on the sharp stutter dip (core strips shake in reduced motion).
  fx.feel({ at: (0.45 + shift) * PERIOD, shake: 0.035 * flicker });

  // ---- Audio: quiet electrical lamp hum, stutter crackle, and a small pop when shut off.
  fx.sound('charge', { loop: true, volume: 0.16, pitch: 0.55 });
  fx.sound('zap', { at: (0.45 + shift) * PERIOD, volume: calm ? 0.12 : 0.28, pitch: 1.45 });
  fx.sound('pop', { when: 'stop', volume: 0.35, pitch: 0.72 });
}

export default defineEffect({
  id: 'light.flicker-lamp',
  title: 'Flickering light',
  category: 'light',
  kind: 'glow',
  objects: ['bulb'],
  use: 'An unreliable failing lamp or dying torch for tension and horror corridors; place at the light fixture or above the floor pool and stop it when the light goes out.',
  find: {
    en: ['flickering light', 'flicker lamp', 'failing lamp', 'dying torch', 'horror light', 'corridor light', 'buzzing fluorescent', 'unstable light', 'dimming lamp'],
    zh: ['闪烁灯光', '故障灯', '将熄火把', '恐怖灯光', '闪烁路灯', '频闪灯', '忽明忽暗'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.2,
  // At radius 2.8 the floor pool reaches ~3.6 units (2.8 / 0.78); rays at max reach ~4.03.
  extentMax: 4.1,
  elemental: true,
  params: {
    radius: { default: 1.5, min: 0.7, max: 2.8, about: 'Radius of the cast pool of light on the floor, in units.' },
    flicker: { default: 0.8, min: 0, max: 1, about: 'Depth of the uneven stutter dips and long dim sag: 0 holds a steady glow, 1 nearly dies out before catching again.' },
    bulbSize: { default: 0.42, min: 0.2, max: 0.85, about: 'Radius of the glowing bulb and filament halo at the origin, in units.' },
    rays: { default: 1, min: 0, max: 1.8, about: 'Length of the starlight glint rays radiating from the bulb; 0 for none.' },
    rayCount: { default: 4, min: 3, max: 8, about: 'Number of glint rays around the bulb; rounded to a whole number.' },
    motes: { default: 9, min: 0, max: 28, about: 'Dust motes drifting buoyantly in the warm light per second; 0 for none.' },
    sparks: { default: 10, min: 0, max: 28, about: 'Tiny sputter sparks thrown off during the stutter dips and recovery; 0 for none.' },
    caustic: { default: 0.65, min: 0, max: 1.4, about: 'Strength of the refracted accent ring inside the floor pool; 0 leaves a plain soft pool.' },
  },
  variants: {
    fluorescent: {
      about: 'A buzzing sickly corridor tube: cold pale-green flicker with sharp six-ray glare and crackly electrical sparks.',
      colors: ['#c6ffdf', '#3d8f78', '#f2fff5'],
      params: { flicker: 0.95, rayCount: 6, rays: 1.4, sparks: 22, motes: 4 },
    },
    candle: {
      about: 'A guttering wax candle or dying oil wick: warm amber-gold glow, small intimate pool, drifting motes and no sparks.',
      colors: ['#ffb84d', '#8c3b08', '#ffe999'],
      params: { radius: 0.95, bulbSize: 0.32, flicker: 0.55, rays: 0.55, motes: 12, sparks: 0 },
    },
    emergency: {
      about: 'A failing red bulkhead lamp: deep crimson pool, heavy dim sags and sharp glare for alarm corridors.',
      colors: ['#ff3b30', '#7a0c12', '#ffaa88'],
      params: { radius: 2.1, flicker: 0.9, caustic: 1.1, rays: 1.3, rayCount: 4 },
    },
    lantern: {
      about: 'A wide dusty streetlamp: broad pool, gentle dips, strong glass caustic ring and plenty of drifting dust motes.',
      colors: ['#ffd98e', '#7d5a2e', '#fff4cc'],
      params: { radius: 2.5, flicker: 0.35, caustic: 1.3, motes: 24, sparks: 4, bulbSize: 0.55 },
    },
    blueCorridor: {
      about: 'A corridor lamp casts a broad pool of blue light that dims slowly before brightening again.',
      colors: ['#479bff', '#102b93', '#9edaff'],
      speed: 0.58,
      params: { radius: 2.2, bulbSize: 0.48, flicker: 0.74, rays: 0, caustic: 0.12, motes: 0, sparks: 0 },
    },
    dying: {
      about: 'A lamp on its last breath: tiny choked pool, weak trembling filament, stripped of glint rays and barely holding on.',
      params: { radius: 0.85, bulbSize: 0.25, flicker: 1, rays: 0, motes: 5, sparks: 18 },
      speed: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
