import { clamp01, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { lampHalos, lampPosts, lamplighter } from '../../shapes/ambient-victorian.ts';

type Param = 'lamps' | 'spacing' | 'haloRadius' | 'flareSpeed' | 'round' | 'height' | 'corridor' | 'sparks';

/** Whole effect, seconds. */
const DUR = 5.2;
/** Seconds the street takes to rise at the start and sink away at the end. */
const RISE = 0.25;
const SINK = 0.55;
/** How far behind a lamp the lamplighter stands when his pole's end reaches it, and how far before the first lamp he starts, units. */
const REACH = 0.9;
const LEAD = 1.6;
/** Height of a lamp's flame above the top of its post, units. */
const FLAME = 0.2;

/** 1 while the street stands: rising out of the ground at the start and sinking into it over the end. */
const stand = (t: number): number => ease.out(clamp01(t / RISE)) * (1 - ease.in(clamp01((t - (DUR - SINK)) / (SINK - 0.08))));

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; big: number }

export default defineEffect({
  id: 'ambient.victorian',
  title: 'Lamplighter\'s rounds',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['posts', 'lamplighter'],
  use: 'Dusk falls on a gaslit street: a lamplighter walks along it and each lamp flares in turn, its halo widening until they merge into one golden corridor. Play it at the middle of the street, on the ground; it runs along x.',
  find: {
    en: ['lamplighter', 'street lamps', 'gas lamps', 'dusk', 'victorian street', 'lamps lighting', 'lantern', 'streetlight halo', 'evening'],
    zh: ['点灯人', '路灯', '煤气灯', '黄昏', '维多利亚', '街灯', '光晕'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once',
  duration: DUR,
  extent: 4.6,
  center: [-0.4, 1.9],
  // At six lamps 2.6 apart and halos 2.4 wide the row runs 6.5 units either side of the middle and its halos 2.4 beyond.
  extentMax: 9.6,
  source: 'victorian/halo-lamplighters-rounds',
  params: {
    lamps: { default: 4, min: 3, max: 6, about: 'How many street lamps stand in the row. Rounded to a whole number.' },
    spacing: { default: 1.8, min: 1.2, max: 2.6, about: 'Distance between neighbouring lamp poles, in units.' },
    haloRadius: { default: 1.5, min: 0.7, max: 2.4, about: 'How wide each lamp\'s halo grows, in units: small halos stay apart, large ones overlap into a corridor.' },
    flareSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast each flame flares up when it is lit, and how quickly its halo gathers: slow is a flame catching, fast a flash.' },
    round: { default: 2.1, min: 1.2, max: 3, about: 'Seconds the lamplighter takes to go from the first lamp to the last.' },
    height: { default: 3, min: 2.2, max: 3.8, about: 'Height of the lamp posts, in units.' },
    corridor: { default: 0.7, min: 0, max: 1, about: 'How strongly the merged halos lie along the ground as a lit corridor; 0 for none.' },
    sparks: { default: 8, min: 0, max: 18, about: 'Sparks that jump from each lamp as it catches; 0 for none.' },
  },
  variants: {
    gaslit: {
      about: 'Cold green gaslight: pale lamps that flash on quickly and leave a sickly corridor.',
      colors: ['#b9f08a', '#5fa858', '#e4ffbc', '#f4ffd8'], params: { flareSpeed: 1.8, sparks: 3, corridor: 1 },
    },
    festival: {
      about: 'A festival street: six close lamps with big pink halos and plenty of sparks.',
      colors: ['#ff6fa8', '#ffb347', '#ffe08a', '#fff4d0'], params: { lamps: 6, spacing: 1.3, haloRadius: 1.8, sparks: 16, round: 1.6 },
    },
    foggy: {
      about: 'A fog-bound street: slow flames and wide, dim halos that blur together at once.',
      params: { haloRadius: 2.3, flareSpeed: 0.55, sparks: 0, round: 2.8, corridor: 1 }, opacity: 0.85,
      parts: { lamplighter: { opacity: 0.7 } },
    },
    moonlit: {
      about: 'A moonlit street of cold blue lamps with narrow halos and no corridor on the ground.',
      colors: ['#9ec8ff', '#4a74c8', '#d6e8ff', '#f4f9ff'], params: { haloRadius: 0.9, corridor: 0, sparks: 4, height: 3.6 },
    },
    hasty: {
      about: 'A lamplighter in a hurry: he runs the street and the lamps catch in a rush.',
      params: { round: 1.2, flareSpeed: 2, sparks: 14, spacing: 2.2 },
    },
    frozen: {
      about: 'Frozen ice-blue lamps flaring sharply in steady rhythm, shedding bright frost halos and icy sparks with no lamplighter.',
      colors: ['#5ce6ff', '#9cd4f2', '#e0fcff', '#ffffff'],
      params: { lamps: 5, spacing: 1.55, haloRadius: 1.35, flareSpeed: 2, round: 2, height: 2.8, corridor: 0.75, sparks: 16 },
      glow: 1.35,
      parts: { lamplighter: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const N = Math.max(3, Math.round(fx.p.lamps));
    const S = fx.p.spacing;
    const H = fx.p.height;
    const R = fx.p.haloRadius;
    const ROUND = fx.p.round;
    const STEP = ROUND / (N - 1);
    const SPEED = S / STEP;
    const FIRST = (LEAD - REACH) / SPEED;
    const GROW = 1.1 / fx.p.flareSpeed;
    const lit = (i: number): number => FIRST + i * STEP;
    const lampX = (i: number): number => (i - (N - 1) / 2) * S;
    const lanternY = H + FLAME;
    const lastLit = lit(N - 1);

    // The lamp posts: all in one shape, each lighting when the lamplighter's pole reaches it.
    const hx = ((N - 1) * S) / 2 + 0.5;
    const hy = (H + 0.85) / 2;
    fx.shape(lampPosts, {
      name: 'posts', pos: [0, hy - 0.15], size: [hx, hy], color: 'secondary', color2: 'primary', color3: 'accent', alpha: fall(0.93),
      p: { count: N, spacing: S, height: H, first: FIRST, step: STEP, flare: fx.p.flareSpeed, rise: (u) => stand(u * DUR) },
    });

    // The halos round the lanterns, widening until they meet.
    const room = R * 1.3 + 0.1;
    const halo = { count: N, spacing: S, radius: R, first: FIRST, step: STEP, grow: GROW };
    const fade = (u: number): number => 1 - ease.in(clamp01((u * DUR - (DUR - SINK)) / (SINK - 0.08)));
    fx.shape(lampHalos, {
      name: 'halos', pos: [0, lanternY], size: [hx + room, room], color: 'primary', color2: 'accent', color3: 'core', alpha: fall(0.93),
      p: { ...halo, flat: 1, scale: fade },
    });

    // The same halos lying on the ground, so the street between the lamps fills with light: a corridor.
    if (fx.p.corridor > 0) {
      fx.shape(lampHalos, {
        name: 'corridor', space: 'ground', pos: [0, 0], size: [hx + room, room * 0.8], color: 'primary', color2: 'accent', color3: 'core',
        alpha: (u) => fx.p.corridor * 0.9 * fall(0.93)(u),
        p: { ...halo, radius: R * 1.15, flat: 0.7, scale: fade },
      });
    }

    // The lamplighter, walking along the street and stopping at the last lamp. His taper burns brighter at each lamp.
    const x0 = lampX(0) - LEAD;
    const xEnd = lampX(N - 1) - REACH + 0.35;
    const walkX = (t: number): number => Math.min(xEnd, x0 + SPEED * t);
    const tip = (t: number): number => {
      let b = 0;
      for (let i = 0; i < N; i += 1) b = Math.max(b, Math.exp(-Math.abs(t - lit(i)) * 7));
      return b;
    };
    fx.shape(lamplighter, {
      name: 'lamplighter', pos: (u) => [walkX(u * DUR) + 0.3, 1.0], size: [1, 1.1], color: 'secondary', color2: 'accent', color3: 'core',
      alpha: (u) => (u * DUR > lastLit + 1.2 ? fall(0, ease.in)((u * DUR - lastLit - 1.2) / (DUR - lastLit - 1.2)) : 1),
      p: {
        phase: (u) => walkX(u * DUR) * 5.5,
        tip: (u) => tip(u * DUR),
        rise: (u) => {
          const t = u * DUR;
          return stand(t) * (t > lastLit + 1.2 ? 1 - ease.in(clamp01((t - lastLit - 1.2) / 0.5)) : 1);
        },
      },
    });

    // Sparks that jump from each lantern as it catches.
    if (fx.p.sparks >= 1) {
      const per = fx.p.sparks;
      fx.sim<{ list: Spark[]; next: number }>({
        name: 'sparks',
        init: () => ({ list: [], next: 0 }),
        step(s, dt, t, rng, io) {
          while (s.next < N && lit(s.next) <= t) {
            const count = Math.round(per * n * io.density);
            for (let k = 0; k < count; k += 1) {
              const a = Math.PI / 2 + rng.range(-1.1, 1.1);
              const v = rng.range(1.2, 3.4);
              s.list.push({ x: lampX(s.next), y: lanternY + 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rng.range(0.35, 0.8), big: rng.range(0.05, 0.1) });
            }
            s.next += 1;
          }
          for (const p of s.list) {
            p.age += dt;
            p.vy -= 6 * io.gravity * dt;
            p.vx += io.wind * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
          s.list = s.list.filter((p) => p.age < p.life);
        },
        draw(s, pen) {
          for (const p of s.list) {
            const u = p.age / p.life;
            pen.mark({
              x: p.x, y: p.y, size: p.big * (1 - u * u), sprite: 'spark', color: u < 0.35 ? 'core' : 'accent',
              rot: Math.atan2(p.vy, p.vx), aspect: 2.4, alpha: 1 - u * u * 0.5, glow: 1,
            });
          }
        },
      });
    }

    // A light that follows the lamps catching: warm and growing.
    fx.light({
      name: 'light', color: 'primary', radius: 3 + (N * S) / 2, pos: [0, lanternY],
      intensity: (u) => ramp(0, 1.6, ease.smooth)(clamp01((u * DUR - FIRST) / (lastLit + GROW - FIRST))) * fade(u),
    });

    // The lamps catching: a soft pop for each, and a sweep when the corridor is whole.
    for (let i = 0; i < N; i += 1) fx.sound('pop', { at: lit(i), volume: 0.4, pitch: 1.1 + 0.04 * i });
    fx.sound('sparkle', { at: lastLit + 0.2, volume: 0.5 });
    fx.sound('sweep', { at: lastLit + GROW * 0.5, volume: 0.35, pitch: 0.8 });
    fx.signal('lit', lastLit + GROW);
  },
});
