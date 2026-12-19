import { defineEffect, keys, materialShape } from '../../core/index.ts';
import { footway, splittingMist } from '../../shapes/fog-footpath.ts';

export default defineEffect({
  id: 'smoke.fog-footpath',
  title: 'Footpath through parting fog',
  category: 'smoke',
  use: 'Place at the middle of a hidden route when the mist rolls aside to reveal a winding stone footpath.',
  find: {
    en: ['footpath through parting fog', 'mist clears to reveal a winding path', 'fog banks split', 'hidden stone walkway', 'trail emerging from mist'],
    zh: ['浓雾散开露出小径', '雾中石板路', '云雾向两侧分开', '隐秘小路显现'],
  },
  events: ['spawn'],
  timing: 'once', duration: 3.2, extent: 3, extentMax: 3.8,
  kind: 'fog', objects: ['trail', 'stones'], elemental: true,
  params: {
    radius: { default: 3, min: 2, max: 3.8, about: 'Half-size of the mist and trail together.' },
    span: { default: 0.38, min: 0.23, max: 0.48, about: 'Width of the near end relative to the fog bank.' },
    bend: { default: 0.18, min: 0.025, max: 0.28, about: 'Depth of the bends in the footpath.' },
    courses: { default: 10, min: 6, max: 15, about: 'Number of rows of weathered paving.' },
    billows: { default: 4, min: 2, max: 6, about: 'Number of rolling folds across each bank.' },
    gap: { default: 0.1, min: 0.025, max: 0.21, about: 'Clearance between the parted mist and the path.' },
    reveal: { default: 0.46, min: 0.28, max: 0.59, about: 'Fraction of the play taken to uncover the path.' },
  },
  variants: {
    moor: { about: 'A narrow, meandering trail under slow lilac mist.', colors: ['#9986bc', '#443958', '#e1b895'], params: { bend: 0.27, span: 0.26, reveal: 0.58 } },
    causeway: { about: 'Broad straight paving emerges quickly from the sea fog.', colors: ['#7ecfc7', '#204354', '#e8d29a'], params: { bend: 0.03, span: 0.48, reveal: 0.29, courses: 7 } },
    forest: { about: 'Thick green banks draw back from an unpaved woodland trail.', colors: ['#8bb391', '#274548', '#cdab70'], parts: { stones: { off: true } }, params: { billows: 2.4, gap: 0.18 } },
  },
  build(fx) {
    const { radius, span, bend, courses, billows, gap, reveal } = fx.p as Record<
      'radius' | 'span' | 'bend' | 'courses' | 'billows' | 'gap' | 'reveal', number>;
    const calm = fx.reduced;
    const shared = { span, bend: bend * fx.rand.sign(), salt: fx.rand.range(1, 16) };
    const size = radius * Math.sqrt(fx.intensity);
    const end = keys([0, 1], [0.72, 1], [0.96, 0]);
    const front = keys([0, calm ? 0.55 : -0.23], [0.1, calm ? 0.55 : -0.12], [0.1 + reveal, 1.32]);
    const ground = { ...shared, front, courses: Math.round(courses), veil: keys([0, 0], [0.14, 1], [0.68, 1], [0.93, 0]) };
    fx.shape(footway, { name: 'trail', size, color: 'secondary', color2: 'primary', color3: 'accent', p: ground, alpha: end });
    fx.shape(footway, { name: 'stones', size, color: 'core', color2: 'accent', color3: 'secondary', p: { ...ground, flags: 1 }, alpha: end });

    const veil = keys([0, 0], [0.12, 1], [0.69, 1], [0.96, 0]);
    const wind = calm ? 0.1 : fx.rand.range(0.85, 1.4);
    const banks = { ...shared, front, gap, billows, veil, drift: (u: number) => wind * u };
    fx.shape(splittingMist, { name: 'fog', size, ...materialShape('steam'), p: banks, alpha: end, glow: 0 });
    fx.shape(splittingMist, { name: 'wisps', size, ...materialShape('steam'), glow: 0,
      p: { ...banks, drift: (u: number) => -wind * u, fringe: 1 }, alpha: end });
    fx.sound('whoosh', { at: 0.31, volume: 0.38, pitch: 0.55 });
  },
});
