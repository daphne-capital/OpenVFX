import { defineEffect, fall, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.grass-dust-puff',
  title: 'Dust puff on grass impact',
  category: 'impact',
  use: 'Play at ground contact when a foot, ball or falling object parts the grass and kicks up dust.',
  find: {
    en: ['dust puff on grass impact', 'turf hit', 'grass clippings flying', 'dusty lawn landing', 'grass stomp', 'kick up grass and dirt'],
    zh: ['草地撞击扬尘', '踩草扬尘', '草屑飞溅', '草坪落地', '草地尘团'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.76,
  extent: 1.55,
  extentMax: 2.05,
  center: [0, 0.35],
  kind: 'vapour',
  objects: ['grass'],
  params: {
    count: { default: 12, min: 6, max: 20, about: 'Number of rolling dust lobes across both sides.' },
    radius: { default: 0.26, min: 0.17, max: 0.36, about: 'Radius of the largest billows.' },
    spread: { default: 1, min: 0.62, max: 1.3, about: 'How far the low dust rolls out over the turf.' },
    life: { default: 0.61, min: 0.42, max: 0.69, about: 'Seconds until the last dust curls dissolve.' },
    bladeHeight: { default: 0.42, min: 0.25, max: 0.62, about: 'Height of the rooted grass as it springs back.' },
    clippings: { default: 9, min: 4, max: 16, about: 'How many broken blades spin out of the puff.' },
    kick: { default: 5.45, min: 3.8, max: 6.3, about: 'Launch speed of the loose cuttings.' },
  },
  variants: {
    meadow: {
      about: 'Tall green blades spring above a small tan puff in thick meadow grass.',
      colors: ['#e4c48c', '#a77c4f', '#7ab739'],
      parts: { grass: { colors: ['#3c752a', '#a6de4a'] }, clippings: { colors: '#91cb3e' } },
      params: { bladeHeight: 0.6, clippings: 15, radius: 0.19, spread: 0.8 },
    },
    parched: {
      about: 'A broad lingering ochre cloud rolls over short sunburnt stubble.',
      colors: ['#edc580', '#b87440', '#e4a737'],
      params: { count: 18, radius: 0.35, spread: 1.26, life: 0.68, bladeHeight: 0.27, clippings: 5 },
    },
    cleat: {
      about: 'A quick compact divot throws dark soil and high cuttings from a running step.',
      colors: ['#b99269', '#654433', '#57ab52'],
      scale: 0.78, speed: 1.24,
      params: { count: 7, radius: 0.2, spread: 0.66, life: 0.45, kick: 5.2, clippings: 12 },
    },
  },
  build(fx) {
    const { count, radius, spread, life, bladeHeight, clippings, kick } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const chunk = fx.look.chunk;
    const r = radius / Math.sqrt(chunk);
    const bladeWidth = fall(0.55);
    const bend = keys([0, 0], [0.16, 1], [0.48, -0.14], [0.72, 0.12], [1, 0]);
    for (const side of [-1, 1]) {
      const outward = side === 1 ? 0 : Math.PI;
      fx.sprites({
        name: 'dust', sprite: 'puff', count: count * fx.intensity / 2,
        emit: 0.055, life: [life * 0.71, life], dir: outward + side * 0.34, spread: 0.58,
        speed: [2.25 * spread * k, 4.7 * spread * k], drag: 4.2, gravity: -0.7,
        size: [r * 0.59, r], aspect: [1, 1.32], rot: [-0.55, 0.55],
        sizeOver: keys([0, 0.35], [0.25, 1.06], [0.54, 1.15], [1, 0]),
        alphaOver: fall(0.32), color: ['secondary', 'primary', 'primary'], glow: 0,
      });
    }
    fx.sprites({
      name: 'billow', sprite: 'puff', count: 0.46 * count * fx.intensity,
      emit: 0.04, life: [life * 0.58, life * 0.91], dir: Math.PI / 2, spread: 1.95,
      speed: [1.1, 2.95], drag: 3.6, gravity: -0.95, size: [0.56 * r, 0.95 * r],
      sizeOver: keys([0, 0.32], [0.36, 1.2], [0.65, 0.86], [1, 0]),
      color: ['primary', 'secondary'], alphaOver: fall(0.26), glow: 0,
    });
    // The roots stay put. The tip folds away from the strike and overshoots on recovery.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const root = 0.26 + i * 0.105;
        const lean = [-0.33, 0.28, -0.1, 0.54, 0.91][i]!;
        const h = bladeHeight * [0.72, 0.93, 1.18, 0.88, 0.61][i]!;
        fx.ribbon({
          name: 'grass', dur: 0.54, color: ['secondary', 'accent', 'accent'],
          width: u => h * 0.29 * bladeWidth(u), taper: s => (1 - s) * (0.92 + 1.65 * s),
          path: (s, u) => {
            const sweep = bend(u);
            const t = Math.max(0, (u - 0.55) / 0.45);
            const length = h * (1 - t * t * (3 - 2 * t));
            return [side * (root + length * s * (s * lean + sweep * 0.74)),
              -0.04 + s * length * (1 - s * (0.46 * sweep + 0.18 * Math.abs(lean)))];
          },
        });
      }
    }
    fx.sprites({
      name: 'clippings', sprite: 'shard', count: clippings * fx.intensity, emit: 0.045,
      life: [0.35, 0.53], dir: Math.PI / 2, spread: 1.96, speed: [kick * 0.72, kick],
      gravity: 13, drag: 1.1, size: [0.041, 0.069], aspect: [2.1, 3.45],
      spin: [-12, 12], sizeOver: fall(0.52), color: 'accent', glow: 0,
    });
    fx.sprites({
      name: 'grit', sprite: 'mote', count: count * 0.8 * fx.intensity, emit: 0.025,
      life: [0.19, 0.38], dir: Math.PI / 2, spread: 2.42, speed: [2.5, 4.5],
      gravity: 15, drag: 2.4, size: [0.035, 0.072], sizeOver: fall(0.35),
      color: 'secondary', glow: 0,
    });
    fx.sound('hit');
    fx.feel({ shake: 0.045 });
  },
});
