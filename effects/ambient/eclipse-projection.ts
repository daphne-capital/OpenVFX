import { defineEffect, keys } from '../../core/index.ts';
import { eclipseProjection } from '../../shapes/eclipse-projection.ts';

export default defineEffect({
  id: 'ambient.eclipse-projection',
  title: 'Projected sun crescent shadow',
  category: 'ambient',
  use: 'Place on the ground under a tree during a partial eclipse to cast the crescent sun through gaps in the leaves.',
  find: {
    en: ['projected sun crescent shadow', 'solar eclipse pinhole projection', 'dappled sunlight', 'crescent shadows under trees', 'partial eclipse light'],
    zh: ['日偏食树影', '新月形太阳投影', '树荫下的月牙光斑', '小孔成像', '斑驳阳光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 4,
  release: 0.65,
  extent: 2.5,
  extentMax: 2.8,
  kind: 'glow',
  objects: [],
  params: {
    radius: { default: 0.83, min: 0.56, max: 1.04, about: 'Radius of the central solar image in world units.' },
    count: { default: 7, min: 0, max: 8, about: 'Number of smaller leaf-gap projections, 0 for none.' },
    spread: { default: 1.76, min: 1.38, max: 1.92, about: 'Distance from the centre to the surrounding patches of light.' },
    opening: { default: 0.67, min: 0.36, max: 2, about: 'Separation of the lunar and solar centres in solar radii, reaching a full sun at two.' },
    bearing: { default: 0.72, min: -3.14, max: 3.14, about: 'Direction of the dark bite in radians from the right.' },
    sway: { default: 0.14, min: 0.02, max: 0.23, about: 'Distance the projections wander as the canopy sways.' },
    fringe: { default: 0.09, min: 0.035, max: 0.17, about: 'Width of the penumbra as a share of the solar radius.' },
  },
  variants: {
    sun: {
      about: 'Use a single open golden sun with alternating long and short rays for clear midday light.',
      colors: ['#ffad19', '#ff6828', '#ffe250', '#fff8be'],
      params: { count: 0, opening: 2, radius: 1.04, fringe: 0.15, sway: 0.04 },
    },
    sliver: {
      about: 'Scatter thin cool slivers in the deep shade just before totality.',
      colors: ['#7ddaff', '#6259c2', '#c5faff', '#ffffff'],
      params: { opening: 0.39, bearing: -1.1, count: 8, spread: 1.84, fringe: 0.05 },
    },
    sunset: {
      about: 'Cast three broad copper crescents beside a low sun at the end of the day.',
      colors: ['#fc823b', '#c63350', '#ffbe3a', '#fff1b5'],
      params: { opening: 1.05, bearing: 1.56, count: 3, spread: 1.51, radius: 0.95 },
      stretch: [1.2, 0.72],
    },
  },
  build(fx) {
    const { radius, count, spread, opening, bearing, sway, fringe } = fx.p;
    const half = 2.95;
    const size = half * Math.sqrt(fx.intensity);
    const p = {
      radius: radius / half, count: Math.round(count), spread: spread / half,
      opening, bearing, sway: sway / half, fringe,
    };
    const close = { size: keys([0, 1], [0.24, 0.88], [0.7, 0.12], [0.88, 0]) };
    if (p.count > 0) fx.shape(eclipseProjection, {
      name: 'dapples', space: 'ground', size, close, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...p, layer: 2 }, glow: 0.35,
    });
    fx.shape(eclipseProjection, {
      name: 'penumbra', space: 'ground', size, close, color: 'secondary', color2: 'primary',
      p: { ...p, layer: 0 }, glow: 0.23,
    });
    fx.shape(eclipseProjection, {
      name: 'crescent', space: 'ground', size, close, color: 'gold', color2: 'secondary', color3: 'core',
      p: { ...p, layer: 1 }, glow: 0.28,
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.08 });
  },
});
