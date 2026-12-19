import { defineEffect, ease } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { dripstone, hangingDrop } from '../../shapes/stalagmite-growth.ts';

const duration = 3.8;
const unit = (x: number) => Math.max(0, Math.min(1, x));

export default defineEffect({
  id: 'water.stalagmite-growth',
  title: 'Drips building a stalagmite',
  category: 'water',
  use: 'Place at the cave floor to show drops of mineral water depositing a stone cone one layer at a time.',
  find: {
    en: ['dripping water building stone cone', 'stalagmite growth', 'cave dripstone', 'calcite deposits', 'limestone growing from the floor'],
    zh: ['滴水形成石笋', '石笋生长', '溶洞滴水', '碳酸钙沉积', '石灰岩锥'],
  },
  events: ['water.splash'], timing: 'once', duration, elemental: true,
  center: [0, 1.45], extent: 1.85, extentMax: 2.2,
  kind: 'drops', objects: ['stone'],
  params: {
    drops: { default: 6, min: 4, max: 8, about: 'Number of distinct deposits in the growth sequence.' },
    height: { default: 2.18, min: 1.45, max: 2.55, about: 'Height of the finished cone above the floor.' },
    radius: { default: 0.94, min: 0.62, max: 1.28, about: 'Radius of the stone at the waterline.' },
    seams: { default: 8, min: 4, max: 13, about: 'Number of curved mineral bands along the cone.' },
    bead: { default: 0.155, min: 0.105, max: 0.22, about: 'Width of each drop before it bursts.' },
    flight: { default: 0.44, min: 0.32, max: 0.58, about: 'Seconds from the first swelling bead to contact.' },
    spray: { default: 1, min: 0.55, max: 1.45, about: 'Reach of the water kicked up by each impact.' },
  },
  variants: {
    needle: { about: 'Many fine drips build a slender, densely layered spire.', params: { drops: 8, height: 2.55, radius: 0.62, seams: 13, bead: 0.11 } },
    terrace: { about: 'Large drops leave broad shelves of pale limestone.', params: { drops: 4, height: 1.45, radius: 1.26, seams: 4, bead: 0.21 }, colors: ['#d4ae7c', '#705041', '#fff0c2'], parts: { drops: { colors: '#50c1dd' } } },
    spring: { about: 'A cold spring scatters bright fans of spray over blue travertine.', params: { spray: 1.45, flight: 0.34, bead: 0.2, seams: 6 }, colors: ['#65b7ba', '#234569', '#b5f6df'], speed: 1.22 },
  },
  build(fx) {
    const { drops, height, radius, seams, bead, flight, spray } = fx.p as Record<'drops' | 'height' | 'radius' | 'seams' | 'bead' | 'flight' | 'spray', number>;
    const n = Math.round(drops);
    const phase = fx.rand.range(0, 6.28);
    const step = (2.92 - flight) / (n - 1);
    const settle = Math.min(0.26, step * 0.72);
    const scale = Math.pow(fx.intensity, 0.14);
    const close = (u: number) => 1 - ease.smooth(unit((u * duration - 3.21) / 0.51));
    const open = (u: number) => ease.outCubic(unit(u * duration / 0.3)) * close(u);
    // The wet meniscus advances only after a drop touches the previous cap.
    const progress = (t: number) => {
      const beats = Math.max(0, (t - flight) / step);
      const whole = Math.floor(beats);
      return unit((whole + ease.outCubic(unit((beats - whole) * step / settle))) / n);
    };
    const stoneHeight = height / 1.68;
    fx.shape(disc, { name: 'pool', dur: duration, size: [u => radius * 1.48 * open(u), u => radius * 0.26 * open(u)],
      color: 'secondary', color2: 'primary', p: { hole: -0.15, radius: 0.87, bloom: 0.15 } });
    fx.shape(ring, { name: 'pool', dur: duration, size: [u => radius * 1.5 * open(u), u => radius * 0.27 * open(u)],
      color: 'primary', color2: 'accent', p: { radius: 0.84, width: 0.068, bloom: 0.15 } });
    fx.shape(dripstone, { name: 'stone', dur: duration, color: 'primary', color2: 'secondary', color3: 'accent',
      pos: u => [0, 0.82 * stoneHeight * open(u)], size: [u => radius / 0.84 * open(u), u => stoneHeight * open(u)],
      p: { growth: u => progress(u * duration), seams, phase } });
    for (let i = 0; i < n; i++) {
      const at = i * step;
      const hit = at + flight;
      const level = height * i / n;
      const r = bead * scale * fx.rand.range(0.91, 1.09);
      const start = fx.reduced ? level + 0.55 : 2.94 + fx.rand.range(-0.05, 0.05);
      const size = (u: number) => r * ease.outCubic(unit(u / 0.27));
      const fall = (u: number) => ease.in(unit((u - 0.18) / 0.82));
      fx.shape(hangingDrop, { name: 'drops', at, dur: flight,
        pos: u => [0, start + (level + r * 1.32 - start) * fall(u)],
        size: [size, u => size(u) * (1.25 + 0.6 * fall(u))], color: 'primary', color2: 'accent', color3: 'core', glow: 0.12 });
      const reach = spray * (fx.reduced ? 0.6 : 1) * (0.34 + r);
      fx.shape(ring, { name: 'ripples', at: hit, dur: settle * 1.25,
        pos: u => [0, level + (height / n - 0.07) * ease.outCubic(unit(1.25 * u))],
        size: [reach * 1.6, reach * 0.512], color: 'core', color2: 'primary',
        p: { radius: u => (0.12 + 0.74 * ease.outCubic(u)) / 1.6, width: u => 0.125 * (1 - u), bloom: 0.28 }, alpha: u => 1 - u * u });
      for (const side of [-1, 1]) {
        fx.sprites({ name: 'spray', at: hit, sprite: 'mote', count: Math.round(4 * fx.intensity),
          from: { shape: 'point', at: [0, level + 0.04] }, life: [0.21, 0.35], dir: Math.PI / 2 + side * 0.95, spread: 0.84,
          speed: [5.2 * reach, 8.2 * reach], gravity: 13, size: [0.23 * r, 0.42 * r], sizeOver: u => 1 - u * u,
          color: ['core', 'primary', 'accent'], glow: 0.2 });
      }
      fx.sound('pop', { at: hit, volume: 0.14, pitch: 0.84 + 0.53 * i / n });
    }
  },
});
