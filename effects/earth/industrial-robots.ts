import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx, Role, SimIo } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { weldArm, weldPlate } from '../../shapes/earth-industrial-robots.ts';

/** One round of two passes. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.6;
// The cell is built in "arm units"; the reach parameter scales them all to world units. The quad is QX by QY of them,
// centred on (CX, CY), which holds the plate, the arm on its pedestal and its highest reach.
const QX = 2.3;
const QY = 2.8;
const CX = 0;
const CY = -0.35;
// Where the arm's shoulder sits, in arm units, and the length of each of its two links.
const BASE = -1.9;
const LINK = 1.92;
// Half-size of the steel plate.
const HX = 1.75;
const HY = 1;
// Seconds into the round: the first pass runs from START to START + PASS, the second from SECOND to SECOND + PASS.
const START = 0.1;
const PASS = 1;
const SECOND = 1.3;

const PARAMS = {
  reach: { default: 1, min: 0.7, max: 1.5, about: 'Size of the cell: the arm, the plate and the seams, as a share of the usual.' },
  spacing: { default: 0.6, min: 0.3, max: 1, about: 'Distance between the two seams, in arm units: close together or far apart.' },
  seam: { default: 1, min: 0.6, max: 1.2, about: 'Length of each seam, as a share of the usual: a short tack or a full run.' },
  sparks: { default: 50, min: 0, max: 120, about: 'Sparks thrown off the torch each second it is welding; 0 for none.' },
  throw: { default: 1, min: 0.6, max: 1.6, about: 'How hard the sparks are thrown: a low shower or a high fountain.' },
  cooling: { default: 0.5, min: 0.2, max: 0.7, about: 'Seconds a bead takes to cool from white-hot to dull: short beads or a long glowing trail.' },
  bead: { default: 1, min: 0.5, max: 2, about: 'Thickness of the weld bead, as a share of the usual.' },
  torch: { default: 1, min: 0.6, max: 1.8, about: 'Size of the arc at the torch tip.' },
} as const;

type ParamKey = keyof typeof PARAMS;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number }
interface State { sparks: Spark[]; owed: number }

function make(fx: Fx<ParamKey>, calm: boolean): void {
  const r = fx.p.reach;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const len = 1.3 * fx.p.seam;
  const y1 = fx.p.spacing / 2;
  const y2 = -fx.p.spacing / 2;
  const cool = fx.p.cooling;

  // Collapse cleanly well before the release finishes so stepped flat themes show zero ghost on the last frame.
  // Arc and beads cut out first so they never float detached outside the shrinking plate and arm.
  const shrinkEnd = (u: number): number => Math.max(0, 1 - ease.in(Math.min(1, u / 0.65)));
  const fadeEnd = (u: number): number => Math.max(0, 1 - Math.min(1, u / 0.55));
  const arcEnd = (u: number): number => Math.max(0, 1 - Math.min(1, u / 0.14));
  const beadEnd = (u: number): number => Math.max(0, 1 - ease.in(Math.min(1, u / 0.28)));
  const end = soft ? { size: shrinkEnd, alpha: fadeEnd } : { size: shrinkEnd };
  const arcClose = soft ? { size: arcEnd, alpha: arcEnd } : { size: arcEnd };
  const beadClose = { size: beadEnd, alpha: (u: number): number => (soft ? beadEnd(u) : u < 0.28 ? 1 : 0) };

  /**
   * Where the torch tip is `t` seconds into the round, in arm units, and whether the arc is lit: it comes down on the
   * left end of the first seam, runs it left to right, hops over to the right end of the second, runs it back and
   * lifts away to where it started.
   */
  const tip = (time: number): { x: number; y: number; on: number } => {
    const t = ((time % PERIOD) + PERIOD) % PERIOD;
    if (t < START) return { x: -len, y: y1 + 0.22 * (1 - ease.out(t / START)), on: 0 };
    if (t < START + PASS) return { x: -len + 2 * len * ((t - START) / PASS), y: y1, on: 1 };
    if (t < SECOND) {
      const k = (t - START - PASS) / (SECOND - START - PASS);
      return { x: len, y: y1 + (y2 - y1) * ease.smooth(k) + 0.26 * Math.sin(Math.PI * k), on: 0 };
    }
    if (t < SECOND + PASS) return { x: len - 2 * len * ((t - SECOND) / PASS), y: y2, on: 1 };
    const k = (t - SECOND - PASS) / (PERIOD - SECOND - PASS);
    return { x: -len, y: y2 + (y1 + 0.22 - y2) * ease.smooth(k) + 0.18 * Math.sin(Math.PI * k), on: 0 };
  };
  const quad = { qx: QX, qy: QY, cx: CX, cy: CY };
  const worldSize = [QX * r, QY * r] as const;
  const worldPos: [number, number] = [CX * r, CY * r];

  fx.shape(weldPlate, {
    name: 'plate', pos: worldPos, size: worldSize, color: 'secondary', color2: 'accent', color3: 'core', glow: 0.2, close: end,
    p: { ...quad, hx: HX, hy: HY, seam1: y1, seam2: y2, len },
  });

  // The two beads: a band laid along each seam behind the torch, hot at the torch and cooling away from it. Both run on
  // the full PERIOD so they stay locked in phase with the arm across every loop; tail closes up to head when cool.
  const bead = (start: number, y: number, dir: number) => {
    fx.ribbon({
      name: 'bead',
      path: (s) => [dir * (-len + 2 * len * s) * r, y * r],
      head: (u) => clamp01((u * PERIOD - start) / PASS),
      tail: (u) => clamp01((u * PERIOD - start - cool) / PASS),
      width: 0.14 * r * fx.p.bead * Math.max(1, 0.8 * chunk), taper: () => 1,
      color: ['accent', 'gold', 'core'], alpha: 1, glow: 0.9, segments: 24, close: beadClose,
    });
  };
  bead(START, y1, 1);
  bead(SECOND, y2, -1);

  fx.shape(weldArm, {
    name: 'arm', pos: worldPos, size: worldSize, color: 'primary', color2: 'accent', color3: 'core', glow: 0.2, close: end,
    p: { ...quad, tx: (u) => tip(u * PERIOD).x, ty: (u) => tip(u * PERIOD).y, base: BASE, link: LINK },
  });

  // The arc: a bright star at the torch tip, flickering while it burns (steady in reduced motion), with a soft halo in soft themes.
  const lit = (u: number): number => tip(u * PERIOD).on;
  const at = (u: number): [number, number] => {
    const p = tip(u * PERIOD);
    return [p.x * r, p.y * r];
  };
  if (soft) {
    fx.shape(glow, {
      name: 'arc', pos: at, size: (u) => 0.95 * r * fx.p.torch * lit(u), color: 'primary', color2: 'core', glow: 1, alpha: (u) => (calm ? 0.55 : 0.75) * lit(u), p: { power: 1.6 },
      close: { alpha: arcEnd },
    });
  }
  fx.shape(burst, {
    name: 'arc', pos: at,
    size: (u) => (calm ? 0.34 : 0.44) * r * fx.p.torch * lit(u) * (calm ? 1 : 0.84 + 0.16 * Math.sin(u * 900)),
    rot: (u) => (calm ? 0.3 : u * 36),
    color: 'core', color2: 'accent', glow: 1, alpha: lit,
    p: { spikes: 7, sharp: 1.25, inner: 0.34, jitter: calm ? 0.1 : 0.4 }, close: arcClose,
  });

  // Sparks off the tip while the arc is lit, thrown up and out with air drag and falling back under gravity and wind.
  const sparkSim = (s: State, dt: number, t: number, rng: { range(a: number, b: number): number }, io: SimIo): void => {
    const p = tip(t);
    const rate = fx.p.sparks * n * io.density * (calm ? 0.4 : 1);
    if (p.on > 0 && !io.stopped) s.owed += rate * dt;
    while (s.owed >= 1 && s.sparks.length < 260) {
      s.owed -= 1;
      const a = Math.PI / 2 + rng.range(-0.9, 0.9);
      const v = rng.range(1.8, 3.8) * fx.p.throw * (calm ? 0.65 : 1) * r;
      s.sparks.push({ x: p.x * r, y: p.y * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rng.range(0.2, 0.44), r: rng.range(0, 1) });
    }
    const floor = io.floor;
    const damp = Math.exp(-1.8 * dt);
    const ageRate = io.stopped ? 2.4 : 1;
    for (const k of s.sparks) {
      k.age += dt * ageRate;
      k.vx = k.vx * damp + io.wind * dt;
      k.vy = k.vy * damp - 11 * r * io.gravity * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (floor && k.y < floor.y) {
        k.y = floor.y;
        k.vy = -k.vy * floor.bounce;
        k.vx *= floor.friction;
      }
    }
    s.sparks = s.sparks.filter((k) => k.age < k.life);
  };
  fx.sim<State>({
    name: 'sparks',
    init: () => ({ sparks: [], owed: 0 }),
    step: (s, dt, t, rng, io) => sparkSim(s, dt, t, rng, io),
    draw: (s, pen, _t, io) => {
      const stopScale = io.stopped ? Math.max(0, 1 - io.sinceStop / (RELEASE * 0.55)) : 1;
      if (stopScale <= 0) return;
      for (const k of s.sparks) {
        const a = k.age / k.life;
        const sz = (0.065 + 0.05 * k.r) * r * (1 - a * a) * stopScale;
        if (sz > 0.005) {
          const color: Role = k.r < 0.4 ? 'core' : k.r < 0.72 ? 'gold' : 'accent';
          pen.mark({
            x: k.x, y: k.y, size: sz, sprite: 'spark', color, alpha: soft ? (1 - a * a) * stopScale : 1,
            rot: Math.atan2(k.vy, k.vx), aspect: 2.8, glow: 1, rand: k.r,
          });
        }
      }
    },
  });

  // The arc lights the cell while it burns.
  fx.light({ name: 'light', pos: [0, 0], color: 'primary', radius: 5 * r, intensity: (u) => (calm ? 0.7 : 1.2) * lit(u) });
  fx.sound('zap', { loop: true, volume: 0.25, pitch: 0.5 });
}

