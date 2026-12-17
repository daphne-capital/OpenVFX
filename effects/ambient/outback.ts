import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'trailerCount' | 'dustHeight' | 'wakeLength' | 'crossTime' | 'dustAmount' | 'puffSize' | 'truckSize' | 'swirl';

/** Seconds from one road train to the next; the loop period. A multiple of 1/3 s so the stepped themes close it. */
const PERIOD = 3;
/** Seconds after the start of a period that the cab enters the frame. */
const ENTER = 0.2;
/** Half the length of the road in view, in units: the train enters and leaves the frame at x = -/+ ROAD. */
const ROAD = 3.5;
/** Where the road lies when the game gives no floor. */
const GROUND = -0.7;
/** Seconds the release takes: the train and the dust shrink away over RELEASE * 0.85. */
const RELEASE = 1;
/** The most puffs one train leaves. */
const MAX = 120;

interface Puff { a: number; b: number; c: number }
interface State { puffs: Puff[] }

const seeds = (rng: { next(): number }): State => {
  const puffs: Puff[] = [];
  for (let i = 0; i < MAX; i += 1) puffs.push({ a: rng.next(), b: rng.next(), c: rng.next() });
  return { puffs };
};

/** How much of the effect the release has left, and how much the frame's edge does: 1 whole, 0 gone. */
const leave = (io: SimIo): number => (io.stopped ? 1 - clamp01(io.sinceStop / (RELEASE * 0.85)) : 1);
const edge = (x: number): number => clamp01((ROAD + 0.6 - Math.abs(x)) / 0.9);

/** The geometry every part shares: where the cab is, and how far behind it each vehicle sits. */
function geometry(fx: Fx<Param>) {
  const n = Math.round(fx.p.trailerCount);
  const s = fx.p.truckSize;
  const cab = 0.7 * s;
  const pitch = 1.05 * s;
  const length = cab + n * pitch;
  /** Offset of vehicle v behind the cab's centre: 0 is the cab, 1.. the trailers. */
  const behind = (v: number): number => (v === 0 ? 0 : 0.5 * cab + (v - 0.5) * pitch);
  /** x of the cab's centre at seconds `tau` after it enters; it crosses the whole road, and the train after it. */
  const head = (tau: number): number => -ROAD + (2 * ROAD + length) * (tau / fx.p.crossTime);
  return { n, s, cab, pitch, length, behind, head };
}

