import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cirrusVeil, iceHalo, lunarHighlands } from '../../shapes/lunar-halo.ts';

type Params = 'radius' | 'moonSize' | 'width' | 'haze' | 'depth' | 'tilt' | 'shadow' | 'drift';

function sky(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const start = fx.rand.next() * TAU;
  const phase = (u: number) => start + (calm ? 0 : TAU * u);
  const size = p.radius * Math.sqrt(fx.intensity);
  const dur = 8;
  const close = { size: keys([0, 1], [0.17, 0.96], [0.67, 0.12], [0.85, 0]) };
  fx.shape(iceHalo, {
    name: 'halo', dur, close, size: size / 0.67, glow: 0.36,
    color: 'primary', color2: 'secondary', color3: fx.recoloured('halo', true) ? 'primary' : 'core',
    p: { breadth: p.width, phase, fog: p.haze },
  });
  fx.shape(lunarHighlands, {
    name: 'moon', dur, close, size: size * p.moonSize / 0.86, glow: 0,
    color: 'primary', color2: 'secondary', color3: fx.recoloured('moon', true) ? 'primary' : 'core',
    p: { shadow: p.shadow, relief: 0.86 },
  });
  fx.shape(cirrusVeil, {
    name: 'haze', dur, close, size: size * 1.44, glow: 0.06,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: { fog: p.haze, height: p.depth, tilt: p.tilt, phase: u => phase(u) + p.drift * Math.sin(phase(u)) },
  });
  fx.sound('portal', { loop: true, pitch: 0.68, volume: 0.09 });
}

export default defineEffect({
  id: 'ambient.lunar-halo',
  title: 'Pale lunar ring in haze',
  category: 'ambient',
  use: 'Place at the moon’s centre for a pale circular halo seen through drifting high clouds in a night sky.',
  find: {
    en: ['pale lunar ring in haze', 'moon halo', 'misty moonlight', 'ice crystal halo', 'hazy full moon', 'moonbow in thin clouds'],
    zh: ['月晕', '薄雾中的月环', '朦胧月光', '冰晶光环', '云中满月'],
  },
  events: [],
  timing: 'loop',
  duration: 8,
  release: 0.75,
  extent: 2.4,
  extentMax: 3.06,
  kind: 'sky',
  objects: ['moon'],
  params: {
    radius: { default: 1.6, min: 1.1, max: 2.05, about: 'Radius of the luminous circle in world units.' },
    moonSize: { default: 0.33, min: 0.18, max: 0.99, about: 'Radius of the moon as a share of the ring radius.' },
    width: { default: 0.042, min: 0.021, max: 0.085, about: 'Breadth of the bright inner band and its diffuse fringe.' },
    haze: { default: 0.63, min: 0.32, max: 0.94, about: 'Density of the veil of ice crystals over the moon and ring.' },
    depth: { default: 0.19, min: 0.145, max: 0.28, about: 'Vertical thickness of the two banks of cirrus.' },
    tilt: { default: 0.13, min: -0.36, max: 0.36, about: 'Slope of the cloud streaks across the sky.' },
    shadow: { default: 0.04, min: 0, max: 1, about: 'Darkness of the lunar face, from fully lit at 0 to a silhouette.' },
    drift: { default: 0.4, min: 0.05, max: 0.95, about: 'How strongly the clouds accelerate and slow along their drift.' },
  },
  variants: {
    cloudShadow: {
      about: 'A soft ring of shadow crosses pale banks of drifting cloud.',
      colors: ['#8499b2', '#52677f', '#abbcd4', '#eaf3fc'],
      glow: 0,
      params: { width: 0.085, haze: 0.78, depth: 0.28, tilt: -0.19, drift: 0.62 },
      parts: {
        moon: { off: true },
        halo: { colors: ['#0c1426', '#26334a'], blend: 'multiply', size: 0.75, opacity: 0.64 },
        haze: { opacity: 0.42 },
      },
    },
    lunarShadow: {
      about: 'A luminous silver rim traces a dark lunar shadow during an eclipse.',
      colors: ['#b1daff', '#435784', '#b2c5e5', '#fffaff'],
      params: { shadow: 1, moonSize: 0.965, width: 0.066, haze: 0.34, depth: 0.15 },
    },
    harvest: {
      about: 'A large amber moon lights a thick bank of autumn mist.',
      colors: ['#ffb154', '#88433e', '#ffda96', '#fff2be'],
      params: { moonSize: 0.57, width: 0.078, haze: 0.84, depth: 0.26, tilt: -0.22 },
    },
    smogSun: {
      about: 'A dim sun barely shows through a slow drift of dense orange smog.',
      colors: ['#e77a35', '#a94c22', '#f59946', '#ffbd73'],
      glow: 0,
      speed: 0.38,
      params: { radius: 2.05, moonSize: 0.44, haze: 0.94, depth: 0.28, tilt: 0.075, shadow: 0, drift: 0.16 },
      parts: {
        halo: { off: true },
        moon: { colors: ['#ff9e4c', '#ffa250'], opacity: 0.24 },
        haze: { size: 0.71, opacity: 1.45 },
      },
    },
    frost: {
      about: 'A small white moon hangs in a narrow blue halo above wispy winter clouds.',
      colors: ['#9cc7ef', '#496cbb', '#bfd4ff', '#f6ffff'],
      params: { radius: 1.32, moonSize: 0.21, width: 0.024, tilt: 0.31, depth: 0.15, haze: 0.49 },
      speed: 0.65,
    },
  },
  build(fx) { sky(fx, false); },
  reduced(fx) { sky(fx, true); },
});
