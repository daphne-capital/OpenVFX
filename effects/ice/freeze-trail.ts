import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { frozenFloe } from '../../shapes/ice-freeze-trail.ts';

type Params = 'count' | 'width' | 'bend' | 'travel' | 'depth' | 'spray' | 'spacing';

function freeze(fx: Fx<Params>, calm: boolean): void {
  const { width, bend, depth, travel, spacing, spray } = fx.p;
  const n = Math.round(fx.p.count);
  const phase = fx.rand.next() * 0.65;
  const path = (s: number): [number, number] => [
    4.6 * (s - 0.5), bend * Math.sin(TAU * s + phase),
  ];
  const rush = calm ? 0.1 : travel;
  const lag = calm ? 0.26 : 0.15;
  const waterTime = rush + lag + 0.1;
  const head = (u: number) => clamp01(u * waterTime / rush);
  const tail = (u: number) => clamp01((u * waterTime - lag - 0.1) / rush);
  const wave = (s: number) => 0.88 + 0.12 * Math.sin(3 * TAU * s + phase);
  fx.ribbon({
    name: 'water', dur: waterTime, path, head, tail, width, taper: wave,
    color: ['accent', 'primary', 'accent'], glow: 0.12,
  });
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'ripples', dur: waterTime, head, tail, width: width * 0.12,
      path: (s, u) => {
        const [x, y] = path(s);
        return [x, y + side * width * wave(s) * (0.24 + 0.05 * Math.sin(4 * TAU * s - u * 5))];
      },
      taper: wave, color: 'core', glow: 0.35,
    });
  }

  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const [x, y] = path(s);
    const at = lag + rush * s;
    const radius = spacing * 2.3 / (n - 1);
    const dur = 1.17 + 0.32 * s - at;
    const grow = (u: number) => ease.outCubic(clamp01(u * dur / 0.16))
      * clamp01((1 - u) * dur / 0.29);
    const h = width * (0.82 + fx.rand.next() * 0.17);
    fx.shape(frozenFloe, {
      name: 'ice', at, dur, pos: [x, y],
      size: [(u) => radius * grow(u), (u) => h * grow(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.08,
      p: { depth, gleam: keys([0, 1], [0.25, 0]) },
    });
  }
  fx.shape(burst, {
    name: 'glints', at: lag + 0.06, dur: calm ? 0.4 : rush + 0.16,
    pos: (u) => {
      const [x, y] = path(calm ? 0.5 : clamp01((u * (rush + 0.16) - 0.04) / rush));
      return [x, y + width * (0.32 + depth * 0.45)];
    },
    size: (u) => width * Math.min(1, u * 9, (1 - u) * 6)
      * (calm ? 0.35 : 0.52 + 0.15 * Math.cos(TAU * 4 * u)),
    color: 'core', color2: 'accent', glow: 0.7,
    p: { spikes: 4, sharp: 2.1, inner: 0.2, radius: 0.95, jitter: 0 },
  });
  if (!calm) {
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const [x, y] = path(s);
      const at = lag + rush * s;
      fx.sprites({
        name: 'spray', at, sprite: 'mote', count: spray * fx.intensity, emit: 0.06,
        life: [0.18, 0.38], from: { shape: 'point', at: [x, y + width * 0.21] },
        dir: 1.94, spread: 1, speed: [1.8, 4.2], gravity: 9, drag: 1.4,
        size: [0.055, 0.105], sizeOver: keys([0, 0.6], [0.18, 1], [1, 0]),
        color: ['accent', 'primary'], glow: 0.4,
      });
    }
  }
  fx.sound('sweep', { volume: 0.46, pitch: 1.3 });
  fx.sound('sparkle', { at: lag, volume: 0.55, pitch: 1.25 });
}

export default defineEffect({
  id: 'ice.freeze-trail',
  title: 'Fast freezing water trail',
  category: 'ice',
  use: 'Center on a dash path to send a stream racing right as it freezes into a winding track of ice.',
  find: {
    en: ['fast freezing water trail', 'ice dash wake', 'stream turning to ice', 'frozen path'],
    zh: ['水流快速结冰', '冰冻轨迹', '冰面冲刺', '冰封水路'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.56,
  extent: 3,
  extentMax: 3.35,
  elemental: true,
  kind: 'trail',
  objects: [],
  params: {
    count: { default: 8, min: 5, max: 10, about: 'Number of ice slabs along the path.' },
    width: { default: 0.78, min: 0.48, max: 1.1, about: 'Width of the water and its frozen wake.' },
    bend: { default: 0.48, min: 0.04, max: 0.78, about: 'Sideways reach of the winding stream.' },
    travel: { default: 0.53, min: 0.34, max: 0.75, about: 'Seconds for the water to cross the path.' },
    depth: { default: 0.48, min: 0.16, max: 0.84, about: 'Height of the exposed ice faces.' },
    spray: { default: 4, min: 1, max: 9, about: 'Droplets kicked up by each slab.' },
    spacing: { default: 1.94, min: 1, max: 2.2, about: 'Slab width relative to the distance between centers.' },
  },
  variants: {
    iceCubes: {
      about: 'Freeze a shallow stream into separate chunky ice cubes.',
      params: { count: 6, depth: 0.84, width: 0.64, spacing: 1.08, bend: 0.12, travel: 0.72 },
    },
    glacier: {
      about: 'Raise thick overlapping shelves for a heavy glacial advance.',
      params: { count: 7, depth: 0.64, width: 1.05, spacing: 2.1, spray: 8 }, speed: 0.72,
    },
    thawCrumbs: {
      about: 'A thin ice trail melts from one end into a row of tiny ice crumbs.',
      colors: { primary: '#a9ecff', secondary: '#3386bc', accent: '#ecfcff' },
      params: { count: 10, width: 0.56, spacing: 1.82, bend: 0.25, depth: 0.53, travel: 0.34, spray: 5 },
      speed: 0.72,
      parts: {
        water: { off: true }, ripples: { off: true }, glints: { off: true },
        spray: { delay: 0.76, speed: 1.5, size: 1.55 },
      },
    },
    skate: {
      about: 'Leave a narrow winding edge behind a fast skater.',
      params: { count: 10, bend: 0.72, width: 0.5, spray: 2, travel: 0.38 }, parts: { glints: { off: true } },
    },
  },
  build(fx) { freeze(fx, false); },
  reduced(fx) { freeze(fx, true); },
});
