import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { crustBlister, ventFlare } from '../../shapes/crust-blister.ts';

export default defineEffect({
  id: 'fire.crust-blister-burst',
  title: 'Crust blister burst',
  category: 'fire',
  use: 'Play at the surface of a cooling lava flow where trapped gas lifts the crust and bursts through it.',
  find: {
    en: ['crust blister bursting with flash', 'lava bubble pop', 'molten crust rupture', 'magma pressure blister', 'volcanic shell fragments'],
    zh: ['熔岩表壳鼓泡闪爆', '岩浆气泡破裂', '火山熔壳崩裂', '熔岩碎片飞溅'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.05,
  elemental: true,
  extent: 2.35,
  extentMax: 3.35,
  center: [0, 0.54],
  kind: 'spray',
  objects: [],
  params: {
    radius: { default: 1.15, min: 0.78, max: 1.48, about: 'Half-width of the swollen shell and molten footprint.' },
    pressure: { default: 0.31, min: 0.2, max: 0.4, about: 'Seconds the crust bulges before it tears.' },
    seams: { default: 0.085, min: 0.035, max: 0.19, about: 'Width of incandescent seams between the plates.' },
    flash: { default: 1.5, min: 0.94, max: 1.93, about: 'Reach of the pointed flash at the rupture.' },
    count: { default: 13, min: 5, max: 24, about: 'Number of flakes of crust thrown loose.' },
    speed: { default: 5.7, min: 3.6, max: 7.6, about: 'Launch speed of fragments and molten flecks.' },
    spread: { default: 2.3, min: 1.3, max: 3, about: 'Opening angle of the fan of fragments in radians.' },
  },
  variants: {
    basalt: { about: 'Heavy plates split slowly over deep orange lava.', colors: ['#ff6924', '#502d36', '#ffc338', '#fff7c1'], params: { pressure: 0.4, radius: 1.44, count: 7, speed: 4.6 } },
    sulfur: { about: 'A small sulfur vent snaps open with a narrow jet of yellow sparks.', colors: ['#ffd334', '#755124', '#e2ff68'], scale: 0.78, params: { spread: 1.3, pressure: 0.21, seams: 0.16 } },
    frost: { about: 'A pale frozen skin shatters into a wide spray of blue chips.', colors: ['#58cdff', '#244386', '#b0fff8'], params: { count: 23, spread: 3, flash: 1.86 }, speed: 1.25 },
  },
  build(fx) {
    const { radius, pressure, seams, flash, count, speed, spread } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const pop = pressure;
    const end = pop + 0.18;
    const peak = pop / end;
    const size = radius * k;
    fx.shape(ventFlare, {
      name: 'melt', dur: pop + 0.49, size: keys([0, 0.24 * size], [0.43, 1.19 * size], [0.64, 1.32 * size], [0.86, 0.87 * size], [1, 0]),
      color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.18,
      p: { height: 0.21, rays: 0.12, lift: 0 },
    });
    fx.shape(crustBlister, {
      name: 'crust', dur: end, size: keys([0, 0.51 * size], [peak, size], [1, 1.18 * size]),
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { swell: keys([0, 0.02], [peak, 1], [1, 0.68]), split: keys([0, 0], [peak, 0], [1, 1]), seam: seams },
    });
    fx.shape(ventFlare, {
      name: 'flash', at: pop, dur: 0.19, size: keys([0, 0.62 * k], [0.24, flash * k], [0.56, 0.86 * flash * k], [1, 0]),
      color: 'core', color2: 'accent', color3: 'primary', glow: 0.72,
      p: { height: 0.61, rays: ramp(0.95, 0.18, ease.out), lift: ramp(0.47, 0.34, ease.out) },
    });
    fx.sprites({
      name: 'flakes', at: pop, sprite: 'shard', count: count * fx.intensity, life: [0.34, 0.57],
      dir: Math.PI / 2, spread, speed: [speed * 0.78, speed * 1.22], gravity: 14, drag: 0.97,
      size: [0.075 * k, 0.15 * k], aspect: [1.1, 1.85], sizeOver: keys([0, 0.55], [0.22, 1], [0.65, 0.81], [1, 0]),
      color: ['primary', 'secondary', 'secondary'], glow: 0.04,
    });
    fx.sprites({
      name: 'spatter', at: pop + 0.035, sprite: 'spark', count: 1.45 * count * fx.intensity, life: [0.22, 0.48],
      dir: Math.PI / 2, spread: spread * 0.9, speed: [speed * 0.97, speed * 1.48], gravity: 10, drag: 2.15,
      size: [0.048 * k, 0.084 * k], aspect: [1.35, 2.7], sizeOver: fall(0.27),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    fx.feel({ at: pop, shake: 0.13 });
    fx.sound('hit', { at: pop });
  },
});
