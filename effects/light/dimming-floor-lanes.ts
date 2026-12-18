import { defineEffect } from '../../core/index.ts';
import { floorLanes } from '../../shapes/light-dimming-floor-lanes.ts';

export default defineEffect({
  id: 'light.dimming-floor-lanes',
  title: 'Dimming floor lanes',
  category: 'light',
  use: 'Play at the centre of a lit floor as the guide lanes power down, leaving a last glimmer on the polished surface.',
  find: {
    en: ['dimming floor lanes', 'floor strip lights fading out', 'runway lights powering down', 'glowing path shuts off'],
    zh: ['地面灯带渐暗', '跑道指示灯熄灭', '地板光道淡出', '引导灯断电'],
  },
  events: ['scene.change', 'level.complete'],
  timing: 'once',
  duration: 1.8,
  extent: 2.6,
  extentMax: 3.5,
  kind: 'lamprow',
  objects: [],
  elemental: true,
  params: {
    lanes: { default: 4, min: 1, max: 6, about: 'Number of parallel luminous tracks, rounded to a whole number.' },
    span: { default: 4.8, min: 3.2, max: 6.6, about: 'Width across the near ends of the lanes, in units.' },
    length: { default: 3.6, min: 2.2, max: 5.6, about: 'Distance from the near edge to the back of the lit floor.' },
    perspective: { default: 0.56, min: 0.12, max: 0.72, about: 'Fraction of the near width lost at the far edge.' },
    panels: { default: 6, min: 3, max: 10, about: 'Number of separate light panels down each strip, rounded to whole panels.' },
    width: { default: 0.42, min: 0.22, max: 0.64, about: 'Share of each lane taken by its luminous centre strip.' },
    reflection: { default: 0.72, min: 0.32, max: 1.2, about: 'Spread of broken reflections around the strips on the polished floor.' },
    falloff: { default: 1.25, min: 0.65, max: 2.6, about: 'How quickly the light drains away after the first bright moment.' },
  },
  variants: {
    floorReflection: {
      about: 'A broad broken reflection of a single overhead light fades on a polished floor.',
      params: { lanes: 1, span: 4.5, length: 4.6, reflection: 1.2, perspective: 0.52, falloff: 0.92 },
      parts: { strips: { off: true }, markers: { off: true } },
      colors: ['#ffdc96', '#ce7441', '#fff2c4'], speed: 0.8,
    },
    runway: {
      about: 'Two long blue guide rails dim at the end of a landing sequence.',
      params: { lanes: 2, width: 0.24, length: 5.6, panels: 9, perspective: 0.68, span: 4 },
      colors: ['#35bbff', '#3458ce', '#a7faf8'],
    },
    emergencyCut: {
      about: 'Six short amber safety strips go dark quickly when the circuit trips.',
      params: { lanes: 6, panels: 3, length: 2.4, width: 0.6, perspective: 0.25, falloff: 2 },
      colors: ['#ff8b29', '#bd3026', '#ffda54'], speed: 1.5,
    },
  },
  build(fx) {
    const p = fx.p;
    const size = Math.max(p.span, p.length) * 0.54;
    const geometry = {
      halfSpan: p.span / (2 * size), halfDepth: p.length / (2 * size),
      lanes: Math.round(p.lanes), panels: Math.round(p.panels), convergence: p.perspective,
      strip: p.width, spread: p.reflection,
    };
    const power = (u: number) => {
      const t = Math.max(0, (u - 0.055) / 0.945);
      return Math.pow(Math.max(0, 1 - t * t * (3 - 2 * t)), p.falloff);
    };
    const base = { space: 'ground' as const, size: size * Math.sqrt(fx.intensity) };
    fx.shape(floorLanes, {
      ...base, name: 'reflection', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.75,
      dur: 1.68, p: { ...geometry, layer: 0, power },
    });
    fx.shape(floorLanes, {
      ...base, name: 'strips', color: 'secondary', color2: 'primary', color3: 'core', glow: 0.42,
      dur: 1.58, p: { ...geometry, layer: 1, power },
    });
    fx.shape(floorLanes, {
      ...base, name: 'markers', color: 'accent', color2: 'primary', color3: 'core', glow: 0.58,
      dur: 1.4, p: { ...geometry, layer: 2, power },
    });
    fx.sound('whoosh', { pitch: 0.65, volume: 0.28 });
  },
});
