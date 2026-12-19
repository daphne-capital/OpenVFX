import { defineEffect, keys } from '../../core/index.ts';
import { cutLeather } from '../../shapes/cut-leather.ts';

export default defineEffect({
  id: 'light.cut-leather-glint',
  title: 'Cut leather glint',
  category: 'light',
  use: 'Play at the middle of a new cut when crafting a strap, with the hide above the cut and the shine running to the right.',
  find: {
    en: ['glint along freshly cut leather', 'raw leather edge sheen', 'skived hide glimmer', 'leatherworking', 'stitched strap shine'],
    zh: ['新裁皮革边缘闪光', '皮革切面反光', '削薄皮边微光', '皮具制作', '缝线皮带亮光'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 1.2, extent: 2.2, extentMax: 3,
  kind: 'pathpulse', objects: ['hide', 'cutFace'],
  params: {
    size: { default: 2.15, min: 1.3, max: 2.95, about: 'Scale of the strap and the path of the glint in units.' },
    bow: { default: 0.16, min: -0.23, max: 0.31, about: 'Bend of the cutting line from a crown to a hollow.' },
    depth: { default: 0.49, min: 0.35, max: 0.65, about: 'Width of the strip relative to its scale.' },
    bevel: { default: 0.09, min: 0.055, max: 0.15, about: 'Width of the light, fibrous cut face.' },
    stitches: { default: 13, min: 6, max: 19, about: 'Number of saddle stitches on the finished side.' },
    reach: { default: 0.4, min: 0.19, max: 0.65, about: 'Length of the reflection along the cut.' },
    ray: { default: 0.26, min: 0.14, max: 0.39, about: 'Length of the rays crossing the reflection.' },
    crossing: { default: 0.45, min: 0.31, max: 0.61, about: 'Fraction of the play when the glint reaches the centre.' },
  },
  variants: {
    saddle: { about: 'A broad chestnut saddle strap with coarse stitching catches a slow wash of sunlight.',
      colors: ['#ce783c', '#60291b', '#ffcb80', '#fff8d3'], speed: 0.82, params: { depth: 0.63, stitches: 8, reach: 0.61, bevel: 0.14 } },
    patent: { about: 'A sharp silver glint zips across a narrow strip of black patent leather.',
      colors: ['#405073', '#181529', '#9cd3fc', '#ffffff'], speed: 1.32, params: { depth: 0.37, bow: -0.16, ray: 0.38, reach: 0.23 } },
    suede: { about: 'A soft short gleam marks a small cuff of finely sewn suede.',
      colors: ['#cf936b', '#8a4338', '#ffd6ac', '#fff6dd'], params: { size: 1.53, bow: 0.29, ray: 0.15, stitches: 17, crossing: 0.56 } },
  },
  build(fx) {
    const { size, bow, depth, bevel, stitches, reach, ray, crossing } = fx.p as Record<
      'size' | 'bow' | 'depth' | 'bevel' | 'stitches' | 'reach' | 'ray' | 'crossing', number>;
    const scale = size * Math.sqrt(fx.intensity);
    const show = keys([0, 0], [0.09, 0.9], [0.15, 1], [0.76, 1], [0.87, 0.72], [0.96, 0]);
    const motion = keys([0.09, -0.65], [crossing, 0], [0.77, 0.76]);
    const gleam = keys([0.06, 0], [0.18, 0.67], [crossing, 1], [0.7, 0.79], [0.81, 0]);
    const tilt = fx.rand.range(0.12, 0.28);
    const frame = { size: (u: number) => scale * show(u), dur: fx.duration, rot: tilt };
    // Preserve the bridge of leather under the punch even on a narrow strap.
    const edge = { bow, depth, bevel: bevel * depth * 1.85, stitches: Math.round(stitches), grain: fx.rand.range(1, 15) };
    const light = { ...edge, reach, ray: ray * (fx.reduced ? 0.7 : 1), shine: gleam,
      head: (u: number) => motion(u) * (fx.reduced ? 0.12 : 1) };
    fx.shape(cutLeather, { ...frame, name: 'hide', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...edge, pass: 0 }, glow: 0 });
    fx.shape(cutLeather, { ...frame, name: 'cutFace', color: 'primary', color2: 'accent', color3: 'secondary',
      p: { ...edge, pass: 1 }, glow: 0 });
    fx.shape(cutLeather, { ...frame, name: 'sheen', color: 'secondary', color2: 'accent', color3: 'core',
      p: { ...light, pass: 2 }, glow: 0.3 });
    fx.shape(cutLeather, { ...frame, name: 'glint', color: 'primary', color2: 'core',
      color3: fx.recoloured('glint') ? 'accent' : 'light',
      p: { ...light, pass: 3 }, glow: 0.65 });
    fx.sound('sparkle', { at: crossing * fx.duration, volume: 0.27 });
  },
});
