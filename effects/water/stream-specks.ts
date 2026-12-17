import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Origin } from '../../core/index.ts';

type Param = 'density' | 'length' | 'width' | 'grain' | 'eddy' | 'shear' | 'streak';

function current(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.theme.pixel > 0;
  const room = Math.min(1, Math.pow(p.width * p.length / (12 * p.density), 0.26));
  const radius = p.grain * room * (soft ? 1.22 + 1.14 * fx.look.edge : coarse ? 0.84 : 1.22);
  const amount = p.density * Math.sqrt(fx.intensity) * (coarse ? 0.7 : 1);
  const close = { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.46, 0]) };

  // Slower water at the edges takes longer to cross the same reach.
  function lane(life: number, y: number, width: number) {
    const distance = p.length * (calm ? 0.14 : 1);
    const speed = distance / life;
    const from: Origin = {
      shape: 'box', w: p.length * (calm ? 0.79 : 0.16), h: p.width * width, at: [-distance / 2, p.width * y],
    };
    return {
      life, from, speed: [speed * 0.91, speed * 1.04] as const, dir: -y * p.shear, spread: 0.055,
      wobble: { amp: p.eddy * (calm ? 0.12 : 1), freq: 1.25 / life },
      alphaOver: fade(0.16, 0.21), close,
    };
  }

  for (const side of [-1, 1]) {
    fx.sprites({
      ...lane(6, side * 0.42, 0.33), name: 'silt', sprite: 'mote',
      rate: amount * 3.4, size: [radius * 0.57, radius * 0.96],
      color: ['secondary', 'secondary', 'primary'], glow: 0.55,
    });
  }
  fx.sprites({
    ...lane(3, 0, 0.64), name: 'specks', sprite: 'mote',
    rate: amount * 15, size: [radius * 0.63, radius * 1.2],
    color: ['primary', 'primary', 'accent'], glow: 0.84,
    each(mote) {
      if (!calm) mote.size *= 0.91 + 0.17 * Math.sin(TAU * mote.r[0] + mote.age * 3.5);
    },
  });
  fx.sprites({
    ...lane(2, 0, 0.43), name: 'streaks', sprite: 'mote',
    rate: amount * 5, size: [radius * 0.49, radius * 0.72],
    aspect: [p.streak * 0.7, p.streak], rot: 'velocity',
    color: ['accent', 'accent', 'primary'], glow: 0.72,
  });
  fx.sprites({
    ...lane(3, 0, 0.82), name: 'glints', sprite: 'flare',
    rate: amount * 3.8, size: [p.grain * room * 1.05, p.grain * room * 1.69],
    sizeOver: keys([0, 0.28], [0.4, 0.7], [0.56, 1.24], [0.7, 0.64], [1, 0.38]),
    color: ['accent', 'core', 'accent'], glow: 1,
  });
  fx.sound('rain', { loop: true, volume: 0.11, pitch: 0.72 });
}

export default defineEffect({
  id: 'water.stream-specks',
  title: 'Drifting specks in a stream',
  category: 'water',
  use: 'Centre on a stretch of flowing water and aim downstream to show suspended grains slipping past slower silt along the banks.',
  find: {
    en: ['drifting specks in stream', 'particles carried downstream', 'silt drifting in current', 'flowing motes', 'river debris'],
    zh: ['溪流中的漂浮微粒', '随水流动的颗粒', '河流泥沙', '水中悬浮物'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 6,
  release: 0.72,
  extent: 3.3,
  extentMax: 4.5,
  kind: 'motes',
  objects: [],
  params: {
    density: { default: 1, min: 0.55, max: 1.8, about: 'Number of grains carried by the current relative to normal.' },
    length: { default: 5.6, min: 3.8, max: 7.6, about: 'Distance covered by each grain in units.' },
    width: { default: 2.2, min: 1.1, max: 3.4, about: 'Width of the stream at its inlet in units.' },
    grain: { default: 0.079, min: 0.058, max: 0.114, about: 'Typical radius of a suspended grain.' },
    eddy: { default: 0.14, min: 0.03, max: 0.33, about: 'Sideways excursion of grains caught in small eddies.' },
    shear: { default: 0.14, min: 0.02, max: 0.38, about: 'How sharply the outer lanes turn into the central flow.' },
    streak: { default: 3.5, min: 1.8, max: 5.6, about: 'Length of the fastest flecks in multiples of their width.' },
  },
  variants: {
    rapids: {
      about: 'A narrow rush of bright white and turquoise flecks marks fast water.',
      speed: 1.65, colors: ['#5fdde3', '#2587ac', '#d4fff9'],
      params: { width: 1.4, density: 1.28, eddy: 0.23, streak: 5.4 },
    },
    sediment: {
      about: 'Fine ochre grains drift across a broad muddy channel.',
      colors: ['#d49b57', '#986241', '#f9da8e'], speed: 0.74,
      params: { width: 3.2, density: 1.68, grain: 0.064, shear: 0.065 },
      parts: { glints: { off: true } },
    },
    starryMud: {
      about: 'Pale gold stars flash among rusty grains in a slow muddy stream.',
      colors: ['#a85d30', '#734028', '#e7b569'], speed: 0.68,
      params: { width: 1.35, density: 1.72, grain: 0.11, shear: 0.08, eddy: 0.09, streak: 4.2 },
      parts: { glints: { size: 2 }, silt: { size: 1.45 }, specks: { size: 1.3 } },
    },
    plankton: {
      about: 'Scattered luminous plankton bob through a slow night tide.',
      colors: ['#62ffc8', '#259eb5', '#b0ff79'], glow: 1.45, speed: 0.55,
      params: { eddy: 0.31, grain: 0.105, density: 0.69, streak: 1.9 },
    },
  },
  build(fx) { current(fx, false); },
  reduced(fx) { current(fx, true); },
});
