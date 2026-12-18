import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'light.flying-gold-streak-flecks',
  title: 'Flying gold streak flecks',
  category: 'light',
  use: 'Aim from a reward pickup toward the collector to send a spray of gold leaf racing past in short bright streaks.',
  find: {
    en: ['flying gold streak flecks', 'gold leaf speed trails', 'spray of golden slivers', 'gilded sparks flying sideways', 'gold dust dash'],
    zh: ['金色碎光飞掠', '飞散的金箔', '金色粒子拖尾', '金粉划过', '金色流光碎片'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 0.86,
  center: [1.55, 0],
  extent: 2.18,
  extentMax: 3.45,
  kind: 'spray',
  objects: [],
  params: {
    count: { default: 22, min: 12, max: 38, about: 'Number of loose gold flakes in the slipstream.' },
    speed: { default: 8.4, min: 6.5, max: 10.5, about: 'Launch speed of the foremost streaks in units per second.' },
    spread: { default: 0.5, min: 0.2, max: 0.78, about: 'Opening angle of the fan on either side of its aim.' },
    size: { default: 0.077, min: 0.052, max: 0.105, about: 'Width scale of the gold leaf and its glints.' },
    streak: { default: 0.74, min: 0.35, max: 1.14, about: 'Length of the tapered wakes at full speed.' },
    stagger: { default: 0.14, min: 0.05, max: 0.21, about: 'Seconds between the first and last flecks breaking free.' },
    drop: { default: 2.8, min: 0.6, max: 5, about: 'Downward acceleration of the loose flakes as they lose speed.' },
  },
  variants: {
    needle: { about: 'A tight line of long glints for a fast currency transfer.', params: { spread: 0.29, size: 0.09, streak: 1.1, stagger: 0.06 }, speed: 1.3 },
    confetti: { about: 'Wide, tumbling gold chips that hang in the air for a prize reveal.', params: { spread: 0.77, count: 36, size: 0.1, streak: 0.38, drop: 4.8 }, speed: 0.78 },
    silver: { about: 'A sparse shower of silver foil for a smaller reward.', colors: ['#b7d8fa', '#799cc6', '#e7faff'], params: { count: 13, speed: 7.5, size: 0.098, stagger: 0.2, spread: 0.65 }, speed: 0.87 },
  },
  build(fx) {
    const { count, speed, spread, size, streak, stagger, drop } = fx.p;
    const weight = size * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const wake = fx.recoloured('streaks');
    // Each foil edge draws a pointed wake that contracts back into its leading tip.
    const lanes = Math.max(3, Math.round(7 * fx.intensity));
    for (let i = 0; i < lanes; i++) {
      const lane = (i + fx.rand.range(0.12, 0.88)) / lanes;
      const offset = (2 * lane - 1) * spread * 0.86;
      const angle = (2 * lane - 1) * spread;
      const reach = speed * fx.rand.range(0.29, 0.4);
      const length = streak * fx.rand.range(0.95, 1.62);
      const thickness = weight * fx.rand.range(1.6, 2.6) * (flat ? 1.45 : 1);
      const bend = spread * fx.rand.range(-0.26, 0.26);
      fx.ribbon({
        name: 'streaks', at: stagger * fx.rand.range(0, 1), dur: 0.41 + 0.14 * fx.rand.range(0, 1),
        path(s, u) {
          const tip = reach * u * (1.6 - 0.6 * u);
          const x = tip - (1 - s) * Math.min(tip, length * 4 * u * (1 - u));
          return [x * Math.cos(angle), offset + x * (Math.sin(angle) + bend * (1 - x / reach))];
        },
        width: keys([0, 0], [0.16, thickness], [0.64, thickness * 0.93], [1, 0]),
        taper: s => s < 0.75 ? Math.pow(s / 0.75, 0.72) : (1 - s) / 0.25,
        color: wake ? ['primary', 'secondary', 'secondary', 'accent', 'core'] : ['gold', 'gold', 'gold', 'core'],
        glow: flat ? 0 : 0.42,
      });
    }
    fx.sprites({
      name: 'foil', sprite: 'spark', count: count * fx.intensity, emit: stagger,
      life: [0.35, 0.59], dir: 0, spread: spread * 1.85, speed: [speed * 0.45, speed], drag: 2.15, gravity: drop,
      size: flat ? [weight * 0.64, weight * 1.03] : [weight * 0.78, weight * 1.34], aspect: [1.45, 3.2],
      sizeOver: keys([0, 0.24], [0.18, 1], [0.58, 0.86], [1, 0]),
      color: fx.recoloured('foil') ? ['primary', 'primary', 'secondary', 'accent'] : ['gold', 'gold', 'core', 'gold', 'gold'], glow: 0.35,
    });
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 0.07, count: count * 0.45 * fx.intensity, emit: stagger,
      life: [0.3, 0.53], dir: 0, spread: spread * 1.25, speed: [speed * 0.48, speed * 0.95], drag: 2.6, gravity: drop,
      size: [weight, weight * 1.85], sizeOver: keys([0, 0], [0.42, 0.4], [0.6, 1], [1, 0]),
      color: fx.recoloured('glints') ? 'accent' : ['gold', 'core', 'gold'], glow: 0.64,
    });
    fx.sound('coin');
  },
  reduced(fx) {
    const { count, size, spread, drop, streak } = fx.p;
    // Hold the fan in place; let the facets catch light instead of racing across the scene.
    for (let i = -2; i <= 2; i++) {
      const x = fx.rand.range(0.4, 1.3);
      const tilt = i * spread * 0.48;
      fx.ribbon({
        name: 'streaks', dur: 0.7,
        path: s => [x + s * streak * 1.35, tilt * (1.55 + s * streak)],
        width: keys([0, 0], [0.24, size * 3.6], [0.54, size * 3.1], [1, 0]),
        taper: s => Math.sin(s * Math.PI),
        color: fx.recoloured('streaks') ? ['secondary', 'primary', 'accent'] : ['gold', 'gold', 'core'],
      });
    }
    fx.sprites({
      name: 'foil', sprite: 'spark', count: count * fx.intensity, life: [0.45, 0.7],
      dir: 0, spread: spread * 1.6, speed: [1.6, 3.2], gravity: drop * 0.4, drag: 3,
      size: [size, size * 1.8], aspect: [1.4, 2.5], sizeOver: keys([0, 0], [0.32, 1], [1, 0]),
      color: fx.recoloured('foil') ? ['accent', 'primary', 'secondary'] : ['gold', 'gold', 'core', 'gold', 'gold'], glow: 0.25,
    });
    fx.sound('coin');
  },
});
