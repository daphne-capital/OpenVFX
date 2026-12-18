import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { coolingRidge } from '../../shapes/cooling-ridge.ts';

const params = {
  radius: { default: 1.94, min: 1.25, max: 2.65, about: 'How far the crest travels from the impact, in units.' },
  width: { default: 0.42, min: 0.24, max: 0.62, about: 'Width of the sloping bank behind the lip, in units.' },
  relief: { default: 0.72, min: 0.18, max: 1, about: 'How strongly the rim buckles into uneven lobes.' },
  rush: { default: 2.8, min: 1.6, max: 4.4, about: 'How much of the radial travel happens in the first instant.' },
  cooling: { default: 0.62, min: 0.36, max: 0.86, about: 'Fraction of the lifetime before the last bright seams go dark.' },
  count: { default: 22, min: 6, max: 56, about: 'Number of sparks shed as the ridge moves out.' },
  sparkSize: { default: 0.055, min: 0.036, max: 0.089, about: 'Typical half-width of a loose spark, in units.' },
};

function roll(fx: Fx<keyof typeof params>, calm: boolean) {
  const p = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const box = p.radius + p.width * 0.93;
  const travel = (u: number) => 1 - (calm ? 0.29 : 0.82) * (1 - u) ** (calm ? 1.3 : p.rush);
  const shape = {
    radius: (u: number) => p.radius * travel(u) / box,
    width: (u: number) => Math.min(p.radius * travel(u) * 0.6,
      p.width * (0.46 + 0.54 * ease.out(Math.min(1, u * 5)))) / box,
    heat: (u: number) => Math.max(0, 1 - u / p.cooling),
    erosion: keys([0, 0], [0.35, 0.02], [0.65, 0.34], [0.87, 1.86], [1, 2.9]),
    relief: p.relief,
  };
  const bank = { dur: fx.duration, size: box * scale, space: 'ground' as const };
  fx.shape(coolingRidge, {
    ...bank, name: 'bank', color: 'secondary', color2: 'primary', color3: 'accent',
    p: shape, glow: 0.12, alpha: fall(0.61),
  });
  fx.shape(coolingRidge, {
    ...bank, name: 'crest', color: 'primary', color2: 'core', color3: 'accent',
    p: { ...shape, crest: 1 }, glow: 0.73,
    alpha: (u) => Math.max(0, Math.min(1, (p.cooling - u) * 5)),
  });

  // Each spray starts where the moving front is when the grains break free.
  for (const fraction of [0.045, 0.16, 0.31]) {
    const reach = 1 - travel(fraction);
    const throwSpeed = p.radius * scale * (calm ? 0.32 : Math.min(1.58, 0.42 + 1.9 * reach));
    fx.sprites({
      name: 'sparks', sprite: 'spark', space: 'ground', count: fx.intensity * p.count / 3,
      at: fx.duration * fraction, emit: 0.055, life: [0.32, 0.67],
      from: { shape: 'ring', r: p.radius * travel(fraction) * scale },
      speed: [throwSpeed * 0.42, throwSpeed * 1.8], spread: 0.92, gravity: 1.35, drag: 3.5,
      size: [p.sparkSize * scale * 0.73, p.sparkSize * scale * 1.38], aspect: [1.35, 2.75],
      color: ['core', 'accent', 'primary', 'primary', 'secondary'], glow: 0.82,
      sizeOver: fall(0.56), alphaOver: fall(0.66),
    });
  }
  fx.feel({ shake: 0.1 });
  fx.sound('whoosh', { pitch: 0.68, volume: 0.62 });
  fx.sound('sparkle', { at: 0.16, pitch: 0.74, volume: 0.23 });
}

export default defineEffect({
  id: 'fire.cooling-ridge',
  title: 'Expanding hot ridge',
  category: 'fire',
  use: 'Place at a ground impact to send out a single molten ridge that sheds sparks, cools and breaks apart.',
  find: {
    en: ['hot ridge expands and cools', 'cooling molten shockwave', 'expanding heat rim', 'ring of hot slag'],
    zh: ['向外扩张冷却的炽热环脊', '熔岩冲击波', '冷却的火环', '熔渣波纹'],
  },
  events: ['hit.heavy', 'bullet.impact'],
  timing: 'once', duration: 1.28, extent: 2.42, extentMax: 3.4,
  kind: 'rings', objects: [], elemental: true, params,
  variants: {
    tinySparks: {
      about: 'Only tiny white-hot sparks scatter and cool through orange after a small impact.',
      colors: { core: '#fff6c2', accent: '#ffac16', primary: '#ee5b09', secondary: '#ad3409' },
      parts: { bank: { off: true }, crest: { off: true }, sparks: { density: 2, blend: 'normal' } },
      params: { count: 56, sparkSize: 0.076, radius: 1.86, rush: 1.74 },
    },
    caldera: {
      about: 'A slow broad lava bank buckles into crags around a heavy eruption.',
      colors: ['#ff6228', '#982223', '#ffb024', '#fff8be'], speed: 0.76,
      params: { width: 0.61, relief: 1, radius: 2.32, cooling: 0.84, rush: 2.2 },
    },
    quench: {
      about: 'A narrow blue temper line flashes out and cools almost immediately.',
      colors: ['#429bff', '#49338b', '#43ffee'], speed: 1.34,
      params: { width: 0.26, relief: 0.22, rush: 4.2, cooling: 0.38, count: 8 },
    },
  },
  build(fx) { roll(fx, false); },
  reduced(fx) { roll(fx, true); },
});
