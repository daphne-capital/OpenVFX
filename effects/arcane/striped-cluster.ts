import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { stripedOrb } from '../../shapes/striped-orb.ts';

export default defineEffect({
  id: 'arcane.striped-cluster',
  title: 'Striped orb cluster',
  category: 'arcane',
  use: 'Mark a spell target with a bunch of red and black striped orbs that swell together and snap back into the centre.',
  find: {
    en: ['red and black striped cluster', 'striped orb cluster', 'bunch of banded spheres', 'striped magic balls', 'red black striped motes'],
    zh: ['红黑条纹球团', '红黑相间的条纹球簇', '条纹魔法球', '聚拢的斑纹光球'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.2,
  extent: 1.72,
  extentMax: 2.28,
  kind: 'motes',
  objects: [],
  params: {
    count: { default: 6, min: 3, max: 9, about: 'Number of smaller orbs around the large one.' },
    radius: { default: 0.68, min: 0.5, max: 0.85, about: 'Half-size of the leading orb in effect units.' },
    spread: { default: 0.91, min: 0.72, max: 1.16, about: 'Distance the smaller orbs spring out from the centre.' },
    bands: { default: 3.2, min: 2, max: 5, about: 'Stripe repeats across the diameter of an orb.' },
    thickness: { default: 0.45, min: 0.33, max: 0.65, about: 'Fraction of each repeat occupied by the dark band.' },
    tilt: { default: 0.58, min: -1.2, max: 1.3, about: 'Angle of the stripes in radians.' },
    roll: { default: 0.64, min: 0.12, max: 1.4, about: 'How many bands roll past the face during the spell.' },
    flecks: { default: 15, min: 5, max: 30, about: 'Number of glints shed as the cluster opens.' },
  },
  variants: {
    redAndBlack: {
      about: 'Use vivid red and jet black with broad stripes for a danger signal.',
      colors: ['#ff242a', '#000000', '#ff7e74'], params: { bands: 2.6, thickness: 0.52, count: 7 },
    },
    peppermint: {
      about: 'A loose cluster of small mint and cream beads for a sweet pickup.',
      colors: ['#13ac93', '#fff4d8', '#9effed'], params: { radius: 0.52, spread: 1.07, tilt: -0.8, count: 8 },
    },
    eclipse: {
      about: 'Three violet moons slowly roll around a large dark pearl for a heavy curse.',
      colors: ['#7733cb', '#160724', '#f7a1ff'], speed: 0.76, params: { count: 3, radius: 0.85, bands: 2, roll: 0.24, thickness: 0.6 },
    },
  },
  build(fx) {
    const { count, radius, spread, bands, thickness, tilt, roll, flecks } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'bands' | 'thickness' | 'tilt' | 'roll' | 'flecks', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const start = fx.rand.angle();
    const packing = 1 - 0.052 * Math.max(0, n - 6);
    const swell = keys([0, 0], [0.18, 1.08], [0.3, 0.96], [0.63, 1], [0.78, 1.04], [0.96, 0], [1, 0]);
    const reach = keys([0, 0.23], [0.23, 1.08], [0.36, 0.96], [0.7, 1], [0.94, 0], [1, 0]);
    for (let i = 0; i <= n; i++) {
      const centre = i === n;
      const name = centre ? 'heart' : 'satellites';
      const custom = fx.recoloured(name);
      const theta = start + i * Math.PI * 2 / n + fx.rand.range(-0.08, 0.08);
      const r = centre ? 0 : k * spread * fx.rand.range(0.9, 1.08);
      const size = k * radius * (centre ? 1.12 : packing * fx.rand.range(0.65, 0.86));
      const at = centre ? 0 : 0.04 + 0.12 * i / n;
      const angle = tilt + (centre ? 0 : fx.rand.range(-0.23, 0.23));
      const phase = centre ? 0 : fx.rand.range(-0.25, 0.25);
      fx.shape(stripedOrb, {
        name, at, dur: (centre ? 1.16 : 1.05) - at,
        pos: u => {
          const a = theta + 0.38 * ease.outCubic(u);
          const d = r * reach(u);
          return [Math.cos(a) * d, Math.sin(a) * d];
        },
        size: u => size * swell(u), glow: 0,
        color: custom ? 'primary' : 'bad', color2: 'secondary', color3: custom ? 'accent' : 'core',
        p: { bands, widthRatio: thickness, shade: custom ? 1 : 0.045, tilt: angle,
          roll: u => phase + roll * ease.outCubic(u) },
      });
    }
    fx.sprites({
      name: 'glints', at: 0.13, emit: 0.22, count: flecks * fx.intensity, life: [0.32, 0.64],
      from: { shape: 'ring', r: (spread + 0.38 * radius) * k }, speed: [1.05 * k, 2.55 * k], drag: 3.8,
      sprite: 'spark', size: [0.052, 0.09], aspect: [1.45, 2.65], sizeOver: fall(0.35),
      color: fx.recoloured('glints') ? 'accent' : 'bad', glow: 0.45,
    });
    fx.sound('hit', { at: 0.12, volume: 0.36, pitch: 1.25 });
  },
});
