import { bump, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { freightWagon } from '../../shapes/freight-wagon.ts';

export default defineEffect({
  id: 'vehicle.train-coupling-dust',
  title: 'Train cars bumping dust puff',
  category: 'vehicle',
  use: 'Place at coupler height where two freight cars meet in a rail yard, or hide the cars and track to play just the impact over existing trains.',
  find: {
    en: ['train cars bumping dust puff', 'boxcars coupling', 'railroad buffer collision', 'shunting wagons', 'freight train hitch impact', 'rail yard dust cloud'],
    zh: ['火车车厢碰撞扬尘', '货车挂钩对接', '列车调车连挂', '铁路车厢相撞', '火车缓冲器撞击尘土'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.32,
  extent: 2.55,
  extentMax: 2.95,
  center: [0, 0.2],
  kind: 'vapour',
  objects: ['wagons', 'rail'],
  params: {
    gap: { default: 0.52, min: 0.24, max: 0.84, about: 'Distance each car rolls before the buffers touch.' },
    roof: { default: 0.79, min: 0.57, max: 0.91, about: 'Height of the freight car roofs above the coupling.' },
    recoil: { default: 0.105, min: 0.035, max: 0.2, about: 'How far the cars spring back after first contact.' },
    count: { default: 13, min: 6, max: 23, about: 'Number of dust clumps blown out by the bump.' },
    radius: { default: 0.34, min: 0.2, max: 0.49, about: 'Half width of the biggest rolling dust clumps.' },
    speed: { default: 3.8, min: 2.2, max: 5.6, about: 'Launch speed of the plume above the drawbars.' },
    grit: { default: 15, min: 5, max: 30, about: 'How many grains of track ballast jump up.' },
  },
  variants: {
    gentle: {
      about: 'A low yard-speed nudge with barely any bounce and a small wisp of powder.',
      params: { gap: 0.25, recoil: 0.04, count: 7, radius: 0.22, speed: 2.4, grit: 6 }, speed: 0.85,
    },
    ironOre: {
      about: 'Low rusty freight wagons slam together and shake loose a heavy cloud of ochre dust.',
      colors: ['#da6435', '#673631', '#f5be67', '#ffefc6'], params: { roof: 0.59, gap: 0.78, count: 22, radius: 0.44, speed: 5.3, recoil: 0.18 },
    },
    frost: {
      about: 'Tall blue boxcars knock a flurry of frost from their buffers on a winter siding.',
      colors: ['#4d96cb', '#23396d', '#a9e9fc', '#ffffff'], params: { roof: 0.9, grit: 29, radius: 0.24, speed: 4.9 },
    },
  },
  build(fx) {
    const { gap, roof, recoil, count, radius, speed, grit } = fx.p as Record<'gap' | 'roof' | 'recoil' | 'count' | 'radius' | 'speed' | 'grit', number>;
    const hit = 0.26;
    const k = Math.sqrt(fx.intensity);
    const bias = (fx.rand.next() - 0.5) * 0.45;
    const cloud = radius * (1 + 0.85 * fx.look.edge) * k;
    const spin = fx.rand.angle();
    const scale = fall(0.7, ease.inOut);
    const travel = keys([0, gap], [hit, 0], [0.31, -0.05], [0.42, recoil], [0.56, 0], [0.66, recoil * 0.22], [0.79, 0]);
    const rail = 1.91 + gap;
    fx.ribbon({
      name: 'rail', dur: 1, color: ['secondary', 'primary', 'secondary'],
      path: (s, u) => [(2 * s - 1) * rail * scale(u), -0.387 * scale(u)],
      width: u => 0.076 * scale(u), taper: s => Math.min(1, 22 * s, 22 * (1 - s)),
    });
    for (const side of [-1, 1]) {
      fx.shape(freightWagon, {
        name: 'wagons', dur: 1, size: scale, pos: u => [side * (0.94 + travel(u)) * scale(u), 0],
        color: side < 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
        p: { side, roof, roll: u => spin + travel(u) / 0.174, compression: u => Math.max(0, -travel(u)) },
      });
      // Low clouds blow back along the wheels while the pinched column vents upward.
      fx.sprites({
        name: 'skirt', at: hit + 0.048, sprite: 'puff', count: count * 0.42 * fx.intensity,
        from: { shape: 'point', at: [side * 0.04, -0.28] }, dir: side === 1 ? 0.17 : Math.PI - 0.17,
        spread: 0.45, speed: [speed * 0.47, speed], gravity: -0.6, drag: 3.7, emit: 0.08,
        size: [cloud * 0.27, cloud * 0.56], sizeOver: bump(0.27), life: [0.42, 0.71],
        color: ['accent', 'primary', 'secondary'], alphaOver: fall(0.26), glow: 0,
      });
    }
    fx.sprites({
      name: 'plume', at: hit, sprite: 'puff', count: count * fx.intensity, emit: 0.104,
      from: { shape: 'disc', r: 0.065 }, dir: Math.PI / 2 + bias, spread: 1.34,
      speed: [0.35 * speed, speed], gravity: -1.55, drag: 3.3,
      size: [cloud * 0.55, cloud], sizeOver: bump(0.29), life: [0.58, 0.91],
      color: ['core', 'accent', 'primary', 'secondary'], alphaOver: fall(0.23), glow: 0,
    });
    fx.sprites({
      name: 'grit', at: hit + 0.024, sprite: 'shard', count: grit * fx.intensity, emit: 0.06,
      from: { shape: 'point', at: [0, -0.13] }, dir: Math.PI / 2, spread: 2.6,
      speed: [2.7, 5.2], drag: 2.2, gravity: 11, life: [0.32, 0.57],
      size: [0.035, 0.072], aspect: [1, 1.6], sizeOver: fall(0.28), color: ['core', 'accent', 'secondary'],
    });
    fx.sound('hit', { at: hit, pitch: 0.72, volume: 0.86 });
    fx.sound('hit', { at: 0.56, pitch: 1.12, volume: 0.24 });
    fx.feel({ at: hit, shake: 0.13, hitstop: 28 });
    fx.signal('contact', hit);
  },
});
