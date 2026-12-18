import { defineEffect, ease, keys } from '../../core/index.ts';
import { fruitStone } from '../../shapes/fruit-stone.ts';

export default defineEffect({
  id: 'nature.fruit-stone-split',
  title: 'Fruit stone splitting chips',
  category: 'nature',
  use: 'Play at the centre of a crushed peach or apricot pit to scatter woody chips and reveal its kernel.',
  find: {
    en: ['fruit stone splitting chips', 'peach pit cracking open', 'apricot stone split', 'kernel popping out', 'fruit pit shell splinters'],
    zh: ['果核裂开飞出碎屑', '桃核开裂', '杏核破碎', '果仁弹出', '果壳碎片飞溅'],
  },
  events: ['hit.heavy'],
  kind: 'debris',
  objects: ['pit', 'kernel'],
  timing: 'once', duration: 0.94, extent: 2.15, extentMax: 3.05,
  params: {
    radius: { default: 0.94, min: 0.64, max: 1.15, about: 'Size of the stone and its seed before the split.' },
    breadth: { default: 0.64, min: 0.48, max: 0.79, about: 'Width of the grooved husk relative to its height.' },
    opening: { default: 0.79, min: 0.52, max: 0.97, about: 'Distance the two halves snap apart.' },
    kernelSize: { default: 0.54, min: 0.38, max: 0.68, about: 'Size of the almond exposed by the break.' },
    count: { default: 22, min: 8, max: 40, about: 'Number of large shell splinters tossed from the seam.' },
    chipSize: { default: 0.115, min: 0.065, max: 0.16, about: 'Width of the flying chips and the finer crumbs.' },
    speed: { default: 5.3, min: 3.1, max: 6.1, about: 'Launch speed of chips as the shell gives way.' },
    spread: { default: 1.85, min: 1.1, max: 2.7, about: 'Angle of each fan of splinters in radians.' },
  },
  variants: {
    peach: { about: 'A thick russet peach pit throws a shower of coarse flakes.', colors: ['#cb773b', '#60291d', '#ffbf67', '#fff1ba'], params: { breadth: 0.76, count: 32, chipSize: 0.11 } },
    plum: { about: 'A narrow plum stone breaks quickly into a few long chips.', colors: ['#aa6841', '#502333', '#f7ac7a', '#ffe3c1'], speed: 1.22, params: { breadth: 0.49, count: 10, spread: 1.25, opening: 0.64 } },
    apricot: { about: 'A small honey-coloured pit parts gently around a large pale kernel.', colors: ['#ecaa49', '#97432a', '#ffe3a0', '#fff7dc'], scale: 0.8, params: { speed: 3.25, kernelSize: 0.67, chipSize: 0.07, opening: 0.94 } },
  },
  build(fx) {
    const { radius, breadth, opening, kernelSize, count, chipSize, speed, spread } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const split = (u: number) => ease.outCubic(Math.min(1, Math.max(0, (u - 0.18) / 0.54)));
    const pinch = keys([0, 0.88], [0.1, 1.03], [0.18, 0.97], [0.32, 1], [1, 1]);
    const seed = keys([0, 0], [0.22, 1.08], [0.44, 0.94], [0.62, 1], [0.8, 0.72], [1, 0]);
    fx.shape(fruitStone, {
      name: 'kernel', at: 0.13, dur: 0.75,
      size: u => r * kernelSize * seed(u), rot: u => 0.35 - 0.76 * u,
      color: 'accent', color2: 'primary', color3: 'core', p: { kernel: 1 },
    });
    fx.shape(fruitStone, {
      name: 'pit', dur: 0.76, size: u => 1.92 * r * pinch(u),
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { breadth, opening: u => opening * split(u), tilt: u => 0.73 * split(u) * u,
        shrink: keys([0, 1], [0.53, 1], [0.82, 0.59], [1, 0]) },
    });
    const chip = chipSize / Math.sqrt(fx.look.chunk);
    for (const sign of [-1, 1]) {
      const dir = sign > 0 ? 0.54 : Math.PI - 0.54;
      fx.sprites({
        name: 'chips', sprite: 'shard', at: 0.14, emit: 0.07, count: count * 0.5 * fx.intensity,
        from: { shape: 'disc', r: 0.34 * r }, dir, spread, speed: [speed * 0.72, speed],
        gravity: 8, drag: 1.25, life: [0.38, 0.68], rot: [-3, 3], spin: [-14, 14],
        size: [chip *0.72, chip *1.2], aspect: [1.15, 2.35],
        color: ['primary', 'accent', 'secondary'], sizeOver: keys([0, 0.32], [0.22, 1], [0.64, 0.95], [1, 0]),
      });
      fx.sprites({
        name: 'crumbs', sprite: 'mote', at: 0.17, emit: 0.1, count: count * 0.72 * fx.intensity,
        from: { shape: 'disc', r: 0.4 * r }, dir, spread: spread * 1.4, speed: [speed * 0.5, speed * 1.35],
        gravity: 5, drag: 3.1, life: [0.23, 0.52], size: [chip *0.29, chip *0.68],
        sizeOver: u => 1 - u * u, color: ['core', 'accent', 'primary'],
      });
    }
    fx.sound('hit', { at: 0.14 });
  },
});