export default defineEffect({
  id: 'ambient.outback',
  title: 'Road train dust wake',
  category: 'ambient',
  kind: 'vapour',
  objects: [],
  use: 'A long road train hauls along a straight dirt highway and leaves a dust plume that hangs in the still air long after it has passed. Place it on the road; the train crosses left to right every few seconds until stopped.',
  find: {
    en: ['road train', 'outback', 'dust plume', 'dust wake', 'convoy', 'truck dust', 'desert highway', 'dirt road', 'red dust', 'trucks'],
    zh: ['公路列车', '澳洲内陆', '尘土', '尘埃', '车队', '卡车', '沙漠公路', '红土'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 4,
  center: [0, 0.4],
  // At 2.4 units of dust height the plume's largest puffs top out about 3 units over the road.
  extentMax: 4.4,
  elemental: true,
  params: {
    trailerCount: { default: 3, min: 1, max: 6, about: 'How many trailers the cab hauls.' },
    dustHeight: { default: 1.2, min: 0.4, max: 2.4, about: 'How high the plume climbs over the road, in units.' },
    wakeLength: { default: 1.8, min: 0.8, max: 2.4, about: 'Seconds a puff hangs in the air before it is gone: short is a thin streak, long a plume that lingers across the frame.' },
    crossTime: { default: 2, min: 1.4, max: 2.4, about: 'Seconds the train takes to cross the road; short is a speeding train.' },
    dustAmount: { default: 1, min: 0.5, max: 1.6, about: 'How thick the plume is, as how many puffs each vehicle kicks up.' },
    puffSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the dust puffs; 1.6 is a heavy, billowing cloud.' },
    truckSize: { default: 1, min: 0.7, max: 1.4, about: 'Size of the cab and its trailers.' },
    swirl: { default: 1, min: 0, max: 2, about: 'How much the dust curls and wanders as it hangs; 0 for dust that rises dead straight.' },
  },
  variants: {
    convoy: {
      about: 'A long convoy of six small trailers, fast, with a thick low plume.',
      params: { trailerCount: 6, truckSize: 0.8, crossTime: 1.6, dustAmount: 1.4, dustHeight: 0.8 },
    },
    storm: {
      about: 'A towering, billowing plume that hangs for a very long time, for a dry and windless day.',
      params: { dustHeight: 2.2, wakeLength: 2.4, puffSize: 1.5, dustAmount: 1.5, swirl: 1.5 },
    },
    dusk: {
      about: 'A single slow cab at sunset in deep purples and gold, with a thin low wake.',
      colors: ['#ff8f3a', '#6b2a6e', '#ffd36b'], params: { trailerCount: 1, crossTime: 2.4, dustAmount: 0.6, dustHeight: 0.7 }, speed: 0.9,
    },
    snow: {
      about: 'A pale snow-road version: white-blue spray instead of red dust, kept low.',
      colors: ['#e8f6ff', '#7fb7e6', '#ffffff'], params: { dustHeight: 0.6, puffSize: 0.8 },
    },
    plain: {
      about: 'Only the dust: no train, no road line and no haze, for a plume whose cause is off screen.',
      parts: { train: { off: true }, road: { off: true }, haze: { off: true } },
    },
    pair: {
      about: 'Two cool-toned shapes passing together without road or haze, trailing a swirling plume of warm earth dust.',
      colors: ['#c4d2e0', '#7c92a8', '#e2c598'],
      glow: 0.35,
      params: { trailerCount: 1, truckSize: 1.4, crossTime: 2, dustAmount: 1.2, dustHeight: 1.25, puffSize: 1.25, wakeLength: 2, swirl: 1.3 },
      parts: { road: { off: true }, haze: { off: true }, dust: { colors: ['#e2c598', '#b59268', '#f2dec0'] } },
    },
  },
  source: 'outback/road-train-dust-wake',
  build(fx) {
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const geo = geometry(fx);
    const swirl = fx.p.swirl;

    // The train's low rumble as it passes, once a period.
    fx.sound('whoosh', { at: ENTER + 0.5, volume: 0.35, pitch: 0.7 });

    // ---- haze: a wide, low glow of sunlit dust over the road (soft themes only: flat ones have no soft light).
    if (soft) {
      fx.shape(glow, {
        name: 'haze', size: [4, 1.8], pos: [0, 0.5], color: 'accent', color2: 'primary', glow: 0.8, alpha: 0.14,
        p: { power: 1.2 }, close: { alpha: keys([0, 1], [0.8, 0]) },
      });
    }
    fx.light({ name: 'haze', color: 'accent', intensity: 0.6, radius: 4, pos: [0, 0.6] });

    // ---- the road: one long line of the deep colour.
    fx.sim<State>({
      name: 'road',
      init: (rng) => seeds(rng),
      step: () => undefined,
      draw(_st, pen: Pen, _t, io) {
        const y = (io.floor ? io.floor.y : GROUND) - 0.12;
        const k = leave(io);
        const w = 0.07 * k;
        if (k > 0.02) pen.mark({ x: 0, y, size: w, aspect: ROAD / w, sprite: 'square', color: 'secondary', rot: 0, alpha: 1, glow: 0 });
      },
    });

    // ---- the train: a cab and its trailers cross the road once a period.
    const trailerColors: readonly Role[] = ['accent', 'secondary'];
    const body = flat ? 1 / chunk : 1;
    fx.sim<State>({
      name: 'train',
      init: (rng) => seeds(rng),
      step: () => undefined,
      draw(_st, pen: Pen, t, io) {
        const road = io.floor ? io.floor.y : GROUND;
        const tau = (t % PERIOD) - ENTER;
        const k = leave(io);
        // After the stop no new train enters; one still on the road shrinks away with the dust.
        const entered = !io.stopped || t - io.sinceStop >= Math.floor(t / PERIOD) * PERIOD + ENTER;
        if (tau >= 0 && tau <= fx.p.crossTime + geo.length / ((2 * ROAD + geo.length) / fx.p.crossTime) && entered && k > 0.02) {
          const h = geo.head(tau);
          for (let v = 0; v <= geo.n; v += 1) {
            const x = h - geo.behind(v);
            const f = k * edge(x);
            if (f > 0.02) {
              const len = (v === 0 ? geo.cab : geo.pitch * 0.9) * 0.5;
              const half = 0.3 * geo.s * body;
              pen.mark({
                x, y: road + 0.14 + half * 1.0, size: half * f, aspect: len / half, sprite: 'square', rot: 0,
                color: v === 0 ? 'primary' : trailerColors[v % 2]!, alpha: 1, glow: 0,
              });
              if (v === 0) pen.mark({ x: x + 0.14 * geo.s, y: road + 0.14 + half * 1.5, size: 0.07 * geo.s * f, sprite: 'square', color: 'core', rot: 0, alpha: 1, glow: soft ? 0.5 : 0 });
            }
          }
        }
      },
    });

    // ---- the dust: every vehicle kicks up a puff behind it as it passes, and each puff rises, swells and hangs.
    // Two periods are drawn at once, so a plume still hanging when the next train comes in is not cut off.
    const puffColors: readonly Role[] = ['accent', 'accent', 'primary', 'accent', 'secondary', 'primary'];
    fx.sim<State>({
      name: 'dust',
      init: (rng) => seeds(rng),
      step: () => undefined,
      draw(st, pen: Pen, t, io) {
        const road = io.floor ? io.floor.y : GROUND;
        const per = Math.min(MAX, Math.max(3, Math.round(8 * (geo.n + 1) * fx.p.dustAmount * fx.intensity * Math.max(0.4, io.density))));
        const life = fx.p.wakeLength;
        const cycle = Math.floor(t / PERIOD);
        const cutoff = io.stopped ? t - io.sinceStop : Infinity;
        const k = leave(io);
        for (let c = Math.max(0, cycle - 1); c <= cycle; c += 1) {
          for (let j = 0; j < per; j += 1) {
            const q = st.puffs[j]!;
            const rel = ENTER + ((j + 0.5) / per) * fx.p.crossTime;
            const born = c * PERIOD + rel;
            const age = t - born;
            if (age >= 0 && age < life && born <= cutoff) {
              const v = j % (geo.n + 1);
              const x0 = geo.head(rel - ENTER) - geo.behind(v) - 0.3 * geo.s;
              const u = age / life;
              const rise = fx.p.dustHeight * (0.55 + 0.45 * q.b) * (1 - Math.exp(-2.2 * age));
              const sag = 0.075 * io.gravity * age * age;
              const sway = swirl * 0.16 * Math.sin(age * 2.4 + q.a * 6.283) * Math.sqrt(age);
              const x = x0 + (q.c - 0.5) * 0.3 + sway + 0.5 * io.wind * age * age;
              const y = Math.max(road + 0.05, road + 0.1 + rise - sag);
              const grow = 1 + 2.4 * Math.sqrt(u);
              const base = (flat ? 0.1 : 0.2) * fx.p.puffSize * (0.8 + 0.4 * q.c);
              const shrink = flat ? 1 - clamp01((u - 0.55) / 0.45) : 1;
              const f = edge(x) * k * shrink;
              if (f > 0.02) {
                pen.mark({
                  x, y, size: base * grow * f, sprite: soft ? 'mote' : 'puff', color: puffColors[j % 6]!, rot: q.a * 6.283,
                  alpha: soft ? clamp01(age / 0.12) * Math.pow(1 - u, 1.2) * 0.55 : 1, glow: soft ? 0.4 : 0, rand: q.a,
                });
              }
            }
          }
        }
      },
    });
  },
});
