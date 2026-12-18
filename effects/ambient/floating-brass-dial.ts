import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { brassDial, dialLight, dialPointer } from '../../shapes/floating-brass-dial.ts';

const turn = Math.PI * 2;

function dialMotion(motion: number) {
  return function build(fx: Fx) {
    const { radius, hover, swing, marks, rim, spread, dust, reach } = fx.p as Record<
      'radius' | 'hover' | 'swing' | 'marks' | 'rim' | 'spread' | 'dust' | 'reach', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, turn);
    const bearing = fx.rand.range(-0.72, -0.32);
    const wave = (u: number) => Math.sin(turn * u + phase);
    const pos = (u: number): [number, number] => [0.048 * k * motion * Math.cos(turn * u + phase),
      k * (0.06 + motion * hover * wave(u))];
    const rock = (u: number) => 0.085 * motion * Math.cos(turn * u + phase);
    const close = { size: (u: number) => Math.pow(Math.max(0, 1 - u * 1.22), 2) };
    const size = radius * k;

    fx.shape(dialLight, {
      name: 'lightShaft', size: 1.82 * k, close, glow: 0.32,
      color: fx.recoloured('lightShaft') ? 'primary' : 'gold', color2: fx.recoloured('lightShaft') ? 'accent' : 'core', color3: 'secondary',
      p: { spread, drift: u => 0.046 * motion * wave(u) },
    });
    fx.shape(brassDial, {
      name: 'bezel', pos, size, close, rot: rock, glow: 0,
      color: fx.recoloured('bezel') ? 'primary' : 'gold', color2: 'secondary', color3: fx.recoloured('bezel') ? 'accent' : 'core',
      p: { marks: Math.round(marks), rim, enamel: fx.recoloured('bezel') ? 1 : 0, shine: u => 1.31 + motion * 0.93 * wave(u) },
    });
    fx.shape(dialPointer, {
      name: 'needle', pos, size, close, glow: 0,
      color: 'accent', color2: fx.recoloured('needle') ? 'primary' : 'gold', color3: 'core',
      rot: u => rock(u) + bearing + motion * swing * Math.sin(turn * u + phase + 0.82),
      p: { reach: reach * (0.92 - rim) },
    });
    fx.sprites({
      name: 'dust', rate: dust * fx.intensity, life: [0.78, 1.5], sprite: 'mote',
      from: { shape: 'box', w: 1.95 * k, h: 1.93 * k, at: [-0.17 * k, -0.14 * k] },
      speed: [0.025 * motion, 0.12 * motion], gravity: -0.32 * motion, drag: 0.65,
      size: [0.022 * k, 0.051 * k], sizeOver: u => Math.sin(Math.PI * u) ** 2,
      color: ['secondary', 'core', 'primary'], glow: 0.68, close: { size: u => Math.max(0, 1 - 3 * u) },
    });
    fx.sound('hit', { pitch: 1.65, volume: 0.12 });
  };
}

export default defineEffect({
  id: 'ambient.floating-brass-dial',
  title: 'Floating brass dial in light',
  category: 'ambient',
  use: 'Place at the centre of a suspended quest relic to show its brass dial seeking a bearing in a shaft of light.',
  find: {
    en: ['floating brass dial in light', 'hovering compass in a sunbeam', 'illuminated antique gauge', 'suspended golden dial', 'floating compass needle'],
    zh: ['光束中悬浮的黄铜表盘', '漂浮的指南针', '古铜仪表盘', '金色罗盘', '摇摆的指针'],
  },
  events: ['buff.luck'],
  timing: 'sustained', duration: 3, release: 0.56,
  extent: 1.86, extentMax: 1.98,
  kind: 'glow', objects: ['bezel', 'needle'],
  params: {
    radius: { default: 0.96, min: 0.63, max: 1.08, about: 'Half-size of the suspended instrument.' },
    hover: { default: 0.15, min: 0.045, max: 0.24, about: 'Vertical travel above and below the resting point.' },
    swing: { default: 0.79, min: 0.16, max: 1.72, about: 'Needle excursion to either side of its bearing in radians.' },
    marks: { default: 12, min: 6, max: 18, about: 'Number of major divisions engraved around the dial.' },
    rim: { default: 0.17, min: 0.1, max: 0.28, about: 'Width of the polished bezel relative to the dial radius.' },
    spread: { default: 0.52, min: 0.33, max: 0.7, about: 'Width of the light shaft and its pool below the dial.' },
    dust: { default: 16, min: 5, max: 32, about: 'Drifting grains caught in the light each second.' },
    reach: { default: 0.87, min: 0.6, max: 0.97, about: 'How far the pointer reaches across the enamel face.' },
  },
  variants: {
    navigator: { about: 'A broad marine compass with a narrow silver rim and a steady red pointer.',
      colors: ['#c5e9fb', '#07455e', '#ff4932', '#fffbda'], params: { radius: 1.07, marks: 16, rim: 0.11, swing: 0.25 } },
    pocket: { about: 'A little copper compass bobs in a narrow beam with sparse dust.',
      colors: ['#ee9658', '#782b1d', '#91fcdf', '#fff6ce'], params: { radius: 0.65, marks: 8, hover: 0.23, dust: 6, spread: 0.34 } },
    divination: { about: 'A thick amethyst dial swings widely through a violet haze of glitter.',
      colors: ['#bd8bfd', '#501db6', '#ffcf4e', '#fff9fd'], params: { swing: 1.55, spread: 0.68, rim: 0.26, dust: 31 }, speed: 1.3 },
  },
  build: dialMotion(1),
  reduced: dialMotion(0.14),
});
