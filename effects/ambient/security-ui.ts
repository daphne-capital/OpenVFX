import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Pen, Role, RngLike, SimIo } from '../../core/index.ts';
import { segmentBar } from '../../shapes/ambient-segment-bar.ts';

type Params = 'segments' | 'width' | 'thickness' | 'gap' | 'round' | 'amber' | 'spread' | 'fillSpeed' | 'ease' | 'sparks' | 'gloss';

/** Seconds the bar is filled and typed over: one period of the built-in demo. */
const PERIOD = 4;
/** Room round the bar, in units, for its glow and the sparks' first moments. */
const MARGIN = 0.3;
/** Gravity of the sparks in units per second squared; the game's `gravity` multiplies it. */
const FALL = 5;
/** Seconds a new push takes to settle. */
const PUSH = 0.22;
/** Sparks are thrown when the fill passes each half segment. */
const TICKS = 2;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; role: number; r: number }
interface State { v: number; ticks: number; flash: number; done: boolean; sparks: Spark[]; fresh: boolean }

/**
 * The built-in typing: the fill a play shows when the game gives no `strength`. Keystrokes arrive one after another
 * (about one per segment, unevenly strong), each pushing the fill on with an ease; the bar then holds full for a
 * moment and drains, so the period closes on an empty bar.
 */
function typing(fx: Fx<Params>): (age: number) => number {
  const n = Math.max(1, Math.round(fx.p.segments));
  const start = 0.35;
  const gap = Math.min(1 / fx.p.fillSpeed, (0.72 * PERIOD - start) / n);
  const weights: number[] = [];
  let sum = 0;
  for (let j = 0; j < n; j++) {
    const w = 0.55 + 0.9 * fx.rand.next();
    weights.push(w);
    sum += w;
  }
  const overshoot = 1.7 * fx.p.ease;
  const settle = (x: number): number => (x >= 1 ? 1 : 1 + (overshoot + 1) * (x - 1) ** 3 + overshoot * (x - 1) ** 2);
  const drain = keys([0, 1], [PERIOD - 0.6, 1], [PERIOD - 0.2, 0], [PERIOD, 0]);
  return (age: number): number => {
    const a = ((age % PERIOD) + PERIOD) % PERIOD;
    let level = 0;
    for (let j = 0; j < n; j++) {
      const x = (a - (start + j * gap)) / PUSH;
      if (x > 0) level += ((weights[j] ?? 0) / sum) * settle(Math.min(1, x));
    }
    return clamp01(level) * drain(a / PERIOD);
  };
}

