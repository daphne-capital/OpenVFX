import { defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'earth.split-dust-plume',
  title: 'Splitting white dust plume',
  category: 'earth',
  use: 'Place at a strike on chalk or dry powder to send one white column up and peel it into two banks of dust.',
  find: {
    en: ['white dust plume splitting', 'forked chalk cloud', 'powder puff splitting in two', 'dust column parting', 'twin rolling dust clouds'],
    zh: ['白色尘柱分叉', '粉尘一分为二', '白垩粉扬起', '向两侧翻卷的尘雾'],
  },
  events: ['land', 'hit.heavy'],
  timing: 'once', duration: 1.55,
  center: [0, 1.12], extent: 2.45, extentMax: 3.25,
  kind: 'vapour', objects: [],
  params: {
    height: { default: 2.1, min: 1.45, max: 2.7, about: 'Height reached by the leading curls of powder.' },
    spread: { default: 1.48, min: 1, max: 2, about: 'How far each half rolls away from the column.' },
    radius: { default: 0.88, min: 0.61, max: 1.12, about: 'Size of the billows making up the two banks.' },
    split: { default: 0.21, min: 0.12, max: 0.34, about: 'Seconds the plume rises before it divides.' },
    linger: { default: 1, min: 0.7, max: 1.12, about: 'Time the rolling powder hangs in the air after the split.' },
    count: { default: 24, min: 9, max: 42, about: 'Number of loose grains thrown out on each side.' },
    grainSize: { default: 0.045, min: 0.026, max: 0.07, about: 'Width of the scattered chalk grains.' },
  },
  variants: {
    limestone: { about: 'A low wide bank with coarse chips for a heavy quarry impact.',
      params: { height: 1.5, spread: 2, radius: 1.08, grainSize: 0.068, count: 38 }, colors: ['#e4d7be', '#826e62', '#fff4dc'] },
    flour: { about: 'A slow, tightly forked cloud of fine flour for a spill.',
      speed: 0.76, params: { spread: 1.07, height: 2.6, split: 0.32, count: 12, grainSize: 0.03, linger: 1.12 } },
    quickStep: { about: 'Two small fast wisps for a foot striking a dusty path.',
      scale: 0.56, speed: 1.45, params: { split: 0.12, radius: 0.66, count: 14, linger: 0.74 } },
  },
  build(fx) {
    const { height, spread, radius, split, linger, count, grainSize } = fx.p as Record<
      'height' | 'spread' | 'radius' | 'split' | 'linger' | 'count' | 'grainSize', number>;
    const k = Math.sqrt(fx.intensity);
    const lean = fx.rand.range(-0.09, 0.09);
    const fork = height * 0.42;
    const size = radius * k;
    const flat = fx.look.solid > 0;
    const swell = keys([0, 0.45], [0.22, 0.86], [0.59, 1.09], [0.8, 1.12], [1, 0]);

    // A single head rises to the fork. Smaller, later rolls leave a tapered stem behind it.
    for (let i = 0; i < 4; i++) {
      const start = split * i * 0.23;
      const dur = split + 0.49 * linger;
      const tip = (1 - i * 0.22) * fork;
      const turn = fx.rand.range(-0.5, 0.5);
      fx.shape(billow, {
        name: 'column', at: start, dur, material: 'steam',
        pos: u => [lean * u + turn * 0.12 * u, tip * ease.out(Math.min(1, u * dur / split)) + 0.24 * u],
        rot: u => turn * (1 + u), size: u => size * (0.84 - i * 0.11) * swell(u),
        color: 'core', color2: 'accent', color3: 'primary',
        p: { age: u => u * 0.93, light: u => 0.8 * (1 - u) }, alpha: fall(0.48),
      });
    }

    for (const side of [-1, 1]) {
      const reach = spread * fx.rand.range(0.93, 1.04);
      const lift = (height - fork) * fx.rand.range(0.89, 1.08);
      // Each following roll starts at the same fork but travels a shorter arc.
      for (let i = 0; i < 5; i++) {
        const travel = 1 - 0.165 * i;
        const roll = fx.rand.range(0.72, 1.3);
        const width = size * (1.1 - i * 0.14) * fx.rand.range(0.92, 1.07);
        const drift = fx.rand.range(-0.13, 0.13);
        fx.shape(billow, {
          name: i === 0 ? 'crowns' : 'curls', at: split + i * 0.038, dur: linger * (1 - i * 0.105),
          material: 'steam', color: 'core', color2: i % 2 ? 'secondary' : 'accent', color3: i % 2 ? 'secondary' : 'primary',
          pos: u => [lean + side * reach * travel * ease.out(u),
            fork + lift * travel * ease.outCubic(u) + drift * u - 0.14 * Math.sin(u * Math.PI * 2)],
          rot: u => -side * roll * u, size: u => width * swell(u),
          p: { age: u => 0.88 * u, light: u => 0.5 * (1 - u) }, alpha: fade(0.09, 0.5),
        });
      }
      fx.sprites({
        name: 'grains', at: split * 0.88, emit: 0.18, count: count * fx.intensity,
        from: { shape: 'disc', at: [lean, fork * 0.88], r: 0.16 * size },
        sprite: 'mote', dir: Math.PI / 2 - side * 0.83, spread: 0.55,
        speed: [1.7 * spread, 3.4 * spread], gravity: 6.4, drag: 2.3, life: [0.42 * linger, 0.87 * linger],
        size: [grainSize * 0.65, grainSize * 1.4], sizeOver: fall(0.31), alphaOver: fade(0.05, 0.38),
        material: 'steam', color: ['secondary', 'primary', 'accent', 'core'], glow: 0,
      });
      fx.sprites({
        name: 'skirt', count: 11 * fx.intensity, emit: split * 0.8, sprite: 'puff',
        dir: side > 0 ? 0.2 : Math.PI - 0.2, spread: 0.21, speed: [0.65 * spread, 2.8 * spread],
        gravity: -0.5, drag: 3.6, life: [0.38, 0.71], rot: [-1, 1],
        size: [radius * 0.1, radius * 0.26], sizeOver: swell, alpha: flat ? 0.62 : 0.5, alphaOver: fade(0.1, 0.6),
        material: 'steam', color: ['primary', 'accent', 'core'], glow: 0,
      });
    }
    fx.sound('hit', { volume: 0.25, pitch: 0.78 });
    fx.sound('whoosh', { at: split, volume: 0.34, pitch: 0.86 });
  },
});
