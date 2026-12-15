import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { billiardBall } from '../../shapes/ambient-billiard.ts';

type Param = 'power' | 'gap' | 'spin' | 'ball' | 'rows' | 'ripple' | 'shockwave' | 'sparks' | 'chalk' | 'streak';

/** The whole play, in seconds. */
const T = 1.5;
/** The moment the cue ball meets the pack. */
const HIT = 0.22;
/** Ball shape: the disc of the ball fills this share of its quad's half-size. */
const FILL = 0.7;

// Ball colours, in turn: solid and striped balls in the three roles a game's colours reach.
const BODY: readonly Role[] = ['primary', 'secondary', 'accent'];
/** How quickly a struck ball loses its speed, per second. */
const DRAG = 3.5;

interface Ball {
  x: number; y: number; y0: number; vx: number; vy: number;
  /** Height of the hop off the cloth, and its speed. */
  h: number; vh: number;
  /** How far it has rolled, in units. */
  rolled: number;
  /** The direction it leaves in, how far it would go, and when it is struck. */
  a: number; reach: number; start: number; go: boolean; hop: number;
  body: Role; mark: Role; striped: boolean;
}
interface Pack { balls: Ball[] }

/**
 * The break. `calm` is the reduced-motion version: the same pack rolling gently apart, with no flash, no sparks and no
 * shake. The cue ball drives in from the head rail on the left and meets the apex ball at the origin; the pack rolls
 * outward in a ring that leaves a lane open behind the cue ball, and the cue ball runs back down that lane while a
 * bright streak marks its way.
 */
