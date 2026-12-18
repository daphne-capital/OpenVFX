import { defineEffect, keys } from '../../core/index.ts';
import { proofingBell, proofingLoaf, proofingWindow } from '../../shapes/sunlit-dough.ts';

export default defineEffect({
  id: 'light.sunlit-dough',
  title: 'Sunlight on rising dough',
  category: 'light',
  use: 'Center on a bakery counter to show window light warming a ball of dough under a glass cloche as it proofs.',
  find: {
    en: ['sunlight warming dough glass', 'sunlit dough rising under glass', 'bread proofing time lapse', 'window rays on a glass cloche', 'warm bakery counter'],
    zh: ['阳光照暖玻璃罩下的面团', '面团醒发', '面包发酵延时', '面包房窗光', '玻璃罩反光'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: 3.6,
  extent: 2.15,
  extentMax: 2.4,
  kind: 'lightcast',
  objects: ['dough', 'glass'],
  params: {
    radius: { default: 0.63, min: 0.51, max: 0.73, about: 'Radius of the cloche and the dough it covers.' },
    rise: { default: 0.84, min: 0.36, max: 1, about: 'How high the dough swells in the sunlight.' },
    proofTime: { default: 0.7, min: 0.38, max: 0.88, about: 'Fraction of the scene before the dough reaches full volume.' },
    slope: { default: 0.43, min: 0.12, max: 0.56, about: 'Slant of the window light from the upper left.' },
    span: { default: 0.36, min: 0.22, max: 0.46, about: 'Width of the window panes and patch on the counter.' },
    shine: { default: 0.94, min: 0.48, max: 1.6, about: 'Breadth of the curved reflection on the glass.' },
    dust: { default: 24, min: 9, max: 48, about: 'Number of flour motes caught in the light.' },
  },
  variants: {
    morning: { about: 'A low apricot beam catches a few drifting specks over a slowly rising loaf.', colors: ['#ffc35b', '#ac562d', '#fa9653', '#fff6cd'], speed: 0.78, params: { slope: 0.56, span: 0.26, dust: 12, proofTime: 0.86 } },
    skylight: { about: 'Broad pale shafts fall almost straight down on a large glass bell.', colors: ['#ffe39c', '#95643b', '#82d8f1', '#fffef0'], params: { radius: 0.73, slope: 0.13, span: 0.46, shine: 1.58 } },
    quickProof: { about: 'A small roll puffs up quickly in a flurry of flour.', speed: 1.45, params: { radius: 0.52, proofTime: 0.4, rise: 1, dust: 46, span: 0.24 } },
  },
  build(fx) {
    const { radius, rise, proofTime, slope, span, shine, dust } = fx.p as Record<'radius' | 'rise' | 'proofTime' | 'slope' | 'span' | 'shine' | 'dust', number>;
    const seed = fx.rand.next();
    const scale = 2.08 * Math.sqrt(fx.intensity);
    const frame = keys([0, 0], [0.06, 0.88], [0.12, 1], [0.82, 1], [0.91, 0.72], [0.98, 0]);
    const size = (u: number) => scale * frame(u);
    const heat = keys([0, 0], [0.11, 0.13], [0.38, 0.88], [0.65, 1], [0.84, 0.6], [0.96, 0]);
    const shift = (u: number) => (u - 0.46) * 0.32 + (seed - 0.5) * 0.09 - Math.max(0, 0.36 - slope) * 0.8;
    fx.shape(proofingWindow, {
      name: 'sunlight', size, color: 'gold', color2: 'secondary', color3: 'core', glow: 0.32,
      p: { slope, span, shift, heat },
    });
    fx.sprites({
      name: 'flour', sprite: 'mote', count: dust * fx.intensity, at: 0.26, emit: 1.98, life: [0.56, 0.99],
      from: { shape: 'line', from: [-2.08 * slope, 1.34], to: [-0.45, 0.04] },
      speed: [0.12, 0.39], gravity: 0.29, drag: 1.1, size: [0.026, 0.063],
      sizeOver: keys([0, 0], [0.31, 1], [0.69, 0.8], [1, 0]), color: ['gold', 'core', 'accent'], glow: 0.65,
    });
    fx.shape(proofingLoaf, {
      name: 'dough', size, color: 'gold', color2: 'secondary', color3: 'core', glow: 0,
      p: { radius: radius * 0.79, seed, heat, rise: keys([0, 0.03], [0.12, 0.06], [proofTime * 0.72, rise * 0.67], [proofTime, rise], [1, rise]) },
    });
    fx.shape(proofingBell, {
      name: 'glass', size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.08,
      p: { radius, shine, travel: u => 4 * shift(u) },
    });
    fx.sound('hit', { at: 0.26, pitch: 1.7, volume: 0.075 });
  },
});
