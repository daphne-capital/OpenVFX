import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { streetLamp, tileRidge } from '../../shapes/ambient-rooftop.ts';

const D = 2.2;
// The runner crouches until CROUCH, then springs.
const CROUCH = 0.5;
const TAU = Math.PI * 2;
// The roof's quad: half-size, and the height of its apex above its middle.
const RQ = 1.5;
const RIDGE_Y = -0.9;
const LAMP_X = 1.8;
const STREET = -2.5;

type Param = 'wire' | 'crouch' | 'angle' | 'reach' | 'flight' | 'lamps' | 'debris' | 'body';

export default defineEffect<Param>({
  id: 'ambient.martial-arts',
  title: 'Rooftop launch',
  category: 'ambient',
  use: 'A runner springs off a tiled ridge as a hidden wire snaps taut, and arcs over the street lamps. Play it at the ridge where the runner takes off; it ends when the runner has gone.',
  find: {
    en: ['rooftop launch', 'wire jump', 'parkour', 'roof jump', 'wire fu', 'leap', 'martial arts jump', 'grapple launch', 'springing arc'],
    zh: ['屋顶起跳', '钢丝飞跃', '跑酷', '飞檐走壁', '轻功', '跳跃弧线'],
  },
  events: ['jump', 'dash'],
  timing: 'once',
  duration: D,
  extent: 3.1,
  // The ridge is at the origin and the leap goes up and to the right, over the lamps.
  center: [1.7, 0.4],
  extentMax: 6.5,
  params: {
    wire: { default: 0.25, min: 0.05, max: 0.6, about: 'How hard the wire snaps taut: how far it whips and how long it hums, in units.' },
    crouch: { default: 1, min: 0.3, max: 1.5, about: 'How deep the runner crouches before the spring: 0.3 a light bend, 1.5 coiled almost flat.' },
    angle: { default: 42, min: 20, max: 62, about: 'Launch angle, in degrees above the horizon: low is a long flat dive, high a tall leap.' },
    reach: { default: 2.8, min: 1.8, max: 4.2, about: 'How far the leap carries, in units.' },
    flight: { default: 1, min: 0.6, max: 1.4, about: 'How long the flight takes, in seconds.' },
    lamps: { default: 4, min: 1, max: 6, about: 'How many street lamps stand below the arc. Rounded to a whole number.' },
    debris: { default: 1, min: 0, max: 2, about: 'How much tile dust and how many chips the spring kicks up; 0 for none.' },
    body: { default: 1, min: 0.6, max: 1.6, about: 'Size of the runner and of the streak it leaves.' },
  },
  variants: {
    dusk: {
      about: 'A warm dusk: amber lamps and a gold streak over a rust-red roof.',
      colors: ['#ffb02e', '#b8461e', '#ffe08a', '#fff4d6'],
    },
    leap: {
      about: 'A tall, long leap: a steep angle, a long flight and a wire that whips hard.',
      params: { angle: 58, reach: 4, flight: 1.3, wire: 0.5, crouch: 1.3 },
    },
    hop: {
      about: 'A quick low hop across to the next roof: flat, short and fast, with a light crouch.',
      params: { angle: 24, reach: 2, flight: 0.65, crouch: 0.5, wire: 0.12, lamps: 2, debris: 0.5 }, scale: 0.9,
    },
    ghost: {
      about: 'A silent leap: no dust, chips or lamps, only the streak and the wire.',
      colors: ['#9fd8ff', '#3a5f9a', '#e4f4ff', '#ffffff'], parts: { dust: { off: true }, chips: { off: true }, lamps: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const r = fx.p.body;
    const flight = fx.p.flight;
    const reach = fx.p.reach;
    const th = (fx.p.angle * Math.PI) / 180;
    const tan = Math.tan(th);
    const cr = fx.p.crouch;
    const lamps = Math.round(fx.p.lamps);
    const wire = fx.p.wire;

    // The arc, from the ridge: s in 0..1. It rises, peaks and is still above the ridge when the runner is gone.
    const arc = (s: number): Vec2 => [reach * s, reach * tan * s * (1 - 0.7 * s)];
    const slope = (s: number): number => Math.atan2(reach * tan * (1 - 1.4 * s), reach);
    // How far along the arc at second t: quick off the spring, slower toward the apex.
    const tau = (t: number): number => clamp01((t - CROUCH) / flight);
    const prog = (t: number): number => {
      const k = tau(t);
      return 1.25 * k - 0.25 * k * k;
    };
    const env = keys([0, 0.02], [0.05, 1], [0.9, 1], [1, 0.02]);

    // ---- the street below: lamps
    // One layer a lamp: the post, the lamp head and its glow are drawn together by the shape.
    const LAMP = 0.55;
    for (let i = 0; i < lamps; i += 1) {
      const x = LAMP_X + 0.75 * i;
      fx.shape(streetLamp, {
        name: 'lamps', pos: [x, STREET + LAMP * 0.95], size: (u) => LAMP * env(u), color: 'secondary', color2: 'accent', color3: 'core', glow: 1,
        p: { head: 0.2 * Math.sqrt(chunk), post: Math.max(0.055, 0.04 * chunk), glow: 1 },
      });
    }

    // ---- the tiled ridge under the runner's feet
    fx.shape(tileRidge, {
      name: 'ridge', pos: [0, RIDGE_Y], size: (u) => RQ * env(u), color: 'secondary', color2: 'accent', color3: 'core',
      p: { apex: -RIDGE_Y / RQ, slope: 0.5, bottom: -0.7, row: 0.17, tw: 0.27, joint: Math.max(0.012, 0.01 * chunk), cap: 0.05 },
    });

    // ---- the runner: coiled on the ridge, then a streak along the arc
    const crouchSize = (k: number): Vec2 => [0.4 * r * (1 + 0.55 * cr * k), 0.4 * r * (1 - 0.42 * Math.min(cr, 1.5) * k)];
    const pose = (t: number): { pos: Vec2; size: Vec2; rot: number } => {
      if (t < CROUCH) {
        const k = ease.inOut(t / CROUCH);
        const s = crouchSize(k);
        const born = ease.out(clamp01(t / 0.1));
        return { pos: [0, s[1] * 0.55 * born], size: [Math.max(0.001, s[0] * born), Math.max(0.001, s[1] * born)], rot: 0 };
      }
      const sp = prog(t);
      const p = arc(sp);
      const c = crouchSize(1);
      const a = slope(sp);
      // The spring: a long stretch along the flight that relaxes to a compact body.
      const stretch = lerp(0.4 * r * 2.2, 0.4 * r * 1.3, ease.out(clamp01((t - CROUCH) / 0.5)));
      const blend = ease.out(clamp01((t - CROUCH) / 0.07));
      const g = 1 - ease.in(clamp01((tau(t) - 0.8) / 0.2));
      const size: Vec2 = [lerp(c[0], stretch, blend) * g, lerp(c[1], 0.4 * r * 0.75, blend) * g];
      return { pos: [lerp(0, p[0], blend), lerp(c[1], p[1] + 0.02, blend)], size: [Math.max(0.001, size[0]), Math.max(0.001, size[1])], rot: a * blend };
    };
    const at = (u: number) => pose(u * D);
    fx.shape(disc, {
      name: 'runner', pos: (u) => at(u).pos, size: [(u) => at(u).size[0], (u) => at(u).size[1]], rot: (u) => at(u).rot, color: 'primary', color2: 'core', glow: 1,
      p: { radius: 0.7, bloom: 0.8 },
    });

    // The streak the body leaves, from the spring to the end of the arc; it draws itself closed behind the runner.
    fx.ribbon({
      name: 'streak', segments: 28, color: ['accent', 'primary', 'core'], glow: 1, taper: (q) => q ** 0.7,
      width: (u) => 0.34 * r * Math.sqrt(chunk) * (u * D < CROUCH ? 0 : 1),
      head: (u) => prog(u * D),
      tail: (u) => {
        const k = tau(u * D);
        return Math.max(0, prog(u * D) - 0.5, ease.in(clamp01((k - 0.7) / 0.3)));
      },
      path: (s) => arc(s),
    });

    // ---- the wire: slack while the runner crouches, snaps taut at the spring, hums, and whips away
    const anchorS = 0.32;
    const anchor: Vec2 = [arc(anchorS)[0], arc(anchorS)[1] + 1.3 + 0.4 * wire];
    const hold = 0.3;
    fx.ribbon({
      name: 'wire', segments: 24, color: ['accent', 'core'], glow: 0.7, taper: () => 1,
      width: (u) => {
        const t = u * D;
        const grow = clamp01((t - (CROUCH - 0.2)) / 0.12);
        return 0.045 * Math.sqrt(chunk) * grow;
      },
      head: 1,
      tail: (u) => ease.in(clamp01((u * D - (CROUCH + hold)) / 0.22)),
      path: (s, u) => {
        const t = u * D;
        const from: Vec2 = t < CROUCH ? [0.1, 0.4 * r] : arc(Math.min(prog(t), prog(CROUCH + hold)));
        const x = from[0] + (anchor[0] - from[0]) * s;
        const y = from[1] + (anchor[1] - from[1]) * s;
        // Slack before the spring; after it a wave that runs down the wire and dies away.
        const slack = t < CROUCH ? 0.4 * Math.sin(Math.PI * s) * (1 - ease.in(clamp01((t - (CROUCH - 0.2)) / 0.2))) : 0;
        const tt = Math.max(0, t - CROUCH);
        const hum = wire * Math.exp(-5 * tt) * Math.sin(Math.PI * s) * Math.sin(TAU * (4 * tt - 1.5 * s));
        return [x - hum * 0.3, y - slack + hum];
      },
    });

    // ---- what the spring kicks up
    const debris = fx.p.debris;
    if (debris > 0) {
      fx.sprites({
        name: 'dust', sprite: 'puff', at: CROUCH, count: 7 * debris * n, emit: 0.06, life: [0.5, 0.9],
        from: { shape: 'box', w: 0.7, h: 0.1, at: [0, 0.05] }, dir: Math.PI * 0.62, spread: 1.4, speed: [0.5, 1.6], gravity: -0.3, drag: 1.6,
        size: [0.13, 0.24], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.5), color: ['secondary', 'accent', 'core'], glow: 0.2,
      });
      fx.sprites({
        name: 'chips', sprite: 'shard', at: CROUCH, count: 9 * debris * n, emit: 0.05, life: [0.5, 0.9],
        from: { shape: 'box', w: 0.5, h: 0.1, at: [0, 0.05] }, dir: Math.PI / 2, spread: 1.7, speed: [1.8, 3.8], gravity: 7, drag: 0.4, spin: [-8, 8],
        size: [0.05, 0.09], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), color: ['secondary', 'primary', 'accent'], glow: 0.1,
      });
    }

    fx.light({ name: 'runner', at: CROUCH, dur: 0.6, pos: [0, 0.4], color: 'primary', intensity: keys([0, 0], [0.1, 0.9], [1, 0]), radius: 3.5 });
    fx.sound('whoosh', { at: CROUCH, volume: 0.7, pitch: 1.1 });
    fx.sound('zap', { at: CROUCH, volume: 0.3, pitch: 0.7 });
    fx.feel({ at: CROUCH, shake: 0.1 });
    fx.signal('launch', CROUCH);
  },
});
