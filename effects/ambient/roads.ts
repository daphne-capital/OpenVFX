import { defineEffect } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'lanes' | 'traffic' | 'exposure' | 'streakFade' | 'beam' | 'drift' | 'reach' | 'laneWidth';

// Two seconds: a whole number of drawings in the stepped themes, so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.6;
// Seconds a car takes to cross the whole road: the period, or half or a third of it, so every layer closes its loop.
const CROSSINGS = [2, 1, 2 / 3] as const;

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** The fraction of the path a streak's head and tail have reached at time v (0..1): both start and end at an end. */
function sweep(v: number, e: number): { head: number; tail: number } {
  const x = v * (1 + e);
  return { head: Math.min(1, x), tail: Math.max(0, x - e) };
}

/** Both versions share one builder; `calm` is the reduced-motion one: a still long-exposure photograph of the road. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.lanes);
  const cars = calm ? 1 : Math.round(fx.p.traffic);
  const X = fx.p.reach;
  const lw = fx.p.laneWidth;
  const beam = 0.13 * fx.p.beam;
  const soft = fx.look.edge > 0.2;
  const laneY = (i: number): number => (i - (n - 1) / 2) * lw;
  const lowest = laneY(0);
  const highest = laneY(n - 1);
  const heads = Math.floor(n / 2);

  // ---- The soft haze of light over the road, on themes that can show it.
  if (soft) {
    fx.shape(glow, {
      name: 'haze', size: [X * 1.1, (n * lw) / 2 + 0.3], color: 'primary', color2: 'core', glow: 1, alpha: 0.22, p: { radius: 1, power: 1.5 },
    });
  }

  // ---- The lane dividers: still, thin dashes of the road itself.
  for (let i = 1; i < n; i += 1) {
    const y = (laneY(i) + laneY(i - 1)) / 2;
    fx.ribbon({
      name: 'lanes', dur: PERIOD, loop: true, path: (s) => [-X + 2 * X * s, y],
      head: calm ? 1 : (u) => sweep(u, 0.9).head, tail: calm ? 0.1 : (u) => sweep(u, 0.9).tail,
      width: 0.03, color: 'secondary', alpha: 1, segments: 8,
    });
  }

  // ---- The traffic: each car is two lights whose streak runs from one end of the road to the other and back round
  // to the start. Every car has its own speed, its own start and its own length of exposure.
  for (let i = 0; i < n; i += 1) {
    const toCamera = i >= n - heads;
    const colour: Role[] = toCamera ? ['secondary', 'primary', 'core'] : ['secondary', 'accent'];
    for (let c = 0; c < cars; c += 1) {
      const r0 = fx.rand.next();
      const r1 = fx.rand.next();
      const r2 = fx.rand.next();
      const dur = CROSSINGS[Math.min(2, Math.floor(r0 * 3))] ?? 2;
      const e = fx.p.exposure * (0.7 + 0.6 * r1);
      const phase = (c + r2) / cars;
      for (const side of [-1, 1]) {
        const y = laneY(i) + side * lw * 0.18;
        const dir = toCamera ? -1 : 1;
        fx.ribbon({
          name: toCamera ? 'headlights' : 'taillights', dur, loop: true,
          path: (s) => [dir * (X - 2 * X * s), y],
          head: calm ? sweep(phase, e).head : (u) => sweep((u + phase) % 1, e).head,
          tail: calm ? sweep(phase, e).tail : (u) => sweep((u + phase) % 1, e).tail,
          width: beam * (toCamera ? 1 : 0.8), taper: (s) => s ** fx.p.streakFade, color: colour, alpha: 1, glow: 1, segments: 8,
        });
      }
    }
  }

  // ---- The swerve: one pair of lights drifts sideways across the lanes and bends into a slanted ribbon.
  const from = highest - lw * 0.0;
  const to = Math.max(lowest, from - fx.p.drift * lw);
  const swerveE = Math.min(0.9, fx.p.exposure * 1.6);
  const swervePhase = 0.2;
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'swerve', dur: PERIOD, loop: true,
      path: (s) => {
        const x = X - 2 * X * s;
        return [-x, from + (to - from) * smooth((s - 0.3) / 0.4) + side * lw * 0.18];
      },
      head: calm ? sweep(0.55, swerveE).head : (u) => sweep((u + swervePhase) % 1, swerveE).head,
      tail: calm ? sweep(0.55, swerveE).tail : (u) => sweep((u + swervePhase) % 1, swerveE).tail,
      width: beam * 2.2, taper: (s) => s ** fx.p.streakFade, color: ['primary', 'core'], alpha: 1, glow: 1, segments: 16,
    });
  }

  fx.light({ name: 'glow', pos: [0, 0], color: 'primary', intensity: (u) => 0.7 + (calm ? 0 : 0.15 * Math.sin(u * 2 * Math.PI * 2)), radius: X });
  fx.sound('whoosh', { loop: true, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.roads',
  title: 'Long-exposure road',
  category: 'ambient',
  use: 'A busy road at night as a long photograph shows it: headlights and taillights drawn into streaks, one pair of lights drifting across the lanes. Play it behind a city or highway scene and stop it when the scene ends.',
  find: {
    en: ['highway', 'traffic', 'light trails', 'long exposure', 'headlights', 'road at night', 'lane change', 'car streaks', 'freeway', 'light streaks'],
    zh: ['公路', '车流', '光轨', '长曝光', '车灯', '夜间公路', '变道', '高速公路'],
  },
  events: [],
  source: 'roads/lane-change-smear',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 3.5,
  extentMax: 5.5,
  params: {
    lanes: { default: 4, min: 2, max: 6, about: 'How many lanes the road has; rounded to a whole number.' },
    traffic: { default: 3, min: 1, max: 4, about: 'Cars in each lane at once; rounded to a whole number.' },
    exposure: { default: 0.5, min: 0.15, max: 0.8, about: 'How long the exposure is: the length of each streak as a share of the road, 0.8 nearly end to end.' },
    streakFade: { default: 1.2, min: 0.4, max: 3, about: 'How a streak thins away behind its light: low stays thick to its tail, high ends in a needle.' },
    beam: { default: 1, min: 0.5, max: 2, about: 'Thickness of the light trails; 2 is twice as thick.' },
    drift: { default: 1.8, min: 0.6, max: 3.5, about: 'How many lanes the swerving pair of lights crosses.' },
    reach: { default: 3, min: 1.5, max: 5, about: 'Half the length of the road in view, in units.' },
    laneWidth: { default: 0.8, min: 0.5, max: 1.3, about: 'Width of one lane, in units.' },
  },
  variants: {
    highway: {
      about: 'A wide six-lane highway with heavy traffic and long, thin streaks.',
      params: { lanes: 6, traffic: 4, exposure: 0.6, beam: 0.6, streakFade: 2 },
    },
    backroad: {
      about: 'A quiet two-lane road: a few cars, short thick streaks and a gentle drift.',
      params: { lanes: 2, traffic: 1, exposure: 0.22, beam: 1.4, drift: 1 }, speed: 0.7,
    },
    sodium: {
      about: 'Orange city lights: an amber road with soft streaks.',
      colors: ['#ffa530', '#b3420f', '#ffe3a0'], params: { streakFade: 0.6, beam: 1.2 },
    },
    rain: {
      about: 'A cold, wet-night road: blue-white lights with a long, razor-thin exposure.',
      colors: ['#2f7bff', '#0a2468', '#5fa8ff'], params: { exposure: 0.75, beam: 0.95, streakFade: 2.2, traffic: 4 },
    },
    pileup: {
      about: 'A swerving cluster: the drifting lights cross the whole road with a big smear.',
      params: { drift: 3.5, exposure: 0.55, beam: 1.6, lanes: 5 }, parts: { lanes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
