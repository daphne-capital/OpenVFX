import { defineEffect, keys } from '../../core/index.ts';
import { lunarFrieze, nightGlaze, thrownJar } from '../../shapes/pottery-trim.ts';

export default defineEffect({
  id: 'cosmic.pottery-trim',
  title: 'Hidden star band on pottery',
  category: 'cosmic',
  use: 'Play at the centre of a restored pot when the clay flakes away to reveal a hidden celestial border.',
  find: {
    en: ['cosmic trim revealed under pottery', 'uncover a celestial border', 'moon and star inlay', 'ancient ceramic jar reveal', 'chipped glaze', 'pottery restoration'],
    zh: ['陶器下露出星空纹饰', '月牙星辰镶边', '陶罐修复', '釉层剥落', '隐藏天体纹样'],
  },
  events: ['achievement', 'chest.open'],
  timing: 'once', duration: 2, extent: 1.88, extentMax: 2.6,
  kind: 'sweep', objects: ['pottery'], elemental: true,
  params: {
    radius: { default: 1.8, min: 1.1, max: 2.4, about: 'Half-size of the vessel and its inlay in scene units.' },
    band: { default: 0.224, min: 0.17, max: 0.29, about: 'Half-height of the exposed border relative to the vessel radius.' },
    stars: { default: 3, min: 2, max: 5, about: 'Number of star settings on each side of the moon.' },
    moon: { default: 0.79, min: 0.46, max: 0.96, about: 'How much of the space between the rails the crescent fills.' },
    sweep: { default: 0.68, min: 0.36, max: 0.94, about: 'Seconds for the clay to split from the centre to both sides.' },
    chips: { default: 18, min: 6, max: 36, about: 'Clay flakes shed by the two moving seams.' },
    scatter: { default: 1.15, min: 0.5, max: 1.8, about: 'Outward speed of the fastest flakes in units per second.' },
  },
  variants: {
    terracotta: {
      about: 'A broad midnight band with large gold stars under fired red clay.',
      colors: ['#f08e54', '#47275e', '#ffd876', '#fffadd'], params: { band: 0.28, stars: 2, chips: 32 },
    },
    porcelain: {
      about: 'A delicate blue and white jar with a narrow, finely dotted silver border.',
      colors: ['#e4f7ff', '#143e85', '#68a9ec', '#ffffff'], params: { stars: 5, band: 0.18, radius: 1.45, chips: 8 },
    },
    moonstone: {
      about: 'A large jade relic with a slow reveal and a prominent pearl crescent.',
      colors: ['#28b8a2', '#142453', '#baffc6', '#fffcec'], params: { sweep: 0.94, radius: 2.12, moon: 0.96, band: 0.26 },
    },
  },
  build(fx) {
    const { radius, band, stars, moon, sweep, chips, scatter } = fx.p as Record<'radius' | 'band' | 'stars' | 'moon' | 'sweep' | 'chips' | 'scatter', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const grain = fx.rand.angle();
    const size = keys([0, 0], [0.085, r * 0.93], [0.14, r], [0.73, r], [0.81, r * 0.94], [0.94, 0]);
    const open = keys([0, -0.1], [0.14, -0.084], [0.14 + sweep / 2, 0.87]);
    const border = { grain, band, open };
    fx.shape(thrownJar, {
      name: 'pottery', size, dur: 2, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { grain },
    });
    fx.shape(nightGlaze, {
      name: 'inlay', size, dur: 2, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: border,
    });
    fx.shape(lunarFrieze, {
      name: 'stars', size, dur: 2, color: 'accent', color2: 'core', color3: 'core', glow: 0.26,
      p: { ...border, stars: Math.round(stars), moon: (band - 0.058) * moon,
        gleam: keys([0, -0.3], [0.14 + sweep / 2, -0.14], [0.72, 0.97]) },
    });

    // Small bursts follow the chipped edges. Only the loose clay is free to drift.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 0.09 + 0.27 * i;
        fx.sprites({
          name: 'flakes', sprite: 'shard', at: 0.28 + sweep * (x + 0.084) / 0.954,
          from: { shape: 'point', at: [side * x * r, (0.275 * x * x - 0.14) * r] },
          count: chips * fx.intensity / 6, emit: sweep * 0.12, life: [0.24, 0.42],
          dir: side > 0 ? 0.28 : Math.PI - 0.28, spread: 1.9, gravity: 6, drag: 1.6,
          speed: [scatter * 0.32, scatter], size: [0.028 * r, 0.06 * r], aspect: [1, 1.75],
          sizeOver: keys([0, 0.8], [0.18, 1], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0,
        });
      }
    }
    fx.sound('hit', { at: 0.28, volume: 0.32, pitch: 1.45 });
    fx.sound('hit', { at: 0.28 + sweep, volume: 0.18, pitch: 1.9 });
  },
});
