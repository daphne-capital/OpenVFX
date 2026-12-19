import { defineEffect } from '../../core/index.ts';
import { tubeOptics } from '../../shapes/glass-tube-refraction.ts';

export default defineEffect({
  id: 'light.glass-tube-refraction', category: 'light', title: 'Light bending through glass tubes',
  use: 'Center on an optical puzzle or spell focus as a ray passes through hollow glass tubes and splits into a fan of color.',
  find: {
    en: ['light bending through glass tubes', 'beam refracting through cylinders', 'glass tube refraction', 'split light ray', 'spectral fan through lenses'],
    zh: ['光线穿过玻璃管发生折射', '玻璃管折光', '圆柱透镜分光', '彩色光束折射'],
  },
  events: ['spell.cast', 'charge.release'], kind: 'lightcast', objects: ['tubes'], elemental: true,
  timing: 'once', duration: 2, extent: 2.8, extentMax: 3.5,
  params: {
    count: { default: 3, min: 2, max: 6, about: 'Number of hollow lenses in the path of the ray.' },
    reach: { default: 2.8, min: 2.1, max: 3.5, about: 'Half the span of the optical assembly including the emerging light.' },
    height: { default: 0.56, min: 0.42, max: 0.72, about: 'Half-height of the tubes relative to the reach.' },
    thickness: { default: 0.64, min: 0.42, max: 0.82, about: 'Fraction of the spacing occupied by each tube.' },
    bend: { default: 0.14, min: 0.07, max: 0.2, about: 'Deflection to either side of the central axis at successive walls.' },
    spread: { default: 0.31, min: 0.14, max: 0.45, about: 'Half-width of the spectrum at the exit relative to the reach.' },
    width: { default: 0.035, min: 0.018, max: 0.06, about: 'Half-width of the incident shaft as a fraction of reach.' },
    travel: { default: 0.37, min: 0.24, max: 0.5, about: 'Fraction of the play the leading edge takes to cross the lenses.' },
    fin: { default: 0, min: 0, max: 1, about: 'Curvature and taper of the lenses, from straight tubes at 0 to gill folds at 1.' },
  },
  variants: {
    rainbowGills: {
      about: 'Rainbow light bends through a comb of curved gills and spreads into a broad spectrum.',
      params: { fin: 1, count: 6, bend: 0.085, spread: 0.45, thickness: 0.76, height: 0.64 },
      colors: ['#ff3828', '#55fa85', '#6543ff', '#ffefa6'],
      parts: { tubes: { colors: ['#334289', '#63e5d9', '#ef85ff'] } },
    },
    emberPair: {
      about: 'Two short, thick lenses redirect an amber beam for a quick firing cue.',
      colors: ['#ff8c22', '#c02c36', '#ffee62'], speed: 1.3,
      params: { count: 2, height: 0.43, thickness: 0.79, width: 0.055, spread: 0.16, bend: 0.19 },
    },
    iceNeedles: {
      about: 'A fine blue ray picks its way slowly through five slender ice tubes.',
      colors: ['#36caff', '#3652ba', '#78ffe0'], speed: 0.8,
      params: { count: 5, thickness: 0.45, height: 0.7, travel: 0.49, width: 0.021, bend: 0.1 },
    },
  },
  build(fx) {
    const { count, reach, height, thickness, bend, spread, width, travel, fin } = fx.p as
      Record<'count' | 'reach' | 'height' | 'thickness' | 'bend' | 'spread' | 'width' | 'travel' | 'fin', number>;
    const phase = fx.rand.angle();
    const calm = fx.reduced ? 1 : 0;
    const p = { count: Math.round(count), height, thickness, bend, spread, width, travel, fin, phase, calm };
    const radius = reach * Math.sqrt(fx.intensity);
    const size = (u: number) => radius * Math.min(1, u / 0.1, Math.max(0, (0.96 - u) / 0.13));
    const lens = { dur: 2, size };
    fx.shape(tubeOptics, { ...lens, name: 'tubes', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p });
    fx.shape(tubeOptics, { ...lens, name: 'spectrum', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.32, p: { ...p, pass: 1 } });
    fx.shape(tubeOptics, { ...lens, name: 'ray', color: 'core', color2: 'primary', color3: 'accent', glow: 0.65, p: { ...p, pass: 2 } });
    fx.shape(tubeOptics, { ...lens, name: 'caustics', color: 'core', color2: 'accent', color3: 'primary', glow: 0.55, p: { ...p, pass: 3 } });
    fx.sound('sweep', { at: 0.15, volume: 0.27, pitch: 1.18 });
    fx.sound('sparkle', { at: 0.15 + travel, volume: 0.32, pitch: 1.28 });
  },
});
