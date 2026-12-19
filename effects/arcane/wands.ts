import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'gather' | 'charge' | 'motes' | 'swirl' | 'knot' | 'halo' | 'settle' | 'sparks';

/**
 * Motes into the tip. The origin is the wand tip. Loose motes drift in from a ring of room around it and cling to the
 * tip; each flashes once as it is caught. They build a small white knot, which pops once when the last arrives and
 * settles into a steady glow, then dims. `calm` is the reduced-motion version: the same gathering, slower and without
 * the sparks, the swirl or the pop.
 */
function gathering(fx: Fx<Param>, calm: boolean): void {
  const { gather: R, charge, knot, halo, settle } = fx.p;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const swirl = calm ? 0 : fx.p.swirl;
  const live = charge + settle;
  // The last mote lands as the charge ends: they are released over all but their own flight (0.4 s).
  const emit = Math.max(0.1, charge - 0.45);
  const lastLife = charge - emit;

  // The ring of room the motes come from, closing in on the tip as the charge builds.
  fx.shape(ring, {
    name: 'draw', dur: charge, size: R * 1.15, color: 'accent', color2: 'primary',
    alpha: soft ? keys([0, 0], [0.2, 0.55], [0.8, 0.4], [1, 0]) : 0.9, glow: 0.6,
    p: { radius: ramp(0.87, 0.08, ease.inOut), width: soft ? ramp(0.03, 0.012) : keys([0, 0.01], [0.15, 0.03], [0.8, 0.02], [1, 0]), bloom: 0.5 },
  });

  // The motes: they drift out a little first as if loose in the room, then are drawn in, turning as they come. Each swells
  // and flashes as it is caught, in the last tenth of its flight.
  fx.sprites({
    name: 'motes', sprite: 'mote', count: fx.p.motes * n, emit, life: [Math.min(0.4, lastLife), Math.min(0.55, lastLife + 0.12)],
    from: { shape: 'ring', r: R * 0.85 }, speed: [0.1, 0.5], drag: 2, orbit: [swirl * 0.6, swirl * 1.4],
    pull: { to: [0, 0], over: ramp(0, 1, ease.in) }, size: soft ? [0.1, 0.18] : [0.06, 0.1], sizeOver: keys([0, 0.2], [0.15, 0.7], [0.8, 0.7], [0.92, soft ? 1.9 : 1.35], [1, 0]),
    alphaOver: keys([0, 0], [0.12, 1], [1, 1]), color: ['primary', 'accent', 'core', 'secondary'], glow: 1,
    each: (p) => { if (p.u > 0.85) p.glow = Math.min(1.5, p.glow * 1.5); },
  });

  // The knot: a small white-hot point that gathers with the motes, swells once at the last of them and settles to a
  // steady glow, then shrinks away. Flat themes need it to end by size, so it ends at 0.
  const t1 = charge / live;
  const pop = calm ? 1.15 : 1.5;
  const grow = (u: number): number => {
    if (u < t1) return 0.25 + 0.75 * ease.inOut(clamp01(u / t1)) ** 1.4 * 0.7;
    const s = (u - t1) / (1 - t1);
    const settleTo = 0.95 + 0.05 * Math.sin(s * 12 * (calm ? 0 : 1));
    const base = 0.75 + (pop - 0.75) * (1 - ease.outCubic(clamp01(s / 0.25))) + (settleTo - 0.75) * ease.outCubic(clamp01(s / 0.25));
    return base * (1 - ease.in(clamp01((s - 0.7) / 0.3)));
  };
  const KNOT_FIT = 0.7;
  fx.shape(disc, {
    name: 'knot', dur: live, size: (u) => Math.max(1e-3, (knot * grow(u)) / KNOT_FIT), color: 'primary', color2: 'core',
    alpha: keys([0, 0.6], [0.15, 1], [1, 1]), glow: 0.9, p: { radius: 0.7, hole: -1, bloom: 0.8 },
  });
  // The soft light around the knot, brighter as the charge nears its end.
  if (soft) fx.shape(glow, {
    name: 'halo', dur: live, size: (u) => Math.max(1e-3, knot * halo * grow(u) * 1.3), color: 'secondary', color2: 'primary',
    alpha: keys([0, 0], [t1, 0.7], [1, 0.4]), glow: 1, p: { radius: 1, power: 1.5 },
  });

  // The pop as the last mote lands.
  if (!calm) {
    fx.shape(ring, {
      name: 'flash', at: charge, dur: 0.22, size: knot * 5, color: 'core', color2: 'accent', alpha: soft ? fall(0.2, ease.out) : 1, glow: 0.9,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.22, soft ? 0.03 : 0, ease.out), bloom: 0.8 },
    });
  }

  // A few sparks shaken off as it settles; they fall.
  if (!calm && fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: charge, count: fx.p.sparks * n, emit: 0.05, life: [0.3, 0.55], from: { shape: 'disc', r: knot * 0.5 },
      speed: [1.5, 4.2], drag: 3, gravity: 3.5, size: [0.045, 0.085], aspect: [1.8, 3], sizeOver: fall(0.3), alphaOver: fall(0.5),
      color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
    });
  }

  fx.light({ name: 'halo', dur: live, color: 'primary', radius: 2.5 * R, intensity: keys([0, 0], [t1, 1.2], [t1 + 0.1, 1.6], [0.8, 0.9], [1, 0]) });
  fx.sound('charge', { volume: 0.5 });
  fx.sound('sparkle', { at: charge });
}

