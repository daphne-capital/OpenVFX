import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';

type Param = 'windowLength' | 'jawSpeed' | 'resetDelay' | 'trapSize' | 'openAngle' | 'teeth' | 'lobeWidth' | 'hairLength' | 'sparks';

/** The loop period, and the length of the self-playing cycle used when the game sends no touches. A multiple of 1/3 s. */
const PERIOD = 6;
/** Seconds into a self-playing cycle of the first touch on the trigger hair. */
const FIRST = 0.6;
/** Seconds the jaws take to open again after the hold. */
const REOPEN = 0.7;
/** Seconds the release takes: the trap shrinks away over RELEASE * 0.85. */
const RELEASE = 1;
const SEGMENTS = 14;
const CLOCK = 12;

interface State { seen: number; tA: number; tS: number; r: readonly [number, number, number] }

const NONE = -1e9;
const init = (rng: { next(): number }): State => ({ seen: 0, tA: NONE, tS: NONE, r: [rng.next(), rng.next(), rng.next()] });

/** What the trap looks like at time t: the same for every part, so each part's sim works it out the same way. */
interface Look {
  /** Jaw closure, 0 open and 1 shut. */
  c: number;
  /** Seconds since the jaws began to close, or -1 before that. */
  since: number;
  /** Share of the touch window still left, 0 when no first touch is waiting for a second. */
  left: number;
  /** How far the trigger hair is bent, 0 straight to 1 fully bent. */
  bend: number;
  /** 1 whole, 0 gone (the release, and the pop-in at the start). */
  live: number;
  closeT: number;
}

function look(fx: Fx<Param>, st: State, t: number, io: SimIo): Look {
  const closeT = 0.16 / fx.p.jawSpeed;
  const win = fx.p.windowLength;
  let tA = st.tA;
  let tS = st.tS;
  if (io.input('touch', -1) < 0) {
    // No touches from the game: the trap plays itself once a period, a first touch and a second inside the window.
    const first = FIRST + 0.5 * st.r[0];
    const base = Math.floor(t / PERIOD) * PERIOD;
    tA = t >= base + first ? base + first : NONE;
    tS = t >= base + first + 0.45 * win ? base + first + 0.45 * win : NONE;
  }
  const shut = tS > NONE && t >= tS;
  const since = shut ? t - tS : -1;
  let c = 0;
  if (shut) {
    const hold = closeT + fx.p.resetDelay;
    if (since < closeT) c = 1 - Math.pow(1 - since / closeT, 3);
    else if (since < hold) c = 1;
    else if (since < hold + REOPEN) { const x = (since - hold) / REOPEN; c = 1 - x * x * (3 - 2 * x); }
  }
  const armed = tA > NONE && t >= tA && t - tA < win && !shut;
  const left = armed ? 1 - (t - tA) / win : 0;
  // The hair is bent quickly by the first touch, springs back a little, and stays leaning while the window is open.
  const a = t - tA;
  const bend = tA > NONE && a >= 0 && (armed || shut && since < closeT + 0.2)
    ? (a < 0.1 ? a / 0.1 : 0.6 + 0.4 * Math.max(0, 1 - (a - 0.1) / 0.3)) : 0;
  const stopped = io.stopped ? clamp01(io.sinceStop / (RELEASE * 0.85)) : 0;
  return { c, since, left, bend, live: clamp01(t / 0.25) * (1 - stopped), closeT };
}

/** Advance the touch bookkeeping: the game's `touch` count going up is one touch of the trigger hair. */
function touch(fx: Fx<Param>, st: State, t: number, io: SimIo): void {
  const n = io.input('touch', -1);
  if (n >= 0) {
    const closeT = 0.16 / fx.p.jawSpeed;
    while (st.seen < Math.floor(n)) {
      st.seen += 1;
      const locked = st.tS > NONE && t < st.tS + closeT + fx.p.resetDelay + REOPEN;
      if (!locked) {
        if (st.tA > NONE && st.tS <= st.tA && t - st.tA <= fx.p.windowLength) st.tS = t;
        else { st.tA = t; st.tS = NONE; }
      }
    }
  }
}

