import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { dewHeart, dewShield } from '../../shapes/green-droplet-burst.ts';

export default defineEffect({
  id: 'shield.green-droplet-burst',
  title: 'Green droplet burst shield',
  category: 'shield',
  use: 'Play at the protected character’s centre when a liquid shield absorbs a hit and scatters green drops.',
  find: {
    en: ['green droplet burst shield', 'splash of green drops', 'liquid shield activation', 'dew barrier', 'slime guard', 'nature shield buff'],
    zh: ['绿色水滴爆发护盾', '绿液飞溅', '水滴护盾', '自然护盾', '黏液护盾', '防御增益'],
  },
  events: ['shield.hit'],
  timing: 'once',
  duration: 0.88,
  extent: 2.17,
  extentMax: 3.15,
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    radius: { default: 1.22, min: 0.9, max: 1.55, about: 'Half-size of the shield and its launch circle in units.' },
    rim: { default: 0.14, min: 0.085, max: 0.2, about: 'Width of the rolled shield edge relative to its size.' },
    emblem: { default: 0.52, min: 0.35, max: 0.62, about: 'Size of the raised droplet inside the shield.' },
    count: { default: 18, min: 7, max: 34, about: 'Number of droplets thrown off the forming shield.' },
    size: { default: 0.12, min: 0.075, max: 0.17, about: 'Half-width of the largest drops before they evaporate.' },
    speed: { default: 6.6, min: 4.6, max: 9, about: 'Initial outward speed of the fastest drops in units per second.' },
    fall: { default: 3.2, min: 1, max: 6, about: 'Downward acceleration bending the spray into falling beads.' },
  },
  variants: {
    sap: { about: 'A heavy amber sap guard that sheds a few big, slow drops.', colors: ['#ffad18', '#a43d17', '#fff37a'], speed: 0.82, params: { size: 0.17, count: 9, speed: 5, fall: 6, rim: 0.19 } },
    seafoam: { about: 'A broad wave of fine turquoise spray for a water ward.', colors: ['#20dcda', '#276dd5', '#c7fff4'], params: { count: 33, size: 0.08, speed: 8.4, radius: 1.5, rim: 0.1 } },
    quickGuard: { about: 'A compact leaf-green guard for a quick parry without the expanding ripple.', colors: '#50dc4a', speed: 1.4, params: { radius: 0.93, count: 11, emblem: 0.6, speed: 5.2 }, parts: { ripple: { off: true } } },
  },
  build(fx) {
    const { radius, rim, emblem, count, size, speed, fall } = fx.p as Record<'radius' | 'rim' | 'emblem' | 'count' | 'size' | 'speed' | 'fall', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const green = (part: string): 'primary' | 'good' => fx.recoloured(part) || fx.look.element ? 'primary' : 'good';
    const bead = size * k * (fx.look.solid > 0 ? 1.03 : 1.62);
    const swell = keys([0, 0.2], [0.09, 0.89], [0.18, 1.08], [0.3, 1], [0.66, 1], [0.76, 0.94], [0.92, 0], [1, 0]);
    fx.shape(ring, {
      name: 'ripple', at: 0.085, dur: 0.31, size: 1.33 * r, color: green('ripple'), color2: 'accent', glow: 0.42,
      p: { radius: ramp(0.69, 0.93, ease.outCubic), width: ramp(0.095, 0.003, ease.out) }, alpha: keys([0, 0.86], [0.36, 0.72], [1, 0]),
    });
    fx.sprites({
      name: 'drops', sprite: 'drop', at: 0.06, emit: 0.075, count: count * fx.intensity, life: [0.36, 0.63],
      from: { shape: 'ring', r: 0.51 * r }, speed: [speed * 0.66 * k, speed * k], drag: 4.8, gravity: fall * k,
      size: [bead * 0.72, bead], aspect: [1.05, 1.42], rot: 'velocity',
      sizeOver: keys([0, 0.45], [0.18, 1], [0.49, 0.91], [0.84, 0.44], [1, 0]), color: [green('drops'), green('drops'), 'secondary', 'secondary'], glow: 0.25,
    });
    fx.sprites({
      name: 'mist', sprite: 'disc', at: 0.11, emit: 0.09, count: count * 1.3 * fx.intensity, life: [0.22, 0.48],
      from: { shape: 'ring', r: 0.68 * r }, speed: [speed * 0.28 * k, speed * 0.92 * k], drag: 5, gravity: fall * k,
      size: [size * 0.21 * k, size * 0.48 * k], sizeOver: keys([0, 0.7], [0.24, 1], [1, 0]), color: ['core', 'accent', green('mist')], glow: 0.58,
    });
    fx.shape(dewShield, {
      name: 'shield', dur: 0.81, size: u => r * swell(u), color: green('shield'), color2: 'secondary', color3: 'accent', glow: 0.17,
      p: { rim, sweep: ramp(-1.2, 1.4, ease.out) },
    });
    fx.shape(dewHeart, {
      name: 'emblem', at: 0.045, dur: 0.72, size: u => r * emblem * swell(u), color: green('emblem'), color2: 'accent', color3: 'core', glow: 0.2,
      p: { pinch: keys([0, 0.65], [0.22, 0.49], [0.42, 0.55], [0.73, 0.53], [1, 0.65]) },
    });
    fx.feel({ shake: 0.06 });
    fx.sound('hit', { volume: 0.55 });
  },
});
