import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { nebulaCloud } from '../../shapes/nebula.ts';

type Params = 'density' | 'driftSpeed' | 'starCount' | 'span' | 'dust' | 'swell' | 'turbulence' | 'stardust';

/** 12 s loop as specified: a whole number of drawings at both 15 fps (180) and 12 fps (144). */
const PERIOD = 12;
/** Gentle fade / cloud evaporation when the game stops the backdrop. */
const RELEASE = 1.2;
/** Default half-width and half-height of the nebula backdrop, in units. */
const HALF_W = 4.95;
const HALF_H = 4.75;
/** Diagonal tilt of the sweeping cosmic gas band, in radians (~18 degrees). */
const BAND_TILT = 0.32;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const w = HALF_W * fx.p.span;
  const h = HALF_H * fx.p.span;
  // Translucent gas can grow fainter. Flat gas instead narrows around its
  // filament, retaining a visible streak when the view has no stars or dust.
  const density = fx.p.density;
  const dens = (fx.look.solid > 0 && density < 1 ? density ** 0.52 : density) * (0.9 + 0.1 * k);
  // Whole periodic drift cycles per 12 s loop so the loop wraps with zero seam.
  const drift = calm ? 0 : Math.round(fx.p.driftSpeed);
  const driftDir = drift < 0 ? Math.PI + BAND_TILT : BAND_TILT;
  const driftMag = Math.abs(drift);
  const warp = fx.p.turbulence;
  const swell = calm ? fx.p.swell * 0.25 : fx.p.swell;
  const dust = fx.p.dust;
  // Flat themes (toon, pixel) have no see-through paint: keep clouds solid, glow 0, and erode on close.
  const flat = fx.look.solid > 0;
  // Per-play pattern offset (fixed across loop periods so periods never jump, yet every seed is unique).
  const seedShift = fx.rand.next() * 4;
  const tilt = BAND_TILT + (fx.rand.next() - 0.5) * 0.2;

  // Cloud endings: soft themes fade smoothly; flat themes erode via density then collapse quad size to 0.
  const cloudClose = flat
    ? { p: { density: keys([0, 1], [0.68, 0], [1, 0]) }, size: keys([0, 1], [0.68, 0.35], [0.76, 0], [1, 0]) }
    : { alpha: keys([0, 1], [0.85, 0], [1, 0]), size: keys([0, 1], [0.9, 1.05], [1, 0]) };
  const starClose = { size: keys([0, 1], [0.32, 0]) };

  // ---- Back layer: small stars twinkling behind the nebula (longest life 2 s divides the 12 s period).
  // Drag keeps stars gently bounded inside extent even under strong elemental lift (fire/earth).
  const starRate = fx.p.starCount * fx.intensity;
  const starSpeed: readonly [number, number] = calm || driftMag === 0 ? [0, 0] : [0.06 * driftMag, 0.14 * driftMag];
  const twinkleSize = flat
    ? keys([0, 0], [0.14, 0.9], [0.38, 0.6], [0.62, 1], [0.84, 0.65], [1, 0])
    : keys([0, 0.15], [0.18, 0.92], [0.45, 0.58], [0.68, 1], [0.88, 0.62], [1, 0.1]);
  const starAlpha = flat ? 1 : fade(0.2, 0.24);

  if (starRate > 0) {
    // Distant starlight pinpoints scattered across deep space behind the nebula.
    fx.sprites({
      name: 'stars', sprite: 'mote', rate: starRate * 0.64, life: [1.4, 2],
      from: { shape: 'box', w: w * 1.72, h: h * 1.62 }, dir: driftDir, spread: 0.15, speed: starSpeed, drag: 3.8,
      size: [0.055, 0.095], sizeOver: twinkleSize, alphaOver: starAlpha,
      color: ['core', 'primary', 'core'], glow: flat ? 0 : 1, close: starClose,
    });
    // Brighter four-point twinkling stars shining through the cosmic voids.
    fx.sprites({
      name: 'stars', sprite: 'flare', rate: starRate * 0.36, life: [1.3, 2],
      from: { shape: 'box', w: w * 1.66, h: h * 1.56 }, dir: driftDir, spread: 0.15, speed: starSpeed, drag: 3.8,
      size: [0.12, 0.24], sizeOver: twinkleSize, rot: [0, Math.PI / 4], alphaOver: starAlpha,
      color: ['core', 'accent', 'core'], glow: flat ? 0 : 1, close: starClose,
    });
  }

  // ---- Gas layer 1 (far): broad, slow deep-space cloud band in secondary & primary roles.
  const farDrift = drift === 0 ? 0 : drift > 0 ? Math.max(1, Math.round(drift * 0.6)) : Math.min(-1, Math.round(drift * 0.6));
  fx.shape(nebulaCloud, {
    name: 'deepCloud', size: [w, h], color: 'secondary', color2: 'primary', color3: 'dark',
    glow: flat ? 0 : 0.26, alpha: 1,
    p: {
      density: dens * (flat ? 1.04 : 1.06), drift: farDrift, warp: warp * 0.9, dust: dust * 0.55,
      swell: swell * 0.55, pulse: 1, shift: seedShift, tilt, zoom: 0.9,
      cutoff: flat ? 0.27 : 0.25, softAlpha: 0.62, kind: 0,
    },
    close: cloudClose,
  });

  // ---- Gas layer 2 (mid): sweeping glowing primary gas filaments drifting across the view.
  fx.shape(nebulaCloud, {
    name: 'gasCloud', size: [w * 0.96, h * 0.95], color: 'primary', color2: 'accent', color3: 'dark',
    glow: flat ? 0 : 0.48, alpha: 1,
    p: {
      density: dens * (flat ? 0.98 : 1.02), drift, warp: warp * 1.08, dust: dust * 0.72,
      swell: swell * 0.8, pulse: 1, shift: seedShift + 1.65, tilt: tilt - 0.26, zoom: 1.05,
      cutoff: flat ? 0.35 : 0.32, softAlpha: 0.56, kind: 0,
    },
    close: cloudClose,
  });

  // ---- Darker dust lanes winding through the nebula (glow 0 so they carve dark rifts through the gas).
  if (dust > 0) {
    fx.shape(nebulaCloud, {
      name: 'dustLanes', size: [w * 0.94, h * 0.92], color: 'dark', color2: 'secondary', color3: 'dark',
      glow: 0, alpha: 1,
      p: {
        density: dens * (0.74 + 0.34 * dust), drift, warp: warp * 1.22, dust: 1.46 * dust ** 0.56,
        swell: 0, pulse: 1, shift: seedShift + 0.85, tilt: tilt + 0.1, zoom: 1.18,
        cutoff: flat ? 0.42 : 0.35, softAlpha: 0.62, kind: 1,
      },
      close: cloudClose,
    });
  }

  // ---- Gas layer 3 (near): brightest emission patches in accent & core roles that swell and fade slowly.
  const nearDrift = drift === 0 ? 0 : drift > 0 ? drift + (drift < 3 ? 1 : 0) : drift - (drift > -2 ? 1 : 0);
  fx.shape(nebulaCloud, {
    name: 'brightPatches', size: [w * 0.92, h * 0.9], color: 'accent', color2: 'core', color3: 'primary',
    glow: flat ? 0 : 0.78, alpha: 1,
    p: {
      density: dens * (flat ? 1.05 : 0.98), drift: nearDrift, warp: warp * 1.15, dust: dust * 0.32,
      swell, pulse: 2, shift: seedShift + 2.85, tilt: tilt + 0.24, zoom: 1.16,
      cutoff: flat ? 0.38 : 0.38, softAlpha: 0.56, kind: 2,
    },
    close: cloudClose,
  });

  // ---- Foreground drifting cosmic dust motes (slow drift across the view, life 2 s divides 12 s).
  const dustRate = fx.p.stardust * fx.intensity;
  if (dustRate > 0) {
    fx.sprites({
      name: 'stardust', sprite: 'mote', rate: dustRate, life: [1.4, 2],
      from: { shape: 'box', w: w * 1.56, h: h * 1.48 }, dir: driftDir, spread: 0.35,
      speed: calm || driftMag === 0 ? [0.05, 0.12] : [0.3 * driftMag, 0.65 * driftMag], drag: 3.2,
      wobble: calm ? undefined : { amp: 0.08, freq: 0.4 },
      size: [0.055, 0.1],
      sizeOver: flat ? keys([0, 0], [0.18, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.2], [0.2, 1], [0.8, 0.8], [1, 0.1]),
      alphaOver: flat ? 1 : fade(0.22, 0.3),
      color: ['accent', 'primary', 'secondary'], glow: flat ? 0 : 0.85, close: starClose,
    });
  }

  // ---- Ambient deep-space glow light breathing slowly with the brightest patches.
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => 0.45 + 0.2 * Math.min(1.5, swell) * (0.5 + 0.5 * Math.sin(u * TAU * 2)),
    radius: w * 1.8,
    close: { alpha: keys([0, 1], [0.85, 0], [1, 0]) },
  });

  // Subtle deep cosmic drone while open, with a quiet shimmer as it closes.
  fx.sound('portal', { loop: true, pitch: 0.55, volume: 0.35 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.72, volume: 0.28 });
}

