import { defineEffect } from '../../core/index.ts';
import { scrapedRime } from '../../shapes/scraped-rime.ts';

export default defineEffect({
  id: 'ice.frost-scrape',
  title: 'Clean line scraped in frost',
  category: 'ice',
  use: 'Place over a frosted surface to clear a straight strip from left to right and reveal the scene beneath.',
  find: {
    en: ['clean line scraped in frost', 'scrape ice off glass', 'wipe frost away', 'straight clear streak in rime', 'ice shavings'],
    zh: ['在霜上刮出一条清晰的线', '刮除玻璃上的霜', '擦去冰霜', '刮冰碎屑'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.55, extent: 2.15, extentMax: 2.85,
  kind: 'sweep', objects: [], elemental: true,
  params: {
    length: { default: 3.2, min: 2.3, max: 4.3, about: 'Length of the cleared track in world units.' },
    width: { default: 0.115, min: 0.065, max: 0.18, about: 'Width of the cut relative to the frost patch.' },
    depth: { default: 0.44, min: 0.33, max: 0.61, about: 'How far the frost spreads to either side.' },
    ridge: { default: 0.048, min: 0.022, max: 0.082, about: 'Thickness of the shavings pushed up along the edges.' },
    crystals: { default: 3.6, min: 2.2, max: 8, about: 'Number of frost crystals per patch radius.' },
    sweep: { default: 0.56, min: 0.33, max: 0.82, about: 'Seconds taken to scrape across the surface.' },
    chips: { default: 24, min: 10, max: 44, about: 'Number of ice flakes pressed into the two ridges.' },
  },
  variants: {
    hairline: { about: 'A quick fine scratch through thin window frost.', speed: 1.28, params: { width: 0.065, ridge: 0.022, crystals: 8, depth: 0.34 } },
    snowplow: { about: 'A slow broad pass through heavy rime leaves a thick berm.', params: { width: 0.18, ridge: 0.078, depth: 0.58, chips: 42, sweep: 0.8 } },
    moonlit: { about: 'A short silver cut on blue glass for a quiet night scene.', colors: ['#9ccbf3', '#385b99', '#defaff'], params: { length: 2.5, crystals: 3.2, chips: 12 }, speed: 0.8 },
  },
  build(fx) {
    const { length, width, depth, ridge, crystals, sweep, chips } = fx.p;
    const size = length / 1.58 * Math.sqrt(fx.intensity);
    const smooth = (v: number) => {
      const t = Math.min(1, Math.max(0, v));
      return t * t * (3 - 2 * t);
    };
    const travel = (v: number) => -0.79 + 1.58 * (v * 0.45 + smooth(v) * 0.55);
    const front = (u: number) => travel(Math.max(0, Math.min(1, (u * 1.55 - 0.14) / sweep)));
    const cover = (u: number) => smooth(u / 0.1) * (1 - Math.max(0, Math.min(1, (u - 0.64) / 0.34)));
    const alpha = (u: number) => 1 - smooth((u - 0.77) / 0.15);
    const p = { front, cover, depth, gap: width, bank: ridge, grain: crystals };
    fx.shape(scrapedRime, {
      name: 'frost', size, alpha, dur: 1.55, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p,
    });
    fx.shape(scrapedRime, {
      name: 'ridge', size, alpha, dur: 1.55, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { ...p, lip: 1 },
    });
    fx.shape(scrapedRime, {
      name: 'flakes', size, alpha, dur: 1.55, color: 'core', color2: 'secondary', glow: 0,
      p: { ...p, lip: 2, chips },
    });
    fx.sound('hit', { at: 0.14 });
  },
});
