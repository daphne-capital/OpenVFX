import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Paint } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

// The whole run, in seconds. Fixed: the number of strides changes how fast they come, not how long the effect lasts.
const RUN = 1.5;
// Length of the thigh and of the shin, of the foot, and of the body above the hip, in units.
const LEG = 0.42;
const FOOT = 0.22;
const TORSO = 0.6;
// Upper arm and forearm.
const ARM = 0.3;
// A flat foot's ankle sits this far (radians) above the line from toe to heel.
const PITCH = 0.52;
// Seconds the runner takes to tip forward before the first heel leaves the ground.
const TIP = 0.36;
// Seconds at the end the figure shrinks away.
const OUT = 0.24;
// How far the foot lands ahead of the toe line, as a share of the foot, and the lift of a swinging foot.
const STEP_HEIGHT = 0.2;

interface Gait {
  /** Ankle x of each planted foot, one per footfall; footfalls 0 and 1 are the feet at the start, 0 the back one. */
  readonly ground: readonly number[];
  /** When each footfall lands. */
  readonly land: readonly number[];
  /** When the foot planted at each footfall leaves again (never, for the last two). */
  readonly leave: readonly number[];
  /** Seconds a swing takes, and the seconds the heel takes to peel before it. */
  readonly swing: number;
  readonly peel: readonly number[];
  readonly heel: number;
  readonly lean: number;
  readonly arms: number;
}

interface Foot {
  ax: number;
  ay: number;
  tx: number;
  ty: number;
}

interface Pose {
  hip: readonly [number, number];
  shoulder: readonly [number, number];
  head: readonly [number, number];
  /** Each leg: hip, knee, ankle, toe. */
  legs: readonly [readonly (readonly [number, number])[], readonly (readonly [number, number])[]];
  /** Each arm: shoulder, elbow, wrist. */
  arms: readonly [readonly (readonly [number, number])[], readonly (readonly [number, number])[]];
}

/** An element of a list that is known to be long enough. */
const num = (a: readonly number[], i: number): number => a[i] ?? 0;

function gaitOf(steps: number, stride: number, lengthen: number, heel: number, lean: number, arms: number): Gait {
  const count = steps + 2;
  const avail = RUN - OUT - 0.1 - TIP;
  const cadence = avail / (steps - 1 + 1.3);
  const swing = 1.3 * cadence;
  const base = 0.5 * stride;
  const ground: number[] = [0, 0.42];
  const land: number[] = [0, 0];
  for (let i = 2; i < count; i++) {
    ground.push(num(ground, i - 1) + base * (1 + (lengthen * (i - 2)) / Math.max(1, steps - 1)));
    land.push(TIP + swing + (i - 2) * cadence);
  }
  const leave: number[] = [];
  const peel: number[] = [];
  for (let i = 0; i < count; i++) {
    leave.push(i + 2 < count ? num(land, i + 2) - swing : Number.POSITIVE_INFINITY);
    peel.push(i === 0 ? TIP * 0.8 : 0.45 * cadence);
  }
  return { ground, land, leave, swing, peel, heel, lean, arms };
}

/** Where one foot is at time t. `parity` 0 is the back foot at the start, 1 the front one. */
function footAt(g: Gait, parity: number, t: number): Foot {
  let i = parity;
  while (i + 2 < g.ground.length && num(g.land, i + 2) <= t) i += 2;
  const toeX = num(g.ground, i) + FOOT * Math.cos(PITCH);
  const leaves = num(g.leave, i) || Number.POSITIVE_INFINITY;
  if (t < leaves) {
    const k = num(g.peel, i) || 0.1;
    const lift = g.heel * ease.in(clamp01((t - (leaves - k)) / k));
    return {
      ax: toeX - FOOT * Math.cos(PITCH + lift), ay: FOOT * Math.sin(PITCH + lift),
      tx: toeX, ty: 0,
    };
  }
  // Swinging to the next footfall: the heel comes down, the foot arcs over the ground.
  const lift = g.heel;
  const s = clamp01((t - leaves) / g.swing);
  const sm = ease.smooth(s);
  const fromX = toeX - FOOT * Math.cos(PITCH + lift);
  const fromY = FOOT * Math.sin(PITCH + lift);
  const toX = num(g.ground, i + 2);
  const toY = FOOT * Math.sin(PITCH);
  const ax = fromX + (toX - fromX) * sm;
  const ay = fromY + (toY - fromY) * sm + STEP_HEIGHT * Math.sin(Math.PI * s) * (0.8 + 0.4 * Math.min(1, (toX - num(g.ground, i)) / 1.4));
  const pitch = PITCH + lift * (1 - sm);
  return { ax, ay, tx: ax + FOOT * Math.cos(pitch), ty: ay - FOOT * Math.sin(pitch) };
}

