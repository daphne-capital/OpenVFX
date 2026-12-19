import { defineEffect, ease } from '../../core/index.ts';
import { clamp01 } from '../../core/curve.ts';
import { packCans, shrinkFilm } from '../../shapes/shrink-wrap.ts';

const duration = 1.9;
const smooth = (t: number) => ease.smooth(clamp01(t));

export default defineEffect({
  id: 'ambient.shrink-wrap',
  title: 'Clear shrink wrap',
  category: 'ambient',
  use: 'Center on a bundle at a packing station as clear film shrinks tight around the cans.',
  find: {
    en: ['clear plastic tightening around bundle', 'shrink wrap', 'heat shrink packaging', 'cling film pulling tight', 'plastic sleeve sealing a multipack'],
    zh: ['透明塑料膜收紧包裹', '热缩包装', '塑封饮料罐', '保鲜膜裹紧', '成组包装封膜'],
  },
  events: ['pickup.item'],
  timing: 'once', duration, extent: 2, extentMax: 2.18,
  kind: 'sweep', objects: ['cans'],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of cans in the pack.' },
    height: { default: 0.38, min: 0.26, max: 0.5, about: 'Half height of each can below its lid.' },
    slack: { default: 0.24, min: 0.1, max: 0.31, about: 'Air gap around the loose sleeve before heating.' },
    sealTime: { default: 0.59, min: 0.4, max: 0.72, about: 'Fraction of the play until the last corners pull tight.' },
    folds: { default: 4, min: 2, max: 7, about: 'Wrinkles gathered along each sealed edge.' },
    gloss: { default: 1, min: 0.45, max: 1.55, about: 'Breadth of the reflections sliding across the plastic.' },
    breadth: { default: 0.55, min: 0.44, max: 0.59, about: 'Half width of the compressed pack.' },
  },
  variants: {
    twin: { about: 'A pair of tall cans in a narrow fitted sleeve.', params: { count: 2, height: 0.48, breadth: 0.44, slack: 0.14 } },
    familyPack: { about: 'Four short cans pull together under heavily crinkled film.', params: { count: 4, height: 0.29, folds: 7, breadth: 0.59 } },
    quickSeal: { about: 'A loose glossy bag snaps shut in a short heat cycle.', speed: 1.32, params: { gloss: 1.5, sealTime: 0.41, slack: 0.3, folds: 2 } },
  },
  build(fx) {
    const { count, height, slack, sealTime, folds, gloss, breadth } = fx.p as Record<
      'count' | 'height' | 'slack' | 'sealTime' | 'folds' | 'gloss' | 'breadth', number>;
    const calm = fx.reduced;
    const phase = fx.rand.range(0, 6.28);
    const squeeze = (u: number) => smooth((u - 0.1) / (sealTime - 0.1));
    const air = (u: number) => slack * (calm ? 0.28 : 1) * (1 - squeeze(u));
    const size = (u: number) => 2 * Math.sqrt(fx.intensity) * smooth(u / 0.12) * (1 - smooth((u - 0.79) / 0.19));
    const pack = { n: Math.round(count), h: height, span: breadth, air };
    fx.shape(packCans, { name: 'cans', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: pack });
    const sheet = {
      ...pack, phase, folds: Math.round(folds), gloss,
      travel: (u: number) => calm ? 0.63 : smooth((u - 0.12) / (sealTime + 0.08)),
    };
    fx.shape(shrinkFilm, { name: 'sleeve', size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { ...sheet, pass: 0 } });
    fx.shape(shrinkFilm, { name: 'pleats', size, color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...sheet, pass: 1 } });
    fx.shape(shrinkFilm, { name: 'sheen', size, color: 'core', color2: 'primary', color3: 'accent', glow: 0.12,
      p: { ...sheet, pass: 2 } });
    fx.sound('whoosh', { at: 0.17, volume: 0.28, pitch: 1.6 });
    fx.sound('hit', { at: duration * sealTime, volume: 0.15, pitch: 1.85 });
  },
});
