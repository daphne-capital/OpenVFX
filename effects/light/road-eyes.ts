import { defineEffect, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { nightRoad, roadCast, roadEye } from '../../shapes/road-eyes.ts';

function smooth(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'light.road-eyes',
  title: 'Glowing eyes lighting the road',
  category: 'light',
  use: 'Place at the centre of a night road when a hidden creature spots the player and sweeps its gaze down the lane.',
  find: {
    en: ['glowing eyes lighting road', 'eyes illuminating the highway', 'monster eyes in headlights', 'twin beams on wet asphalt', 'glowing eyes in the dark'],
    zh: ['发光的眼睛照亮道路', '双眼照亮夜路', '怪物眼睛射出光束', '湿路面反光', '黑暗中的双眼'],
  },
  events: ['enemy.alert', 'spawn.enemy'],
  timing: 'once',
  duration: 2,
  extent: 2,
  extentMax: 2.35,
  elemental: true,
  kind: 'glow',
  objects: ['road', 'eyes'],
  params: {
    eyeSize: { default: 0.255, min: 0.18, max: 0.29, about: 'Half width of each eye relative to the scene.' },
    gap: { default: 0.34, min: 0.28, max: 0.46, about: 'Distance of either eye from the centre line.' },
    slit: { default: 0.125, min: 0.075, max: 0.19, about: 'Width of the pupils inside the luminous irises.' },
    fan: { default: 0.27, min: 0.15, max: 0.34, about: 'How far each shaft spreads as it reaches the road.' },
    depth: { default: 1, min: 0.78, max: 1.12, about: 'Length of road revealed towards the viewer.' },
    spread: { default: 0.86, min: 0.72, max: 0.95, about: 'Width of the road at the near end.' },
    stripes: { default: 4, min: 2, max: 7, about: 'Number of broken lane markings in view.' },
    focus: { default: 0.23, min: 0.13, max: 0.42, about: 'Fraction of the sighting spent bringing the light forward.' },
    sweep: { default: 0.13, min: 0.03, max: 0.24, about: 'Sideways reach of the searching gaze.' },
  },
  variants: {
    predator: {
      about: 'Narrow red beams snap on under broad, slit-pupilled eyes for a sudden ambush.',
      colors: ['#ff3929', '#832046', '#ff982e', '#fff7ca'], speed: 1.4,
      params: { eyeSize: 0.29, slit: 0.08, gap: 0.4, focus: 0.13, fan: 0.17 },
    },
    fogbound: {
      about: 'Slow amber floodlights wash across a short stretch of foggy road.',
      colors: ['#ffc258', '#63558b', '#ffe69b', '#fffdf0'], speed: 0.8,
      params: { depth: 0.8, sweep: 0.05, fan: 0.34, focus: 0.4, stripes: 2 },
    },
    scout: {
      about: 'Small green eyes scan a long lane with a quick side glance.',
      colors: ['#64ffb2', '#174682', '#7ae6ff'],
      params: { eyeSize: 0.19, gap: 0.28, stripes: 6, sweep: 0.24, depth: 1.12, slit: 0.19 },
    },
  },
  build(fx) {
    const { eyeSize, gap, slit, fan, depth, spread, stripes, focus, sweep } = fx.p;
    const flat = fx.look.solid > 0;
    const k = 2 * Math.sqrt(fx.intensity);
    const turn = fx.rand.next() > 0.5 ? 1 : -1;
    const pause = 0.46 + fx.rand.next() * 0.09;
    const aim = keys([0, -0.38], [0.27, -0.68], [pause, 1], [0.72, 0.04], [1, 0]);
    const gaze = (u: number) => turn * sweep * aim(u);
    const lid = (u: number) => smooth(u / 0.12) * (1 - smooth((u - 0.73) / 0.18));
    const reach = (u: number) => smooth((u - 0.055) / focus) * (1 - smooth((u - 0.72) / 0.17));
    const scene = (u: number) => k * (1 - smooth((u - 0.76) / 0.15));
    const lit = (u: number) => smooth((u - 0.075) / 0.13) * (1 - smooth((u - 0.74) / 0.12));

    fx.shape(nightRoad, {
      name: 'road', size: scene, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { spread, depth, stripes: Math.round(stripes), reach: u => smooth(u / (focus + 0.04)) * (1 - smooth((u - 0.73) / 0.15)) },
    });
    const cast = { gap, depth, spread, reach, fan, aim: gaze, flat: flat ? 1 : 0 };
    const wet = (u: number) => smooth((reach(u) * (0.32 + 0.73 * depth) - 0.32) / 0.21);
    fx.shape(roadCast, {
      name: 'beams', size: u => reach(u) > 0 ? scene(u) : 0, color: 'primary', color2: 'secondary', color3: 'core',
      p: cast, glow: 0.55, alpha: flat ? 1 : lid,
    });
    fx.shape(roadCast, {
      name: 'reflections', size: u => wet(u) > 0 ? scene(u) : 0, color: 'primary', color2: 'accent', color3: 'core',
      p: { ...cast, pools: 1, wet }, glow: 0.45, alpha: flat ? 1 : wet,
    });
    for (const side of [-1, 1]) {
      const x = side * gap;
      fx.shape(glow, {
        name: 'aura', pos: u => [x * scene(u), 0.54 * scene(u)],
        size: [u => eyeSize * scene(u) * 1.6 * lid(u), u => eyeSize * scene(u) * 0.89 * lid(u)],
        color: 'primary', alpha: flat ? 0.42 : 0.85, glow: 0.95,
      });
      fx.shape(roadEye, {
        name: 'eyes', pos: u => [x * scene(u), 0.54 * scene(u)],
        size: [u => eyeSize * scene(u) * Math.sqrt(lid(u)), u => eyeSize * scene(u) * 0.7 * lid(u)],
        color: 'primary', color2: 'accent', color3: 'core', glow: 0.24,
        p: { side, open: lid, gaze: u => gaze(u) * 0.96, slit },
      });
      fx.light({ name: 'reflections', pos: [side * 0.33 * k, (0.22 - depth * 0.73) * k],
        radius: k * fan * 1.5, color: 'accent', intensity: u => lit(u) * reach(u) * fx.intensity });
    }
    fx.sound('charge', { pitch: 0.68, volume: 0.35 });
    fx.sound('sweep', { at: focus * 2, pitch: 0.75, volume: 0.25 });
  },
});
