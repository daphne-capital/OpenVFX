import { defineEffect, keys } from '../../core/index.ts';
import { crystalFloor } from '../../shapes/crystal-floor-tiling.ts';

export default defineEffect({
  id: 'ambient.crystal-floor-tiling',
  title: 'Red crystal floor tiling',
  category: 'ambient',
  use: 'Centre this patch of cut ruby tiles on a dangerous floor panel until the trap fires.',
  find: {
    en: ['red crystal floor tiling', 'ruby tile floor', 'glittering gemstone pavement', 'faceted red glass tiles', 'crystal trap floor'],
    zh: ['红水晶地砖', '红宝石地板', '水晶铺地', '红色玻璃砖', '闪光陷阱地面'],
  },
  events: ['attack.warning'],
  kind: 'sweep',
  objects: ['tiles', 'bevels'],
  timing: 'loop',
  duration: 3,
  attack: 0.2,
  release: 0.55,
  extent: 2.8,
  extentMax: 4,
  params: {
    radius: { default: 2.8, min: 1.6, max: 4, about: 'Half the width of the paved area in world units.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of cut stones along each side.' },
    depth: { default: 0.65, min: 0.44, max: 0.96, about: 'Front to back reach relative to the width.' },
    joint: { default: 0.045, min: 0.016, max: 0.13, about: 'Gap between stones as a fraction of their pitch.' },
    bevel: { default: 0.24, min: 0.12, max: 0.42, about: 'Width of the polished slope around each tile.' },
    band: { default: 0.46, min: 0.2, max: 0.9, about: 'How long the reflection lights each facet during a pass.' },
  },
  variants: {
    garnet: { about: 'Three broad, deeply cut garnets across a heavy pressure plate.', colors: ['#d31a39', '#650735', '#ff995a'], params: { count: 3, bevel: 0.4, joint: 0.09 } },
    sapphire: { about: 'A fine blue mosaic for an enchanted hall seen from above.', colors: ['#367dff', '#26139c', '#71fcff'], params: { count: 8, depth: 0.92, bevel: 0.15 } },
    jade: { about: 'A low green platform with a slow wash of gold across narrow joints.', colors: ['#0bbc87', '#02595c', '#ffe67a'], speed: 0.6, params: { depth: 0.45, joint: 0.02, band: 0.84 } },
  },
  build(fx) {
    const { radius, count, depth, joint, bevel, band } = fx.p as Record<'radius' | 'count' | 'depth' | 'joint' | 'bevel' | 'band', number>;
    const grain = fx.rand.int(71);
    const p = { count: Math.round(count), depth, joint, bevel, band, grain, phase: (u: number) => u };
    const panel = {
      space: 'ground' as const, size: radius * Math.sqrt(fx.intensity),
      close: { size: keys([0, 1], [0.19, 0.89], [0.49, 0.33], [0.64, 0.09], [0.75, 0]) },
    };
    fx.shape(crystalFloor, {
      ...panel, name: 'tiles', color: fx.recoloured('tiles') ? 'primary' : 'bad',
      color2: 'secondary', color3: fx.recoloured('tiles') ? 'accent' : 'bad', p: { ...p, pass: 0 },
    });
    fx.shape(crystalFloor, {
      ...panel, name: 'bevels', color: 'secondary',
      color2: fx.recoloured('bevels') ? 'accent' : 'bad', color3: 'core', p: { ...p, pass: 1 },
    });
    fx.shape(crystalFloor, {
      ...panel, name: 'reflection', color: fx.recoloured('reflection') ? 'primary' : 'bad',
      color2: fx.recoloured('reflection') ? 'accent' : 'light', color3: 'core', glow: 0.35, p: { ...p, pass: 2 },
    });
    fx.sound('hit', { volume: 0.13, pitch: 1.6 });
  },
});
