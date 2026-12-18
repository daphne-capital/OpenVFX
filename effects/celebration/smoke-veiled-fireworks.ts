import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { fireworkVeil } from '../../shapes/firework-veil.ts';

export default defineEffect({
  id: 'celebration.smoke-veiled-fireworks',
  title: 'Fireworks behind dark smoke',
  category: 'celebration',
  use: 'Place at the break of a festival shell to let its falling streaks disappear behind a dark bank of smoke.',
  find: {
    en: ['firework streaks vanishing behind dark', 'fireworks behind smoke', 'falling pyrotechnic trails', 'sky burst obscured by clouds'],
    zh: ['烟花光迹消失在暗处', '烟花被黑烟遮住', '烟火拖尾', '云层后的焰火'],
  },
  events: ['victory', 'level.complete'],
  timing: 'once',
  duration: 1.65,
  extent: 2.7,
  extentMax: 3.55,
  kind: 'spray',
  objects: [],
  params: {
    count: { default: 27, min: 15, max: 45, about: 'Number of long burning stars in the shell.' },
    radius: { default: 2.15, min: 1.55, max: 2.75, about: 'Reach of the burst and width of the smoke bank.' },
    length: { default: 5.8, min: 3, max: 8, about: 'Length of each streak relative to its thickness.' },
    weight: { default: 0.067, min: 0.05, max: 0.09, about: 'Half-width of the burning stars.' },
    life: { default: 1.17, min: 0.85, max: 1.36, about: 'Seconds until the longest trails burn out.' },
    smokeHeight: { default: 0.35, min: 0.22, max: 0.49, about: 'How far the smoke rises across the firework.' },
    billow: { default: 0.13, min: 0.05, max: 0.2, about: 'Depth of the rolling folds along the smoke rim.' },
  },
  variants: {
    willow: { about: 'Long golden streamers hang over low smoke for a slow finale.', colors: ['#ffb439', '#c94620', '#fff0a0'], params: { life: 1.36, length: 8, smokeHeight: 0.24 }, speed: 0.83 },
    crackle: { about: 'A compact shell breaks into short bright stars for a quick celebration.', params: { count: 45, radius: 1.6, length: 3.2, life: 0.9 }, speed: 1.22 },
    cloudbreak: { about: 'A few thick violet rays peek through high, churning smoke.', colors: ['#ac7aff', '#5939a3', '#61f2ff'], params: { smokeHeight: 0.49, billow: 0.19, count: 16, weight: 0.089 } },
  },
  build(fx) {
    const { count, radius, length, weight, life, smokeHeight, billow } = fx.p;
    const reach = radius * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    fx.sprites({
      name: 'break', sprite: 'flare', count: 1, life: 0.28, size: reach * 0.35,
      sizeOver: keys([0, 0.24], [0.2, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
    });
    // Split each spoke into a fast star and a scatter of slower embers along its wake.
    const spokes = Math.ceil(count / 2);
    for (let i = 0; i < spokes; i++) {
      const dir = (i + 0.21) * 2 * Math.PI / spokes;
      const downward = Math.max(0, -Math.sin(dir));
      const burn = life * (1 - 0.67 * Math.sqrt(downward));
      const speed = reach * (2.45 + 0.25 * Math.sin(i * 4.1)) * (1 - 0.48 * downward);
      const color = i % 3 === 0 ? 'accent' : i % 3 === 1 ? 'primary' : 'secondary';
      fx.sprites({
        name: 'streaks', sprite: 'spark', count: Math.min(2, count - 2 * i) * fx.intensity, dir, spread: 2.3 / spokes,
        life: [burn * 0.74, burn], speed: [0.77 * speed, speed], drag: 2.25, gravity: 1.35 * reach,
        size: [0.82 * weight, 1.22 * weight], aspect: [length * 0.65, length * 1.2],
        sizeOver: keys([0, 0.18], [0.16, 1], [0.59, 0.78], [1, 0]),
        color: ['core', color, color, 'secondary'], glow: 0.88,
      });
      fx.sprites({
        name: 'cinders', sprite: 'mote', count: 6 * fx.intensity, dir, spread: 2.5 / spokes,
        life: [0.45 * burn, 0.95 * burn], speed: [speed * 0.37, speed * 0.89], drag: 2.6, gravity: 1.25 * reach,
        size: [weight * 0.72, weight * 1.25], sizeOver: keys([0, 0.1], [0.32, 1], [0.62, 0.82], [1, 0]),
        color: [color, 'accent', 'primary'], glow: 0.78,
      });
    }
    fx.shape(fireworkVeil, {
      name: 'smoke', dur: life + 0.13, size: 1.13 * reach,
      color: fx.recoloured('smoke') ? 'secondary' : 'dark', color2: 'primary', color3: 'accent',
      alpha: flat ? 1 : fall(0.78, ease.out), glow: 0,
      p: {
        height: smokeHeight, billow, light: keys([0, 0.45], [0.18, 1], [0.42, 0.74], [0.83, 0]),
        cover: keys([0, 0.38], [0.17, 1], [0.62, 1], [1, 0]),
      },
    });
    fx.sound('boom' as Parameters<typeof fx.sound>[0]);
  },
});
