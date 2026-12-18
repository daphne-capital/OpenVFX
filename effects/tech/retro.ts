import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { gridBurst } from '../../shapes/tech-gridburst.ts';

type Param = 'radius' | 'cellSize' | 'ringWidth' | 'fadeTime' | 'chunks' | 'drift' | 'snaps' | 'ragged' | 'gap';

/** The whole play, in seconds. */
const DURATION = 1;
/** Seconds the blast takes to reach its full radius. */
const PUNCH = 0.22;
/** When the rows start to vanish. */
const HOLD = 0.28;
/** The grid layer ends a little before the effect, once its last row has gone. */
const GRID = 0.94;
/** The sweep goes a little past 1 so the last row is certainly gone. */
const END = 1.02;

/**
 * Builds the blast. `calm` is the reduced-motion version: the same grid, swelling and shrinking in place with
 * no flash, no shock ring and no drifting chunks.
 */
function gridBlast(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.radius * k;
  const cell = fx.p.cellSize;
  // The grid's quad reaches two cells past the blast's rim, so its ragged edge is never cut off.
  const size = R * 1.12 + cell * 2;
  const cells = Math.max(4, Math.round((2 * size) / cell));
  const reach = R / size;
  const thick = fx.p.ringWidth;
  const fadeTime = fx.p.fadeTime;
  // Where the blast's outer edge is at time t: it punches out fast, then goes on creeping outward.
  const front = (t: number): number => reach * (0.14 + 0.86 * ease.outCubic(clamp01(t / PUNCH))) * (1 + 0.12 * clamp01(t));
  // Rows vanish from the top, one after the other, from HOLD over fadeTime seconds.
  const sweep = (t: number): number => END * clamp01((t - HOLD) / fadeTime);

  // The first flash: a few frames of white-hot light before the grid shows.
  if (!calm) {
    fx.shape(disc, {
      name: 'flash', dur: 0.1, size: ramp(0.6 * R, 1.05 * R, ease.outExpo), color: 'core', color2: 'core', alpha: fall(0.3), glow: 1,
      p: { radius: 0.85, bloom: 0.5 },
    });
    fx.shape(ring, {
      name: 'shockwave', at: 0.02, dur: 0.3, size: 1.3 * R, color: 'primary', color2: 'core', alpha: fall(0.3, ease.out), glow: 0.7,
      p: { radius: ramp(0.2, 0.94, ease.outCubic), width: ramp(0.14, 0.03, ease.out), bloom: 0.5 },
    });
  }

  // The grid itself: every cell stays on its square, snapping colour, until its row is swept away.
  fx.shape(gridBurst, {
    name: 'cells', dur: GRID, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.8,
    p: {
      cells,
      front: (u) => front(u * GRID),
      back: (u) => Math.max(0, front(u * GRID) - thick * reach),
      rag: fx.p.ragged,
      sweep: (u) => sweep(u * GRID),
      flips: calm ? 1 : fx.p.snaps,
      gap: fx.p.gap,
    },
  });

  // Loose chunks that break off the ring and drift out, and go with the same sweep, top rows first.
  if (!calm && fx.p.chunks >= 1) {
    const half = size * 2;
    const start = 0.06;
    const rows = (p: Particle): void => {
      const rowT = 0.5 - p.y / half;
      p.size *= clamp01((rowT - sweep(start + p.age)) * cells * 0.7);
    };
    fx.sprites({
      name: 'chunks', sprite: 'square', at: start, count: fx.p.chunks * fx.intensity, emit: 0.14, life: [0.4, 0.8],
      from: { shape: 'ring', r: 0.62 * R }, speed: [0.3 * R * fx.p.drift, 1.0 * R * fx.p.drift], drag: 3,
      size: [0.3 * cell, 0.5 * cell], rot: 0, color: ['primary', 'accent', 'secondary', 'core'], glow: 0.7,
      sizeOver: keys([0, 0.4], [0.2, 1], [1, 0.85]), each: rows,
    });
  }

  fx.light({ name: 'light', dur: 0.5, color: 'primary', radius: 3 * R, intensity: keys([0, 1.8], [0.2, 1.1], [1, 0]) });
  if (!calm) fx.feel({ shake: 0.25 });
  fx.sound('pop');
  fx.sound('explosion', { at: 0.03, volume: 0.6 });
}

