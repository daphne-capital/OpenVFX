import { defineEffect, keys } from '../../core/index.ts';
import { mortarBowl, mortarStar } from '../../shapes/mortar-star-outline.ts';

export default defineEffect({
  id: 'light.mortar-star-outline',
  title: 'Glowing star outline on mortar',
  category: 'light',
  use: 'Mark a successful pestle strike by placing the star at the centre of the mortar’s front face.',
  find: {
    en: ['glowing star outline on mortar', 'mortar and pestle star glow', 'alchemy bowl luminous star', 'crafting success star rim'],
    zh: ['研钵上的发光星形轮廓', '药杵和石臼', '炼金成功星光', '五角星描边'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.5,
  extent: 1.92,
  center: [0, 0.44],
  extentMax: 2.22,
  kind: 'rim',
  objects: ['mortar'],
  elemental: true,
  params: {
    radius: { default: 0.44, min: 0.32, max: 0.51, about: 'Distance from the centre to a star point.' },
    valley: { default: 0.46, min: 0.37, max: 0.58, about: 'Inner radius as a fraction of the outer star radius.' },
    width: { default: 0.072, min: 0.045, max: 0.1, about: 'Thickness of the bright line relative to the star.' },
    lean: { default: 0.66, min: 0.29, max: 0.8, about: 'How far the pestle leans to the right of the bowl.' },
    sweep: { default: 1, min: 0.5, max: 1.6, about: 'Turns of the highlight around the star.' },
    count: { default: 13, min: 5, max: 24, about: 'Number of sparks shaken free as the star lights up.' },
    reach: { default: 2.7, min: 1.2, max: 4.2, about: 'Speed of the sparks as they leave the star.' },
  },
  variants: {
    goldLeaf: { about: 'A thick gold inlay showers sparks for a rare recipe.', colors: ['#df942e', '#76342b', '#ffce47', '#fff7be'], params: { width: 0.095, count: 23, valley: 0.52 } },
    frost: { about: 'A fine icy star takes longer to catch the light.', colors: ['#44beed', '#234b97', '#a7f9ff'], speed: 0.72, params: { width: 0.048, valley: 0.38, lean: 0.34, count: 7 } },
    stamp: { about: 'A quick star stamp without the bowl for an existing crafting icon.', parts: { mortar: { off: true } }, speed: 1.35, params: { radius: 0.51, reach: 1.5, sweep: 0.65 } },
  },
  build(fx) {
    const { radius, valley, width, lean, sweep, count, reach } = fx.p as Record<'radius' | 'valley' | 'width' | 'lean' | 'sweep' | 'count' | 'reach', number>;
    const k = Math.sqrt(fx.intensity);
    const settle = keys([0, 0.12], [0.12, 1.03], [0.2, 1], [0.68, 1], [0.83, 0.79], [0.96, 0]);
    const flare = keys([0, 0], [0.1, 0.45], [0.2, 1.09], [0.32, 0.97], [0.58, 1.03], [0.73, 1], [0.89, 0]);
    const phase = (u: number) => 2 * Math.PI * sweep * u;
    const size = (u: number) => radius * k * flare(u) / 0.72;
    fx.shape(mortarBowl, {
      name: 'mortar', dur: 1.5, size: u => 1.82 * k * settle(u),
      color: 'primary', color2: 'secondary', color3: 'accent', p: { lean },
    });
    fx.shape(mortarStar, {
      name: 'aureole', dur: 1.5, size, color: 'secondary', color2: 'accent', glow: 0.51,
      p: { valley, width, phase, light: 1, haze: width * 2.6 },
    });
    fx.shape(mortarStar, {
      name: 'outline', dur: 1.5, size, color: 'core', color2: 'primary', glow: 0.44,
      p: { valley, width, phase },
    });
    fx.sprites({
      name: 'sparks', at: 0.24, emit: 0.38, sprite: 'spark', count: count * fx.intensity,
      from: { shape: 'ring', r: radius * k }, speed: [reach * 0.44 * k, reach * k], drag: 3.8,
      life: [0.23, 0.54], gravity: 1.7, size: [0.042, 0.074], aspect: [1.3, 2.4],
      sizeOver: keys([0, 0.25], [0.17, 1], [0.91, 0]), color: ['core', 'accent', 'primary'], glow: 0.77,
    });
    fx.sound('hit', { at: 0.24 });
  },
});
