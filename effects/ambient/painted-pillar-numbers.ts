import { defineEffect, ease, keys } from '../../core/index.ts';
import { bayPillar, bayStencil } from '../../shapes/painted-pillar-numbers.ts';

export default defineEffect({
  id: 'ambient.painted-pillar-numbers',
  title: 'Painted pillar numbers',
  category: 'ambient',
  use: 'Centre on a parking bay or station column to briefly illuminate its painted number.',
  find: {
    en: ['faintly glowing painted pillar numbers', 'parking garage column marker', 'luminous stencilled digits'],
    zh: ['微微发光的立柱编号', '停车场柱子上的数字', '夜光喷漆数字'],
  },
  events: ['checkpoint'],
  timing: 'once',
  duration: 2.4,
  extent: 2.6,
  kind: 'glyph',
  objects: ['pillar'],
  params: {
    number: { default: 28, min: 0, max: 99, about: 'Bay number, rounded and padded to two digits.' },
    width: { default: 1.62, min: 1.29, max: 2.08, about: 'Half width of the column and its painted face.' },
    height: { default: 0.79, min: 0.57, max: 0.98, about: 'Half height of the digit stencil.' },
    bands: { default: 0.49, min: 0.43, max: 0.54, about: 'Distance of the safety stripes from the centre as a fraction of column height.' },
    wear: { default: 0.54, min: 0.08, max: 1, about: 'Amount of pitting in the concrete and chipped paint.' },
    power: { default: 0.59, min: 0.25, max: 1, about: 'Brightness of the phosphorescent paint and its halo.' },
    hold: { default: 0.61, min: 0.31, max: 0.78, about: 'Fraction of the play before the numbers start to fade.' },
  },
  variants: {
    fadingNumbers: {
      about: 'Faint glowing numbers fade slowly to nothing over your own scene.',
      parts: { pillar: { off: true } },
      params: { power: 0.43, width: 2, height: 0.96, hold: 0.31, wear: 0.15 },
      colors: ['#82e5ff', '#457fef', '#e0ffff'],
    },
    loadingDock: {
      about: 'A broad, weathered amber marker for an industrial loading dock.',
      params: { width: 2.08, wear: 1, number: 54, bands: 0.44 },
      colors: ['#ffb838', '#52454a', '#ffd277'],
    },
    bunker: {
      about: 'A narrow red marker with a sharp glow for a restricted entrance.',
      params: { width: 1.3, number: 7, power: 1, height: 0.92, hold: 0.75 },
      colors: ['#ff5236', '#643d66', '#fa6545'],
    },
  },
  build(fx) {
    const { width, height, number, bands, wear, power, hold } = fx.p;
    const flat = fx.look.solid > 0;
    const level = keys([0, 0], [0.14, 1], [hold, 1], [0.92, 0]);
    const intensity = Math.min(1, power * Math.sqrt(fx.intensity));
    const pulse = (u: number) => intensity * (0.83 + 0.17 * Math.cos(11 * u - 2));
    const opacity = (u: number) => flat ? Math.min(1, 2 * level(u)) : ease.smooth(level(u));
    const pillar = keys([0, 0], [0.11, 1], [0.78, 1], [0.96, 0]);
    fx.shape(bayPillar, {
      name: 'pillar', dur: 2.4, size: [width, 2.5],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      alpha: (u) => flat ? Math.min(1, 2 * pillar(u)) : ease.smooth(pillar(u)),
      p: { bands, wear, visible: flat ? pillar : 1 },
    });
    const size = [width * 0.75, height] as const;
    const pos = [-0.103 * width, 0] as const;
    const stencil = { number: Math.round(number), wear, power: pulse,
      visible: flat ? level : 1 };
    fx.shape(bayStencil, {
      name: 'halo', dur: 2.4, size, pos, color: 'primary', color2: 'accent',
      glow: 1, alpha: opacity, p: { ...stencil, haloOnly: 1 },
    });
    fx.shape(bayStencil, {
      name: 'numbers', dur: 2.4, size, pos, color: 'primary',
      color2: fx.look.backdrop === 'light' ? 'accent' : 'core', color3: 'accent',
      glow: 0.12, alpha: opacity, p: stencil,
    });
    fx.sound('sparkle', { at: 0.18, volume: 0.14, pitch: 0.8 });
  },
});
