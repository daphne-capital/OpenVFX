import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { rollingCell, cellInterior } from '../../shapes/cell-ricochet.ts';

type Controls = 'radius' | 'spin' | 'travel' | 'squeeze' | 'rim' | 'nucleus' | 'droplets' | 'wallHeight';

function draw(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const fade = keys([0, 0.5], [0.07, 1], [0.76, 1], [0.98, 0]);
  const press = keys([0, 0], [0.13, 0], [0.21, 1], [0.36, -0.32], [0.5, 0.12], [0.65, 0]);
  const impulse = (u: number) => press(u) * p.squeeze * (calm ? 0.35 : 1);
  const roll = (u: number) => {
    const t = Math.max(0, (u - 0.21) / 0.79);
    return t * (1.6 - 0.6 * t);
  };
  const r = (u: number) => p.radius * fade(u);
  const width = (u: number) => r(u) * (1 - impulse(u));
  const pos = (u: number): [number, number] => {
    const run = Math.max(0, 1 - u / 0.18);
    const shift = p.travel * (calm ? 0.14 : 1);
    const x = p.radius * (1 - impulse(u)) - 0.13 * impulse(u);
    return [x + shift * (0.56 * run + roll(u)), shift * (0.31 * roll(u) - 0.2 * run)];
  };
  const size = [(u: number) => width(u) / 0.8, (u: number) => r(u) * (1 + impulse(u)) / 0.8] as const;
  const angle = (u: number) => (calm ? 0.15 : 1) * p.spin * (roll(u) + 0.21 * u);
  const ripple = (u: number) => 0.035 + 0.026 * impulse(u);
  const wall = keys([0, 0.36], [0.15, 1], [0.64, 0.93], [1, 0]);
  fx.ribbon({
    name: 'wall', dur: 0.89, color: ['secondary', 'primary', 'secondary'],
    path: (s,u) => [-0.084 - 0.13 * impulse(u * 0.89) * Math.sin(Math.PI*s), (2*s-1) * p.wallHeight * wall(u)],
    width: u => 0.17 * wall(u), taper: s => Math.sin(Math.PI*s)**0.35,
  });
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'pulse', at: 0.17, dur: 0.52, color: ['secondary', 'accent', 'core'],
      path: (s,u) => [0.025, side * p.wallHeight * (0.06 + u * (0.5+0.4*s))],
      width: u => 0.09 * Math.sin(Math.PI*u), taper: s => Math.sin(Math.PI*s),
    });
  }
  fx.sprites({
    name: 'droplets', sprite: 'mote', at: 0.2, count: p.droplets * fx.intensity,
    life: [0.25, 0.56], dir: 0, spread: 3.05, speed: calm ? 0.6 : [3.6, 6.4], drag: 3.7,
    size: [0.06, 0.105], sizeOver: keys([0,0.3],[0.17,1],[1,0]), color: ['accent','primary','secondary'],
  });
  fx.shape(cellInterior, {
    name: 'cytoplasm', size, pos, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { angle, nucleus: p.nucleus, ripple },
  });
  fx.shape(rollingCell, {
    name: 'membrane', size: [u => 1.35 * size[0](u), u => 1.35 * size[1](u)], pos,
    color: 'primary', color2: 'accent', color3: 'core',
    glow: 0.35, p: { angle, thickness: p.rim, ripple },
  });
  fx.sound('pop', { at: 0.21 });
  fx.signal('bounce', 0.21);
}

export default defineEffect({
  id: 'impact.cell-ricochet',
  title: 'Cell ricochet',
  category: 'impact',
  use: 'Place at the wall contact point to show a microscopic cell compressing and spinning away to the right.',
  find: {
    en: ['microscopic cell spinning off wall', 'bouncing microbe', 'cell rebound', 'squishy membrane impact'],
    zh: ['微观细胞撞墙旋转反弹', '微生物弹跳', '细胞膜挤压'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1,
  extent: 1.73,
  center: [1.13, 0],
  extentMax: 2.5,
  kind: 'deform',
  objects: ['wall'],
  params: {
    radius: { default: 0.52, min: 0.3, max: 0.68, about: 'Radius of the relaxed cell.' },
    spin: { default: 7, min: 2, max: 13, about: 'Rotation in radians during the bounce.' },
    travel: { default: 1.62, min: 0, max: 2.3, about: 'Distance away from the wall after contact.' },
    squeeze: { default: 0.43, min: 0.1, max: 0.63, about: 'Fraction of cell width lost at impact.' },
    rim: { default: 0.105, min: 0.05, max: 0.2, about: 'Thickness of the outer membrane.' },
    nucleus: { default: 0.29, min: 0.16, max: 0.41, about: 'Size of the nucleus within the cell.' },
    droplets: { default: 14, min: 0, max: 30, about: 'Number of flecks kicked out at contact, 0 for none.' },
    wallHeight: { default: 1.39, min: 0.85, max: 1.68, about: 'Length of wall lit up on each side of the hit.' },
  },
  variants: {
    wallLight: {
      about: 'A spinning circle of light stays at the wall for a luminous contact marker.',
      parts: { cytoplasm: { off: true } }, params: { travel: 0, squeeze: 0.1, rim: 0.18, droplets: 0, spin: 11 },
      colors: ['#2acaff', '#4253bc', '#a65aff', '#e1fbff'],
    },
    jelly: {
      about: 'A large soft cell nearly folds in half before rebounding slowly.',
      params: { radius: 0.66, squeeze: 0.62, spin: 3, travel: 1.2 }, speed: 0.82,
      colors: ['#ffaab6', '#cb3d78', '#ffdd91', '#fff7cc'],
    },
    spore: {
      about: 'A tiny green spore tumbles fast through a spray of granules.',
      params: { radius: 0.35, droplets: 26, spin: 12, nucleus: 0.39 }, speed: 1.2,
      colors: ['#89ef5a', '#08765b', '#fff260', '#fffbc8'],
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
