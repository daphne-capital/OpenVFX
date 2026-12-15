import { bump, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stoneFlip } from '../../shapes/ambient-mosaics.ts';

/** Seconds the whole play takes: the stones grow in, the wave crosses, they hold a moment, then shrink away. */
const DURATION = 2.2;
// When the wave starts, the pause after it ends, and how long the stones take to leave, in seconds.
const START = 0.3;
const HOLD = 0.35;
const LEAVE = 0.4;
// Seconds the stones take to grow in.
const GROW = 0.35;
// The stones fill this much of the shape's quad (its own `span`).
const SPAN = 0.9;
// Bursts the glints and dust are cut into along the wave's path.
const SLICES = 6;

type Params = 'tileSize' | 'plaza' | 'sweepTime' | 'stagger' | 'angle' | 'bandWidth' | 'gap' | 'glints' | 'dust';

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** Both versions share one builder; `calm` is the reduced-motion one: the band is a soft accent, not a white flash. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const G = fx.p.plaza;
  const cells = Math.max(3, Math.min(16, Math.round((2 * G) / fx.p.tileSize)));
  const pitch = (2 * G) / cells;
  const sweep = fx.p.sweepTime;
  const spread = fx.p.stagger;
  const a = fx.p.angle;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const lean = 0.5 * (Math.abs(dx) + Math.abs(dy));
  const reach = cells * lean;
  const quad = G / SPAN;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  const t0 = START;
  const t1 = START + sweep;
  const t2 = t1 + HOLD;
  const t3 = t2 + LEAVE;
  /** How far the wave has come, 0 before it starts and 1 after it ends. */
  const front = (t: number): number => ease.inOut(clamp01((t - t0) / sweep));
  /** The front's place along its direction, in tiles. */
  const place = (f: number): number => lerp(-reach - 0.5, reach + spread, f);

  const stones = {
    cells, fit: fx.p.gap, dirx: dx, diry: dy, spread,
    front: (u: number) => front(u * DURATION),
    open: (u: number) => clamp01((u * DURATION) / GROW),
    exit: (u: number) => clamp01((u * DURATION - t2) / LEAVE),
  };

  // The stones have left by the time the wave and its pause and leaving are over; the quad goes with them.
  const gone = keys([0, 1], [t3 / DURATION, 1], [Math.min(1, t3 / DURATION + 0.04), 0]);

  // The stones, then the bright band riding the front over them.
  fx.shape(stoneFlip, {
    name: 'stones', space: 'ground', size: (u) => quad * gone(u), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5, p: { ...stones, mode: 0, band: 1 },
  });
  const edge = 0.05;
  fx.shape(stoneFlip, {
    name: 'wave', space: 'ground', size: (u) => quad * gone(u), color: calm ? 'accent' : 'core', color2: calm ? 'primary' : 'accent', glow: 0.9,
    p: {
      ...stones, mode: 1,
      band: (u: number) => {
        const f = front(u * DURATION);
        return fx.p.bandWidth * Math.min(1, f / edge, (1 - f) / edge);
      },
    },
  });

  // Where the front is at a time: the line of stones it is touching, as a segment inside the plaza.
  const segment = (t: number): { a: [number, number]; b: [number, number] } => {
    const along = (place(front(t)) - 0.3 * spread) * pitch;
    const cx = dx * along;
    const cy = dy * along;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = -40; i <= 40; i++) {
      const s = (i / 40) * 2 * G;
      if (Math.abs(cx - dy * s) <= G && Math.abs(cy + dx * s) <= G) {
        lo = Math.min(lo, s);
        hi = Math.max(hi, s);
      }
    }
    // Before the wave reaches the plaza, or after it has left, the burst sits on the nearest corner.
    if (lo > hi) {
      const px = Math.max(-G, Math.min(G, cx));
      const py = Math.max(-G, Math.min(G, cy));
      return { a: [px, py], b: [px, py] };
    }
    return { a: [cx - dy * lo, cy + dx * lo], b: [cx - dy * hi, cy + dx * hi] };
  };

  // Glints and dust thrown up along the front in a few bursts as it crosses.
  for (let j = 0; j < SLICES; j++) {
    const t = t0 + (sweep * (j + 0.5)) / SLICES;
    const seg = segment(t);
    fx.sprites({
      name: 'glints', at: t, dur: 0.4, sprite: 'flare', count: (fx.p.glints * n) / SLICES, emit: 0.06, life: [0.2, 0.34],
      from: { shape: 'line', from: seg.a, to: seg.b }, speed: [0, 0.4], dir: Math.PI / 2, spread: 1.2,
      size: [0.07, 0.14], sizeOver: bump(0.35), alphaOver: pix ? undefined : bump(0.4), color: ['core', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'dust', at: t, dur: 0.8, sprite: 'mote', count: (fx.p.dust * n) / SLICES, emit: 0.1, life: [0.4, 0.7],
      from: { shape: 'line', from: seg.a, to: seg.b }, speed: [0.3, 1], dir: Math.PI / 2, spread: 1.2, gravity: -0.5, drag: 1.5,
      size: [0.06, 0.11], sizeOver: keys([0, 0.5], [0.2, 1], [1, soft ? 0.5 : 0]), alphaOver: pix ? undefined : keys([0, 0], [0.15, 0.7], [1, 0]),
      color: ['secondary', 'primary'], glow: 0.4,
    });
  }

  fx.light({
    name: 'light', dur: t2, pos: [0, 0], color: calm ? 'primary' : 'accent', radius: 2.5 * G,
    intensity: (u) => (calm ? 0.35 : 0.8) * bump(0.5)(clamp01((u * DURATION - t0) / (t2 - t0))),
  });
  fx.sound('sweep', { at: t0, volume: 0.45 });
  fx.sound('sparkle', { at: t0 + 0.5 * sweep, volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.mosaics',
  title: 'Plaza wipe',
  category: 'ambient',
  source: 'mosaics/plaza-wipe',
  use: 'A tiled floor, plaza or wall changes state in a sweep: a bright wave crosses it and every stone flips from dull grey to pale as the wave touches it. Play it on the floor, centred on the tiles.',
  find: {
    en: ['plaza wipe', 'tile flip', 'tile wipe', 'mosaic reveal', 'floor tiles', 'checkerboard wipe', 'tile transition', 'stone flip', 'domino tiles'],
    zh: ['地砖翻转', '瓷砖擦除', '马赛克揭示', '广场地砖', '瓷砖波浪'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  // Dust rises about a unit above the top row of the biggest plaza.
  extentMax: 4.4,
  params: {
    tileSize: { default: 0.6, min: 0.4, max: 1.2, about: 'Width of one stone, in units. The plaza keeps its size, so bigger stones mean fewer of them.' },
    plaza: { default: 2.4, min: 1.4, max: 3.2, about: 'Half the width of the whole plaza, in units.' },
    sweepTime: { default: 0.8, min: 0.4, max: 1.1, about: 'Seconds the wave takes to cross the plaza: short is a slap, long is a slow sweep.' },
    stagger: { default: 2.5, min: 1, max: 6, about: 'How many stones deep the wave flips at once: 1 flips them in clean rows, 6 in a long ripple.' },
    angle: { default: 0.785, min: -3.14, max: 3.14, about: 'The direction the wave travels, in radians: 0 left to right, 0.785 corner to corner, 1.57 upward.' },
    bandWidth: { default: 1.2, min: 0.4, max: 3, about: 'Width of the bright band at the wave\'s front, in stones.' },
    gap: { default: 0.1, min: 0.04, max: 0.3, about: 'Space between stones, as a share of a stone: a fine joint or a broad one.' },
    glints: { default: 14, min: 0, max: 40, about: 'White glints thrown up along the front as it crosses; 0 for none.' },
    dust: { default: 12, min: 0, max: 40, about: 'Specks of stone dust lifted by the flipping; 0 for none.' },
  },
  variants: {
    marble: {
      about: 'A marble hall: dull grey slabs flipping to white, with a soft blue edge and a long, slow ripple.',
      colors: ['#eef2f8', '#8a93a3', '#6fb3ff', '#ffffff'], params: { tileSize: 0.8, stagger: 4.5, bandWidth: 2.4, sweepTime: 1.1 },
    },
    ember: {
      about: 'Hot paving: charred stones that flip to glowing orange from the other corner, with plenty of dust.',
      colors: ['#ff8a3d', '#3b2a26', '#ffd37a', '#fff1cc'], params: { angle: 2.36, dust: 34, glints: 24, stagger: 3.5 },
    },
    mini: {
      about: 'A small courtyard of tiny stones, flipped fast, for a doorstep or a puzzle board.',
      scale: 0.85, params: { plaza: 1.5, tileSize: 0.4, glints: 6, dust: 4, sweepTime: 0.6 },
    },
    slap: {
      about: 'A hard slap across big stones: a thin, bright band flips them in clean rows with no dust.',
      params: { tileSize: 1, stagger: 1, bandWidth: 0.5, sweepTime: 0.4, angle: 0 }, parts: { dust: { off: true } },
    },
    bare: {
      about: 'Only the stones turning over: no bright band, no glints, no dust and no light.',
      parts: { wave: { off: true }, glints: { off: true }, dust: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