export default defineEffect({
  id: 'tech.retro',
  title: 'Grid burst',
  category: 'tech',
  kind: 'rings',
  objects: [],
  use: 'A retro-styled blast: something explodes in a game with a pixel look. Play it on the spot where it blows up.',
  find: {
    en: ['grid burst', 'pixel explosion', 'retro explosion', 'pixel blast', '8-bit explosion', 'square chunks', 'blocky blast', 'pixel burst', 'arcade explosion'],
    zh: ['像素爆炸', '网格爆发', '复古爆炸', '方块爆炸', '像素冲击'],
  },
  events: ['explode.small', 'explode.large', 'barrel.explode', 'death.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  // At radius 3 with the largest cells the grid reaches 3 + 2 x 0.6 units; the chunks keep inside it.
  extentMax: 4.4,
  elemental: true,
  source: 'retro/grid-burst',
  params: {
    radius: { default: 1.6, min: 0.8, max: 3, about: 'Radius of the blast in units; 1.6 is a blast about three characters wide.' },
    cellSize: { default: 0.3, min: 0.2, max: 0.6, about: 'Side of one grid cell in units: small is a fine grid, large is chunky.' },
    ringWidth: { default: 0.6, min: 0.15, max: 1, about: 'How thick the ring of cells is, as a share of the radius; 1 keeps a filled disc.' },
    fadeTime: { default: 0.45, min: 0.2, max: 0.65, about: 'Seconds the rows take to vanish, one after another from the top: short is a wipe, long a slow dissolve.' },
    chunks: { default: 18, min: 0, max: 48, about: 'How many loose square chunks drift out of the ring; 0 for none.' },
    drift: { default: 1, min: 0.4, max: 1.6, about: 'How fast and how far the loose chunks drift outward.' },
    snaps: { default: 4, min: 1, max: 8, about: 'How many times each cell snaps to a new colour.' },
    ragged: { default: 1, min: 0, max: 1.5, about: 'How ragged the blast edge is, in cells: 0 is a clean round edge.' },
    gap: { default: 0.12, min: 0, max: 0.35, about: 'Gap between cells, as a share of a cell: 0 is solid blocks, more shows the grid lines.' },
  },
  variants: {
    mini: {
      about: 'A small pop: a fine grid and a few chunks, for a pellet or a small enemy.',
      params: { radius: 0.9, cellSize: 0.2, chunks: 8, fadeTime: 0.3 },
    },
    huge: {
      about: 'A huge chunky blast for a boss: big cells in a thin ring and a storm of chunks.',
      params: { radius: 3, cellSize: 0.5, ringWidth: 0.3, chunks: 40, drift: 1.4 }, shake: 1.5,
    },
    toxic: {
      about: 'A toxic green blast: a filled disc of cells that fades out slowly.',
      colors: ['#8dff3a', '#2f9f2a', '#e6ff9a', '#f2ffd9'], params: { ringWidth: 1, fadeTime: 0.65, snaps: 6, ragged: 0.4 },
    },
    lcd: {
      about: 'Four shades of old handheld green on a clean round grid with no chunks.',
      colors: ['#8bac0f', '#306230', '#9bbc0f', '#e0f8a0'], params: { ragged: 0, snaps: 2, chunks: 0, gap: 0.2 },
      parts: { flash: { off: true }, shockwave: { off: true } },
    },
    errorGrid: {
      about: 'Red squares blink between bright scarlet and dark red on an error grid that clears from the top.',
      colors: ['#ff1528', '#59000b', '#ff4336', '#ff9688'], speed: 0.72, shake: 0,
      params: { radius: 1.32, cellSize: 0.53, ringWidth: 1, fadeTime: 0.65, chunks: 0, snaps: 8, ragged: 0, gap: 0.2 },
      parts: { flash: { off: true }, shockwave: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    gridBlast(fx, false);
  },
  reduced(fx) {
    gridBlast(fx, true);
  },
});
