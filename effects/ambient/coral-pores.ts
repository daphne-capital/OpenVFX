import { defineEffect, keys } from '../../core/index.ts';
import { coralPores } from '../../shapes/coral-pores.ts';

export default defineEffect({
  id: 'ambient.coral-pores',
  title: 'Coral pores glowing orange',
  category: 'ambient',
  use: 'Centre on a reef outcrop to let a slow wave of orange light pass between individual coral pores.',
  find: {
    en: ['coral pores glowing orange', 'bioluminescent coral polyps', 'pulsing amber reef lights', 'glowing corallite mouths'],
    zh: ['珊瑚孔发出橙光', '珊瑚虫荧光', '海底珊瑚礁脉动发光', '橙色发光珊瑚'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, attack: 0.3, release: 0.65,
  extent: 1.9, extentMax: 2.6, kind: 'glow', objects: ['reef', 'cups'], elemental: true,
  params: {
    radius: { default: 1.9, min: 1.25, max: 2.6, about: 'Half span of the colony including its halo.' },
    count: { default: 5, min: 4, max: 8, about: 'Number of coral cups across the widest row.' },
    height: { default: 0.7, min: 0.5, max: 0.92, about: 'Height of the mound relative to its width.' },
    mouth: { default: 0.22, min: 0.15, max: 0.29, about: 'Radius of each opening in units of cup spacing.' },
    ridges: { default: 12, min: 6, max: 18, about: 'Number of calcified ribs around each opening.' },
    beats: { default: 2, min: 1, max: 4, about: 'Light waves crossing the colony in four seconds.' },
    spread: { default: 0.95, min: 0.35, max: 1.7, about: 'Phase difference in cycles between opposite ends of the reef.' },
    bloom: { default: 0.85, min: 0.35, max: 1.3, about: 'How far the orange spill reaches up the ribs.' },
  },
  variants: {
    sunCups: { about: 'A few large, wide-open cups glow slowly on a low shelf.', params: { count: 4, height: 0.54, mouth: 0.29, beats: 1, ridges: 8 } },
    deepSea: { about: 'A tall blue colony carries a quick tide of turquoise pinlights.', colors: ['#19e1ca', '#143466', '#559cff', '#ddfff4'], params: { count: 8, height: 0.9, beats: 3, mouth: 0.17 } },
    orange: { about: 'Saturated tangerine pores shine through a wine-red reef in near unison.', colors: ['#ff770e', '#60163d', '#ff4532', '#fff29c'], params: { spread: 0.35, bloom: 1.2, ridges: 16 } },
  },
  build(fx) {
    const { radius, count, height, mouth, ridges, beats, spread, bloom } = fx.p as Record<
      'radius' | 'count' | 'height' | 'mouth' | 'ridges' | 'beats' | 'spread' | 'bloom', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.22, 0.93], [0.76, 0]) };
    const seed = fx.rand.range(0, 17);
    const p = {
      seed, count, height, mouth, ridges: Math.round(ridges), spread, bloom,
      clock: (u: number) => u * (fx.reduced ? 1 : Math.round(beats)),
      depth: fx.reduced ? 0.18 : 1,
    };
    fx.shape(coralPores, { name: 'reef', size, close, color: 'secondary', color2: 'primary', color3: 'accent', p });
    fx.shape(coralPores, { name: 'cups', size, close, color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, layer: 1 } });
    const styled = fx.recoloured('pores') || fx.look.element !== null;
    fx.shape(coralPores, {
      name: 'pores', size, close, color: styled ? 'primary' : 'gold', color2: styled ? 'accent' : 'bad', color3: 'core',
      glow: 0.22, p: { ...p, layer: 2 },
    });
    fx.sound('portal', { loop: true, pitch: 0.62, volume: 0.08 });
  },
});
