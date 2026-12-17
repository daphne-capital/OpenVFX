import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glacierFilm, iceStar } from '../../shapes/deep-blue-shimmer.ts';

type Controls = 'radius' | 'depth' | 'facets' | 'width' | 'count' | 'glint' | 'spread' | 'cut';

function shimmer(fx: Fx<Controls>, calm: boolean) {
  const { radius, depth, facets, width, count, glint, spread } = fx.p;
  const r = radius * Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const cool = (part: string) => flat && !fx.look.element && !fx.recoloured(part);
  const highlight = (part: string) => cool(part) && fx.look.backdrop === 'light' ? 'light' : 'core';
  const seed = fx.rand.range(0, 12);
  const tilt = fx.rand.range(0.28, 0.48);
  const front = (u: number) => calm ? 0 : (u - 0.47) * 3.3;
  const field = {
    seed, tilt, front, facets, width: calm ? width * 2 : width, cut: fx.p.cut,
    reach: (u: number) => Math.min(ease.out(Math.min(1, u / spread)), 1 - ease.smooth(Math.max(0, (u - 0.67) / 0.33))),
  };
  const size = [r, r * depth] as const;
  fx.shape(glacierFilm, {
    name: 'frost', space: 'ground', dur: 1.5, size,
    color: cool('frost') ? 'accent' : 'secondary', color2: cool('frost') ? 'accent' : 'primary', color3: 'core', glow: 0,
    p: { ...field, shine: 0 },
  });
  fx.shape(glacierFilm, {
    name: 'sheen', space: 'ground', dur: 1.5, size,
    color: cool('sheen') ? 'accent' : 'primary', color2: highlight('sheen'), glow: flat ? 0 : 0.42,
    p: { ...field, shine: 1 },
  });

  // Place the highlights on the ice and strike each as the reflection crosses it.
  fx.shape(iceStar, {
    name: 'glints', space: 'ground', size, dur: 1.5,
    color: highlight('glints'), color2: cool('glints') ? 'accent' : 'primary', glow: flat ? 0 : 0.86,
    p: { phase: fx.rand.angle(), tilt, glint, calm: calm ? 1 : 0,
      count: Math.ceil(count * Math.min(1, fx.intensity) * (calm ? 0.6 : 1)) },
  });
  fx.sound('sweep', { at: 0.03, pitch: 0.85, volume: 0.23 });
  fx.sound('sparkle', { at: 0.39, pitch: 1.33, volume: 0.42 });
}

export default defineEffect({
  id: 'ice.deep-blue-shimmer',
  title: 'Deep blue ice shimmer',
  category: 'ice',
  use: 'Place on the ground where a frost spell leaves a fleeting glimmer across the ice.',
  find: {
    en: ['deep blue ice shimmer', 'glacier glints', 'frost sheen', 'sparkling ice surface'],
    zh: ['深蓝冰面闪光', '冰晶微光', '霜面反光'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.6,
  elemental: true,
  extent: 2.5,
  extentMax: 3.4,
  kind: 'sweep',
  objects: [],
  params: {
    radius: { default: 2.5, min: 1.4, max: 3.4, about: 'Half the width of the frost field.' },
    depth: { default: 0.72, min: 0.42, max: 1, about: 'Depth of the ice relative to its width.' },
    facets: { default: 4.5, min: 2.5, max: 7, about: 'Number of crystal facets along a radius.' },
    width: { default: 0.24, min: 0.12, max: 0.46, about: 'Width of the passing reflection.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of glints in the reflection.' },
    glint: { default: 0.26, min: 0.12, max: 0.31, about: 'Length of the rays on each glint.' },
    cut: { default: 0.86, min: 0, max: 1, about: 'Contrast of the facets, with 0 for a smooth surface.' },
    spread: { default: 0.32, min: 0.16, max: 0.65, about: 'Fraction of the motion spent spreading outward.' },
  },
  variants: {
    shadow: {
      about: 'A deep blue shadow spreads slowly under a creeping curse.',
      colors: ['#234393', '#091740', '#436bb1'], speed: 0.72,
      params: { spread: 0.65, depth: 0.91, facets: 2.5, cut: 0 },
      parts: { sheen: { off: true }, glints: { off: true } },
    },
    hoarfrost: {
      about: 'A brisk silver dusting sparkles in a narrow strip along a frozen path.',
      colors: ['#7bd9e9', '#3979bf', '#efffff'], speed: 1.28,
      params: { facets: 7, depth: 0.44, count: 8, glint: 0.14 },
    },
    amethyst: {
      about: 'A broad violet reflection catches a few large stars on enchanted ice.',
      colors: ['#ac80ff', '#3b187f', '#fff0ff'],
      params: { facets: 3, width: 0.43, count: 5, glint: 0.3, depth: 1 },
    },
  },
  build(fx) { shimmer(fx, false); },
  reduced(fx) { shimmer(fx, true); },
});
