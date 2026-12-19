import { defineEffect, ease, keys } from '../../core/index.ts';
import { iceVault } from '../../shapes/ice-vault.ts';

type Point = [number, number];

function trace(points: Point[], s: number): Point {
  const t = s * (points.length - 1);
  const i = Math.min(Math.floor(t), points.length - 2);
  const [x, y] = points[i]!;
  const [x1, y1] = points[i + 1]!;
  return [x + (x1 - x) * (t - i), y + (y1 - y) * (t - i)];
}

export default defineEffect({
  id: 'ice.dome-cracks',
  title: 'Cracking ice dome',
  category: 'ice',
  use: 'Place at the centre of a frozen barrier’s footprint when a blow sends branching cracks across its curved shell.',
  find: {
    en: ['ice dome cracking lines', 'fractured ice shield', 'frost barrier cracks', 'ice shell splintering', 'frozen dome hit'],
    zh: ['冰罩裂纹', '冰穹开裂', '寒冰护盾破裂', '冰壳龟裂', '冰霜屏障受击'],
  },
  events: ['shield.hit', 'shield.break'],
  elemental: true,
  kind: 'branch',
  objects: [],
  timing: 'once',
  duration: 1.38,
  extent: 2.32,
  extentMax: 3.18,
  center: [0, 0.76],
  params: {
    radius: { default: 2, min: 1.3, max: 2.7, about: 'Radius of the footprint and spread of the cracks.' },
    height: { default: 1, min: 0.72, max: 1.24, about: 'Height of the crown relative to the footprint radius.' },
    count: { default: 7, min: 4, max: 10, about: 'Number of deep fractures radiating from the impact.' },
    width: { default: 0.023, min: 0.014, max: 0.038, about: 'Opening of a split as a fraction of the radius.' },
    bend: { default: 0.075, min: 0.028, max: 0.125, about: 'Sideways deflection at each fracture joint.' },
    spreadTime: { default: 0.38, min: 0.17, max: 0.55, about: 'Seconds for a long fracture to reach the edge.' },
    frost: { default: 0.16, min: 0.06, max: 0.3, about: 'Depth of the frost crust at the foot of the dome.' },
    chips: { default: 10, min: 4, max: 20, about: 'Number of splinters shed by the first impact.' },
  },
  variants: {
    hairline: { about: 'A slow stress fracture opens just a few fine seams on a tall shield.', params: { count: 4, width: 0.014, height: 1.2, spreadTime: 0.54, chips: 4 } },
    crushed: { about: 'A hard blow crazes a shallow cap and sprays ice chips.', params: { count: 10, width: 0.032, height: 0.76, bend: 0.11, spreadTime: 0.18, chips: 20 }, speed: 1.18 },
    permafrost: { about: 'A broad bank of dark glacier ice carries a heavy white crust.', colors: ['#57bcec', '#163378', '#c0faff', '#ffffff'], params: { radius: 2.6, frost: 0.3, bend: 0.045 }, speed: 0.81 },
    sparklingShield: {
      about: 'A blue ice shield rises with a frosted rim and a spray of silver sparkles across its unbroken shell.',
      colors: ['#68dfff', '#2256a9', '#cefbff', '#ffffff'], speed: 0.55, glow: 2, density: 1.7,
      params: { frost: 0.23, chips: 20 },
      parts: { cracks: { off: true }, forks: { off: true }, chips: { size: 1.4, speed: 0.58, stretch: [1.25, 1] } },
    },
  },
  build(fx) {
    const { radius, height, count, width, bend, spreadTime, frost, chips } = fx.p as Record<
      'radius' | 'height' | 'count' | 'width' | 'bend' | 'spreadTime' | 'frost' | 'chips', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const h = r * height;
    const flat = fx.look.solid > 0;
    const hitX = fx.rand.range(-0.23, 0.18);
    const hitY = fx.rand.range(0.39, 0.59);
    const hit: Point = [hitX * r, hitY * h];
    const life = 1.26;
    const close = keys([0, 1], [0.91, 1], [1, 0]);
    fx.shape(iceVault, {
      name: 'dome', dur: life, pos: [0, h * 0.38], size: [1.1 * r, 0.71 * h],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.08,
      alpha: close,
      p: {
        rim: flat ? 0.074 : 0.057, frost,
        level: keys([0, -0.12], [0.12, 1.13], [0.67, 1.13], [0.94, -0.38], [1, -0.38]),
        gleam: keys([0, -0.9], [0.29, 0.44], [0.8, 0.86], [1, 1.3]),
      },
    });

    // Each spoke lands on the curved silhouette or the foreshortened front lip.
    const n = Math.round(count);
    const start = 0.16;
    const weight = width * r * (flat ? 1.82 : 1.35);
    const phase = fx.rand.range(-0.24, 0.24);
    for (let i = 0; i < n; i++) {
      const angle = (i + phase + fx.rand.range(-0.14, 0.14)) * Math.PI * 2 / n;
      const dx = Math.cos(angle) * 0.97 - hitX;
      const dy = Math.sin(angle) * (angle < 0 || angle > Math.PI ? 0.21 : 0.97) - hitY;
      const side = i % 2 === 0 ? 1 : -1;
      const point = (s: number, drift: number): Point => {
        const x = hitX + dx * s - dy * drift * side;
        const y = hitY + dy * s + dx * drift * side;
        // Keep even long offshoots under the arch and above the curved front lip.
        const norm = Math.max(1, Math.hypot(x, y < 0 ? y / 0.24 : y) / 0.97);
        return [r * x / norm, h * y / norm];
      };
      const j = bend * fx.rand.range(0.68, 1.14);
      const path = [hit, point(0.19, j * 0.46), point(0.34, -j * 0.52), point(0.52, j),
        point(0.69, j * 0.32), point(0.78, -j * 0.64), point(1, 0)];
      const at = start + fx.rand.range(0, 0.075);
      const travel = spreadTime * fx.rand.range(0.72, 1);
      const end = 0.88 + 0.085 * (1 - dy);
      const dur = end - at;
      const head = (u: number) => ease.out(Math.min(1, u * dur / travel));
      const aperture = keys([0, 0.52], [0.17, 1.28], [0.39, 1], [0.8, 0.96], [0.9, 0.79], [1, 0]);
      const seam = {
        name: 'cracks', at, dur, head, segments: 18, path: (s: number) => trace(path, s),
        taper: (s: number) => 1.08 - 0.64 * s + 0.12 * Math.sin(6 * Math.PI * s),
      };
      fx.ribbon({ ...seam, color: flat ? 'ink' : 'secondary', width: u => weight * 1.86 * aperture(u), glow: 0 });
      fx.ribbon({ ...seam, color: ['core', 'accent', 'core'], width: u => weight * 1.14 * aperture(u), glow: 0.36 });

      // A shorter fault grows out of a corner only after the main split arrives there.
      const fork = fx.rand.range(0.105, 0.26);
      const reach = fx.rand.range(0.64, 0.83);
      const branch = [path[3]!, point(0.55, j + fork * 0.48), point(reach - 0.065, j + fork * 0.61), point(reach, j + fork)];
      const delay = travel * 0.32;
      fx.ribbon({
        name: 'forks', at: at + delay, dur: dur - delay, segments: 9, path: s => trace(branch, s),
        head: u => ease.out(Math.min(1, u * (dur - delay) / (travel * 0.56))),
        taper: s => 1 - s * s, width: u => weight * 0.85 * aperture(u), color: ['core', 'accent'], glow: 0.24,
      });
    }
    fx.sprites({
      name: 'chips', at: start, count: chips * fx.intensity, from: { shape: 'point', at: hit },
      sprite: 'shard', life: [0.23, 0.56], speed: [0.6 * r, 1.78 * r], gravity: 4.3 * r, drag: 1.7,
      size: [0.022 * r, 0.051 * r], aspect: [1.2, 2.6], sizeOver: keys([0, 0.54], [0.14, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.45,
    });
    fx.sound('hit', { at: start, pitch: 1.5, volume: 0.68 });
    fx.feel({ at: start, shake: 0.09 });
  },
});
