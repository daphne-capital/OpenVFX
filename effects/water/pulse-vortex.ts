import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { tidalFoam, tidalSpiral } from '../../shapes/tidal-spiral.ts';

type Controls = 'radius' | 'eye' | 'curl' | 'arms' | 'count' | 'pulse' | 'turbulence' | 'crestWidth' | 'inwardPull';

function whirl(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const radius = p.radius * Math.sqrt(fx.intensity);
  const start = TAU * fx.rand.next();
  const turn = (u: number) => start + (calm ? 0 : TAU * u);
  const surge = (u: number) => 0.5 - 0.5 * Math.cos(TAU * u * (calm ? 1 : 2)) * p.pulse * (calm ? 0.15 : 1);
  const size = (u: number) => radius * (0.93 + surge(u) * 0.12);
  const close = { size: keys([0, 1], [0.16, 1.03], [0.68, 0.18], [0.9, 0]) };
  const arms = Math.round(p.arms);
  // Leave space between adjacent wave fronts when several arms wind around the eye.
  const curl = p.curl * Math.min(1, 3 / arms);
  const field = { turn, surge, arms, eye: p.eye, curl, rough: p.turbulence, breadth: p.crestWidth };
  fx.shape(tidalSpiral, {
    name: 'current', space: 'ground', size, close, p: field,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.12,
  });
  fx.shape(tidalSpiral, {
    name: 'whitecaps', space: 'ground', size, close, p: { ...field, foam: 1 },
    color: 'accent', color2: 'core', glow: 0.85,
  });

  // Each bead follows a crest into the eye. Hide the wrap by pinching both ends to zero.
  const count = Math.round(p.count * Math.sqrt(fx.intensity));
  const lanes = Math.max(arms, Math.ceil(count / 8));
  for (let i = 0; i < lanes; ++i) {
    const lane = (TAU * (i % arms) + 0.6) / arms + (fx.rand.next() - 0.5) * 0.32;
    const offset = fx.rand.next();
    fx.shape(tidalFoam, {
      name: 'foam', space: 'ground', size, close, color: 'primary', color2: 'core', glow: 0.72,
      p: {
        seed: fx.rand.next(), count: Math.ceil((count - i) / lanes), eye: p.eye, curl,
        pull: p.inwardPull, angle: u => lane - turn(u), clock: u => offset + (calm ? 0 : u),
      },
    });
  }
  fx.sound('rain', { loop: true, volume: 0.38 });
  fx.sound('pop', { when: 'stop', volume: 0.24 });
}

export default defineEffect({
  id: 'water.pulse-vortex',
  title: 'Pulsing water vortex',
  category: 'water',
  use: 'Place at the centre of a whirlpool to pull bright foam into a pulsing hollow in the water.',
  find: {
    en: ['pulsing glowing water vortex', 'luminous whirlpool', 'spiralling water', 'tidal maelstrom', 'glowing water swirl'],
    zh: ['脉动发光水漩涡', '水流旋涡', '发光涡流', '海水漩涡'],
  },
  events: ['water.splash'],
  kind: 'vortex', objects: [], elemental: true,
  timing: 'loop', duration: 3, release: 0.55, extent: 2.1, extentMax: 2.9,
  params: {
    radius: { default: 2, min: 1.1, max: 2.75, about: 'Reach of the outermost foam in units.' },
    eye: { default: 0.13, min: 0.055, max: 0.26, about: 'Fraction of the radius left open at the throat.' },
    curl: { default: 6.2, min: 3.2, max: 10.5, about: 'Radians a crest winds through per radius.' },
    arms: { default: 3, min: 2, max: 5, about: 'Number of whitewater spirals sharing the eye.' },
    count: { default: 24, min: 9, max: 40, about: 'Number of foam beads riding the current.' },
    pulse: { default: 0.95, min: 0.1, max: 1, about: 'Strength of the swell and the light on its crests.' },
    turbulence: { default: 0.85, min: 0.1, max: 1.4, about: 'How far the water wrinkles away from a smooth spiral.' },
    crestWidth: { default: 0.85, min: 0.35, max: 1.5, about: 'Breadth of each breaking wave.' },
    inwardPull: { default: 1, min: 0.55, max: 1.8, about: 'How quickly the foam is drawn down from the outer lip.' },
  },
  variants: {
    tightDrain: {
      about: 'Water corkscrews quickly down a small drain with very little swell.',
      colors: ['#3da4d5', '#15385c', '#72dada', '#e8ffff'], speed: 1.45,
      params: { radius: 1.35, eye: 0.075, curl: 10, arms: 2, inwardPull: 1.55, pulse: 0.12, turbulence: 0.25, crestWidth: 0.5 },
    },
    seaStorm: {
      about: 'A wide green maelstrom breaks into crowded whitecaps around a gaping eye.',
      colors: ['#24ae9f', '#084362', '#8aebbb', '#f2fff3'],
      params: { radius: 2.55, eye: 0.24, arms: 4, curl: 4.2, count: 40, turbulence: 1.35, crestWidth: 1.3 },
    },
    moonPool: {
      about: 'Two slow violet currents glow in a quiet pool without loose foam.',
      colors: ['#8986ee', '#272066', '#ce98ff', '#f6e8ff'], speed: 0.55,
      params: { arms: 2, curl: 4.8, turbulence: 0.12, crestWidth: 1.2 }, parts: { foam: { off: true } },
    },
  },
  build: fx => whirl(fx, false),
  reduced: fx => whirl(fx, true),
});
