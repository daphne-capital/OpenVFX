import { defineEffect, keys } from '../../core/index.ts';
import { ashBlossom, burntSnag } from '../../shapes/burnt-tree-bloom.ts';

export default defineEffect({
  id: 'nature.burnt-tree-bloom',
  title: 'Burnt trees blooming yellow',
  category: 'nature',
  use: 'Place at the roots of a fire-scarred grove when a spell restores life and yellow flowers open on the blackened branches.',
  find: {
    en: ['burnt trees blooming yellow', 'charred forest regrowth', 'golden blossoms on scorched branches', 'wildfire recovery', 'dead trees coming back to life'],
    zh: ['烧焦的树开黄花', '焦木重生', '火灾后森林复苏', '枯树开金花'],
  },
  events: ['spawn'],
  timing: 'once', duration: 3.2,
  center: [0, 1.47], extent: 2.62, extentMax: 3.25,
  kind: 'growth', objects: ['trees'],
  params: {
    spread: { default: 1.58, min: 1.23, max: 1.98, about: 'Distance of the two younger trees from the central snag.' },
    girth: { default: 1, min: .75, max: 1.45, about: 'Thickness of the scorched wood and roots.' },
    crown: { default: 1, min: .78, max: 1.2, about: 'Width of the branching crown on each trunk.' },
    count: { default: 10, min: 5, max: 14, about: 'Number of flower buds on the tallest tree.' },
    bloom: { default: .225, min: .145, max: .31, about: 'Radius of the open flowers in the main crown.' },
    climb: { default: .88, min: .38, max: 1.25, about: 'Seconds for the flowering wave to climb from the low branches to the tips.' },
    pollen: { default: 14, min: 5, max: 27, about: 'Grains of pollen shed by the main tree.' },
  },
  variants: {
    orchard: { about: 'Wide pink crowns flower all at once for a spring celebration.', colors: ['#ff85ae', '#553555', '#a5de76', '#fff3d0'], params: { crown: 1.19, count: 14, climb: .4 } },
    cinders: { about: 'A few fiery buds emerge on stout, closely spaced trunks after a blaze.', colors: ['#ff802d', '#553139', '#ffa33c', '#ffe690'], params: { girth: 1.4, spread: 1.27, count: 5, bloom: .17 } },
    moonlit: { about: 'Large cool flowers open slowly without shedding pollen for a quiet night scene.', colors: ['#9ceaff', '#45458d', '#65c9c2', '#eaffff'], parts: { pollen: { off: true } }, params: { bloom: .3, climb: 1.23, crown: .85 } },
  },
  build(fx) {
    const { spread, girth, crown, count, bloom, climb, pollen } = fx.p;
    const grove = [
      { x: -spread, y: .13, h: 1.08, lean: -.07, mirror: -1 },
      { x: spread, y: .065, h: .94, lean: .05, mirror: 1 },
      { x: 0, y: 0, h: 1.74, lean: -.018, mirror: 1 },
    ];
    for (const { x, y, h, lean, mirror } of grove) {
      const w = h * .85 * crown;
      const size = keys([0, 0], [.06, .83], [.115, 1], [.85, 1], [.916, .52], [.963, .115], [1, 0]);
      fx.shape(burntSnag, {
        name: 'trees', dur: 3.1, pos: u => [x, y + h * .87 * size(u)],
        size: [u => w * size(u), u => h * size(u)], glow: 0,
        color: 'secondary', color2: fx.recoloured('trees') ? 'accent' : 'primary', color3: 'gold',
        p: { girth, lean, mirror, tint: fx.recoloured('trees') ? 1 : 0, heat: keys([0, .25], [.14, 1], [.55, .12], [1, 0]) },
      });
    }
    for (const { x, y, h, lean, mirror } of grove) {
      const w = h * .85 * crown;
      const scale = Math.sqrt(h / 1.74);
      const flowers = Math.round(count * scale);
      const radius = bloom * scale;
      for (let group = 0; group * 7 < flowers; group++) {
        fx.shape(ashBlossom, {
          name: 'flowers', at: .39, dur: 2.26, glow: 0,
          size: [.89 * w + 1.4 * radius, .4 * h + 1.4 * radius],
          pos: [x, y + h * 1.35], color: 'gold', color2: 'accent', color3: 'core',
          p: { widthScale: w, heightScale: h, lean, mirror, radius, climb, count: flowers, group, phase: fx.rand.range(.025, .13) },
        });
      }
      fx.sprites({
        name: 'pollen', sprite: 'mote', at: .67 + .54 * climb, emit: .74,
        count: Math.round(pollen * fx.intensity * scale), from: { shape: 'box', w: w * 1.15, h: h * .46, at: [x, y + h * 1.25] },
        life: [.46, .85], speed: [.13, .61], drag: 1.8, gravity: -1.15,
        size: [.036, .075], sizeOver: keys([0, 0], [.25, 1], [.53, .87], [1, 0]),
        color: ['core', 'gold', 'accent'], glow: .48,
      });
    }
    fx.sound('rise', { at: .11, pitch: .78, volume: .32 });
    fx.sound('sparkle', { at: .57 + climb * .64, volume: .46 });
  },
});
