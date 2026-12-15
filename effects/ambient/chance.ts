import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';

type Param = 'throw' | 'height' | 'spin' | 'bounce' | 'skips' | 'friction' | 'die' | 'dust' | 'ripple';

/** Seconds the die is held at the hand, growing in, before it is let go. */
const HOLD = 0.1;
/** Seconds the whole effect lasts. Everything is gone by then, whatever the parameters are. */
const DUR = 1.9;
/** Gravity in units a second squared, before the game's own. */
const G = 26;
/** Landing speed in units a second that counts as a hard hit. */
const HARD = 9;
/** Half the width of the die at size 1, in units. */
const HALF = 0.44;

/**
 * Where the pips of each face sit, as [across, up] in units of a quarter of the die's width, and how many a face has.
 * The faces are laid out the usual way.
 */
const PIPS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0]],
  [[-1, 1], [1, -1]],
  [[-1, 1], [0, 0], [1, -1]],
  [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
];

/** One landing of the die on the felt. */
interface Hit {
  t: number;
  x: number;
  /** Its speed against the first landing's. */
  k: number;
  /** Its speed against a hard landing, 0..1. */
  hard: number;
}

/** The die in flight: height above the felt, place along it, turn and the record of every landing. */
interface Body {
  h: number;
  x: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  bounced: number;
  restAt: number;
  restRot: number;
  lastHit: number;
  lastHard: number;
  hits: Hit[];
}

/**
 * The throw, shared by every part so each one sees the same die. It leaves the hand with a sideways speed and a spin,
 * falls at the game's gravity, skips `skips` times (each landing slows it and its turning) and slides to rest, where it
 * settles flat. The game's wind pushes it sideways and its floor, when it gave one, is the felt.
 */
function physics(fx: Fx<Param>) {
  const throwSpeed = fx.p.throw;
  const spring = fx.p.bounce;
  const skips = Math.round(fx.p.skips);
  const slip = fx.p.friction;
  const dir = fx.rand.sign();
  return {
    init: (): Body => ({
      h: fx.p.height, x: -0.6 * throwSpeed, vx: throwSpeed, vy: 0, rot: 0.4, spin: dir * fx.p.spin, bounced: 0, restAt: -1,
      restRot: 0, lastHit: -9, lastHard: 0, hits: [],
    }),
    step(s: Body, dt: number, t: number, io: SimIo): void {
      if (t < HOLD) return;
      s.vx += io.wind * dt;
      if (s.restAt >= 0) {
        s.vx *= 1 - Math.min(1, 8 * slip * dt);
        s.x += s.vx * dt;
        return;
      }
      s.vy -= G * io.gravity * dt;
      s.x += s.vx * dt;
      s.h += s.vy * dt;
      s.rot += s.spin * dt;
      if (s.h <= 0 && s.vy < 0) {
        const speed = -s.vy;
        s.h = 0;
        s.hits.push({ t, x: s.x, k: clamp01(speed / (G * Math.sqrt((2 * fx.p.height) / G))), hard: clamp01(speed / HARD) });
        s.lastHit = t;
        s.lastHard = clamp01(speed / HARD);
        const e = io.floor ? Math.min(0.9, Math.max(0, io.floor.bounce)) : spring;
        s.vx *= Math.max(0, 1 - 0.3 * slip);
        if (s.bounced < skips) {
          s.bounced += 1;
          s.vy = speed * e;
          s.spin *= 0.6;
        } else {
          s.vy = 0;
          s.restAt = t;
          s.restRot = s.rot;
          s.spin = 0;
        }
      }
    },
    /** How much of the die is still there: it grows in at the hand and shrinks away a moment after it settles. */
    presence(s: Body, t: number): number {
      const leave = Math.min(DUR - 0.3, s.restAt >= 0 ? s.restAt + 0.5 : DUR);
      return ease.outCubic(clamp01(t / HOLD)) * (1 - ease.in(clamp01((t - leave) / 0.25)));
    },
    /** The turn at time t: spinning in the air, then eased to the nearest flat position once it has stopped. */
    turn(s: Body, t: number): number {
      if (s.restAt < 0) return s.rot;
      const flat = Math.round(s.restRot / (Math.PI / 2)) * (Math.PI / 2);
      return s.restRot + (flat - s.restRot) * ease.outCubic(clamp01((t - s.restAt) / 0.2));
    },
  };
}

