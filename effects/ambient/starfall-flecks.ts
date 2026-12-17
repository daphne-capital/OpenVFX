import { defineEffect, keys, pulse } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Controls = 'flecks' | 'width' | 'drop' | 'size' | 'twinkle' | 'sway' | 'waves' | 'veil';

const TAU = Math.PI * 2;

/** Every fleck lives 1.5 s, which divides the 3 s period, so the loop closes. */
const LIFE = 1.5;

function fleckfall(fx: Fx<Controls>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity) * (calm ? 1.3 : 1);
  const flat = fx.look.solid > 0;
  const top = p.drop / 2;
  // Each fleck starts at rest at the top and is pulled down by the game's gravity: it covers `drop` in its life.
  const pull = (2 * p.drop) / (LIFE * LIFE);
  const sway = calm ? 0 : p.sway;
  const grow = keys([0, 0], [0.14, 1], [0.78, 1], [0.94, 0.5], [1, 0]);
  const from = { shape: 'box' as const, w: p.width, h: 0.3, at: [0, top] as Vec2 };

  // A soft ribbon of night sky: the waves the twinkling rides on. One whole wave cycle per loop.
  if (p.veil > 0) {
    for (let band = 0; band < 2; band++) {
      const base = (band === 0 ? 0.12 : -0.22) * p.drop;
      const lag = band * 0.37;
      fx.ribbon({
        name: 'veil', loop: true, segments: 28,
        path: (s: number, u: number): Vec2 => {
          const phase = calm ? 0 : u;
          const x = (s - 0.5) * p.width;
          const y = base + 0.26 * p.waves * Math.sin(TAU * (s * p.waves * 0.5 - phase + lag)) * (0.5 + 0.5 * Math.sin(TAU * (s * 0.7 + lag)));
          return [x, y];
        },
        head: 1, tail: 0, width: 0.2 * p.veil * k * (flat ? 0.7 : 1), taper: (s: number) => Math.sin(Math.PI * s),
        alpha: flat ? 0.9 : 0.6 * Math.min(1, p.veil), color: ['secondary', 'accent', 'primary'], glow: 0.9,
      });
    }
  }

  // Far, dim flecks: a thin curtain of pin-points behind the rest.
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: p.flecks * 0.9 * fx.intensity / LIFE, life: [LIFE, LIFE], from,
    dir: 0, spread: 0, speed: 0, gravity: pull * 0.7, wobble: { amp: sway * 0.3, freq: 1.3 },
    size: [0.08, 0.14].map(v => v * p.size * k) as [number, number], sizeOver: grow,
    color: ['secondary', 'accent'], glow: 0.5,
  });

  // The flecks themselves: tiny, falling, each flickering on and off as it comes down.
  fx.sprites({
    name: 'flecks', sprite: 'mote', rate: p.flecks * fx.intensity / LIFE, life: [LIFE, LIFE], from,
    dir: 0, spread: 0, speed: 0, gravity: pull, wobble: { amp: sway, freq: 1.7 },
    size: [0.13, 0.24].map(v => v * p.size * k) as [number, number],
    sizeOver: (u: number) => grow(u) * (1 - p.twinkle * 0.5 * (1 - pulse(5)(u))),
    color: ['primary', 'core', 'secondary', 'accent'], glow: 0.8,
  });

  // The bright ones: little stars that flare as they fall.
  fx.sprites({
    name: 'twinkles', sprite: 'star', rate: p.flecks * 0.24 * p.twinkle * fx.intensity / LIFE, life: [LIFE, LIFE], from,
    dir: 0, spread: 0, speed: 0, gravity: pull * 0.92, wobble: { amp: sway * 0.8, freq: 1.1 },
    rot: [0, Math.PI / 2], size: [0.22, 0.4].map(v => v * p.size * k) as [number, number],
    sizeOver: (u: number) => grow(u) * Math.pow(pulse(calm ? 2 : 4)(u), 3),
    color: ['core', 'core', 'secondary'], glow: 1,
  });
  fx.sound('sparkle', { loop: true, volume: 0.14 });
}

export default defineEffect({
  id: 'ambient.starfall-flecks',
  title: 'Twinkling night flecks',
  category: 'ambient',
  use: 'Fill a night scene with a continuous drift of tiny twinkling flecks falling like star dust; place it at the top centre of the view.',
  find: {
    en: ['tiny twinkling flecks falling night', 'twinkling night sky waves', 'falling star dust', 'night sparkle fall', 'tiny glittering specks falling in the dark', 'starlight flecks'],
    zh: ['夜晚闪烁的小光点飘落', '星尘飘落', '夜空闪烁的光点', '微小的星光碎屑'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 3,
  release: 1.5,
  extent: 4.1,
  extentMax: 5.8,
  elemental: true,
  kind: 'motes',
  objects: [],
  params: {
    flecks: { default: 50, min: 16, max: 70, about: 'Number of tiny flecks in the air at once.' },
    width: { default: 6, min: 3, max: 8.4, about: 'Width of the band the flecks fall from, in units.' },
    drop: { default: 4.4, min: 2.2, max: 6, about: 'How far each fleck falls before it fades, in units.' },
    size: { default: 1, min: 0.6, max: 2, about: 'Size of the flecks and stars, as a multiple.' },
    twinkle: { default: 1, min: 0.3, max: 1.6, about: 'How strongly flecks flicker and how many flare as stars.' },
    sway: { default: 0.18, min: 0, max: 0.6, about: 'Sideways wander of the falling flecks, in units (0 for straight down).' },
    waves: { default: 2, min: 1, max: 4, about: 'Number of wave crests in the faint sky bands.' },
    veil: { default: 0.5, min: 0, max: 1.6, about: 'Strength of the faint wave bands behind the flecks (0 for none).' },
  },
  variants: {
    skyWaves: {
      about: 'Slow bands of sky ripple while sparse flecks twinkle in place along them, like a shimmering night sky.',
      params: { veil: 1.5, waves: 3, drop: 2.4, flecks: 46, sway: 0.3, twinkle: 1.5 },
      colors: ['#7fd7ff', '#2f58c8', '#8cffd0', '#f4fbff'], speed: 0.6,
    },
    heavy: {
      about: 'A dense, quick shower of falling night flecks.',
      params: { flecks: 66, drop: 5.6, veil: 0, size: 1.2, sway: 0.08 }, speed: 1.3,
    },
    drifting: {
      about: 'A few big, lazy specks wander sideways and glint as they sink.',
      params: { flecks: 16, size: 1.9, sway: 0.55, twinkle: 1.3, drop: 3, veil: 0.2 }, speed: 0.55,
    },
  },
  build(fx) { fleckfall(fx, false); },
  reduced(fx) { fleckfall(fx, true); },
});
