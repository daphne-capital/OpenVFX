import { defineEffect, keys } from '../../core/index.ts';
import { sunlitWeave } from '../../shapes/sunlit-weave.ts';

export default defineEffect({
  id: 'light.sunlit-weave',
  title: 'Warm sunlight shimmer on fabric',
  category: 'light',
  use: 'Centre on a scarf or sunlit curtain to let a breeze turn its threads into the light, with objects off for your own cloth.',
  find: {
    en: ['warm sunlight shimmer on fabric', 'sunlit linen', 'shimmering cloth', 'golden thread highlights', 'sunlight through woven fabric'],
    zh: ['阳光照在织物上', '布料暖光闪烁', '亚麻布透光', '丝巾金色光泽'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, release: 0.65,
  extent: 2.3, extentMax: 3.1,
  kind: 'glints', objects: ['fabric'],
  params: {
    span: { default: 2.2, min: 1.45, max: 3, about: 'Half width of the billowing swatch in units.' },
    threads: { default: 13, min: 7, max: 19, about: 'Thread spacings from the centre to one side.' },
    folds: { default: 3.3, min: 1.6, max: 5, about: 'Number of soft folds along the fabric.' },
    breeze: { default: 0.63, min: 0.12, max: 1, about: 'How far the hem and folds swing in a breeze.' },
    sunlight: { default: 0.42, min: 0.2, max: 0.78, about: 'Width of the moving diagonal pool of sun.' },
    openness: { default: 0.22, min: 0.08, max: 0.6, about: 'Gap between yarns admitting light from behind.' },
    sparkle: { default: 0.54, min: 0.16, max: 1, about: 'Share of crossings that catch a sharp glint.' },
  },
  variants: {
    backlit: {
      about: 'Sunlight streams through the square gaps of loosely woven linen.',
      colors: ['#ffcd71', '#7f4421', '#ffe6a1', '#fffbe5'],
      params: { openness: 0.46, threads: 11, folds: 2.4, sunlight: 0.73, sparkle: 0.28 },
    },
    silk: {
      about: 'A narrow gleam slides slowly along the fine nap of a rose silk scarf.',
      colors: ['#f38568', '#722443', '#ffa980', '#fff0cd'], speed: 0.7,
      params: { threads: 19, openness: 0.09, sunlight: 0.24, breeze: 0.38, folds: 4.4 },
    },
    silverBrocade: {
      about: 'Silver flecks wink across a stiff blue brocade with deep pleats.',
      colors: ['#789ed9', '#202650', '#8ee9f9', '#eeffff'],
      params: { sparkle: 1, breeze: 0.16, threads: 11, folds: 5, sunlight: 0.54 },
    },
  },
  build(fx) {
    const { span, threads, folds, breeze, sunlight, openness, sparkle } = fx.p as Record<
      'span' | 'threads' | 'folds' | 'breeze' | 'sunlight' | 'openness' | 'sparkle', number>;
    const phase = fx.rand.angle();
    const motion = fx.reduced ? 0.16 : 1;
    const p = {
      threads, folds, sunlight, openness, sparkle, breeze: breeze * motion,
      offset: fx.rand.range(-1, 1), motion,
      sway: (u: number) => Math.sin(u * Math.PI * 2 + phase),
      roll: (u: number) => Math.cos(u * Math.PI * 2 + phase),
    };
    const common = {
      size: span * Math.sqrt(fx.intensity),
      close: { size: keys([0, 1], [0.2, 0.93], [0.74, 0], [1, 0]) },
    };
    fx.shape(sunlitWeave, {
      ...common, name: 'fabric', p: { ...p, layer: 0 }, glow: 0,
      color: 'secondary', color2: fx.recoloured('fabric') ? 'primary' : 'gold', color3: fx.recoloured('fabric') ? 'accent' : 'core',
    });
    fx.shape(sunlitWeave, {
      ...common, name: 'sunbeam', p: { ...p, layer: 1 }, glow: 0.3,
      color: fx.recoloured('sunbeam') ? 'primary' : 'gold', color2: fx.recoloured('sunbeam') ? 'core' : 'light',
      color3: fx.recoloured('sunbeam') ? 'accent' : 'gold',
    });
    fx.shape(sunlitWeave, {
      ...common, name: 'flecks', p: { ...p, layer: 2 }, glow: 0.68,
      color: fx.recoloured('flecks') ? 'accent' : 'gold', color2: fx.recoloured('flecks') ? 'core' : 'light', color3: 'primary',
    });
    fx.sound('whoosh', { volume: 0.07, pitch: 0.78, loop: true });
  },
});
