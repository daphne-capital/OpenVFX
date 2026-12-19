import { defineEffect, TAU } from '../../core/index.ts';
import { patchFlower, patchLeaves } from '../../shapes/merging-flower-patches.ts';

const smooth = (t: number) => {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
};

export default defineEffect({
  id: 'nature.merging-flower-patches',
  title: 'Blue flower patches merging',
  category: 'nature',
  use: 'Place at the join between two growing beds of wildflowers as they spread into one carpet.',
  find: {
    en: ['blue flower patches merging', 'flower beds growing together', 'wildflower carpet spreading', 'blossoms joining across a gap', 'creeping forget-me-nots'],
    zh: ['蓝色花丛融合', '两片花海连成一片', '野花蔓延', '花团相连', '勿忘我盛开'],
  },
  events: ['spawn'], elemental: true,
  timing: 'once', duration: 3, extent: 2.32, extentMax: 2.94,
  kind: 'growth', objects: [],
  params: {
    spacing: { default: 1.22, min: 1.04, max: 1.52, about: 'Distance from each first flower to the meeting point.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of smaller flowers around each first bloom.' },
    radius: { default: 0.41, min: 0.32, max: 0.49, about: 'Radius of an open flower in the first pair.' },
    petals: { default: 5, min: 4, max: 8, about: 'Number of petals on each flower.' },
    spread: { default: 0.59, min: 0.5, max: 0.71, about: 'Reach of each bed around its first flower.' },
    joinTime: { default: 1.37, min: 0.94, max: 1.72, about: 'Seconds until the last flower begins to open at the seam.' },
    foliage: { default: 1, min: 0.78, max: 1.21, about: 'Size of the leaf fans beneath the flowers.' },
    curve: { default: 0.33, min: 0.12, max: 0.55, about: 'Bend of the two runners on their way to the seam.' },
  },
  variants: {
    cornflower: { about: 'Deep blue, many-petalled cornflowers fill a broad leafy border.', colors: ['#489dff', '#253aa7', '#76cddd', '#f5fcff'], params: { petals: 8, count: 7, spacing: 1.39, foliage: 1.14 } },
    orchard: { about: 'Large pink blossoms open slowly in two loose clusters.', colors: ['#ffabc6', '#a23861', '#87ad61', '#fff1c2'], params: { count: 3, radius: 0.49, joinTime: 1.72, spread: 0.7 } },
    quickStitch: { about: 'Two compact beds knit together quickly along a shallow curve.', speed: 1.3, scale: 0.77, params: { curve: 0.12, spacing: 1.05, joinTime: 0.94, radius: 0.34, petals: 4 } },
  },
  build(fx) {
    const { spacing, count, radius, petals, spread, joinTime, foliage, curve } = fx.p as Record<
      'spacing' | 'count' | 'radius' | 'petals' | 'spread' | 'joinTime' | 'foliage' | 'curve', number>;
    const k = Math.sqrt(fx.intensity);
    const still = fx.reduced;
    const flowers: { x: number; y: number; r: number; at: number; spin: number; end: number; leaves: number }[] = [];
    const plant = (x: number, y: number, r: number, at: number, end: number, leaves: number) => {
      flowers.push({ x: k * x, y: k * y, r: k * r, at, spin: fx.rand.angle(), end, leaves: k * leaves });
    };
    const tilt = fx.rand.range(0.17, 0.32) * (fx.rand.range(0, 1) < 0.5 ? -1 : 1);
    const n = Math.round(count);
    for (const side of [-1, 1]) {
      const cx = spacing * side;
      const cy = side * tilt;
      const start = side > 0 ? 0.08 : 0;
      const trail = (s: number) => cy * (1 - s) + side * curve * Math.sin(TAU * 0.5 * s);
      fx.ribbon({
        name: 'runners', space: 'ground', at: start + joinTime * 0.21, dur: 2.63 - start - joinTime * 0.21,
        path: s => [k * cx * (1 - s), k * trail(s)],
        head: u => smooth(u * (2.63 - start - joinTime * 0.21) / (0.69 * joinTime)),
        width: u => k * radius * 0.29 * (1 - smooth((u - 0.73) / 0.27)),
        taper: s => 1 - 0.49 * s, color: ['secondary', 'accent', 'primary'],
      });
      plant(cx, cy, radius, start, 2.58 + start, spread + radius * 0.9);
      for (const s of [0.48, 0.74]) {
        plant(cx * (1 - s), trail(s) - side * (s < 0.5 ? 0.38 : -0.13), radius * (s < 0.5 ? 0.75 : 0.87),
          joinTime * (0.21 + s * 0.76), 2.63 + s * 0.25, 0);
      }
    }
    plant(0, 0, radius * 1.32, joinTime, 2.96, radius * 1.83);
    for (const b of flowers.filter(f => f.leaves > 0)) {
      const at = Math.max(0, b.at - 0.18);
      const dur = b.end - at;
      fx.shape(patchLeaves, {
        name: 'leaves', space: 'ground', at, dur, pos: [b.x, b.y], rot: b.spin,
        size: u => b.leaves * foliage * (0.55 + 0.45 * smooth(u * dur / 0.59)),
        color: 'secondary', color2: 'accent', color3: 'primary',
        p: { breadth: 0.177 * foliage, growth: u => smooth(u * dur / 0.52) * smooth((1 - u) * dur / 0.64) },
      });
    }
    for (const side of [-1, 1]) {
      const at = joinTime * 0.21 + (side > 0 ? 0.08 : 0);
      const dur = 2.52 - at;
      const reach = spread * fx.rand.range(0.93, 1.02);
      const small = Math.min(radius * 0.77, reach * Math.sin(Math.PI / n) * 1.08);
      const box = (reach + small) * 1.1;
      const open = (u: number) => smooth(u * dur / 0.53);
      fx.shape(patchFlower, {
        name: 'florets', space: 'ground', at, dur, pos: [side * spacing * k, side * tilt * k], rot: fx.rand.angle(),
        size: u => box * k * (0.57 + 0.43 * open(u)) * smooth((1 - u) * dur / 0.51),
        color: 'primary', color2: 'accent', color3: 'core', glow: 0.035,
        p: { petals: Math.round(petals), count: n, orbit: reach / box, open,
          bloom: u => small / box * (0.01 + 0.99 * open(u)), turn: u => still ? 0 : 0.36 * open(u) },
      });
    }
    for (const b of flowers) {
      const dur = b.end - b.at;
      const open = (u: number) => smooth(u * dur / (still ? 0.57 : 0.41));
      fx.shape(patchFlower, {
        name: b.at === joinTime ? 'seamBloom' : 'flowers', space: 'ground', at: b.at, dur,
        pos: [b.x, b.y], rot: u => b.spin + (still ? 0 : 0.36 * open(u)),
        size: u => b.r * open(u) * smooth((1 - u) * dur / 0.55) * (still ? 1 : 1 + 0.12 * Math.sin(Math.PI * open(u))),
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.035,
        p: { petals: Math.round(petals), open },
      });
    }
    fx.sound('whoosh', { volume: 0.14, pitch: 1.15 });
    fx.sound('sparkle', { at: joinTime, volume: 0.3, pitch: 1.24 });
  },
});
