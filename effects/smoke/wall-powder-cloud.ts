import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { powderBrick, powderPrint, powderRoll } from '../../shapes/wall-powder-cloud.ts';

export default defineEffect({
  id: 'smoke.wall-powder-cloud',
  title: 'Wall powder cloud',
  category: 'smoke',
  use: 'Place at the contact point when dry pigment hits a wall and settles into the brickwork.',
  find: {
    en: ['blue powder cloud on wall', 'chalk dust impact', 'dry pigment splatter on bricks', 'powder burst against masonry'],
    zh: ['墙上蓝色粉尘云', '粉笔灰撞墙', '颜料粉飞溅', '砖墙粉尘'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.25,
  extent: 2.1,
  extentMax: 2.85,
  kind: 'vapour',
  objects: ['wall'],
  params: {
    radius: { default: 1, min: 0.7, max: 1.24, about: 'Radius of the powder stain across the wall.' },
    courses: { default: 6, min: 4, max: 9, about: 'Number of brick courses across the contact patch.' },
    count: { default: 21, min: 10, max: 36, about: 'Number of rolling powder tufts.' },
    speed: { default: 6.2, min: 4, max: 8, about: 'How quickly the cloud fans out across the surface.' },
    tuftSize: { default: 0.28, min: 0.19, max: 0.4, about: 'Size of each cloud tuft before it breaks up.' },
    grit: { default: 44, min: 20, max: 80, about: 'Number of loose grains thrown past the cloud.' },
    linger: { default: 1, min: 0.65, max: 1.15, about: 'How long the dry print remains after contact.' },
  },
  variants: {
    chalk: {
      about: 'A quick tap leaves a small chalk print and a few grains.',
      scale: 0.72, speed: 1.4, params: { radius: 0.72, count: 11, grit: 21, tuftSize: 0.2 },
    },
    dustStorm: {
      about: 'A heavy coat of pigment tumbles out in large, slow folds.',
      speed: 0.72, params: { count: 34, speed: 4.6, tuftSize: 0.39, radius: 1.2 },
    },
    spatter: {
      about: 'A thin spray of coarse powder scatters directly over the scene.',
      parts: { wall: { off: true } }, params: { grit: 78, speed: 7.9, count: 12, linger: 0.7 },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const { radius, courses, count, speed, tuftSize, grit, linger } = fx.p;
    const wallSize = 1.85 * k;
    const print = 1.35 * radius * k;
    const rows = Math.round(courses);
    fx.shape(powderBrick, {
      name: 'wall', dur: 1.01 * linger, size: wallSize, color: 'secondary', color2: 'primary',
      p: { rows, reach: keys([0, 0.45], [0.1, 0.92], [0.7, 0.9], [1, -0.1]) },
    });
    fx.shape(powderPrint, {
      name: 'stain', dur: linger, size: print, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { rows: rows * print / wallSize, reach: keys([0, 0.18], [0.11, 0.72], [0.68, 0.68], [1, -0.35]) },
    });
    fx.shape(powderRoll, {
      name: 'billow', dur: 0.78, size: (0.98 + speed * 0.154) * k,
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { front: ramp(0.08, 0.68, ease.outCubic) },
    });
    fx.sprites({
      name: 'cloud', sprite: 'puff', count: count * fx.intensity, at: 0.025, emit: 0.09,
      life: [0.45, 0.87], speed: [speed * 0.47, speed], drag: 4.5, gravity: 1.9,
      size: [tuftSize * 0.62, tuftSize], sizeOver: ramp(0.56, 1.48, ease.outCubic),
      alphaOver: fall(0.23, ease.out), color: ['accent', 'primary', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'grains', sprite: 'mote', count: grit * fx.intensity, emit: 0.05,
      life: [0.36, 0.74], speed: [speed * 0.65, speed * 1.52], drag: 5.6, gravity: 6.4,
      size: [0.034, 0.083], sizeOver: fall(0.42), color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'fallout', sprite: 'mote', count: grit * 0.5 * fx.intensity, at: 0.13, emit: 0.16,
      from: { shape: 'disc', r: radius * 0.78 * k }, life: [0.4, 0.84], speed: [0.12, 0.72],
      drag: 2.8, gravity: 5.1, size: [0.032, 0.062], sizeOver: fall(0.38), color: ['accent', 'primary'], glow: 0,
    });
    fx.feel({ shake: 0.055 });
    fx.sound('pop');
    fx.sound('whoosh', { at: 0.025 });
  },
});
