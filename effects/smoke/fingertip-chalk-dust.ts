import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'smoke.fingertip-chalk-dust',
  title: 'Fingertip chalk dust stream',
  category: 'smoke',
  kind: 'spray',
  objects: [],
  use: 'Place at the fingertips as a climber rubs a pinch of chalk loose, letting a thin stream of powder sift down.',
  find: {
    en: ['fingertip chalk dust stream', 'climbing chalk slipping through fingers', 'pinch of powder trickling down', 'fine chalk crumbs falling from hand'],
    zh: ['指尖粉笔灰细流', '攀岩镁粉从指缝洒落', '手指搓落细粉', '粉笔碎屑落下'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.22,
  center: [0, -0.29],
  extent: 0.47,
  extentMax: 0.78,
  params: {
    amount: { default: 74, min: 36, max: 124, about: 'Number of fine grains shaken loose from the pinch.' },
    grain: { default: 0.032, min: 0.021, max: 0.043, about: 'Half-width of individual chalk grains and larger crumbs.' },
    spread: { default: 0.25, min: 0.1, max: 0.38, about: 'Sideways speed of powder escaping the fingers.' },
    fall: { default: 4.6, min: 2.8, max: 6.1, about: 'Downward acceleration of the loose chalk.' },
    pour: { default: 0.47, min: 0.23, max: 0.56, about: 'Seconds spent rubbing powder out of the pinch.' },
    bloom: { default: 0.082, min: 0.048, max: 0.11, about: 'Radius of the soft powder tufts separating from the stream.' },
    crumbs: { default: 12, min: 5, max: 24, about: 'How many coarse fragments drop ahead of the fines.' },
  },
  variants: {
    climbingChalk: { about: 'A thick white squeeze of gym chalk with clumps that fall quickly.', colors: ['#f4f2e9', '#96a5b6', '#ccd7de'], params: { amount: 110, crumbs: 22, fall: 5.7, pour: 0.31 } },
    pastel: { about: 'A slow, broad sifting of rose pastel dust for a drawing hand.', colors: ['#ffa594', '#ba5579', '#ffdfae'], params: { spread: 0.33, fall: 3.2, bloom: 0.079, pour: 0.55 }, speed: 0.8 },
    lastPinch: { about: 'A short squeeze releases the last few coarse grains and a loose veil of powder.', params: { amount: 48, grain: 0.04, spread: 0.32, pour: 0.26, crumbs: 7, bloom: 0.1 }, colors: ['#ffe4a3', '#a66f47', '#db9976'] },
  },
  build(fx) {
    const { amount, grain, spread, fall, pour, bloom, crumbs } = fx.p;
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const fine = grain * (flat ? 0.52 : 1);
    const haze = bloom * (flat ? 0.43 : 1);
    // Two lips of one pinch: the rubbing side sheds most of the powder.
    for (const side of [1, -1]) {
      const dir = side > 0 ? 0 : Math.PI;
      fx.sprites({
        name: 'tufts', sprite: 'puff', at: 0.04, count: 11 * n, emit: pour,
        life: [0.38, 0.59], dir, spread: 0.62, speed: [0.22 * spread, 1.25 * spread], drag: 1.6,
        gravity: fall * 0.54, size: [haze * 0.53, haze], aspect: [1, 1.45],
        sizeOver: keys([0, 0.12], [0.38, 0.82], [0.64, 1.08], [1, 0]),
        alpha: flat ? 0.5 : 0.57, alphaOver: keys([0, 0.4], [0.26, 1], [0.6, 0.85], [1, 0]),
        color: ['core', 'primary', 'accent', 'secondary'], glow: 0,
      });
      fx.sprites({
        name: 'powder', sprite: 'mote', count: amount * (side > 0 ? 0.62 : 0.38) * n,
        emit: pour, life: [0.34, 0.55], dir, spread: 0.85, speed: [spread * 0.06, spread],
        gravity: fall, drag: 0.82, size: [fine * 0.52, fine * 1.18],
        sizeOver: keys([0, 0.46], [0.12, 0.85], [0.66, 1], [0.83, 0.74], [1, 0]),
        color: ['core', 'primary', 'secondary', 'secondary', 'accent'], glow: 0,
      });
    }
    fx.sprites({
      name: 'crumbs', sprite: 'shard', at: 0.016, count: crumbs * n, emit: pour * 0.86,
      life: [0.36, 0.49], dir: 0, spread: Math.PI * 2, speed: [spread * 0.2, spread * 0.69],
      gravity: fall * 1.28, size: [fine * 0.89, fine * 1.58], aspect: [1, 1.35],
      sizeOver: keys([0, 0.7], [0.12, 1], [0.6, 0.88], [1, 0]),
      color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.sound('hit', { volume: 0.09 });
  },
  reduced(fx) {
    const { amount, grain, spread, fall, pour, bloom, crumbs } = fx.p;
    const size = grain * (fx.look.solid > 0 ? 0.81 : 1.52);
    fx.sprites({
      name: 'tufts', sprite: 'puff', count: 22 * fx.intensity, emit: pour, life: 0.55,
      dir: 0, spread: Math.PI * 2, speed: [spread * 0.35, spread * 0.96], gravity: fall * 0.34, size: [bloom * 0.64, bloom * 1.18],
      sizeOver: keys([0, 0.2], [0.5, 1], [1, 0]), alpha: 0.62, color: ['primary', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'powder', sprite: 'mote', count: amount * fx.intensity, emit: pour, life: [0.37, 0.56],
      speed: [0, spread * 0.64], gravity: fall * 0.42, size: [size * 0.5, size],
      sizeOver: keys([0, 0.6], [0.26, 1], [1, 0]), color: ['core', 'primary', 'accent'], glow: 0,
    });
    fx.sprites({
      name: 'crumbs', sprite: 'shard', count: crumbs * fx.intensity, emit: pour, life: 0.48,
      speed: [0, spread * 0.5], gravity: fall * 0.6, size: [size, size * 1.3],
      sizeOver: keys([0, 1], [0.4, 0.9], [1, 0]), color: ['accent', 'secondary'], glow: 0,
    });
    fx.sound('hit', { volume: 0.09 });
  },
});