/** Point `s` (0 hinge, 1 tip) along one jaw, and the outward normal there; sgn is -1 for the left jaw, 1 for the right. */
function jaw(fx: Fx<Param>, io: SimIo, sgn: number, s: number, c: number, wobble: number) {
  const size = fx.p.trapSize;
  const phi = (fx.p.openAngle + wobble) * (1 - c) + 0.05 * c;
  const len = 1.15 * size;
  const dx = sgn * Math.sin(phi);
  const dy = Math.cos(phi);
  const nx = sgn * Math.cos(phi);
  const ny = -Math.sin(phi);
  const bow = 0.17 * size * Math.sin(Math.PI * s);
  return { x: dx * len * s + nx * bow + sgn * 0.05 * size, y: HINGE * size + lift(fx, io) + dy * len * s + ny * bow, nx, ny };
}
/** The hinge sits this far below the origin, per unit of trap size. */
const HINGE = -0.6;
/** How far the trap is raised so its stalk stands on the game's floor, when it gave one (0 otherwise). */
const lift = (fx: Fx<Param>, io: SimIo): number => (io.floor ? io.floor.y + 0.96 * fx.p.trapSize : 0);
const radius = (fx: Fx<Param>, soft: boolean, s: number): number => fx.p.trapSize * fx.p.lobeWidth * (soft ? 0.15 : 0.1) * (0.45 + 0.75 * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * s)), 0.7));

