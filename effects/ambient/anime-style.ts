import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { speedLines } from '../../shapes/ambient-speedlines.ts';

type Params =
  | 'density' | 'length' | 'thickness' | 'speed' | 'fan' | 'tilt' | 'clear' | 'fadeLength' | 'hairlines' | 'flecks' | 'snap';

// The frame is a square this many units from its middle to its edge; the figure stands in the middle.
const FRAME = 3.2;
// The streaks run this long; the hairlines start part of the way through and the snap lands at SNAP.
const RUSH = 1.0;
const SNAP = 0.72;

/** Both versions share one builder; `calm` is the reduced-motion one: fewer, slower lines and no flying specks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { length, thickness, fan, tilt, clear, fadeLength } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const speed = fx.p.speed * (calm ? 0.4 : 1);
  const density = Math.round(fx.p.density * (calm ? 0.6 : 1) * Math.min(1.4, Math.max(0.6, k)));
  // The thickness holds, then thins to hairlines over the last `fadeLength` seconds of the rush.
  const thin = keys([0, 1], [Math.max(0.05, 1 - fadeLength / RUSH), 1], [1, 0.16]);
  const shut = keys([0, 1], [0.78, 1], [1, 0]);

  // ---- the rush: dark streaks shoot past the edges of the frame, round a clear spot where the figure stands.
  fx.shape(speedLines, {
    name: 'streaks', dur: RUSH, size: FRAME, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, alpha: shut,
    p: { dens: density, len: length, w: (u) => thickness * thin(u), speed, fan, tilt, clear, hold: 0 },
  });
  // ---- the hairlines: a few long thin lines that outlast the rest and fade as the pose settles.
  if (fx.p.hairlines > 0) {
    fx.shape(speedLines, {
      name: 'hairlines', at: 0.35, dur: 0.75, size: FRAME, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0, alpha: shut,
      p: { dens: fx.p.hairlines, len: length * 1.6, w: thickness * 0.25, speed: speed * 0.7, fan, tilt, clear, hold: 5 },
    });
  }

  // ---- specks of dust and light thrown past the figure along the same lines.
  if (!calm) {
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'flecks', emit: 0.7, sprite: 'spark', count: (fx.p.flecks / 2) * k, life: [0.2, 0.4],
        from: { shape: 'box', w: 0.4, h: 1.1, at: [FRAME * 0.88, side * FRAME * 0.62] }, dir: Math.PI + tilt, spread: 0.1, speed: [9, 14],
        size: [0.03, 0.06], aspect: [4, 8], sizeOver: fall(0.4), alphaOver: fade(0.1, 0.5), color: ['core', 'accent', 'primary'], glow: 0.6,
      });
    }
  }

  // ---- the snap: as the pose returns to calm a small ring pops out from the figure.
  if (fx.p.snap > 0) {
    const s = fx.p.snap;
    if (flat) {
      fx.shape(solidRing, {
        name: 'snap', at: SNAP, loop: false, dur: 0.26, size: 1.3 * s, color: 'core', color2: 'primary', glow: 0,
        p: { radius: ramp(0.3, 0.9, ease.outCubic), width: ramp(0.16, 0.0, ease.out) },
      });
    } else {
      fx.shape(ring, {
        name: 'snap', at: SNAP, loop: false, dur: 0.26, size: 1.3 * s, color: 'core', color2: 'primary', glow: 0.9, alpha: fall(0.3, ease.out),
        p: { radius: ramp(0.3, 0.9, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
      });
    }
  }
  fx.sound('whoosh', { volume: 0.5 });
  if (fx.p.snap > 0) fx.sound('pop', { at: SNAP, volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.anime-style',
  title: 'Anime Visual Language',
  category: 'ambient',
  use: 'A figure dashes and the frame fills with hand-drawn speed lines that rush past the edges, then thin to a few hairlines as the pose snaps back to calm; play it on the runner.',
  find: {
    en: ['speed lines', 'anime speed lines', 'dash lines', 'motion streaks', 'rush lines', 'manga speed', 'run lines', 'sprint'],
    zh: ['速度线', '集中线', '动漫速度线', '冲刺', '奔跑线'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 1.2,
  extent: FRAME,
  params: {
    density: { default: 22, min: 8, max: 40, about: 'Number of lanes the streaks run in across the frame: more lanes, more lines. Rounded to a whole number.' },
    length: { default: 1, min: 0.4, max: 1.6, about: 'How long each streak is: 0.4 short dashes, 1.6 long ribbons.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'How thick the streaks are before they thin to hairlines.' },
    speed: { default: 2.5, min: 1, max: 5, about: 'How many times a streak crosses the frame during the rush: 1 drifts, 5 whips by.' },
    fan: { default: 0.15, min: 0, max: 1, about: 'How much the lines spread apart toward the right, as if bursting out of the figure: 0 for parallel lines.' },
    tilt: { default: 0, min: -0.35, max: 0.35, about: 'Turns the whole set of lines, in radians: negative runs them down to the left, positive up.' },
    clear: { default: 0.4, min: 0.2, max: 0.7, about: 'Radius of the calm spot round the figure where no line is drawn, as a share of the frame.' },
    fadeLength: { default: 0.4, min: 0.15, max: 0.8, about: 'Seconds the streaks take to thin to hairlines at the end of the rush.' },
    hairlines: { default: 5, min: 0, max: 10, about: 'Long thin hairlines left over as the pose settles: 0 for none.' },
    flecks: { default: 14, min: 0, max: 30, about: 'Specks of dust and light flung past the figure: 0 for none.' },
    snap: { default: 1, min: 0, max: 1.6, about: 'Size of the ring that pops out as the pose snaps back to calm: 0 for none.' },
  },
  variants: {
    impact: {
      about: 'A burst of dense, fanned-out lines with a big snap, for a hard hit or a sudden dash.',
      params: { density: 36, fan: 0.95, thickness: 1.5, clear: 0.3, snap: 1.5, flecks: 24 },
    },
    whisper: {
      about: 'A few long thin lines drifting past, for a light jog or a gentle breeze.',
      params: { density: 9, thickness: 0.6, length: 1.5, speed: 1.4, flecks: 0, snap: 0.4 }, speed: 0.8,
    },
    rush: {
      about: 'Fast, long, parallel streaks that whip across the frame in one hard sprint.',
      params: { speed: 4.5, length: 1.5, fan: 0, density: 30, fadeLength: 0.6 },
    },
    dive: {
      about: 'Lines slanting steeply down to the left, for a plunge or a falling charge.',
      params: { tilt: 0.35, fan: 0.5, speed: 3.5, clear: 0.35 },
    },
    ghost: {
      about: 'Pale blue-white lines and a cold ring, for a dash through mist.',
      colors: ['#cfeaff', '#7fb5ff', '#ffffff'], params: { thickness: 0.7, flecks: 8 },
    },
  },
  source: 'anime-style/dash-speed-streaks',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
