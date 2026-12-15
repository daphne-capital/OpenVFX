import { clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { taillamps, zebra } from '../../shapes/shadow-night-city.ts';

type Params = 'cars' | 'spacing' | 'lamp' | 'ribbon' | 'thread' | 'streak' | 'fade' | 'stagger' | 'bend' | 'glints';

/** Seconds in one signal cycle: cars roll up and brake, hold, then the light turns and they go. */
const CYCLE = 7;
/** When the light turns green, in seconds. */
const GREEN = 2.6;
/** Distance along the lane, in units, where the stop line is (0), the crosswalk and the far end of the junction. */
const CROSS = 1.1;
const EXIT = 4.6;
/** How far behind its stopping place a car first shows, and how hard it pulls away (units per second squared). */
const RUN = 2.2;
const PULL = 16;
/** Where the first car stops: just short of the stop line, and the gap the next ones leave. */
const FRONT = -0.35;
/** The lane is sampled every STEP units from START to END. It bends from 0 at BEND_FROM to the full bend at BEND_TO. */
const START = -16;
const END = 8;
const STEP = 0.25;
const BEND_FROM = -3.5;
const BEND_TO = 2.5;
/** Ribbons end by thinning and dimming together: a ribbon at zero width still counts as drawn while it has alpha. */
const SHUT = { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.6, 0]) };
const COLOURS: readonly Role[] = ['bad', 'accent', 'secondary', 'accent'];

