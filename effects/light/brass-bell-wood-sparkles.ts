import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { brassHandbell, brassTwinkle, counterPlank } from '../../shapes/brass-bell-wood-sparkles.ts';

export default defineEffect({
  id: 'light.brass-bell-wood-sparkles',
  title: 'Brass bell sparkles on wood',
  category: 'light', kind: 'glints', objects: ['wood', 'shadow', 'bell'],
  use: 'Place at the foot of a polished brass bell to draw attention to an interactive wooden counter.',
  find: {
    en: ['brass bell sparkles on wood', 'shiny handbell on a wooden desk', 'counter bell glint', 'sparkling brass bell on a plank'],
    zh: ['木板上的黄铜铃铛闪光', '木桌上的金铃闪耀', '柜台铜铃反光'],
  },
  events: ['pickup.coin'], timing: 'once', duration: 2.2,
  center: [0, 0.67], extent: 1.82, extentMax: 2.15,
  params: {
    bellSize: { default: 1.23, min: 0.95, max: 1.4, about: 'Size of the bell above its contact point.' },
    flare: { default: 0.28, min: 0.16, max: 0.36, about: 'Outward curl of the bell skirt.' },
    board: { default: 1.73, min: 1.47, max: 2.03, about: 'Half length of the wooden counter.' },
    grain: { default: 4, min: 2.2, max: 6, about: 'Density of the grain around the knot.' },
    count: { default: 9, min: 5, max: 13, about: 'Number of glints along the brass and wood.' },
    radius: { default: 0.4, min: 0.25, max: 0.51, about: 'Length of the brightest star rays.' },
    linger: { default: 0.56, min: 0.36, max: 0.75, about: 'Seconds before each sparkle shrinks away.' },
    breadth: { default: 0.72, min: 0.46, max: 1, about: 'Width of the crossed rays relative to their height.' },
  },
  variants: {
    shopkeeper: { about: 'A squat, broad bell with sparse quick flashes for a shop counter.', params: { bellSize: 1, flare: 0.36, board: 2, count: 5, linger: 0.4 }, speed: 1.25 },
    heirloom: { about: 'A tall copper bell with narrow, lingering points of light.', colors: ['#eb8546', '#73341f', '#ffe9a3'], params: { bellSize: 1.4, flare: 0.17, breadth: 0.49, linger: 0.72 } },
    treasure: { about: 'A bright cluster of wide stars for a rare collectible.', params: { count: 13, breadth: 1, radius: 0.5, grain: 2.3 }, parts: { wood: { brightness: 0.7 } } },
  },
  build(fx) {
    const { bellSize, flare, board, grain, count, radius, linger, breadth } = fx.p as Record<
      'bellSize' | 'flare' | 'board' | 'grain' | 'count' | 'radius' | 'linger' | 'breadth', number>;
    const fit = keys([0, 0], [0.09, 1], [0.82, 1], [0.965, 0]);
    const foot = (0.405 + flare) * bellSize;
    const calm = fx.reduced;
    const phase = fx.rand.range(-0.09, 0.09);
    const metal = fx.recoloured('bell');
    const timber = fx.recoloured('wood');
    fx.shape(counterPlank, {
      name: 'wood', dur: fx.duration, size: [u => board * fit(u), u => 0.55 * fit(u)],
      color: timber ? 'primary' : 'gold', color2: 'secondary', color3: 'accent', glow: 0,
      p: { grain, knot: fx.rand.range(0.58, 0.76) * fx.rand.sign(), tint: timber ? 1 : 0 },
    });
    fx.shape(disc, {
      name: 'shadow', dur: fx.duration, size: [u => foot * 1.29 * fit(u), u => 0.126 * fit(u)],
      pos: u => [0.039 * fit(u), 0.014 * fit(u)], color: 'dark', color2: 'dark', glow: 0,
      p: { hole: -0.1, radius: 0.82, bloom: 0 },
    });
    fx.shape(brassHandbell, {
      name: 'bell', dur: fx.duration, size: u => bellSize * fit(u), pos: u => [0, 0.684 * bellSize * fit(u)],
      color: metal ? 'primary' : 'gold', color2: 'secondary', color3: metal ? 'accent' : 'core', glow: 0,
      p: { flare, tint: metal ? 1 : 0, sweep: u => phase - 0.26 - (calm ? 0.06 : 0.55) * Math.cos(6.283 * u) },
    });

    // The shoulder catches the light first. Each third flash answers from the grain beside the lip.
    const n = Math.max(3, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.6 : 1)));
    const first = fx.rand.sign();
    const life = calm ? 0.76 : linger;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const at = 0.15 + (1.77 - life) * t;
      const side = (Math.floor(i / 3) % 2 ? -1 : 1) * first;
      const onWood = i % 3 === 2;
      const lip = i % 3 === 1;
      const x = onWood ? side * (foot + (board * 0.87 - foot) * fx.rand.range(0.46, 0.73))
        : lip ? side * foot * fx.rand.range(0.55, 0.94) : -side * bellSize * fx.rand.range(0.14, 0.35);
      const y = onWood ? fx.rand.range(-0.18, 0.09) : lip ? 0.15 * bellSize : bellSize * fx.rand.range(0.63, 1);
      const name = onWood ? 'reflections' : 'sparkles';
      const peak = radius * fx.rand.range(0.86, 1.12) * (onWood ? 0.71 : 1) * (calm ? 0.74 : 1) * Math.sqrt(fx.intensity);
      const flash = keys([0, 0], [calm ? 0.43 : 0.29, 1], [0.58, 0.62], [1, 0]);
      const angle = fx.rand.range(-0.29, 0.29);
      fx.shape(brassTwinkle, {
        name, at, dur: life, pos: [x, y], size: u => peak * flash(u), rot: u => angle + (calm ? 0 : 0.45 * (u - 0.5)),
        color: fx.recoloured(name) ? 'primary' : 'gold', color2: fx.recoloured(name, true) ? 'primary' : 'light',
        color3: 'accent', glow: 0.58, p: { breadth: onWood ? Math.min(1, breadth * 1.28) : breadth },
      });
    }
    fx.sound('chime', { at: 0.15 + life * (calm ? 0.43 : 0.29), volume: 0.52, pitch: 1.1 });
  },
});
