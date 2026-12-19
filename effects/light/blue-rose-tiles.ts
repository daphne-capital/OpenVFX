import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { rosePavement } from '../../shapes/blue-rose-tiles.ts';

function floor(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, tiles, seam, bloom, curl, band, angle, gleam, passes } = fx.p as Record<
      'radius' | 'tiles' | 'seam' | 'bloom' | 'curl' | 'band' | 'angle' | 'gleam' | 'passes', number>;
    const size = 1.14 * radius * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.18, 0.94], [0.58, 0.32], [0.84, 0]) };
    const common = { space: 'ground' as const, size, close, glow: 0 };
    const offset = fx.rand.range(-0.13, 0.13);
    const p = {
      tiles: Math.round(tiles), seam, bloom, curl, band, angle, gleam,
      turn: fx.rand.angle(), calm: calm ? 1 : 0,
      phase: (u: number) => offset + (calm ? 0.04 * Math.sin(u * 2 * Math.PI) : u * Math.round(passes)),
    };
    fx.shape(rosePavement, { ...common, name: 'tiles', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...p, layer: 0 } });
    fx.shape(rosePavement, { ...common, name: 'roses', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, layer: 1 } });
    fx.shape(rosePavement, { ...common, name: 'reflection', color: 'primary', color2: 'core', color3: 'secondary', glow: 0.3, p: { ...p, layer: 2 } });
    fx.shape(rosePavement, { ...common, name: 'glints', color: 'core', color2: 'primary', glow: 0.65, p: { ...p, layer: 3 } });
    fx.sound('chime', { volume: 0.12 });
  };
}

export default defineEffect({
  id: 'light.blue-rose-tiles',
  title: 'Shimmering blue rose floor tiles',
  category: 'light',
  use: 'Place at the centre of a ballroom floor to send a glimmer across the glazed rose inlays.',
  find: {
    en: ['shimmering blue rose floor tiles', 'blue floral tile shimmer', 'sparkling rose mosaic', 'moonlight on glazed ceramic paving', 'enchanted ballroom floor'],
    zh: ['闪烁的蓝玫瑰地砖', '蓝色玫瑰花纹地板', '月光掠过釉面砖', '舞厅花砖闪光'],
  },
  events: ['objective'],
  timing: 'loop', duration: 4, release: 0.6,
  extent: 2.74, extentMax: 4.11,
  kind: 'sweep', objects: ['tiles', 'roses'],
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.6, about: 'Half the width of the tiled floor.' },
    tiles: { default: 3, min: 2, max: 5, about: 'Number of square tiles along each edge.' },
    seam: { default: 0.045, min: 0.018, max: 0.1, about: 'Width of the open joints as a fraction of a tile.' },
    bloom: { default: 0.75, min: 0.52, max: 0.85, about: 'Share of each tile covered by its rose.' },
    curl: { default: 0.66, min: -0.85, max: 1.3, about: 'Twist of the petals from bud to rim in radians.' },
    band: { default: 0.22, min: 0.1, max: 0.39, about: 'Breadth of the reflected light on the glaze.' },
    angle: { default: 0.52, min: -1.3, max: 1.3, about: 'Direction the light travels across the floor in radians.' },
    gleam: { default: 0.32, min: 0.17, max: 0.44, about: 'Length of the star points that catch on the petals.' },
    passes: { default: 2, min: 1, max: 3, about: 'Number of light sweeps in one cycle.' },
  },
  variants: {
    sapphire: {
      about: 'Large sapphire roses catch a narrow sliver of moonlight in a quiet courtyard.',
      colors: ['#329dff', '#152567', '#9adaff', '#edffff'], params: { tiles: 2, passes: 1, band: 0.14, bloom: 0.83 },
    },
    porcelain: {
      about: 'A fine grid of pale porcelain flowers glistens under a broad window reflection.',
      colors: ['#e6faff', '#355b9a', '#80c3d4', '#ffffff'], params: { tiles: 5, seam: 0.026, angle: -0.88, band: 0.35, curl: -0.64 },
    },
    brassInlay: {
      about: 'Brass rosettes set into a dark floor glow softly as warm light passes over them.',
      colors: ['#e2b564', '#48351e', '#ffe5ad', '#f4d492'], speed: 0.5, glow: 1.1,
      parts: { glints: { off: true }, reflection: { brightness: 0.48 } },
      params: { tiles: 4, seam: 0.025, bloom: 0.8, curl: 0.28, band: 0.39, passes: 1 },
    },
    ruby: {
      about: 'Ruby petals and gilded rims sparkle in quick succession on a palace floor.',
      colors: ['#f53567', '#521b55', '#ffbe68', '#fff7c9'], params: { passes: 3, gleam: 0.43, bloom: 0.64, curl: 1.2, angle: 1.15 },
    },
  },
  build: floor(false),
  reduced: floor(true),
});
