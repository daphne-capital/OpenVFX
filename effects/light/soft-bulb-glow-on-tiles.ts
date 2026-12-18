import { defineEffect, keys } from '../../core/index.ts';
import { glazedTileLight, pendantBulb, tileFilament } from '../../shapes/soft-bulb-glow-on-tiles.ts';

export default defineEffect({
  id: 'light.soft-bulb-glow-on-tiles',
  title: 'Soft bulb glow on tiles',
  category: 'light',
  use: 'Place at the centre of a hanging bulb to light the glazed wall behind it until the switch goes off.',
  find: {
    en: ['soft bulb glow on tiles', 'lamp light on a tiled wall', 'ceramic tile reflections', 'bare hanging light bulb', 'incandescent light spill'],
    zh: ['瓷砖上的柔和灯光', '吊灯灯泡', '瓷砖墙面反光', '白炽灯光晕', '浴室灯光'],
  },
  events: ['objective'],
  timing: 'sustained', duration: 3, release: 0.65,
  extent: 2.2, extentMax: 3,
  elemental: true, kind: 'glow', objects: ['tiles', 'bulb'],
  params: {
    radius: { default: 2.2, min: 1.55, max: 3, about: 'Half-width of the illuminated wall in units.' },
    count: { default: 6, min: 4, max: 10, about: 'Number of ceramic tiles across the light patch.' },
    joint: { default: 0.032, min: 0.012, max: 0.07, about: 'Width of the recessed grout on each side of a tile as a share of its pitch.' },
    polish: { default: 0.72, min: 0.15, max: 1, about: 'Strength of the reflected highlights along the glazed edges.' },
    bulbSize: { default: 0.32, min: 0.21, max: 0.44, about: 'Size of the pendant and its filament relative to the lit wall.' },
    brightness: { default: 1, min: 0.62, max: 1.34, about: 'Strength and spread of the light reaching the wall.' },
    breath: { default: 0.16, min: 0.04, max: 0.36, about: 'Depth of the slow change in filament power.' },
  },
  variants: {
    candlelight: { about: 'A low amber bulb washes large tiles in a quiet washroom.', colors: ['#ffaf48', '#98452c', '#ffe39a', '#fff8d4'], params: { count: 4, brightness: 0.77, bulbSize: 0.4 }, speed: 0.73 },
    subway: { about: 'A cool white work light catches the bevels of small glossy station tiles.', colors: ['#8de7ff', '#295485', '#baf7ec', '#f5ffff'], params: { count: 9, brightness: 1.27, polish: 1, bulbSize: 0.24 } },
    nightLight: { about: 'A small rosy night light gently pulses over broad seams.', colors: ['#ff899c', '#562560', '#ffbc8d', '#fff3df'], scale: 0.76, params: { joint: 0.057, breath: 0.33, brightness: 0.7, polish: 0.22 } },
  },
  build(fx) {
    const { radius, count, joint, polish, bulbSize, brightness, breath } = fx.p as Record<
      'radius' | 'count' | 'joint' | 'polish' | 'bulbSize' | 'brightness' | 'breath', number>;
    const phase = fx.rand.next() * 2 * Math.PI;
    const shift = (fx.rand.next() - 0.5) * 0.56;
    const size = radius * Math.sqrt(fx.intensity);
    const bulb = size * bulbSize;
    const power = (u: number) => brightness * (1 - breath * (0.5 + 0.5 * Math.cos(2 * Math.PI * u + phase)));
    const wall = { count, joint, polish, shift, power };
    const close = { size: keys([0, 1], [0.32, 0.77], [0.72, 0.1], [0.86, 0]) };
    const cool = { size: keys([0, 1], [0.24, 0.78], [0.56, 0.12], [0.73, 0]) };
    fx.shape(glazedTileLight, {
      name: 'tiles', size, color: 'secondary', color2: 'primary', color3: 'accent', p: wall, close,
    });
    fx.shape(glazedTileLight, {
      name: 'spill', size, color: 'primary', color2: 'accent', color3: fx.look.solid > 0 ? 'secondary' : 'core', glow: 0.42,
      p: { ...wall, spill: 1 }, close: { ...close, p: { power: keys([0, 1], [0.6, 0.23], [1, 0.08]) } },
    });
    fx.light({ name: 'spill', radius: size, color: 'primary', intensity: u => 0.72 * power(u) });
    fx.shape(pendantBulb, {
      name: 'bulb', size: bulb, color: 'primary', color2: 'core', color3: 'secondary', p: { power }, close: cool,
    });
    fx.shape(tileFilament, {
      name: 'filament', size: bulb * 0.48, color: 'accent', color2: 'secondary', p: { power }, glow: 0.08, close: cool,
    });
    fx.sound('pop', { volume: 0.13, pitch: 1.25 });
  },
});
