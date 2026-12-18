import { defineEffect, ease } from '../../core/index.ts';
import { warmingFloor } from '../../shapes/warming-floor.ts';

export default defineEffect({
  id: 'light.warming-floor-pool',
  title: 'Warming floor light',
  category: 'light',
  use: 'Place on the floor beneath a stage lamp as its white pool of light warms to amber and fades.',
  find: {
    en: ['floor light warming white amber', 'warm spotlight on floor', 'stage lighting fade', 'pool of lamplight'],
    zh: ['地面灯光由白转暖', '琥珀色光斑', '舞台聚光灯', '暖光渐隐'],
  },
  events: ['chest.open'],
  timing: 'once',
  duration: 2.8,
  extent: 2.55,
  extentMax: 3.5,
  kind: 'glow',
  objects: [],
  params: {
    radius: { default: 2.5, min: 1.3, max: 3.4, about: 'Half width of the light including scattered light.' },
    depth: { default: 0.62, min: 0.38, max: 1, about: 'Depth of the pool relative to its width.' },
    warmup: { default: 0.61, min: 0.1, max: 0.82, about: 'Fraction of the play before the lamp turns fully amber.' },
    fade: { default: 0.29, min: 0.19, max: 0.8, about: 'Fraction of the play spent dimming the lamp.' },
    focus: { default: 0.63, min: 0.4, max: 0.78, about: 'Width of the bright patch inside the spill.' },
    boards: { default: 6, min: 3, max: 10, about: 'Number of floorboards crossing the light.' },
    sheen: { default: 0.46, min: 0.2, max: 0.8, about: 'Width of the reflection on the polished floor.' },
  },
  variants: {
    fadeOut: {
      about: 'An already warm lamp dims slowly to close a scene.',
      colors: ['#ffae38', '#ed6714', '#ffcb51', '#ffe1a1'],
      params: { warmup: 0.1, fade: 0.8, focus: 0.72, depth: 0.52 },
    },
    moonlight: {
      about: 'A broad patch of pale blue light spills across a quiet room.',
      colors: ['#649cff', '#294bc9', '#89cdff', '#effcff'],
      params: { depth: 0.86, boards: 4, radius: 3.1, sheen: 0.72 },
    },
    dryingFloor: {
      about: 'A silvery reflection fades from wet floorboards as they dry.',
      colors: ['#80919b', '#536473', '#b0c6d2', '#c2efff'],
      speed: 0.65, glow: 0.12,
      params: { radius: 3.15, depth: 0.58, warmup: 0.68, fade: 0.8, boards: 8, sheen: 0.59 },
      parts: { spill: { colors: ['#344859', '#213540', '#455d68', '#607889'] }, pool: { off: true } },
    },
    footlight: {
      about: 'A narrow blush of pink light picks out the edge of a stage.',
      colors: ['#ff5672', '#b62458', '#ffa09a', '#fff2dd'],
      params: { depth: 0.39, boards: 3, focus: 0.45, warmup: 0.28 },
      parts: { reflection: { off: true } },
    },
  },
  build(fx) {
    const { radius, depth, warmup, fade, focus, boards, sheen } = fx.p;
    const flat = fx.look.solid > 0;
    const width = radius * Math.sqrt(fx.intensity);
    const progress = (x: number) => ease.smooth(Math.min(1, Math.max(0, x)));
    const heat = (u: number) => progress((u / warmup - 0.17) / 0.83);
    const lamp = (u: number) => progress(u / 0.12) * progress((0.98 - u) / fade);
    fx.sound('rise', { pitch: 0.78, volume: 0.14 });
    for (const [index, name] of ['spill', 'pool', 'reflection'].entries()) {
      const own = fx.recoloured(name, true);
      const dyed = fx.recoloured(name);
      const level = (u: number) => lamp(u) ** (index === 2 ? 1.55 : index === 0 ? 0.84 : 1);
      fx.shape(warmingFloor, {
        name, space: 'ground', dur: fx.duration,
        size: flat ? [u => width * Math.sqrt(level(u)), u => width * depth * Math.sqrt(level(u))] : [width, width * depth],
        color: own ? 'primary' : 'core',
        color2: dyed ? 'primary' : 'gold',
        color3: dyed ? (index === 0 ? 'secondary' : 'accent') : 'gold',
        glow: flat ? 0 : index === 1 ? 0.21 : 0.58,
        alpha: flat ? 1 : u => level(u) * (index === 0 ? 0.56 : index === 1 ? 0.9 : 0.84),
        p: { layer: index, heat, boards, sheen, focus, power: level },
      });
    }
  },
});
