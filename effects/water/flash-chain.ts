import { defineEffect, ease, fall, keys, ramp, type Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { waterFlash } from '../../shapes/water-flash.ts';

type Param = 'count' | 'reach' | 'crossing' | 'flare' | 'radius' | 'depth' | 'drops' | 'spray';

function chain(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.count);
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const gap = count > 1 ? p.crossing / (count - 1) : 0;
  const stride = count > 1 ? p.reach / (count - 1) : 0;
  const bend = (fx.rand.next() - 0.5) * 0.65;
  const height = (i: number) => i === 0 || i === count - 1 ? 0 : bend * (i % 2 ? 1 : -1);

  for (let i = 0; i < count; i++) {
    const at = i * gap;
    const x = (i - (count - 1) * 0.5) * stride;
    const y = height(i);
    const phase = fx.rand.next() * 6.28;
    const power = i === count - 1 ? 1 : 0.8 + 0.16 * fx.rand.next();
    const radius = p.radius * power * k;

    for (let j = 0; j < 2; j++) {
      const size = radius * (j ? 0.71 : 1);
      fx.shape(ring, {
        name: 'ripples', at: at + j * 0.09, dur: j ? 0.5 : 0.64,
        pos: [x, y], space: 'ground', size: [size, size * p.depth],
        color: j ? 'accent' : 'secondary', color2: j ? 'core' : 'primary',
        alpha: flat ? 1 : fall(0.38), glow: 0.45,
        p: { radius: ramp(calm ? 0.49 : 0.12, 0.9, ease.out),
          width: keys([0, 0.14], [0.27, flat ? 0.29 : 0.21], [1, 0]) },
      });
    }
    // A narrow crest carries the light to the next contact.
    if (i < count - 1 || count === 1) {
      const distance = count === 1 ? radius * 1.5 : stride;
      const travel = count === 1 ? 0.21 : gap;
      fx.ribbon({
        name: 'wake', space: 'ground', at, dur: travel + 0.09, segments: 20,
        path: s => [x + (count === 1 ? s - 0.5 : s) * distance,
          y + (count === 1 ? -0.19 : (height(i + 1) - y) * s)
          + Math.sin(Math.PI * s) * Math.sin(11 * s + phase) * p.depth * 0.36],
        head: u => calm ? 1 : Math.min(1, u * (travel + 0.09) / travel),
        tail: u => calm ? 0 : Math.max(0, 2 * u - 1),
        width: keys([0, 0], [0.48, 0.21 * k], [1, 0]),
        color: ['secondary', 'primary', 'core'], glow: 0.8,
      });
    }
    const flare = p.flare * k * power * (calm ? 0.65 : 1);
    const glint = keys([0, 0.14], [calm ? 0.44 : 0.19, 1], [0.64, 0.56], [1, 0]);
    fx.shape(waterFlash, {
      name: 'flash', at, dur: calm ? 0.46 : 0.33, pos: [x, y],
      size: [u => flare * glint(u), u => flare * 1.19 * glint(u)],
      color: flat ? 'accent' : 'primary', color2: 'core', color3: 'accent', glow: 0.88,
      p: { phase, breadth: ramp(0.26, 0.09) },
    });
    const speed = p.spray * power * (calm ? 0.44 : 1);
    fx.sprites({
      name: 'spray', at: at + 0.025, sprite: 'drop',
      from: { shape: 'ring', r: 0.18 * radius, at: [x, y] }, count: p.drops * fx.intensity,
      dir: Math.PI / 2, speed: [speed * 0.6, speed], spread: 0.95,
      gravity: speed * 3.7, life: [0.29, 0.47],
      size: [0.07, 0.13], aspect: [1.1, 1.8], rot: 'velocity',
      sizeOver: fall(0.55), color: ['core', 'accent', 'accent'], glow: 0.47,
    });
    fx.sound('pop', { at, pitch: 0.89 + i * 0.23, volume: 0.44 });
    if (i === count - 1) fx.sound('sparkle', { at, volume: 0.35 });
  }
}

export default defineEffect({
  id: 'water.flash-chain',
  title: 'Water flash chain',
  category: 'water',
  use: 'Center on the waterline to send a chain of reflected flashes from left to right.',
  find: {
    en: ['blue flashes chain across water', 'water flash chain', 'linked splash glints', 'skipping light on water'],
    zh: ['水面连环蓝光', '水花闪光', '水波连锁', '水上光斑'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 1.44, extent: 3, extentMax: 4.05,
  kind: 'glints', objects: [], elemental: true,
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of flashes, with one centered on the impact point.' },
    reach: { default: 3.1, min: 2, max: 4.3, about: 'Distance from the first flash to the last.' },
    crossing: { default: 0.51, min: 0.35, max: 0.7, about: 'Seconds for light to cross the water.' },
    flare: { default: 1.13, min: 0.64, max: 1.62, about: 'Length of each reflected star ray.' },
    radius: { default: 1.29, min: 0.76, max: 1.78, about: 'Reach of the widest ripple at each impact.' },
    depth: { default: 0.41, min: 0.27, max: 0.7, about: 'Depth of the wake relative to its width.' },
    drops: { default: 11, min: 4, max: 20, about: 'Beads of water lifted by each flash.' },
    spray: { default: 5.1, min: 2.6, max: 5.6, about: 'Speed of the spray leaving the surface.' },
  },
  variants: {
    blueImpact: { about: 'A single bright blue flash kicks up a tall spray on impact.',
      colors: ['#168fff', '#1941db', '#58eaff', '#efffff'],
      params: { count: 1, flare: 1.62, radius: 1.78, drops: 20, spray: 5.6 } },
    firefly: { about: 'Tiny green sparks skip quickly over a quiet pond.',
      colors: ['#5dfda7', '#169998', '#fff86b'], params: { count: 4, flare: 0.72, radius: 0.83, spray: 2.7 } },
    twilight: { about: 'Two violet glints send wide ripples across the surface at dusk.',
      colors: ['#ba87ff', '#6341da', '#fe9ec1'], params: { count: 2, crossing: 0.65, depth: 0.62, radius: 1.69 } },
  },
  build: fx => chain(fx, false),
  reduced: fx => chain(fx, true),
});
