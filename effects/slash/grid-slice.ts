import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { slicedGrid } from '../../shapes/sliced-grid.ts';

type GridParam = 'radius' | 'cells' | 'gauge' | 'slope' | 'gap' | 'sweep' | 'width' | 'sparks';

function slice(fx: Fx<GridParam>, calm: boolean) {
  const { radius, cells, gauge, slope, gap, sweep, width, sparks } = fx.p;
  const r = radius * Math.sqrt(fx.intensity);
  const start = 0.1;
  const head = (t: number) => Math.min(1, Math.max(0, (t - start) / sweep));
  const front = (t: number) => 2.88 * head(t) - 1.44;
  const point = (x: number): [number, number] => [r * x, r * x * slope];
  const end = start + sweep;
  const gridTime = end + 0.32;
  fx.shape(slicedGrid, {
    name: 'grid', dur: gridTime, size: r / 0.66,
    color: fx.recoloured('grid') ? 'primary' : 'good', color2: 'secondary', color3: 'accent', glow: 0.26,
    p: {
      cells: Math.round(cells), gauge: gauge * (1 + 0.36 * fx.look.solid), slope,
      gap: gap * (calm ? 0.4 : 1),
      front: u => calm ? 2.2 : front(u * gridTime) + 0.8 * Math.max(0, (u * gridTime - end) / 0.18),
      reveal: keys([0, calm ? 1.1 : 0.08], [0.14, 1.15], [0.65, 1.15], [1, -0.12]),
    },
  });

  // The spine and bevel share one tip. The back of the blade catches up after the tip exits.
  const life = sweep + 0.2;
  const profile = keys([0, 0], [0.16, 1], [0.56, 0.96], [0.78, 0.55], [1, 0]);
  const tip = (u: number) => calm ? 0.92 : head(start + u * life);
  const heel = (u: number) => calm ? 0.08 : head(start + u * life - 0.2);
  const path = (s: number): [number, number] => point(2.88 * s - 1.44);
  fx.ribbon({
    name: 'blade', at: start, dur: life, path, head: tip, tail: heel,
    width: u => r * width * profile(u), taper: s => Math.pow(Math.sin(Math.PI * s), 0.66),
    color: ['secondary', 'accent', 'secondary'], glow: 0.18,
  });
  fx.ribbon({
    name: 'bevel', at: start, dur: life, head: tip, tail: heel,
    path,
    width: u => r * width * 0.5 * profile(u), taper: s => Math.sin(Math.PI * s),
    color: ['accent', 'core', 'core'], glow: 0.75,
  });
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.46;
    fx.sprites({
      name: 'chips', sprite: 'shard', count: sparks * fx.intensity / 5,
      at: start + sweep * (0.5 + x / 2.88), from: { shape: 'point', at: point(x) },
      speed: [r * 1.6, r * (calm ? 1.9 : 4.7)], life: [0.2, 0.34], gravity: 4, drag: 5,
      size: [0.047 * r, 0.078 * r], aspect: [1, 2], sizeOver: fall(0.32),
      color: ['core', 'primary', 'secondary'], glow: 0.65,
    });
  }
  fx.sound('slash', { at: start, volume: 0.7 });
  fx.sound('zap', { at: start + sweep * 0.5, volume: 0.32 });
  fx.feel({ at: start + sweep * 0.5, shake: 0.09 });
}

export default defineEffect({
  id: 'slash.grid-slice',
  title: 'Grid slice',
  category: 'slash',
  use: 'Centre the lattice on a digital barrier as a bright blade splits it from corner to corner.',
  find: {
    en: ['blade slicing green grid', 'cut through wireframe', 'split lattice', 'digital barrier slash'],
    zh: ['刀光切开绿色网格', '斩断网格', '数字屏障破裂'],
  },
  events: ['attack.slash', 'attack.melee'],
  timing: 'once',
  duration: 0.83,
  extent: 2.55,
  extentMax: 3.4,
  kind: 'sweep',
  objects: ['grid'],
  params: {
    radius: { default: 1.5, min: 1.1, max: 2, about: 'Half the width of the intact grid.' },
    cells: { default: 6, min: 3, max: 9, about: 'Number of squares across the grid.' },
    gauge: { default: 0.022, min: 0.014, max: 0.034, about: 'Thickness of each grid wire relative to the radius.' },
    slope: { default: 0.69, min: 0.18, max: 0.94, about: 'Rise of the cut for every unit across the grid.' },
    gap: { default: 0.2, min: 0.09, max: 0.34, about: 'How far each half pulls away from the seam.' },
    sweep: { default: 0.29, min: 0.19, max: 0.4, about: 'Seconds for the blade to cross the grid.' },
    width: { default: 0.21, min: 0.11, max: 0.33, about: 'Width of the blade relative to the radius.' },
    sparks: { default: 20, min: 10, max: 40, about: 'How many chips scatter along the cut.' },
  },
  variants: {
    greenGrid: {
      about: 'A luminous green security grid splits along a steep silver edge.',
      colors: ['#27ef70', '#0ca85d', '#acff84', '#f2fffb'], params: { cells: 8, slope: 0.85 },
    },
    iceBreak: {
      about: 'Large icy panes shear apart slowly and shed a flurry of chips.',
      colors: ['#56c6ff', '#526ae7', '#97fcff'], params: { cells: 4, gap: 0.32, sparks: 40, sweep: 0.39 },
    },
    fineCut: {
      about: 'A fine gold edge makes a fast, shallow cut through a dense mesh.',
      colors: ['#ffa331', '#b24026', '#ffed80'], params: { width: 0.12, cells: 9, slope: 0.24, sweep: 0.2 },
    },
  },
  build(fx) { slice(fx, false); },
  reduced(fx) { slice(fx, true); },
});
