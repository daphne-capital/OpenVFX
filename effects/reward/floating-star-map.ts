import { defineEffect, ease, keys } from '../../core/index.ts';
import { foldedChart, chartStar } from '../../shapes/floating-star-map.ts';

export default defineEffect({
  id: 'reward.floating-star-map',
  title: 'Floating star map',
  category: 'reward',
  use: 'Play over a newly discovered location to lift a folded treasure map and scatter stars from its route.',
  find: {
    en: ['floating map scattering stars', 'treasure map reveal', 'unlocked route', 'folded quest map', 'discovery stars'],
    zh: ['漂浮地图散落星星', '藏宝图展开', '解锁路线', '发现新地点', '星星飞散'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 1.8,
  extent: 2.15,
  extentMax: 2.75,
  kind: 'spray',
  objects: ['map'],
  params: {
    mapSize: { default: 1.45, min: 1.08, max: 1.73, about: 'Size of the chart and its printed route.' },
    fold: { default: 0.105, min: 0.045, max: 0.17, about: 'Depth of the accordion folds.' },
    hover: { default: 0.1, min: 0.03, max: 0.2, about: 'Height of the floating motion.' },
    count: { default: 11, min: 6, max: 18, about: 'Number of stars cast from the map.' },
    radius: { default: 1.77, min: 1.36, max: 2.28, about: 'Reach of the scattered stars.' },
    starSize: { default: 0.205, min: 0.13, max: 0.29, about: 'Size of the five-pointed stars.' },
    flight: { default: 0.91, min: 0.65, max: 1.1, about: 'Seconds each star takes to unfurl and wink out.' },
  },
  variants: {
    pirate: { about: 'A parchment chart with dark ink and large gold treasure stars.', colors: ['#ffda85', '#703528', '#e88e24', '#fff2a5'], params: { fold: 0.16, count: 7, starSize: 0.28 } },
    nightSky: { about: 'A slow blue chart scatters a wide constellation of tiny stars.', colors: ['#6876ec', '#17205c', '#50e4ff', '#fafbff'], speed: 0.82, params: { radius: 2.21, count: 18, starSize: 0.14 } },
    quickHint: { about: 'A compact, brisk map clue for a minor discovery.', scale: 0.74, speed: 1.38, params: { radius: 1.43, mapSize: 1.12, count: 6, flight: 0.67 }, parts: { dust: { off: true } } },
  },
  build(fx) {
    const { mapSize, fold, hover, count, radius, starSize, flight } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const tau = 2 * Math.PI;
    const unfold = keys([0, 0], [0.09, 0.85], [0.17, 1.06], [0.27, 1], [0.72, 1], [0.81, 1.04], [0.97, 0], [1, 0]);
    fx.shape(foldedChart, {
      name: 'map', dur: 1.64, size: u => mapSize * k * unfold(u),
      rot: u => 0.08 + 0.055 * Math.sin(tau * u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: {
        fold: u => fold * (1.22 - 0.37 * Math.sin(Math.PI * u)),
        hover: u => -hover * Math.cos(tau * (u - 0.04)),
        draw: u => Math.min(1, Math.max(0, (u - 0.1) * 4.2)),
      },
    });

    const stars = Math.max(3, Math.round(count * fx.intensity));
    // Pair stars across the chart; for odd counts the last ray travels alone.
    const pairs = Math.ceil(stars / 2);
    for (let i = 0; i < pairs; i++) {
      const offset = (i * 0.618034) % 1;
      const angle = 0.28 + tau * (i + offset * 0.3) / stars;
      const reach = radius * k * (0.81 + 0.19 * ((i * 0.37) % 1));
      const size = starSize * k * (1.22 - 0.52 * offset);
      const spin = (i % 2 ? 1 : -1) * (0.75 + offset);
      const box = reach + 1.18 * size;
      fx.shape(chartStar, {
        name: 'stars', at: 0.28 + 0.34 * offset, dur: flight,
        size: box, rot: angle,
        p: {
          pair: i + pairs < stars ? 1 : 0, gap: tau * pairs / stars - Math.PI,
          orbit: u => reach / box * (0.16 + 0.84 * ease.outCubic(u)),
          spin: u => spin * ease.outCubic(u),
          radius: u => size / box * Math.min(1, u * 6, (1 - u) * 2.8) * (1 + 0.13 * Math.sin(12 * u + angle)),
        },
        color: i % 3 ? 'accent' : 'secondary', color2: 'core', glow: 0.12,
      });
    }
    fx.sprites({
      name: 'dust', at: 0.34, emit: 0.52, sprite: 'mote', count: count * fx.intensity * 2.5,
      life: [0.44, 0.78], speed: [radius * 1.7, radius * 2.65], drag: 2.3, gravity: 1.5,
      size: [starSize * 0.14, starSize * 0.27], sizeOver: keys([0, 0.3], [0.18, 1], [0.58, 0.78], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.48,
    });
    fx.sound('pickup' as Parameters<typeof fx.sound>[0]);
  },
});
