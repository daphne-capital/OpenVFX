import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { tinDrip, tinFoam, tinPan } from '../../shapes/water-tin-pan-fizz.ts';

export default defineEffect({
  id: 'water.tin-pan-fizz',
  title: 'Tin pan fizz',
  category: 'water',
  use: 'Place at the centre of a hot pan for a few drops of water that spit, bubble and boil away.',
  find: {
    en: ['drips fizzing on tin pans', 'water sizzling on hot metal', 'droplets sputtering in a skillet', 'steam from a hot pan'],
    zh: ['水滴落在热铁锅上滋滋作响', '锡盘水滴冒泡', '锅底水珠蒸发', '热锅溅水'],
  },
  events: ['water.splash'],
  kind: 'drops',
  objects: ['pan'],
  elemental: true,
  timing: 'once',
  duration: 1.84,
  extent: 1.88,
  extentMax: 2.34,
  center: [0, 0.7],
  params: {
    radius: { default: 1.8, min: 1.38, max: 2.25, about: 'Half-span of the pan including its handles.' },
    depth: { default: 0.42, min: 0.24, max: 0.58, about: 'How far the stamped sides turn down below the rim.' },
    height: { default: 2.05, min: 1.2, max: 2.55, about: 'Height of the incoming beads above the hot metal.' },
    flight: { default: 0.36, min: 0.25, max: 0.46, about: 'Seconds from the first sight of a drop to its impact.' },
    bead: { default: 0.18, min: 0.12, max: 0.24, about: 'Width of each drop measured from its centre.' },
    drops: { default: 3, min: 2, max: 5, about: 'Number of drops landing in quick succession.' },
    count: { default: 11, min: 5, max: 19, about: 'Bubbles spitting from each patch of boiling water.' },
    steam: { default: 1.14, min: 0.66, max: 1.72, about: 'Height of the curling steam above each wet spot.' },
  },
  variants: {
    copper: {
      about: 'Two fat drops boil slowly in a deep copper cooking pot.',
      colors: ['#ffb653', '#8a3827', '#ffe2b9'], speed: 0.83,
      params: { drops: 2, depth: 0.58, bead: 0.24, steam: 1.6 },
    },
    spatter: {
      about: 'A quick shower of tiny beads skitters across a wide, shallow tray.',
      params: { drops: 5, count: 16, bead: 0.13, depth: 0.25, radius: 2.14, flight: 0.27, steam: 0.76 }, speed: 1.2,
    },
    griddle: {
      about: 'Use the bubbling water and high wisps alone over an existing griddle.',
      objects: false, params: { steam: 1.68, count: 18, height: 1.48 }, colors: ['#44cbff', '#3169dc', '#a1fcea'],
    },
  },
  build(fx) {
    const { radius, depth, height, flight, bead, drops, count, steam } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(drops);
    const span = radius * k;
    const appear = keys([0, 0.72], [0.09, 1], [0.79, 1], [0.85, 0.83], [0.91, 0.37], [0.96, 0], [1, 0]);
    fx.shape(tinPan, {
      name: 'pan', size: [u => span * appear(u), u => 0.52 * span * appear(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', p: { depth }, glow: 0,
    });

    for (let i = 0; i < n; i++) {
      const start = 0.66 * i / (n - 1);
      const hit = start + flight;
      const x = span * (i === 0 ? -0.19 : i % 2 ? 0.28 : -0.04) + span * fx.rand.range(-0.09, 0.09);
      const y = fx.rand.range(-0.042, 0.042) * span;
      const r = bead * k * fx.rand.range(0.88, 1.12);
      const reach = Math.min(0.3 * span, 3.1 * r);
      const curl = fx.rand.range(0, 6.28);
      const drift = 0.5 * fx.look.wind * flight * flight;
      const g = fx.look.gravity;
      // Aim the incoming bead into the wind so its tip meets the sound and splash together.
      fx.shape(tinDrip, {
        name: 'drops', at: start, dur: flight, color: 'primary', color2: 'secondary', color3: 'core',
        pos: u => [x - drift * (1 - u * u), y + height * k * (1 - g * u * u) + r * 0.65],
        size: [keys([0, 0], [0.17, r], [0.86, r * 0.83], [1, r * 1.18]),
          keys([0, 0], [0.18, r * 1.16], [0.88, r * 1.76], [1, r * 0.62])],
        p: { taper: ramp(0.28, 0.75) }, glow: 0.13,
      });
      fx.shape(ring, {
        name: 'sizzle', at: hit, dur: 0.38, pos: [x, y], size: [reach * 1.36, reach * 0.46],
        color: 'core', color2: 'primary', glow: 0.26, alpha: fall(0.44),
        p: { radius: ramp(0.1, 0.66, ease.outCubic), width: ramp(0.28, 0.03, ease.out) },
      });
      fx.shape(tinFoam, {
        name: 'fizz', at: hit, dur: 0.4, pos: [x, y], size: [reach, reach * 0.6],
        color: 'accent', color2: 'core', glow: 0.22, p: { spacing: fx.rand.range(0.41, 0.49) },
      });
      fx.sprites({
        name: 'fizz', at: hit, from: { shape: 'line', from: [x - reach * 0.56, y], to: [x + reach * 0.56, y] },
        sprite: 'ring', count: count * fx.intensity, emit: 0.25, life: [0.15, 0.33],
        gravity: -4 * k, dir: Math.PI / 2, spread: 1.6, speed: [0.31 * k, 1.28 * k],
        size: [0.33 * r, 0.72 * r], sizeOver: keys([0, 0.24], [0.43, 1], [0.78, 0.87], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.24,
      });
      fx.sprites({
        name: 'spit', at: hit, from: { shape: 'point', at: [x, y] }, sprite: 'mote', count: Math.ceil(count * 0.55) * fx.intensity,
        gravity: 22 * k, dir: Math.PI / 2, spread: 1.8, speed: [3.7 * k, 5.25 * k], life: [0.19, 0.32],
        size: [0.26 * r, 0.49 * r], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 0.35,
      });
      fx.ribbon({
        name: 'steam', at: hit + 0.065, dur: 0.61,
        path: (s, u) => [x + k * (0.07 + 0.11 * s) * Math.sin(10.5 * s - 3 * u + curl), y + s * steam * k],
        head: ramp(0.02, 1, ease.outCubic), tail: keys([0, 0], [0.48, 0.035], [0.75, 0.4], [1, 1]),
        width: keys([0, 0], [0.26, r * 0.78], [0.62, r * 0.57], [1, 0]), taper: s => Math.sin(Math.PI * s),
        color: ['primary', 'core', 'accent'], glow: 0.16, segments: 18,
      });
      fx.sound('pop', { at: hit, pitch: 1.35 + 0.14 * i, volume: 0.36 });
    }
  },
});
