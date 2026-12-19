import { defineEffect, keys } from '../../core/index.ts';
import { antLeaf, antVeins, veinWalker } from '../../shapes/leaf-vein-ants.ts';

const tau = 2 * Math.PI;

// A branch starts on the rib and curves toward the leaf tip as it nears the margin.
function point(s: number, lane: number, breadth: number, bow: number): [number, number] {
  const base = 0.085 + (Math.abs(lane) - 1) * 0.17 + (lane < 0 ? 0.034 : 0);
  const run = 0.23 * s * (1.22 - 0.22 * s);
  const t = lane === 0 ? 1.065 * s - 0.085 : base + (1 - 0.63 * base) * run;
  const arch = Math.max(0, Math.sin(Math.PI * t));
  const h = breadth * arch ** 0.82 * (1.1 - 0.31 * t);
  return [-0.78 + 1.72 * t, bow * (t < 0 ? Math.PI * t : arch) + Math.sign(lane) * 0.96 * s * h];
}

export default defineEffect({
  id: 'nature.leaf-vein-ants', category: 'nature', title: 'Ants marching along leaf veins',
  use: 'Place at the centre of a leaf to show a column of foragers exploring the midrib and its side veins.',
  find: {
    en: ['ants marching along leaf veins', 'ants crawling on a leaf', 'ant trail on foliage', 'foragers following the midrib'],
    zh: ['蚂蚁沿着叶脉行进', '叶片上的蚁群', '蚂蚁爬树叶', '沿叶脉觅食'],
  },
  events: ['buff.regen'], kind: 'flock', objects: ['blade', 'veins'],
  timing: 'loop', duration: 6, attack: 0, release: 0.56, extent: 3, extentMax: 3.7,
  params: {
    radius: { default: 2.8, min: 2, max: 3.5, about: 'Half-length of the leaf including the stem.' },
    breadth: { default: 0.53, min: 0.39, max: 0.67, about: 'Width of the two folded sides relative to the blade length.' },
    bow: { default: 0.085, min: -0.12, max: 0.17, about: 'Signed curvature of the central vein.' },
    gauge: { default: 0.025, min: 0.015, max: 0.041, about: 'Thickness of the raised veins under the ants.' },
    count: { default: 5, min: 3, max: 7, about: 'Workers marching along the midrib.' },
    scouts: { default: 3, min: 1, max: 6, about: 'Scouts following separate veins out toward the margin.' },
    size: { default: 0.171, min: 0.123, max: 0.21, about: 'Worker length relative to the leaf, limited by spacing.' },
    pace: { default: 1, min: 1, max: 3, about: 'Whole midrib crossings per cycle.' },
    reach: { default: 1, min: 0.72, max: 1.32, about: 'Spread of the six walking legs.' },
  },
  variants: {
    orchard: { about: 'Slow, large workers inspect a broad green orchard leaf.', speed: 0.72,
      colors: ['#93cd4e', '#216640', '#e3f59a'], params: { breadth: 0.64, count: 3, scouts: 2, size: 0.174 } },
    rush: { about: 'A busy harvest line races down a narrow curled leaf.',
      params: { count: 7, scouts: 5, pace: 2, size: 0.135, breadth: 0.42, bow: -0.11 } },
    copper: { about: 'Widely spread scouts fan out across the golden veins of an autumn leaf.',
      colors: ['#ed8033', '#8e312c', '#ffdb77'], params: { scouts: 6, count: 4, gauge: 0.037, bow: 0.16 } },
  },
  build(fx) {
    const { radius, breadth, bow, gauge, count, scouts, size, pace, reach } = fx.p as
      Record<'radius' | 'breadth' | 'bow' | 'gauge' | 'count' | 'scouts' | 'size' | 'pace' | 'reach', number>;
    const calm = fx.reduced;
    const angle = 0.47 + (fx.rand.next() - 0.5) * 0.18;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const close = { size: keys([0, 1], [0.29, 1], [0.54, 0.75], [0.9, 0]) };
    fx.shape(antLeaf, { name: 'blade', rot: angle, size: radius, color: 'primary', color2: 'secondary',
      color3: 'accent', p: { breadth, bow }, close, glow: 0 });
    fx.shape(antVeins, { name: 'veins', rot: angle, size: radius, color: 'accent', color2: 'core',
      color3: 'primary', p: { breadth, bow, gauge }, close, glow: 0 });

    const density = Math.sqrt(fx.intensity);
    const line = Math.max(2, Math.min(9, Math.round(count * density)));
    const forks = [2, -3, 4, -1, 3, -4, 1, -2];
    const paths = Math.max(1, Math.min(forks.length, Math.round(scouts * density)));
    const offset = fx.rand.next();
    const flip = fx.rand.next() < 0.5 ? 1 : -1;
    for (let i = 0; i < line + paths; i++) {
      const lane = i < line ? 0 : forks[i - line]! * flip;
      const phase = lane ? fx.rand.next() : 1 + offset + (i + 0.1 * (fx.rand.next() - 0.5)) / line;
      const gait = tau * fx.rand.next();
      const cycles = Math.round(pace) * (lane ? 2 : 1);
      const workerSize = Math.min(size, 0.93 / line);
      const scoutSize = Math.min(0.9 * size, workerSize, 0.19 / Math.max(1, reach));
      const length = radius * (lane ? scoutSize : workerSize) * (0.95 + 0.1 * fx.rand.next());
      const progress = (u: number) => {
        if (calm) return 0.12 + 0.76 * (phase % 1) + 0.014 * Math.sin(tau * u + gait);
        return (phase + cycles * u + 0.004 * Math.sin(tau * 4 * u + gait)) % 1;
      };
      const position = (s: number) => point(lane ? 0.18 + 0.79 * s : s, lane, breadth, bow);
      fx.shape(veinWalker, {
        name: lane ? 'scouts' : 'workers', color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
        pos: u => {
          const [x, y] = position(progress(u));
          return [radius * (cos * x - sin * y), radius * (sin * x + cos * y)];
        },
        rot: u => {
          const s = progress(u);
          const [x, y] = position(s - 0.003);
          const [xx, yy] = position(s + 0.003);
          return angle + Math.atan2(yy - y, xx - x);
        },
        size: u => {
          const s = progress(u);
          const end = Math.min(1, Math.min(s, 1 - s) * (lane ? 5 : 13));
          return length * end * end * (3 - 2 * end);
        },
        p: { stride: u => (calm ? 0.2 : 1) * Math.sin(tau * u * (calm ? 1 : 13 * Math.round(pace)) + gait), reach },
        close: { size: keys([0, 1], [0.28, 0]) },
      });
    }
    fx.sound('whoosh', { volume: 0.065 });
  },
});
