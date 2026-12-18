import { defineEffect, keys } from '../../core/index.ts';
import { tintFog } from '../../shapes/tint-shifting-fog-beams.ts';

const shutter = keys([0, 1], [0.28, 0.85], [0.72, 0.12], [0.86, 0], [1, 0]);

export default defineEffect({
  id: 'light.tint-shifting-fog-beams',
  title: 'Tint-shifting fog beams',
  category: 'light',
  use: 'Centre on a hazy stage or dance floor to fan coloured shafts through drifting fog as their tints cycle in sequence.',
  find: {
    en: ['foggy light beams changing tint', 'colour cycling shafts in mist', 'stage lights changing color', 'club haze beams', 'prismatic fog lights'],
    zh: ['雾中变色光束', '舞台灯光渐变', '彩色光柱', '迷雾变色灯光', '夜店烟雾光束'],
  },
  events: [],
  timing: 'loop', duration: 4, release: 0.6,
  extent: 2.55, extentMax: 3.2,
  kind: 'lightcast', objects: [], elemental: true,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of beams in the fan.' },
    size: { default: 2.55, min: 1.6, max: 3.2, about: 'Overall half-size of the lit space in units.' },
    span: { default: 0.55, min: 0.32, max: 0.63, about: 'How far the outer shafts spread across the floor.' },
    aperture: { default: 0.15, min: 0.085, max: 0.21, about: 'Flare of each beam from source to floor.' },
    sway: { default: 0.07, min: 0.01, max: 0.14, about: 'Sideways travel of the light across the mist.' },
    mist: { default: 1, min: 0.65, max: 1.4, about: 'Density of the low fog and contrast of the suspended wisps.' },
    lag: { default: 0.105, min: 0, max: 0.24, about: 'Tint delay in cycles from centre to edge; 0 synchronises every beam.' },
  },
  variants: {
    afterglow: { about: 'Two slow wide shafts turn from copper to rose and amber at sunset.', colors: ['#ff8947', '#ec4174', '#ffdf80'], speed: 0.58, params: { count: 2, aperture: 0.2, lag: 0.03 } },
    danceFloor: { about: 'Five narrow beams chase through turquoise, violet and pink over a dance floor.', colors: ['#26efef', '#703bff', '#ff459e'], speed: 1.45, params: { count: 5, aperture: 0.095, lag: 0.22, sway: 0.13 } },
    iceCavern: { about: 'Cool parallel shafts hang nearly still in thick glacial mist.', colors: ['#89d6ff', '#526bdc', '#5bfad4'], params: { span: 0.33, mist: 1.35, sway: 0.015, lag: 0 }, speed: 0.74 },
  },
  build(fx) {
    const { count, size, span, aperture, sway, mist, lag } = fx.p;
    const power = Math.sqrt(fx.intensity);
    const p = { count: Math.round(count), span, aperture, sway, mist, lag, power,
      phase: (u: number) =>u };
    const close = { size: keys([0, 1], [0.5, 0.9], [0.9, 0], [1, 0]), p: { shutter } };
    fx.shape(tintFog, { name: 'shafts', size: size * power, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0.48, p, close });
    fx.shape(tintFog, { name: 'fog', size: size * power, color: 'secondary', color2: 'accent', color3: 'primary',
      glow: 0.3, p: { ...p, pass: 1 }, close });
    fx.shape(tintFog, { name: 'flares', size: size * power, color: 'primary', color2: 'accent', color3: 'core',
      glow: 0.85, p: { ...p, pass: 2 }, close });
    fx.sound('sweep', { volume: 0.2, pitch: 0.65 });
  },
  reduced(fx) {
    const { count, size, span, aperture, mist, lag } = fx.p;
    const power = Math.sqrt(fx.intensity);
    const p = { count: Math.round(count), span, aperture, sway: 0, mist, lag, power, motion: 0,
      phase: (u: number) =>0.1 * (1 - Math.cos(u * 2 * Math.PI)) };
    const close = { size: shutter };
    fx.shape(tintFog, { name: 'shafts', size: size * power, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.48, p, close });
    fx.shape(tintFog, { name: 'fog', size: size * power, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.3, p: { ...p, pass: 1 }, close });
    fx.shape(tintFog, { name: 'flares', size: size * power, color: 'primary', color2: 'accent', color3: 'core', glow: 0.85, p: { ...p, pass: 2 }, close });
    fx.sound('sweep', { volume: 0.2, pitch: 0.65 });
  },
});
