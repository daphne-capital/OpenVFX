import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { switchArc } from '../../shapes/switch-arc.ts';

export default defineEffect({
  id: 'tech.power-down-sparks',
  title: 'Power-down sparks',
  category: 'tech',
  use: 'Place over a disabled device or depleted shield as its power light drains and the last sparks fall away.',
  find: {
    en: ['cyan power down sparks', 'shutdown sparks', 'power off', 'depleted shield', 'electrical power loss', 'dying circuit', 'generator offline'],
    zh: ['青色断电火花', '关机火花', '电力耗尽', '断电', '护盾耗尽', '电路熄灭'],
  },
  events: ['shield.break'],
  timing: 'once',
  duration: 0.94,
  extent: 2.15,
  extentMax: 3.1,
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    radius: { default: 0.91, min: 0.62, max: 1.18, about: 'Size of the draining power symbol.' },
    thickness: { default: 0.17, min: 0.12, max: 0.23, about: 'Thickness of the luminous switch contacts.' },
    cutoff: { default: 0.39, min: 0.29, max: 0.48, about: 'Seconds before the power loop goes dark.' },
    count: { default: 24, min: 10, max: 42, about: 'Number of sparks released by the initial short.' },
    speed: { default: 6.8, min: 4.5, max: 8.5, about: 'Launch speed of the longest electrical streaks.' },
    gauge: { default: 0.067, min: 0.048, max: 0.09, about: 'Half-width of the sparks and residual embers.' },
    spread: { default: 1.86, min: 0.85, max: 2.65, about: 'Angular spread of the two sprays escaping sideways.' },
    drop: { default: 9, min: 4, max: 13, about: 'Gravity pulling the cooling sparks down.' },
  },
  variants: {
    cyan: { about: 'A cold cyan shutdown with long bright sparks for an electronic device.', colors: ['#14edff', '#197dff', '#92ffff', '#edffff'], params: { speed: 8, spread: 1.48, count: 32 } },
    brownout: { about: 'A slow amber sputter as a nearly empty battery dies.', colors: ['#ffae32', '#e45125', '#ffe67b'], speed: 0.78, params: { count: 12, speed: 4.6, cutoff: 0.47, drop: 12 } },
    breaker: { about: 'A heavy violet spray for a sudden circuit breaker trip.', colors: ['#aa72ff', '#6846e8', '#ff91dc'], params: { gauge: 0.086, count: 39, spread: 1.55, cutoff: 0.3, thickness: 0.22 } },
  },
  build(fx) {
    const { radius, thickness, cutoff, count, speed, gauge, spread, drop } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const width = gauge * (flat ? 0.94 : 1.22);
    const drain = keys([0, 1], [0.34, 0.98], [0.65, 0.76], [0.88, 0.38], [1, 0]);
    fx.shape(switchArc, {
      name: 'switch', dur: cutoff, size: u => radius * k * drain(u),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.65,
      p: {
        opening: keys([0, 0.59], [0.26, 0.62], [0.74, 2.41], [1, 3.14]),
        pin: ramp(1, 0, ease.out), width: thickness, bloom: flat ? 0 : 0.42,
      },
    });

    // Each contact throws a fan sideways, then a weaker spit as the field collapses.
    for (const side of [-1, 1]) {
      const angle = side === 1 ? 0 : Math.PI;
      const lag = side === 1 ? 0 : cutoff * 0.13;
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: 0.025 + lag, emit: cutoff * 0.34,
        count: count * fx.intensity * 0.5, life: [0.27, 0.51],
        dir: angle + side * 0.28, spread, speed: [speed * 0.49 * k, speed * k], drag: 3.2, gravity: drop,
        size: [width * 0.74, width * 1.25], aspect: [2.4, 4.4],
        sizeOver: keys([0, 0.42], [0.24, 1], [0.57, 0.82], [1, 0]),
        color: ['core', 'primary', 'secondary'], glow: 0.88,
      });
      fx.sprites({
        name: 'spatter', sprite: 'spark', at: cutoff * 0.64, emit: 0.095,
        count: count * fx.intensity * 0.23, life: [0.19, 0.39],
        dir: angle - side * 0.38, spread: spread * 0.85, speed: [speed * 0.22 * k, speed * 0.6 * k], drag: 4.4, gravity: drop,
        size: [width * 0.7, width], aspect: [1.5, 2.9], sizeOver: fall(0.4),
        color: ['primary', 'accent', 'secondary'], glow: 0.72,
      });
    }
    fx.sprites({
      name: 'cinders', sprite: 'spark', at: cutoff * 0.46, emit: 0.18,
      count: count * fx.intensity * 0.72, life: [0.32, 0.52], speed: [speed * 0.19 * k, speed * 0.62 * k],
      drag: 3.7, gravity: drop * 1.18, size: [width * 0.74, width * 1.28], aspect: [1.3, 2.5],
      sizeOver: keys([0, 0.55], [0.27, 1], [0.68, 0.72], [1, 0]),
      color: ['accent', 'accent', 'secondary'], glow: 0.65,
    });
    fx.feel({ shake: 0.07 });
    fx.sound('zap');
    fx.sound('hit', { at: cutoff * 0.72, pitch: 0.65, volume: 0.27 });
  },
});
