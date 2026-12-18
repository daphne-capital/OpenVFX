import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { filmFrame, scratchRails } from '../../shapes/screen-film-scratch-lines.ts';

type Params =
  | 'scratchCount'
  | 'scratchWidth'
  | 'fadeSpeed'
  | 'glint'
  | 'drift'
  | 'dustRate'
  | 'vignette'
  | 'frameScale';

const DOWN = -Math.PI / 2;
// Two seconds: exact whole number of frames in stepped themes (30 at 15 fps, 24 at 12 fps) and divisible by 1 s
// dust speck lives, so the looping film reel repeats seamlessly.
const PERIOD = 2;
const RELEASE = 0.55;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.scratchCount);
  const wScale = fx.p.scratchWidth;
  const fadeSpd = fx.p.fadeSpeed;
  const glintAmt = fx.p.glint;
  const driftAmt = calm ? 0 : fx.p.drift;
  const dustAmt = fx.p.dustRate;
  const vigAmt = fx.p.vignette;
  const scale = fx.p.frameScale;

  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const half = 3.96 * scale;
  const playSeed = fx.rand.next();
  const leadShift = 0.14 * Math.sin(playSeed * TAU);
  const leadX = (-0.18 + leadShift) * half;
  const secondX = (-0.05 + leadShift) * half;

  // ---- 1. Whole-screen dim vintage cinema frame vignette ----
  if (vigAmt > 0) {
    fx.post(filmFrame, {
      name: 'frame', anchored: true,
      color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: flat ? 0.54 : 0.74,
      p: { strength: vigAmt, grain: calm ? 0.08 : 0.22 },
      close: { alpha: keys([0, 1], [0.65, 0]) },
    });
  }

  // ---- 2. Staggered vertical silver scratch rails dropping straight from top to bottom ----
  const railW = (0.0125 * wScale) * Math.sqrt(chunk);
  fx.shape(scratchRails, {
    name: 'rails', size: [half, half],
    color: 'primary', color2: 'core', color3: 'accent',
    glow: soft ? 0.85 : 0.1,
    alpha: flat ? 1 : 0.94,
    p: {
      count,
      width: railW,
      fadeSpeed: fadeSpd,
      drift: driftAmt,
      glint: glintAmt,
      seed: playSeed,
    },
    close: {
      size: flat ? keys([0, 1], [0.5, 0]) : 1,
      alpha: keys([0, 1], [0.55, 0]),
      p: { width: keys([0, 1], [0.5, 0]) },
    },
  });

  // ---- 3. Bright metallic glint streaks locked onto the lead and companion rails on staggered beats ----
  const railSpecs = count >= 2
    ? [
      { x: leadX, offset: 0.76, widthMul: 1.0, idx: 0 },
      { x: secondX, offset: 0.04, widthMul: 0.86, idx: 1 },
    ]
    : [{ x: leadX, offset: 0.76, widthMul: 1.0, idx: 0 }];

  const ribBaseW = (0.044 + 0.034 * glintAmt) * Math.sqrt(wScale) * Math.sqrt(chunk);
  const holdFrac = clamp01(0.92 - 0.17 * (fadeSpd - 0.4));

  for (const rail of railSpecs) {
    const xBase = rail.x;
    const off = rail.offset;
    const wMul = rail.widthMul;
    const rIdx = rail.idx;
    fx.ribbon({
      name: 'glints',
      path: (s, u) => {
        const yNorm = 0.9 - 1.8 * s;
        // Exact match to scratchRails horizontal weave so the glint rides cleanly along the scratch line.
        const weave = (driftAmt * 0.024 * Math.sin(u * TAU * 2 + rIdx * 1.7 + playSeed * TAU)
          + driftAmt * 0.0012 * Math.sin(yNorm * 10 + rIdx * 3.1 + playSeed * TAU)) * half;
        return [xBase + weave, half * yNorm];
      },
      head: (u) => {
        const t = (u + 1 - off) % 1;
        return ease.outCubic(clamp01(t / 0.24));
      },
      tail: (u) => {
        const t = (u + 1 - off) % 1;
        if (t < 0.16) return 0;
        return ease.in(clamp01((t - 0.16) / Math.max(0.28, holdFrac - 0.16)));
      },
      width: (u) => {
        const t = (u + 1 - off) % 1;
        const env = keys([0, 0.2], [0.08, 1], [holdFrac * 0.65, 0.72], [holdFrac, 0])(t);
        return ribBaseW * wMul * env;
      },
      taper: (s) => Math.sin(s * Math.PI),
      color: rIdx === 0 ? ['core', 'primary', 'accent'] : ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.88,
      glow: soft ? 0.95 : 0.1,
      segments: 18,
      close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) },
    });
  }

  // ---- 4. Projector gate dust specks & stray emulsion flecks drifting downward under real gravity ----
  if (dustAmt > 0) {
    const shrinkOut = { size: keys([0, 1], [0.36, 0]) };
    fx.sprites({
      name: 'specks', sprite: 'mote', rate: dustAmt * 0.72 * n, life: [0.5, 1],
      from: { shape: 'box', w: half * 1.75, h: half * 1.5, at: [0, 0.15 * half] },
      dir: DOWN, spread: 0.6, speed: [0.18, 0.55], gravity: 1.5, drag: 1.2,
      wobble: { amp: calm ? 0.03 : 0.1, freq: 1.8 },
      size: [0.055 * Math.sqrt(scale), 0.1 * Math.sqrt(scale)],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.75], [1, 0]) : bump(0.35),
      alpha: flat ? 0.95 : 0.74,
      alphaOver: pix ? undefined : fade(0.15, 0.35),
      color: ['secondary', 'primary', 'accent'], glow: soft ? 0.65 : 0,
      close: shrinkOut,
    });
    // Fine blinking emulsion dust glints catching the projector beam along the frame.
    fx.sprites({
      name: 'specks', sprite: 'spark', rate: dustAmt * 0.28 * n, life: [0.25, 0.5],
      from: { shape: 'box', w: half * 1.65, h: half * 1.45, at: [0, 0.1 * half] },
      dir: DOWN, spread: 0.35, speed: [0.35, 0.9], gravity: 1.8, drag: 1.0,
      size: [0.05 * Math.sqrt(scale), 0.08 * Math.sqrt(scale)],
      aspect: [2.2, 3.8],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.7], [1, 0]) : bump(0.3),
      alpha: flat ? 0.95 : 0.82,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: ['core', 'accent', 'primary'], glow: soft ? 0.85 : 0,
      close: shrinkOut,
    });
  }

  // ---- 5. Subtle warm projector beam light ----
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => (0.35 + 0.12 * Math.sin(u * TAU)) * Math.max(0.4, glintAmt * 0.65),
    radius: half * 1.4,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- Subtle mechanical reel atmosphere sound ----
  fx.sound('rain', { loop: true, pitch: 1.85, volume: 0.22 });
  fx.sound('sweep', { when: 'stop', pitch: 0.9, volume: 0.28 });
}

