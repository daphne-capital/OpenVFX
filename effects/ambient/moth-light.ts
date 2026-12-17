import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { lampMoth, mothGleam, mothLamp } from '../../shapes/moth-light.ts';

type Param = 'count' | 'radius' | 'wingSize' | 'flutter' | 'lampSize' | 'flicker' | 'grassHeight' | 'rays';

const dip = keys([0, 0], [0.09, 0], [0.13, 0.87], [0.16, 0], [0.21, 0.55], [0.24, 0],
  [0.48, 0], [0.54, 1], [0.59, 0.87], [0.62, 0], [0.83, 0], [0.88, 0.51], [0.93, 0], [1, 0]);

function draw(fx: Fx<Param>, calm: boolean) {
  const { count, radius, lampSize, wingSize, flutter, flicker, grassHeight, rays } = fx.p;
  const offset = fx.rand.next() * 0.08;
  const level = (u: number) => calm ? 0.9 + 0.05 * Math.sin(TAU * u) : 1 - flicker * dip((u + offset) % 1);
  const close = { size: keys([0, 1], [0.15, 0.84], [0.6, 0]) };
  const soft = fx.look.edge > 0.2;
  const reach = rays * (lampSize + 0.78);
  fx.shape(mothGleam, {
    name: 'rays', size: reach, color: 'primary', color2: 'accent', glow: soft ? 0.74 : 0,
    p: { level }, close,
  });
  fx.shape(mothLamp, {
    name: 'lamp', size: lampSize, color: 'primary', color2: 'secondary', color3: 'core',
    p: { level }, close, glow: soft ? 0.23 : 0,
  });
  fx.light({
    name: 'lamp', radius: reach * 1.4, color: 'primary',
    intensity: (u) => level(u) * fx.intensity, close: { alpha: close.size },
  });

  // Separate orbital lanes and slower, looping excursions toward the glass.
  const total = Math.max(1, Math.round(count * Math.sqrt(fx.intensity)));
  for (let i = 0; i < total; i++) {
    const a = TAU * (i + fx.rand.next() * 0.36) / total;
    const phase = TAU * fx.rand.next();
    const dir = i % 3 === 0 ? -1 : 1;
    const scale = wingSize * (0.9 + 0.23 * fx.rand.next());
    const angle = (t: number) => a + (calm ? 0.08 * Math.sin(t) : dir * t + 0.19 * Math.sin(3 * t + phase));
    const beats = 13 + i % 5;
    fx.shape(lampMoth, {
      name: 'moths', size: scale,
      pos: (u) => {
        const t = u * TAU;
        const orbit = angle(t);
        const swing = calm ? 0.03 : 0.22;
        const r = radius * (0.83 + swing * Math.sin(2 * t + phase) + 0.065 * Math.cos(phase));
        return [r * Math.cos(orbit), 0.88 * r * Math.sin(orbit) + swing * 0.41 * Math.sin(t * 6 + phase)];
      },
      rot: (u) => angle(u * TAU) + (dir < 0 ? Math.PI : 0) + (calm ? 0 : 0.37 * Math.cos(TAU * u * 4 + phase)),
      color: i % 3 === 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      p: { spread: (u) => 0.98 - flutter * (calm ? 0.07 : 0.24) * (1 + Math.cos(TAU * u * (calm ? 1 : beats) + phase)) },
      close: { size: keys([0, 1], [0.36, 0]) },
    });
  }

  // Each tuft shares a root, with longer blades at the sides of the pool.
  for (let i = -7; i <= 7; i++) {
    const x = 0.205 * i + 0.085 * (fx.rand.next() - 0.5);
    const y = -1.59 + 0.1 * fx.rand.next();
    const height = grassHeight * (i % 2 === 0 ? 1 : 0.47 + 0.32 * fx.rand.next());
    const wave = fx.rand.next() * TAU;
    for (let j = -1; j <= 1; j++) {
      const length = height * (0.51 + 0.39 * fx.rand.next() + 0.054 * Math.abs(i) - 0.14 * Math.abs(j));
      const lean = 0.26 * j + (fx.rand.next() - 0.5) * 0.19;
      fx.ribbon({
        name: 'grass', segments: 6, width: (u) => 0.136 * (0.72 + 0.28 * level(u)),
        path: (s, u) => [x + s * s * (lean + (calm ? 0.013 : 0.064) * Math.sin(TAU * u + wave)), y + s * length],
        taper: (s) => 1 - s * s, color: ['secondary', 'primary', 'accent'],
        close: { size: keys([0, 1], [0.52, 0]), alpha: keys([0, 1], [0.33, 1], [0.52, 0]) },
      });
    }
  }
  fx.sound('charge', { loop: true, volume: 0.09, pitch: 0.62 });
  fx.sound('pop', { when: 'stop', volume: 0.16, pitch: 0.9 });
}

export default defineEffect({
  id: 'ambient.moth-light',
  category: 'ambient',
  title: 'Moths around a flickering square light',
  use: 'Place the square lamp at the centre of a fluttering swarm on a summer night.',
  find: {
    en: ['flickering light square with moths', 'moths around a lamp', 'insects circling a light', 'flickering light over grass'],
    zh: ['飞蛾扑灯', '闪烁的方灯', '灯下飞虫', '草地上的灯光'],
  },
  events: [],
  timing: 'loop',
  duration: 4,
  release: 0.55,
  extent: 1.94,
  extentMax: 2.65,
  kind: 'glow',
  objects: ['grass'],
  elemental: true,
  params: {
    count: { default: 7, min: 3, max: 13, about: 'Number of moths around the lamp at normal intensity.' },
    radius: { default: 1.37, min: 1.08, max: 1.9, about: 'Outer radius of the looping flight paths.' },
    wingSize: { default: 0.31, min: 0.2, max: 0.38, about: 'Half the span of an open pair of wings.' },
    flutter: { default: 0.81, min: 0.15, max: 1, about: 'How far the wings fold on each beat.' },
    lampSize: { default: 0.62, min: 0.4, max: 0.83, about: 'Half the width of the glass and bezel.' },
    flicker: { default: 0.83, min: 0, max: 1, about: 'Depth of each flicker, with 0 for a steady light.' },
    grassHeight: { default: 0.49, min: 0.24, max: 0.98, about: 'Height of the clumps of grass below the lamp.' },
    rays: { default: 1, min: 0.86, max: 1.4, about: 'Length of the glints extending beyond the glass.' },
  },
  variants: {
    meadow: {
      about: 'A golden flickering light above tall meadow grass on a warm evening.',
      colors: ['#ffc755', '#a64614', '#fff5be'],
      parts: { grass: { colors: ['#89bf38', '#13543b', '#edff86'] }, moths: { off: true } },
      params: { lampSize: 0.49, grassHeight: 0.95, flicker: 1, rays: 1.32 },
    },
    moonlight: {
      about: 'A handful of large pale moths circle a cool porch light.',
      colors: ['#95cfff', '#4b529d', '#d3fff8'], speed: 0.72,
      params: { count: 4, wingSize: 0.37, flicker: 0.34 }, parts: { grass: { off: true } },
    },
    swarm: {
      about: 'A dense crowd of small moths gathers around a violet insect trap.',
      colors: ['#bd86ff', '#532393', '#ffbeec'],
      params: { count: 13, wingSize: 0.21, lampSize: 0.47, radius: 1.21 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
