import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { wispMushroom, wispStar } from '../../shapes/mushroom-wisp.ts';

type Params = 'spread' | 'height' | 'capWidth' | 'spots' | 'radius' | 'travel' | 'tint' | 'heart' | 'trail';

const paint = (calm: boolean) => (fx: Fx<Params>): void => {
  const { spread, height, capWidth, spots, radius, travel, tint, heart, trail } = fx.p as Record<Params, number>;
  const phase = fx.rand.range(-0.32, 0.32);
  const power = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const close = { size: keys([0, 1], [0.18, 0.94], [0.67, 0]) };
  const angle = (u: number) => u * TAU + phase;
  const x = (u: number) => -travel * (calm ? 0.16 : 1) * Math.cos(angle(u));
  const y = (u: number) => height * (1.62 + (calm ? 0.04 : 0.31) * Math.sin(angle(u))
    + (calm ? 0 : 0.11) * Math.cos(angle(u) * 3));
  const pos = (u: number): [number, number] => [x(u), y(u)];
  const pulse = (u: number) => 1 + (calm ? 0.035 : 0.12) * Math.sin(3 * angle(u));

  if (flat) {
    fx.shape(ring, { name: 'aura', pos, size: u => radius * 0.66 * pulse(u), color: 'accent', color2: 'primary',
      p: { radius: 0.77, width: 0.19, bloom: 0 }, close });
  } else {
    fx.shape(glow, { name: 'aura', pos, size: u => radius * pulse(u), color: 'accent', color2: 'primary',
      p: { power: 1.65 }, glow: 0.68, alpha: 0.78, close });
  }

  // Taller centre cap stands behind two younger mushrooms rooted slightly nearer the viewer.
  const patch = [[-0.07, 1.02, 0.07, 0.06], [-1, 0.67, -0.03, -0.13], [0.95, 0.79, 0, 0.1]] as const;
  for (const [offset, size, foot, lean] of patch) {
    const cx = offset * spread;
    const sy = size * height;
    const cy = foot + 0.83 * sy;
    fx.shape(wispMushroom, { name: 'mushrooms', pos: [cx, cy], size: [size, sy],
      color: 'primary', color2: 'secondary', color3: 'accent', close,
      p: { lean: lean + fx.rand.range(-0.035, 0.035), breadth: capWidth, spots, tint: Math.min(1.65, tint * power),
        lampX: u => (x(u) - cx) / size, lampY: u => (y(u) - cy) / sy, reach: radius * 1.66 / size } });
  }

  // Sample past positions on the periodic path so the lights stay attached even in wind.
  const count = calm ? 2 : Math.min(10, Math.max(2, Math.round(trail * power)));
  fx.sound('hit', { volume: 0.09 });
  for (let i = count; i > 0; --i) {
    const s = i / count;
    const lag = 0.016 + (0.12 + 0.006 * count) * Math.sqrt(s);
    const arc = fx.rand.range(0.06, 0.17) * (calm ? 0.25 : 1);
    fx.shape(disc, { name: 'afterglow', pos: u => [x(u-lag), y(u-lag) + arc * Math.sin(i * 2.4 + angle(u))],
      size: heart * (0.49 - 0.23 * s) * (flat ? 1.35 : 1), color: i % 2 ? 'primary' : 'accent', color2: 'core',
      p: { radius: 0.45, hole: -0.28, bloom: 0 }, glow: 0.65, close: { size: keys([0, 1], [0.4, 0]) } });
  }
  fx.shape(wispStar, { name: 'wisp', pos, size: u => heart * pulse(u) * 1.65 * (flat ? 1.29 : 1.1), color: 'accent', color2: 'core',
    rot: u => calm ? 0 : 0.24 * Math.sin(2 * angle(u)), glow: 0.45, close });
};

export default defineEffect({
  id: 'aura.mushroom-wisp', title: 'Wisp lighting mushrooms', category: 'aura',
  use: 'Place at the foot of a mushroom patch to send a drifting light across its spotted caps and gills.',
  find: {
    en: ['moving light aura tinting mushrooms', 'wisp illuminating toadstools', 'forest fairy glow', 'mushroom patch light sweep'],
    zh: ['移动光晕给蘑菇染色', '精灵照亮蘑菇群', '森林萤光', '菌盖流光'],
  },
  events: ['ambient.fireflies'], kind: 'glow', objects: ['mushrooms'], elemental: true,
  timing: 'loop', duration: 4, release: 0.6, center: [0, 1.03], extent: 2.35, extentMax: 3.05,
  params: {
    spread: { default: 1.1, min: 0.84, max: 1.4, about: 'Distance from the tall cap to each of the younger mushrooms.' },
    height: { default: 1, min: 0.76, max: 1.23, about: 'Height of the patch and the path above it.' },
    capWidth: { default: 1, min: 0.74, max: 1.15, about: 'Breadth of each bell relative to its stalk.' },
    spots: { default: 1, min: 0.52, max: 1.38, about: 'Size of the pale freckles on each cap.' },
    radius: { default: 1, min: 0.65, max: 1.32, about: 'Spread of the halo and its pool of reflected colour.' },
    travel: { default: 1.21, min: 0.68, max: 1.54, about: 'How far the light wanders to either side of centre.' },
    tint: { default: 1.05, min: 0.38, max: 1.58, about: 'Strength of the colour cast onto nearby mushrooms.' },
    heart: { default: 0.32, min: 0.21, max: 0.46, about: 'Size of the star and the beads following it.' },
    trail: { default: 7, min: 3, max: 10, about: 'Number of beads along the last part of the flight.' },
  },
  variants: {
    moonlit: { about: 'A broad blue light lingers over a tall stand of silver fungi.', colors: ['#669eff', '#363578', '#9efffa'],
      speed: 0.72, params: { height: 1.2, radius: 1.3, travel: 0.88, heart: 0.4 } },
    firefly: { about: 'A tiny fast golden visitor skips over a low, widely spaced patch.', colors: ['#e57743', '#833857', '#ffe974'],
      speed: 1.45, params: { height: 0.8, spread: 1.35, travel: 1.45, radius: 0.74, heart: 0.23, trail: 4 } },
    fairyRing: { about: 'A bright mint trail washes over a close group of wide purple caps.', colors: ['#c762ff', '#49339e', '#73ffb4'],
      params: { capWidth: 1.14, spread: 0.93, spots: 1.32, tint: 1.5, trail: 10 } },
  },
  build: paint(false), reduced: paint(true),
});
