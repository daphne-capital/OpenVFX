import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { fireflyRadiance, lanternBug } from '../../shapes/shadow-fireflies.ts';

function swarm(fx: Fx, calm: boolean) {
  const { count, radius, reach, wander, wings, bloom, spacing } = fx.p as Record<'count' | 'radius' | 'reach' | 'wander' | 'wings' | 'bloom' | 'spacing', number>;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(count);
  const close = { size: keys([0, 1], [0.65, 0], [1, 0]) };
  const bugs = Array.from({ length: n }, (_, i) => {
    const phase = fx.rand.angle();
    const lane = (i - (n - 1) / 2) * spacing;
    const high = i % 2 === 0 ? -0.28 : 0.36;
    const size = radius * (i === Math.floor(n / 2) ? 1.12 : fx.rand.range(0.94, 1.04));
    const drift = wander * (calm ? 0.15 : 1);
    const wave = (u: number) => Math.sin(TAU * u + phase);
    const x = (u: number) => lane + drift * wave(u);
    const y = (u: number) => 0.77 + high + drift * Math.cos(TAU * 2 * u + phase);
    const pulse = (u: number) => 0.76 + (calm ? 0.06 : 0.23) * Math.sin(TAU * 2 * u + phase);
    const beat = (u: number) => wings * (0.79 + (calm ? 0.04 : 0.23) * Math.sin(TAU * 10 * u + phase));
    const length = (u: number) => reach * (0.92 + 0.13 * y(u));
    return { size, wave, x, y, pulse, beat, length };
  });

  for (const { x, y, length, pulse, size } of bugs) {
    fx.shape(fireflyRadiance, {
      name: 'pools', close, space: 'ground',
      pos: u => [k * (x(u) + 0.12), k * (y(u) - size - length(u) * 0.68)],
      size: [k * spacing * 0.64, u => k * length(u) * 1.29],
      color: 'primary', color2: 'secondary', glow: 0.18,
      p: { power: u => 0.36 + 0.5 * pulse(u), pool: 1 },
    });
  }
  for (const { x, y, length, size, beat } of bugs) {
    fx.shape(lanternBug, {
      name: 'shadows', close, space: 'ground',
      pos: u => [k * (x(u) + 0.12), k * (y(u) - size - length(u) * 0.68)],
      size: [k * size * 0.92, u => k * length(u)], glow: 0,
      color: fx.recoloured('shadows') ? 'secondary' : 'dark', color2: 'secondary',
      p: { cast: 1, slope: 0.25, beat },
    });
  }
  for (const { x, y, size, pulse, wave, beat } of bugs) {
    fx.shape(fireflyRadiance, {
      name: 'glow', close,
      pos: u => [k * x(u), k * (y(u) - size * 0.32)],
      size: u => k * size * bloom * (0.56 + 0.6 * pulse(u)),
      color: 'primary', color2: 'accent', glow: 0.78,
      p: { power: pulse },
    });
    fx.shape(lanternBug, {
      name: 'insects', close, size: k * size * 1.15,
      pos: u => [k * x(u), k * y(u)], rot: u => wave(u) * (calm ? 0.03 : 0.24),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { beat, shine: pulse },
    });
  }
  fx.sound('sparkle', { volume: 0.18, pitch: 1.5 });
}

export default defineEffect({
  id: 'shadow.fireflies',
  title: 'Fireflies casting long shadows',
  category: 'shadow',
  use: 'Place over a moonlit path to show hovering fireflies casting long winged shadows.',
  find: {
    en: ['glowing insects casting long shadows', 'firefly swarm', 'lightning bugs', 'flickering wing shadows'],
    zh: ['萤火虫群', '发光昆虫投下长长的影子', '飞虫光影'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 3,
  release: 0.55,
  extent: 2.4,
  extentMax: 3.65,
  kind: 'shadow',
  objects: ['insects'],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'How many fireflies hover together.' },
    radius: { default: 0.64, min: 0.46, max: 0.76, about: 'Size of each insect and its silhouette.' },
    reach: { default: 1.42, min: 0.92, max: 1.88, about: 'Length of the shadows below the wings.' },
    wander: { default: 0.27, min: 0.08, max: 0.41, about: 'Distance each bug travels across its lane.' },
    wings: { default: 1, min: 0.56, max: 1.19, about: 'Spread of the beating wings.' },
    bloom: { default: 1.48, min: 1.03, max: 1.87, about: 'Radius of the light around each tail.' },
    spacing: { default: 1.32, min: 1.05, max: 1.57, about: 'Distance between flight paths.' },
  },
  variants: {
    amberPair: {
      about: 'Two large amber bugs hover close together in a sheltered clearing.',
      colors: ['#ffb831', '#61264c', '#fff99a'], params: { count: 2, radius: 0.7, wander: 0.12, bloom: 1.84 },
    },
    moonDance: {
      about: 'A restless group of blue fireflies casts short shadows under a high moon.',
      colors: ['#64e4ff', '#34308d', '#fbfffe'], params: { count: 4, reach: 0.96, radius: 0.46, wander: 0.4 },
    },
    twilight: {
      about: 'Long violet shadows stretch beneath slowly flashing rose lanterns.',
      colors: ['#ff669d', '#49217b', '#ffe7bb'], speed: 0.65, params: { reach: 1.87, wings: 0.64, spacing: 1.54 },
    },
  },
  build: fx => swarm(fx, false),
  reduced: fx => swarm(fx, true),
});
