import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { rollingPaper } from '../../shapes/rolling-paper.ts';

export default defineEffect({
  id: 'wind.crumpled-paper-roll', title: 'Crumpled paper rolling through dust', category: 'wind',
  use: 'Place on the ground where a gust catches a wad of paper and rolls it forward with a low trail of dust.',
  find: {
    en: ['crumpled paper rolling dust', 'paper wad rolling along the ground', 'windblown litter dust trail', 'scrunched paper ball tumbling across floor'],
    zh: ['皱纸团滚动扬尘', '废纸球贴地翻滚', '风吹纸团拖起灰尘', '纸团滚过地面'],
  },
  events: ['land'], timing: 'once', duration: 1.9, kind: 'debris', objects: ['paper', 'shadow'],
  extent: 2.75, extentMax: 3.95, center: [1.76, 0.46],
  params: {
    radius: { default: 0.48, min: 0.32, max: 0.65, about: 'Radius of the compressed paper.' },
    travel: { default: 3.6, min: 2.3, max: 4.65, about: 'Ground distance covered before coming to rest.' },
    drag: { default: 0.53, min: 0.12, max: 0.87, about: 'How strongly the wad slows toward the end of the roll.' },
    fold: { default: 1, min: 0.48, max: 1.35, about: 'Depth of creases and length of the two loose paper corners.' },
    count: { default: 14, min: 8, max: 22, about: 'Number of places the rolling folds brush up dust.' },
    puff: { default: 0.21, min: 0.13, max: 0.27, about: 'Size of dust tufts disturbed by the paper.' },
    linger: { default: 0.56, min: 0.36, max: 0.61, about: 'Seconds a cloud hangs in the wake.' },
    drift: { default: 1.38, min: 0.72, max: 2.1, about: 'Speed at which dust curls back from contact.' },
  },
  variants: {
    receipt: { about: 'A blue-printed receipt rolls quickly down a clean pavement.', speed: 1.24, colors: ['#85b7cf', '#324866', '#b98b63', '#fff9dd'], params: { radius: 0.46, travel: 4.25, count: 11, puff: 0.18, fold: 1.23 } },
    newsprint: { about: 'A big newspaper wad slows to a crawl in a thick grey wake.', speed: 0.87, colors: ['#c3c9cc', '#454258', '#a89986', '#fff7e2'], params: { radius: 0.64, drag: 0.84, puff: 0.22, linger: 0.59, count: 21 } },
    wrapper: { about: 'A loosely twisted candy wrapper flashes bright folds as it rolls.', colors: ['#ff586c', '#87134e', '#f5b354', '#ffeed5'], params: { fold: 1.35, travel: 2.65, drag: 0.2, drift: 1.9 }, parts: { grit: { off: true } } },
  },
  build(fx) {
    const { radius, travel, drag, fold, count, puff, linger, drift } = fx.p as Record<'radius' | 'travel' | 'drag' | 'fold' | 'count' | 'puff' | 'linger' | 'drift', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const calm = fx.reduced;
    const run = travel * (calm ? 0.39 : 1);
    const dur = 1.72;
    const start = fx.rand.range(-0.65, 0.65);
    const x = (u: number) => run * u * (1 + drag * (1 - u));
    const turn = (u: number) => start + x(u) / r * (calm ? 0.45 : 1);
    const body = keys([0, 0.58], [0.055, 1], [0.81, 1], [0.89, 0.76], [0.94, 0.28], [0.975, 0]);
    const size = (u: number) => r * body(u);
    const flat = fx.look.solid > 0;
    fx.shape(disc, {
      name: 'shadow', dur, space: 'ground', color: 'dark', color2: 'secondary', glow: 0,
      pos: u => [x(u), 0], size: [u => 1.18 * size(u), u => 0.14 * size(u)],
      alpha: flat ? 0.78 : 0.55, p: { radius: 0.88, hole: -0.1, bloom: 0 },
    });
    const n = Math.round(count);
    const cloud = keys([0, 0.28], [0.27, 1], [0.54, 0.93], [1, 0]);
    // Each tuft stays at its own scuff mark, rather than following the rolling sheet.
    for (let i = 0; i < n; i++) {
      const u = (i + fx.rand.range(0.05, 0.84)) * 0.71 / n;
      const at = dur * u;
      const site = x(u) - size(u) * 0.22;
      const w = puff * k * (1 - drag * u * 0.6);
      const speed = drift * (calm ? 0.52 : 1);
      fx.sprites({
        name: 'dust', sprite: 'puff', from: { shape: 'point', at: [site, 0.52 * w] },
        count: 4 * fx.intensity, at, emit: 0.04, life: [linger * 0.76, linger],
        dir: 2.66, spread: 0.62, speed: [speed * 0.58, speed * 1.42], gravity: -0.86, drag: 2.6,
        size: [w * 0.74, w * (flat ? 1.29 : 1.76)], sizeOver: cloud, color: ['primary', 'accent', 'secondary'],
        alpha: flat ? 0.74 : 1, alphaOver: u => 1 - u * u * u, glow: 0,
      });
      fx.sprites({
        name: 'grit', sprite: 'mote', at, from: { shape: 'point', at: [site, w * 0.34] },
        count: 2 * fx.intensity, life: [0.18, 0.32], dir: 2.33, spread: 0.58,
        speed: [1.12, 2.35], gravity: 6.3, drag: 1.7, size: [w * 0.21, w * 0.43],
        sizeOver: keys([0, 0.69], [0.24, 1], [1, 0]), color: ['core', 'accent'], glow: 0,
      });
    }
    fx.shape(rollingPaper, {
      name: 'paper', dur, size: u => size(u) / (0.7 * 0.85), pos: u => [x(u), size(u)],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0, p: { turn, fold },
    });
    for (const u of [0.03, 0.22, 0.47, 0.76]) {
      fx.sound('hit', { at: dur * u, volume: 0.13 * (1 - u), pitch: 1.55 - 0.36 * u });
    }
  },
});
