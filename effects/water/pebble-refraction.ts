import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { gravelWave, poolEntry } from '../../shapes/pebble-refraction.ts';

export default defineEffect({
  id: 'water.pebble-refraction',
  title: 'Splash over submerged pebbles',
  category: 'water',
  use: 'Place at a shallow water impact to bend the outlines of submerged pebbles under each passing splash ring.',
  find: {
    en: ['water splash rings bending pebbles', 'refracted river stones', 'ripples over gravel', 'shallow pool distortion', 'pond splash rings'],
    zh: ['水花涟漪扭曲鹅卵石', '水底卵石折射', '浅水波纹', '石子落水', '河床水波'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 1.42, extent: 2.65, extentMax: 3.3,
  kind: 'rings', objects: ['pebbles', 'weight'],
  params: {
    radius: { default: 2.55, min: 1.95, max: 3.25, about: 'Half-width of the shallow patch swept by the waves.' },
    depth: { default: 0.64, min: 0.43, max: 0.92, about: 'Apparent depth of the water plane relative to its width.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of successive crests from the impact.' },
    gap: { default: 0.195, min: 0.145, max: 0.24, about: 'Spacing of the crests as a fraction of the patch radius.' },
    width: { default: 0.058, min: 0.033, max: 0.085, about: 'Thickness of the bright water lips.' },
    bend: { default: 0.064, min: 0.012, max: 0.095, about: 'Strength of the lens bending the pebbles under each crest.' },
    gravel: { default: 3.5, min: 2.6, max: 5, about: 'Number of pebble rows per radius of the bed.' },
    mass: { default: 0.34, min: 0.22, max: 0.94, about: 'Impact size and immersion time, from a stone to a heavy crate above 0.65.' },
    height: { default: 1, min: 0.52, max: 1.42, about: 'Height of the curling splash fingers and their spray.' },
    drops: { default: 16, min: 6, max: 32, about: 'Number of drops thrown above the impact.' },
  },
  variants: {
    heavyCrate: {
      about: 'A cross-braced cargo crate plunges into the pool with a tall double fan and broad foam rings.',
      params: { mass: 0.92, radius: 3.05, width: 0.08, height: 1.32, drops: 29, count: 4 },
      parts: { weight: { colors: ['#91502b', '#e69c50', '#ffdf98'] } }, shake: 1.4, pitch: 0.68,
    },
    rainDrop: {
      about: 'A small rain impact sends two fine ripples over a fine gravel bed.',
      params: { count: 2, height: 0.54, drops: 7, gravel: 4.9, width: 0.036, bend: 0.025 },
      parts: { weight: { off: true } }, scale: 0.68, speed: 1.23,
    },
    tidePool: {
      about: 'Broad jade lenses roll slowly over large stones seen almost from above.',
      params: { depth: 0.9, gravel: 2.7, gap: 0.235, bend: 0.09, height: 0.7 },
      colors: ['#35daba', '#12657b', '#83e7b3', '#effffe'], speed: 0.78,
    },
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const radius = p.radius * (0.82 + 0.18 * k);
    const box = p.mass > 0.65;
    const plunge = 0.07 + p.mass * 0.125;
    const phase = fx.rand.next() * Math.PI * 2;
    const rings = Math.round(p.count);
    const front = (u: number) => {
      const t = Math.max(0, (u * 1.31 - plunge) / (1.31 - plunge));
      return (0.97 + (rings - 1) * p.gap) * (1.32 * t - 0.32 * t * t);
    };
    const water = { phase, rings, gap: p.gap, width: p.width, grain: p.gravel, bend: p.bend, front };
    const plane = [radius, radius * p.depth] as const;
    fx.shape(gravelWave, {
      name: 'pebbles', space: 'ground', dur: 1.31, size: plane,
      color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { ...water, bed: 1, life: keys([0, 0.24], [0.09, 1], [0.62, 1], [0.91, 0], [1, 0]) },
    });
    // The waterline cuts the sinking weight from the bottom, while the
    // leading wave and the two fans start exactly at surface contact.
    const sink = plunge + 0.19 + p.mass * 0.28;
    const contact = plunge / sink;
    fx.shape(poolEntry, {
      name: 'weight', dur: sink, size: 0.16 + p.mass * 0.83,
      pos: u => [0, p.mass * (0.4 + 1.48 * (1 - Math.min(1, u / contact) ** 2) - 0.97 * Math.max(0, (u - contact) / (1 - contact)))],
      rot: ramp(-0.18, 0.1), color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { box: box ? 1 : 0, level: keys([0, -1], [contact, -0.7], [0.92, 0.86], [1, 1]) },
    });
    fx.shape(gravelWave, {
      name: 'rings', space: 'ground', dur: 1.31, size: plane,
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.38,
      p: { ...water, life: keys([0, 1], [0.57, 1], [0.95, 0], [1, 0]) },
    });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const reach = (0.73 + 0.32 * i + 0.12 * fx.rand.next()) * (0.88 + p.mass * 0.4);
        const height = p.height * (1.19 - 0.31 * i + 0.18 * fx.rand.next());
        fx.ribbon({
          name: 'splash', at: plunge + i * 0.028, dur: 0.36 + 0.04 * i, segments: 14,
          path: (s, u) => [
            side * (p.mass * 0.28 + reach * (s * s * 0.72 + 0.5 * u) * ease.outCubic(u)),
            height * s * (1.32 - 0.46 * s * s) * Math.sin(Math.PI * ease.out(u)) - 0.08,
          ],
          width: keys([0, 0], [0.19, 0.31 + 0.15 * p.mass], [0.53, 0.21], [1, 0]),
          taper: s => (1 - s) * (1 - 0.42 * Math.sin(s * Math.PI)) + 0.17,
          color: ['secondary', 'primary', 'core'], glow: 0.3,
        });
      }
      fx.sprites({
        name: 'drops', sprite: 'drop', at: plunge + 0.032, emit: 0.095,
        count: Math.round(p.drops * fx.intensity * 0.5), from: { shape: 'ring', r: 0.09, at: [side * 0.38 * p.mass, 0.08] },
        dir: Math.PI / 2 - side * 0.58, spread: 0.48, speed: [3.9 * p.height, 6.4 * p.height],
        gravity: 21 * p.height, life: [0.32, 0.56], drag: 0.85, rot: 'velocity',
        size: [0.051, 0.105], aspect: [1.1, 1.85], sizeOver: keys([0, 0.5], [0.22, 1], [0.68, 0.83], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.45,
      });
    }
    fx.feel({ shake: 0.12 * p.mass, at: plunge });
    fx.sound('pop', { at: plunge, pitch: 1.24 - 0.51 * p.mass, volume: 0.63 });
    fx.sound('rain', { at: plunge + 0.055, volume: 0.37, pitch: 1.34 });
  },
});
