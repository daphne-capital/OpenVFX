import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { looseFabric, streetSetts } from '../../shapes/ambient-cobblestone-cloth.ts';

const stir = (calm: boolean) => (fx: Fx) => {
  const { radius, stones, length, width, folds, gust, trim, lean } = fx.p as Record<
    'radius' | 'stones' | 'length' | 'width' | 'folds' | 'gust' | 'trim' | 'lean', number>;
  const phase = fx.rand.next() * TAU;
  const size = radius * Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [0.18, 0.95], [0.63, 0.24], [0.86, 0], [1, 0]) };
  const panel = { length, breadth: width, folds, gust: gust * (calm ? 0.16 : 1), trim, phase, lean };
  fx.shape(streetSetts, {
    name: 'cobbles', space: 'ground', size, close, glow: 0,
    color: 'secondary', color2: 'accent', color3: 'primary',
    p: { stones, salt: fx.rand.next() * 8, tint: fx.recoloured('cobbles') ? 1 : 0 },
  });
  fx.shape(looseFabric, {
    name: 'shadow', space: 'ground', size, close, glow: 0,
    color: 'secondary', p: { ...panel, layer: 0 },
  });
  const dyed = fx.recoloured('cloth');
  fx.shape(looseFabric, {
    name: 'cloth', space: 'ground', size, close, glow: 0,
    color: dyed ? 'primary' : 'bad', color2: dyed ? 'secondary' : 'bad', color3: dyed ? 'accent' : 'bad',
    p: { ...panel, layer: 1 },
  });
  fx.shape(looseFabric, {
    name: 'selvedge', space: 'ground', size, close, glow: 0,
    color: fx.recoloured('selvedge') ? 'primary' : 'gold', color2: 'core', color3: 'accent',
    p: { ...panel, layer: 2 },
  });
  fx.sound('whoosh', { loop: true, volume: 0.065, pitch: 0.6 });
};

export default defineEffect({
  id: 'ambient.cobblestone-cloth',
  title: 'Red cloth stirring on cobblestones',
  category: 'ambient',
  use: 'Place at the centre of a street clue where a gust catches the loose end of a fallen scarf.',
  find: {
    en: ['red cloth stirring on cobblestones', 'wind lifting a fallen scarf', 'rag fluttering on stone pavement', 'discarded fabric in a breeze'],
    zh: ['鹅卵石路上随风飘动的红布', '石板路上的红围巾', '风吹布角', '街头落下的布料'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.8,
  extent: 2.1, extentMax: 2.8,
  kind: 'deform', objects: ['cobbles'],
  params: {
    radius: { default: 2.1, min: 1.45, max: 2.8, about: 'Half span of the patch of street in world units.' },
    stones: { default: 6, min: 4, max: 9, about: 'Number of stone courses across the paving.' },
    length: { default: 0.73, min: 0.49, max: 0.81, about: 'Length of the scarf relative to the paving.' },
    width: { default: 0.34, min: 0.16, max: 0.38, about: 'Breadth of the loose cloth relative to the paving.' },
    folds: { default: 2.3, min: 1.3, max: 4.2, about: 'Number of creases gathered across the cloth.' },
    gust: { default: 0.17, min: 0.045, max: 0.26, about: 'How far the loose corner curls in the breeze.' },
    trim: { default: 0.021, min: 0.009, max: 0.045, about: 'Width of the woven border inside the hem.' },
    lean: { default: 0.24, min: -0.34, max: 0.42, about: 'Diagonal slope of the scarf along the road.' },
  },
  variants: {
    pennant: { about: 'A long narrow crimson strip flicks sharply over small paving stones.', colors: ['#dc1628', '#800920', '#ff7944'], params: { length: 0.8, width: 0.16, stones: 8, gust: 0.25 }, speed: 1.4 },
    shawl: { about: 'A wide blue shawl settles in deep folds on large old stones.', colors: ['#4777bd', '#17275f', '#91dbea'], params: { width: 0.37, folds: 3.6, stones: 4, gust: 0.08, lean: -0.22 }, speed: 0.7 },
    scrap: { about: 'A small untrimmed scrap of ochre cloth stirs on a bare floor.', colors: ['#d69b48', '#793a23', '#ffe5a0'], params: { length: 0.51, folds: 1.5, lean: -0.31 }, parts: { cobbles: { off: true }, selvedge: { off: true } } },
  },
  build: stir(false),
  reduced: stir(true),
});
