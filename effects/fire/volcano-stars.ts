import { defineEffect, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'fire.volcano-stars',
  title: 'Volcano star sparks',
  category: 'fire',
  use: 'Place at the mouth of a volcanic vent to throw a fan of sparkling lava high above the rim in a single eruption.',
  find: {
    en: ['volcano sparks arcing like stars', 'volcanic star fountain', 'glittering lava spray', 'molten cinders falling in arcs', 'eruption sparks'],
    zh: ['火山喷发星火', '弧形飞溅的岩浆', '火山口火星如繁星', '熔岩火花雨'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.68,
  elemental: true,
  kind: 'spray',
  objects: [],
  center: [0, 1.32],
  extent: 2.95,
  extentMax: 3.95,
  params: {
    count: { default: 9, min: 5, max: 13, about: 'Number of distinct star paths in the fountain.' },
    height: { default: 3.35, min: 2.1, max: 4.1, about: 'Height of the tallest arc above the vent.' },
    spread: { default: 2.65, min: 1.25, max: 3.6, about: 'Sideways reach of the falling stars.' },
    radius: { default: 0.17, min: 0.11, max: 0.23, about: 'Size of the bright star at each crest.' },
    trail: { default: 0.19, min: 0.09, max: 0.27, about: 'Seconds of molten beads behind each star.' },
    vent: { default: 0.68, min: 0.42, max: 0.94, about: 'Width of the initial tongue of molten fire.' },
    grit: { default: 36, min: 12, max: 64, about: 'Amount of fine spatter in the lower spray.' },
  },
  variants: {
    geyser: { about: 'A tight, tall jet for a pressurised fissure.', params: { spread: 1.3, height: 4, count: 7, trail: 0.26 }, speed: 1.15 },
    caldera: { about: 'A broad, low spray of heavy stars for a wide crater.', params: { spread: 3.55, height: 2.2, radius: 0.22, grit: 60 }, speed: 0.85 },
    stardust: { about: 'A dense shower of small gold stars with almost no ground spray.', colors: ['#ffb321', '#e43e17', '#fff897'], params: { count: 13, radius: 0.12, trail: 0.12 }, parts: { spatter: { off: true } } },
  },
  build(fx) {
    const { count, height, spread, radius, trail, vent, grit } = fx.p as Record<'count' | 'height' | 'spread' | 'radius' | 'trail' | 'vent' | 'grit', number>;
    const n = Math.round(count);
    fx.shape(ring, {
      name: 'vent', space: 'ground', dur: 0.68, size: vent * 1.46 * Math.sqrt(fx.intensity),
      color: 'secondary', color2: 'accent', glow: 0.55,
      p: {
        radius: keys([0, 0.18], [0.2, 0.48], [0.55, 0.64], [1, 0.77]),
        width: keys([0, 0.15], [0.2, 0.37], [0.46, 0.24], [1, 0]),
      },
    });
    fx.sprites({
      name: 'vent', sprite: 'spark', count: 22 * fx.intensity, emit: 0.38,
      from: { shape: 'disc', r: vent * 0.22 }, dir: Math.PI / 2, spread: 0.42,
      speed: [1.6, 4.2], gravity: 10, life: [0.18, 0.36],
      size: [vent * 0.13, vent * 0.3], aspect: [1.4, 2.4], sizeOver: u => 1 - u * u,
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.67,
    });
    fx.sprites({
      name: 'spatter', sprite: 'spark', count: grit * fx.intensity, emit: 0.32,
      from: { shape: 'disc', r: vent * 0.16 }, dir: Math.PI / 2, spread: 0.85,
      life: [0.34, 0.64], speed: [4.4, 8.2], gravity: 15, size: [0.043, 0.085],
      velocityStretch: { amount: 0.45, max: 3.4 }, sizeOver: u => 1 - u * u,
      color: ['accent', 'primary', 'secondary'], glow: 0.76,
    });
    fx.sprites({
      name: 'spatter', sprite: 'spark', at: 0.24, count: grit * 0.58 * fx.intensity, emit: 0.32,
      dir: Math.PI / 2, spread: 0.9, speed: [3.8, 7.1], gravity: 14, life: [0.42, 0.7],
      size: [0.05, 0.085], velocityStretch: 0.28, sizeOver: u => 1 - u * u, alphaOver: u => 1 - u ** 3,
      color: ['core', 'primary', 'primary', 'secondary'], glow: 0.6,
    });
    // Launch successive beads along the same ballistic path, rather than painting a fixed arc.
    for (let i = 0; i < n; i++) {
      const side = (2 * i / (n - 1) - 1) + fx.rand.range(-0.055, 0.055);
      const apex = height * (1 - 0.4 * side * side) * fx.rand.range(0.77, 1.04);
      const life = 1.18 * Math.sqrt(apex / height);
      const vx = side * spread / life;
      const vy = 4 * apex / life;
      const at = 0.025 + fx.rand.range(0, 0.19);
      const size = radius * fx.rand.range(0.8, 1.18);
      const flight = {
        dir: Math.atan2(vy, vx), spread: 0, speed: Math.hypot(vx, vy), gravity: 2 * vy / life,
        count: fx.intensity, life, alphaOver: keys([0, 0.78], [0.25, 1], [0.78, 1], [1, 0]),
      };
      for (let j = 5; j >= 1; j--) {
        fx.sprites({
          ...flight, name: 'tails', sprite: 'spark', at: at + j * trail / 5,
          size: size * (0.65 - 0.078 * j), velocityStretch: { amount: 0.53, max: 3.5 },
          sizeOver: keys([0, 0.6], [0.22, 1], [0.74, 0.94], [0.96, 0]),
          color: j > 2 ? 'secondary' : 'primary', glow: 0.68,
        });
      }
      fx.sprites({
        ...flight, name: 'stars', sprite: 'flare', at, size, rot: fx.rand.range(-0.3, 0.3),
        sizeOver: keys([0, 0.28], [0.3, 0.85], [0.49, 1.62], [0.61, 1.08], [0.8, 0.93], [1, 0]),
        color: ['primary', 'accent', 'core', 'accent', 'secondary'], glow: 0.95,
      });
    }
    fx.feel({ shake: 0.13 });
    fx.sound('hit', { volume: 0.7 });
  },
});
