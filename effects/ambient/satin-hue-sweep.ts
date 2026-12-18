import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { satinSweep } from '../../shapes/satin-hue-sweep.ts';

type Controls = 'span' | 'length' | 'folds' | 'flare' | 'bands' | 'pace' | 'shine' | 'slant';

function drape(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { span, length, folds, flare, bands, pace, shine, slant } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const seed = fx.rand.next();
    const size = [span * k, length * k] as const;
    const close = { size: keys([0, 1], [0.22, 0.89], [0.62, 0.17], [0.82, 0], [1, 0]) };
    const surface = {
      folds, flare, bands, shine, slant, seed,
      travel: (u: number) => calm ? 0.16 + 0.025 * Math.sin(TAU * u) : u * Math.round(pace),
    };
    fx.shape(satinSweep, {
      name: 'satin', size, close, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...surface, pass: 0 }, glow: 0,
    });
    fx.shape(satinSweep, {
      name: 'colourWave', size, close, color: 'accent', color2: 'primary', color3: 'secondary',
      p: { ...surface, pass: 1 }, glow: 0.05,
    });
    fx.shape(satinSweep, {
      name: 'lustre', size, close, color: 'core', color2: 'primary', color3: 'accent',
      p: { ...surface, pass: 2 }, glow: 0.24,
    });
    fx.sound('whoosh', { loop: true, volume: 0.07, pitch: 0.8 });
  };
}

export default defineEffect({
  id: 'ambient.satin-hue-sweep',
  title: 'Colour flowing down satin',
  category: 'ambient',
  use: 'Centre on a hanging cloak or banner to send shifting colour down its polished folds while an enchantment lasts.',
  find: {
    en: ['hue shifting down shiny fabric', 'iridescent silk', 'colour washing down a cloak', 'satin sheen', 'shimmering drapery'],
    zh: ['光泽布料颜色向下渐变', '流光绸缎', '丝绸变色', '披风流光', '帷幕光泽'],
  },
  events: ['buff.luck'],
  timing: 'loop', duration: 5, release: 0.65,
  extent: 1.9, extentMax: 2.5,
  kind: 'sweep', objects: ['satin'],
  params: {
    span: { default: 1.58, min: 1, max: 2.35, about: 'Half-width across the open hem in effect units.' },
    length: { default: 1.9, min: 1.25, max: 2.5, about: 'Half-height of the hanging cloth.' },
    folds: { default: 4.5, min: 2.5, max: 7, about: 'Number of lengthwise folds spreading out from the gathered edge.' },
    flare: { default: 0.25, min: 0.06, max: 0.48, about: 'How tightly the top gathers compared with the hem.' },
    bands: { default: 1.24, min: 0.75, max: 2.35, about: 'Number of colour waves visible down the cloth at once.' },
    pace: { default: 2, min: 1, max: 4, about: 'Number of waves passing the hem each cycle, rounded to whole waves.' },
    shine: { default: 0.48, min: 0.2, max: 0.9, about: 'Breadth of the silvery reflections across each fold.' },
    slant: { default: 0.12, min: -0.24, max: 0.31, about: 'Slope of each passing band from left to right.' },
  },
  variants: {
    peacock: { about: 'Green and sapphire gleams chase one another down a narrow silk scarf.', colors: ['#12cba0', '#243479', '#d6f363'], params: { span: 1.02, folds: 3.2, pace: 3, bands: 2.1 } },
    velvet: { about: 'A wide wine-red curtain catches a slow blush of light on deep pleats.', colors: ['#c52955', '#4d134b', '#ff9568'], params: { span: 2.26, flare: 0.08, folds: 6.5, pace: 1, shine: 0.22 } },
    moonCape: { about: 'A pale flared cape reflects a broad diagonal sweep of moonlight.', colors: ['#92b6ff', '#463a9c', '#6bfaf9'], params: { flare: 0.46, bands: 0.82, slant: -0.22, shine: 0.83 }, speed: 0.74 },
  },
  build: drape(false),
  reduced: drape(true),
});
