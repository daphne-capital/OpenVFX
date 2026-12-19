import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Controls = 'count' | 'radius' | 'spread' | 'hold' | 'sink' | 'bubbles' | 'ripple';

// Wax discs settle onto still water, float for a while, then sink. Each one throws a ring where it lands,
// and its air leaves as rising bubbles. The calm version keeps every disc, ring
// and sound, and drops the bubbles.
function wax(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, radius, spread, hold, sink, bubbles, ripple } = fx.p as Record<Controls, number>;
    const drop = 0.3; // seconds a disc takes to settle onto the surface
    const life = drop + hold + sink; // one disc, from landing to fully under
    const enter = drop / life;
    const under = (drop + hold) / life;
    // Size over the disc's life: grows in, holds while it floats, shrinks to nothing as it sinks.
    const envelope = keys([0, 0], [enter, 1], [under, 1], [1, 0]);
    const discs = Math.max(1, Math.round(count));

    for (let i = 0; i < discs; i += 1) {
      const angle = TAU * fx.rand.next();
      const reach = spread * Math.sqrt(fx.rand.next());
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach;
      const drift = 0.12 * (fx.rand.next() - 0.5);
      const at = 0.4 * fx.rand.next();
      const half = radius * (0.8 + 0.4 * fx.rand.next());

      fx.shape(disc, {
        name: 'wax', space: 'ground', at, dur: life,
        pos: (u: number) => [x + drift * u, y],
        size: (u: number) => half * envelope(u),
        color: 'secondary', color2: 'primary', color3: 'core',
        p: { radius: 0.78, hole: -0.1, bloom: 0 }, glow: 0,
      });
      fx.shape(disc, {
        name: 'wax', space: 'ground', at, dur: life,
        pos: (u: number) => [x + drift * u, y],
        size: (u: number) => half * envelope(u),
        color: 'accent', color2: 'accent',
        p: { radius: 0.78, hole: 0.6, bloom: 0 }, glow: 0,
      });
      fx.sound('splash', { at, volume: 0.5 });

      fx.shape(ring, {
        name: 'ripples', space: 'ground', at, dur: 0.9,
        pos: [x, y],
        size: (u: number) => half * (1.2 + 2.6 * ease.outCubic(u)),
        alpha: (u: number) => ripple * (1 - u),
        color: 'accent', color2: 'core', color3: 'primary',
        p: { radius: 0.8, width: 0.06 },
      });
    }

    if (!calm && bubbles > 0) {
      fx.sprites({
        name: 'bubbles', sprite: 'mote', at: drop, count: bubbles * fx.intensity,
        emit: hold + sink - 0.4, life: [0.3, 0.6],
        from: { shape: 'disc', r: spread },
        speed: [0.05, 0.25], gravity: -0.9, drag: 0.5,
        size: [0.03, 0.06], alphaOver: (u: number) => 1 - u,
        color: 'core',
      });
    }
  };
}

export default defineEffect({
  id: 'water.wax-disc-sink',
  title: 'Wax discs sinking',
  category: 'water',
  kind: 'liquid',
  objects: ['wax'],
  use: 'Play where round wax pieces settle onto still water, float for a moment and sink out of sight.',
  find: {
    en: ['floating wax discs sinking', 'wax discs float then sink', 'candle wax rounds in water', 'discs float and sink'],
    zh: ['蜡盘漂浮后下沉', '浮蜡圆片沉入水中', '蜡片落水下沉'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 3.6,
  extent: 3,
  extentMax: 5.4,
  elemental: true,
  params: {
    count: { default: 4, min: 1, max: 5, about: 'Number of discs.' },
    radius: { default: 0.5, min: 0.25, max: 0.8, about: 'Size of each disc in units.' },
    spread: { default: 1.5, min: 0.6, max: 2.4, about: 'How far from the origin the discs land.' },
    hold: { default: 0.9, min: 0.3, max: 1.4, about: 'Seconds a disc floats on the surface before it sinks.' },
    sink: { default: 0.9, min: 0.4, max: 1.5, about: 'Seconds a disc takes to go under.' },
    bubbles: { default: 16, min: 0, max: 40, about: 'Bubbles rising from the sinking discs; 0 for none.' },
    ripple: { default: 0.6, min: 0, max: 1, about: 'Strength of the ring each disc throws as it lands; 0 for none.' },
  },
  variants: {
    pale: {
      about: 'Cream candle wax that sinks slowly and quietly.',
      colors: ['#f6e7b4', '#c49a4a', '#fff6d6'],
      params: { hold: 1.3, bubbles: 6 },
    },
    scatter: {
      about: 'Six small discs spread wide across the water.',
      params: { count: 5, spread: 2.2, radius: 0.34 },
    },
    deep: {
      about: 'Heavy discs that sink through a long column of bubbles.',
      params: { sink: 1.4, bubbles: 36 },
    },
  },
  build: wax(false),
  reduced: wax(true),
});
