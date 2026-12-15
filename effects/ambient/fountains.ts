import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Params = 'jets' | 'waveSpeed' | 'peak' | 'spacing' | 'columnWidth' | 'hang' | 'spray' | 'lean' | 'mist';

/** The loop's length in seconds: a whole number of frames at 12 and 15 fps, and long enough for the wave to cross and the last column to fall. */
const PERIOD = 5;
// Seconds a column takes to rise to its top, and to drop back.
const RISE = 0.38;
const DROP = 0.55;
// Seconds the whole effect takes to end after stop(): the columns shrink and the basin thins away.
const RELEASE = 0.8;

/** Both versions share one builder; `calm` is the reduced-motion one: a slow swell rolls along the row, with no spray. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = Math.max(1, Math.round(fx.p.jets));
  const gap = fx.p.spacing;
  const half = (n * gap) / 2;
  const peak = fx.p.peak;
  const hang = fx.p.hang;
  const flat = fx.look.solid > 0;
  // The wave: each jet is lifted one stagger after the one on its left. The wave takes the same share of the loop to
  // cross a short row as a long one, so it always fits: at the slowest it fills all the time the last column leaves.
  const life = RISE + hang + DROP;
  const stagger = ((PERIOD - life) * 0.7) / fx.p.waveSpeed / n;
  const dying = { size: fall(0, ease.out), alpha: keys([0, 1], [0.7, 1], [0.94, 0]) };
  const w = fx.p.columnWidth * (0.8 + 0.2 * Math.sqrt(fx.look.chunk));

  for (let i = 0; i < n; i += 1) {
    const x0 = (i + 0.5) * gap - half;
    const side = half > 0 ? x0 / half : 0;
    const off = (i * stagger) % PERIOD;
    // Where the column's top is, sideways: jets lean away from the middle of the row (towards it when negative).
    const bow = fx.p.lean * 0.5 * side;
    // Height of column i at layer time u: up, hold, down. A pure function of the clock, so it loops with the layer.
    const height = (u: number): number => {
      if (calm) return peak * (0.55 + 0.45 * Math.cos(TAU * (u - i / n)));
      const tau = (((u * PERIOD - off) % PERIOD) + PERIOD) % PERIOD;
      if (tau < RISE) return peak * ease.outCubic(tau / RISE);
      if (tau < RISE + hang) return peak;
      if (tau < life) return peak * (1 - ease.in((tau - RISE - hang) / DROP));
      return 0;
    };
    const path = (s: number, u: number): Vec2 => {
      const h = height(u);
      return [x0 + bow * h * s * s, h * s];
    };
    const active = (u: number): number => (height(u) > 0.02 ? 1 : 0);
    // A fatter base spreads into the basin; the top thins to a point.
    const taper = (s: number): number => (1 - 0.4 * s) * (1 + 0.6 * (1 - s) ** 6);
    const thick = (u: number): number => w * Math.min(1, height(u) / 0.25) * k;
    fx.ribbon({
      name: 'columns', dur: PERIOD, path, width: thick, taper, alpha: active, segments: 16, glow: 0.6,
      color: ['secondary', 'primary', 'primary'], close: dying,
    });
    fx.ribbon({
      name: 'streams', dur: PERIOD, path: (s, u) => path(s, u), width: (u) => 0.34 * thick(u), taper: (s) => 1 - 0.5 * s, alpha: active,
      segments: 16, glow: 0.9, color: ['core', 'core', 'primary'], close: dying,
    });
    if (!calm) {
      const top: Vec2 = [x0 + bow * peak, peak];
      const lands = off + RISE + hang + DROP * 0.85;
      // Droplets thrown off the top of the column while it hangs, which fall back by gravity.
      fx.sprites({
        name: 'spray', at: off + RISE * 0.8, dur: PERIOD, loop: true, sprite: 'mote', count: fx.p.spray * k, emit: hang + 0.15, life: [0.45, 0.8],
        from: { shape: 'disc', r: 0.08, at: top }, dir: Math.PI / 2, spread: 1.1, speed: [0.8, 2.2 + 0.35 * peak], drag: 0.8, gravity: 9,
        size: [0.06, 0.11], sizeOver: fall(0.25), color: ['core', 'accent'], glow: 0.9, close: { size: fall(0) },
      });
      // A haze of fine water that drifts up from the top and thins out.
      if (fx.p.mist > 0) {
        fx.sprites({
          name: 'mist', at: off + RISE * 0.9, dur: PERIOD, loop: true, sprite: flat ? 'mote' : 'puff', count: 3 * fx.p.mist * k, emit: hang + 0.2, life: [0.7, 1.2],
          from: { shape: 'disc', r: 0.12, at: top }, dir: Math.PI / 2, spread: 1.6, speed: [0.1, 0.5], drag: 1, gravity: -0.4,
          size: flat ? [0.07, 0.12] : [0.14, 0.26], sizeOver: bump(0.35), alpha: flat ? 1 : 0.45, alphaOver: flat ? 1 : bump(0.3), color: ['primary', 'core'], glow: 0.6,
          close: { size: fall(0) },
        });
      }
      // Rings opening on the water where the column comes down.
      fx.sprites({
        name: 'ripples', at: lands % PERIOD, dur: PERIOD, loop: true, sprite: 'mote', count: 3, emit: 0.08, life: [0.35, 0.5],
        from: { shape: 'line', from: [x0 - 0.15, -0.02], to: [x0 + 0.15, -0.02] }, speed: 0, aspect: 2.8, rot: 0,
        size: [0.09, 0.13], sizeOver: ramp(0.4, 1.1, ease.outCubic), alpha: flat ? 1 : 0.7, alphaOver: flat ? 1 : fall(0, ease.out),
        color: ['accent', 'primary'], glow: 0.7, close: { size: fall(0) },
      });
    }
  }

  // ---- The basin the jets stand in: a stone rim with a bright lip, and the water's surface just under it.
  const rim = half + 0.35;
  fx.ribbon({
    name: 'basin', dur: PERIOD, path: (s) => [(2 * s - 1) * rim, -0.12], width: 0.2, taper: () => 1, segments: 8, glow: 0.3,
    color: ['secondary', 'accent', 'secondary'], close: dying,
  });
  fx.ribbon({
    // A glint slides along the lip once a loop; it is out of sight at both ends, so the loop closes.
    name: 'basin', dur: PERIOD, path: (s) => [(2 * s - 1) * (rim - 0.15), 0.02], width: 0.07, taper: () => 1, segments: 16, glow: 0.8,
    head: (u) => Math.min(1, 1.7 * u), tail: (u) => Math.min(1, Math.max(0, 1.7 * u - 0.35)),
    color: ['primary', 'core', 'primary'], close: dying,
  });

  fx.sound('rain', { loop: true, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.fountains',
  title: 'Fountain row',
  category: 'ambient',
  use: 'A row of water jets in a basin rises one after another like a wave along a rope: play it at the middle of the basin, on its rim, and stop it to let the water fall.',
  find: {
    en: ['fountain', 'water jets', 'water feature', 'wave fountain', 'choreographed fountain', 'plaza fountain', 'basin', 'sprinkler row'],
    zh: ['喷泉', '水柱', '音乐喷泉', '水景', '波浪喷泉', '广场喷泉'],
  },
  events: ['water.splash'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 3.5,
  center: [0, 1.4],
  extentMax: 8.2,
  params: {
    jets: { default: 7, min: 3, max: 12, about: 'How many jets stand in the row. Rounded to a whole number.' },
    waveSpeed: { default: 1, min: 0.7, max: 3, about: 'How fast the wave runs along the row: 0.7 spreads it over the whole loop, 3 snaps along in a fraction of it.' },
    peak: { default: 2.2, min: 1, max: 4, about: 'Height each column rises to, in units.' },
    spacing: { default: 0.8, min: 0.5, max: 1.2, about: 'Distance between neighbouring jets, in units; it sets how wide the basin is.' },
    columnWidth: { default: 0.42, min: 0.2, max: 0.75, about: 'Width of each water column at its base, in units.' },
    hang: { default: 0.4, min: 0.05, max: 0.8, about: 'Seconds a column hangs at its top before it drops.' },
    spray: { default: 8, min: 0, max: 20, about: 'Droplets thrown off the top of each column as it peaks; 0 for none.' },
    lean: { default: 0.2, min: -0.5, max: 0.8, about: 'How far the outer columns lean away from the middle of the row; negative leans them in, 0 stands them straight.' },
    mist: { default: 0.6, min: 0, max: 1.5, about: 'Fine haze drifting off the tops of the columns; 0 for none.' },
  },
  variants: {
    grand: {
      about: 'A tall, wide plaza fountain: many high columns with plenty of spray, rolling slowly.',
      params: { jets: 11, peak: 3.6, spacing: 0.95, columnWidth: 0.55, spray: 16, waveSpeed: 0.8, mist: 1.1 }, volume: 1.2,
    },
    mini: {
      about: 'A little garden fountain: a short row of low, slim jets.',
      params: { jets: 4, peak: 1.1, spacing: 0.55, columnWidth: 0.26, spray: 3, mist: 0.2 }, volume: 0.6,
    },
    lava: {
      about: 'A basin of molten rock throwing up glowing columns and sparks, with no cool mist.',
      colors: ['#ff7a1a', '#c21a00', '#ffe27a'], params: { mist: 0, spray: 14, hang: 0.5, waveSpeed: 0.9 },
    },
    dancing: {
      about: 'A quick, leaning ripple that snaps along the row and hardly hangs, for a lively show.',
      params: { waveSpeed: 2.8, hang: 0.05, lean: 0.7, spray: 5 }, speed: 1.1,
    },
    calm: {
      about: 'Slow, straight columns that hang a long moment at their tops, for a still courtyard.',
      params: { waveSpeed: 0.7, hang: 0.75, lean: 0, spray: 4, mist: 0.9 }, speed: 0.9,
    },
  },
  source: 'fountains/rising-line-sequence',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