export default defineEffect({
  id: 'ambient.security-ui',
  title: 'Strength meter bar',
  category: 'ambient',
  use: 'A password or verification field: a segmented bar that fills as each character is typed and slides from red through amber to green. Place it under the field; set `strength` 0..1 with handle.set on every keystroke.',
  find: {
    en: ['password strength', 'strength meter', 'progress bar', 'segmented bar', 'login', 'verification', 'typing feedback', 'bar fill'],
    zh: ['密码强度', '强度条', '进度条', '分段条', '登录', '验证', '输入反馈'],
  },
  events: ['charge.gather'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.5,
  attack: 0.2,
  extent: 1.9,
  extentMax: 2.9,
  params: {
    segments: { default: 8, min: 3, max: 16, about: 'Number of cells in the bar. Rounded to a whole number.' },
    width: { default: 2.4, min: 1.6, max: 4, about: 'Length of the whole bar, in units.' },
    thickness: { default: 0.34, min: 0.22, max: 0.7, about: 'Height of the bar, in units.' },
    gap: { default: 0.2, min: 0.06, max: 0.45, about: 'Space between cells as a share of one cell: 0.06 is almost a solid bar, 0.45 well separated blocks.' },
    round: { default: 0.6, min: 0, max: 1, about: 'How round the cells are: 0 square, 1 pills.' },
    amber: { default: 0.5, min: 0.25, max: 0.75, about: 'How far along the fill the middle colour (amber) lands: low turns green early, high stays red and amber longer.' },
    spread: { default: 0.35, min: 0, max: 1, about: 'How much each cell has its own colour from its place: 0 colours the whole bar as one, 1 a fixed red-to-green gradient across the cells.' },
    fillSpeed: { default: 4, min: 1.5, max: 8, about: 'Keystrokes per second of the built-in demo typing, which plays when the game sets no `strength`.' },
    ease: { default: 0.5, min: 0, max: 1, about: 'How each demo keystroke pushes the fill on: 0 a plain glide, 1 a springy overshoot that settles back.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks thrown off the leading edge as the fill moves on, and across the bar when it is full; 0 for none.' },
    gloss: { default: 1, min: 0, max: 1.5, about: 'Strength of the glossy highlight and the shading on the lit cells; 0 for flat cells.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green meter with tight pill cells that overshoot hard as they fill, for a poison or hacker terminal.',
      colors: ['#7dff3a', '#1f8f2a', '#d8ff6b'], params: { round: 1, gap: 0.12, ease: 1 },
    },
    mini: {
      about: 'A slim, short bar with few cells and a light touch, for a small inline field.',
      params: { width: 1.6, thickness: 0.24, segments: 5, sparks: 4 }, volume: 0.6,
    },
    vault: {
      about: 'A long, heavy bar of many square blocks that fills slowly and steadily, for a vault or a serious verification step.',
      params: { width: 3.6, thickness: 0.5, segments: 10, round: 0.1, gap: 0.14, ease: 0, fillSpeed: 2.5, amber: 0.65 }, pitch: 0.85,
    },
    calm: {
      about: 'A flat bar with no gloss, sparks or glow, one colour per cell, for an interface that should not draw the eye.',
      params: { gloss: 0, sparks: 0, spread: 1 }, parts: { aura: { off: true }, shine: { off: true } },
    },
  },
  source: 'security-ui/bar-fill-ramp',
  build(fx) {
    const { segments, width, thickness, gap, round, amber, spread, gloss } = fx.p;
    const count = Math.max(1, Math.round(segments));
    const level = typing(fx);
    const half = width / 2;
    const quad: [number, number] = [half + MARGIN, thickness / 2 + MARGIN];
    const fxShare = half / quad[0];
    const fyShare = thickness / 2 / quad[1];
    // The game sets `strength` (0..1) on every keystroke; with none given the bar plays the built-in typing.
    const read = (age: number): number => {
      const live = fx.input('strength', -1);
      return live >= 0 ? clamp01(live) : level(age);
    };
    const fill = (u: number): number => read(u * PERIOD);

    // The ramp. Red, amber, green are the roles with that meaning; once the game recolours the bar those three are one
    // colour, so the ramp runs deep colour, accent, main colour instead and a list of three shows all three.
    const own = fx.recoloured('bar');
    const lo: Role = own ? 'secondary' : 'bad';
    const mid: Role = own ? 'accent' : 'gold';
    const hi: Role = own ? 'primary' : 'good';

    // A recoloured bar also shows the whole ramp across its cells at any fill, so each colour of a list is on the bar.
    const geometry = { count, fx: fxShare, fy: fyShare, gap, round, amber: own ? Math.min(0.9, amber + 0.2) : amber, spread: own ? 0.6 + 0.4 * spread : spread, gloss };
    // On stop the lit parts drain away and the whole bar shuts; flat themes see it shrink, not fade.
    const drain = { size: keys([0, 1], [0.6, 1], [0.9, 0]), p: { fill: keys([0, 1], [0.6, 0]) } };

    fx.shape(segmentBar, {
      name: 'track', size: quad, color: 'secondary', color2: 'accent', glow: 0.3,
      p: { ...geometry, mode: 1 }, close: { size: keys([0, 1], [0.6, 1], [0.9, 0]) },
    });
    fx.shape(segmentBar, {
      name: 'aura', size: quad, color: lo, color2: mid, color3: hi, glow: 1,
      p: { ...geometry, mode: 3, fill }, close: drain,
    });
    fx.shape(segmentBar, {
      name: 'bar', size: quad, color: lo, color2: mid, color3: hi, glow: 0.7,
      p: { ...geometry, mode: 0, fill }, close: drain,
    });
    fx.shape(segmentBar, {
      name: 'shine', size: quad, color: 'core', glow: 0.8,
      p: { ...geometry, mode: 2, fill }, close: drain,
    });

    // ---- sparks and the flare at the leading edge, from a small simulation that watches the fill.
    const flat = fx.look.solid > 0;
    const sparkRole = (s: Spark): Role => (s.role === 0 ? 'core' : s.role === 1 ? lo : s.role === 2 ? mid : hi);
    const edgeRole = (v: number): number => (v < amber * 0.5 ? 1 : v < (1 + amber) / 2 ? 2 : 3);
    const leadX = (v: number): number => -half + v * width;
    const throwSparks = (s: State, rng: RngLike, x: number, n: number, v: number): void => {
      for (let k = 0; k < n && s.sparks.length < 140; k++) {
        const ang = Math.PI / 2 + rng.range(-1.1, 1.1);
        const sp = rng.range(1.2, 3.2);
        s.sparks.push({
          x: x + rng.range(-0.04, 0.04), y: rng.range(-0.3, 0.3) * thickness,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp + 0.5,
          age: 0, life: rng.range(0.3, 0.55), role: rng.next() < 0.4 ? 0 : edgeRole(v), r: rng.next(),
        });
      }
    };
    fx.sim<State>({
      name: 'sparks',
      init: () => ({ v: 0, ticks: 0, flash: 0, done: false, sparks: [], fresh: true }),
      step(s, dt, t, rng, io) {
        const live = io.input('strength', -1);
        const v = live >= 0 ? clamp01(live) : level(t);
        const tick = Math.floor(v * count * TICKS + 1e-6);
        const amount = fx.p.sparks * io.intensity * io.density;
        if (!s.fresh && !io.stopped && tick > s.ticks) {
          throwSparks(s, rng, leadX(v), Math.round((amount * Math.min(3, tick - s.ticks)) / TICKS), v);
          s.flash = 1;
        }
        if (!s.fresh && !io.stopped && v >= 0.999 && !s.done) {
          s.done = true;
          s.flash = 1.6;
          for (let k = 0; k < 4; k++) throwSparks(s, rng, leadX(rng.next()), Math.round(amount / 2), 1);
        }
        if (v < 0.9) s.done = false;
        s.ticks = tick;
        s.v = v;
        s.fresh = false;
        s.flash = Math.max(0, s.flash - dt / 0.28);
        const floor = io.floor;
        for (const p of s.sparks) {
          p.age += dt;
          p.vy -= FALL * io.gravity * dt;
          p.vx += io.wind * dt;
          p.vx *= 1 - 2.5 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (floor && p.y < floor.y) {
            p.y = floor.y;
            p.vy = p.vy < 0 ? -p.vy * floor.bounce : p.vy;
          }
        }
        s.sparks = s.sparks.filter((p) => p.age < p.life);
      },
      draw(s: State, pen: Pen, _t: number, io: SimIo) {
        const grow = io.stopped ? clamp01(1 - io.sinceStop / 0.35) : 1;
        if (s.flash > 0 && s.v > 0.001) {
          const k = Math.min(1, s.flash);
          pen.mark({ x: leadX(s.v), y: 0, size: (0.1 + 0.14 * s.flash) * (flat ? 0.6 : 1) * k * grow * Math.max(1, thickness / 0.34), sprite: 'flare', color: 'core', alpha: 1, glow: 1 });
        }
        for (const p of s.sparks) {
          const f = 1 - p.age / p.life;
          pen.mark({
            x: p.x, y: p.y, size: (0.04 + 0.035 * p.r) * f * grow * (flat ? 1 : 1.15), sprite: 'spark', color: sparkRole(p), alpha: 1, glow: 1,
            rot: Math.atan2(p.vy, p.vx), aspect: 2.2, rand: p.r,
          });
        }
      },
    });
    fx.sound('pop', { volume: 0.5 });
  },
});
