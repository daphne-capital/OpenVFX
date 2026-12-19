import { defineEffect, keys, TAU } from '../../core/index.ts';
import { sieveTray } from '../../shapes/sieve-tray.ts';

export default defineEffect({
  id: 'ambient.underwater-mesh-tray',
  title: 'Swaying underwater mesh tray',
  category: 'ambient',
  use: 'Place at the centre of a submerged sieve to rock its basket in the current as air escapes through the mesh.',
  find: {
    en: ['swaying underwater mesh tray', 'submerged wire basket', 'rocking sieve', 'underwater sorting tray'],
    zh: ['水下摇摆的网盘', '水中晃动的筛网', '水下网篮', '分拣筛盘'],
  },
  events: ['water.splash'],
  kind: 'bubbles', objects: ['mesh', 'rim'], elemental: true,
  timing: 'loop', duration: 4, release: 0.65, extent: 2.65, extentMax: 3.55,
  params: {
    span: { default: 2.1, min: 1.5, max: 2.6, about: 'Scale of the tray and its bubble bed in world units.' },
    tilt: { default: 0.22, min: 0.05, max: 0.38, about: 'Roll at each end of the swing, in radians.' },
    sway: { default: 0.17, min: 0.04, max: 0.31, about: 'Sideways travel as a share of the tray span.' },
    depth: { default: 0.39, min: 0.29, max: 0.49, about: 'Foreshortened depth of the tray floor.' },
    lip: { default: 0.14, min: 0.085, max: 0.22, about: 'Height of the solid retaining wall.' },
    cells: { default: 10, min: 6, max: 15, about: 'Number of mesh openings across the tray.' },
    wire: { default: 0.016, min: 0.01, max: 0.021, about: 'Half thickness of each woven wire.' },
    bubbles: { default: 9, min: 0, max: 22, about: 'Air bubbles released each second, 0 for none.' },
    pairs: { default: 0, min: 0, max: 4, about: 'Pairs of small and large discs to sort, 0 for an empty tray.' },
  },
  variants: {
    discSorter: { about: 'A brass sorting sieve separates small blue discs to the left and large orange discs to the right.',
      params: { pairs: 4, tilt: 0.09, sway: 0.07, depth: 0.49, lip: 0.105, cells: 13, bubbles: 0 },
      colors: ['#c29a54', '#544647', '#e3c887', '#fff4dc'], parts: { discs: { colors: ['#258cff', '#ff7125', '#fff4ca'] } } },
    tidePool: { about: 'A small copper basket drifts slowly in a sheltered tide pool.', speed: 0.65,
      colors: ['#d28361', '#713e54', '#4edecb'], params: { span: 1.55, tilt: 0.07, cells: 7, lip: 0.2, bubbles: 4 } },
    surge: { about: 'A broad open grate rolls hard through a rush of air bubbles.', speed: 1.35,
      params: { span: 2.4, sway: 0.28, tilt: 0.36, wire: 0.019, cells: 8, bubbles: 20 } },
  },
  build(fx) {
    const { span, tilt, sway, depth, lip, cells, wire, bubbles, pairs } = fx.p as Record<
      'span' | 'tilt' | 'sway' | 'depth' | 'lip' | 'cells' | 'wire' | 'bubbles' | 'pairs', number>;
    const offset = TAU * fx.rand.next();
    const phase = (u: number) => TAU * u + offset;
    const movement = fx.reduced ? 0.14 : 1;
    const body = {
      size: span,
      pos: (u: number): [number, number] => [span * movement * sway * Math.sin(phase(u)),
        span * movement * 0.065 * Math.cos(2 * phase(u) - 0.6)],
      rot: (u: number) => movement * tilt * Math.sin(phase(u) + 1.04),
      close: { size: keys([0, 1], [0.18, 0.93], [0.68, 0]) },
    };
    const surface = {
      pitch: (u: number) => depth * (1 + movement * 0.12 * Math.cos(phase(u))),
      skew: (u: number) => 0.09 + 0.047 * movement * Math.sin(phase(u) - 0.4),
      lip, cells: Math.round(cells), wire, pairs: Math.ceil(pairs), calm: fx.reduced ? 1 : 0,
      turn: (u: number) => fx.reduced ? offset : phase(u),
    };
    fx.shape(sieveTray, { ...body, name: 'mesh', color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ...surface, pass: 0 } });
    if (pairs > 0) {
      fx.shape(sieveTray, { ...body, name: 'discs', color: 'primary', color2: 'secondary', color3: 'accent',
        p: { ...surface, pass: 1 } });
    }
    fx.shape(sieveTray, { ...body, name: 'rim', color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...surface, pass: 2 } });
    // Three short lifts per period keep the stream local even in a rising element.
    fx.sprites({ name: 'bubbles', rate: bubbles * fx.intensity, life: [1.05, 4 / 3], sprite: 'ring',
      from: { shape: 'box', w: 1.22 * span, h: 0.36 * span, at: [0, 0.07 * span] },
      speed: [0.03, 0.12], gravity: -1.15 * span * (fx.reduced ? 0.32 : 1), drag: 0.65,
      size: [0.039 * span, 0.087 * span], sizeOver: keys([0, 0], [0.21, 0.8], [0.81, 1], [1, 0]),
      color: ['primary', 'accent', 'core'], close: { size: keys([0, 1], [0.32, 0]) } });
    fx.sound('rain', { loop: true, volume: 0.09 + bubbles * 0.007 });
  },
});
