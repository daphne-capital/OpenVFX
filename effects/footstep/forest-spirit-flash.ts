import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { barefoot, seedling } from '../../shapes/forest-spirit-flash.ts';

export default defineEffect({
  id: 'footstep.forest-spirit-flash',
  title: 'Forest spirit footstep flash',
  category: 'footstep',
  use: 'Play at heel strike on an enchanted forest floor to wake a trio of glowing leaf spirits from a luminous footprint.',
  find: {
    en: ['glowing forest figures footstep flash', 'woodland spirits spring from a footprint', 'enchanted forest footfall', 'sprout sprites', 'glowing barefoot step'],
    zh: ['发光的森林精灵脚步闪光', '脚印里冒出小树精', '林间落脚闪光', '发光脚印', '嫩芽精灵'],
  },
  events: ['footstep'],
  timing: 'once',
  duration: 0.94,
  extent: 1.46,
  extentMax: 1.94,
  center: [0, 0.36],
  kind: 'glow',
  objects: ['spirits'],
  elemental: true,
  params: {
    footprint: { default: 0.88, min: 0.64, max: 1.12, about: 'Half-size of the glowing sole stamp.' },
    radius: { default: 1.23, min: 0.93, max: 1.62, about: 'Reach of the light pulse across the ground.' },
    size: { default: 0.54, min: 0.4, max: 0.66, about: 'Size of the three leaf-crowned spirits.' },
    spread: { default: 0.81, min: 0.64, max: 1.09, about: 'Distance the two smaller spirits dance to either side.' },
    height: { default: 1.07, min: 0.87, max: 1.36, about: 'Height of the leading spirit above the print.' },
    linger: { default: 0.69, min: 0.49, max: 0.78, about: 'Seconds the spirits spend opening their leaves and vanishing.' },
    count: { default: 14, min: 6, max: 26, about: 'Number of pollen lights scattered by the landing.' },
  },
  variants: {
    spring: {
      about: 'Fresh green seedlings open wide above a golden footprint for a woodland blessing.',
      colors: ['#77f298', '#146952', '#ffda59', '#fffde0'], params: { spread: 1.06, size: 0.63, count: 24, height: 1.27 },
    },
    moonwalk: {
      about: 'A slow column of silver and blue spirits floats above a small cool print.',
      colors: ['#76caff', '#443689', '#b6faff'], speed: 0.79, params: { height: 1.35, spread: 0.65, footprint: 0.69, count: 7, linger: 0.78 },
    },
    quickstep: {
      about: 'Tiny amber figures dart out of a broad step and disappear before the next stride.',
      colors: ['#ff9936', '#9c3154', '#fff363'], speed: 1.36, params: { size: 0.41, height: 0.89, footprint: 1.08, linger: 0.5, radius: 1.48 },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const { footprint, radius, size, spread, height, linger, count } = fx.p;
    const soft = fx.look.edge > 0.2;
    const stampScale = keys([0, 0.9], [0.16, 1], [0.55, 1], [0.76, 0.56], [0.9, 0], [1, 0]);
    const stamp = k * footprint;
    const reach = k * radius;
    fx.shape(ring, {
      name: 'ripple', space: 'ground', dur: 0.38, size: [reach, 0.62 * reach],
      color: 'secondary', color2: 'primary', glow: 0.56, alpha: fall(0.38),
      p: { radius: ramp(0.19, 0.91, ease.outCubic), width: ramp(0.2, 0.036, ease.out), bloom: 0.72 },
    });
    fx.shape(burst, {
      name: 'flash', space: 'ground', dur: 0.21, size: [reach, reach * 0.67],
      color: 'accent', color2: 'core', glow: 0.87, alpha: fall(0.16, ease.out),
      p: { radius: ramp(0.76, 0.97, ease.outCubic), inner: 0.41, spikes: 8, sharp: 1.38 },
    });
    fx.shape(barefoot, {
      name: 'footprint', space: 'ground', dur: linger + 0.08, rot: -0.33,
      size: u => stamp * (soft ? 0.9 + 0.1 * ease.outCubic(Math.min(1, u * 6)) : stampScale(u)),
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0.47,
      alpha: soft ? fall(0.35) : 1, p: { heat: keys([0, 0.87], [0.24, 0.12], [0.58, 0], [1, 0]) },
    });
    fx.sprites({
      name: 'pollen', at: 0.04, emit: 0.12, sprite: 'mote', count: count * fx.intensity,
      from: { shape: 'ring', r: 0.59 * stamp }, dir: Math.PI / 2, spread: 3.4,
      speed: [1.45 * k, 3.55 * k], drag: 2.8, gravity: -1.15 * k, life: [0.32, 0.68],
      size: [0.032 * k, (soft ? 0.079 : 0.054) * k], sizeOver: fall(0.32), alphaOver: fall(0.51),
      color: ['core', 'accent', 'primary'], glow: 0.84,
    });
    // The two smaller dancers peel away from the same stamp on successive beats.
    for (const side of [-1, 1, 0]) {
      const lead = side === 0;
      const half = size * k * (lead ? 1 : 0.76);
      const top = height * k * (lead ? 1 : side < 0 ? 0.56 : 0.67);
      const open = keys([0, 0.07], [0.22, 1.06], [0.38, 1], [0.59, 0.96], [1, 0]);
      fx.shape(seedling, {
        name: 'spirits', at: lead ? 0.02 : side < 0 ? 0.073 : 0.124, dur: linger * (lead ? 1 : 0.88),
        pos: u => [side * spread * k * (0.18 + 0.82 * ease.outCubic(u)),
          top * (0.12 + 0.88 * ease.outCubic(Math.min(1, 1.42 * u))) + half * 0.23 * u],
        size: u => half * open(u), rot: u => -side * (0.36 - u * 0.31) + 0.08 * Math.sin(6 * u),
        color: 'secondary', color2: lead ? 'primary' : 'accent', color3: 'core', glow: 0.34,
        alpha: soft ? fall(0.63) : 1,
        p: { unfurl: ramp(0.05, 1, ease.outCubic), reach: u => 0.21 * Math.sin(u * 5.4) },
      });
    }
    fx.sound('pop', { pitch: 0.82, volume: 0.38 });
    fx.sound('sparkle', { at: 0.065, pitch: 1.24, volume: 0.32 });
  },
});
