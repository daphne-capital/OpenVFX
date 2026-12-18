import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { crayonPiece } from '../../shapes/crayon-snap.ts';

export default defineEffect({
  id: 'impact.crayon-snap',
  title: 'Crayon snap',
  category: 'impact',
  use: 'Place at the fracture when a wax crayon snaps and releases a pale puff of pigment.',
  find: {
    en: ['breaking crayon pale dust puff', 'snap a wax crayon', 'pastel stick breaks', 'powdered pigment', 'wax crumbs'],
    zh: ['蜡笔折断', '淡色粉尘', '粉彩笔断裂', '蜡屑飞散'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.82,
  extent: 1.85,
  extentMax: 2.4,
  kind: 'debris',
  objects: ['crayon'],
  params: {
    length: { default: 1.9, min: 1.25, max: 2.45, about: 'Length of the unbroken crayon.' },
    thickness: { default: 0.36, min: 0.24, max: 0.52, about: 'Diameter of the paper sleeve.' },
    split: { default: 0.55, min: 0.28, max: 0.85, about: 'How far each half recoils from the break.' },
    count: { default: 12, min: 6, max: 22, about: 'Number of pale billows at the fracture.' },
    radius: { default: 0.32, min: 0.19, max: 0.45, about: 'Radius of the largest dust clumps.' },
    speed: { default: 4.6, min: 2.7, max: 6.2, about: 'Initial speed of the spreading powder.' },
    chips: { default: 13, min: 5, max: 23, about: 'Number of broken wax flakes.' },
  },
  variants: {
    chalk: {
      about: 'A short chalk stick releases a dense cloud of pale blue powder.',
      colors: ['#9bc7df', '#527596', '#d8edff'], params: { length: 1.4, count: 21, radius: 0.42, chips: 6 },
    },
    chalkOnWood: {
      about: 'A pale chalk puff lifts off wood with a few honey-brown flecks.',
      colors: ['#e2dfd9', '#bab6af', '#f6f5f1'], speed: 0.86, scale: 1.35,
      params: { count: 17, radius: 0.4, speed: 3.5, chips: 7 },
      parts: {
        crayon: { off: true }, powder: { stretch: [1.22, 0.9] },
        chips: { colors: ['#ac7043', '#895534', '#ca9053'], stretch: [1.25, 0.62] },
        grains: { size: 0.72 },
      },
    },
    stub: {
      about: 'A worn red stub splits into coarse wax crumbs with very little dust.',
      colors: ['#fc5048', '#97214d', '#ffb363'], params: { length: 1.25, thickness: 0.45, count: 6, radius: 0.2, chips: 23 },
    },
    pastel: {
      about: 'A long lilac pastel breaks slowly with a wide spray of pigment.',
      colors: ['#c689ff', '#6544b4', '#ffbddd'], speed: 0.74, params: { length: 2.4, speed: 6, split: 0.8 },
    },
  },
  build(fx) {
    const { length, thickness, split, count, radius, speed, chips } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const puff = radius * k * (1.5 - 0.62 * fx.look.solid) / fx.look.chunk;
    const launch = speed * k;
    fx.sprites({
      name: 'powder', sprite: 'puff', at: 0.045, emit: 0.07, count: count * fx.intensity,
      life: [0.4, 0.62], speed: [launch * 0.12, launch], drag: 5.2, gravity: -1.5,
      size: [puff * 0.55, puff], sizeOver: keys([0, 0.22], [0.28, 1], [0.72, 1.24], [1, 0.75]),
      alphaOver: fall(0.28, ease.out), alpha: 0.95, color: ['core', 'core', 'primary'], glow: 0,
    });
    // Leave the first drawing intact. The two halves hinge away from the matching teeth.
    const recoil = (u: number) => ease.outCubic(Math.min(1, Math.max(0, (u - 0.08) * 1.6)));
    const width = length / 3.23;
    const shrink = fall(0.58);
    for (const side of [-1, 1]) {
      fx.shape(crayonPiece, {
        name: 'crayon', dur: 0.55, p: { side, open: u => Math.min(1, recoil(u) * 6) },
        pos: u => [side * (width * 0.78 + split * recoil(u)), 0],
        rot: u => -side * recoil(u) * split * (side > 0 ? 1.25 : 0.9),
        size: [u => width * shrink(u), u => thickness * 0.65 * shrink(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      });
    }
    fx.sprites({
      name: 'chips', sprite: 'shard', at: 0.05, count: chips * fx.intensity, life: [0.28, 0.54],
      speed: [2.2 * k, 4.3 * k], dir: Math.PI * 0.5, spread: 4.4, gravity: 9, drag: 2.5,
      size: [0.058, 0.115], sizeOver: fall(0.48), aspect: [1, 1.65], spin: [-12, 12],
      color: ['accent', 'accent', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'grains', sprite: 'mote', at: 0.06, emit: 0.045, count: 2 * count * fx.intensity,
      life: [0.35, 0.61], speed: [launch * 0.65, launch * 1.48], drag: 5, gravity: 2.6,
      size: [0.036, 0.077], sizeOver: fall(0.36), alphaOver: fall(0.68), color: ['core', 'primary'], glow: 0,
    });
    fx.feel({ at: 0.05, shake: 0.035, hitstop: 18 });
    fx.sound('hit', { at: 0.05, pitch: 1.65, volume: 0.48 });
  },
});