/** Where the felt is: the game's floor when it gave one, else the effect's own ground. */
const felt = (io: SimIo): number => (io.floor ? io.floor.y : 0);

/** A square mark of half-width `half`, turned by `rot`. */
function square(pen: Pen, x: number, y: number, half: number, rot: number, color: Role, glow = 0): void {
  pen.mark({ x, y, size: half, rot, sprite: 'square', color, glow });
}

export default defineEffect({
  id: 'ambient.chance',
  title: 'Dice throw',
  category: 'ambient',
  use: 'A die is thrown across a table: tumbling, skipping and settling on a face. Play it at the spot the die should come to rest; it starts from the hand to its left.',
  find: {
    en: ['dice', 'die', 'dice roll', 'roll the dice', 'craps', 'tabletop', 'board game', 'chance', 'luck', 'throw', 'tumble'],
    zh: ['骰子', '掷骰子', '投骰', '赌博', '桌游', '运气', '滚动'],
  },
  events: ['item.drop', 'ui.confirm'],
  timing: 'once',
  duration: DUR,
  extent: 3.1,
  center: [0.3, 0.9],
  extentMax: 7,
  source: 'chance/tumble-pass',
  params: {
    throw: { default: 3.8, min: 1.5, max: 7, about: 'How hard it is thrown along the table, in units a second: how far it travels.' },
    height: { default: 1.4, min: 0.6, max: 3, about: 'How high above the felt the hand lets go, in units.' },
    spin: { default: 14, min: 4, max: 30, about: 'How fast it tumbles in the air, in radians a second; each landing slows it.' },
    bounce: { default: 0.55, min: 0.3, max: 0.75, about: 'How much of its speed each landing gives back: low is a dull thud, high a lively skip.' },
    skips: { default: 2, min: 1, max: 4, about: 'How many times it bounces after the first landing. Rounded to a whole number.' },
    friction: { default: 1, min: 0.2, max: 2, about: 'How much the felt holds it back: low slides far, high stops it short.' },
    die: { default: 1, min: 0.6, max: 1.8, about: 'Size of the die; 1 is about three quarters of a unit across.' },
    dust: { default: 8, min: 0, max: 20, about: 'Puffs of felt dust kicked up by each landing; 0 for none.' },
    ripple: { default: 1, min: 0.4, max: 2, about: 'Size of the ring that spreads over the felt at each landing; 2 is twice as wide.' },
  },
  variants: {
    casino: {
      about: 'A green-felt casino roll: a harder throw that skips four times, with a red die and bright pips.',
      colors: ['#e0262e', '#7a0f14', '#2fd16a', '#fffbe8'], params: { throw: 5.5, skips: 4, bounce: 0.65, spin: 22 },
    },
    gentle: {
      about: 'A soft tabletop roll: a short, slow toss that settles quickly on thick felt.',
      params: { throw: 2.2, height: 0.8, spin: 8, bounce: 0.4, skips: 1, friction: 1.8, dust: 3 }, speed: 0.85,
    },
    ghost: {
      about: 'A spectral die in cold blue that hardly lifts any dust and leaves only ripples.',
      colors: ['#7cc8ff', '#3a6bff', '#d6f0ff', '#ffffff'], params: { dust: 0, ripple: 1.6, bounce: 0.7 }, parts: { shadow: { off: true } },
    },
    giant: {
      about: 'A huge die thrown from high up that thuds down hard and throws a big ring and a cloud of dust.',
      params: { die: 1.8, height: 2.8, spin: 8, dust: 20, ripple: 2, throw: 3 }, shake: 1.5,
    },
  },
  build(fx) {
    const ph = physics(fx);
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2 && !flat;
    const D = fx.p.die;
    const half = HALF * D;
    const n = fx.intensity;
    // The faces it shows: the one it leaves the hand with, then a different one after each landing.
    const faces: number[] = [fx.rand.int(6)];
    for (let i = 0; i < 6; i++) faces.push(((faces[i] ?? 0) + 1 + fx.rand.int(5)) % 6);

    // The shadow on the felt, smaller and fainter the higher the die is.
    fx.sim<Body>({
      name: 'shadow', space: 'ground', init: ph.init, step: (s, dt, t, _rng, io) => ph.step(s, dt, t, io),
      draw(s, pen, t) {
        const k = ph.presence(s, t);
        const lift = 1 / (1 + 0.45 * Math.max(0, s.h));
        pen.mark({ x: s.x, y: 0, size: half * (flat ? 0.85 : 1.15) * k * lift, aspect: 1.3, rot: 0, sprite: 'disc', color: 'dark', alpha: flat ? 1 : 0.4 * lift });
      },
    });

    // A ring over the felt at each landing, bigger for a harder one.
    fx.sim<Body>({
      name: 'ripple', space: 'ground', init: ph.init, step: (s, dt, t, _rng, io) => ph.step(s, dt, t, io),
      draw(s, pen, t, io) {
        const lifeOf = (h: Hit): number => Math.min(0.5, DUR - 0.03 - h.t);
        for (const h of s.hits.filter((x) => lifeOf(x) > 0.05 && t - x.t >= 0 && t - x.t < lifeOf(x))) {
          const u = (t - h.t) / lifeOf(h);
          const r = 0.9 * fx.p.ripple * (0.35 + 0.65 * h.hard) * (0.15 + 0.85 * ease.outCubic(u));
          const count = Math.max(10, Math.min(40, Math.round(((Math.PI * 2 * r) / 0.26) * Math.min(1, io.density))));
          const w = (soft ? 0.07 : 0.04) * (flat ? 1 - ease.in(u) : 1);
          const along = 0.8 * ((Math.PI * 2 * r) / count);
          for (let i = 0; i < (w < 0.004 ? 0 : count); i++) {
            const th = (Math.PI * 2 * i) / count;
            pen.mark({
              x: h.x + r * Math.cos(th), y: r * Math.sin(th), size: w, aspect: along / w, rot: th + Math.PI / 2, sprite: 'square',
              color: 'accent', alpha: flat ? 1 : (1 - u * u), glow: 1,
            });
          }
        }
      },
    });

    // Felt dust kicked up at each landing, drifting out and settling.
    interface Puff { x: number; h: number; vx: number; vy: number; age: number; life: number; size: number }
    interface Puffs { body: Body; seen: number; list: Puff[] }
    fx.sim<Puffs>({
      name: 'dust', init: () => ({ body: ph.init(), seen: 0, list: [] }),
      step(s, dt, t, rng, io) {
        ph.step(s.body, dt, t, io);
        for (const h of s.body.hits.slice(s.seen)) {
          s.seen += 1;
          const count = Math.round(fx.p.dust * (0.4 + 0.6 * h.hard) * n * io.density);
          for (let i = 0; i < count; i++) {
            const dir = (rng.next() - 0.5) * 2.6 + Math.PI / 2;
            const speed = (0.8 + rng.next() * 1.6) * (0.6 + 0.4 * h.hard);
            s.list.push({
              x: h.x, h: 0.05, vx: Math.cos(dir) * speed * 1.6, vy: Math.abs(Math.sin(dir)) * speed * 0.8, age: 0,
              life: 0.35 + rng.next() * 0.25, size: (0.13 + rng.next() * 0.09) * Math.sqrt(D),
            });
          }
        }
        for (const p of s.list) {
          p.age += dt;
          p.vx *= 1 - Math.min(1, 3 * dt);
          p.vy *= 1 - Math.min(1, 2 * dt);
          p.vx += io.wind * dt;
          p.x += p.vx * dt;
          p.h += p.vy * dt;
        }
        s.list = s.list.filter((p) => p.age < p.life);
      },
      draw(s, pen, _t, io) {
        for (const p of s.list) {
          const u = p.age / p.life;
          const grow = 0.6 + 0.9 * ease.outCubic(u);
          pen.mark({
            x: p.x, y: felt(io) + p.h, size: p.size * grow * (flat ? 1 - u * u : 1), sprite: 'puff', color: 'secondary',
            alpha: flat ? 1 : 0.85 * (1 - u) * (1 - u), glow: 0.3, rot: p.age * 2,
          });
        }
      },
    });

    // The die: a rim, a body and, in the next part, its pips. It lands on a different face each time.
    const body = (s: Body, t: number, io: SimIo) => {
      const k = ph.presence(s, t);
      const q = clamp01(1 - (t - s.lastHit) / 0.12) * s.lastHard;
      const size = half * k * (1 + 0.18 * q) * (soft ? 1.4 : 1);
      const rot = ph.turn(s, t);
      // Its centre rides on its lowest corner while it turns, so it never sinks into the felt.
      const reach = size * (Math.abs(Math.cos(rot)) + Math.abs(Math.sin(rot)));
      return { k, size, rot, x: s.x, y: felt(io) + s.h + (s.restAt >= 0 && t - s.restAt > 0.2 ? size : Math.max(size, reach)) };
    };
    fx.sim<Body>({
      name: 'die', init: ph.init, step: (s, dt, t, _rng, io) => ph.step(s, dt, t, io),
      draw(s, pen, t, io) {
        const b = body(s, t, io);
        if (b.k <= 0.01) return;
        // A soft style blurs a square's edge, so a few laid on each other make the body solid.
        const layers = soft ? 3 : 1;
        for (let i = 0; i < layers; i++) square(pen, b.x, b.y, b.size * 1.16, b.rot, 'secondary');
        for (let i = 0; i < layers; i++) square(pen, b.x, b.y, b.size * 0.92, b.rot, 'primary');
        for (let i = 0; i < layers; i++) square(pen, b.x, b.y, b.size * 0.62, b.rot, 'accent');
      },
    });
    fx.sim<Body>({
      name: 'pips', init: ph.init, step: (s, dt, t, _rng, io) => ph.step(s, dt, t, io),
      draw(s, pen, t, io) {
        const b = body(s, t, io);
        if (b.k <= 0.01) return;
        const c = Math.cos(b.rot);
        const sn = Math.sin(b.rot);
        const layout = PIPS[faces[Math.min(s.hits.length, faces.length - 1)] ?? 0] ?? PIPS[0] ?? [];
        for (const [px, py] of layout) {
          const gx = px * b.size * (soft ? 0.34 : 0.5);
          const gy = py * b.size * (soft ? 0.34 : 0.5);
          pen.mark({ x: b.x + c * gx - sn * gy, y: b.y + sn * gx + c * gy, size: b.size * (soft ? 0.14 : 0.2), sprite: 'disc', color: 'core', glow: 0 });
        }
      },
    });

    // One knock for each landing, at the times the die lands in the game's plain gravity.
    const fall = Math.sqrt((2 * fx.p.height) / G);
    let when = HOLD + fall;
    fx.sound('hit', { at: when, volume: 0.9 });
    for (let i = 0; i < Math.round(fx.p.skips); i++) {
      when += 2 * fall * fx.p.bounce ** (i + 1);
      fx.sound('hit', { at: when, pitch: 1.15 + 0.15 * i, volume: 0.6 / (i + 1) + 0.1 });
    }
  },
});
