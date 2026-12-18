import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { goreClot } from '../../shapes/gore-clot.ts';

export default defineEffect({
  id: 'impact.gore-burst',
  title: 'Gore burst',
  category: 'impact',
  use: 'Place at a finishing blow to fling ragged clots, strings of viscera and a fine spray of blood.',
  find: {
    en: ['gore', 'viscera', 'bloody gibs', 'blood splatter', 'torn flesh', 'entrails', 'blood spray', 'gory kill'],
    zh: ['血腥', '血肉飞溅', '内脏爆裂', '碎肉', '血浆喷溅', '鲜血四溅'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.9,
  extent: 2.05,
  extentMax: 2.85,
  kind: 'spray',
  objects: [],
  params: {
    count: { default: 34, min: 12, max: 65, about: 'Number of fine blood droplets in the spray.' },
    speed: { default: 6.8, min: 4.2, max: 9, about: 'Launch speed of the fastest drops in units per second.' },
    radius: { default: 0.87, min: 0.55, max: 1.2, about: 'Size of the rupturing mass at the impact point.' },
    strands: { default: 6, min: 3, max: 9, about: 'How many elastic strands pull apart.' },
    curl: { default: 0.19, min: 0.05, max: 0.38, about: 'Sideways bend in the torn strands.' },
    thickness: { default: 0.16, min: 0.09, max: 0.25, about: 'Width of the thickest folds of tissue.' },
    chunks: { default: 9, min: 4, max: 16, about: 'Number of heavy fragments thrown free.' },
    weight: { default: 8, min: 4, max: 12, about: 'Downward acceleration of blood and fragments.' },
  },
  variants: {
    arterial: { about: 'A dense, fast spurt of bright blood with very little solid debris.',
      colors: ['#e51a37', '#820d23', '#ff6b64'], params: { count: 63, speed: 9, chunks: 4, thickness: 0.09 }, speed: 1.3 },
    entrails: { about: 'Thick curled ropes and heavy clots for a slower finishing blow.',
      colors: ['#b32b46', '#5c1027', '#ff9788'], params: { strands: 8, thickness: 0.24, curl: 0.35, chunks: 14, count: 16 }, speed: 0.76 },
    ichor: { about: 'A compact burst of acidic green ichor for a small creature.',
      colors: ['#a9e83d', '#317340', '#edff8a'], scale: 0.7, params: { weight: 5, radius: 0.65, strands: 3, count: 47 } },
  },
  build(fx) {
    const { count, speed, radius, strands, curl, thickness, chunks, weight } = fx.p as Record<
      'count' | 'speed' | 'radius' | 'strands' | 'curl' | 'thickness' | 'chunks' | 'weight', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(strands);
    const tinted = fx.recoloured('sinew');
    // Stagger the tears. Each filament necks behind its tip and snaps back from the root.
    for (let i = 0; i < n; ++i) {
      const angle = 0.24 + i * 2.4 + 0.21 * Math.sin(i * 7.4);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = (0.96 + 0.31 * Math.cos(4.7 * i) + radius * 0.18) * k;
      const bend = curl * (i % 2 ? 1 : -1) * k;
      const w = thickness * k * (0.83 + 0.21 * Math.sin(3.4 * i));
      fx.ribbon({
        name: 'sinew', at: i * 0.009, dur: 0.32 + 0.035 * (i % 4),
        path(s, u) {
          const x = s * reach;
          const y = bend * Math.sin(s * 7.6 + i) * s * (1.35 - u);
          return [x * dx - y * dy, x * dy + y * dx];
        },
        head: ramp(0.12, 1, ease.outCubic), tail: u => u * u,
        width: keys([0, 0.3*w], [0.23, w], [0.66, 0.7*w], [1, 0]),
        taper: s => 0.68 + 0.29 * Math.cos(s * 13 + i) + 0.18 * Math.sin(21 * s),
        color: tinted ? ['secondary', 'primary', 'accent'] : ['bad', 'bad', 'bad'], glow: 0,
      });
    }
    fx.sprites({
      name: 'spray', sprite: 'disc', count: count * fx.intensity, emit: 0.085, life: [0.29, 0.62],
      from: { shape: 'disc', r: 0.14 * radius }, dir: 1.57, spread: 4.1,
      speed: [0.46 * speed, speed], gravity: weight, drag: 3.3,
      size: [0.05, 0.078], velocityStretch: { amount: 0.38, max: 3.3 }, sizeOver: fall(0.51),
      color: fx.recoloured('spray') ? 'accent' : 'bad', glow: 0,
    });
    fx.sprites({
      name: 'clots', sprite: 'disc', count: chunks * fx.intensity, at: 0.035, emit: 0.095,
      life: [0.45, 0.74], from: { shape: 'disc', r: radius * 0.23 }, dir: 1.57, spread: 3.8,
      speed: [speed * 0.35, speed * 0.75], gravity: weight, drag: 2.6,
      size: [0.066, 0.14], aspect: [1.05, 1.55], spin: [-9, 9], sizeOver: fall(0.43),
      color: fx.recoloured('clots') ? 'secondary' : 'bad', glow: 0,
      each(p) { p.rgb = [p.rgb[0] * 0.78, p.rgb[1] * 0.78, p.rgb[2] * 0.78]; },
    });
    const split = fx.recoloured('rupture');
    const swelling = keys([0, 0.28], [0.14, 1.12], [0.36, 0.98], [0.71, 0.48], [1, 0]);
    fx.shape(goreClot, {
      name: 'rupture', dur: 0.51, size: u => radius * k * swelling(u),
      color: split ? 'primary' : 'bad', color2: split ? 'secondary' : 'bad', color3: 'core',
      p: { tear: ramp(0.2, 1, ease.out) }, glow: 0,
    });
    fx.feel({ shake: 0.16, hitstop: 28 });
    fx.sound('hit');
  },
});