export default defineEffect({
  id: 'screen.film-scratch-lines',
  title: 'Film Scratch Lines',
  category: 'screen',
  objects: ['frame', 'rails'],
  source: 'film-scratch-lines/silver-scratch-rail-drop',
  use: 'An archival film-reel overlay: staggered vertical silver scratch lines drop straight down a dim frame with drifting gate dust until stopped.',
  find: {
    en: ['film scratches', 'old film', 'vintage reel', 'projector scratches', 'cinema overlay', 'grain scratches', 'silver lines', 'film grain'],
    zh: ['胶片划痕', '老电影', '复古胶片', '放映机噪点', '银幕划痕'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 4,
  extentMax: 6.1,
  elemental: true,
  params: {
    scratchCount: { default: 4, min: 1, max: 8, about: 'Number of vertical scratch rails dropping across the frame; rounded to a whole number.' },
    scratchWidth: { default: 1, min: 0.45, max: 2.4, about: 'Thickness of the vertical silver scratch hairlines: 0.45 fine hairlines, 2.4 bold emulsion gouges.' },
    fadeSpeed: { default: 1, min: 0.4, max: 2.2, about: 'How quickly each scratch rail fades after reaching the bottom of the frame.' },
    glint: { default: 1, min: 0.25, max: 2, about: 'Brightness and length of the metallic glint streaks sliding down the lead scratch rails.' },
    drift: { default: 0.6, min: 0, max: 1.8, about: 'Subtle horizontal film-weave sway of the scratch rails as the reel moves; 0 holds them dead straight.' },
    dustRate: { default: 14, min: 0, max: 36, about: 'Projector gate dust specks drifting down across the frame per second; 0 for none.' },
    vignette: { default: 0.75, min: 0, max: 1.6, about: 'Strength of the dim cinema frame border and edge vignette around the picture; 0 for none.' },
    frameScale: { default: 1, min: 0.78, max: 1.5, about: 'Reach of the scratch frame and dust field in effect units; 1 spans the full preview.' },
  },
  variants: {
    silverNitrate: {
      about: 'A classic monochrome silver-nitrate reel with cool silver-white rails, crisp dust and a deep gate vignette.',
      colors: ['#d9e4f2', '#3a4659', '#ffffff'],
      params: { scratchCount: 5, vignette: 1.35, dustRate: 22 },
    },
    sepia: {
      about: 'A warm archival sepia print with amber-gold scratches, gentle weave and soft falling dust.',
      colors: ['#e8b96b', '#6b4423', '#fff1c9'],
      params: { scratchWidth: 1.4, fadeSpeed: 0.7, drift: 1.1, vignette: 1.1 },
    },
    damaged: {
      about: 'A heavily worn grindhouse reel with eight thick gouged scratches, bright glints and dense gate dust.',
      params: { scratchCount: 8, scratchWidth: 2.0, glint: 1.7, dustRate: 32, drift: 1.5 },
      speed: 1.25,
    },
    subtle: {
      about: 'A clean archival print with two fine hairlines dropping calmly, no vignette and minimal dust.',
      params: { scratchCount: 2, scratchWidth: 0.55, fadeSpeed: 1.5, dustRate: 4, vignette: 0 },
      parts: { frame: { off: true } },
      volume: 0.4,
    },
    crimsonReel: {
      about: 'A stylized thriller print bathed in crimson and pale rose scratches with slow lingering rails.',
      colors: ['#ff4d6d', '#4a0d1c', '#ffd6e0'],
      params: { scratchCount: 4, fadeSpeed: 0.5, glint: 1.5, vignette: 1.25 },
      speed: 0.8,
    },
    moonlitScratch: {
      about: 'A glint of blue-white moonlight slides down a single pale scratch.',
      colors: ['#accdff', '#172746', '#e4f4ff'],
      params: {
        scratchCount: 1, scratchWidth: 1.45, fadeSpeed: 0.6, glint: 1.8,
        drift: 0, dustRate: 0, vignette: 0.85, frameScale: 0.8,
      },
      glow: 1.3,
      speed: 0.65,
      volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