function twoBone(hip: readonly [number, number], ank: readonly [number, number]): readonly [number, number] {
  const dx = ank[0] - hip[0];
  const dy = ank[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), 2 * LEG * 0.995);
  const dd = Math.max(1e-4, Math.hypot(dx, dy));
  const h = Math.sqrt(Math.max(0, LEG * LEG - (d / 2) * (d / 2)));
  return [hip[0] + dx / 2 - (h * dy) / dd, hip[1] + dy / 2 + (h * dx) / dd];
}

function poseAt(g: Gait, t: number): Pose {
  const a = footAt(g, 0, t);
  const b = footAt(g, 1, t);
  // Tips forward until the heel peels, then rises as the strides lengthen.
  const rise = clamp01((t - TIP) / (RUN - TIP - 0.2));
  const lean = t < TIP
    ? 0.08 + (g.lean - 0.08) * ease.inOut(t / TIP)
    : g.lean - (g.lean - 0.2) * ease.out(rise);
  const sinL = Math.sin(lean);
  const cosL = Math.cos(lean);
  const hx = (a.ax + b.ax) / 2 + 0.22 * sinL;
  const base = 0.76 + 0.05 * ease.out(clamp01(t / RUN));
  const room = (f: Foot): number => f.ay + Math.sqrt(Math.max(0.04, (2 * LEG * 0.97) ** 2 - (f.ax - hx) ** 2));
  const hy = Math.min(base, room(a), room(b));
  const hip: readonly [number, number] = [hx, hy];
  const shoulder: readonly [number, number] = [hx + TORSO * sinL, hy + TORSO * cosL];
  const head: readonly [number, number] = [shoulder[0] + 0.19 * sinL, shoulder[1] + 0.19 * cosL];
  const legOf = (f: Foot): readonly (readonly [number, number])[] => {
    const ank: readonly [number, number] = [f.ax, f.ay];
    return [hip, twoBone(hip, ank), ank, [f.tx, f.ty]];
  };
  // The arm opposite a foot goes ahead while that foot is behind the hip.
  const amp = (0.55 + 0.45 * ease.out(clamp01(t / TIP))) * g.arms;
  const armOf = (opposite: Foot): readonly (readonly [number, number])[] => {
    const rel = Math.max(-1, Math.min(1, (hx - opposite.ax) / 0.45));
    const swing = 0.95 * amp * rel + 0.1;
    const elbow: readonly [number, number] = [shoulder[0] + ARM * Math.sin(swing), shoulder[1] - ARM * Math.cos(swing)];
    const fore = swing + 1.3;
    return [shoulder, elbow, [elbow[0] + ARM * Math.sin(fore), elbow[1] - ARM * Math.cos(fore)]];
  };
  return { hip, shoulder, head, legs: [legOf(a), legOf(b)], arms: [armOf(a), armOf(b)] };
}

/** Point at s (0..1) along a poly-line whose bones keep the given length shares. */
function along(points: readonly (readonly [number, number])[], shares: readonly number[], s: number): readonly [number, number] {
  const first: readonly [number, number] = points[0] ?? [0, 0];
  let rest = clamp01(s);
  let found: readonly [number, number] | null = null;
  for (let i = 0; i < shares.length; i++) {
    const share = shares[i] ?? 1;
    const p = points[i] ?? first;
    const q = points[i + 1] ?? p;
    if (found === null && (rest <= share || i === shares.length - 1)) {
      const k = share > 0 ? Math.min(1, rest / share) : 1;
      found = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    }
    rest -= share;
  }
  return found ?? first;
}

const LEG_SHARES = [LEG / (2 * LEG + FOOT), LEG / (2 * LEG + FOOT), FOOT / (2 * LEG + FOOT)];
const ARM_SHARES = [0.5, 0.5];

/** A limb's width over the run: it grows in at the start and shrinks away at the end. */
const fadeOut = (u: number): number => 1 - ease.out(clamp01((u * RUN - (RUN - OUT)) / OUT));
const present = (u: number): number => ease.out(clamp01(u / 0.05)) * (1 - ease.in(clamp01((u * RUN - (RUN - OUT)) / OUT)));

