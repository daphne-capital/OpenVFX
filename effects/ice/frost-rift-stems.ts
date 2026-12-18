import { defineEffect, ease } from '../../core/index.ts';
import { rimeStem, splitRime } from '../../shapes/frost-rift-stems.ts';

function spread(t: number) {
  return ease.outCubic(Math.max(0, Math.min(1, t)));
}

export default defineEffect({
  id: 'ice.frost-rift-stems',
  title: 'Ice stems from frozen ground',
  category: 'ice',
  use: 'Place at the impact of a frost spell to split the ground and grow branching ice crystals along the break.',
  find: {
    en: ['frozen earth cracks ice stems', 'ice shoots growing from a fissure', 'frost split ground', 'branching crystal sprouts', 'icy fault line'],
    zh: ['冻土开裂长出冰茎', '地裂冰晶', '冰枝破土', '寒霜裂缝', '冰笋生长'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.6,
  extent: 2.15, extentMax: 2.85, center: [0, 0.48],
  elemental: true, kind: 'wave', objects: [],
  params: {
    radius: { default: 2.1, min: 1.45, max: 2.8, about: 'Half span of the fractured patch of ground.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of prismatic shoots along the fault.' },
    height: { default: 0.81, min: 0.46, max: 0.96, about: 'Height of the tallest stem relative to the patch radius.' },
    girth: { default: 0.079, min: 0.04, max: 0.095, about: 'Thickness of the ice stems and their side buds.' },
    gap: { default: 0.064, min: 0.035, max: 0.098, about: 'Width of the split in the ground.' },
    forks: { default: 0.36, min: 0.19, max: 0.52, about: 'Length of the cracks branching away from the fault.' },
    growth: { default: 0.32, min: 0.17, max: 0.55, about: 'Seconds each stem takes to grow from the split.' },
    chips: { default: 21, min: 8, max: 40, about: 'Ice fragments thrown free as the ground breaks.' },
  },
  variants: {
    needles: { about: 'A dense stand of tall thin needles for a fast ice trap.', params: { count: 7, girth: 0.04, height: 0.96, growth: 0.19 }, speed: 1.25 },
    permafrost: { about: 'Three squat crystals heave apart a wide patch of permafrost.', params: { count: 3, height: 0.5, girth: 0.088, gap: 0.094, forks: 0.51, radius: 2.6 }, speed: 0.8 },
    amethyst: { about: 'Violet geodes grow slowly without flying chips for a quiet cave spell.', colors: ['#b58cff', '#42279c', '#ffaada', '#fff7ff'], params: { growth: 0.54, radius: 1.7 }, parts: { chips: { off: true } } },
  },
  build(fx) {
    const { radius, count, height, girth, gap, forks, growth, chips } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const n = Math.round(count);
    fx.shape(splitRime, {
      name: 'fault', space: 'ground', size: r, dur: 1.5,
      color: 'primary', color2: 'secondary', color3: 'core',
      p: {
        reach: u => 0.935 * spread(u * 4.1) * spread((1 - u) * 3.4),
        gap: u => gap * (0.78 + 0.22 * spread(1 - u * 3)) * spread((1 - u) * 3.5), forks,
      },
    });
    for (let i = 0; i < n; i++) {
      const offset = 2 * i / (n - 1) - 1;
      const dist = Math.abs(offset);
      const at = 0.09 + dist * 0.26 + (i % 2) * 0.04;
      const dur = 1.4 - at - dist * 0.17;
      const length = height * (1 - 0.44 * dist) * (Math.round(dist * (n - 1) * 0.5) % 2 ? 0.86 : 1);
      const width = girth * Math.min(1, 5.4 / n) * (1 - dist * 0.24);
      const grow = (u: number) => spread(u * dur / growth) * spread((1 - u) * dur / 0.42);
      fx.shape(rimeStem, {
        name: 'stems', at, dur, size: r,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: {
          root: offset * 0.63, rise: u => length * grow(u),
          girth: u => width * Math.sqrt(grow(u)),
          lean: u => (offset * 0.125 + 0.024 * Math.sin(i * 7)) * grow(u),
          gleam: u => 2.4 * u - 0.45,
        },
      });
    }
    fx.sprites({
      name: 'chips', at: 0.1, emit: 0.28, sprite: 'shard', count: chips * fx.intensity,
      from: { shape: 'disc', r: r * 0.13 }, dir: Math.PI / 2, spread: 2.8,
      life: [0.34, 0.67], speed: [1.2 * r, 2.15 * r], gravity: 4.8 * r, drag: 1.6,
      size: [0.026 * r, 0.05 * r], aspect: [1.1, 1.9], sizeOver: u => 1 - u * u,
      color: ['core', 'accent', 'primary'], glow: 0.32,
    });
    fx.feel({ shake: 0.13 });
    fx.sound('hit');
  },
});