export default defineEffect({
  id: 'cosmic.nebula',
  title: 'Nebula',
  category: 'cosmic',
  use: 'A glowing deep-space nebula backdrop: play it centred behind a space scene and stop it when leaving the sector.',
  find: {
    en: ['nebula', 'space nebula', 'cosmic cloud', 'interstellar gas', 'space backdrop', 'starfield', 'galaxy cloud', 'dust veil'],
    zh: ['星云', '太空星云', '宇宙星云', '星空背景', '星际气体', '星尘'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 5,
  extentMax: 8,
  elemental: true,
  params: {
    density: { default: 1, min: 0.35, max: 1.8, about: 'How thick and full the glowing gas clouds are: 0.35 is a wispy veil, 1.8 a rich, dense nebula.' },
    driftSpeed: {
      default: 1, min: -2, max: 3,
      about: 'Cloud drift cycles across the view per 12 s loop; negative drifts left, 0 holds still. Rounded to a whole number so the loop has no jump.',
    },
    starCount: { default: 32, min: 0, max: 60, about: 'Twinkling stars visible behind the nebula per second of stream; 0 for none.' },
    span: { default: 1, min: 0.5, max: 1.6, about: 'Size of the nebula field, as a share of its usual width and height.' },
    dust: { default: 1, min: 0, max: 2, about: 'Strength of the darker dust lanes winding through the gas; 0 for none.' },
    swell: { default: 1, min: 0, max: 2, about: 'How strongly the brightest gas patches swell and fade over the 12 s loop; 0 holds them steady.' },
    turbulence: { default: 1, min: 0.3, max: 2.2, about: 'How tightly the gas filaments curl and fold: 0.3 is smooth sweeping bands, 2.2 intricate knotted clouds.' },
    stardust: { default: 14, min: 0, max: 40, about: 'Drifting foreground cosmic dust motes per second; 0 for none.' },
  },
  variants: {
    carina: {
      about: 'A warm golden-amber and teal star-forming nursery with dense curling filaments and abundant twinkling stars.',
      colors: ['#ff9d3b', '#1b6b8a', '#ffe680'],
      params: { density: 1.35, turbulence: 1.6, starCount: 48, swell: 1.5 },
    },
    horsehead: {
      about: 'A brooding crimson emission cloud carved by heavy dark dust lanes and a calm, steady glow.',
      colors: ['#e63956', '#5e112e', '#ff94b2'],
      params: { dust: 1.85, density: 1.25, swell: 0.4, starCount: 20 },
    },
    emeraldVeil: {
      about: 'A delicate, wispy emerald-cyan gas veil with fine curling wisps, no dust lanes and faster drift.',
      colors: ['#22e5a8', '#0e5a78', '#b8ffef'],
      params: { density: 0.65, turbulence: 1.8, driftSpeed: 2, dust: 0, stardust: 26 },
    },
    voidRift: {
      about: 'A shadowy violet rift in deep space: thick dark dust lanes, sparse stars and slow reverse drift.',
      colors: ['#7b3fe4', '#23104d', '#c49bff'],
      params: { density: 0.9, dust: 1.9, starCount: 12, stardust: 6, driftSpeed: -1 },
    },
    starNursery: {
      about: 'A broad, luminous celestial backdrop packed with twinkling stars, drifting stardust and strongly pulsing clouds.',
      colors: ['#4da6ff', '#7a35e8', '#ffd966'],
      params: { span: 1.45, starCount: 54, stardust: 34, swell: 1.8, density: 1.2 },
    },
  },
  source: 'bullet-hell/nebula-dust-veil',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
