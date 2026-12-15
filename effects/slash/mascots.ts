import { clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Param = 'size' | 'crouch' | 'windUp' | 'shadowSpread' | 'wobbles' | 'leap' | 'snapWidth' | 'dust' | 'sparks';

/** Seconds the snap upward takes, from the release to the last thing leaving. */
const SNAP = 0.3;
/** The quad's share of a disc or ring drawn at radius 0.9, so a shape's size is the body's own half-size over this. */
const FIT = 0.9;

/**
 * The squash of the mascot's body at time t (seconds): how tall (h) and wide (w) it is as a share of its rest size, how
 * high its feet have lifted (lift, units) and how much of it is left (k, 1 until it shrinks away high above).
 * Volume stays the same, so as it sinks it widens. `shiver` is how hard the tiny wobbles shake the sinking body.
 */
function pose(t: number, windUp: number, crouch: number, wobbles: number, leap: number, shiver: number) {
  if (t < windUp) {
    const s = t / windUp;
    const h = 1 - crouch * ease.smooth(s) + shiver * 0.035 * Math.sin(Math.PI * 2 * wobbles * s) * s;
    return { h, w: h ** -0.7, lift: 0, k: 1 };
  }
  const s = clamp01((t - windUp) / SNAP);
  const h = lerp(1 - crouch, 1.5, ease.outExpo(clamp01(s / 0.3)));
  return { h, w: h ** -0.7, lift: leap * ease.in(s), k: 1 - ease.in(clamp01((s - 0.45) / 0.55)) };
}

/**
 * The crouch before the leap. `calm` is the reduced-motion version: the same sink and snap, with no tremble, no dust, no
 * sparks and a slow, plain swell in place of the fast sweep of the crescents.
 */
function crouching(fx: Fx<Param>, calm: boolean): void {
  const { size: R, crouch, windUp, shadowSpread, leap } = fx.p;
  const wobbles = Math.round(fx.p.wobbles);
  const shiver = calm ? 0 : 1;
  const at = (t: number) => pose(t, windUp, crouch, wobbles, leap, shiver);
  const live = windUp + SNAP;
  /** Where the body's middle is at time t. */
  const middle = (t: number): Vec2 => {
    const q = at(t);
    return [0, R * q.h + q.lift];
  };

  // The shadow on the floor: it spreads as the body flattens, darkens a little with the weight and shrinks away as the
  // feet leave it. A flat floor shape, so a game's view squashes it as it does any ground mark.
  const spread = (t: number): number => {
    const q = at(t);
    return R * (1 + (q.w - 1) * 0.6) * shadowSpread * q.k / (1 + 0.5 * q.lift);
  };
  fx.shape(disc, {
    name: 'shadow', space: 'ground', dur: live + 0.05, color: 'secondary', color2: 'secondary',
    size: [(u) => spread(u * (live + 0.05)), (u) => spread(u * (live + 0.05)) * 0.34],
    alpha: (u) => 0.3 + 0.4 * ease.smooth(clamp01((u * (live + 0.05)) / windUp)) * (1 - clamp01(((u * (live + 0.05)) - windUp) / SNAP)),
    glow: 0.15, p: { radius: 0.9, hole: -1, bloom: 0.4 },
  });

  // The body: a round, soft mascot-shaped belly that sinks into a wide squash and snaps tall, then shrinks away above.
  fx.shape(disc, {
    name: 'body', dur: live, color: 'primary', color2: 'core',
    pos: (u) => middle(u * live),
    size: [(u) => Math.max(1e-3, (R * at(u * live).w * at(u * live).k) / FIT), (u) => Math.max(1e-3, (R * at(u * live).h * at(u * live).k) / FIT)],
    alpha: keys([0, 0.3], [0.12, 0.55], [0.8, 0.5], [1, 0.4]), glow: 0.4, p: { radius: 0.9, hole: -1, bloom: 0.7 },
  });
  // The outline of the same body, drawn with it.
  fx.shape(ring, {
    name: 'body', dur: live, color: 'accent', color2: 'core',
    pos: (u) => middle(u * live),
    size: [(u) => Math.max(1e-3, (R * at(u * live).w * at(u * live).k) / 0.8), (u) => Math.max(1e-3, (R * at(u * live).h * at(u * live).k) / 0.8)],
    alpha: keys([0, 0], [0.1, 0.9], [0.85, 0.9], [1, 0.6]), glow: 0.5, p: { radius: 0.8, width: 0.1, bloom: 0.4 },
  });

  // Each tiny wobble pulses across the belly as a ring that swells from the middle out to the skin, spaced through
  // the sinking and one more as the body lets go.
  const pulses = calm ? 1 : wobbles;
  for (let i = 0; i < pulses; i++) {
    const t = calm ? windUp * 0.7 : windUp * (0.3 + (0.62 * i) / Math.max(1, pulses - 1 || 1));
    const q = at(Math.min(t, windUp));
    const dur = 0.2;
    fx.shape(ring, {
      name: 'wobble', at: Math.min(t, live - dur), dur, pos: [0, R * q.h] as Vec2,
      size: [(R * q.w) / FIT * 0.95, (R * q.h) / FIT * 0.95], color: 'core', color2: 'accent',
      alpha: fall(0.15, ease.out), glow: 0.6,
      p: { radius: ramp(0.15, 0.92, ease.outCubic), width: ramp(0.2, 0.04, ease.out), bloom: 0.6 },
    });
  }

  // Dust pushed out sideways along the floor as the feet press down.
  if (!calm && fx.p.dust >= 1) {
    for (const side of [1, -1]) {
      fx.sprites({
        name: 'dust', sprite: 'puff', at: windUp * 0.25, count: (fx.p.dust / 2) * fx.intensity, emit: windUp * 0.6, life: [0.3, 0.5],
        from: { shape: 'point', at: [side * R * 0.9, 0.05] }, dir: side > 0 ? 0.25 : Math.PI - 0.25, spread: 0.5, speed: [0.8 * R, 2 * R], drag: 3,
        gravity: -0.8, size: [0.1 * R + 0.06, 0.2 * R + 0.1], sizeOver: ramp(0.6, 1.3, ease.out), rot: [0, 6.28], color: ['secondary', 'accent', 'core'],
        alphaOver: keys([0, 0.6], [0.4, 0.5], [1, 0]), glow: 0.1,
      });
    }
  }

  // The snap: two crescents of speed rise up the sides of the body as it leaves the floor.
  const reach = R * 2.2 + 0.6 * leap;
  const thick = fx.p.snapWidth * Math.sqrt(R / 0.8 + 0.2);
  for (const side of [1, -1]) {
    fx.ribbon({
      name: 'snap', at: windUp, dur: SNAP, segments: 20,
      path: (s) => [side * R * (1.05 + 0.15 * Math.sin(Math.PI * s) - 0.35 * s * s) * Math.max(0.55, pose(windUp + 0.02, windUp, crouch, wobbles, leap, 0).w * 0.8 + 0.2), R * 0.2 + reach * s],
      head: calm ? ramp(0, 1, ease.out) : ramp(0, 1, ease.outQuint), tail: keys([0, 0], [0.2, 0.05], [1, 1]),
      width: keys([0, thick], [0.55, thick * 0.8], [0.95, 0]), color: ['accent', 'primary', 'core'], alpha: fall(0.6), glow: 0.8,
    });
  }

  // Sparks flicked up off the body as it springs.
  if (!calm && fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: windUp, count: fx.p.sparks * fx.intensity, emit: 0.06, life: [0.3, 0.55],
      from: { shape: 'disc', r: R * 0.6, at: [0, R * 1.2] }, dir: Math.PI / 2, spread: 1.6, speed: [2.5 + 0.8 * R, 6 + 1.6 * R], drag: 3, gravity: 7,
      size: [0.05, 0.1], aspect: [2, 3.5], sizeOver: fall(0.3), alphaOver: fall(0.5), color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  fx.light({ name: 'snap', at: windUp, dur: 0.3, color: 'primary', radius: 3 * R + 1, intensity: keys([0, 1.4], [1, 0]), pos: [0, R * 1.2] });
  fx.feel(calm ? {} : { at: windUp, shake: 0.12 });
  fx.sound('charge', { volume: 0.5 });
  fx.sound('pop', { at: windUp, pitch: 1.1 });
}

export default defineEffect({
  id: 'slash.mascots',
  title: 'Crouch before the leap',
  category: 'slash',
  use: 'A round mascot winds up to jump: it sinks into a wide squash, its shadow flattens, tiny wobbles run across its belly, then it snaps upward. Play it at the character\'s feet just before the jump.',
  find: {
    en: ['crouch', 'squash', 'jump wind up', 'anticipation', 'mascot jump', 'squash and stretch', 'leap', 'spring', 'hop', 'cute jump'],
    zh: ['蓄力跳跃', '挤压', '起跳前蹲', '吉祥物', '弹跳', '压扁拉伸'],
  },
  events: ['jump', 'charge.release'],
  timing: 'once',
  duration: 0.95,
  extent: 2.6,
  center: [0, 1.6],
  extentMax: 3.8,
  elemental: true,
  params: {
    size: { default: 0.8, min: 0.5, max: 1.3, about: 'Half-width of the mascot\'s round body at rest, in units.' },
    crouch: { default: 0.42, min: 0.15, max: 0.65, about: 'How deep the body sinks: the share of its height it loses before the leap. It widens in proportion.' },
    windUp: { default: 0.42, min: 0.2, max: 0.6, about: 'Seconds the sinking takes before the snap: short is eager, long is a slow, heavy wind-up.' },
    shadowSpread: { default: 1.25, min: 0.8, max: 1.8, about: 'How wide the shadow flattens out under the squash, as a share of the body.' },
    wobbles: { default: 3, min: 1, max: 6, about: 'How many tiny wobbles shiver the sinking body and pulse rings across the belly.' },
    leap: { default: 2.2, min: 1, max: 4, about: 'How high, in units, the body springs, and how far the crescents of speed climb.' },
    snapWidth: { default: 0.3, min: 0.1, max: 0.6, about: 'Thickness of the two crescents of speed that rise beside the body at the snap.' },
    dust: { default: 8, min: 0, max: 20, about: 'Puffs of dust pushed out along the floor as the feet press down; 0 for none.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks flicked up off the body as it snaps; 0 for none.' },
  },
  variants: {
    mini: { about: 'A tiny critter\'s quick hop: a small body that dips shallow and pops up fast.', scale: 0.6, params: { windUp: 0.25, crouch: 0.3, dust: 3, sparks: 5 } },
    heavy: {
      about: 'A heavy mascot gathering for a big jump: a deep, slow crouch, a wide shadow and a cloud of dust.',
      params: { crouch: 0.62, windUp: 0.58, shadowSpread: 1.7, dust: 18, leap: 3, wobbles: 2 },
    },
    toxic: { about: 'A toxic slime squatting to leap: green and shivering.', colors: ['#8dff3a', '#2f9f2a', '#e6ff9a'], params: { wobbles: 6, sparks: 4 }, parts: { dust: { off: true } } },
    springy: { about: 'A springy bouncer: many quick wobbles, a high leap and a burst of sparks.', params: { wobbles: 5, leap: 3.6, sparks: 22, snapWidth: 0.5, windUp: 0.3 }, speed: 1.2 },
  },
  source: 'mascots/crouch-before-the-leap',
  build(fx) {
    crouching(fx, false);
  },
  reduced(fx) {
    crouching(fx, true);
  },
});
