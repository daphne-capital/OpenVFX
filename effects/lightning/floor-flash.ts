import { defineEffect, keys } from '../../core/index.ts';
import { electricArc } from '../../blocks/energy.ts';
import { flashPaving, flashReflection } from '../../shapes/floor-flash.ts';

export default defineEffect({
  id: 'lightning.floor-flash',
  title: 'Lightning on a dark floor',
  category: 'lightning',
  use: 'Place at floor level for a lightning flash that briefly reveals dark tiles and reflects in their polish.',
  find: {
    en: ['lightning flash illuminating dark floor', 'lightning reflected on tiles', 'storm light on stone paving', 'lightning lighting up the ground'],
    zh: ['闪电照亮黑暗地板', '雷光照亮石砖', '地面闪电倒影'],
  },
  events: ['weather.thunder', 'strike.lightning'],
  timing: 'once',
  duration: 0.84,
  extent: 3,
  extentMax: 3.8,
  center: [0, 0.4],
  kind: 'lightcast',
  objects: ['tiles'],
  elemental: true,
  params: {
    radius: { default: 2.55, min: 1.8, max: 3.25, about: 'Half span of the illuminated floor.' },
    depth: { default: 0.49, min: 0.32, max: 0.67, about: 'Depth of the visible tiles relative to the span.' },
    tiles: { default: 7, min: 4, max: 12, about: 'Number of paving stones across the middle row.' },
    height: { default: 3.15, min: 2.1, max: 4.1, about: 'Height of the bolt above the floor.' },
    bend: { default: 0.23, min: 0.12, max: 0.33, about: 'Sideways reach of the bends in the bolt and its reflection.' },
    width: { default: 0.105, min: 0.07, max: 0.18, about: 'Thickness of the lightning channel.' },
    gloss: { default: 0.91, min: 0.32, max: 1.6, about: 'Breadth of the broken streaks reflected in the floor.' },
    linger: { default: 0.65, min: 0.45, max: 0.78, about: 'Seconds before the last lit stone disappears.' },
  },
  variants: {
    iceHall: { about: 'A tall blue fork shines across broad slabs of polished ice.', colors: ['#55bcff', '#343690', '#bbffff'], params: { height: 3.95, tiles: 4, gloss: 1.5, depth: 0.62 } },
    cinder: { about: 'A short amber discharge hits a small patch of dull brick.', colors: ['#ff922d', '#b23826', '#ffee80'], params: { radius: 1.88, height: 2.3, tiles: 11, gloss: 0.34, linger: 0.47 }, parts: { forks: { off: true } } },
    violetStorm: { about: 'A thick violet bolt leaves a wide, slow purple reflection in the rain.', colors: ['#ce74ff', '#5624ac', '#ffabe6'], params: { bend: 0.32, width: 0.165, radius: 3.2, depth: 0.39, linger: 0.77 }, speed: 0.8 },
  },
  build(fx) {
    const { radius, depth, tiles, height, bend, width, gloss, linger } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const energy = keys([0, 0.08], [0.12, 1], [0.25, 0.82], [0.52, 0.39], [0.89, 0.02], [1, 0]);
    const reach = keys([0, 0.3], [0.13, 1], [0.36, 0.98], [0.63, 0.61], [0.79, 0.12], [0.84, 0], [1, 0]);
    fx.shape(flashPaving, {
      name: 'tiles', space: 'ground', dur: linger, size: radius * k,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      alpha: flat ? 1 : keys([0, 0.2], [0.09, 1], [0.48, 1], [0.94, 0], [1, 0]),
      p: { reach, depth, tiles, energy, pigment: fx.recoloured('tiles') ? 1 : 0 },
    });
    fx.shape(flashReflection, {
      name: 'reflection', space: 'ground', dur: linger * 0.9, size: radius * k,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.68,
      p: { depth, reach, energy: flat ? 1 : energy, gloss, bend },
    });

    // Each fork starts on a specific knee of the main path, not a point in free space.
    electricArc(fx, '', { height, bend, width, radius: radius * 0.54, duration: linger * 0.61, contact: linger * 0.11 });
    fx.sound('zap');
    fx.sound('thunder', { at: 0.11 });
    fx.feel({ shake: 0.12 });
  },
});
