import { bump, clamp01, defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { canopyBeadStreaks, canopyGlassPane } from '../../shapes/water-windscreen-rain-streaks.ts';

type Params =
  | 'beadCount'
  | 'slideSpeed'
  | 'glintRate'
  | 'canopyScale'
  | 'trailWidth'
  | 'beadSize'
  | 'jerkiness'
  | 'dropRate';

const ASPECT = 1.48;
const OPEN = 0.2;

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.canopyScale;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const beads = Math.round(fx.p.beadCount);
  const slideSpeed = fx.p.slideSpeed;
  const trailWidth = fx.p.trailWidth;
  const beadSize = fx.p.beadSize;
  const jerkiness = calm ? 0.15 : fx.p.jerkiness;
  const big = S / 1.25;

  const halfH = 1.08 * S * k;
  const halfW = halfH * ASPECT;
  const phase = fx.rand.next();

  const closeFrame = flat
    ? { size: keys([0, 1], [0.36, 0]) }
    : { size: keys([0, 1], [0.55, 0.94]), alpha: keys([0, 1], [0.5, 0]) };

  const closeBeads = flat
    ? { size: keys([0, 1], [0.34, 0]) }
    : { size: keys([0, 1], [0.55, 0.94]), alpha: keys([0, 1], [0.46, 0]) };

  const frameP = {
    aspect: ASPECT,
    tint: 0.62,
    solid: flat ? 1 : 0,
    chunk,
    wetness: 0.72 + 0.28 * clamp01((fx.p.beadCount - 3) / 7),
  };

  const beadP = {
    beads,
    speed: calm ? 0.35 * slideSpeed : slideSpeed,
    trailW: trailWidth,
    beadSize,
    jerk: jerkiness,
    solid: flat ? 1 : 0,
    chunk,
    phase,
  };

  // 1. Curved aircraft cockpit windscreen frame & rain-washed glass pane (solid opening in flat themes).
  if (flat) {
    const grow = (u: number): number => 0.16 + 0.84 * ease.outCubic(u);
    fx.shape(canopyGlassPane, {
      name: 'canopyFrame',
      loop: false,
      dur: OPEN,
      size: [(u) => halfW * grow(u), (u) => halfH * grow(u)],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: 0.12,
      close: closeFrame,
      p: frameP,
    });
  }
  fx.shape(canopyGlassPane, {
    name: 'canopyFrame',
    at: flat ? OPEN : 0,
    size: [halfW, halfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.12 : 0.42,
    close: closeFrame,
    p: frameP,
  });
  fx.light({
    name: 'canopyFrame',
    color: 'primary',
    intensity: 0.72,
    radius: S * 2.2,
    close: { alpha: keys([0, 1], [0.5, 0]) },
  });

  // 2. Gathering, jerking, pairwise-merging raindrop beads and their thin wet trails on the canopy glass.
  fx.shape(canopyBeadStreaks, {
    name: 'beadTrails',
    at: flat ? OPEN : 0,
    size: [halfW, halfH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0.22 : 0.86,
    close: closeBeads,
    p: beadP,
  });

  // 3. Three gleaming merged wet-channel ribbons accelerating smoothly down the lower canopy.
  const ribbonBaseW = (flat ? 0.088 : 0.072) * trailWidth * Math.sqrt(big) * k;
  const cycles = calm ? 1 : slideSpeed >= 1.55 ? 2 : 1;
  for (let i = 0; i < 3; i += 1) {
    const laneX = (-0.56 + i * 0.56 + (fx.rand.next() - 0.5) * 0.12) * halfH;
    const off = (phase + i * 0.33) % 1;
    const topY = (0.52 - 0.14 * (laneX / halfH) * (laneX / halfH)) * halfH;
    const botY = (-0.54 - 0.05 * (laneX / halfH) * (laneX / halfH)) * halfH;
    const wobbleAmp = (calm ? 0.015 : 0.045 * clamp01(jerkiness * 0.65)) * halfH;
    fx.ribbon({
      name: 'mergeStreaks',
      at: flat ? OPEN : 0,
      segments: 18,
      path: (s, u) => {
        const cyc = (u * cycles + off) % 1;
        // Converging upper track bends slightly into a fast accelerated merged run below mid-glass.
        const mergeShift = (1 - s) * (1 - s) * (i === 1 ? 0.05 : i === 0 ? -0.07 : 0.07) * halfH;
        const jitter = Math.sin(s * TAU * 2.0 + cyc * TAU) * wobbleAmp * (1 - 0.5 * s);
        const y = topY + (botY - topY) * s;
        return [laneX + mergeShift + jitter, y];
      },
      head: (u) => {
        const cyc = (u * cycles + off) % 1;
        const j = calm ? 0 : 0.03 * jerkiness * Math.sin(cyc * TAU * 3);
        return clamp01(ease.in(clamp01(cyc / 0.82)) + j);
      },
      tail: (u) => {
        const cyc = (u * cycles + off) % 1;
        return ease.out(clamp01((cyc - 0.24) / 0.72));
      },
      width: (u) => {
        const cyc = (u * cycles + off) % 1;
        return ribbonBaseW * (0.75 + 0.35 * clamp01(slideSpeed * 0.6)) * keys([0, 0], [0.12, 1], [0.78, 0.85], [0.96, 0])(cyc);
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.65 * (0.65 + 0.55 * s),
      color: i === 1 ? ['accent', 'accent', 'core'] : ['accent', 'primary', 'core'],
      alpha: flat ? 1 : 0.86,
      glow: flat ? 0.22 : 0.88,
      close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.44, 0]) },
    });
  }

  // 4. Fresh raindrops striking the top canopy brow and sliding down under real downward gravity.
  if (fx.p.dropRate >= 0.5) {
    fx.sprites({
      name: 'rainDrops',
      sprite: 'drop',
      rate: fx.p.dropRate * fx.intensity,
      // Max life 0.5 divides duration 2 cleanly so the loop closes with zero jump.
      life: [0.25, 0.5],
      from: { shape: 'line', from: [-0.74 * halfH, 0.54 * halfH], to: [0.74 * halfH, 0.54 * halfH] },
      dir: -Math.PI * 0.5,
      spread: 0.32,
      speed: [0.45 * big * (0.6 + 0.4 * slideSpeed), 1.15 * big * (0.6 + 0.4 * slideSpeed)],
      gravity: 3.4 + 1.5 * slideSpeed,
      drag: 1.2,
      size: [0.055 * big * beadSize, 0.095 * big * beadSize],
      aspect: pixel ? [1.2, 1.8] : [1.5, 2.6],
      sizeOver: fall(0.35),
      alphaOver: flat ? undefined : fall(0.42),
      color: ['primary', 'accent', 'core'],
      glow: flat ? 0.25 : 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
    // Ending windscreen flush: a brisk clear spray of drops when stop() is called (ends before mid-release).
    fx.sprites({
      name: 'rainDrops',
      when: 'stop',
      sprite: 'drop',
      count: Math.max(4, Math.round(fx.p.dropRate * 0.45)) * k,
      life: flat ? [0.1, 0.2] : [0.14, 0.28],
      from: { shape: 'line', from: [-0.78 * halfH, 0.2 * halfH], to: [0.78 * halfH, 0.2 * halfH] },
      dir: -0.35,
      spread: 0.85,
      speed: [0.8 * big, 1.8 * big],
      gravity: 4.2,
      drag: 2.2,
      size: [0.055 * big, 0.09 * big],
      aspect: pixel ? [1.1, 1.6] : [1.4, 2.2],
      sizeOver: fall(0.28),
      alphaOver: flat ? undefined : fall(0.38),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.25 : 0.85,
    });
  }

  // 5. Refracted light glints winking along the wet canopy beads (controlled by glintRate).
  if (fx.p.glintRate >= 0.5) {
    fx.sprites({
      name: 'beadGlints',
      sprite: 'flare',
      rate: fx.p.glintRate * fx.intensity,
      // Max life 0.5 divides duration 2 cleanly.
      life: [0.22, 0.5],
      from: { shape: 'box', w: 1.48 * halfH, h: 0.96 * halfH },
      dir: -Math.PI * 0.5,
      spread: 0.3,
      speed: [0.18 * big * slideSpeed, 0.48 * big * slideSpeed],
      gravity: 1.6 * slideSpeed,
      drag: 2.0,
      size: [0.075 * big * (0.75 + 0.25 * beadSize), 0.145 * big * (0.75 + 0.25 * beadSize)],
      spin: calm || pixel ? 0 : [-3.5, 3.5],
      sizeOver: bump(0.38),
      alphaOver: flat ? undefined : bump(0.38),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.3 : 1,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // Steady canopy rain audio & gentle stop-sweep sound.
  fx.sound('rain', { loop: true, pitch: 0.92 + 0.16 * clamp01((slideSpeed - 0.45) / 1.75), volume: 0.45 });
  fx.sound('sweep', { when: 'stop', pitch: 1.08, volume: 0.38 });
  if (!calm) {
    fx.feel({ shake: 0.025, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'water.windscreen-rain-streaks',
  title: 'Windscreen Rain Streaks',
  category: 'water',
  kind: 'drops',
  objects: ['canopyFrame'],
  use: 'Raindrops gather along the top bow of a cockpit canopy, slide down in short jerks leaving thin wet trails, and merge pairwise into faster gleaming streaks.',
  find: {
    en: [
      'windscreen rain streaks',
      'cockpit canopy rain',
      'raindrop beads',
      'merging water trails',
      'windshield rain',
      'glass rain streaks',
      'canopy bead race',
    ],
    zh: ['挡风玻璃雨痕', '座舱盖雨滴', '水珠滑落', '雨滴汇聚', '玻璃水痕', '雨夜座舱'],
  },
  events: ['weather.rain'],
  timing: 'sustained',
  duration: 2,
  release: 0.5,
  attack: 0.2,
  extent: 2.35,
  // At max canopyScale (1.72), slideSpeed (2.2), beadSize (1.75), canopy frame, streaks & drops stay inside 3.4 units.
  extentMax: 3.4,
  elemental: true,
  source: 'windscreen-rain-streaks/canopy-bead-race',
  params: {
    beadCount: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of raindrop bead tracks gathering and racing down the cockpit canopy.',
    },
    slideSpeed: {
      default: 1,
      min: 0.45,
      max: 2.2,
      about: 'How fast the beads slide, merge and accelerate down the canopy glass.',
    },
    glintRate: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Refracted light glints winking along the wet beads per second; 0 for none.',
    },
    canopyScale: {
      default: 1.25,
      min: 0.72,
      max: 1.72,
      about: 'Scale of the cockpit windscreen canopy frame in units.',
    },
    trailWidth: {
      default: 1,
      min: 0.5,
      max: 1.85,
      about: 'Thickness of the wet streaks and merged rain channels across the glass.',
    },
    beadSize: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'Size of the water beads gathering and merging along the canopy.',
    },
    jerkiness: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'Strength of the stick-slip jerks as beads pause and surge down the glass.',
    },
    dropRate: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Fresh raindrops striking and running down the canopy per second; 0 for none.',
    },
  },
  variants: {
    nightApproach: {
      about: 'Dark rainy cockpit glass streaked with amber-cyan runway reflections and rapid twinkling glints.',
      colors: ['#56d4ff', '#1c345c', '#ffb84d', '#fff8e6'],
      params: { beadCount: 8, glintRate: 22, slideSpeed: 1.45, trailWidth: 1.3 },
    },
    stormSquall: {
      about: 'Heavy downpour hammering a wide canopy with thick fast-merging channels and dense falling drops.',
      colors: ['#7aa6ff', '#273866', '#b8f2ff', '#ffffff'],
      params: {
        canopyScale: 1.52,
        beadCount: 10,
        slideSpeed: 2.0,
        trailWidth: 1.65,
        beadSize: 1.4,
        dropRate: 28,
      },
      speed: 1.2,
    },
    dawnDrizzle: {
      about: 'Gentle rose-gold morning drizzle with slow-creeping beads, delicate trails and sparse drops.',
      colors: ['#ff9c78', '#5e3c6b', '#ffd875', '#fff5eb'],
      params: { beadCount: 4, slideSpeed: 0.55, trailWidth: 0.7, jerkiness: 1.7, dropRate: 6, glintRate: 8 },
      speed: 0.85,
    },
    dryRun: {
      about: 'Sleek tinted canopy with slow lone bead trails and no extra falling drops or glints.',
      colors: ['#4ef0c8', '#1b4a4a', '#a6ff7a', '#f2fff9'],
      params: { beadCount: 5, slideSpeed: 0.75, dropRate: 0, glintRate: 0 },
      parts: { rainDrops: { off: true }, beadGlints: { off: true } },
    },
    warmWindow: {
      about: 'Honey light catches slow rain trails on the outside of a warm amber window.',
      colors: ['#ffca72', '#a84215', '#ff962d', '#fff8d5'],
      params: { beadCount: 9, slideSpeed: 0.72, trailWidth: 1.5, beadSize: 1, glintRate: 3, dropRate: 9 },
      stretch: [0.94, 1.34],
      speed: 0.78,
      glow: 0.55,
    },
    crosswind: {
      about: 'Wind drives fine silver rain diagonally across a blue window.',
      colors: ['#91cdf5', '#273e61', '#d0ecff', '#f7fdff'],
      params: { beadCount: 9, slideSpeed: 1.4, trailWidth: 1.5, beadSize: 0.82, glintRate: 0, dropRate: 0 },
      parts: {
        beadTrails: { rotation: -0.62, size: 0.79 },
        mergeStreaks: { rotation: -0.62, size: 0.79 },
      },
    },
    stoneRunoff: {
      about: 'Slow trickles leave dark wet streaks when layered over pale stone.',
      colors: ['#373333', '#504944', '#647278', '#c5d1d4'],
      params: {
        beadCount: 10, slideSpeed: 0.65, trailWidth: 1.85, beadSize: 1.15,
        jerkiness: 0.3, glintRate: 0, dropRate: 0,
      },
      parts: { canopyFrame: { off: true }, mergeStreaks: { size: 1.6, blend: 'multiply' } },
      stretch: [1.35, 1.9],
      blend: 'normal',
      glow: 0,
      speed: 0.5,
    },
    dimpleBeads: {
      about: 'Gleaming round water dimple beads with crisp specular glints and no glass frame.',
      colors: ['#24b8f5', '#0e4c85', '#9ef4ff', '#ffffff'],
      params: {
        canopyScale: 1.45,
        beadCount: 10,
        slideSpeed: 0.45,
        trailWidth: 0.5,
        beadSize: 1.65,
        jerkiness: 0.2,
        glintRate: 24,
        dropRate: 0,
      },
      parts: {
        canopyFrame: { off: true },
        mergeStreaks: { off: true },
        rainDrops: { off: true },
      },
      stretch: [1.32, 0.82],
      glow: 1.1,
      speed: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