export default defineEffect({
  id: 'vehicle.carnivorous-plants',
  title: 'Snap-trap plant',
  category: 'vehicle',
  use: 'A trap plant at rest: one touch bends its trigger hair and starts a countdown, a second inside the window slams the jaws shut, then they reopen. Plays itself with no input.',
  find: {
    en: ['flytrap', 'venus flytrap', 'carnivorous plant', 'snap trap', 'jaws', 'trigger hair', 'plant trap', 'clamshell', 'hunting plant'],
    zh: ['捕蝇草', '食虫植物', '捕食', '陷阱植物', '触发', '闭合', '双重触碰'],
  },
  events: ['ui.target'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.9,
  center: [0, 0.3],
  // At trap size 1.5 the clock arc stands about 2.4 units over the hinge, and the open jaws spread 1.9 either side.
  extentMax: 3,
  params: {
    windowLength: { default: 2.5, min: 1, max: 4, about: 'Seconds after the first touch in which a second one still snaps the jaws shut; the clock of dots counts it down.' },
    jawSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the jaws slam shut; 2 is twice as fast, 0.5 a slow close.' },
    resetDelay: { default: 1.2, min: 0.4, max: 2, about: 'Seconds the jaws stay shut before they begin to open again.' },
    trapSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the whole trap, in jaw lengths; 1 is about a character wide.' },
    openAngle: { default: 0.8, min: 0.5, max: 1.25, about: 'How wide the jaws gape when open, in radians from upright.' },
    teeth: { default: 8, min: 4, max: 12, about: 'How many teeth line each jaw.' },
    lobeWidth: { default: 1, min: 0.6, max: 1.5, about: 'How fat the jaws are.' },
    hairLength: { default: 1, min: 0.6, max: 1.6, about: 'Length of the trigger hair standing between the jaws.' },
    sparks: { default: 8, min: 0, max: 16, about: 'How many sparks the snap throws up; 0 for none.' },
  },
  variants: {
    giant: {
      about: 'A huge, slow trap with wide jaws and long teeth, for a boss plant.',
      params: { trapSize: 1.5, jawSpeed: 0.6, teeth: 12, openAngle: 1.1, lobeWidth: 1.3 },
    },
    quick: {
      about: 'A twitchy little trap with a short window and an instant slam, for a dense patch of them.',
      speed: 1.2, params: { windowLength: 1.2, jawSpeed: 2, resetDelay: 0.5, trapSize: 0.75, sparks: 4 },
    },
    toxic: {
      about: 'A poisonous bloom with sickly green jaws and violet teeth, slow to forgive.',
      colors: ['#7cff3a', '#4a1d8c', '#e8ff7a'], params: { resetDelay: 1.8, sparks: 12 },
    },
    ember: {
      about: 'A fiery trap in ember red and gold with wide, narrow jaws and a rain of sparks.',
      colors: ['#ff5a1f', '#ffb52e', '#fff1a0'], params: { openAngle: 1, lobeWidth: 0.8, sparks: 16 },
    },
    bare: {
      about: 'Only the jaws and the hair: no clock, no ripple and no sparks.',
      parts: { clock: { off: true }, ripple: { off: true }, sparks: { off: true } },
    },
  },
  source: 'carnivorous-plants/double-touch-clock',
  build(fx) {
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const size = fx.p.trapSize;
    const teeth = Math.round(fx.p.teeth);
    const wobbleAt = (t: number, st: State): number => 0.035 * Math.sin((t * TAU) / (PERIOD / 2) + st.r[1] * TAU);

    const part = (name: string, draw: (st: State, pen: Pen, t: number, io: SimIo, v: Look) => void): void => {
      fx.sim<State>({
        name,
        init,
        step: (st, _dt, t, _rng, io) => touch(fx, st, t, io),
        draw(st, pen, t, io) {
          const v = look(fx, st, t, io);
          if (v.live > 0.02) draw(st, pen, t, io, v);
        },
      });
    };

    // ---- the jaws: two bars of beads that gape open, slam shut and open again, with a bright lining on the inside.
    // A bead's size can be gone in a flat theme only through the shrink, so every size carries `live`.
    part('lobes', (st, pen, t, io, v) => {
      const wob = wobbleAt(t, st) * (1 - v.c);
      const segs = io.density < 0.75 ? SEGMENTS / 2 : SEGMENTS;
      for (const sgn of [-1, 1]) {
        for (let i = 0; i <= segs; i += 1) {
          const s = i / segs;
          const p = jaw(fx, io, sgn, s, v.c, wob);
          const r = radius(fx, soft, s) * v.live;
          pen.mark({ x: p.x, y: p.y, size: r, sprite: 'mote', color: s > 0.8 ? 'secondary' : 'primary', alpha: 1, glow: soft ? 0.35 : 0, rand: s });
          if (i > 0 && i < segs) {
            pen.mark({ x: p.x - p.nx * r * 0.7, y: p.y - p.ny * r * 0.7, size: r * 0.5, sprite: 'mote', color: 'accent', alpha: 1, glow: soft ? 0.5 : 0, rand: s });
          }
        }
      }
      // The stalk the trap stands on.
      for (let i = 0; i < 4; i += 1) {
        pen.mark({ x: 0, y: (HINGE - 0.12 * i) * size - 0.05 + lift(fx, io), size: 0.09 * size * (1 + 0.1 * i) * v.live, sprite: 'mote', color: 'secondary', alpha: 1, glow: 0, rand: i / 4 });
      }
    });

    // ---- the teeth: a row along the inside of each jaw, point to point when shut.
    part('teeth', (st, pen, t, io, v) => {
      const wob = wobbleAt(t, st) * (1 - v.c);
      const count = io.density < 0.75 ? Math.ceil(teeth / 2) : teeth;
      for (const sgn of [-1, 1]) {
        for (let i = 0; i < count; i += 1) {
          const s = 0.2 + (0.78 * (i + (sgn > 0 ? 0.5 : 0) + 0.3 * (st.r[2] - 0.5))) / count;
          const p = jaw(fx, io, sgn, s, v.c, wob);
          const r = radius(fx, soft, s);
          pen.mark({
            x: p.x - p.nx * r * 1.15, y: p.y - p.ny * r * 1.15, size: (soft ? 0.06 : 0.045) * size * v.live, aspect: 2.6, sprite: 'shard',
            rot: Math.atan2(-p.ny, -p.nx), color: 'core', alpha: 1, glow: soft ? 0.5 : 0, rand: s,
          });
        }
      }
    });

    // ---- the trigger hair between the jaws: it leans over when touched and is hidden when they shut.
    part('hair', (st, pen, _t, io, v) => {
      const len = 0.6 * size * fx.p.hairLength;
      const open = 1 - clamp01(v.c * 1.6);
      for (let i = 0; i <= 5; i += 1) {
        const s = i / 5;
        const ang = (st.r[0] < 0.5 ? -1 : 1) * v.bend * 0.75 * s;
        pen.mark({
          x: Math.sin(ang) * len * s, y: HINGE * size + 0.05 + lift(fx, io) + Math.cos(ang) * len * s, size: (soft ? 0.045 : 0.03) * size * (1.4 - s * 0.6) * open * v.live,
          sprite: 'mote', color: 'core', alpha: 1, glow: 0, rand: s,
        });
      }
      pen.mark({
        x: Math.sin((st.r[0] < 0.5 ? -1 : 1) * v.bend * 0.75) * len, y: HINGE * size + 0.05 + lift(fx, io) + Math.cos(v.bend * 0.75) * len, size: 0.07 * size * open * v.live * (1 + 0.5 * v.bend),
        sprite: 'mote', color: 'accent', alpha: 1, glow: soft ? 0.9 : 0, rand: 0.5,
      });
    });

    // ---- the clock: a ring of dots over the trap that drains while it waits for the second touch.
    part('clock', (_st, pen, _t, io, v) => {
      const lit = Math.ceil(v.left * CLOCK);
      const colors: readonly Role[] = ['accent', 'core', 'primary'];
      const radiusC = 1.55 * size;
      for (let i = 0; i < CLOCK; i += io.density < 0.75 ? 2 : 1) {
        if (i < lit) {
          const a = (160 - (140 * i) / (CLOCK - 1)) * (Math.PI / 180);
          const last = i === lit - 1 ? 0.5 + 0.5 * (v.left * CLOCK - (lit - 1)) : 1;
          pen.mark({
            x: Math.cos(a) * radiusC, y: -0.2 * size + lift(fx, io) + Math.sin(a) * radiusC, size: 0.065 * size * v.live * (0.6 + 0.4 * last), sprite: 'mote',
            color: colors[i % 3]!, alpha: 1, glow: soft ? 0.8 : 0, rand: i / CLOCK,
          });
        }
      }
    });

    // ---- the ripple: a bright pulse runs up each jaw's rim from the hinge to the tip as they meet.
    part('ripple', (_st, pen, _t, io, v) => {
      const r = v.since < v.closeT ? -1 : (v.since - v.closeT) / 0.45;
      if (r >= 0 && r < 1) {
        for (const sgn of [-1, 1]) {
          for (let k = 0; k < 4; k += 1) {
            const s = clamp01(r - 0.07 * k);
            const p = jaw(fx, io, sgn, s, 1, 0);
            const q = (1 - r) * (1 - 0.18 * k);
            pen.mark({
              x: p.x + p.nx * 0.03, y: p.y + p.ny * 0.03, size: (0.15 - 0.025 * k) * size * Math.max(q, 0.05) * v.live * (flat ? 1 : 1.2),
              sprite: 'flare', color: k < 2 ? 'core' : 'accent', alpha: 1, glow: soft ? 1 : 0, rand: k / 4,
            });
          }
        }
      }
    });

    // ---- sparks thrown up from the rim at the snap; they arc and fall under the game's gravity and wind.
    part('sparks', (_st, pen, _t, io, v) => {
      const n = Math.round(fx.p.sparks * fx.intensity * Math.max(0.4, io.density));
      const age = v.since - v.closeT;
      if (age >= 0 && age < 0.55) {
        const top = jaw(fx, io, 1, 1, 1, 0);
        for (let i = 0; i < n; i += 1) {
          const f = (i + 0.5) / n;
          const ang = Math.PI / 2 + (f - 0.5) * 2.6;
          const sp = (1.6 + 1.1 * ((i * 7) % 5) / 4) * size;
          const x = top.x * 0.2 + Math.cos(ang) * sp * age + 0.5 * io.wind * age * age;
          const y = Math.max(io.floor ? io.floor.y : -9, top.y + Math.sin(ang) * sp * age - 0.5 * 5 * io.gravity * age * age);
          const life = 1 - age / 0.55;
          pen.mark({
            x, y, size: 0.05 * size * life * v.live, aspect: 2.2, sprite: 'spark', color: i % 3 === 0 ? 'core' : i % 3 === 1 ? 'accent' : 'primary',
            alpha: 1, glow: soft ? 1 : 0, rand: f,
          });
        }
      }
    });
    fx.sound('pop', { at: 0.3, volume: 0.25 });
  },
});
