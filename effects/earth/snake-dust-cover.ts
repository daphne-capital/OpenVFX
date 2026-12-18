import { defineEffect, fade, keys } from '../../core/index.ts';
import { snakeDrift } from '../../shapes/earth-snake-dust-cover.ts';

export default defineEffect({
  id: 'earth.snake-dust-cover',
  title: 'Snake dust cover',
  category: 'earth',
  kind: 'grains',
  objects: ['snakeBody'],
  use: 'Centre this on a hiding sidewinder as windblown sand covers its coils from tail to neck, leaving the eyes exposed.',
  find: {
    en: ['desert dust covering snake body', 'sand settling on scales', 'sidewinder camouflage', 'burrowing viper', 'serpent hiding under sand'],
    zh: ['沙尘覆盖蛇身', '沙漠蛇埋沙', '蛇鳞积沙', '沙蝰伪装', '蛇藏在沙下'],
  },
  events: ['enemy.lost'],
  timing: 'once', duration: 1.9, extent: 2.1, extentMax: 2.55, elemental: true,
  params: {
    span: { default: 1.8, min: 1.42, max: 2.2, about: 'Half the length of the patch of desert in units.' },
    bend: { default: 0.34, min: 0.21, max: 0.45, about: 'Depth of the three bends in the winding track.' },
    depth: { default: 1, min: 0.52, max: 1.28, about: 'Thickness of the bank that builds up over the scales.' },
    sweep: { default: 0.87, min: 0.48, max: 1.05, about: 'Seconds for the dust front to cross the snake.' },
    count: { default: 72, min: 24, max: 120, about: 'Number of loose grains blown over the bends.' },
    grainSize: { default: 1, min: 0.68, max: 1.45, about: 'Size of airborne grit and the flecks embedded in the bank.' },
    billow: { default: 1, min: 0.55, max: 1.48, about: 'Size of each rolling puff on the advancing edge.' },
  },
  variants: {
    duneViper: {
      about: 'Deep ochre sand piles over tight bends in a sudden desert gust.',
      colors: ['#dfac60', '#633b24', '#ffe39c', '#fff3d8'],
      params: { depth: 1.26, count: 112, sweep: 0.58, bend: 0.42 },
    },
    saltFlats: {
      about: 'A slow dusting of pale salt leaves the dark scales partly exposed.',
      colors: ['#b6d1d7', '#38475a', '#f2eee3'], speed: 0.82,
      params: { bend: 0.24, depth: 0.56, sweep: 1.04, count: 32, billow: 0.6 },
    },
    redDirt: {
      about: 'Coarse red grit and broad copper puffs hide a short snake on a dry trail.',
      colors: ['#dc7648', '#582832', '#ffbc73'],
      params: { span: 1.45, grainSize: 1.4, billow: 1.38, count: 48 },
    },
  },
  build(fx) {
    const { span, bend, depth, sweep, count, grainSize, billow } = fx.p;
    const flat = fx.look.solid > 0;
    const strength = Math.sqrt(fx.intensity);
    const scale = span / 1.8;
    // The same erosion mask breaks up both passes; the silhouette never detaches from the deposit.
    const surface = {
      bend, girth: 0.108, grain: grainSize, depth,
      erode: keys([0, 0], [0.6, 0], [0.74, 0.23], [0.87, 0.46], [0.94, 0.8]),
    };
    const size = keys([0, span], [0.88, span], [0.95, 0]);
    fx.shape(snakeDrift, {
      name: 'snakeBody', size, color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ...surface, coat: 0 },
    });
    fx.shape(snakeDrift, {
      name: 'dustCoat', size, color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...surface, coat: 1, front: (u) => -1.15 + 2.05 * Math.min(1, u * fx.duration / sweep) },
    });

    // Place short bursts just upwind of the advancing edge. Only the loose grains can drift.
    for (let i = 0; i < 8; ++i) {
      const s = (i + 0.5) / 8.65;
      const x = -0.89 + 1.51 * s;
      const y = -bend * Math.cos(3 * Math.PI * s);
      const at = (x + 1.02) / 2.05 * sweep;
      fx.sprites({
        name: 'dustCloud', at, sprite: 'puff', count: 4 * fx.intensity, emit: 0.15,
        from: { shape: 'disc', r: 0.14 * scale, at: [(x - 0.06) * span, y * span] },
        life: [0.32, 0.55], dir: 0.1, spread: 1.6, speed: [0.35 * scale, 1.15 * scale],
        gravity: -0.68 * scale, drag: 2.2, rot: [-0.4, 0.4], spin: [-1.2, 1.2],
        size: [0.12 * billow * scale, 0.23 * billow * scale], aspect: [1.15, 1.7],
        sizeOver: keys([0, 0], [0.32, 1], [0.66, 0.86], [1, 0]),
        alpha: flat ? 0.68 : 0.56, alphaOver: flat ? 1 : fade(0.12, 0.46),
        color: ['secondary', 'primary', 'core'],
      });
      fx.sprites({
        name: 'grit', at, sprite: 'mote', count: count * fx.intensity / 8, emit: 0.21,
        from: { shape: 'disc', r: 0.26 * scale, at: [(x - 0.08) * span, (y + 0.12) * span] },
        life: [0.28, 0.56], dir: 0.14, spread: 1.1, speed: [0.42 * scale, 1.64 * scale],
        gravity: 4.6 * scale, drag: 1.35, size: [0.034 * grainSize * scale, 0.076 * grainSize * scale],
        sizeOver: keys([0, 0.24], [0.14, 1], [0.62, 0.9], [1, 0]),
        alphaOver: flat ? 1 : fade(0.1, 0.28), color: ['core', 'primary', 'accent'], glow: 0.2,
      });
    }
    fx.sound('whoosh', { at: 0.05, volume: 0.24 * strength, pitch: 0.83 });
    fx.sound('rain', { at: 0.35 * sweep, volume: 0.15 * strength, pitch: 1.28 });
  },
});
