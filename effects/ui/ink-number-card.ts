import { defineEffect, ease } from '../../core/index.ts';
import { inkSpots, numberBleed, numberStock } from '../../shapes/ink-number-card.ts';

export default defineEffect({
  id: 'ui.ink-number-card',
  title: 'Ink numbers blooming on a card',
  category: 'ui',
  use: 'Play at the centre of a dealt card when its hidden two-digit value seeps into view.',
  find: {
    en: ['ink numbers blooming on card', 'wet ink digit reveal', 'numbered playing card', 'score card ink bleed', 'secret number appears on paper'],
    zh: ['卡片上的数字晕染', '墨水数字显现', '纸牌点数揭晓', '记分卡墨迹'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 1.65,
  extent: 1.72,
  extentMax: 2.1,
  kind: 'glyph',
  objects: ['card'],
  params: {
    value: { default: 27, min: 0, max: 99, about: 'Whole number printed as two digits, including a leading zero.' },
    radius: { default: 1.36, min: 0.95, max: 1.64, about: 'Half-height of the card and its lettering in units.' },
    breadth: { default: 0.7, min: 0.64, max: 0.85, about: 'Width of the paper relative to its height.' },
    lettering: { default: 0.36, min: 0.26, max: 0.39, about: 'Height of each digit relative to the card.' },
    weight: { default: 0.144, min: 0.115, max: 0.18, about: 'Thickness of the pen stroke after the ink dries.' },
    spreadTime: { default: 0.54, min: 0.25, max: 0.92, about: 'Seconds for both ink fronts to soak into the paper.' },
    spots: { default: 6, min: 2, max: 8, about: 'Number of satellite stains above and below the digits.' },
  },
  variants: {
    ledger: { about: 'A wide ledger ticket shows a small neat figure in quick-drying ink.', params: { breadth: 0.85, lettering: 0.28, weight: 0.115, spots: 2, spreadTime: 0.26 }, speed: 1.22 },
    lucky: { about: 'A pair of bold sevens blooms on ivory stock with a red and gold border.', params: { value: 77, weight: 0.18, lettering: 0.39 }, colors: { primary: '#fff2cd', secondary: '#941e27', accent: '#dc9823' } },
    indigo: { about: 'Indigo ink slowly floods a large, heavily flecked blue card.', params: { spreadTime: 0.91, radius: 1.63, spots: 8, weight: 0.17 }, colors: { primary: '#6591cf', secondary: '#171738', accent: '#3d4395', core: '#e2eeff' } },
  },
  build(fx) {
    const { value, radius, breadth, lettering, weight, spreadTime, spots } = fx.p as Record<
      'value' | 'radius' | 'breadth' | 'lettering' | 'weight' | 'spreadTime' | 'spots', number>;
    const grain = fx.rand.range(0, 1);
    const tilt = fx.rand.range(-0.13, 0.13);
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * ease.outCubic(Math.min(1, u / 0.15))
      * (1 - Math.min(1, Math.max(0, (u - 0.73) / 0.24)) ** 2) ** 2;
    const soak = (u: number) => Math.min(1, Math.max(0, (u * 1.65 - 0.13) / spreadTime));
    fx.shape(numberStock, { name: 'card', size, rot: tilt, color: fx.recoloured('card') ? 'primary' : 'core', color2: 'secondary', color3: 'accent', glow: 0, p: { breadth } });
    fx.shape(numberBleed, { name: 'numbers', size, rot: tilt, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { value: Math.round(value), weight, soak, zoom: lettering, grain } });
    fx.shape(inkSpots, { name: 'stains', size, rot: tilt, color: 'secondary', color2: 'accent', glow: 0,
      p: { spots: Math.round(spots * Math.sqrt(fx.intensity)), soak, spread: lettering, grain } });
    fx.sound('hit', { at: 0.13, volume: 0.18 });
  },
});
