import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { prismWave } from '../../shapes/prism-ripples.ts';

type Params = 'count' | 'radius' | 'width' | 'spacing' | 'depth' | 'chop' | 'reflection';

function waves(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const scale = p.radius * Math.sqrt(fx.intensity);
  const count = calm ? 2 : Math.round(p.count);
  const phase = fx.rand.next() * 6.283;
  const colour = (i: number) => i % 3 === 0 ? 'primary' : i % 3 === 1 ? 'accent' : 'secondary';
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const reach = scale * (1 - 0.32 * t);
    const start = calm ? 0.48 - t * 0.18 : 0.085;
    const radius = ramp(start, calm ? 0.66 - t * 0.12 : 0.9, ease.out);
    const width = ramp(p.width, p.width * 0.69);
    const layer = {
      at: p.spacing * t, dur: 1.7 - p.spacing, space: 'ground' as const,
      size: [reach, reach * p.depth] as const,
      alpha: keys([0, 0], [0.085, 1], [0.48, 0.96], [0.76, 0.7], [1, 0]),
    };
    const crest = { radius, width, phase, chop: calm ? 0 : p.chop, reflection: p.reflection };
    fx.shape(prismWave, {
      ...layer, name: 'troughs', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...crest, band: 0 },
    });
    fx.shape(prismWave, {
      ...layer, name: 'crests', color: colour(i), color2: colour(i + 1),
      color3: colour(i + 2), glow: 0.34, p: { ...crest, band: 1 },
    });
    // Only the steeper leading waves catch the bright sky.
    if (t <= 0.5) {
      fx.shape(prismWave, {
        ...layer, name: 'reflections', color: 'primary', color2: 'accent', color3: 'core',
        glow: 0.46, p: { ...crest, band: 2 },
      });
    }
  }
  fx.sound('pop', { volume: 0.35, pitch: 1.28 });
}

export default defineEffect({
  id: 'water.prism-ripples',
  title: 'Prism ripples',
  category: 'water',
  use: 'Play at the point where a drop touches dark water to send out ripples of reflected colour.',
  find: {
    en: ['colored ripples spreading dark water', 'iridescent pond ripples', 'concentric lake waves'],
    zh: ['暗水彩色涟漪', '湖面波纹', '水滴同心圆'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.75,
  extent: 1.95,
  extentMax: 2.7,
  kind: 'rings',
  objects: [],
  elemental: true,
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Number of successive wave crests.' },
    radius: { default: 2, min: 1.2, max: 2.8, about: 'Reach of the leading wave in units.' },
    width: { default: 0.055, min: 0.035, max: 0.08, about: 'Breadth of each crest relative to its reach.' },
    spacing: { default: 0.58, min: 0.36, max: 0.78, about: 'Seconds between the first and last wave births.' },
    depth: { default: 0.59, min: 0.4, max: 1, about: 'Foreshortening of the water surface, with 1 for a top view.' },
    chop: { default: 0.018, min: 0, max: 0.048, about: 'Distortion by small cross waves, 0 for smooth circles.' },
    reflection: { default: 0.52, min: 0.25, max: 0.85, about: 'Arc length of reflected light along each ripple.' },
  },
  variants: {
    smallCircles: {
      about: 'Two small circular water ripples mark a single raindrop seen from above.',
      scale: 0.58, speed: 1.3, colors: ['#54c9fa', '#285597', '#94efef'],
      params: { count: 2, depth: 1, chop: 0, width: 0.044 },
    },
    sunset: {
      about: 'Long copper ripples spread slowly across a lake at dusk.',
      speed: 0.76, colors: ['#fa9257', '#642c71', '#ffd36b'],
      params: { depth: 0.4, radius: 2.55, reflection: 0.8, count: 3 },
    },
    roughPond: {
      about: 'A heavy drop sets off a dense train of broken waves on a windy pond.',
      params: { count: 6, chop: 0.048, width: 0.069, spacing: 0.77, depth: 0.8 },
    },
  },
  build(fx) { waves(fx, false); },
  reduced(fx) { waves(fx, true); },
});