function breakShot(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const b = fx.p.ball;
  const rows = Math.round(fx.p.rows);
  const sp = 2 * b * (1 + fx.p.gap);
  const rowH = sp * 0.866;
  const power = calm ? fx.p.power * 0.6 : fx.p.power;
  const swing = fx.rand.sign();
  const travel = calm ? 1.05 : 0.9 - 0.15 * Math.min(power, 1.6);

  // ---- the pack: row k holds k + 1 balls, the apex ball at (b, 0) touching the cue ball's contact point.
  // One stepped layer draws every ball, so a bigger rack costs marks and not draw items.
  fx.sim<Pack>({
    name: 'rack',
    init: (rng) => {
      const balls: Ball[] = [];
      const centre: Vec2 = [b + (rows - 1) * rowH * 0.62, 0];
      for (let k = 0; k < rows; k += 1) {
        for (let j = 0; j <= k; j += 1) {
          const x0 = b + k * rowH;
          const y0 = (j - k / 2) * sp;
          // The ball leaves along the line from the middle of the pack, but never into the cue ball's lane.
          let a = Math.atan2(y0 - centre[1], x0 - centre[0]);
          if (Math.abs(a) > 2.5) a = (a < 0 || (a === Math.PI && swing < 0) ? -1 : 1) * 2.5;
          a += (rng.next() - 0.5) * 0.28;
          const reach = (calm ? 1.2 : 1.7) * power * (0.7 + 0.6 * rng.next());
          const i = balls.length;
          balls.push({
            x: x0, y: y0, y0, vx: 0, vy: 0, h: 0, vh: 0, rolled: 0, a, reach, go: false,
            start: HIT + fx.p.ripple * 0.05 * k + rng.next() * 0.02, hop: 1.2 + 2.2 * rng.next(),
            body: BODY[i % 3] ?? 'primary', mark: BODY[(i + 1) % 3] ?? 'secondary', striped: i % 2 === 1,
          });
        }
      }
      return { balls };
    },
    step: (s, dt, t, _rng, io) => {
      for (const ball of s.balls) {
        if (!ball.go && t >= ball.start) {
          ball.go = true;
          const v = (ball.reach * DRAG) / (1 - Math.exp(-DRAG * travel));
          ball.vx = Math.cos(ball.a) * v;
          ball.vy = Math.sin(ball.a) * v;
          ball.vh = ball.hop * io.gravity * (calm ? 0.4 : 1);
        }
        if (ball.go) {
          ball.vx += io.wind * dt;
          const keep = Math.exp(-DRAG * dt);
          ball.vx *= keep;
          ball.vy *= keep;
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          // A game's floor stops what started above it: the ball bounces back up off it.
          if (io.floor && ball.y0 >= io.floor.y && ball.y < io.floor.y) {
            ball.y = io.floor.y;
            ball.vy = -ball.vy * io.floor.bounce;
            ball.vx *= 1 - io.floor.friction;
          }
          ball.rolled += Math.hypot(ball.vx, ball.vy) * dt;
          ball.h += ball.vh * dt;
          ball.vh -= 18 * io.gravity * dt;
          if (ball.h * io.gravity < 0) {
            ball.h = 0;
            ball.vh = Math.abs(ball.vh) > 0.6 ? -ball.vh * 0.35 : 0;
          }
        }
      }
    },
    draw: (s, pen, t) => {
      const grow = ease.outBack(clamp01(t / 0.12));
      const away = clamp01((T - t) / 0.3);
      // A sim's marks are all enlarged by the theme's chunk; a ball keeps its real size.
      // A soft edge eats into a mark's visible disc, so a soft style draws it larger.
      const real = grow * away * b * (1 + 0.6 * fx.look.edge);
      const k = real / fx.look.chunk;
      if (k <= 0.001) return;
      for (const ball of s.balls) {
        const x = ball.x;
        const y = ball.y + ball.h;
        const dx = Math.cos(ball.a);
        const dy = Math.sin(ball.a);
        pen.mark({ x, y, size: k, sprite: 'disc', color: ball.striped ? 'core' : ball.body, glow: 0.15 });
        if (ball.striped) pen.mark({ x, y, size: k * 0.66, sprite: 'disc', color: ball.body, glow: 0.15 });
        // The number disc turns over the top of the ball as it rolls.
        const phase = ball.rolled / b + 0.5;
        const face = Math.cos(phase);
        if (face > 0.15) {
          const px = x + dx * Math.sin(phase) * 0.6 * real;
          const py = y + dy * Math.sin(phase) * 0.6 * real;
          pen.mark({ x: px, y: py, size: k * 0.42 * (0.4 + 0.6 * face), sprite: 'disc', color: 'core' });
          pen.mark({ x: px, y: py, size: k * 0.18 * (0.4 + 0.6 * face), sprite: 'disc', color: ball.mark });
        }
        pen.mark({ x: x - real * 0.38, y: y + real * 0.4, size: k * 0.2, sprite: 'disc', color: 'core' });
      }
    },
  });

  // ---- the cue ball: in from the head rail, then back down the lane, curving with its spin.
  const lead = 2.4;
  const back = 0.3 + 2.8 * fx.p.spin * power ** 0.5;
  const swerve = 0.9 * fx.p.spin * swing;
  const rebound = calm ? 0.9 : 0.7;
  const where = (t: number): Vec2 => {
    if (t < HIT) return [-b - lead * (1 - clamp01(t / HIT) ** 1.25), 0];
    const e = ease.outCubic(clamp01((t - HIT) / rebound));
    return [-b - back * e, swerve * e * e];
  };
  fx.shape(billiardBall, {
    name: 'cueBall', at: 0, dur: T,
    pos: (u) => where(u * T),
    size: (u) => (b / FILL) * ease.outBack(clamp01(u * T / 0.08)),
    color: 'core', color2: 'accent', color3: 'core',
    alpha: keys([0, 0], [0.03, 1], [0.83, 1], [1, 0]),
    glow: 0.7,
    p: { phase: (u) => (where(u * T)[0] + b + lead) / b, stripe: 0, spot: 0 },
  });

  // ---- the streak of light: the cue ball's own path, brightest at the ball, thinning away behind it.
  const TRAIL = 0.6;
  const stop = HIT + rebound;
  fx.ribbon({
    name: 'streak', at: 0, dur: T,
    path: (s, u) => {
      const now = u * T;
      const head = Math.min(now, stop);
      const tail = Math.min(head, Math.max(0, now - TRAIL));
      return where(tail + (head - tail) * s);
    },
    width: (u) => {
      const now = u * T;
      const grow = clamp01(now / 0.06);
      return fx.p.streak * 3 * grow * (calm ? 0.6 : 1) * (1 - clamp01((now - 1.0) / 0.4));
    },
    taper: (s) => 0.12 + 0.88 * ease.in(s),
    color: ['secondary', 'primary', 'core'], alpha: keys([0, 1], [0.75, 1], [1, 0]), glow: 0.9, segments: 28,
  });

  // ---- the break itself.
  const k = Math.sqrt(n);
  if (!calm) {
    // The soft light behind the flash is for soft styles; a flat one has the starburst alone.
    if (fx.look.edge > 0.2) fx.shape(glow, {
      name: 'flash', at: HIT, dur: 0.14, size: ramp(0.7, 1.6 + 0.7 * power, ease.outExpo), color: 'core', color2: 'primary',
      alpha: fall(0.2), glow: 1, pos: [0.1, 0], p: { power: 1.6 },
    });
    fx.shape(burst, {
      name: 'flash', at: HIT, dur: 0.12, size: ramp(0.6, 1.3 + 0.5 * power, ease.outExpo), rot: fx.rand.angle(), color: 'primary', color2: 'core',
      alpha: fall(0.3), glow: 0.9, p: { spikes: 8, sharp: 1.6, inner: ramp(0.4, 0.15), jitter: 0.5 },
    });
  }
  fx.shape(ring, {
    name: 'shockwave', space: 'ground', at: HIT, dur: calm ? 0.6 : 0.42, size: fx.p.shockwave * k * (0.7 + 0.3 * power),
    color: 'primary', color2: 'core', alpha: calm ? keys([0, 0], [0.2, 0.6], [1, 0]) : fall(0.2, ease.out), glow: 0.8,
    pos: [0.1, 0], p: { radius: ramp(0.12, 0.95, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
  });
  if (!calm && fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: HIT, count: fx.p.sparks * n, emit: 0.03, life: [0.2, 0.5], from: { shape: 'point', at: [0.1, 0] },
      speed: [4 * power, 10 * power], drag: 5, size: [0.05, 0.1], aspect: [2.5, 5], sizeOver: fall(0.4), alphaOver: fall(0.5),
      color: ['core', 'accent', 'primary'], glow: 1,
    });
  }
  if (fx.p.chalk >= 1) {
    fx.sprites({
      name: 'chalk', sprite: 'puff', at: HIT, count: fx.p.chalk * n, emit: 0.06, life: [0.45, 0.8], from: { shape: 'disc', r: 0.25, at: [0.1, 0] },
      speed: [0.6 * power, 2.4 * power], drag: 2.6, size: [0.16, 0.28], sizeOver: ramp(0.5, 1.5, ease.outCubic), rot: [0, 6.28],
      color: ['accent', 'core', 'secondary'], alpha: 0.7, alphaOver: fall(0.15), glow: 0.4,
    });
  }
  fx.light({ name: 'light', at: HIT, dur: 0.5, color: 'primary', radius: 4 + 1.5 * power, pos: [0.1, 0], intensity: calm ? keys([0, 0], [0.2, 1], [1, 0]) : keys([0, 2], [0.15, 1.4], [1, 0]) });
  if (!calm) fx.feel({ at: HIT, shake: 0.22, hitstop: 30 });
  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('heavy', { at: HIT });
}