export default defineEffect({
  id: 'ambient.kinetics',
  title: 'Motion and Momentum',
  category: 'ambient',
  kind: 'figure',
  objects: ['arms', 'legs', 'torso'],
  use: 'A character breaks into a run from standing: tipping forward, a heel peeling off and the strides lengthening. Play it at their starting feet, as a start-of-run flourish or a tutorial cue.',
  find: {
    en: ['first stride', 'run start', 'start running', 'sprint start', 'break into a run', 'accelerate', 'momentum', 'stride', 'runner', 'stick figure run', 'motion'],
    zh: ['起跑', '起步', '加速', '跑步', '步伐', '动量', '冲刺'],
  },
  events: ['dash', 'level.start'],
  timing: 'once',
  duration: RUN,
  extent: 2.6,
  // The runner covers ground along +x: the square that holds the whole run sits ahead of the starting feet.
  center: [2, 0.85],
  // Six longest strides, every one stretched to the full amount, carry the figure about 7 units on.
  extentMax: 5.3,
  source: 'kinetics/first-stride',
  params: {
    steps: { default: 4, min: 3, max: 6, about: 'Footfalls in the run; more of them come faster. Rounded to a whole number.' },
    stride: { default: 1, min: 0.7, max: 1.1, about: 'Length of the short opening steps, as a share of the usual length.' },
    lengthen: { default: 1.2, min: 0, max: 2, about: 'How much longer the last step is than the first, as a share of the first; 0 keeps every step the same.' },
    lean: { default: 0.55, min: 0.25, max: 0.85, about: 'How far the body tips forward at the start, in radians.' },
    heelLift: { default: 0.8, min: 0.3, max: 1.2, about: 'How far the back heel peels off the ground, in radians.' },
    armSwing: { default: 1, min: 0.4, max: 1.6, about: 'How hard the arms drive back and forth.' },
    limbs: { default: 1, min: 0.6, max: 1.7, about: 'Thickness of the body and its limbs, as a share of the usual width.' },
    wake: { default: 1, min: 0.3, max: 2, about: 'Length of the streak of speed behind the shoulders and hips, as a share of the usual length.' },
    dust: { default: 1, min: 0.3, max: 2.5, about: 'How much dust each footfall kicks up, as a share of the usual amount.' },
  },
  variants: {
    sprint: {
      about: 'An all-out sprint: six hard footfalls, a deep lean and a long streak of speed.',
      colors: ['#ff6a1f', '#ffc23a', '#fff1a8'], params: { steps: 6, lean: 0.8, lengthen: 1.8, armSwing: 1.5, wake: 1.8, heelLift: 1.1 },
    },
    jog: {
      about: 'A relaxed jog: three even, upright steps with gentle arms and almost no streak.',
      colors: ['#1fb487', '#0e7c86', '#7fe8c4'], params: { steps: 3, lean: 0.3, lengthen: 0.2, armSwing: 0.6, wake: 0.4, heelLift: 0.4, dust: 0.5 },
    },
    ghost: {
      about: 'A ghostly runner: a pale blue figure and streak, with no dust or ground rings.',
      colors: ['#2f7dff', '#7a5cff', '#00c8ff'], params: { limbs: 1.2, wake: 1.6 }, parts: { dust: { off: true }, footfalls: { off: true } },
    },
    lunge: {
      about: 'A heavy launch: a deep tip, a high heel, long strides and thick limbs throwing up dust.',
      colors: ['#c8372d', '#7a1f4a', '#ffb84d'], params: { lean: 0.85, heelLift: 1.2, stride: 1.1, limbs: 1.5, dust: 2.2, steps: 4 },
    },
    walkAway: {
      about: 'A calm walk away: three even, upright steps with the back heel peeling off each time, soft arms and a faint trail.',
      colors: ['#2a5d9e', '#3f7fd0', '#79b4ff'], params: { steps: 3, lean: 0.25, lengthen: 0, stride: 0.8, heelLift: 1.1, armSwing: 0.5, wake: 0.6, dust: 0.6, limbs: 1.2 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const steps = Math.round(fx.p.steps);
    const g = gaitOf(steps, fx.p.stride, fx.p.lengthen, fx.p.heelLift, fx.p.lean, fx.p.armSwing);
    const w = fx.p.limbs;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    // Thin bands break up in the flat themes, so every limb keeps at least a little body.
    const thick = (v: number): number => Math.max(v * w, 0.06 * Math.sqrt(chunk));
    const at = (u: number): number => u * RUN;
    const pose = (u: number): Pose => poseAt(g, at(u));
    // Paint: the torso is hot, the legs and arms main colours, the streak and dust the other two roles.
    const torsoPaint: Paint = ['core', 'primary'];
    const legPaint: Paint = ['primary', 'secondary'];
    const armPaint: Paint = ['accent', 'core'];
    const wakePaint: Paint = ['accent', 'secondary'];

    // ---- the streak of speed behind the runner, drawn first so the body is over it
    const trailLen = 0.34 * fx.p.wake;
    for (const [name, rise] of [['wake', 0.78], ['wake', 0.3]] as const) {
      fx.ribbon({
        name, segments: 24,
        path: (s, u) => {
          const p = poseAt(g, Math.max(0, at(u) - (1 - s) * trailLen));
          return [p.hip[0] - 0.12 - 0.3 * (1 - s) * ease.in(clamp01(at(u) / RUN)), p.hip[1] + rise * TORSO];
        },
        width: (u) => thick(0.2 * (rise > 0.5 ? 1 : 0.7)) * ease.in(clamp01(at(u) / (TIP + 0.1))) * present(u),
        taper: (s) => s * s,
        color: wakePaint, alpha: (u) => 0.85 * fadeOut(u), glow: 0.8,
      });
    }

    // ---- ground marks and dust at each footfall
    for (let i = 2; i < g.ground.length - 1; i++) {
      const x = num(g.ground, i) + 0.1;
      const stepLen = num(g.ground, i) - num(g.ground, i - 1);
      const size = 0.22 + 0.2 * stepLen;
      const when = num(g.land, i);
      if (flat) {
        fx.shape(solidRing, {
          name: 'footfalls', at: when, dur: 0.3, space: 'ground', pos: [x, 0.02], size, color: 'primary', color2: 'core', color3: 'accent',
          p: { radius: (u) => 0.2 + 0.7 * ease.outCubic(u), width: (u) => 0.12 * chunk * (1 - ease.in(u)) },
        });
      } else {
        fx.shape(ring, {
          name: 'footfalls', at: when, dur: 0.3, space: 'ground', pos: [x, 0.02], size: size * 1.2, color: 'primary', color2: 'core', color3: 'accent',
          alpha: keys([0, 0.9], [1, 0]), glow: 0.7,
          p: { radius: (u) => (0.2 + 0.7 * ease.outCubic(u)) / 1.2, width: (u) => (0.14 * (1 - u) + 0.02) / 1.2 },
        });
      }
      fx.sprites({
        name: 'dust', sprite: 'puff', at: when, count: 5 * fx.p.dust * n, emit: 0.03, life: [0.3, 0.5],
        from: { shape: 'box', w: 0.3, h: 0.05, at: [x, 0.06] }, dir: 2.5, spread: 0.9, speed: [0.8, 2.2], drag: 3, gravity: -0.6,
        size: [0.07, 0.14], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), color: ['secondary', 'accent'], glow: 0.6,
      });
    }
    // The first heel kicks off the ground.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: TIP - 0.05, count: 6 * fx.p.dust * n, emit: 0.05, life: [0.3, 0.5],
      from: { shape: 'box', w: 0.2, h: 0.05, at: [0.1, 0.06] }, dir: 2.6, spread: 0.8, speed: [1, 2.4], drag: 3, gravity: -0.6,
      size: [0.07, 0.13], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), color: ['secondary', 'accent'], glow: 0.6,
    });

    // ---- the far limbs, then the body, then the near limbs
    fx.ribbon({
      name: 'arms', segments: 16,
      path: (s, u) => along(pose(u).arms[1], ARM_SHARES, s),
      width: (u) => thick(0.13) * present(u), taper: () => 1, color: armPaint, alpha: (u) => 0.7 * fadeOut(u), glow: 0.7,
    });
    fx.ribbon({
      name: 'legs', segments: 32,
      path: (s, u) => along(pose(u).legs[1], LEG_SHARES, s),
      width: (u) => thick(0.17) * present(u), taper: () => 1, color: legPaint, alpha: (u) => 0.8 * fadeOut(u), glow: 0.8,
    });
    fx.ribbon({
      name: 'torso', segments: 12,
      path: (s, u) => {
        const p = pose(u);
        return [p.hip[0] + (p.shoulder[0] - p.hip[0]) * s, p.hip[1] + (p.shoulder[1] - p.hip[1]) * s];
      },
      width: (u) => thick(0.26) * present(u), taper: (s) => 0.8 + 0.4 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.1)), color: torsoPaint, alpha: fadeOut, glow: 0.9,
    });
    fx.shape(disc, {
      name: 'torso', pos: (u) => pose(u).head, size: (u) => thick(0.17) * 1.7 * present(u), color: 'core', color2: 'primary', glow: 0.9,
      p: { radius: 0.55 },
    });
    fx.ribbon({
      name: 'legs', segments: 32,
      path: (s, u) => along(pose(u).legs[0], LEG_SHARES, s),
      width: (u) => thick(0.19) * present(u), taper: () => 1, color: legPaint, alpha: fadeOut, glow: 1,
    });
    fx.ribbon({
      name: 'arms', segments: 16,
      path: (s, u) => along(pose(u).arms[0], ARM_SHARES, s),
      width: (u) => thick(0.14) * present(u), taper: () => 1, color: armPaint, alpha: fadeOut, glow: 1,
    });

    fx.sound('whoosh', { at: TIP - 0.05, volume: 0.5 });
    for (let i = 2; i < g.ground.length - 1; i++) fx.sound('hit', { at: num(g.land, i), volume: 0.16, pitch: 0.8 + 0.06 * i });
  },
});
