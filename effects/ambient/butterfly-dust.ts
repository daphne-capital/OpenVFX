import { defineEffect, fade, keys } from '../../core/index.ts';
import { dustButterfly } from '../../shapes/dust-butterfly.ts';

export default defineEffect({
  id: 'ambient.butterfly-dust',
  title: 'Falling amber butterfly dust',
  category: 'ambient',
  use: 'Place at wing height for a butterfly that shakes loose two fans of shimmering amber powder.',
  find: {
    en: ['falling amber butterfly dust', 'golden butterfly scales', 'fluttering wings shedding pollen', 'fairy powder drifting down'],
    zh: ['琥珀色蝴蝶落粉', '蝴蝶翅膀洒落金粉', '飘落的蝶翼鳞粉', '闪光花粉'],
  },
  events: ['pickup.coin'],
  kind: 'spray',
  objects: ['butterfly'],
  timing: 'once',
  duration: 2.1,
  center: [0, -0.86],
  extent: 1.94,
  extentMax: 2.95,
  params: {
    count: { default: 88, min: 40, max: 148, about: 'Number of fine grains shaken from the two wings.' },
    grain: { default: 0.065, min: 0.04, max: 0.1, about: 'Radius of the powder grains and the scales among them.' },
    spread: { default: 1.08, min: 0.56, max: 1.48, about: 'Sideways reach of the two fans of dust.' },
    weight: { default: 2.6, min: 1.5, max: 3.55, about: 'Downward acceleration of the falling dust.' },
    wingspan: { default: 0.86, min: 0.55, max: 1.16, about: 'Half span of the butterfly with its wings outstretched.' },
    flutter: { default: 3, min: 1.5, max: 4.5, about: 'Wing beats before the butterfly disappears.' },
    glints: { default: 16, min: 6, max: 32, about: 'How many grains catch the light as they turn.' },
  },
  variants: {
    honey: { about: 'Large copper and honey flakes fall in a narrow stream.', colors: ['#ffae27', '#a64213', '#ffe478'], params: { weight: 3.48, spread: 0.6, grain: 0.094, count: 56 } },
    moonMoth: { about: 'A pale blue moth leaves a wide, slow veil of silver scales.', colors: ['#76dfff', '#5851bf', '#e9ffff'], params: { wingspan: 1.13, spread: 1.4, weight: 1.6, flutter: 1.7 }, speed: 0.8 },
    pixieDust: { about: 'A shower of sparkling rose pollen without the butterfly for use on a moving fairy.', colors: ['#ff68a3', '#c34194', '#ffef86'], parts: { butterfly: { off: true } }, params: { count: 134, glints: 30, grain: 0.05 } },
  },
  build(fx) {
    const { count, grain, spread, weight, wingspan, flutter, glints } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = grain * k * (1.12 + 0.56 * fx.look.edge);
    const unfold = keys([0, 0], [0.12, 1], [0.74, 1], [1, 0]);
    for (const side of [-1, 1]) {
      const dir = side === 1 ? 0 : Math.PI;
      fx.sprites({
        name: 'powder', sprite: 'mote', count: count * fx.intensity * 0.5,
        emit: 0.82, life: [0.82, 1.26], dir, spread: 0.34,
        speed: [0.14 * spread, 1.26 * spread], gravity: weight,
        size: [size * 0.5, size * 1.32], sizeOver: keys([0, 0.12], [0.13, 1], [0.72, 0.93], [1, 0]),
        alphaOver: fade(0.09, 0.76), color: fx.recoloured('powder') ? ['primary', 'secondary', 'accent'] : 'gold', glow: 0.44,
      });
      fx.sprites({
        name: 'scales', sprite: 'shard', count: count * fx.intensity * 0.17,
        emit: 0.68, life: [0.95, 1.32], dir, spread: 0.22, speed: [0.34 * spread, 1.1 * spread],
        gravity: weight * 1.08, rot: [-3, 3], spin: [-5, 5], aspect: [1.2, 1.8],
        size: [size * 0.53, size * 0.96], sizeOver: keys([0, 0], [0.16, 1], [0.74, 0.94], [1, 0]),
        color: fx.recoloured('scales') ? ['accent', 'secondary', 'primary'] : ['core', 'gold', 'gold'], glow: 0.12,
      });
      fx.sprites({
        name: 'glints', sprite: 'flare', count: glints * fx.intensity * 0.5,
        emit: 0.73, life: [0.88, 1.33], dir, spread: 0.21, speed: [0.26 * spread, 1.2 * spread],
        gravity: weight, size: [size * 1.24, size * 2.38],
        sizeOver: keys([0, 0], [0.25, 0.12], [0.44, 1], [0.58, 0.32], [0.73, 0.68], [1, 0]),
        color: fx.recoloured('glints') ? 'accent' : ['gold', 'core', 'gold'], glow: 0.75,
      });
    }
    fx.shape(dustButterfly, {
      name: 'butterfly', dur: 1.18, size: u => wingspan * k * unfold(u),
      rot: u => 0.12 * Math.sin(u * 5),
      color: fx.recoloured('butterfly') ? 'primary' : 'gold', color2: 'secondary', color3: fx.recoloured('butterfly') ? 'accent' : 'core',
      p: { open: u => 0.7 + 0.3 * Math.cos(6.283185 * (u * flutter - 0.15)) },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0]);
  },
});
