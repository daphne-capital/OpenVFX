import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { puddleBars } from '../../shapes/puddle-bars.ts';

type Params = 'radius' | 'depth' | 'count' | 'breadth' | 'bend' | 'tilt' | 'ring' | 'chop' | 'pace';

function reflect(fx: Fx<Params>, calm: boolean) {
  const { radius, depth, count, breadth, bend, tilt, ring, chop, pace } = fx.p;
  const size = radius * Math.sqrt(fx.intensity);
  const phase = fx.rand.next() * Math.PI * 2;
  const common = {
    space: 'ground' as const, size: [size, size * depth] as const, glow: 0,
    close: { size: keys([0, 1], [0.2, 0.92], [0.72, 0], [1, 0]) },
  };
  const water = {
    count: Math.round(count), breadth, bend: bend * (calm ? 0.23 : 1), tilt, ring,
    origin: 0.34 * fx.rand.next() - 0.17, chop: chop * (calm ? 0.2 : 1),
    travel: (u: number) => calm ? 0.32 + 0.022 * Math.sin(u * Math.PI * 2) : 1 - (1 - u) ** pace,
    phase: (u: number) => phase + u * Math.PI * (calm ? 2 : 4),
  };
  fx.shape(puddleBars, {
    ...common, name: 'puddle', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...water, layer: 0 },
  });
  fx.shape(puddleBars, {
    ...common, name: 'reflection', color: 'accent', color2: 'primary', color3: 'core',
    p: { ...water, layer: 1 },
  });
  fx.shape(puddleBars, {
    ...common, name: 'crests', color: 'core', color2: 'accent',
    p: { ...water, layer: 2 },
  });
  fx.sound('whoosh', { volume: 0.045 + 0.2 * bend, pitch: 1.35 });
}

export default defineEffect({
  id: 'water.puddle-bars',
  title: 'Rippling bars in a puddle',
  category: 'water',
  use: 'Place on wet pavement beneath a railing or strip lights to bend their reflections with each passing ripple.',
  find: {
    en: ['rippling bars in puddle', 'reflected railing in rainwater', 'wavy stripes of light on wet pavement', 'puddle reflection ripples'],
    zh: ['水洼里的波动光条', '积水中的栏杆倒影', '水面波纹扭曲光带'],
  },
  events: ['weather.rain'],
  timing: 'loop', duration: 3, release: 0.65,
  extent: 2.6, extentMax: 3.5,
  kind: 'reflect', objects: ['puddle'],
  params: {
    radius: { default: 2.6, min: 1.6, max: 3.5, about: 'Half width of the pool in world units.' },
    depth: { default: 0.6, min: 0.38, max: 0.92, about: 'Front to back reach relative to pool width.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of reflected light bars across the water.' },
    breadth: { default: 0.46, min: 0.28, max: 0.68, about: 'Fraction of each spacing taken by the light.' },
    bend: { default: 0.084, min: 0.025, max: 0.14, about: 'Sideways displacement of reflected light at the crest.' },
    tilt: { default: 0.18, min: -0.45, max: 0.45, about: 'Slant of the reflected bars across the pool.' },
    ring: { default: 0, min: 0, max: 1, about: 'Trade stripes for a ring of light, from bars only to a bare circle.' },
    chop: { default: 1, min: 0.32, max: 1.6, about: 'How strongly wave troughs split the reflected light.' },
    pace: { default: 1.35, min: 1, max: 2.2, about: 'How quickly each new ripple fans out before settling.' },
  },
  variants: {
    breakingRing: {
      about: 'A warm circular light breaks into arcs as a ripple crosses its reflection.',
      colors: ['#32afcd', '#10294f', '#ffbd52', '#fff5bd'],
      params: { ring: 1, depth: 0.74, chop: 1.55, bend: 0.105, breadth: 0.54, pace: 1.1 },
    },
    shutters: {
      about: 'Eight slender bands of cool window light tremble on a shallow puddle.',
      params: { count: 8, depth: 0.43, tilt: -0.32, breadth: 0.32, bend: 0.038 },
      colors: ['#88cbf9', '#1b2952', '#d4f8ff'], speed: 0.7,
    },
    marquee: {
      about: 'Three broad pink strips from a sign buckle in fast rain.',
      params: { count: 3, tilt: 0.36, breadth: 0.6, bend: 0.13, chop: 1.3 },
      colors: ['#eb3985', '#391565', '#ff9959', '#fff6be'], speed: 1.35,
    },
  },
  build(fx) { reflect(fx, false); },
  reduced(fx) { reflect(fx, true); },
});
