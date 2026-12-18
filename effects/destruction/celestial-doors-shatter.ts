import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { celestialDoors, vaultStar } from '../../shapes/celestial-doors-shatter.ts';

export default defineEffect({
  id: 'destruction.celestial-doors-shatter',
  title: 'Celestial doors shatter',
  category: 'destruction',
  use: 'Place at the centre of a sealed gateway when its star lock breaks and the doors burst into bright shards.',
  find: {
    en: ['celestial doors shatter bright shards', 'heavenly gate breaking', 'star seal rupture', 'divine double doors exploding', 'shattered astral gateway'],
    zh: ['天界之门碎裂', '星光之门破碎', '神圣大门爆裂', '明亮碎片飞散', '星辰封印破除'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.24,
  extent: 2.85, extentMax: 3.75,
  kind: 'debris', objects: ['doors'], elemental: true,
  params: {
    breadth: { default: 1, min: 0.72, max: 1.3, about: 'Width of the paired doors relative to their height.' },
    trim: { default: 0.054, min: 0.028, max: 0.082, about: 'Thickness of the luminous mouldings around the panels.' },
    suspense: { default: 0.32, min: 0.2, max: 0.42, about: 'Seconds for the fractures to light before the lock breaks.' },
    star: { default: 1.26, min: 0.76, max: 1.85, about: 'Reach of the star released by the lock.' },
    count: { default: 38, min: 16, max: 64, about: 'Number of large broken pieces in the spray.' },
    size: { default: 0.165, min: 0.11, max: 0.215, about: 'Width of the tumbling glass splinters.' },
    speed: { default: 8.8, min: 5, max: 11, about: 'Launch speed of the fastest shards.' },
    sparks: { default: 30, min: 10, max: 60, about: 'Number of pinpoint stars that linger after the break.' },
  },
  variants: {
    sunTemple: { about: 'A wide amber sun gate erupts in a dense shower of gold.', colors: ['#ffac29', '#903623', '#ffe992', '#fffbdf'], params: { breadth: 1.26, trim: 0.077, count: 56, star: 1.74 } },
    moonVault: { about: 'A tall silver and blue vault sheds a few heavy slivers in slow motion.', colors: ['#85bbff', '#343291', '#cdefff'], speed: 0.76, params: { breadth: 0.77, size: 0.203, count: 19, suspense: 0.4 } },
    comet: { about: 'A small pink seal snaps immediately into fine fast splinters.', colors: ['#ff72ce', '#6d2299', '#ffccfc'], scale: 0.78, speed: 1.23, params: { suspense: 0.21, speed: 10.7, size: 0.114, sparks: 58 } },
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const at = p.suspense;
    const end = at + 0.19;
    fx.shape(celestialDoors, {
      name: 'doors', dur: end, size: 1.85 * k,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.1,
      p: {
        breadth: p.breadth, trim: p.trim,
        charge: keys([0, 0], [at * 0.48 / end, 0], [at / end, 1], [1, 1]),
        split: keys([0, 0], [at / end, 0], [1, 1]),
      },
    });
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'shards', at: at - 0.012, emit: 0.095, sprite: 'shard', count: p.count * fx.intensity / 2,
        dir: side < 0 ? Math.PI : 0, spread: 2.94, speed: [p.speed * 0.52, p.speed], drag: 3.05,
        gravity: 4.6, life: [0.42, 0.63], size: [p.size * 0.61, p.size * 1.25], aspect: [1.5, 3.3],
        rot: [-2.8, 2.8], spin: [-9, 9], sizeOver: keys([0, 0.35], [0.2, 1], [0.49, 0.93], [0.8, 0.48], [1, 0]),
        color: side < 0 ? ['core', 'primary', 'secondary'] : ['core', 'accent', 'primary'], glow: 0.52,
      });
    }
    fx.sprites({
      name: 'starlight', at: at + 0.06, emit: 0.13, sprite: 'flare', count: p.sparks * fx.intensity,
      speed: [3, 10], drag: 4.5, gravity: 1.75, life: [0.28, 0.6], size: [0.051, 0.118],
      sizeOver: keys([0, 0.18], [0.36, 1], [0.56, 0.65], [0.7, 0.83], [1, 0]),
      color: ['primary', 'core', 'accent'], glow: 0.96,
    });
    fx.shape(vaultStar, {
      name: 'seal', dur: at + 0.34,
      size: keys([0, 0.46 * k], [at / (at + 0.34), 0.72 * k], [(at + 0.065) / (at + 0.34), p.star * k], [1, 0]),
      color: 'core', color2: 'primary', color3: 'accent', glow: 0.86,
      p: { waist: ramp(0.22, 0.13, ease.out) },
    });
    fx.feel({ at, shake: 0.16 });
    fx.sound('hit', { at });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: at + 0.076 });
  },
});
