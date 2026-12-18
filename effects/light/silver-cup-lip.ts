import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { silverLip } from '../../shapes/silver-cup-lip.ts';

const reflect = (calm: boolean) => function build(fx: Fx) {
  const { radius, depth, roll, waist, flutes, breadth, sweep, ray } = fx.p as Record<
    'radius' | 'depth' | 'roll' | 'waist' | 'flutes' | 'breadth' | 'sweep' | 'ray', number>;
  const phase = fx.rand.next() * Math.PI * 2;
  const facet = (fx.rand.next() - 0.5) * 0.32;
  const scale = radius * Math.sqrt(fx.intensity);
  const envelope = keys([0, 0], [0.08, 0.85], [0.16, 1], [0.73, 1], [0.83, 0.84], [0.96, 0]);
  const size = (u: number) => scale * envelope(u);
  const time = (u: number) => Math.min(1, Math.max(0, (u - 0.45) / sweep + 0.5));
  const angle = (u: number) => (time(u) - 0.5) * (calm ? 0.34 : 2.62) + facet * 0.25;
  const heat = (u: number) => Math.sin(Math.PI * time(u)) ** 0.6 * (calm ? 0.78 :
    0.93 + 0.09 * Math.sin(32 * u + phase) + 0.058 * Math.sin(53 * u - phase));
  const profile = { depth, roll, waist, count: Math.round(flutes), facet };
  const light = { ...profile, angle, heat, breadth };
  fx.shape(silverLip, {
    name: 'goblet', size, color: 'primary', color2: 'secondary', color3: fx.recoloured('goblet') ? 'accent' : 'core', glow: 0,
    p: { ...profile, layer: 0, silver: fx.recoloured('goblet') ? 0 : 1 },
  });
  fx.shape(silverLip, {
    name: 'firelight', size, color: fx.recoloured('firelight') ? 'primary' : 'gold',
    color2: fx.recoloured('firelight') ? 'accent' : 'gold', color3: 'core',
    glow: 0.16, p: { ...light, layer: 1 },
  });
  fx.shape(silverLip, {
    name: 'rimSweep', size, color: fx.recoloured('rimSweep') ? 'secondary' : 'gold', color2: 'primary', color3: 'core',
    glow: 0.35, p: { ...light, layer: 2 },
  });
  fx.shape(silverLip, {
    name: 'glint', size, color: fx.recoloured('glint', true) ? 'primary' : 'core', color2: 'accent', glow: 0.56,
    p: { ...light, layer: 3, ray, heat: u => heat(u) * (calm ? 0.56 : 0.55 + 0.55 * Math.sin(Math.PI * time(u)) ** 8) },
  });
  fx.sound('hit', { at: 0.45 * fx.duration, volume: 0.09, pitch: 1.85 });
};

export default defineEffect({
  id: 'light.silver-cup-lip',
  title: 'Torchlight on a silver cup',
  category: 'light',
  use: 'Center on a treasure cup as a passing torch catches the rolled lip and casts a flickering reflection down the bowl.',
  find: {
    en: ['torchlight sweeping silver cup lip', 'firelight on a goblet rim', 'silver chalice glint', 'flame reflected in polished metal'],
    zh: ['火把光扫过银杯杯沿', '银质高脚杯反光', '圣杯边缘闪光', '金属杯上的火光倒影'],
  },
  events: ['pickup.item', 'item.drop'],
  timing: 'once', duration: 1.6, extent: 1.65, extentMax: 2.1,
  kind: 'sweep', objects: ['goblet'],
  params: {
    radius: { default: 1.65, min: 1.1, max: 2.1, about: 'Sizes the goblet and the light moving across it together.' },
    depth: { default: 0.19, min: 0.12, max: 0.26, about: 'Opens the ellipse of the lip toward the viewer.' },
    roll: { default: 0.044, min: 0.028, max: 0.061, about: 'Thickens the rolled edge and the streak it reflects.' },
    waist: { default: 0.37, min: 0.26, max: 0.46, about: 'Sets how far the bowl curves down toward the stem.' },
    flutes: { default: 9, min: 4, max: 15, about: 'Counts the narrow flutes reflecting the room around the bowl.' },
    breadth: { default: 0.26, min: 0.14, max: 0.39, about: 'Widens the reflected flame and the length of lit silver.' },
    sweep: { default: 0.68, min: 0.46, max: 0.84, about: 'Fraction of the play the torch takes to cross the lip.' },
    ray: { default: 0.25, min: 0.13, max: 0.36, about: 'Controls the points of the glint at the brightest spot.' },
  },
  variants: {
    candle: { about: 'A fine amber glimmer moves slowly around a small, deep cup.',
      colors: ['#ffbb52', '#603b31', '#dc6a23', '#fff1be'], params: { radius: 1.25, sweep: 0.82, breadth: 0.15, ray: 0.15, waist: 0.45 } },
    moonlight: { about: 'A cool sliver skates along a fine rim with no flame beneath it.',
      colors: ['#9cc6ed', '#273762', '#66e2ff', '#efffff'], parts: { firelight: { off: true } }, params: { roll: 0.03, ray: 0.33, flutes: 14, depth: 0.135 } },
    brazier: { about: 'A broad copper flare races across a wide, shallow ceremonial bowl.',
      colors: ['#ffaa3b', '#88301d', '#ff611a', '#ffffc6'], params: { depth: 0.24, waist: 0.27, roll: 0.058, breadth: 0.38, sweep: 0.48, flutes: 5 }, stretch: [1.16, 0.84] },
  },
  build: reflect(false),
  reduced: reflect(true),
});
