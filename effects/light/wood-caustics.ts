import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { timberDeck, tideLace } from '../../shapes/wood-caustics.ts';

type Params = 'radius' | 'boards' | 'grain' | 'cells' | 'travel' | 'bend' | 'strand';

function makeBuilder(motion: number) {
  return function build(fx: Fx<Params>): void {
    const { radius, grain, cells, travel, bend, strand } = fx.p;
    const boards = Math.round(fx.p.boards);
    const size = radius * (0.84 + 0.16 * Math.sqrt(fx.intensity));
    const phase = fx.rand.angle();
    const close = { size: keys([0, 1], [0.22, 0.73], [0.58, 0], [1, 0]) };
    const surface = { size: [size, size * 0.76] as [number, number], space: 'ground' as const, close };
    const waves = {
      boards, cells, travel: travel * motion, bend, phase,
      strand: strand * (0.76 + 0.24 * Math.sqrt(fx.intensity)),
    };
    fx.shape(timberDeck, {
      ...surface, name: 'wood', color: 'secondary', color2: 'accent', color3: 'primary',
      p: { boards, grain }, glow: 0,
    });
    fx.shape(tideLace, {
      ...surface, name: 'web', color: 'primary', color2: 'accent', color3: 'core',
      p: { ...waves, glints: 0 }, glow: 0.54,
    });
    fx.shape(tideLace, {
      ...surface, name: 'glints', color: 'accent', color2: 'core', color3: 'primary',
      p: { ...waves, glints: 1 }, glow: 0.8,
    });
    fx.sound('sweep', { volume: 0.13, pitch: 0.58 });
  };
}

export default defineEffect({
  id: 'light.wood-caustics',
  title: 'Drifting light web on wood',
  category: 'light',
  use: 'Centre on a timber deck or submerged floor to cast a moving net of refracted light across the grain.',
  find: {
    en: ['drifting light web on wood', 'water caustics on planks', 'rippled sunlight on timber', 'pool reflections on a wooden dock'],
    zh: ['木板上漂移的光网', '水波焦散映在木地板上', '木栈道上的粼粼波光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 6, release: 0.65,
  extent: 2.6, extentMax: 3.5,
  kind: 'lightcast', objects: ['wood'],
  params: {
    radius: { default: 2.5, min: 1.65, max: 3.4, about: 'Half span of the illuminated deck in world units.' },
    boards: { default: 5, min: 3, max: 7, about: 'Number of individual timber planks splitting the light.' },
    grain: { default: 5, min: 2, max: 8, about: 'Growth lines curling around each knot across a plank.' },
    cells: { default: 2.8, min: 1.6, max: 4.2, about: 'Density of the light cells across the surface.' },
    travel: { default: 0.54, min: 0.16, max: 0.93, about: 'Distance the refracted pattern drifts in cell widths per swell.' },
    bend: { default: 0.16, min: 0.055, max: 0.25, about: 'Curvature of the ripples bending each line of light.' },
    strand: { default: 0.066, min: 0.035, max: 0.11, about: 'Breadth of each focused thread and its bright junctions.' },
  },
  variants: {
    sunPier: {
      about: 'Broad, leisurely golden reflections wash over wide cedar boards in afternoon light.',
      colors: ['#ffc36b', '#904320', '#ffedac', '#fffbe1'], speed: 0.72,
      params: { cells: 1.8, boards: 3, strand: 0.09, travel: 0.36 },
    },
    moonPool: {
      about: 'Fine silver threads play over a dark blue deck in still moonlight.',
      colors: ['#69ccfc', '#21356c', '#a8faff', '#e8ffff'],
      params: { cells: 3.8, travel: 0.23, strand: 0.041, grain: 3 },
    },
    tidalRush: {
      about: 'Fast curling green ripples run over narrow weathered boards in rough water.',
      colors: ['#39e5a8', '#805331', '#b2ffdd', '#fffacd'], speed: 1.4,
      params: { boards: 7, bend: 0.24, travel: 0.88, grain: 7 },
    },
  },
  build: makeBuilder(1),
  reduced: makeBuilder(0.09),
});
