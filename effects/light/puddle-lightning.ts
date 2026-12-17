import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { puddleLightning } from '../../shapes/puddle-lightning.ts';

type Controls = 'radius' | 'depth' | 'width' | 'fork' | 'chop' | 'count' | 'speed' | 'afterglow';

function reflect(fx: Fx<Controls>, calm: boolean) {
  const { radius, depth, width, fork, chop, count, speed, afterglow } = fx.p;
  const r = radius * Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const size = keys([0, 0.88], [0.09, 1], [0.59, 1], [0.74, 0.86], [0.94, 0]);
  const shared: ShapeSpec = {
    space: 'ground', size: [u => r * size(u), u => r * depth * size(u)],
    color: 'primary', dur: 1.12,
    alpha: flat ? 1 : keys([0, 0.24], [0.06, 1], [0.38, 0.93], [0.86, 0]),
  };
  const seed = fx.rand.next() * 6.28;
  const p = {
    seed, fork, chop, count: Math.round(count),
    travel: (u: number) => calm ? 0.24 + u * speed * 0.13 : u * speed,
    power: calm
      ? keys([0, 0.5], [0.17, 0.88], [0.38, 0.8], [afterglow, 0])
      : keys([0, 0.38], [0.055, 1.3], [0.145, 0.68], [0.21, 1], [afterglow, 0]),
    thickness: width * (flat ? 1.22 : 1),
  };
  fx.shape(puddleLightning, {
    ...shared, name: 'puddle', color: 'secondary', color2: 'primary', color3: 'accent',
    p, glow: 0,
  });
  fx.shape(puddleLightning, {
    ...shared, name: 'bolt', color: 'primary', color2: 'core', color3: 'accent',
    p: { ...p, pass: 1 }, glow: 0.62,
  });
  fx.shape(puddleLightning, {
    ...shared, name: 'ripples', color: 'accent', color2: 'secondary', color3: 'core',
    p: { ...p, pass: 2 }, glow: 0.34,
  });
  fx.sound('thunder', { at: 0.15, volume: 0.42, pitch: 0.88 });
}

export default defineEffect({
  id: 'light.puddle-lightning',
  title: 'Lightning reflected in a puddle',
  category: 'light',
  use: 'Place on wet ground as thunder breaks to mirror a fork of lightning in rippling rainwater.',
  find: {
    en: ['lightning reflection in puddles', 'thunderstorm reflected on wet pavement', 'forked lightning on water'],
    zh: ['水洼里的闪电倒影', '积水反射雷光', '雨夜路面闪电倒影'],
  },
  events: ['weather.thunder', 'strike.lightning'],
  kind: 'reflect',
  objects: ['puddle'],
  timing: 'once',
  duration: 1.12,
  extent: 2.5,
  extentMax: 3.4,
  params: {
    radius: { default: 2.5, min: 1.55, max: 3.4, about: 'Half the span of wet pavement.' },
    depth: { default: 0.68, min: 0.46, max: 0.96, about: 'Front to back reach relative to the span.' },
    width: { default: 0.038, min: 0.022, max: 0.065, about: 'Thickness of the main channel of light.' },
    fork: { default: 1, min: 0.6, max: 1.3, about: 'Spread of the side branches.' },
    chop: { default: 0.05, min: 0.008, max: 0.115, about: 'Sideways refraction across wave crests.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of concentric waves crossing the reflection.' },
    speed: { default: 1, min: 0.58, max: 1.48, about: 'Travel speed of waves on the water.' },
    afterglow: { default: 0.69, min: 0.47, max: 0.87, about: 'Fraction of the play before the reflected bolt goes dark.' },
  },
  variants: {
    openWater: {
      about: 'Distort the flash across a lake with closely packed ripples and no puddle edge.',
      parts: { puddle: { off: true } },
      params: { depth: 0.91, count: 5, chop: 0.057, afterglow: 0.85, width: 0.045 },
    },
    still: {
      about: 'A slender bolt hangs in still water after a distant strike.',
      speed: 0.79, params: { chop: 0.009, width: 0.025, speed: 0.63, count: 2, depth: 0.86 },
    },
    downpour: {
      about: 'A broad, short flash scatters across windblown sheets of rain.',
      hue: 48, params: { depth: 0.5, speed: 1.42, width: 0.06, fork: 1.25, chop: 0.108, count: 4 },
    },
  },
  build: fx => reflect(fx, false),
  reduced: fx => reflect(fx, true),
});
