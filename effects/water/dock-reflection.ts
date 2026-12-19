import { defineEffect, ease, ramp } from '../../core/index.ts';
import { dockReflection } from '../../shapes/dock-reflection.ts';

function waterfront(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { bend, waves, depth, height, piles, weight, sun } = fx.p as Record<'bend' | 'waves' | 'depth' | 'height' | 'piles' | 'weight' | 'sun', number>;
  const size = 2.4 * Math.sqrt(fx.intensity);
  const common = {
    dur: 4, size, glow: 0, close: { size: ramp(1, 0, ease.inOut) },
  };
  const water = {
    bend, waves, depth, height, piles: Math.round(piles), weight, sun,
    motion: calm ? 0.25 : 1,
  };
  const sunlight = {
    ...common, name: 'sun', color: fx.recoloured('sun', true) ? 'primary' : 'accent', color2: 'core',
  } as const;
  fx.shape(dockReflection, { ...sunlight, p: { ...water, layer: 0 } });
  fx.shape(dockReflection, { ...common, name: 'water', color: 'primary', color2: 'secondary', p: { ...water, layer: 1 } });
  fx.shape(dockReflection, { ...sunlight, p: { ...water, layer: 5 } });
  fx.shape(dockReflection, { ...common, name: 'dock', color: 'secondary', color2: 'primary', color3: 'core', p: { ...water, layer: 2 } });
  fx.shape(dockReflection, { ...common, name: 'reflection', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...water, layer: 3 } });
  fx.shape(dockReflection, { ...common, name: 'crests', color: 'primary', color2: 'core', p: { ...water, layer: 4 } });
  fx.sound('rain', { loop: true, volume: 0.18, pitch: 0.7 });
}

export default defineEffect({
  id: 'water.dock-reflection',
  title: 'Waves bend a dock reflection',
  category: 'water',
  use: 'Place at the waterline of a lakeside scene for a timber pier whose mirrored pilings twist in the passing waves.',
  find: {
    en: ['water wave distorts dock silhouette', 'rippling pier reflection', 'wavy jetty shadow', 'dock pilings reflected in lake', 'sunset wharf'],
    zh: ['水波扭曲码头剪影', '栈桥倒影', '水面波纹', '湖畔木桩倒影', '夕阳码头'],
  },
  events: ['weather.rain'],
  timing: 'loop', duration: 4, release: 0.55,
  extent: 2.4, kind: 'wave', objects: ['dock', 'sun'], elemental: true,
  params: {
    bend: { default: 0.11, min: 0.025, max: 0.18, about: 'How far the swell pulls the reflected posts sideways.' },
    waves: { default: 4.5, min: 2.5, max: 7, about: 'Number of wave crests per unit of reflected depth.' },
    depth: { default: 0.97, min: 0.65, max: 1.06, about: 'Foreshortening of the water and its reflection.' },
    height: { default: 0.32, min: 0.21, max: 0.44, about: 'Deck clearance above the waterline.' },
    piles: { default: 4, min: 3, max: 6, about: 'Number of capped posts supporting the jetty.' },
    weight: { default: 0.041, min: 0.029, max: 0.063, about: 'Half width of each timber piling.' },
    sun: { default: 0.35, min: 0.2, max: 0.51, about: 'Radius of the low sun and breadth of its reflection.' },
  },
  variants: {
    slackTide: { about: 'A low landing mirrors almost perfectly in a still inlet.', params: { bend: 0.026, waves: 2.6, height: 0.22, piles: 3 }, speed: 0.55 },
    stormPier: { about: 'Heavy piles break up in sharp, fast blue swells beneath a storm sky.', params: { bend: 0.17, waves: 6.5, weight: 0.058, piles: 5, height: 0.42 }, parts: { sun: { off: true } }, colors: ['#49a6bb', '#193368', '#97cee0'], speed: 1.4 },
    sundown: { about: 'A broad copper sunset shines across a foreshortened bay.', colors: ['#bb4961', '#371f55', '#ff9a47', '#ffe3a3'], params: { sun: 0.5, depth: 0.71, waves: 3.3, piles: 6 } },
  },
  build(fx) { waterfront(fx, false); },
  reduced(fx) { waterfront(fx, true); },
});
