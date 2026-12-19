import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { splash as liquidCrown } from '../../shapes/matter.ts';
import { burst } from '../../shapes/basic.ts';
import { landingTarget, pullTabCan } from '../../shapes/bullseye-can-burst.ts';

export default defineEffect({
  id: 'impact.bullseye-can-burst',
  title: 'Can bursts on a bullseye',
  category: 'impact',
  use: 'Place at the centre of a drop target when a falling soda can should crumple and spray its contents on contact.',
  find: {
    en: ['falling can bursts at bullseye', 'soda can hits a target', 'crushed drink can splash', 'drop a can on the bullseye'],
    zh: ['易拉罐掉落命中靶心', '汽水罐落地爆开', '饮料罐砸中靶子', '罐子压扁喷溅'],
  },
  events: ['hit.heavy'], elemental: true,
  timing: 'once', duration: 1.16, center: [0, 1.02], extent: 2.62, extentMax: 3.5,
  kind: 'spray', objects: ['can', 'target'],
  params: {
    height: { default: 1.82, min: 0.85, max: 2.32, about: 'Distance from the bottom rim to the bullseye at release.' },
    canSize: { default: 0.66, min: 0.46, max: 0.82, about: 'Half height of the intact drink can.' },
    radius: { default: 1.52, min: 1, max: 1.96, about: 'Radius of the painted landing plate.' },
    tilt: { default: 0.48, min: -0.8, max: 0.8, about: 'Angle of the can in radians before it rights itself.' },
    splash: { default: 1.23, min: 0.76, max: 1.62, about: 'Reach of the liquid crown and the burst at the seam.' },
    count: { default: 24, min: 10, max: 46, about: 'Number of droplets that break off the splash.' },
    speed: { default: 8.5, min: 5.5, max: 11, about: 'Launch speed of the fastest torn pieces of the can.' },
  },
  variants: {
    cherry: {
      about: 'A big cherry soda can bursts in a wide pink spray for a direct hit.',
      colors: ['#eb2855', '#76173c', '#ffa5c4', '#fff8de'], params: { canSize: 0.79, splash: 1.6, count: 42 },
    },
    mini: {
      about: 'A small can drops quickly onto a close target with only a little fizz.',
      speed: 1.18, params: { height: 1.05, radius: 1.12, canSize: 0.47, splash: 0.8, count: 12, speed: 6 },
    },
    lime: {
      about: 'A lime drink tips the other way during a long drop onto a broad plate.',
      colors: ['#99df39', '#13624d', '#ffe24c', '#edffd4'], params: { height: 2.24, tilt: -0.78, radius: 1.88, speed: 10.5 },
    },
  },
  build(fx) {
    const { height, canSize, radius, tilt, splash, count, speed } = fx.p as Record<
      'height' | 'canSize' | 'radius' | 'tilt' | 'splash' | 'count' | 'speed', number>;
    const at = 0.44;
    const motion = fx.reduced ? 0.36 : 1;
    const phase = fx.rand.angle();
    const crown = splash * (fx.reduced ? 0.68 : 1);
    const reach = crown * Math.sqrt(fx.intensity);
    const plate = keys([0, 0.82], [0.12, 1], [at, 1], [at + 0.055, 1.08], [0.62, 1], [0.8, 1], [1.07, 0]);
    const pulse = keys([0, 0], [at, 0], [at + 0.04, 0.85], [at + 0.24, 0]);
    fx.shape(landingTarget, {
      name: 'target', space: 'ground', dur: 1.07,
      size: [u => radius * plate(u * 1.07), u => radius * 0.45 * plate(u * 1.07)],
      color: 'secondary', color2: 'accent', color3: 'core', p: { pulse: u => pulse(u * 1.07) },
    });

    // The lower seam is the pivot: even a tilted can ends exactly on the painted centre.
    const lifetime = at + 0.16;
    const drop = (u: number) => Math.min(1, u * lifetime / at);
    const angle = (u: number) => motion * (1 - drop(u)) * (tilt + 0.12 * Math.sin(phase + 4 * u));
    const buckle = (u: number) => ease.outCubic(Math.max(0, (u * lifetime - at) / (lifetime - at)));
    const close = fall(0.88);
    const half = (u: number) => canSize * (1 - buckle(u));
    fx.shape(pullTabCan, {
      name: 'can', dur: lifetime, rot: angle,
      pos: u => {
        const pivot = 0.9 * half(u);
        return [-pivot * Math.sin(angle(u)), height * motion * (1 - drop(u) ** 2) + pivot * Math.cos(angle(u))];
      },
      size: [u => 0.63 * canSize * (1 + 0.44 * buckle(u)) * close(u), half],
      p: { glint: ramp(-0.65, 0.3), dent: buckle }, color: 'primary', color2: 'accent', color3: 'core',
    });
    fx.shape(burst, {
      name: 'pop', at, dur: 0.18, pos: [0, canSize * 0.27],
      size: ramp(0.24 * reach, 0.94 * reach, ease.outExpo), rot: phase,
      p: { spikes: 9, sharp: 1.3, inner: ramp(0.55, 0.08), jitter: 0.35 },
      color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.48,
    });
    fx.shape(liquidCrown, {
      name: 'sodaCrown', at: at + 0.015, dur: 0.53, size: crown, pos: [0, 0.78 * crown],
      p: { age: u => u }, color: 'core', color2: 'primary', color3: 'secondary', alpha: fall(0.66),
    });
    for (const side of [-1, 1]) {
      // Two opposing fans vent just outside the crushed bottom rim.
      const jet = 6.1 * crown;
      fx.sprites({
        name: 'sodaDroplets', at: at + 0.035, emit: 0.095, sprite: 'mote', count: count * 0.5 * fx.intensity,
        from: { shape: 'point', at: [side * 0.24 * canSize, 0.16 * canSize] }, life: [0.31, 0.54],
        dir: Math.PI / 2 + side * 0.61, spread: 0.89, speed: [jet * 0.54, jet], gravity: 12 * crown, drag: 3.8,
        size: [0.042 * crown, 0.082 * crown], sizeOver: fall(0.38), aspect: [1, 1.6], rot: 'velocity',
        color: ['core', 'primary', 'accent'], glow: 0.32,
      });
      const launch = speed * motion;
      fx.sprites({
        name: 'fragments', at: at + 0.025, emit: 0.042, sprite: 'shard', count: 5 * fx.intensity,
        from: { shape: 'point', at: [0, canSize * 0.3] }, life: [0.29, 0.54],
        dir: Math.PI / 2 + side * 0.83, spread: 0.98, speed: [launch * 0.55, launch], gravity: 10 * motion, drag: 4.6,
        spin: [-15 * motion, 15 * motion], size: [canSize * 0.09, canSize * 0.17], aspect: [1.2, 2.4],
        color: ['core', 'accent', 'secondary'], sizeOver: fall(0.42),
      });
    }
    fx.signal('impact', at);
    fx.feel({ at, shake: 0.14, hitstop: 26 });
    fx.sound('hit', { at, pitch: 1.24, volume: 0.72 });
  },
});
