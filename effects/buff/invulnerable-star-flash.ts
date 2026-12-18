import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { aegisHalo } from '../../shapes/buff-invulnerable-star-flash.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'ringRadius'
  | 'pulsePeriod'
  | 'haloOpacity'
  | 'spin'
  | 'starFacets'
  | 'sparkles'
  | 'motes'
  | 'sway';

// 2 seconds = 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.56;
// Quad padding so the breathing halo, star facets and soft glow never clip on the quad edge.
const ROOM = 1.38;
const UP = Math.PI / 2;

/**
 * Closing scale over the release (0 at stop, 1 at end): widens gently a breath, then draws in cleanly to zero
 * well before the release ends so no grey ghost or pixel speck lingers.
 */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.08 * ease.out(e / 0.14);
  return 1.08 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.72)));
}

/**
 * Shared builder for normal and reduced-motion plays. `calm` holds the halo rotation still, softens the breath
 * amplitude, and calms the orbiting flares while keeping the protective aura, gentle spectrum and sounds clear.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const R = fx.p.ringRadius * k;
  const pulses = Math.max(1, Math.round(fx.p.pulsePeriod));
  const opacity = fx.p.haloOpacity;
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const facets = Math.round(fx.p.starFacets);
  const sway = (calm ? 0.45 : 1) * fx.p.sway;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Smooth slow breath (0..1..0, `pulses` times per 2 s loop — always <= 1.5 Hz, never rapid flashing).
  const breathe = pulse(pulses);
  const omega = (TAU * spin) / PERIOD;
  const baseR = 0.72 / ROOM;
  const haloQuad = R * (1 + sway) * ROOM;
  // Crisp thin halo on soft themes; bold pixel-safe width on flat themes, scaled gently with haloOpacity.
  const haloW = pix
    ? 0.095 + 0.05 * opacity
    : flat
      ? (0.052 + 0.036 * opacity) * Math.sqrt(chunk)
      : 0.038 + 0.038 * opacity;

  // On flat themes keep the closing ring line solid while tapering star facets down so they never bloat into a blob.
  const flatClose = flat
    ? {
        size: (e: number) => (closeIn(e) < 0.32 ? 0 : closeIn(e)),
        p: {
          width: (e: number) => 1 / Math.max(closeIn(e), 0.32),
          facet: keys([0, 1], [0.45, 0.55], [0.7, 0]),
        },
      }
    : { size: closeIn };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Opening flourish (loop: false, hands off cleanly to the standing loop at OPEN).
  const introSize = (u: number): number => haloQuad * (0.25 + 0.75 * ease.outBack(u));
  fx.shape(aegisHalo, {
    name: 'halo', loop: false, dur: OPEN, size: introSize,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.9 : 0,
    alpha: flat ? 1 : (u) => (u < 1 ? fade(0.12, 0)(u) : 0),
    p: { radius: baseR, width: haloW, stars: facets, spin: 0, glow: soft ? 0.9 : 0, opacity, facet: 1 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'halo', loop: false, dur: OPEN, size: ramp(0.45 * R, 1.1 * R, ease.outCubic),
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.55 * opacity], [0.3, 0.42 * opacity], [1, 0]),
      p: { power: 1.9 },
    });
  }

  // ---- 2. Standing rotating prismatic halo (`halo`): widens gently with each breath and settles back.
  if (soft) {
    fx.shape(glow, {
      name: 'halo', at: OPEN, size: (u) => R * (1.2 + 0.22 * sway * breathe(u)),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => (0.08 + 0.09 * breathe(u)) * opacity,
      p: { power: 2.2 },
      close: { size: closeIn, alpha: keys([0, 1], [0.72, 0]) },
    });
  }

  fx.shape(aegisHalo, {
    name: 'halo', at: OPEN, size: haloQuad,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.9 : 0,
    alpha: flat ? 1 : (u) => 0.88 + 0.12 * breathe(u),
    p: {
      radius: (u) => (0.72 + sway * 0.65 * breathe(u)) / ROOM,
      width: (u) => haloW * (0.94 + 0.14 * breathe(u)),
      stars: facets,
      spin,
      glow: soft ? 0.88 : 0,
      opacity,
      facet: 1,
    },
    close: flatClose,
  });

  // ---- 3. Twin orbiting prismatic light arcs (`prism`): sweeping ribbons hugging the halo's turning spectrum.
  const arcW = (0.056 + 0.04 * opacity) * (flat ? Math.sqrt(chunk) : 1);
  const arcSpan = calm ? 1.15 : 1.48;
  const phase0 = fx.rand.angle();
  for (const side of [0, 1] as const) {
    const offset = side * Math.PI + phase0;
    fx.ribbon({
      name: 'prism', at: OPEN,
      path: (s, u) => {
        const b = breathe(u);
        const rad = R * (0.98 + sway * 0.72 * b);
        const a = offset + u * spin * TAU + (s - 0.5) * arcSpan;
        return [Math.cos(a) * rad, Math.sin(a) * rad];
      },
      width: (u) => arcW * (0.88 + 0.24 * breathe(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: side === 0 ? ['secondary', 'primary', 'accent'] : ['accent', 'secondary', 'core'],
      alpha: flat ? 1 : (u) => (0.55 + 0.35 * opacity) * (0.85 + 0.15 * breathe(u)),
      glow: soft ? 0.92 : 0,
      segments: 16,
      close: flat
        ? { size: keys([0, 1], [0.42, 0.6], [0.54, 0]), alpha: keys([0, 1], [0.539, 1], [0.54, 0]) }
        : { size: keys([0, 1], [0.5, 0.5], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- 4. Gentle breathing shimmer ring (`shimmer`): widens out softly on each breath cycle and dissolves.
  const shimmerDur = PERIOD / pulses;
  const shimmerQuad = R * (1 + sway) * 1.28;
  const shimmerW = pix ? 0.14 : 0.08 * (flat ? Math.sqrt(chunk) : 1);
  if (flat) {
    fx.shape(solidRing, {
      name: 'shimmer', at: OPEN, dur: shimmerDur, size: shimmerQuad,
      color: 'secondary', color2: 'accent', glow: 0,
      p: {
        radius: ramp(0.58, 0.9, ease.out),
        width: keys([0, 0], [0.14, shimmerW * (0.72 + 0.28 * opacity)], [0.58, shimmerW * 0.68], [0.68, 0], [1, 0]),
      },
      close: { size: (e) => (closeIn(e) < 0.32 ? 0 : closeIn(e)) },
    });
  } else {
    fx.shape(ring, {
      name: 'shimmer', at: OPEN, dur: shimmerDur, size: shimmerQuad * 1.15,
      color: 'secondary', color2: 'accent', glow: 0.78,
      alpha: keys([0, 0], [0.18, 0.54 * opacity], [1, 0]),
      p: { radius: ramp(0.58 / 1.15, 0.92 / 1.15, ease.out), width: ramp(0.075 / 1.15, 0.02 / 1.15, ease.out), bloom: 0.7 },
      close: { size: closeIn, alpha: keys([0, 1], [0.65, 0]) },
    });
  }

  // ---- 5. Twinkling star-flash flares (`stars`): orbiting around the halo (longest life 1 s divides PERIOD = 2 s).
  const starRate = fx.p.sparkles * n;
  const starSize = pix ? [0.11, 0.17] as const : [0.13, 0.23] as const;
  if (starRate > 0) {
    fx.sprites({
      name: 'stars', sprite: 'flare', rate: starRate, life: [0.55, 1.0],
      from: { shape: 'ring', r: R * (0.95 + sway * 0.35) },
      speed: [0.12, 0.34], drag: 1.5,
      orbit: calm ? 0 : [omega * 0.9, omega * 1.45],
      size: starSize,
      sizeOver: flat
        ? keys([0, 0.35], [0.22, 1], [0.66, 0.65], [0.7, 0])
        : keys([0, 0.2], [0.22, 1], [0.72, 0.85], [1, 0]),
      rot: pix ? 0 : [0, 1.5],
      spin: calm || pix ? 0 : [-2.2, 2.2],
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.32),
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    // Opening sparkle pop when invulnerability activates.
    fx.sprites({
      name: 'stars', loop: false, sprite: 'flare', count: Math.max(3, Math.round(fx.p.sparkles * 0.45)) * n,
      emit: 0.08, life: [0.24, 0.38], from: { shape: 'ring', r: R * 0.55 },
      speed: calm ? [0.6, 1.2] : [1.2, 2.4], drag: 3.5,
      size: starSize,
      sizeOver: flat ? keys([0, 0.35], [0.25, 1], [0.7, 0.6], [0.73, 0]) : keys([0, 0.2], [0.25, 1], [1, 0]),
      rot: pix ? 0 : [0, 1.5],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    // Gentle expiry scatter when invulnerability ends.
    fx.sprites({
      name: 'stars', when: 'stop', sprite: 'flare', count: Math.max(3, Math.round(fx.p.sparkles * 0.5)) * n,
      emit: 0.1, life: [0.22, 0.32], from: { shape: 'ring', r: R * 0.9 },
      speed: calm ? [0.6, 1.1] : [1.1, 2.1], drag: 2.8,
      size: starSize,
      sizeOver: keys([0, 1], [0.65, 0.7], [0.85, 0]),
      rot: pix ? 0 : [0, 1.5],
      alphaOver: flat ? fade(0, 0) : fade(0.05, 0.4),
      color: ['core', 'accent', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Buoyant drifting shimmer motes (`motes`): rise gently off the halo (longest life 1 s divides PERIOD = 2 s).
  const moteRate = fx.p.motes * n;
  if (moteRate > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: moteRate, life: [0.65, 1.0],
      from: { shape: 'ring', r: R * 0.94 },
      dir: UP, spread: 1.3,
      speed: calm ? [0.3, 0.65] : [0.45, 1.05],
      drag: 0.75,
      gravity: -(calm ? 0.75 : 1.55),
      wobble: { amp: 0.08, freq: 1.4 },
      size: [0.062, 0.11],
      sizeOver: flat
        ? keys([0, 0.5], [0.18, 1], [0.66, 0.62], [0.7, 0])
        : keys([0, 0.3], [0.18, 1], [0.75, 0.72], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.36),
      color: ['core', 'secondary', 'accent'],
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 7. Breathing lantern light and sounds.
  fx.light({
    name: 'light', at: OPEN, color: 'primary',
    intensity: (u) => (0.65 + 0.3 * breathe(u)) * opacity,
    radius: R * 3.0,
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });
  fx.sound('sparkle', { volume: 0.5, pitch: 1.15 });
  fx.sound('shield', { loop: true, volume: 0.42, pitch: 1.25 });
  fx.sound('whoosh', { when: 'stop', volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'buff.invulnerable-star-flash',
  title: 'Invulnerable Star Flash',
  category: 'buff',
  kind: 'glow',
  objects: [],
  source: 'invulnerable-star-flash/aegis-halo-lantern',
  use: 'A character or lantern holds temporary invulnerability: play it centred on them and stop it when the protection expires.',
  find: {
    en: ['invulnerable', 'invincible', 'star power', 'aegis halo', 'lantern halo', 'rainbow aura', 'protection ring', 'shield glow', 'star flash'],
    zh: ['无敌', '无敌星', '圣盾光环', '彩虹光环', '护体星光', '提灯光环', '免疫状态'],
  },
  events: ['invincible'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.35,
  center: [0, 0.25],
  // At max params (ringRadius 2.2, sway 0.34) the outer shimmer quad reaches ~4.15 units and rising motes stay inside 4.5.
  extentMax: 4.6,
  elemental: true,
  params: {
    ringRadius: { default: 1.15, min: 0.6, max: 2.2, about: 'Radius of the glowing aegis halo around the carrier, in units.' },
    pulsePeriod: {
      default: 1, min: 1, max: 3,
      about: 'How many gentle widening breaths the halo makes per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    haloOpacity: { default: 0.9, min: 0.35, max: 1.0, about: 'Radiance and visual weight of the halo ring and soft aura, from faint (0.35) to full glow (1).' },
    spin: {
      default: 1, min: -2, max: 2,
      about: 'Whole turns the prismatic halo and light arcs make per 2 s loop; negative turns the other way, 0 holds still.',
    },
    starFacets: { default: 5, min: 3, max: 8, about: 'Number of bright star-glint facets seated around the halo; rounded to a whole number.' },
    sparkles: { default: 10, min: 0, max: 28, about: 'Twinkling star-flash flares orbiting around the halo per second; 0 for none.' },
    motes: { default: 12, min: 0, max: 32, about: 'Buoyant shimmer motes drifting upward from the halo per second; 0 for none.' },
    sway: { default: 0.14, min: 0.02, max: 0.34, about: 'How far the halo widens and settles with each breath, as a share of its radius.' },
  },
  variants: {
    solarHalo: {
      about: 'A broad rainbow ring shimmers slowly around the sun with a warm ripple of light inside it.',
      colors: ['#ff273f', '#08ecff', '#ffe005', '#fffbda'],
      speed: 0.5,
      glow: 1.2,
      params: { ringRadius: 1.5, haloOpacity: 1, pulsePeriod: 2, spin: 1, starFacets: 8, sparkles: 9, motes: 0, sway: 0.03 },
      parts: {
        halo: { size: 1.32 },
        prism: { colors: ['#ab48ff', '#247cff', '#42ff81', '#ff9d22'] },
        shimmer: { size: 0.42, colors: ['#ff8220', '#ffcd24', '#fff588'] },
        light: { colors: ['#ffbf36'] },
        stars: { size: 0.9 },
      },
    },
    rainbowRim: {
      about: 'Tiny rainbow flashes race around a narrow rim to mark a small pickup.',
      colors: ['#ff267a', '#00d8ff', '#ffe527', '#86ff42'],
      scale: 0.55,
      intensity: 1.6,
      speed: 1.5,
      params: { ringRadius: 1, starFacets: 7, spin: 2, sparkles: 18, motes: 0, sway: 0.04 },
      parts: { shimmer: { off: true }, prism: { off: true }, stars: { size: 1.15, colors: ['#ff38ce', '#51ff80', '#16efff', '#ffda28'] } },
    },
    searchPing: {
      about: 'A glowing cyan search ring flashes outward from a blue marker and fades between scans.',
      colors: ['#2459dc', '#009dcc', '#12daa9', '#eeffff'],
      glow: 1.5,
      params: { ringRadius: 1.25, pulsePeriod: 2, spin: 0, starFacets: 4, haloOpacity: 1, sway: 0.24, sparkles: 0, motes: 0 },
      parts: {
        halo: { size: 0.55, colors: ['#215cee', '#1353bf', '#27bffa'] },
        prism: { off: true },
        shimmer: { brightness: 1.35 },
      },
    },
    starPower: {
      about: 'Classic prismatic star invulnerability: vivid magenta-cyan-gold bands, dense twinkling flares and brisk spin.',
      colors: ['#ff4fd8', '#38e8ff', '#ffe44d', '#ffffff'],
      params: { spin: 2, starFacets: 6, sparkles: 22, motes: 20, sway: 0.22, haloOpacity: 1 },
    },
    lantern: {
      about: 'A warm brass courtyard lantern halo: gentle golden-amber shimmer widening softly with sparse sparkles.',
      colors: ['#ffc857', '#e07a2f', '#fff0b3', '#fffdf2'],
      params: { ringRadius: 0.95, haloOpacity: 0.72, sparkles: 4, motes: 10, sway: 0.24, starFacets: 4 },
      speed: 0.75,
    },
    aegis: {
      about: 'A broad celestial ward: a wide sapphire-and-silver halo with eight star facets and a strong outward breath.',
      colors: ['#56a8ff', '#4840d4', '#b8f5ff', '#ffffff'],
      params: { ringRadius: 1.7, starFacets: 8, pulsePeriod: 2, sway: 0.28, sparkles: 16, motes: 18 },
    },
    whisper: {
      about: 'A subtle, low-contrast protective ring for crowded scenes: translucent halo with no outer shimmer ripple.',
      params: { ringRadius: 0.9, haloOpacity: 0.45, sparkles: 4, motes: 6, sway: 0.08 },
      parts: { shimmer: { off: true } },
      scale: 0.85,
    },
    divine: {
      about: 'A grand sanctuary glow: huge emerald-gold halo turning slowly in reverse with abundant rising motes.',
      colors: ['#68ff9e', '#27b89c', '#ffe96b', '#f7fff8'],
      params: { ringRadius: 1.9, spin: -1, starFacets: 7, sparkles: 18, motes: 28, pulsePeriod: 2, sway: 0.26 },
      speed: 0.85,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
