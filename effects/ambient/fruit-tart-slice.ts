import { defineEffect } from '../../core/index.ts';
import { fruitTart, paringKnife } from '../../shapes/fruit-tart-slice.ts';

function smooth(a: number, b: number, u: number) {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'ambient.fruit-tart-slice',
  title: 'Knife slicing a fruit tart',
  category: 'ambient',
  use: 'Play at the center of a filled tart when a clean knife stroke divides the fruit and pastry into two portions.',
  find: {
    en: ['knife slicing fruit filling cleanly', 'cut a fruit tart', 'knife through berry jam', 'slice a strawberry pie', 'clean pastry cut', 'dessert splits in two'],
    zh: ['刀切水果馅', '利落切开水果挞', '切开草莓派', '果酱夹心切面', '甜点一分为二'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.35,
  extent: 2.05,
  extentMax: 2.55,
  center: [0, 0.38],
  kind: 'sweep',
  objects: ['tart', 'knife'],
  params: {
    radius: { default: 1.87, min: 1.5, max: 2.16, about: 'Scale of the tart and length of the cut through it.' },
    filling: { default: 0.19, min: 0.13, max: 0.26, about: 'Depth of the preserve above the pastry base.' },
    berries: { default: 1, min: 0.68, max: 1.15, about: 'Size of the berries set into the preserve.' },
    gap: { default: 0.16, min: 0.08, max: 0.23, about: 'Distance each portion slides away from the blade.' },
    breadth: { default: 1, min: 0.68, max: 1.35, about: 'Width of the blade and its riveted grip.' },
    stroke: { default: 0.27, min: 0.19, max: 0.35, about: 'Share of the play spent drawing the knife down through the filling.' },
    crumbs: { default: 8, min: 3, max: 16, about: 'Number of pastry flecks released as the edge clears the crust.' },
  },
  variants: {
    strawberry: { about: 'Plump strawberries sit on a deep ruby filling above a golden crust.', colors: ['#ff5045', '#a01348', '#ffc16a', '#fff6db'], params: { berries: 1.14, filling: 0.25, stroke: 0.32 } },
    blueberry: { about: 'Small indigo berries top a thin tart cut quickly into widely spaced pieces.', colors: ['#9976ff', '#352571', '#edaa5e', '#edefff'], params: { berries: 0.76, gap: 0.23, stroke: 0.19, filling: 0.14 } },
    apricot: { about: 'A broad knife presses slowly through a golden tart with only a few crumbs.', colors: ['#ffac28', '#d74417', '#ffe58b', '#fff9ef'], params: { breadth: 1.32, stroke: 0.35, crumbs: 3, gap: 0.09 }, speed: 0.8 },
  },
  build(fx) {
    const { radius, filling, berries, gap, breadth, stroke, crumbs } = fx.p as Record<'radius' | 'filling' | 'berries' | 'gap' | 'breadth' | 'stroke' | 'crumbs', number>;
    const end = 0.19 + stroke;
    const top = filling - 0.09 + berries * 0.226;
    const angle = 1.14;
    const reach = radius * 0.51;
    const travel = (u: number) => smooth(0.19, end, u);
    const lift = (u: number) => smooth(end + 0.045, end + 0.24, u);
    const entry = (u: number) => smooth(0, 0.12, u);
    const exit = (u: number) => 1 - smooth(0.71, 0.965, u);
    const blade = (u: number) => smooth(0.055, 0.17, u) * (1 - smooth(end + 0.085, end + 0.24, u));
    const tip = (u: number) => radius * (top + 0.05 - (top + 0.35) * travel(u) + 0.58 * lift(u));
    fx.shape(fruitTart, {
      name: 'tart', size: u => radius * entry(u) * exit(u), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { gap: u => gap * smooth(end - 0.08, end + 0.18, u), depth: filling, berry: berries, cut: u => smooth(end - 0.12, end, u) },
    });
    fx.ribbon({
      name: 'cut', path: s => [0, radius * (top - s * (top + 0.28))],
      head: travel, tail: u => smooth(end, end + 0.19, u),
      width: u => radius * 0.056 * Math.sin(Math.PI * smooth(0.19, end + 0.19, u)),
      taper: s => 0.25 + 0.75 * Math.sin(Math.PI * s), color: ['accent', 'core', 'primary'], glow: 0.42,
    });
    fx.shape(paringKnife, {
      name: 'knife', size: u => reach * blade(u), rot: angle,
      pos: u => [Math.cos(angle) * reach * 0.9 * blade(u), tip(u) + Math.sin(angle) * reach * 0.9 * blade(u)],
      color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
      p: { breadth, sheen: u => 0.28 - 1.18 * travel(u) },
    });
    fx.sprites({
      name: 'crumbs', at: 1.35 * (end - 0.035), emit: 0.065, count: Math.round(crumbs * fx.intensity),
      from: { shape: 'disc', r: 0.075 }, sprite: 'shard',
      life: [0.24, 0.42], dir: Math.PI / 2, spread: 2.9, speed: [1.9, 3.5], gravity: 12,
      size: [0.053, 0.088], sizeOver: u => 1 - u * u, color: ['accent', 'primary', 'secondary'], glow: 0,
    });
    fx.sound('hit', { at: 1.35 * end });
  },
});
