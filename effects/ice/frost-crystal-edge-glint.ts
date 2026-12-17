import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { fernIce, frostStar } from '../../shapes/frost-crystal-edge-glint.ts';

export default defineEffect({
  id: 'ice.frost-crystal-edge-glint',
  title: 'Frost crystal edge glint',
  category: 'ice',
  use: 'Place at the middle of a freezing ledge to catch a line of starlight on the growing ice tips.',
  find: {
    en: ['frost crystal edge glint', 'hoarfrost sparkle', 'ice fern shine', 'rime on a ledge'],
    zh: ['霜晶边缘闪光', '冰晶闪烁', '冰花生长'],
  },
  events: ['spell.cast'],
  elemental: true,
  timing: 'once',
  duration: 2,
  extent: 2.45,
  extentMax: 3.55,
  center: [0, 0.48],
  kind: 'glints',
  objects: ['shelf'],
  params: {
    count: { default: 7, min: 4, max: 9, about: 'Number of crystal stems across the edge.' },
    length: { default: 4, min: 2.8, max: 5.4, about: 'Length of the frozen edge in units.' },
    height: { default: 1.36, min: 0.68, max: 1.62, about: 'Height of the tallest ice spears.' },
    girth: { default: 0.22, min: 0.12, max: 0.26, about: 'Thickness of each crystal face.' },
    branches: { default: 0.72, min: 0.46, max: 0.9, about: 'Reach of the paired shoots along a stem.' },
    growth: { default: 0.36, min: 0.18, max: 0.68, about: 'Seconds for the last crystal to start growing.' },
    glint: { default: 0.55, min: 0.24, max: 0.63, about: 'Radius of the largest star reflection.' },
    depth: { default: 0.12, min: 0.06, max: 0.4, about: 'Thickness of the shelf below the frost.' },
  },
  variants: {
    shelf: {
      about: 'Frost crystals grow slowly over a thick shelf with a faint gleam.',
      params: { growth: 0.68, depth: 0.4, count: 9, length: 4.2, glint: 0.37, branches: 0.58 },
      speed: 0.65, colors: ['#70d9ff', '#37528f', '#cbf6ff'],
    },
    needles: {
      about: 'A quick cluster of narrow violet frost needles marks a magic trap.',
      params: { count: 5, height: 1.58, girth: 0.13, branches: 0.46, length: 2.85 },
      speed: 1.35, colors: ['#ad95fc', '#5056c9', '#ffcfff'],
    },
    diamondDust: {
      about: 'Short mint crystals catch wide glints along an existing rim.',
      params: { height: 0.72, count: 9, glint: 0.61, growth: 0.22 },
      parts: { shelf: { off: true } }, colors: ['#63ffc7', '#219192', '#caffeb'],
    },
  },
  build(fx) {
    const { count, length, height, girth, branches, growth, glint, depth } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const span = length * k;
    const n = Math.max(3, Math.round(count * Math.min(1, k)));
    const front = (u: number) => clamp01(u * 1.9 / growth);
    const melt = (u: number) => clamp01((1.9 * u - 1.51) / 0.39);
    for (const top of [false, true]) {
      const thick = (top ? 0.075 : depth) * k;
      fx.ribbon({
        name: top ? 'rime' : 'shelf', dur: 1.9, segments: 32,
        path: (s, u) => [(melt(u) + s * (front(u) - melt(u)) - 0.5) * span, top ? 0 : -0.5 * thick * (1 - melt(u))],
        head: 1, tail: 0, taper: () => 1,
        width: u => thick * (1 - melt(u)),
        color: top ? ['primary', 'core', 'accent'] : ['secondary', 'primary', 'secondary'],
        glow: top ? 0.4 : 0,
      });
    }
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const x = (s - 0.5) * span * 0.94;
      const h = height * k * (0.8 + 0.2 * fx.rand.next()) * (i % 2 ? 0.61 : 1);
      const lean = Math.sin(4 * Math.PI * s) * 0.15 + (fx.rand.next() - 0.5) * 0.27;
      const dx = Math.sin(lean) * h;
      const dy = Math.cos(lean) * h;
      const at = growth * s;
      const dur = 1.51 + s * 0.34 - at;
      const catchTime = growth + 0.23 + 0.48 * s;
      const grow = (u: number) => ease.outCubic(clamp01(u * dur / 0.32))
        * ease.out(clamp01((1 - u) * dur / 0.33));
      fx.shape(fernIce, {
        name: 'crystals', at, dur,
        pos: u => [x + 0.5 * dx * grow(u), 0.5 * dy * grow(u)],
        size: u => h * grow(u) / 1.82, rot: -lean,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.06,
        p: { girth, reach: branches, sheen: u => 1.82 + 10 * (at + u * dur - catchTime) },
      });
      if (i % 2 === 0) {
        const r = glint * k * 1.25;
        fx.shape(frostStar, {
          name: 'glints', at: catchTime - 0.13, dur: 0.37,
          pos: [x + dx, dy], rot: u => lean + u * 0.38,
          size: keys([0, 0], [0.35, r], [0.65, r * 0.43], [1, 0]),
          color: 'primary', color2: 'core', glow: 0.92,
        });
      }
    }
    fx.sound('charge', { pitch: 1.7, volume: 0.22 });
    fx.sound('sparkle', { at: growth + 0.23, pitch: 1.55, volume: 0.42 });
  },
});
