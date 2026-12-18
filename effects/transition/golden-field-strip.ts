import { defineEffect } from '../../core/index.ts';
import { fieldStrips, fieldWheat, fieldSelvedge } from '../../shapes/golden-field-strip.ts';

type Controls = 'rows' | 'bend' | 'stagger' | 'hold' | 'planting' | 'height' | 'trim';

// Leave a clear drawing at each end, including on hosts that step time.
function sweep(u: number, hold: number): number {
  const t = (Math.min(u, 1 - u) - 0.04) / (0.46 - hold / 2);
  return Math.max(0, Math.min(1, t));
}

export default defineEffect({
  id: 'transition.golden-field-strip',
  title: 'Golden field strip transition',
  category: 'transition',
  kind: 'transition',
  objects: ['wheat'],
  use: 'Sweep strips of ripe wheat across the screen between scenes and swap the level on the covered signal before the strips slide away.',
  find: {
    en: ['golden field strip transition', 'wheat field wipe', 'harvest scene change', 'golden crop rows', 'rolling farmland transition', 'staggered horizontal strips'],
    zh: ['金色麦田条带转场', '麦浪过渡', '丰收场景切换', '农田横条擦除', '金色田垄'],
  },
  events: ['scene.change', 'level.complete', 'level.start'],
  timing: 'transition',
  duration: 1.6,
  extent: 4,
  params: {
    rows: { default: 5, min: 3, max: 9, about: 'Number of horizontal field strips across the screen height.' },
    bend: { default: 0.46, min: 0.08, max: 0.88, about: 'Height of the rolling hills in fractions of a strip.' },
    stagger: { default: 0.34, min: 0.08, max: 0.58, about: 'Share of each pass spent staggering the starts of the rows.' },
    hold: { default: 0.18, min: 0.1, max: 0.36, about: 'Fraction of the transition reserved for the fully covered scene change.' },
    planting: { default: 2.3, min: 1.4, max: 3.4, about: 'Stems planted per strip height along each hill.' },
    height: { default: 0.88, min: 0.52, max: 0.98, about: 'Height of the tallest ear of wheat relative to its strip.' },
    trim: { default: 0.038, min: 0.014, max: 0.064, about: 'Width of the double gold border at each moving end as a share of screen width.' },
  },
  variants: {
    terraced: { about: 'Many narrow terraces cross in a long ripple for a mountain farm.', params: { rows: 9, bend: 0.82, stagger: 0.54, trim: 0.022 } },
    spring: { about: 'Broad green hills with short young shoots for the start of a growing season.', colors: ['#85be49', '#1d603f', '#ebf994'], params: { rows: 3, height: 0.58, bend: 0.64 }, speed: 0.85 },
    sunset: { about: 'Copper fields with bright apricot tips linger between chapters.', colors: ['#da7232', '#702443', '#ffde87'], params: { hold: 0.32, planting: 1.5, trim: 0.06 }, speed: 0.78 },
  },
  build(fx) {
    const { rows, bend, stagger, hold, planting, height, trim } = fx.p as Record<Controls, number>;
    const cut = {
      rows: Math.round(rows), bend, stagger,
      progress: (u: number) => u < 0.5 ? sweep(u, hold) : 1 - sweep(u, hold),
      side: (u: number) => u < 0.5 ? 1 : -1,
    };
    const field = fx.recoloured('strips');
    const wheat = fx.recoloured('wheat');
    fx.post(fieldStrips, {
      name: 'strips', color: field ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
      p: { ...cut, custom: field ? 1 : 0 },
    });
    fx.post(fieldWheat, {
      name: 'wheat', color: wheat ? 'primary' : 'gold', color2: 'accent',
      p: { ...cut, planting, height, custom: wheat ? 1 : 0 },
    });
    fx.post(fieldSelvedge, {
      name: 'trim', flash: true, color: fx.recoloured('trim') ? 'primary' : 'gold', color2: 'core',
      p: { ...cut, width: trim * Math.sqrt(fx.intensity) },
    });
    fx.signal('covered', fx.duration / 2);
    fx.sound('sweep');
    fx.sound('sweep', { at: fx.duration * (0.5 + hold / 2), pitch: 1.2 });
  },
  reduced(fx) {
    const { rows, bend, hold, planting, height } = fx.p as Record<Controls, number>;
    const alpha = (u: number) => sweep(u, hold);
    const still = { rows: Math.round(rows), bend, progress: 1, side: 1, stagger: 0, lightLevel: 0.38 };
    const field = fx.recoloured('strips');
    const wheat = fx.recoloured('wheat');
    fx.post(fieldStrips, { name: 'strips', alpha, color: field ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
      p: { ...still, custom: field ? 1 : 0 } });
    fx.post(fieldWheat, { name: 'wheat', alpha, color: wheat ? 'primary' : 'gold', color2: 'accent',
      p: { ...still, planting, height, custom: wheat ? 1 : 0 } });
    fx.signal('covered', fx.duration / 2);
    fx.sound('sweep');
    fx.sound('sweep', { at: fx.duration * (0.5 + hold / 2), pitch: 1.2 });
  },
});
