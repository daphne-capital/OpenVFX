import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

function shower(fx: Fx, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.drops! * Math.sqrt(fx.intensity));
  const start = fx.rand.angle();
  const size = p.size! * Math.pow(fx.intensity, 0.16) / fx.look.chunk;
  const motion = calm ? 0.23 : 1;
  const gravity = motion * 2 * p.fall! / (0.9 * 0.9);
  const swell = keys([0, 0], [0.14, 1.1], [0.29, 1], [0.72, 0.94], [1, 0]);

  // A common launch keeps the falling beads on the same ellipse. Each bead
  // carries a pool of light and sheds a smaller satellite as it stretches.
  for (let i = 0; i < count; i++) {
    const a = start + TAU * i / count;
    const x = Math.cos(a);
    const y = p.depth! * Math.sin(a);
    const at = fx.rand.range(0, 0.085);
    const radius = size * fx.rand.range(0.8, 1.15) * (1 - 0.28 * y);
    const vx = motion * p.spread! * x;
    const vy = motion * p.spread! * (1.4 + y);
    const launch = {
      at, count: 1, life: 0.9,
      from: { shape: 'point', at: [x * p.radius!, y * p.radius! + 0.78 * motion] },
      dir: Math.atan2(vy, vx), spread: 0, speed: Math.hypot(vx, vy), gravity,
      sizeOver: swell,
    } as const;
    fx.sprites({
      ...launch, name: 'halo', sprite: 'glow', size: radius * 2.65,
      color: 'primary', glow: 1, alpha: fx.look.solid ? 0.35 : 0.46,
    });
    fx.sprites({
      ...launch, name: 'drops', sprite: 'drop', size: radius * 1.62, rot: -Math.PI / 2,
      color: i % 3 === 0 ? 'accent' : i % 3 === 1 ? 'secondary' : 'primary', glow: 0.28,
      each(b) { b.aspect = 1 + p.stretch! * b.u; },
    });
    fx.sprites({
      ...launch, name: 'shine', sprite: 'disc', size: radius * 0.34,
      from: { shape: 'point', at: [launch.from.at[0] - radius * 0.18, launch.from.at[1] - radius * 0.28] },
      color: 'core', glow: 0.9,
    });
    fx.sprites({
      ...launch, name: 'spray', sprite: 'mote', size: radius * 0.61,
      at: at + 0.15, life: 0.8, speed: launch.speed * 0.87,
      color: ['accent', 'secondary'], glow: 0.6,
    });
  }
  fx.sound('sparkle', { volume: 0.38, pitch: 1.2 });
  fx.sound('pop', { at: 0.74, volume: 0.24, pitch: 0.8 });
}

export default defineEffect({
  id: 'water.glowing-drop-ring',
  title: 'Ring of glowing droplets',
  category: 'water',
  use: 'Play at the centre of a spell to shower its perimeter with a falling ring of luminous water beads.',
  find: {
    en: ['glowing droplets falling in ring', 'circular shower', 'falling halo of luminous water drops'],
    zh: ['环形发光水滴落下', '光雨圆环', '水珠光环'],
  },
  events: ['water.splash', 'debuff.clear'],
  timing: 'once',
  duration: 1.13,
  elemental: true,
  extent: 2.15,
  extentMax: 2.85,
  kind: 'drops',
  objects: [],
  params: {
    drops: { default: 16, min: 9, max: 23, about: 'Number of beads spaced around the ring.' },
    radius: { default: 1.12, min: 0.7, max: 1.48, about: 'Radius of the shower at release.' },
    depth: { default: 0.48, min: 0.24, max: 0.72, about: 'Height of the projected ring relative to its width.' },
    size: { default: 0.118, min: 0.08, max: 0.16, about: 'Half width of a typical drop.' },
    fall: { default: 2, min: 1.4, max: 2.55, about: 'Distance gravity pulls a bead during its flight.' },
    spread: { default: 0.2, min: 0.05, max: 1.05, about: 'Launch speed out and up from the circle.' },
    stretch: { default: 1.1, min: 0.32, max: 1.9, about: 'How much longer a bead grows as it gathers speed.' },
  },
  variants: {
    molten: {
      about: 'Thick orange globules arc out from a hot metal splash.',
      colors: ['#ff791d', '#b7290a', '#ffc533', '#fff5bc'],
      params: { radius: 0.76, spread: 1.05, size: 0.15, fall: 2.55, stretch: 0.52 },
    },
    dew: {
      about: 'A small circle of mint dew drifts down after a healing spell.',
      colors: ['#37dbaa', '#098ca8', '#c3fa75'], speed: 0.77,
      params: { radius: 0.81, drops: 10, fall: 1.45, stretch: 0.42 },
    },
    starRain: {
      about: 'A wide rim of violet rain streaks down in a quick spell discharge.',
      colors: ['#985bff', '#3934be', '#fa90ff'], speed: 1.24,
      params: { drops: 22, radius: 1.38, depth: 0.31, size: 0.09, stretch: 1.85 },
    },
  },
  build(fx) { shower(fx, false); },
  reduced(fx) { shower(fx, true); },
});
