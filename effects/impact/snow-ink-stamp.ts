import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import { snowBed, winterPrint } from '../../shapes/snow-ink-stamp.ts';

type Point = [number, number];

export default defineEffect({
  id: 'impact.snow-ink-stamp', category: 'impact', title: 'Snow cracking around an ink stamp',
  use: 'Play at the contact point of a winter seal to split the snow around its intact ink impression.',
  find: {
    en: ['snow cracking around ink stamp', 'snowflake seal impression', 'fractured snow crust', 'ink print in powder'],
    zh: ['印章周围积雪开裂', '雪花印记', '雪地盖章', '积雪裂纹'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.32, extent: 2.14, extentMax: 2.76,
  kind: 'branch', objects: ['snow'],
  params: {
    radius: { default: 2, min: 1.45, max: 2.45, about: 'Half-span of the patch of snow in units.' },
    seal: { default: 0.37, min: 0.27, max: 0.48, about: 'Radius of the stamp relative to the patch.' },
    cracks: { default: 8, min: 4, max: 12, about: 'Number of outward splits in the crust.' },
    gap: { default: 0.055, min: 0.03, max: 0.078, about: 'Width of a split at the imprint relative to the patch.' },
    spread: { default: 0.29, min: 0.14, max: 0.48, about: 'Seconds for the longest split to reach the rim.' },
    powder: { default: 33, min: 12, max: 62, about: 'Loose snow grains kicked off the lip.' },
    weight: { default: 1, min: 0.72, max: 1.24, about: 'Thickness of ink in the border and snowflake.' },
    offset: { default: 0.047, min: 0.02, max: 0.18, about: 'Cast shadow distance as a fraction of the seal radius.' },
  },
  variants: {
    dryInk: {
      about: 'Fine cracks fork through dried ink around a dark spot for a mushroom stem.',
      colors: { core: '#242431', accent: '#373747', secondary: '#282836', primary: '#282835' },
      parts: {
        powder: { off: true }, shadow: { off: true },
        cracks: { colors: { secondary: '#c5b499', accent: '#756d67' } },
      },
      params: { seal: 0.31, cracks: 9, gap: 0.042, spread: 0.44 }, speed: 0.78,
    },
    dryingSepia: {
      about: 'A round seal lands in dark wet ink and dries to a warm sepia brown.',
      colors: { secondary: '#531c1b', primary: '#74271e', dark: '#894016' },
      parts: { snow: { off: true }, cracks: { off: true }, powder: { off: true }, print: { speed: 2.15 } },
      params: { radius: 2.4, seal: 0.48, weight: 1.18, offset: 0.02 }, speed: 0.76,
    },
    redInk: {
      about: 'A large red rubber stamp with a dark offset shadow on the surface beneath.',
      colors: { secondary: '#de172d', primary: '#971229', dark: '#351825' },
      parts: { snow: { off: true }, cracks: { off: true }, powder: { off: true } },
      params: { radius: 2.45, seal: 0.48, weight: 1.12, offset: 0.098 },
    },
    permafrost: {
      about: 'Heavy blue ice breaks in broad slow wedges around a small seal.',
      colors: ['#77bcdf', '#102b51', '#3089b5', '#e7faff'],
      params: { seal: 0.28, gap: 0.064, cracks: 5, spread: 0.47, powder: 15 },
    },
    flurry: {
      about: 'A quick silver print throws a dense spray over hairline fractures.',
      colors: ['#b9d5ff', '#503c78', '#8175b0', '#fffaff'],
      params: { radius: 1.65, cracks: 12, gap: 0.031, powder: 61, spread: 0.16, seal: 0.43 },
    },
  },
  build(fx) {
    const { radius, seal, cracks, gap, spread, powder, weight, offset } = fx.p as Record<
      'radius' | 'seal' | 'cracks' | 'gap' | 'spread' | 'powder' | 'weight' | 'offset', number>;
    const R = radius * Math.sqrt(fx.intensity);
    const grain = fx.rand.range(0.1, 6);
    const turn = fx.rand.range(-0.38, 0.38);
    const start = fx.rand.angle();
    const press = 0.088;
    const end = 1.23;
    const close = (t: number) => {
      const v = Math.min(1, Math.max(0, (t - 0.81) / (end - 0.81)));
      return 1 - v * v * (3 - 2 * v);
    };
    const land = keys([0, fx.reduced ? 1 : 1.22], [0.055, 0.97], [0.117, 1], [1, 1]);
    const size = (u: number) => R * seal * land(u) * close(press + u * (end - press));
    fx.shape(snowBed, {
      name: 'snow', space: 'ground', dur: end, glow: 0,
      size: u => R * close(u * end) * ease.outCubic(Math.min(1, u * 15)),
      material: 'ice', color: 'core', color2: 'accent', color3: 'secondary',
      p: { seat: seal, grain, press: u => Math.min(1, Math.max(0, (u * end - press) * 12)) },
    });

    // Each branch starts at an actual knee of the parent, after the tip has passed it.
    const count = Math.round(cracks);
    for (let i = 0; i < count; i++) {
      const angle = start + TAU * (i + fx.rand.range(-0.24, 0.24)) / count;
      const x = Math.cos(angle), y = Math.sin(angle);
      const reach = fx.rand.range(0.69, 0.84) - seal;
      const at = press + fx.rand.range(0.024, 0.105);
      const run = spread * fx.rand.range(0.65, 1);
      const side = fx.rand.sign();
      const point = (s: number, w: number): Point => [x * (seal + reach * s) - y * w, y * (seal + reach * s) + x * w];
      const bend = side * fx.rand.range(0.038, 0.078);
      const knee = point(0.4, -bend * 0.43);
      const trunk = [point(-0.058, 0), point(0.19, bend * 0.67), knee, point(0.57, bend),
        point(0.81, -bend * 0.18), point(1, bend * 1.14)];
      const fork = [knee, point(0.5, -bend * 2), point(0.69, -bend * 1.95), point(0.81, -bend * 3.3)];
      for (const line of [trunk, fork]) {
        const branch = line === fork;
        const begin = at + (branch ? run * 0.43 : 0);
        const dur = end - begin;
        fx.ribbon({
          name: 'cracks', space: 'ground', at: begin, dur, segments: (line.length - 1) * 4,
          head: u => Math.min(1, u * dur / (run * (branch ? 0.6 : 1))),
          path: (s, u) => {
            const f = s * (line.length - 1);
            const n = Math.min(line.length - 2, Math.floor(f));
            const [ax, ay] = line[n]!;
            const [bx, by] = line[n + 1]!;
            const r = R * close(begin + u * dur);
            return [r * (ax + (bx - ax) * (f - n)), r * (ay + (by - ay) * (f - n))];
          },
          width: u => R * gap * (branch ? 0.57 : 1) * close(begin + u * dur),
          taper: s => 1.11 - 0.98 * s, color: ['secondary', 'secondary', 'accent'], glow: 0,
        });
      }
    }
    const face = { space: 'ground' as const, at: press, dur: end - press, size, rot: turn, glow: 0 };
    fx.shape(winterPrint, {
      ...face, name: 'shadow', pos: u => [size(u) * offset, -size(u) * offset],
      color: 'dark', color2: 'dark', alpha: fx.look.solid > 0 ? 1 : 0.58, p: { grain, weight, tooth: 0.024 },
    });
    fx.shape(winterPrint, {
      ...face, name: 'print', color: 'secondary', color2: 'primary', p: { grain, weight, tooth: 0.067 },
    });
    fx.sprites({
      name: 'powder', sprite: 'mote', at: press + 0.028, emit: 0.16, count: powder * fx.intensity,
      from: { shape: 'ring', r: R * seal }, life: [0.31, 0.62],
      speed: fx.reduced ? [0.35 * R, 0.74 * R] : [1.25 * R, 2.55 * R], drag: 3.7, gravity: 1.45 * R,
      size: [R * 0.018, R * 0.049], sizeOver: fall(0.32), color: ['core', 'core', 'primary'], glow: 0,
    });
    fx.feel({ at: press, shake: 0.085 });
    fx.sound('hit', { at: press, volume: 0.64, pitch: 0.84 });
  },
});
