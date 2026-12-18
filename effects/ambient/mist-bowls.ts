import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { caughtMist, mistBowl, mistFunnel } from '../../shapes/mist-bowls.ts';

type Controls = 'radius' | 'depth' | 'spacing' | 'height' | 'curl' | 'width' | 'dew' | 'pulse';

function makeBuilder(motion: number) {
  return function build(fx: Fx<Controls>) {
    const { radius, depth, spacing, height, curl, width, dew, pulse } = fx.p;
    const close = { size: keys([0, 1], [0.35, 0.92], [0.86, 0], [1, 0]) };
    const phase = fx.rand.next();
    const flat = fx.look.solid > 0;
    for (const side of [-1, 1, 0]) {
      const scale = side === 0 ? 1 : 0.73;
      const x = side * spacing * radius;
      const y = side === 0 ? 0 : radius * 0.83;
      const r = radius * scale;
      const h = height * scale;
      const offset = phase + side / 3;
      const beat = (u: number) => 0.5 - 0.5 * motion * Math.cos(TAU * (u + offset));
      fx.shape(mistBowl, {
        name: 'bowls', pos: [x, y], size: r, color: 'secondary', color2: 'primary', color3: 'accent',
        p: { depth }, close,
      });
      fx.shape(caughtMist, {
        name: 'pools', pos: [x, y], size: [u => 1.4 * r * (0.88 + pulse * beat(u) * 0.5), u => 1.4 * r * (0.19 + pulse * beat(u) * 0.26)],
        color: 'primary', color2: 'accent', color3: 'core', glow: flat ? 0 : 0.62,
        p: { wave: u => (u + offset + 1) % 1 }, close,
      });
      fx.shape(mistFunnel, {
        name: 'mist', pos: [x, y + 0.48 * h], size: [r * width, h * 0.5],
        color: 'secondary', color2: 'accent', color3: 'core', glow: flat ? 0 : 0.35,
        p: { phase: offset * TAU, curl: curl * motion, flow: u => motion === 1 ? TAU * u : motion * Math.sin(TAU * u) },
        close: { p: { reach: keys([0, 1], [0.48, 0], [1, 0]) }, size: keys([0, 1], [0.48, 1], [0.55, 0], [1, 0]) },
      });
      fx.sprites({
        name: 'droplets', sprite: 'mote', rate: dew * fx.intensity, life: 1,
        from: { shape: 'line', from: [x - 0.56 * r, y + h * 0.7], to: [x + 0.56 * r, y + h * 0.7] },
        gravity: 1.4 * h, speed: 0, size: [0.034 * scale, 0.076 * scale],
        sizeOver: keys([0, 0], [0.28, 0.8], [0.83, 1], [1, 0]), color: ['accent', 'primary', 'core'], glow: 0.68,
        close: { size: keys([0, 1], [0.32, 0], [1, 0]) },
      });
    }
    fx.sound('rain', { loop: true, volume: 0.12, pitch: 1.2 });
  };
}

export default defineEffect({
  id: 'ambient.mist-bowls',
  title: 'Glowing bowls catching mist',
  category: 'ambient',
  use: 'Place at the mouth of the front bowl to draw a trio of glowing vessels collecting mist at a shrine.',
  find: {
    en: ['glowing bowls catching mist', 'fog gathering in luminous basins', 'shrine bowls collecting vapor', 'condensing mist into light'],
    zh: ['发光的碗收集雾气', '雾气汇入光碗', '灵雾凝聚', '神龛聚雾盆'],
  },
  events: ['ambient.dust'],
  kind: 'vapour',
  objects: ['bowls'],
  timing: 'loop',
  duration: 3,
  release: 0.7,
  extent: 2.28,
  extentMax: 2.95,
  center: [0, 0.86],
  elemental: true,
  params: {
    radius: { default: 0.88, min: 0.68, max: 1.05, about: 'Width of the front vessel from its centre to the lip.' },
    depth: { default: 0.72, min: 0.48, max: 0.86, about: 'Depth of the curved bowls relative to their radius.' },
    spacing: { default: 1.55, min: 1.36, max: 1.87, about: 'Sideways spacing of the two rear bowls in bowl radii.' },
    height: { default: 2.25, min: 1.4, max: 3.05, about: 'Height from which the mist is drawn into the central bowl.' },
    curl: { default: 0.22, min: 0.06, max: 0.34, about: 'Side-to-side bend of the descending vapour.' },
    width: { default: 0.94, min: 0.64, max: 1.24, about: 'Width of each mist column relative to its bowl.' },
    dew: { default: 9, min: 3, max: 19, about: 'Number of bright beads condensing per second above each bowl.' },
    pulse: { default: 0.18, min: 0.05, max: 0.34, about: 'How strongly the glowing pools swell as mist collects.' },
  },
  variants: {
    moonwell: { about: 'Tall silver-blue veils feed narrow pools at a moonlit shrine.', colors: ['#68ddff', '#3551ba', '#d2aaff'], params: { height: 3, width: 0.68, curl: 0.32 }, speed: 0.72 },
    offering: { about: 'Shallow gold dishes catch low banks of dense amber vapour.', colors: ['#ffbb47', '#ac3821', '#ffed85'], params: { depth: 0.5, height: 1.45, width: 1.2, dew: 16 } },
    stillwater: { about: 'Deep jade bowls collect a quiet veil without any droplets.', colors: ['#59efbf', '#12666e', '#a6ffac'], parts: { droplets: { off: true } }, params: { curl: 0.07, depth: 0.84, spacing: 1.8, pulse: 0.07 } },
  },
  build: makeBuilder(1),
  reduced: makeBuilder(0.2),
});