/** Both versions share one builder; `calm` is the reduced-motion one: cars come to rest where they appear. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.cars);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const bend = fx.p.bend;
  const k = Math.sqrt(fx.intensity);
  const run = calm ? 0.5 : RUN;

  // ---- The lane: a path through the junction that bends toward the crosswalk. Worked out once from the bend.
  const heading = (a: number): number => bend * ease.smooth(clamp01((a - BEND_FROM) / (BEND_TO - BEND_FROM)));
  const count = Math.round((END - START) / STEP) + 1;
  const zero = Math.round(-START / STEP);
  const xs = new Array<number>(count).fill(0);
  const ys = new Array<number>(count).fill(0);
  for (let i = zero; i < count - 1; i += 1) {
    const th = heading(START + (i + 0.5) * STEP);
    xs[i + 1] = (xs[i] ?? 0) + STEP * Math.cos(th);
    ys[i + 1] = (ys[i] ?? 0) + STEP * Math.sin(th);
  }
  for (let i = zero; i > 0; i -= 1) {
    const th = heading(START + (i - 0.5) * STEP);
    xs[i - 1] = (xs[i] ?? 0) - STEP * Math.cos(th);
    ys[i - 1] = (ys[i] ?? 0) - STEP * Math.sin(th);
  }
  const lane = (a: number): Vec2 => {
    const f = Math.min(count - 1.001, Math.max(0, (a - START) / STEP));
    const i = Math.floor(f);
    const t = f - i;
    return [lerp(xs[i] ?? 0, xs[i + 1] ?? 0, t), lerp(ys[i] ?? 0, ys[i + 1] ?? 0, t)];
  };
  const side = (a: number, off: number): Vec2 => {
    const [x, y] = lane(a);
    const th = heading(a);
    return [x - Math.sin(th) * off, y + Math.cos(th) * off];
  };

  // ---- The cars' clocks, in seconds into the cycle. Car 0 is first in the queue; each one behind it stops a spacing
  // further back, rolls up a beat later and pulls away a beat later when the light turns.
  const gapIn = Math.min(0.2, 1.3 / n);
  const stop = (i: number): number => FRONT - i * fx.p.spacing;
  const arrive = (i: number): number => 0.15 + i * gapIn;
  const go = (i: number): number => GREEN + i * fx.p.stagger;
  const sinceGo = (i: number, t: number): number => Math.max(0, t - go(i));
  /** Place along the lane at time t. */
  const place = (i: number, t: number): number => {
    if (t < go(i)) return lerp(stop(i) - run, stop(i), ease.outCubic(clamp01((t - arrive(i)) / 0.75)));
    return Math.min(EXIT, stop(i) + 0.5 * PULL * sinceGo(i, t) ** 2);
  };
  const reachExit = (i: number): number => go(i) + Math.sqrt((2 * (EXIT - stop(i))) / PULL);
  const reachCross = (i: number): number => go(i) + Math.sqrt((2 * (CROSS - stop(i))) / PULL);
  const cars = Array.from({ length: n }, (_, i) => i);
  const at = (t: (sec: number) => number) => (u: number): number => t(u * CYCLE);

  // Hard-edged themes draw small things chunkier, and thin lines a little thicker, so they still read.
  const chunky = (r: number): number => r * (1 + (chunk - 1) * clamp01((0.8 - r) / 0.5));
  const wide = 1 + (chunk - 1) * 0.6;

  // ---- The crosswalk, lit by each car that crosses it.
  const [cx, cy] = lane(CROSS);
  const lit = at((t) => {
    let v = 0.12;
    for (const i of cars) {
      const dt = t - reachCross(i);
      v = Math.max(v, dt < 0 ? 1 + dt / 0.12 : Math.max(0, 1 - dt / 0.6) ** 2);
    }
    return clamp01(v);
  });
  fx.shape(zebra, {
    name: 'crosswalk', pos: [cx, cy], size: 1.5, rot: heading(CROSS), color: 'secondary', color2: 'accent', color3: 'core', glow: 0.7,
    close: { size: keys([0, 1], [0.6, 0]) },
    p: { bars: 5, len: 0.8, span: 0.8, fat: 0.5, lit },
  });

  // ---- The red ribbon: the queue's lamps joined into one band along the lane. It grows back from the front car as
  // the others brake in behind, and is eaten from the front as the cars go. It is a ribbon on the lane, so nothing
  // blows it off it.
  const aStart = stop(n - 1) - run;
  const aEnd = stop(0);
  const span = aEnd - aStart;
  const front = (t: number): number => {
    const gone = cars.filter((i) => t >= go(i)).length;
    if (gone === 0) return Math.min(aEnd, place(0, t));
    if (gone >= n) return stop(n - 1);
    return lerp(stop(gone - 1), stop(gone), ease.smooth(clamp01((t - go(gone - 1)) / 0.3)));
  };
  const back = (t: number): number => {
    const rear = cars.filter((i) => t >= arrive(i)).length - 1;
    return rear < 0 ? aStart : Math.min(aEnd, place(rear, t));
  };
  fx.ribbon({
    name: 'ribbon', dur: CYCLE, path: (s) => lane(lerp(aStart, aEnd, s)),
    head: at((t) => (front(t) - aStart) / span), tail: at((t) => (back(t) - aStart) / span),
    width: fx.p.ribbon * wide * k, taper: (s) => 0.35 + 0.65 * Math.sqrt(s),
    color: ['secondary', 'bad', 'bad'], alpha: 0.95, glow: 1, segments: 40,
    close: SHUT,
  });

  // ---- Each car's own thin line: it grows behind the car from the moment it pulls away, holds `streak` units long
  // while the car travels, then is drawn in from its tail over `fade` seconds.
  for (const i of cars) {
    const a0 = stop(i);
    const dist = EXIT - a0;
    const head = (t: number): number => Math.min(EXIT, place(i, t));
    const tail = (t: number): number => {
      const kept = Math.max(a0, EXIT - fx.p.streak);
      if (t <= reachExit(i)) return Math.max(a0, head(t) - fx.p.streak);
      return lerp(kept, EXIT, ease.in(clamp01((t - reachExit(i)) / fx.p.fade)));
    };
    const role = COLOURS[i % COLOURS.length] ?? 'bad';
    fx.ribbon({
      name: 'lines', dur: CYCLE, path: (s) => lane(lerp(a0, EXIT, s)),
      head: at((t) => (head(t) - a0) / dist), tail: at((t) => (tail(t) - a0) / dist),
      width: fx.p.thread * wide * k, color: [role, role, 'core'], alpha: 0.95, glow: 1, segments: 36,
      close: SHUT,
    });
  }

  // ---- The lamps: a pair of tail lights on each car, bright while it brakes, shrinking away as it leaves the junction.
  const rad = chunky(fx.p.lamp);
  for (const i of cars) {
    const grow = at((t) => {
      const showing = clamp01((t - arrive(i)) / 0.2);
      const leaving = clamp01((EXIT - place(i, t)) / 1.4);
      const braking = t < go(i) ? 1.2 : lerp(1.2, 0.85, clamp01((t - go(i)) / 0.2));
      return showing * leaving * braking * k;
    });
    fx.shape(taillamps, {
      name: 'lamps', pos: (u) => lane(place(i, u * CYCLE)), size: grow, rot: (u) => heading(place(i, u * CYCLE)),
      color: 'bad', color2: 'core', glow: 1, close: { size: keys([0, 1], [0.6, 0]) },
      p: { gap: 0.24, radius: rad },
    });
  }

  // ---- The signal beside the stop line: red while they wait, green when they go.
  const post = side(0.2, 1.5);
  const sig = chunky(fx.p.lamp * 1.5) / 0.5;
  const phase = (red: boolean) => at((t) => ((t < GREEN - 0.05) === red ? sig * k : 0));
  fx.shape(disc, {
    name: 'signal', pos: post, size: phase(true), color: 'bad', color2: 'core', glow: 1,
    close: { size: keys([0, 1], [0.6, 0]) }, p: { radius: 0.5, hole: -1 },
  });
  fx.shape(disc, {
    name: 'signal', pos: post, size: phase(false), color: 'good', color2: 'core', glow: 1,
    close: { size: keys([0, 1], [0.6, 0]) }, p: { radius: 0.5, hole: -1 },
  });

  // ---- Glints thrown off the crosswalk as each car goes over it.
  if (!calm && fx.p.glints > 0) {
    const from = side(CROSS, -1);
    const to = side(CROSS, 1);
    for (const i of cars) {
      fx.sprites({
        name: 'glints', at: reachCross(i), dur: CYCLE, sprite: 'spark', count: fx.p.glints * fx.intensity, life: [0.25, 0.5],
        from: { shape: 'line', from, to }, dir: heading(CROSS), spread: 1.2, speed: [1, 3.5], drag: 4,
        size: [0.05, 0.09], aspect: [2, 4], sizeOver: fall(0.3), color: ['accent', 'core', 'bad'], glow: 1,
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
  }

  fx.sound('whoosh', { at: GREEN, volume: 0.5 });
}

export default defineEffect({
  id: 'shadow.night-city',
  title: 'Night traffic ribbon',
  category: 'shadow',
  use: 'A city junction at night: brake lights queue into a red ribbon bending toward the crosswalk, then each car leaves its own thin line when the light turns green. Place it where the road meets the crossing.',
  find: {
    en: ['night city', 'traffic light trails', 'brake lights', 'tail lights', 'long exposure traffic', 'red light ribbon', 'junction at night', 'crosswalk'],
    zh: ['夜晚城市', '车灯轨迹', '刹车灯', '尾灯', '红绿灯', '斑马线', '车流光轨'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: CYCLE,
  release: 0.6,
  attack: 0.4,
  extent: 5.5,
  center: [-0.8, 1.2],
  extentMax: 6.3,
  params: {
    cars: { default: 5, min: 2, max: 7, about: 'Cars in the queue, each with its own pair of lamps and its own thin line.' },
    spacing: { default: 0.75, min: 0.45, max: 1.05, about: 'Distance between one car\'s lamps and the next, in units: lamp spacing. 0.45 packs the queue tight, 1.05 spreads it out.' },
    lamp: { default: 0.15, min: 0.07, max: 0.26, about: 'Radius of each tail lamp in units; the signal is a little bigger.' },
    ribbon: { default: 0.3, min: 0.1, max: 0.55, about: 'Width of the red ribbon that joins the queue, in units.' },
    thread: { default: 0.12, min: 0.06, max: 0.22, about: 'Width of the thin line each car leaves behind, in units.' },
    streak: { default: 3.2, min: 0.8, max: 8, about: 'How long each car\'s line is, in units behind the car: streak length. 8 holds the whole road.' },
    fade: { default: 0.7, min: 0.25, max: 1.4, about: 'Seconds each car\'s line takes to draw back in once the car has gone: fade time.' },
    stagger: { default: 0.12, min: 0.05, max: 0.22, about: 'Seconds between one car pulling away and the next when the light turns green.' },
    bend: { default: 0.7, min: 0, max: 1.3, about: 'How far the road turns toward the crosswalk, in radians; 0 is a straight road.' },
    glints: { default: 8, min: 0, max: 24, about: 'Sparks thrown off the crosswalk as each car goes over it; 0 for none.' },
  },
  variants: {
    rush: {
      about: 'Rush hour: a long, tight queue that pulls away almost together, leaving short fast lines.',
      params: { cars: 7, spacing: 0.5, stagger: 0.06, streak: 1.6, fade: 0.4 },
    },
    lone: {
      about: 'A near-empty road at 3 a.m.: two cars far apart, each with a long slow-fading line.',
      params: { cars: 2, spacing: 1.05, streak: 8, fade: 1.4, glints: 3 },
    },
    headlights: {
      about: 'Warm white headlamps coming the other way, with fat lines and no red.',
      colors: ['#fff1b0', '#ffc94a', '#ffffff'], params: { lamp: 0.18, thread: 0.18, ribbon: 0.32 },
    },
    teal: {
      about: 'A cool teal ribbon and lines under a wet neon haze, with fewer sparks.',
      colors: ['#2de8d0', '#3a7bff', '#c6fff4'], params: { glints: 3, bend: 1.1 },
    },
    quiet: {
      about: 'Only the queue and its ribbon: no crosswalk glints or signal, for a background city.',
      params: { glints: 0, thread: 0.06 }, parts: { signal: { off: true }, crosswalk: { off: true } }, volume: 0.4,
    },
  },
  source: 'night-city/red-ribbon-at-the-crossing',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
