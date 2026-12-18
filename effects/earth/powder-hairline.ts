import { clamp01, defineEffect, ease, keys, type Vec2 } from '../../core/index.ts';
import { siftedPowder } from '../../shapes/sifted-powder.ts';

type Params = 'radius' | 'breadth' | 'grain' | 'width' | 'travel' | 'bend' | 'forks' | 'scatter';
const duration = 1.85;

export default defineEffect({
  id: 'earth.powder-hairline',
  title: 'Hairline crack spreading in powder',
  category: 'earth',
  use: 'Place at the pressure point on a bed of loose powder to send a fine split creeping out to both sides.',
  find: {
    en: ['hairline crack spreading in powder', 'fine fissure through flour', 'powder crust splitting', 'fracture in settled dust', 'snow powder cracking'],
    zh: ['粉末表面细裂纹蔓延', '面粉开裂', '粉尘裂缝', '松雪细裂纹'],
  },
  events: ['break.stone'],
  timing: 'once', duration, extent: 2.45, extentMax: 3.15,
  kind: 'branch', objects: ['powder'], elemental: true,
  params: {
    radius: { default: 2.4, min: 1.65, max: 3.05, about: 'Half span of the dusting in ground units.' },
    breadth: { default: 1, min: 0.72, max: 1.28, about: 'Spread of the powder to either side of the split.' },
    grain: { default: 1, min: 0.65, max: 1.65, about: 'Coarseness of both the surface and the scattered grains.' },
    width: { default: 0.075, min: 0.045, max: 0.125, about: 'Width of the fine opening at the pressure point.' },
    travel: { default: 0.82, min: 0.42, max: 1.05, about: 'Seconds for the longer crack to reach the edge.' },
    bend: { default: 1, min: 0.45, max: 1.5, about: 'How far the split wanders around compacted patches.' },
    forks: { default: 4, min: 1, max: 7, about: 'Number of small side fissures.' },
    scatter: { default: 7, min: 2, max: 14, about: 'Loose grains displaced at each advancing break.' },
  },
  variants: {
    flour: { about: 'A fine, slow tear in a shallow dusting of pale flour.', colors: ['#f6e6c4', '#654630', '#fff6db'], params: { grain: 0.68, travel: 1.04, forks: 2, bend: 0.55, breadth: 0.78 } },
    ash: { about: 'A brittle grey crust breaks into a spray of coarse ash.', colors: ['#bcb3aa', '#544e5a', '#ede4d8'], params: { grain: 1.6, width: 0.11, forks: 7, travel: 0.48, scatter: 13 } },
    snow: { about: 'A wide drift of fresh snow develops a winding blue seam.', colors: ['#e8fcff', '#6695c3', '#a2e9fc'], params: { breadth: 1.26, bend: 1.45, radius: 2.95, scatter: 3 } },
  },
  build(fx) {
    const { radius, breadth, grain, width, travel, bend, forks, scatter } = fx.p as Record<Params, number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const cover = keys([0, -0.14], [0.055, 0.82], [0.11, 1], [0.68, 1], [0.82, 0.7], [0.95, -0.14]);
    const weight = keys([0, 0], [0.09, 1], [0.68, 1], [0.88, 0]);
    fx.shape(siftedPowder, {
      name: 'powder', space: 'ground', size: [r, 0.72 * r], color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0, p: { cover, grain, breadth }, alpha: keys([0, 1], [0.92, 1], [0.96, 0]),
    });

    // Advance in short runs separated by hesitations. The inverse clock also
    // times the small avalanches where the advancing tips reach a bend.
    const arrival = (s: number) => s + 0.036 * Math.sin(7 * Math.PI * s);
    const seams: { points: Vec2[]; start: number; span: number; thin: number }[] = [];
    for (const sign of [-1, 1]) {
      const span = travel * (sign < 0 ? 0.82 : 1);
      const start = sign < 0 ? 0.14 : 0.075;
      const points: Vec2[] = [[0, 0]];
      const phase = fx.rand.range(0, 6.28);
      for (let i = 1; i <= 14; i++) {
        const s = i / 14;
        const x = sign * 0.74 * r * s;
        const rough = 0.046 * Math.sin(8 * s + phase) + fx.rand.range(-0.052, 0.052);
        const y = 0.245 * x + r * bend * rough;
        points.push([x, y]);
        if (i % 3 === 1) {
          fx.sprites({
            name: 'grains', space: 'ground', from: { shape: 'point', at: [x, y] }, at: start + span * arrival(s),
            count: scatter * fx.intensity, sprite: 'mote', life: [0.2, 0.45], speed: [0.35 * k, 1.8 * k], drag: 4,
            dir: i % 2 ? 1.8 : -1.35, spread: 1.35, gravity: 1.7, size: [0.019 * grain * k, 0.055 * grain * k],
            sizeOver: keys([0, 0.55], [0.16, 1], [0.65, 0.69], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0,
          });
        }
      }
      seams.push({ points, start, span, thin: 1 });
      for (let j = sign < 0 ? 1 : 0; j < Math.round(forks); j += 2) {
        const root = 2 + (j % 2) * 2 + (Math.floor(j / 2) * 3) % 10;
        const [x, y] = points[root]!;
        const side = (j % 4 < 2 ? 1 : -1) * sign;
        const length = r * fx.rand.range(0.19, 0.26) * breadth * (1 - 0.48 * (root / 11) ** 2);
        const twig: Vec2[] = [[x, y]];
        for (let i = 1; i <= 5; i++) {
          const t = i / 5;
          twig.push([x + length * (sign * 0.46 * t + fx.rand.range(-0.18, 0.18) * bend), y + side * length * t]);
        }
        seams.push({ points: twig, start: start + span * arrival(root / 14), span: span * 0.27, thin: 0.78 });
      }
    }
    // Lay every raised bank down first so a fork never paints across the cleft.
    for (const bank of [true, false]) {
      for (const { points, start, span, thin } of seams) {
        const n = points.length - 1;
        const head = (u: number) => {
          // Rewind the same travel clock as the powder fills back in.
          const time = u < 0.68 ? duration * u : (0.15 + travel) * (1 - ease.inOut(clamp01((u - 0.68) / 0.2)));
          const t = clamp01((time - start) / span);
          let lo = 0, hi = 1;
          for (let i = 0; i < 10; i++) {
            const m = (lo + hi) / 2;
            if (arrival(m) < t) lo = m; else hi = m;
          }
          return t === 0 || t === 1 ? t : (lo + hi) / 2;
        };
        fx.ribbon({
          name: bank ? 'banks' : 'crack', space: 'ground', segments: n * 3, glow: 0,
          path: (s): Vec2 => {
            const i = Math.min(n - 1, Math.floor(s * n));
            const [x, y] = points[i]!, [bx, by] = points[i + 1]!;
            const f = s * n - i;
            return [x + f * (bx - x), y + f * (by - y) + (bank ? 0.29 * width * k * thin : 0)];
          },
          head,
          width: u => width * k * thin * (bank ? 2.4 : 1) * weight(u),
          taper: s => (1 - s ** 3) * (0.9 + 0.17 * Math.cos(39 * s)),
          color: bank ? ['accent', 'core', 'accent'] : fx.recoloured('crack') ? 'secondary' : 'dark',
        });
      }
    }
    fx.sound('hit', { at: 0.08, volume: 0.23, pitch: 1.45 });
    fx.sound('hit', { at: 0.14 + travel * 0.5, volume: 0.12, pitch: 1.8 });
  },
});
