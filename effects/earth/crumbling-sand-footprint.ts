import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { sandFootprint, sandSlip } from '../../shapes/earth-crumbling-sand-footprint.ts';

const duration = 1.65;

export default defineEffect({
  id: 'earth.crumbling-sand-footprint',
  title: 'Crumbling sand footprint',
  category: 'earth',
  kind: 'grains',
  objects: [],
  use: 'Play at the centre of a bare step on sand, toes along +x, as loose grains tumble into the impression and cover it.',
  find: {
    en: ['footprint sand crumbling inward', 'barefoot sand track', 'sand filling a footprint', 'collapsing beach footprint', 'windblown footstep', 'toe prints in sand'],
    zh: ['沙滩脚印', '沙子向内塌落', '沙粒填平脚印', '赤脚足迹', '流沙掩埋足印'],
  },
  events: ['footstep', 'land'],
  timing: 'once',
  duration,
  extent: 1.12,
  extentMax: 1.5,
  elemental: true,
  params: {
    length: { default: 1, min: 0.68, max: 1.32, about: 'Length of the print relative to an ordinary stride.' },
    breadth: { default: 1, min: 0.77, max: 1.25, about: 'Width across the ball of the foot and the fan of toes.' },
    arch: { default: 1, min: 0.45, max: 1.36, about: 'How far the inner arch scoops into the middle of the print.' },
    depth: { default: 1, min: 0.45, max: 1.9, about: 'Depth of the shadow cast inside each well by the sand wall.' },
    ridge: { default: 0.046, min: 0.022, max: 0.078, about: 'Thickness of the raised bank curling over the edge.' },
    hold: { default: 0.32, min: 0.1, max: 0.65, about: 'Seconds before the sides begin to give way.' },
    roughness: { default: 1, min: 0.33, max: 1.65, about: 'How unevenly clumps of sand break from the bank.' },
    count: { default: 19, min: 12, max: 28, about: 'Rows of loose grains per unit of the track.' },
    grainSize: { default: 0.3, min: 0.17, max: 0.38, about: 'Size of loose grains relative to the gap between them.' },
    moisture: { default: 0.12, min: 0, max: 1, about: 'Strength of reflected light and rippling glints, 0 for dry sand.' },
  },
  variants: {
    wetGlow: {
      about: 'A luminous turquoise print pools with rippling light on a wet beach at night.',
      colors: { primary: '#35e6ed', secondary: '#075389', accent: '#68fff6', core: '#e1ffff' },
      params: { hold: 0.62, roughness: 0.42, moisture: 1, depth: 0.6, ridge: 0.032, count: 14 },
      parts: { bank: { blend: 'add' } },
    },
    dune: {
      about: 'Fine golden sand slides quickly over a narrow step on a dry dune.',
      colors: ['#e3aa59', '#8d4925', '#ffe09a', '#fff5cd'],
      params: { count: 27, breadth: 0.84, grainSize: 0.22, hold: 0.12, roughness: 1.5, moisture: 0 },
      speed: 1.22,
    },
    blackSand: {
      about: 'A wide heavy tread leaves a high copper lip and coarse grains on volcanic sand.',
      colors: ['#776878', '#352944', '#f78f5f', '#ffcea1'],
      params: { breadth: 1.2, ridge: 0.073, count: 12, grainSize: 0.37, depth: 1.8, arch: 0.6 },
    },
  },
  build(fx) {
    const a = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = [a.length * k, a.breadth * k] as const;
    const press = keys([0, 0.48], [0.07, 1], [0.83, 1], [0.96, 0], [1, 0]);
    const collapse = (u: number) => {
      const t = clamp01((u * duration - a.hold) / (duration * 0.94 - a.hold));
      return t * (0.55 + t * 0.45);
    };
    const base = { size, space: 'ground', dur: duration, alpha: press } as const;
    const profile = { collapse, arch: a.arch, depth: a.depth, wet: a.moisture, rough: a.roughness, ridge: a.ridge };
    fx.shape(sandFootprint, {
      ...base, name: 'imprint', color: 'primary', color2: 'secondary', color3: 'accent',
      p: profile, glow: 0.26 * a.moisture,
    });
    fx.shape(sandFootprint, {
      ...base, name: 'bank', color: 'primary', color2: 'accent', color3: 'core',
      p: { ...profile, bank: 1 }, glow: 0.68 * a.moisture,
    });
    fx.shape(sandSlip, {
      ...base, name: 'grains', color: 'secondary', color2: 'accent', color3: 'core',
      p: { cells: a.count, grain: a.grainSize, collapse, arch: a.arch },
    });
    fx.sound('hit', { volume: 0.22, pitch: 0.72 });
    fx.sound('sweep', { at: a.hold, volume: 0.12, pitch: 0.84 });
  },
});
