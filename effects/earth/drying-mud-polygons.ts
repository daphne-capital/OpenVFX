import { defineEffect, keys } from '../../core/index.ts';
import { mudPlates } from '../../shapes/mud-plates.ts';

export default defineEffect({
  id: 'earth.drying-mud-polygons',
  title: 'Drying mud cracks into polygons',
  category: 'earth',
  use: 'Place on wet ground as drought or heat dries the surface into curled plates of clay.',
  find: {
    en: ['drying mud cracks into polygons', 'parched lake bed', 'drought cracks', 'mud drying out', 'desiccated soil', 'cracked earth tiles'],
    zh: ['泥浆干裂成多边形', '龟裂的泥地', '湖床干涸', '干旱地裂'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2.4,
  extent: 2.2,
  extentMax: 3,
  kind: 'branch',
  objects: ['mud'],
  params: {
    radius: { default: 2.2, min: 1.35, max: 3, about: 'Half width of the ground patch in world units.' },
    cells: { default: 3.3, min: 2.1, max: 5.1, about: 'Number of clay plates per patch radius.' },
    gap: { default: 0.064, min: 0.034, max: 0.105, about: 'How far the plates draw apart as a fraction of their spacing.' },
    roughness: { default: 0.6, min: 0.12, max: 1.2, about: 'Amount of chipping and jagged bends along the cracks.' },
    drying: { default: 0.57, min: 0.36, max: 0.72, about: 'Fraction of the play before the drying front reaches the far bank.' },
    rim: { default: 0.068, min: 0.028, max: 0.12, about: 'Breadth of the curled lip on each exposed face.' },
  },
  variants: {
    redClay: { about: 'Broad terracotta slabs split slowly along deep gullies.', colors: ['#ce723e', '#5a2e22', '#f7bd75'], speed: 0.75, params: { cells: 2.3, gap: 0.095, rim: 0.09 } },
    saltFlat: { about: 'A pale salt pan crazes into many close, fine tiles.', colors: ['#e8d3ad', '#846f64', '#fff9ed'], params: { cells: 4.9, gap: 0.036, roughness: 0.26 } },
    scorched: { about: 'A small dark patch breaks quickly into severely chipped flakes.', colors: ['#735044', '#341e1a', '#eda452'], scale: 0.74, speed: 1.5, params: { roughness: 1.14, drying: 0.38, rim: 0.105 } },
  },
  build(fx) {
    const { radius, cells, gap, roughness, drying, rim } = fx.p;
    const size = radius * Math.sqrt(fx.intensity);
    const p = {
      cells, gap, rough: roughness, rim,
      front: keys([0, -0.25], [0.1, 0.02], [drying * 0.65, 0.81], [drying, 1.45], [1, 1.45]),
      reach: keys([0, 0.02], [0.07, 0.85], [0.14, 1], [0.82, 1], [0.97, 0.62]),
      wear: keys([0, 0], [0.75, 0], [0.88, 0.38], [0.97, 1]),
    };
    const ground = { space: 'ground' as const, dur: 2.4, size, glow: 0, alpha: keys([0, 0], [0.06, 1], [0.86, 1], [0.97, 0]) };
    fx.shape(mudPlates, { ...ground, name: 'mud', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, pass: 0 } });
    fx.shape(mudPlates, { ...ground, name: 'fissures', color: 'secondary', color2: 'primary', p: { ...p, pass: 1 } });
    fx.shape(mudPlates, { ...ground, name: 'curledEdges', color: 'accent', color2: 'core', p: { ...p, pass: 2 } });
    fx.sound('hit', { at: drying * 0.65, pitch: 0.77, volume: 0.27 });
    fx.sound('hit', { at: drying * 1.48, pitch: 1.25, volume: 0.16 });
  },
});