export default defineEffect({
  id: 'arcane.wands',
  title: 'Motes into the tip',
  category: 'arcane',
  kind: 'motes',
  objects: [],
  use: 'A wand or staff charges: loose motes drift in from the room and cling to its tip until a small white knot forms and settles into a steady glow. Place it on the wand tip.',
  find: {
    en: ['wand charge', 'gather motes', 'staff charging', 'magic items', 'cling to tip', 'spell charge up', 'wand tip glow', 'mana gather'],
    zh: ['法杖充能', '魔杖聚光', '魔力汇聚', '法杖尖端', '光点汇聚'],
  },
  events: ['charge.release', 'spell.cast'],
  timing: 'once',
  duration: 1.5,
  extent: 2.2,
  extentMax: 3.6,
  elemental: true,
  params: {
    gather: { default: 1.8, min: 0.8, max: 3, about: 'Radius of the room the motes are drawn in from, in units.' },
    charge: { default: 0.8, min: 0.4, max: 1.0, about: 'Seconds the gathering takes, until the last mote is caught and the knot pops.' },
    motes: { default: 20, min: 8, max: 40, about: 'How many loose motes are drawn in; each flashes as it is caught.' },
    swirl: { default: 1, min: 0, max: 3, about: 'How fast the motes turn round the tip on their way in; 0 draws them straight in.' },
    knot: { default: 0.22, min: 0.12, max: 0.4, about: 'Half-width of the white knot at the tip once it has formed, in units.' },
    halo: { default: 2, min: 1, max: 3.5, about: 'How wide the soft light round the knot spreads, as a multiple of the knot.' },
    settle: { default: 0.5, min: 0.25, max: 0.5, about: 'Seconds the knot holds its steady glow before it dims away.' },
    sparks: { default: 8, min: 0, max: 24, about: 'Sparks shaken off the knot as it settles; 0 for none.' },
  },
  variants: {
    mini: { about: 'A tiny wand charge: few motes drawn from close by into a small bright knot.', scale: 0.8, params: { motes: 12, gather: 1.2, sparks: 3, knot: 0.3 } },
    storm: { about: 'A staff gathering a storm: a wide, fast swirl of many motes and a big bright knot.', params: { gather: 2.7, motes: 38, swirl: 3, knot: 0.34, halo: 3, charge: 0.6 } },
    toxic: { about: 'A poisoned staff: green motes drawn straight in, no sparks.', colors: ['#8dff3a', '#2f9f2a', '#e6ff9a'], params: { swirl: 0, sparks: 0 }, parts: { flash: { off: true } } },
    radioactiveRewind: {
      about: 'Radioactive green sparks retrace their paths and fuse into a flashing nucleus.',
      reverse: true, speed: 0.65, scale: 1.45, colors: ['#99ff23', '#24df62', '#eaff45', '#f4ffd6'],
      params: { charge: 0.98, settle: 0.5, sparks: 24, knot: 0.26, halo: 2.7 },
      parts: { draw: { off: true }, motes: { off: true }, sparks: { size: 1.22 }, flash: { size: 0.72 } },
    },
    slow: { about: 'A slow, solemn charge: motes drift in over a long time and the knot holds its glow.', speed: 0.7, params: { charge: 1, motes: 28, settle: 0.5 } },
  },
  source: 'wands/motes-into-the-tip',
  build(fx) {
    gathering(fx, false);
  },
  reduced(fx) {
    gathering(fx, true);
  },
});
