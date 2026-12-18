import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import { feedPellet } from '../../shapes/feed-pellet.ts';

export default defineEffect({
  id: 'water.fish-food-splash-rings',
  title: 'Fish food splash rings',
  category: 'water',
  use: 'Play at the centre of a feeding spot when a pinch of pellets lands on a pond or aquarium surface.',
  find: {
    en: ['fish food splash rings', 'sprinkle fish feed', 'koi feeding ripples', 'pellets plopping into water', 'aquarium food drops'],
    zh: ['鱼食入水涟漪', '撒鱼粮', '喂锦鲤水花', '鱼饲料落水波纹', '鱼缸投食'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 1.46, extent: 2.05, extentMax: 2.76,
  kind: 'rings', objects: ['pellets'], elemental: true,
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of separate pellets in the pinch.' },
    spread: { default: 1.12, min: 0.72, max: 1.52, about: 'Radius of the patch scattered with food.' },
    size: { default: 0.185, min: 0.12, max: 0.25, about: 'Half size of each grain before it gets wet.' },
    radius: { default: 0.89, min: 0.56, max: 1.19, about: 'Distance a ripple travels from its pellet.' },
    depth: { default: 0.56, min: 0.37, max: 0.92, about: 'Foreshortening of the water surface seen from above.' },
    width: { default: 0.124, min: 0.078, max: 0.17, about: 'Width of a freshly raised crest.' },
    stagger: { default: 0.35, min: 0.15, max: 0.48, about: 'Seconds between the first and last impacts.' },
    drops: { default: 5, min: 2, max: 9, about: 'Number of beads of spray thrown off each impact.' },
  },
  variants: {
    fry: {
      about: 'A fine shower of tiny crumbs makes quick close rings in a nursery tank.',
      speed: 1.26, params: { count: 7, size: 0.12, radius: 0.57, drops: 2, width: 0.081, stagger: 0.46 },
    },
    koi: {
      about: 'Three hefty pond pellets send broad blue waves past one another.',
      params: { count: 3, size: 0.25, radius: 1.17, depth: 0.73, width: 0.127, drops: 8 },
      colors: ['#50cde3', '#16568e', '#ffa040', '#fff5ce'],
    },
    stillPond: {
      about: 'A pair of quiet plips leaves slow low rings without flying spray.',
      speed: 0.77, parts: { spray: { off: true } }, params: { count: 2, depth: 0.39, spread: 0.84, stagger: 0.45 },
    },
  },
  build(fx) {
    const { count, spread, size, radius, depth, width, stagger, drops } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const phase = fx.rand.next() * TAU;
    const food = fx.recoloured('pellets') ? 'primary' : 'gold';
    const flight = 0.15;
    const settle = keys([0, 0.65], [0.09, 1], [0.2, 1], [0.25, 0.82], [0.34, 1], [0.65, 0.91], [1, 0]);
    const grains = Array.from({ length: n }, (_, i) => {
      // Scatter successive grains into different sectors rather than spraying a line.
      const a = phase + 2.4 * i + 0.22 * fx.rand.next();
      const d = k * spread * Math.sqrt((i + 0.4) / n);
      const x = d * Math.cos(a), y = d * depth * Math.sin(a);
      const at = stagger * i / (n - 1);
      const hit = at + flight;
      const grain = size * k * (0.84 + 0.28 * fx.rand.next());
      const reach = radius * k * (0.82 + 0.18 * fx.rand.next());
      const tilt = (fx.rand.next() - 0.5) * 1.48;
      return { i, a, x, y, at, hit, grain, reach, tilt };
    });
    // Keep the water together underneath the food, even when two waves cross.
    for (const { a, x, y, hit, grain, reach } of grains) {
      for (let echo = 0; echo < 2; echo++) {
        const r = reach * (echo ? 0.67 : 1);
        const w = width * k * (echo ? 0.62 : 1);
        const start = a + echo * 1.3;
        fx.ribbon({
          name: echo ? 'echoes' : 'rings', space: 'ground', at: hit + echo * 0.115,
          dur: echo ? 0.59 : 0.76, head: 1, segments: echo ? 18 : 32,
          path(s, u) {
            const angle = start + TAU * s * (echo ? 0.78 - 0.34 * u : 1);
            const wave = grain * 0.55 + (r - grain * 0.55) * ease.out(u);
            return [x + Math.cos(angle) * wave, y + Math.sin(angle) * wave * depth];
          },
          taper: s => echo ? Math.sin(Math.PI * s) ** 0.52 : 1.12 + 0.18 * Math.cos(2 * TAU * s),
          width: u => w * (1 - u ** 3) * (1 - 0.24 * u),
          color: echo ? ['secondary', 'primary', 'accent'] : ['accent', 'core', 'accent', 'secondary', 'accent'],
          glow: 0.32,
        });
      }
    }
    for (const { x, y, at, grain, tilt } of grains) {
      // Solve the short approach backwards from the contact point so the crest starts under the grain.
      fx.shape(feedPellet, {
        name: 'pellets', space: 'ground', at, dur: 0.75,
        pos(u) {
          const t = Math.min(1, u * 0.75 / flight);
          const airborne = 1 - t * t;
          const bob = Math.max(0, u - 0.2);
          return [x - airborne * (x * 0.22 + fx.look.wind * flight * flight * 0.5),
            y + k * 0.85 * airborne * fx.look.gravity - grain * Math.sin(24 * bob) * Math.exp(-9 * bob)];
        },
        size: u => grain * settle(u), rot: u => tilt * (1.4 - ease.outCubic(u)),
        color: food, color2: 'secondary', color3: 'core', glow: 0,
      });
    }
    for (const { i, x, y, hit, grain } of grains) {
      fx.sprites({
        name: 'spray', space: 'ground', at: hit, from: { shape: 'ring', r: grain * 0.83, at: [x, y] },
        sprite: 'drop', count: drops * fx.intensity, life: [0.19, 0.31], dir: Math.PI / 2,
        spread: 2.48, speed: [2.65 * k, 3.95 * k], gravity: 21 * k,
        size: [0.05 * k, 0.079 * k], aspect: [1.15, 1.85], sizeOver: fall(0.42),
        color: ['core', 'accent', 'primary'], glow: 0.36,
      });
      if (i % 2 === 0) fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: hit, volume: 0.2, pitch: 1.25 + 0.35 * i / n });
    }
  },
});