export default defineEffect({
  id: 'ambient.bar-games',
  title: 'Rack burst',
  category: 'ambient',
  use: 'A pool break: the cue ball slams into a tight rack, the balls scatter in a ring and the cue ball rebounds. Play it at the head of the rack, pointing to the right.',
  find: {
    en: ['pool break', 'billiards', 'rack burst', 'rack break', 'cue ball', 'snooker', '8 ball', 'pool table', 'bar game', 'bowling'],
    zh: ['台球开球', '台球', '撞球', '母球', '开球', '桌球'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: T,
  extent: 4.4,
  center: [1.2, 0],
  extentMax: 7.5,
  params: {
    power: { default: 1, min: 0.5, max: 1.6, about: 'How hard the break is: how far the balls scatter and how fast, and how hot the flash.' },
    gap: { default: 0.12, min: 0, max: 0.6, about: 'Space between the racked balls as a share of a ball width: 0 is a tight rack, more is a loose one.' },
    spin: { default: 0.6, min: 0, max: 1, about: 'Backspin on the cue ball: how far it runs back and how much it curves; 0 for a dead stop.' },
    ball: { default: 0.3, min: 0.2, max: 0.38, about: 'Size of every ball, as its radius in units.' },
    rows: { default: 5, min: 3, max: 6, about: 'Rows in the rack: 3 racks six balls, 5 racks fifteen. Rounded to a whole number.' },
    ripple: { default: 0.5, min: 0, max: 1, about: 'How much the break runs through the pack from the front to the back: 0 sends every ball off at once.' },
    shockwave: { default: 2.4, min: 1, max: 4, about: 'Radius the ring on the cloth spreads to, in units.' },
    sparks: { default: 18, min: 0, max: 40, about: 'Sparks that fly off the break; 0 for none.' },
    chalk: { default: 10, min: 0, max: 24, about: 'Puffs of chalk dust thrown up by the hit; 0 for none.' },
    streak: { default: 0.2, min: 0.08, max: 0.4, about: 'Width of the bright streak the cue ball leaves, in units.' },
  },
  variants: {
    hardBreak: {
      about: 'A powerful break: balls fly far and fast, with a wide ring, a storm of sparks and a heavy shake.',
      params: { power: 1.5, sparks: 36, chalk: 18, shockwave: 3.4 }, shake: 1.6,
    },
    soft: {
      about: 'A gentle break: the balls only roll apart, with a little chalk and no sparks to speak of.',
      params: { power: 0.6, sparks: 4, chalk: 5, ripple: 1, spin: 0.2 },
    },
    neonHall: {
      about: 'A neon pool hall: hot pink, cyan and yellow balls with a long glowing streak.',
      colors: ['#ff2d95', '#19e6ff', '#ffe94d'], params: { streak: 0.34, sparks: 28 },
    },
    loose: {
      about: 'A sloppy rack of big, loose balls that all go at once.',
      params: { gap: 0.6, rows: 4, ball: 0.36, ripple: 0, power: 1.2 },
    },
  },
  build(fx) {
    breakShot(fx, false);
  },
  reduced(fx) {
    breakShot(fx, true);
  },
});
