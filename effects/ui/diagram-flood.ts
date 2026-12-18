import { defineEffect, keys } from '../../core/index.ts';
import { floodPlan } from '../../shapes/flood-plan.ts';

export default defineEffect({
  id: 'ui.diagram-flood',
  title: 'Flooding floor plan',
  category: 'ui',
  use: 'Place at the centre of a damage display to show water overtaking connected compartments from the lower left.',
  find: {
    en: ['flat diagram flooding blue', 'floor plan filling with water', 'compartment flood indicator', 'rising water schematic', 'inundation map'],
    zh: ['平面图蓝色淹没', '舱室进水示意图', '水位上涨', '积水警报', '洪水地图'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 2,
  extent: 2,
  extentMax: 2.6,
  elemental: true,
  kind: 'hud',
  objects: ['plan'],
  params: {
    radius: { default: 2, min: 1.3, max: 2.6, about: 'Half width of the schematic including its depth scale.' },
    bays: { default: 3, min: 2, max: 5, about: 'Number of connected pairs of compartments.' },
    wall: { default: 0.035, min: 0.024, max: 0.05, about: 'Thickness of compartment edges and gauge marks.' },
    offset: { default: 0.15, min: 0.025, max: 0.27, about: 'Alternating shift of the bulkheads above and below the centre.' },
    wave: { default: 0.039, min: 0.006, max: 0.082, about: 'Ripple height on the rising waterline.' },
    lag: { default: 0.24, min: 0.04, max: 0.45, about: 'Share of the rise before the last bay starts taking water.' },
    fillTime: { default: 0.6, min: 0.34, max: 0.7, about: 'Fraction of the display time spent filling the plan.' },
  },
  variants: {
    blue: { about: 'Use a blue waterline and deep indigo pools for a maritime damage display.', colors: ['#148bfa', '#103dac', '#62e8ff', '#e0faff'], params: { bays: 4, lag: 0.34, wave: 0.058 } },
    breach: { about: 'Two large chambers fill rapidly in a red emergency warning.', colors: ['#ff5837', '#ae173e', '#ffc45a'], params: { bays: 2, fillTime: 0.36, wave: 0.078, wall: 0.044 } },
    reservoir: { about: 'A bank of five nearly level tanks rises slowly for a storage readout.', params: { bays: 5, lag: 0.05, wave: 0.01, offset: 0.04, fillTime: 0.7 }, speed: 0.75 },
  },
  build(fx) {
    const { radius, bays, wall, offset, wave, lag, fillTime } = fx.p;
    const reach = radius * Math.sqrt(fx.intensity);
    const size = keys([0, 0], [0.05, reach * 0.86], [0.1, reach], [0.79, reach], [0.86, reach * 0.68], [0.93, 0]);
    const progress = keys([0, 0], [0.08, 0], [0.08 + fillTime, 1], [1, 1]);
    const p = { bays: Math.round(bays), wall, offset, wave, lag, progress };
    fx.shape(floodPlan, {
      name: 'plan', dur: 2, size, color: 'secondary', color2: 'accent', glow: 0, p: { ...p, layer: 0 },
    });
    fx.shape(floodPlan, {
      name: 'water', dur: 2, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0, p: { ...p, layer: 1 },
    });
    fx.shape(floodPlan, {
      name: 'gauge', dur: 2, size, color: 'primary', color2: 'core', color3: 'accent', glow: 0, p: { ...p, layer: 2 },
    });
    fx.sound('click' as Parameters<typeof fx.sound>[0]);
  },
});
