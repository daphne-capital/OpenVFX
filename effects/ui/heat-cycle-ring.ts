import { defineEffect, keys } from '../../core/index.ts';
import { heatTicks, heatTrack, heatWaves } from '../../shapes/heat-cycle-ring.ts';

export default defineEffect({
  id: 'ui.heat-cycle-ring',
  title: 'Heat cycle ring',
  category: 'ui',
  kind: 'hud',
  objects: [],
  use: 'Center on a weapon or machine indicator to show repeated heating and cooling with glowing radial ticks.',
  find: {
    en: ['glowing tick ring heat cycle', 'segmented overheat gauge', 'circular thermal meter', 'temperature dial', 'weapon heat cooldown'],
    zh: ['发光刻度环热循环', '过热指示器', '环形温度计', '武器冷却刻度', '升温降温循环'],
  },
  events: ['buff.attack'],
  timing: 'loop',
  duration: 3,
  release: 0.4,
  extent: 1.55,
  extentMax: 2.1,
  elemental: true,
  params: {
    radius: { default: 1.55, min: 1, max: 2.1, about: 'Outer reach of the illuminated dial.' },
    count: { default: 32, min: 12, max: 48, about: 'Number of divisions, rounded to groups of four.' },
    length: { default: 0.21, min: 0.13, max: 0.245, about: 'Length of a hot tick relative to the dial.' },
    weight: { default: 0.62, min: 0.38, max: 0.8, about: 'Share of each division painted as a tick.' },
    peak: { default: 0.61, min: 0.32, max: 0.8, about: 'Fraction of the cycle spent heating before cooldown.' },
    track: { default: 0.052, min: 0.026, max: 0.09, about: 'Width of the inner temperature scale.' },
    emblem: { default: 0.445, min: 0.31, max: 0.485, about: 'Size of the central heat symbol relative to the dial.' },
    bend: { default: 0.095, min: 0.035, max: 0.135, about: 'Sideways curl of each rising heat line.' },
  },
  variants: {
    furnace: { about: 'Thick copper bars heat slowly and vent quickly for a furnace.', colors: ['#ff742d', '#ac3642', '#ffd049'], params: { count: 16, weight: 0.8, length: 0.245, peak: 0.79 } },
    coolant: { about: 'A finely divided blue gauge spends most of its time cooling down.', colors: ['#4be8ff', '#3061bb', '#9bfbff'], params: { count: 44, peak: 0.32, track: 0.08, bend: 0.04 }, speed: 0.75 },
    reticle: { about: 'An open center leaves room for a weapon sight while the short ticks cycle quickly.', parts: { waves: { off: true } }, params: { count: 24, length: 0.14, track: 0.034 }, speed: 1.45 },
  },
  build: dial(false),
  reduced: dial(true),
});

function dial(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { radius, count, length, weight, peak, track, emblem, bend } = fx.p as Record<
      'radius' | 'count' | 'length' | 'weight' | 'peak' | 'track' | 'emblem' | 'bend', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const heat = (u: number) => {
      const t = u < peak ? u / peak : (1 - u) / (1 - peak);
      const level = t * t * (3 - 2 * t);
      return calm ? 0.64 + 0.055 * level : 0.06 + 0.94 * level;
    };
    const close = { size: keys([0, 1], [0.1, 1.015], [0.35, 0.7], [0.54, 0], [1, 0]) };
    fx.shape(heatTicks, {
      name: 'ticks', size, color: 'secondary', color2: 'primary', color3: 'core', glow: 0.65, close,
      p: { count: Math.round(count / 4) * 4, heat, length, weight, flare: fx.look.solid > 0 ? 0 : 0.78 },
    });
    fx.shape(heatTrack, {
      name: 'scale', size, color: 'secondary', color2: 'accent', glow: 0.38, close,
      p: { heat, width: track },
    });
    fx.shape(heatWaves, {
      name: 'waves', size: size * emblem, color: 'accent', color2: 'primary', color3: 'core', glow: 0.55,
      close: { size: keys([0, 1], [0.46, 0], [1, 0]) },
      p: { heat, bend, phase: u => calm ? 0 : u * 4 * Math.PI, width: u => 0.083 + 0.035 * heat(u) },
    });
    fx.sound('hit', { volume: 0.16 });
  };
}
