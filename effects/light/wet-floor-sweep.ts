import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { wetFloorSweep } from '../../shapes/wet-floor-sweep.ts';

type Controls = 'radius' | 'depth' | 'slope' | 'width' | 'ripples' | 'roughness' | 'crossing';

function reflect(fx: Fx<Controls>, calm: boolean) {
  const { radius, depth, slope, width, ripples, roughness, crossing } = fx.p;
  const r = radius * Math.sqrt(fx.intensity);
  const open = keys([0, 0], [0.08, 0.67], [0.19, 1], [0.74, 1], [0.86, 0.5], [0.92, 0]);
  const travel = keys([0, -1.13], [crossing, 0], [0.98, 1.17]);
  const x = (u: number) => travel(u) * (calm ? 0.13 : 1);
  const shared: ShapeSpec = {
    space: 'ground', dur: fx.duration, size: [r, r * depth], color: 'primary', glow: 0,
    alpha: keys([0, 0], [0.08, 1], [0.87, 1], [0.94, 0]),
  };
  const opacity = fx.look.solid > 0 ? 1 : open;
  const p = { x, open, opacity, slope, width, ripples, roughness, grain: fx.rand.range(1, 12) };
  fx.shape(wetFloorSweep, {
    ...shared, name: 'floor', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...p, pass: 0 },
  });
  fx.shape(wetFloorSweep, {
    ...shared, name: 'band', color2: 'accent', color3: 'core', p: { ...p, pass: 1 },
  });
  fx.shape(wetFloorSweep, {
    ...shared, name: 'glints', color: 'accent', color2: 'core', color3: 'primary',
    p: { ...p, pass: 2 }, glow: 0.5,
  });
  fx.sound('sparkle', { at: crossing * fx.duration, volume: 0.17 });
}

export default defineEffect({
  id: 'light.wet-floor-sweep',
  title: 'Wet floor light sweep',
  category: 'light',
  use: 'Centre this on rain-slick paving as passing light sweeps across the puddles.',
  find: {
    en: ['light band sweeping wet floor', 'moving reflection on wet tiles', 'headlight on wet pavement', 'puddle glints'],
    zh: ['光带扫过湿地板', '湿路面反光', '水洼光斑', '地砖倒影'],
  },
  events: [],
  timing: 'once',
  duration: 1.4,
  extent: 2.6,
  extentMax: 3.6,
  kind: 'sweep',
  objects: ['floor'],
  params: {
    radius: { default: 2.6, min: 1.6, max: 3.6, about: 'Half the width of the wet floor in units.' },
    depth: { default: 0.6, min: 0.38, max: 0.83, about: 'Depth of the wet patch relative to its width.' },
    slope: { default: 0.32, min: -0.5, max: 0.5, about: 'Sideways lean of the reflected light.' },
    width: { default: 0.19, min: 0.1, max: 0.32, about: 'Band width as a fraction of the floor span.' },
    ripples: { default: 14, min: 7, max: 23, about: 'Number of wavelets breaking up the light.' },
    roughness: { default: 0.15, min: 0.04, max: 0.27, about: 'Sideways scatter of light in wet patches.' },
    crossing: { default: 0.47, min: 0.32, max: 0.68, about: 'Fraction of the sweep when the light reaches the middle.' },
  },
  variants: {
    creepingDark: {
      about: 'A dark band creeps through standing water in a dim hallway.',
      speed: 0.4, colors: ['#142032', '#364658', '#080f18', '#526778'],
      params: { width: 0.3, slope: -0.12, crossing: 0.63 }, parts: { glints: { opacity: 0.4 } },
    },
    headlights: {
      about: 'A narrow beam cuts quickly across a rain-slick road.',
      speed: 1.6, colors: ['#ffc061', '#674362', '#ff922a', '#fff4b3'], params: { slope: -0.42, width: 0.12 },
    },
    mirror: {
      about: 'A steady broad reflection slides across freshly polished tiles.',
      params: { width: 0.28, ripples: 8, roughness: 0.045, slope: 0.08 }, speed: 0.76,
    },
  },
  build(fx) { reflect(fx, false); },
  reduced(fx) { reflect(fx, true); },
});
