import { defineEffect, type Fx, TAU } from '../../core/index.ts';
import { tornHem } from '../../shapes/wind-torn-fabric-edge.ts';

type Param = 'span' | 'drop' | 'cuts' | 'rip' | 'gust' | 'folds' | 'yarn' | 'trim';

function build(fx: Fx<Param>) {
  const { span, drop, cuts, rip, gust, folds, yarn, trim } = fx.p as Record<Param, number>;
  const motion = fx.reduced ? 0.14 : 1;
  const k = Math.sqrt(fx.intensity);
  const common = {
    size: [span * k / 1.58, drop * k / 1.16], dur: fx.duration, glow: 0,
    close: { size: (u: number) => Math.max(0, 1 - u * 1.18) ** 2 },
  } as const;
  const p = {
    seed: fx.rand.range(1, 41), cuts: Math.round(cuts), rip, gust: gust * motion, folds, yarn, trim, motion,
    time: (u: number) => TAU * 2 * u,
  };
  fx.shape(tornHem, { ...common, name: 'cloth', color: 'primary', color2: 'secondary', color3: 'accent', p });
  fx.shape(tornHem, { ...common, name: 'stitches', color: 'secondary', color2: 'core', p: { ...p, part: 1 } });
  fx.shape(tornHem, { ...common, name: 'fray', color: 'accent', color2: 'primary', p: { ...p, part: 2 } });
  fx.sound('whoosh', { loop: true, pitch: 1.34, volume: 0.13 });
}

export default defineEffect({
  id: 'wind.torn-fabric-edge', category: 'wind', title: 'Fluttering torn fabric edge',
  use: 'Center on a ripped canopy or coat hem with the stitched edge above and loose threads blowing to the right.',
  find: {
    en: ['fluttering torn fabric edge', 'ragged cloth hem', 'frayed threads in wind', 'tattered canopy fringe', 'ripped cloth flapping'],
    zh: ['破布边随风飘动', '撕裂的布边', '毛边线头', '破损的衣摆', '飘动的布穗'],
  },
  events: ['weather.storm'], timing: 'loop', duration: 2, release: 0.5,
  extent: 2, extentMax: 2.6, kind: 'strips', objects: [], elemental: true,
  params: {
    span: { default: 3.16, min: 2.3, max: 4.1, about: 'Width along the fixed seam in units.' },
    drop: { default: 1.55, min: 1, max: 2.4, about: 'Length of the cloth before tearing in units.' },
    cuts: { default: 6, min: 3, max: 10, about: 'Number of tears splitting the free edge.' },
    rip: { default: 0.66, min: 0.25, max: 0.82, about: 'Depth of the cuts into the fabric.' },
    gust: { default: 0.15, min: 0.04, max: 0.21, about: 'Sideways pull and lift at the loose tips.' },
    folds: { default: 2.4, min: 1.1, max: 3.8, about: 'Number of travelling folds across the seam.' },
    yarn: { default: 0.18, min: 0.06, max: 0.26, about: 'Length of unravelling threads relative to the drop.' },
    trim: { default: 0.1, min: 0.055, max: 0.17, about: 'Distance of the stitches below the bound edge.' },
  },
  variants: {
    tornPaper: {
      about: 'A pale strip of torn paper lifts in short gusts without stitching or dangling threads.',
      colors: ['#f2dba9', '#a27653', '#fff7da'], parts: { stitches: { off: true }, fray: { off: true } },
      params: { drop: 1.22, rip: 0.39, cuts: 9, folds: 1.6, gust: 0.12 }, speed: 1.38,
    },
    stormRags: {
      about: 'Deep splits and long red tatters whip back and forth in a gale.',
      colors: ['#ce344a', '#5d1b40', '#ff9866'], params: { drop: 2.3, rip: 0.82, gust: 0.21, cuts: 5, yarn: 0.25 }, speed: 1.55,
    },
    wornCanvas: {
      about: 'A wide olive awning with heavy binding barely moves in a breeze.',
      colors: ['#859b60', '#344841', '#e6d88a'], params: { span: 4, trim: 0.16, drop: 1.18, gust: 0.06, folds: 1.3, cuts: 4 }, speed: 0.65,
    },
  },
  build, reduced: build,
});
