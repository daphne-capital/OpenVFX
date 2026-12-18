import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { riverCobble } from '../../shapes/river-cobble.ts';

export default defineEffect({
  id: 'earth.river-stone-dust',
  title: 'Dust swept off river stones',
  category: 'earth',
  use: 'Place at a heavy impact on a dry riverbed to sweep fine dust off smooth stones toward the right.',
  find: {
    en: ['dust swept off river stones', 'wind blowing silt off pebbles', 'dry riverbed dust', 'brush dirt from smooth rocks'],
    zh: ['风吹起河石上的尘土', '扫去鹅卵石上的灰尘', '干河床扬尘', '碎石浮尘'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.25,
  extent: 1.95,
  extentMax: 2.7,
  center: [0.36, 0.48],
  kind: 'vapour',
  objects: ['stones'],
  params: {
    radius: { default: 0.71, min: 0.48, max: 0.87, about: 'Radius of the largest cobble and spacing of the river stones.' },
    depth: { default: 0.48, min: 0.32, max: 0.68, about: 'Height of each water-worn stone relative to its width.' },
    speed: { default: 3.1, min: 1.65, max: 4.6, about: 'Initial speed of the dust blowing across the stones.' },
    lift: { default: 2.6, min: 0.75, max: 4.4, about: 'Buoyancy of the fine silt after it clears each stone.' },
    count: { default: 12, min: 5, max: 22, about: 'Density of dust tufts and grit released from the impact.' },
    tuft: { default: 0.16, min: 0.09, max: 0.23, about: 'Half width of the loose puffs in the dust cloud.' },
    sweep: { default: 0.29, min: 0.14, max: 0.42, about: 'Seconds between clearing the first stone and the last.' },
  },
  variants: {
    dryGust: { about: 'A fast ochre gust strips dense powder from the dry riverbed.', colors: ['#dda669', '#715248', '#ffdf9d'], params: { speed: 4.4, count: 20, sweep: 0.16 }, speed: 1.2 },
    fineSilt: { about: 'Fine pale silt hangs high over a bed of low slate pebbles.', colors: ['#a8c3ce', '#42506d', '#e1ede8'], params: { depth: 0.34, lift: 4.2, speed: 1.9, tuft: 0.2 }, speed: 0.8 },
    lightBrush: { about: 'A small quiet brush sends just a few grains skimming over the rocks.', scale: 0.75, params: { count: 5, tuft: 0.1, lift: 0.9, sweep: 0.39 }, parts: { gust: { off: true } } },
  },
  build(fx) {
    const { radius, depth, speed, lift, count, tuft, sweep } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const bed = radius * k;
    const flat = fx.look.solid > 0;
    const stones = [
      [ -0.24, 0.03, 1, 0.08, 0.33 ],
      [ -1.24, -0.13, 0.62, -0.09, -0.36 ],
      [ 0.84, -0.1, 0.74, 0.11, 0.2 ],
      [ 0.16, -0.32, 0.47, -0.06, -0.21 ],
    ] as const;
    for (const [x, y, r, lean, seam] of stones) {
      fx.shape(riverCobble, {
        name: 'stones', dur: 1.15, pos: [x * bed, y * bed],
        size: keys([0, 0.68 * r * bed], [0.09, r * bed], [0.7, r * bed], [0.94, 0]),
        color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
        p: { depth, lean, seam },
      });
    }
    // Each crown sheds its own load when the gust reaches it. Coarse grit drops back first.
    for (const i of [1, 0, 2]) {
      const [x, y, r] = stones[i]!;
      const at = 0.05 + sweep * (x + 1.24) / 2.08;
      const top = (y + 0.8 * depth * r) * bed;
      fx.ribbon({
        name: 'dust', at, dur: 0.55,
        path: (s, u) => [bed * (x + r * (s - 0.52)) + k * speed * 0.23 * s * s,
          top + bed * r * (0.06 - 0.45 * depth * (s - 0.5) ** 2)
            + k * (0.16 * Math.sin(s * Math.PI) * u + lift * 0.15 * s ** 3)],
        head: ramp(0, 1, ease.outCubic), tail: u => u * u,
        width: u => tuft * k * (1.28 - 0.32 * u) * Math.sin(Math.PI * u),
        taper: s => Math.sin(Math.PI * s) * (0.79 + 0.21 * Math.cos(23 * s)),
        color: ['primary', 'accent', 'core'], glow: 0,
      });
    }
    // Free particles come from the point of impact between the stones.
    fx.sprites({
      name: 'dust', at: 0.07, sprite: 'puff', count: count * 2.6 * fx.intensity, emit: sweep + 0.08,
      life: [0.38, 0.65], dir: 0.35, spread: 0.56, speed: [0.54 * speed * k, speed * k], drag: 2.5,
      gravity: -lift * k, size: [tuft * 0.62 * k, tuft * 1.35 * k], aspect: [1.08, 1.65],
      sizeOver: keys([0, 0.32], [0.4, 1], [0.68, 0.88], [1, 0]),
      color: ['primary', 'accent', 'secondary'], alpha: flat ? 0.69 : 0.88, alphaOver: fall(0.42), glow: 0,
    });
    fx.sprites({
      name: 'grit', at: 0.09, sprite: 'mote', count: count * 2.5 * fx.intensity, emit: sweep,
      life: [0.28, 0.56], dir: 0.65, spread: 0.53, speed: [0.68 * speed * k, speed * 1.34 * k],
      gravity: 6.8 * k, drag: 2, size: [0.034 * k, 0.075 * k], sizeOver: fall(0.48),
      color: ['core', 'accent', 'primary'], glow: 0.12,
    });
    for (let j = 0; j < 2; j++) {
      fx.ribbon({
        name: 'gust', at: 0.015 + j * 0.08, dur: sweep + 0.29,
        path: (s, u) => [bed * (-1.85 + 3.3 * s) + 0.2 * speed * k * s * s,
          bed * (0.1 + depth * (0.8 + j * 0.34) + 0.13 * Math.sin(s * 6 - u * 2) + 0.7 * s ** 4)],
        head: ramp(0, 1, ease.out), tail: u => u * u,
        width: u => (0.055 - 0.017 * j) * k * Math.sin(Math.PI * u), taper: s => Math.sin(Math.PI * s),
        color: ['primary', 'core', 'accent'], glow: 0.08,
      });
    }
    fx.sound('whoosh');
  },
});
