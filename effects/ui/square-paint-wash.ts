import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { squareWash } from '../../shapes/square-paint-wash.ts';

export default defineEffect({
  id: 'ui.square-paint-wash',
  title: 'Blue darkens around a painted square',
  category: 'ui',
  use: 'Center on a newly painted tile as wet pigment seeps out and darkens along its four edges.',
  find: {
    en: ['blue darkens around painted square', 'watercolor bleeding around a square', 'wet paint pooling at tile edges', 'deepening blue wash'],
    zh: ['方形色块周围的蓝色逐渐加深', '水彩方块晕染', '颜料沿方块边缘积聚', '蓝色水彩渗开'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 2.4,
  extent: 2, extentMax: 2.6, kind: 'wash', objects: ['square'], elemental: true,
  params: {
    radius: { default: 2, min: 1.4, max: 2.6, about: 'Half span of the wet paper in effect units.' },
    face: { default: 0.49, min: 0.36, max: 0.56, about: 'Half side of the painted square relative to the paper radius.' },
    bleed: { default: 0.32, min: 0.16, max: 0.37, about: 'How far water travels beyond the brush marks in paper radii.' },
    soak: { default: 1.32, min: 0.75, max: 1.74, about: 'Seconds for pigment to reach its deepest shade.' },
    depth: { default: 0.8, min: 0.35, max: 1, about: 'Concentration of pigment deposited around the square.' },
    passes: { default: 4, min: 2, max: 7, about: 'Number of broad brush passes across the square.' },
    tooth: { default: 0.74, min: 0.24, max: 1, about: 'Roughness of brush tips and the feathered waterline.' },
  },
  variants: {
    cobalt: { about: 'A deep cobalt backwash spreads slowly across the paper.', colors: ['#349dfa', '#113bb5', '#80d9ff', '#e1f7ff'], params: { soak: 1.7, depth: 1, bleed: 0.37, face: 0.4 } },
    vermilion: { about: 'Two quick vermilion strokes leave a narrow red tide mark.', colors: ['#f66442', '#a91631', '#ffb25f'], params: { passes: 2, bleed: 0.18, soak: 0.8, face: 0.55 } },
    jade: { about: 'Fine jade brushwork blooms into a pale, ragged green stain.', colors: ['#28b49c', '#08556a', '#a8edbc'], params: { depth: 0.4, tooth: 1, passes: 7, face: 0.38 }, scale: 0.84 },
  },
  build(fx) {
    const { radius, face, bleed, soak, depth, passes, tooth } = fx.p as Record<
      'radius' | 'face' | 'bleed' | 'soak' | 'depth' | 'passes' | 'tooth', number>;
    const dur = 2.32;
    const span = radius * Math.sqrt(fx.intensity);
    const seed = fx.rand.range(1, 29);
    const size = (u: number) => span * ease.smooth(clamp01((1 - u) / 0.24));
    const paint = {
      face, bleed, depth, passes: Math.round(passes), tooth, seed,
      wet: (u: number) => ease.smooth(clamp01((u * dur - 0.14) / soak)),
      lay: (u: number) => fx.reduced ? 1 : clamp01(u * dur / 0.39),
    };
    fx.shape(squareWash, { name: 'wash', dur, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { ...paint, layer: 0 } });
    fx.shape(squareWash, { name: 'pool', dur, size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...paint, layer: 1 } });
    fx.shape(squareWash, { name: 'square', dur, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...paint, layer: 2 } });
    fx.sound('whoosh', { volume: 0.28 });
  },
});
