import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { slattedSpiral } from '../../shapes/slatted-spiral.ts';

const duration = 3;
const buildSpiral = (calm: boolean) => function build(fx: Fx) {
  const { radius, turns, width, count, cover, gleam, surge } = fx.p as Record<
    'radius' | 'turns' | 'width' | 'count' | 'cover' | 'gleam' | 'surge', number>;
  const start = fx.rand.angle();
  const phase = (u: number) => {
    const angle = Math.PI * 2 * u;
    return start + (calm ? 0.075 * Math.sin(angle) : angle + surge * Math.sin(angle));
  };
  const close = { size: keys([0, 1], [0.17, 0.94], [0.55, 0.37], [0.78, 0], [1, 0]) };
  const common = { size: radius * Math.sqrt(fx.intensity), dur: duration, close };
  const coil = { phase, turns, width };
  fx.shape(slattedSpiral, {
    ...common, name: 'spiral', color: 'primary', color2: 'accent', color3: 'secondary',
    glow: 0.36, p: { ...coil, pass: 0 },
  });
  fx.shape(slattedSpiral, {
    ...common, name: 'filament', color: 'core', color2: 'primary', glow: 0.69,
    p: { ...coil, pass: 1 },
  });
  fx.shape(slattedSpiral, {
    ...common, name: 'slats', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { ...coil, pass: 2, count: 2 * Math.round(count), cover, gleam },
  });
  fx.sound('chime', { volume: 0.16 });
};

export default defineEffect({
  id: 'light.slatted-spiral',
  title: 'Spinning light spiral behind slats',
  category: 'light',
  use: 'Center on a shuttered vent or window to show a rotating light source beyond the blinds.',
  find: {
    en: ['spinning light spiral behind slats', 'rotating spiral through blinds', 'coiled light behind louvers', 'glowing vortex behind a grille'],
    zh: ['百叶窗后旋转的螺旋光', '透过格栅的旋转光涡', '叶片背后的螺旋光带'],
  },
  events: ['portal.open'],
  timing: 'loop', duration, release: 0.6,
  extent: 2.2, extentMax: 3.2,
  kind: 'glow', objects: ['slats'], elemental: true,
  params: {
    radius: { default: 2.2, min: 1.35, max: 3.2, about: 'Half-size of the window and its light in units.' },
    turns: { default: 2.2, min: 1.4, max: 2.8, about: 'Number of windings from the bright hub to the tapered tip.' },
    width: { default: 0.145, min: 0.1, max: 0.19, about: 'Thickness of the light strip relative to the window radius.' },
    count: { default: 4, min: 2, max: 6, about: 'Pairs of horizontal slats above and below the center.' },
    cover: { default: 0.32, min: 0.18, max: 0.48, about: 'Fraction of each slot covered by a blade.' },
    gleam: { default: 0.64, min: 0.12, max: 1, about: 'Strength of the reflection sliding along the slat edges.' },
    surge: { default: 0.24, min: 0, max: 0.82, about: 'Speed variation within each turn, with 0 for steady rotation.' },
  },
  variants: {
    furnace: { about: 'A broad amber coil burns behind four heavy furnace bars.', colors: ['#ff961e', '#a63618', '#ffda59'], params: { count: 2, width: 0.19, cover: 0.44, gleam: 1, turns: 1.65 } },
    nightWindow: { about: 'A fine violet filament turns slowly behind tightly spaced blinds.', colors: ['#ab8aff', '#393899', '#fa83d5'], speed: 0.55, params: { count: 6, turns: 2.65, width: 0.115, cover: 0.23 } },
    turbine: { about: 'A blue turbine surges behind polished louvers as a machine powers up.', colors: ['#48fff0', '#2051ad', '#5babff'], speed: 1.6, params: { surge: 0.78, turns: 1.45, count: 3, gleam: 0.94 } },
  },
  build: buildSpiral(false),
  reduced: buildSpiral(true),
});
