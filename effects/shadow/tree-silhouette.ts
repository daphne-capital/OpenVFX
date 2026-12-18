import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { treeCast } from '../../shapes/tree-cast.ts';

type Controls = 'length' | 'spread' | 'trunk' | 'breath' | 'sway' | 'angle' | 'foliage' | 'flutter';

function project(fx: Fx<Controls>, calm: boolean): void {
  const { length, spread, trunk, breath, sway, angle, foliage, flutter } = fx.p;
  const motion = calm ? 0.12 : 1;
  const phase = fx.rand.angle();
  const k = Math.sqrt(fx.intensity);
  const wave = (u: number) => Math.cos(TAU * u) * breath * motion;
  const turn = (u: number) => angle + motion * sway * Math.sin(TAU * u);
  const height = (u: number) => length * k * (1 + wave(u));
  const width = (u: number) => spread * k * (1 + wave(u) * 0.63);
  // Move the centre of the projected crown around the foot as the light turns.
  for (const [layer, name] of ['branches', 'crown', 'foliage'].entries()) {
    const tint = fx.recoloured(name) ? 1 : fx.look.backdrop === 'light' ? 0.3 : 0.53;
    fx.shape(treeCast, {
      name, space: 'ground', size: [width, height], rot: turn,
      pos: u => [-Math.sin(turn(u)) * height(u) * 0.86, Math.cos(turn(u)) * height(u) * 0.86],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: {
        layer, trunk, foliage, tint, scale: 1,
        gust: u => flutter * motion * Math.sin(2 * TAU * u + phase),
        rustle: u => flutter * motion * Math.cos(3 * TAU * u + phase),
        shade: u => fx.look.solid > 0 ? 1 : 0.85 + wave(u) * 0.35,
      },
      close: {
        p: { scale: keys([0, 1], [0.15, 0.94], [0.65, 0.12], [0.85, 0], [1, 0]) },
        size: keys([0, 1], [0.6, 1], [0.85, 0], [1, 0]),
      },
    });
  }
  fx.sound('sweep', { volume: 0.12, pitch: 0.7 });
}

export default defineEffect({
  id: 'shadow.tree-silhouette',
  title: 'Breathing tree shadow',
  category: 'shadow',
  kind: 'shadow',
  objects: [],
  use: 'Place at the foot of a tree to cast a slowly breathing shadow over a path or clearing.',
  find: {
    en: ['breathing dark tree shadow', 'swaying oak shadow', 'dappled canopy shade', 'cast tree silhouette'],
    zh: ['呼吸般的暗树影', '摇曳树荫', '斑驳的树影', '树木投影'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 4,
  release: 0.65,
  center: [0.44, 1.35],
  extent: 2.3,
  extentMax: 5.2,
  params: {
    length: { default: 1.65, min: 0.92, max: 2.25, about: 'Reach of the shadow along the ground.' },
    spread: { default: 1.56, min: 1.05, max: 1.98, about: 'Width of the branching crown.' },
    trunk: { default: 1, min: 0.65, max: 1.6, about: 'Thickness of the trunk and limbs.' },
    breath: { default: 0.16, min: 0.02, max: 0.34, about: 'How much the shadow swells and contracts per cycle.' },
    sway: { default: 0.07, min: 0, max: 0.48, about: 'Swing of the light in radians, 0 for no swing.' },
    angle: { default: -0.32, min: -0.86, max: 0.25, about: 'Resting direction in radians from vertical.' },
    foliage: { default: 1, min: 0.73, max: 1.13, about: 'Size of leaf clusters around each fork.' },
    flutter: { default: 0.55, min: 0, max: 1, about: 'Strength of the breeze in the leaves, 0 for still leaves.' },
  },
  variants: {
    noon: {
      about: 'A short broad shadow shrinks back to the trunk as the sun reaches noon.',
      params: { length: 1.08, angle: -0.09, breath: 0.34, spread: 1.35, sway: 0, foliage: 1.12 },
    },
    sunset: {
      about: 'A long narrow tree shadow tilts across the ground in low evening light.',
      params: { length: 2.25, spread: 1.26, angle: -0.48, sway: 0.43, breath: 0.04, trunk: 1.35, foliage: 1.08 },
    },
    windswept: {
      about: 'A sparse windswept crown flickers rapidly over a blustery hillside.',
      params: { angle: 0.23, flutter: 1, foliage: 0.74, sway: 0.17, trunk: 0.8 }, speed: 1.45,
    },
    passingShade: {
      about: 'A dark patch of shade sweeps across the ground and back.',
      params: { length: 2.15, spread: 1.24, angle: -0.2, sway: 0.48, breath: 0.02, foliage: 1.13, flutter: 0 },
      speed: 1.6,
      parts: { branches: { off: true } },
    },
    driftingFoliage: {
      about: 'Dappled leaf shadows drift gently sideways across a sign or wall without a trunk.',
      params: { length: 1.72, spread: 1.88, breath: 0.02, sway: 0.42, angle: -0.26, foliage: 1.13, flutter: 0.82 },
      speed: 0.7,
      parts: { branches: { off: true }, crown: { off: true } },
    },
  },
  build: fx => project(fx, false),
  reduced: fx => project(fx, true),
});
