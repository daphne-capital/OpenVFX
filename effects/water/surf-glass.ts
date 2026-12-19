import { defineEffect, ease, keys, TAU, type Fx } from '../../core/index.ts';
import { chippedGlass, shoreWash } from '../../shapes/surf-glass.ts';

type Control = 'radius' | 'size' | 'breadth' | 'roll' | 'travel' | 'swell' | 'foam' | 'count' | 'bevel';

function swash(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, size, breadth, roll, travel, swell, foam, count, bevel } = fx.p as Record<Control, number>;
    const span = radius * Math.sqrt(fx.intensity);
    const start = fx.rand.range(-0.46, 0.24);
    const tide = fx.rand.range(-0.8, 0.8);
    const reach = travel * (calm ? 0.22 : 1);
    const wave = swell * (calm ? 0.54 : 1);
    const turn = roll * (calm ? 0.084 : 1);
    const phase = (u: number) => tide + (calm ? 1.3 : 8.5) * u;
    const run = (u: number) => ease.smooth(Math.min(1, u / 0.66));
    const ebb = (u: number) => ease.smooth(Math.max(0, (u - 0.66) / 0.34));
    const focus = (u: number) => reach * (2 * run(u) - 1 - 0.86 * ebb(u));
    const angle = (u: number) => start - TAU * turn * (run(u) - 0.32 * ebb(u)) + 0.16 * Math.sin(phase(u));
    const waterSize = keys([0, 0], [0.06, 0.72], [0.18, 1], [0.78, 1], [0.91, 0.68], [0.98, 0]);
    const width = (u: number) => span * waterSize(u);
    const water = {
      size: [width, (u: number) => width(u) * 0.59] as const, dur: fx.duration, glow: 0,
    };
    const current = { phase, focus, swell: wave, foam };
    fx.shape(shoreWash, {
      ...water, name: 'breaker', color: 'secondary', color2: 'accent', color3: 'core', p: current,
    });
    // Let the low corner ride along the crest as the shard tips over its long edge.
    const expose = keys([0, 0], [0.06, 0.44], [0.14, 1], [0.78, 1], [0.92, 0]);
    const lift = (u: number) => {
      const a = 7.5 * focus(u) - phase(u);
      const lip = Math.sin(a) - 0.32 * Math.cos(2 * a + 0.7) + 0.15 * Math.sin(17 * focus(u) + phase(u));
      return 0.59 * (-0.23 + (0.16 + wave * (0.17 * lip + 0.28)) * (1 - 1.18 * focus(u) ** 2))
        + size * ((0.09 - 0.1 * Math.cos(angle(u))) * expose(u) - 0.72 * (1 - expose(u)));
    };
    fx.shape(chippedGlass, {
      name: 'glass', dur: fx.duration, pos: u => [width(u) * focus(u), width(u) * lift(u)],
      size: u => span * size * expose(u), color: 'accent', color2: 'secondary', color3: 'core', glow: 0.04,
      p: { angle, breadth, bevel, chip: fx.rand.range(0.1, 0.21), gleam: u => 0.48 * Math.sin(angle(u) + 0.64) },
    });
    fx.shape(shoreWash, {
      ...water, name: 'backwash', color: 'secondary', color2: 'primary', color3: 'core', p: { ...current, front: 1 },
    });
    for (const u of [0.17, 0.39, 0.68]) {
      const recoil = u > 0.6;
      fx.sprites({
        name: 'spray', sprite: 'mote', at: u * fx.duration, count: Math.round(count * fx.intensity),
        from: { shape: 'disc', at: [(focus(u) + (recoil ? -1 : 1) * size * 0.34) * span, span * (lift(u) - 0.046)], r: 0.084 * span },
        emit: 0.1, life: [0.25, 0.52], dir: recoil ? 2.03 : 1.16, spread: 1.48,
        speed: [0.88 * span * wave, 1.98 * span * wave], gravity: 6.4 * span, drag: 0.8,
        size: [0.015 * span * foam, 0.036 * span * foam], sizeOver: v => 1 - v*v,
        color: ['core', 'primary', 'secondary'], glow: 0.12,
      });
    }
    fx.sound('rain', { volume: 0.18, pitch: 0.85 });
    fx.sound('hit', { at: 0.39 * fx.duration, volume: 0.08, pitch: 1.75 });
  };
}

export default defineEffect({
  id: 'water.surf-glass', title: 'Glass shard rolling in surf', category: 'water',
  use: 'Place at the shoreline as a breaking wave tumbles a piece of glass shoreward and draws it back.',
  find: {
    en: ['glass shard rolling in surf', 'sea glass in breaking waves', 'broken glass tumbling in foam', 'bottle fragment in backwash'],
    zh: ['海浪中翻滚的玻璃碎片', '浪花冲刷海玻璃', '随潮水翻转的碎玻璃', '退浪卷走瓶子碎片'],
  },
  events: ['water.splash'], timing: 'once', duration: 2.6, kind: 'debris', objects: ['glass'],
  extent: 2.6, extentMax: 3.7,
  params: {
    radius: { default: 2.5, min: 1.6, max: 3.5, about: 'Half-span of the breaking wave in units.' },
    size: { default: 0.48, min: 0.34, max: 0.57, about: 'Shard radius as a fraction of the half-span.' },
    breadth: { default: 0.94, min: 0.62, max: 1.08, about: 'Length of the glass point relative to its base.' },
    roll: { default: 1.15, min: 0.5, max: 1.8, about: 'Turns the shard makes before the wave recedes.' },
    travel: { default: 0.37, min: 0.16, max: 0.48, about: 'How far the surge carries the shard from center.' },
    swell: { default: 1, min: 0.64, max: 1.26, about: 'Height of the crests and force of the spray.' },
    foam: { default: 1, min: 0.56, max: 1.6, about: 'Width of the frothy lips and size of each bead.' },
    count: { default: 9, min: 4, max: 18, about: 'Droplets kicked up at each turn.' },
    bevel: { default: 0.077, min: 0.037, max: 0.15, about: 'Depth of the chipped reflective edge.' },
  },
  variants: {
    bottleGreen: {
      about: 'A broad green bottle fragment rolls slowly in a quiet wash.',
      colors: ['#56c5d8', '#134a60', '#5add93', '#f1fff5'], speed: 0.76,
      params: { size: 0.55, breadth: 0.69, count: 5, roll: 0.64, swell: 0.72 },
    },
    storm: {
      about: 'Heavy surf tosses a thin sliver through a shower of foam.',
      params: { size: 0.39, roll: 1.72, swell: 1.24, travel: 0.46, foam: 1.45, count: 17 }, speed: 1.25,
    },
    amber: {
      about: 'Thick amber glass glints in the last ripples of a sunset tide.',
      colors: ['#598bb6', '#343461', '#ff9d3f', '#fff3ce'],
      params: { bevel: 0.14, travel: 0.22, foam: 0.68 }, parts: { spray: { off: true } },
    },
  },
  build: swash(false), reduced: swash(true),
});
