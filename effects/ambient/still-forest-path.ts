import { defineEffect, keys } from '../../core/index.ts';
import { firs, stillVeil, woodland } from '../../shapes/still-forest-path.ts';

export default defineEffect({
  id: 'ambient.still-forest-path',
  title: 'Still air on a forest path',
  category: 'ambient',
  use: 'Centre on a woodland crossing to show a quiet winding trail with pollen suspended in bands of light.',
  find: {
    en: ['still air path in forest', 'windless woodland trail', 'quiet forest path', 'pollen hanging between pines', 'mist on a winding footpath'],
    zh: ['林间小路上静止的空气', '无风的森林小径', '幽静松林', '林间悬浮的花粉', '薄雾中的山路'],
  },
  events: [],
  timing: 'loop', duration: 4, attack: 1.2, release: 0.9,
  extent: 3.6, extentMax: 4.3,
  kind: 'motes', objects: ['trail', 'firs'],
  params: {
    radius: { default: 3.5, min: 2.5, max: 4.2, about: 'Half-size of the grove in game units.' },
    bend: { default: 0.16, min: 0.04, max: 0.24, about: 'Sideways sweep of the bends in the trail.' },
    breadth: { default: 0.33, min: 0.19, max: 0.46, about: 'Width of the path as it reaches the foreground.' },
    height: { default: 1, min: 0.72, max: 1.04, about: 'Height of the firs above the banks.' },
    spread: { default: 1, min: 0.68, max: 1.17, about: 'Reach of the lower boughs towards the path.' },
    thickness: { default: 1, min: 0.45, max: 1.65, about: 'Depth of the low bands of illuminated air.' },
    count: { default: 32, min: 12, max: 64, about: 'Pollen grains catching light over one cycle.' },
    size: { default: 0.055, min: 0.035, max: 0.085, about: 'Radius of the nearest grains in a standard grove.' },
    linger: { default: 0.22, min: 0.08, max: 0.46, about: 'Fraction of each pollen glint spent coming into focus.' },
  },
  variants: {
    dawn: {
      about: 'An open amber track through low green trees as the morning mist lifts.',
      colors: ['#83b887', '#194942', '#ffe6a7'], params: { height: 0.8, breadth: 0.45, bend: 0.09, thickness: 1.5 },
    },
    moonlit: {
      about: 'A thin silver trail with a few bright grains among tall blue pines.',
      colors: ['#45699a', '#1b214c', '#a3ddec'], params: { spread: 1.15, breadth: 0.21, count: 15, size: 0.078 }, speed: 0.65,
    },
    lateSummer: {
      about: 'A twisting ochre path with dense pollen in dry, clear air.',
      colors: ['#db883f', '#643749', '#fff5b2'], params: { bend: 0.23, count: 60, spread: 0.77, linger: 0.12 }, parts: { mist: { off: true } },
    },
  },
  build(fx) {
    const { radius, bend, breadth, height, spread, thickness, count, size, linger } = fx.p as Record<
      'radius' | 'bend' | 'breadth' | 'height' | 'spread' | 'thickness' | 'count' | 'size' | 'linger', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const seed = fx.rand.next();
    const settle = keys([0, 1], [0.22, 0.88], [0.68, 0.09], [0.83, 0], [1, 0]);
    // Dissolve the grove in place where the style supports translucency.
    const close = fx.look.solid > 0 ? { size: settle } : { alpha: settle };
    fx.shape(woodland, {
      name: 'trail', size: r, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { bend, breadth, seed }, close, glow: 0,
    });
    fx.shape(firs, {
      name: 'firs', size: r, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { height, spread, seed }, close, glow: 0,
    });
    fx.shape(stillVeil, {
      name: 'mist', size: r, color: 'accent', color2: 'primary', glow: 0.24,
      p: { thickness, phase: seed * 6.2831853 }, alpha: fx.look.solid > 0 ? 1 : 0.38, close,
    });
    const grain = size * r / 3.5;
    fx.sprites({
      name: 'pollen', sprite: 'mote', rate: count * fx.intensity / 4, life: [2.8, 4],
      from: { shape: 'box', w: 1.25 * r, h: 0.86 * r, at: [0, 0.035 * r] },
      speed: 0, size: [0.54 * grain, grain], color: ['primary', 'core', 'accent'], glow: 0.65,
      sizeOver: keys([0, 0], [linger, 1], [0.58, 0.85], [1, 0]),
      close: { size: keys([0, 1], [0.29, 0], [1, 0]) },
    });
    fx.sound('whoosh', { loop: true, volume: 0.035, pitch: 0.6 });
  },
});
