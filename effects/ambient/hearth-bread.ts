import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { bakersPeel, brickMouth, scoredBread } from '../../shapes/hearth-bread.ts';

export default defineEffect({
  id: 'ambient.hearth-bread',
  title: 'Bread pulled from hearth',
  category: 'ambient',
  use: 'Play at the oven sill when a baker slides a hot loaf out on a peel for collection.',
  find: {
    en: ['bread pulled from hearth', 'freshly baked loaf', 'bakery oven peel', 'steaming sourdough', 'take bread out of oven'],
    zh: ['面包出炉', '烤炉取出面包', '刚烤好的面包', '面包铲', '热气腾腾的面包'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 2, extent: 2.45, extentMax: 3.1,
  kind: 'vapour', objects: ['hearth', 'peel', 'loaf'],
  params: {
    radius: { default: 0.99, min: 0.72, max: 1.16, about: 'Half length of the loaf as it comes to rest.' },
    height: { default: 0.62, min: 0.44, max: 0.81, about: 'Height of the domed crust relative to its length.' },
    cuts: { default: 3, min: 2, max: 5, about: 'Number of slashes across the crown.' },
    pull: { default: 1.18, min: 0.8, max: 1.52, about: 'Distance the paddle travels to the right.' },
    speed: { default: 1, min: 0.8, max: 1.35, about: 'Speed of the draw out of the oven.' },
    heat: { default: 0.74, min: 0.36, max: 1.12, about: 'Height of the flames behind the loaf.' },
    steam: { default: 0.96, min: 0.55, max: 1.4, about: 'Reach of the curling trails of steam.' },
    count: { default: 12, min: 5, max: 25, about: 'Crumbs flicked from the peel as it stops.' },
  },
  variants: {
    baguette: { about: 'A long slender loaf with five deep scores slides out quickly.', params: { radius: 1.16, height: 0.44, cuts: 5, speed: 1.35 } },
    rye: { about: 'A dark round rye loaf comes out of a low fire.', colors: ['#ad592f', '#53283a', '#dd8b37', '#ffe5a6'], params: { radius: 0.8, height: 0.81, cuts: 2, heat: 0.4 } },
    pipingHot: { about: 'A slow draw through tall flames releases extra steam and crumbs.', params: { speed: 0.8, heat: 1.12, steam: 1.4, count: 24 }, parts: { hearth: { colors: ['#632b29', '#fa5725', '#ffcf5a'] } } },
  },
  build(fx) {
    const { radius, height, cuts, pull, speed, heat, steam, count } = fx.p as Record<
      'radius' | 'height' | 'cuts' | 'pull' | 'speed' | 'heat' | 'steam' | 'count', number>;
    const phase = fx.rand.range(0, 6.28);
    const calm = fx.reduced;
    const enter = keys([0, 0], [0.09, 1], [0.76, 1], [0.95, 0]);
    const oven = keys([0, 0], [0.09, 1], [0.52, 1], [0.78, 0]);
    const slide = (u: number) => ease.inOut(Math.min(1, Math.max(0, (u - 0.12) * speed / 0.405)));
    const reach = (u: number) => calm ? 0.56 + 0.44 * slide(u) : slide(u);
    const x = (u: number) => -0.67 + pull * reach(u);
    const y = (u: number) => 0.04 - 0.77 * reach(u) + (calm ? 0 : 0.12 * Math.sin(reach(u) * Math.PI));
    const span = (u: number) => radius * (0.57 + 0.43 * reach(u)) * enter(u);
    const warm = (part: string) => fx.recoloured(part) ? 'primary' as const : 'gold' as const;
    fx.shape(brickMouth, {
      name: 'hearth', pos: u => [-0.67, 0.04 + 0.73 * oven(u)], size: [u => 1.77 * oven(u), u => 1.6 * oven(u)],
      color: 'secondary', color2: 'accent', color3: warm('hearth'), glow: 0,
      p: { heat, phase, flicker: u => u * (calm ? 2 : 16) },
    });
    fx.shape(bakersPeel, {
      name: 'peel', pos: u => [x(u) + 0.43 * span(u), y(u)],
      size: [u => span(u) * 1.71, u => span(u) * 0.35], rot: -0.065,
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
    });
    fx.shape(scoredBread, {
      name: 'loaf', pos: u => [x(u), y(u) + span(u) * (0.09 + height * 0.64)],
      size: [span, u => span(u) * height], rot: -0.065,
      color: warm('loaf'), color2: 'secondary', color3: 'core', glow: 0,
      p: { cuts: Math.round(cuts), grain: fx.rand.range(1, 10) },
    });
    for (let i = -1; i <= 1; i++) {
      const sway = fx.rand.range(0.075, 0.14);
      const length = steam * fx.rand.range(0.8, 1.1) * (i === 0 ? 1.1 : 0.86);
      const curl = phase + i * 1.7;
      const open = keys([0, 0], [0.17 + (i + 1) * 0.05, 0], [0.51, 1], [0.73, 1], [0.92, 0]);
      fx.ribbon({
        name: 'steam', dur: 1.84, color: ['accent', 'core', 'primary'], glow: 0.15,
        width: u => 0.124 * open(u * 0.92), taper: s => Math.sin(Math.PI * s) ** 0.6,
        path: (s, age) => {
          const u = age * 0.92;
          return [
            x(u) + i * span(u) * 0.42 + (0.3 + s) * sway * Math.sin(7 * s + curl - u * (calm ? 2 : 12)),
            y(u) + span(u) * (0.1 + 1.29 * height) + s * length * open(u),
          ];
        },
      });
    }
    const settle = 0.24 + 0.81 / speed;
    fx.sprites({
      name: 'crumbs', at: settle, count: count * fx.intensity, emit: 0.08, life: [0.29, 0.49],
      from: { shape: 'point', at: [x(1) - radius * 0.73, y(1) + 0.08] },
      sprite: 'shard', dir: 2.7, spread: 1.35, speed: [0.8, 2.2], gravity: 8.6, drag: 0.9,
      size: [0.045, 0.085], sizeOver: fall(0.36), color: ['core', warm('crumbs'), 'accent'], glow: 0.05,
    });
    fx.sound('hit', { at: settle, volume: 0.25 });
  },
});
