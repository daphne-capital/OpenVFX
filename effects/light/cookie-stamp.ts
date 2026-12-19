import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { biscuitEdge, gingerbreadPrint, sugarBorder } from '../../shapes/cookie-stamp.ts';

export default defineEffect({
  id: 'light.cookie-stamp',
  title: 'Floating cookie stamp outline',
  category: 'light',
  use: 'Play at the centre of a freshly pressed biscuit to lift a glowing gingerbread imprint off the dough.',
  find: {
    en: ['floating luminous cookie stamp outline', 'hovering gingerbread imprint', 'glowing scalloped biscuit seal', 'cookie cutter light', 'baking recipe success'],
    zh: ['悬浮发光饼干印章轮廓', '姜饼人压花', '发光曲奇模具', '烘焙成功', '波浪边饼干光印'],
  },
  events: ['ui.select'],
  timing: 'once', duration: 2,
  center: [0, 0.32], extent: 1.97, extentMax: 2.77,
  kind: 'rim', objects: [], elemental: true,
  params: {
    radius: { default: 1.12, min: 0.78, max: 1.43, about: 'Radius of the scalloped cutter in units.' },
    flutes: { default: 16, min: 10, max: 22, about: 'Number of scallops and matching dots around the edge.' },
    width: { default: 0.062, min: 0.041, max: 0.083, about: 'Thickness of the luminous piping relative to the stamp.' },
    bead: { default: 0.034, min: 0.022, max: 0.046, about: 'Radius of each sugar dot relative to the stamp.' },
    lift: { default: 0.53, min: 0.24, max: 0.84, about: 'Height in units at which the imprint hovers.' },
    sway: { default: 0.14, min: 0.04, max: 0.31, about: 'Angle in radians the floating stamp tips to each side.' },
    sweep: { default: 1.35, min: 0.5, max: 2.4, about: 'Turns made by the moving highlight over the play.' },
    count: { default: 12, min: 4, max: 22, about: 'Number of glints shed by the stamp as it lifts.' },
  },
  variants: {
    shortbread: {
      about: 'A coarse golden crimp with heavy piping for a bakery reward.',
      colors: ['#ffa12d', '#b3401a', '#ffda73', '#fff6d2'], params: { flutes: 10, width: 0.081, bead: 0.045, count: 20 },
    },
    sugarLace: {
      about: 'A fine frosted edge drifts high above a winter recipe.',
      colors: ['#75edff', '#6084fa', '#dcaaff', '#f7feff'], speed: 0.78,
      params: { flutes: 22, width: 0.043, bead: 0.024, lift: 0.81, sway: 0.25 },
    },
    mini: {
      about: 'A small quick imprint without the dot border for a recipe list.',
      speed: 1.4, parts: { sugar: { off: true } }, params: { radius: 0.79, lift: 0.29, count: 5, sway: 0.05 },
    },
  },
  build(fx) {
    const { radius, flutes, width, bead, lift, sway, sweep, count } = fx.p as Record<
      'radius' | 'flutes' | 'width' | 'bead' | 'lift' | 'sway' | 'sweep' | 'count', number>;
    const k = Math.sqrt(fx.intensity);
    const start = fx.rand.angle();
    const tilt = fx.rand.range(-0.07, 0.07);
    const calm = fx.reduced;
    const rise = (u: number) => ease.outCubic(Math.min(1, u / 0.43));
    const rock = (u: number) => TAU * (u - 0.15);
    const pos = (u: number): [number, number] => [
      calm ? 0 : -0.35 * sway * k * Math.cos(rock(u)),
      lift * k * (calm ? 0.73 : rise(u) + 0.24 * Math.sin(rock(u) * 1.45)),
    ];
    const rot = (u: number) => tilt + (calm ? 0 : sway * Math.sin(rock(u)));
    const phase = (u: number) => start - TAU * sweep * u * (calm ? 0.15 : 1);
    const seal = keys([0, 0], [0.08, 0.85], [0.15, 1.04], [0.23, 1], [0.72, 1], [0.8, 0.94], [0.925, 0]);
    const print = keys([0.045, 0], [0.14, 1.02], [0.23, 1], [0.74, 1], [0.8, 0.87], [0.92, 0]);
    const size = (u: number) => radius * k * seal(u) / 0.705;
    const common = { dur: 2, pos, rot, size };
    fx.shape(biscuitEdge, {
      ...common, name: 'rim', color: 'primary', color2: 'secondary', color3: 'core', glow: 0.52,
      p: { flutes: Math.round(flutes), width, phase },
    });
    fx.shape(sugarBorder, {
      ...common, name: 'sugar', color: 'secondary', color2: 'core', glow: 0.37,
      p: { beads: Math.round(flutes), size: bead, phase },
    });
    fx.shape(gingerbreadPrint, {
      ...common, name: 'imprint', size: u => radius * k * print(u) / 0.705,
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.45,
      p: { width: 0.84 * width, phase },
    });
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 0.32, emit: 0.8, count: count * fx.intensity,
      from: { shape: 'ring', r: radius * 1.12 * k, at: [0, lift * k] },
      speed: [0.16 * k, 0.65 * k], drag: 2.1, gravity: -0.64, life: [0.3, 0.59],
      size: [0.1, 0.19], sizeOver: keys([0, 0], [0.28, 1], [0.91, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.77,
    });
    fx.sound('sparkle', { at: 0.24, volume: 0.33 });
  },
});