export default defineEffect({
  id: 'earth.industrial-robots',
  title: 'Welding arm',
  category: 'earth',
  kind: 'figure',
  objects: ['plate', 'arm'],
  use: 'A robot arm welds seams on a steel panel in a factory or workshop, leaving glowing beads and throwing sparks. Play it as a looping prop and stop it when the work is done.',
  find: {
    en: ['welding robot', 'robot arm', 'welding arm', 'factory', 'industrial robot', 'weld sparks', 'assembly line', 'arc welding'],
    zh: ['焊接机器人', '机械臂', '工厂', '焊接火花', '工业机器人'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: QY,
  center: [CX, CY],
  extentMax: 4.5,
  source: 'industrial-robots/arc-ballet',
  params: PARAMS,
  variants: {
    heavy: {
      about: 'A heavy plant: a big cell with a thick bead that stays hot a long time and a fountain of sparks.',
      params: { reach: 1.3, bead: 1.8, cooling: 0.7, sparks: 100, throw: 1.4 },
    },
    precise: {
      about: 'A precision cell: a small arm, a thin bead close to its neighbour and only a few fine sparks.',
      params: { reach: 0.8, bead: 0.55, spacing: 0.35, sparks: 14, torch: 0.7 },
    },
    plasma: {
      about: 'A plasma cutter: a cold blue-white arc and a bead that cools to violet, with a high spray.',
      colors: ['#6fb4ff', '#3a3f7a', '#a46bff'],
      params: { sparks: 80, throw: 1.5, torch: 1.4 },
    },
    quiet: {
      about: 'A slow idle cell: a calm slow weld with a modest arc, short tacks and only a few stray sparks.',
      speed: 0.65,
      params: { sparks: 6, torch: 0.65, cooling: 0.25, seam: 0.65 },
      parts: { light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
