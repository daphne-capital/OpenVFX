import { defineEffect, keys } from '../../core/index.ts';
import { beetleSilk, silkImprint } from '../../shapes/silk-beetles.ts';

export default defineEffect({
  id: 'ambient.silk-beetles',
  title: 'Beetle prints darken on silk',
  category: 'ambient',
  use: 'Place at the centre of a silk clue when hidden insect marks soak through its weave.',
  find: {
    en: ['darkening bug shapes on silk', 'insect silhouettes on cloth', 'beetle prints', 'hidden dye on satin', 'cursed fabric'],
    zh: ['丝绸上逐渐变暗的虫形', '甲虫印记', '绸缎显影', '布料上的虫影'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: 2.6,
  extent: 2.4,
  extentMax: 3,
  kind: 'creep',
  objects: ['silk', 'hem'],
  params: {
    radius: { default: 2.4, min: 1.6, max: 3, about: 'Half-size of the silk and its printed pattern.' },
    count: { default: 5, min: 1, max: 5, about: 'Number of beetle marks developing in succession.' },
    beetleSize: { default: 1, min: 0.68, max: 1.14, about: 'Scale of the insects within the border.' },
    legs: { default: 1, min: 0.76, max: 1.09, about: 'How far the six jointed legs spread from each shell.' },
    stain: { default: 0.97, min: 0.46, max: 1, about: 'Depth of the dye after the silk absorbs it.' },
    soak: { default: 0.37, min: 0.15, max: 0.51, about: 'Fraction of the play for dye to cross each print.' },
    folds: { default: 3.5, min: 1.5, max: 5.5, about: 'Number of satin ripples across the fabric.' },
    border: { default: 0.057, min: 0.035, max: 0.084, about: 'Width and spacing of the two sewn edges.' },
  },
  variants: {
    scarab: { about: 'A single large ink scarab develops on a broad gold hem for a sealed clue.', colors: ['#ffca68', '#933e23', '#fff6bc'], params: { count: 1, beetleSize: 1.14, border: 0.083, folds: 2 } },
    mourning: { about: 'Three slow blackening prints show through lilac funeral silk.', colors: ['#ccabed', '#48235b', '#fce0f8'], params: { count: 3, soak: 0.5, legs: 1.09 }, speed: 0.72 },
    brocade: { about: 'Fine close folds and small jade beetles give a quick glimpse of an embroidered textile.', colors: ['#65e6c5', '#114964', '#ffd078'], params: { folds: 5.3, beetleSize: 0.74, stain: 0.65, soak: 0.19 }, speed: 1.3 },
  },
  build(fx) {
    const { radius, count, beetleSize, legs, stain, soak, folds, border } = fx.p;
    const span = radius * Math.sqrt(fx.intensity);
    const open = keys([0, 0], [0.085, 0.86], [0.16, 1], [0.76, 1], [0.84, 0.91], [0.96, 0]);
    const size = (u: number) => span * open(u);
    const drift = (u: number) => u * 1.8;
    const dur = 2.6;
    fx.shape(beetleSilk, {
      name: 'silk', dur, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { folds, drift },
    });
    fx.shape(beetleSilk, {
      name: 'hem', dur, size, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { folds, drift, border, hem: 1 },
    });
    // Keep the large central print clear of the four smaller impressions.
    const prints = [
      [0, 0, 0.356, -0.14], [-0.475, 0.19, 0.192, -0.55], [0.477, -0.19, 0.196, 0.48],
      [0.478, 0.195, 0.18, -0.46], [-0.476, -0.198, 0.181, 0.43],
    ];
    for (let i = 0; i < Math.round(count); i++) {
      const [cx, cy, r, angle] = prints[i] as [number, number, number, number];
      const start = 0.065 + i * 0.042;
      const bloom = (u: number) => Math.max(0, Math.min(1, (u - start) / 0.115));
      fx.shape(silkImprint, {
        name: 'beetles', dur, size, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
        p: {
          cx, cy, angle, drift, reach: legs, stain,
          radius: u => 0.0001 + r * beetleSize * bloom(u),
          dye: u => Math.min(1, Math.max(0, (u - start) / soak)),
        },
      });
    }
    fx.sound('whoosh');
  },
});
