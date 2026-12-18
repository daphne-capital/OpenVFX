import { defineEffect, keys } from '../../core/index.ts';
import { floorPads, padWave } from '../../shapes/floor-pad-ripple.ts';

function bank(calm: number): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { rows, radius, span, depth, travel, dwell, width } = fx.p as Record<
      'rows' | 'radius' | 'span' | 'depth' | 'travel' | 'dwell' | 'width', number>;
    const reach = radius * Math.sqrt(fx.intensity);
    const salt = fx.rand.range(0, 1);
    const size = keys([0, 0], [0.09, reach], [0.76, reach], [0.82, reach * 0.87],
      [0.9, reach * 0.32], [0.94, reach * 0.09], [0.96, 0]);
    const p = { count: 2 * Math.round(rows) + 1, span, depth: depth * (1 - 0.69 * calm),
      travel, dwell, salt, calm };
    fx.shape(floorPads, {
      name: 'pads', space: 'ground', size, color: 'primary', color2: 'secondary', color3: 'accent', p,
    });
    fx.shape(floorPads, {
      name: 'pressure', space: 'ground', size, color: 'accent', color2: 'core', glow: 0.45,
      p: { ...p, lights: 1 },
    });
    fx.shape(padWave, {
      name: 'wave', space: 'ground', at: 1.5 * (0.1 + dwell * 0.19), dur: 1.5 * travel,
      size: reach, color: 'accent', color2: 'core', glow: 0.29,
      p: { offset: 0.2 / p.count, radius: u => 0.04 + u * 0.94 * (1 - 1 / p.count),
        width: u => width * (1 - u * u * u) },
      alpha: u => 1 - u ** 5,
    });
    fx.sound('hit', { at: 0.16, volume: 0.47, pitch: 0.76 });
    fx.feel({ shake: 0.08 });
  };
}

export default defineEffect({
  id: 'tech.floor-pad-ripple',
  title: 'Floor pad ripple',
  category: 'tech',
  use: 'Play at a landing point to press a bank of sprung floor pads down in a wave and let them rebound.',
  find: {
    en: ['rippling floor pads compressing', 'spring floor tiles', 'pressure plate wave', 'squashing floor pads', 'bouncy tile rebound'],
    zh: ['地板垫波浪式下压', '弹簧地板', '压力板涟漪', '地砖压缩回弹'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.5, extent: 2.5, extentMax: 3.5,
  kind: 'wave', objects: ['pads'], elemental: true,
  params: {
    rows: { default: 2, min: 1, max: 4, about: 'Rows of pads from the centre to each edge.' },
    radius: { default: 2.5, min: 1.5, max: 3.5, about: 'Half the width of the sprung floor in units.' },
    span: { default: 0.9, min: 0.68, max: 0.955, about: 'Share of each socket filled by its pad.' },
    depth: { default: 0.4, min: 0.14, max: 0.45, about: 'Distance each pad sinks in tile half-widths.' },
    travel: { default: 0.43, min: 0.24, max: 0.5, about: 'Fraction of the play for the wave to reach the outer corners.' },
    dwell: { default: 0.26, min: 0.17, max: 0.34, about: 'Fraction of the play each pad takes to compress and recover.' },
    width: { default: 0.045, min: 0.018, max: 0.092, about: 'Thickness of the pressure front relative to the floor radius.' },
  },
  variants: {
    trampoline: { about: 'A fast bounce on nine widely spaced cushions for a springboard.',
      params: { rows: 1, span: 0.76, depth: 0.45, travel: 0.28 }, speed: 1.38, colors: ['#ffaf36', '#c34346', '#fff18a'] },
    sensorGrid: { about: 'A fine array of shallow switches lights up beneath a footstep.',
      params: { rows: 4, depth: 0.17, span: 0.94, width: 0.022 }, colors: ['#29cda7', '#245286', '#caff65'] },
    heavyPress: { about: 'A broad slow depression spreads under a heavy landing.',
      params: { dwell: 0.34, travel: 0.48, depth: 0.45, width: 0.087 }, speed: 0.76, colors: ['#b980ff', '#51318b', '#ff7379'] },
  },
  build: bank(0), reduced: bank(1),
});
