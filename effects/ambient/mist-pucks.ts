import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { hoverPuck, puckMist } from '../../shapes/mist-pucks.ts';

type Controls = 'count' | 'radius' | 'thickness' | 'spacing' | 'glide' | 'bob' | 'mist' | 'curl';

// Back to front. The two side lanes stay clear of the central stack as it glides.
function build(fx: Fx<Controls>): void {
  const { count, radius, thickness, spacing, glide, bob, mist, curl } = fx.p as Record<Controls, number>;
  const lanes: Vec2[] = Math.round(count) === 3
    ? [[0, 0.81], [-0.89, -0.29], [0.89, -0.42]]
    : [[0, 1.14], [-1.05, 0.17], [1.05, -0.1], [0, -1.02]];
  if (Math.round(count) === 5) lanes.splice(2, 0, [0, 0.06]);
  const packed = lanes.length === 5;
  const k = Math.sqrt(fx.intensity);
  const motion = fx.reduced ? 0.2 : 1;
  const flat = fx.look.solid > 0;
  const start = fx.rand.next() * TAU;
  const close = { size: keys([0, 1], [0.16, 0.94], [0.64, 0]) };
  const dissipate = { size: keys([0, 1], [0.24, 0.95], [0.8, 0]) };

  for (let i = 0; i < lanes.length; i++) {
    const [x, y] = lanes[i]!;
    const phase = start + i * 2.4 + fx.rand.next() * 0.45;
    const angle = (u: number): number => u * TAU + phase;
    const r = k * radius * (0.98 - 0.12 * y + fx.rand.next() * 0.06) * (packed ? 0.75 : 1);
    // The middle row shares one sideways drift; its individual bobs stay out of phase.
    const drift = packed && Math.abs(y) < 0.2 ? start + 1.2 : phase;
    const dx = k * glide * motion * (packed ? 0.72 : 1);
    const dy = k * bob * motion;
    const slide = (a: number): number => k * x * spacing + dx * Math.sin(1.42 * Math.sin(a + drift - phase));
    const height = (a: number): number => k * y * spacing + dy * Math.cos(2 * a + phase);
    const pos = (u: number): Vec2 => [slide(angle(u)), height(angle(u))];
    // Vapour lags the turn so it spills out from the trailing side of the puck.
    fx.shape(puckMist, {
      name: 'mist', dur: fx.duration,
      pos: u => [slide(angle(u) - 1.1), height(angle(u) - 0.36) - r * 0.77],
      size: [r * mist * 2.52, r * mist * 0.98],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.24,
      alpha: flat ? 0.86 : 0.96, close: dissipate,
      p: { phase: fx.reduced ? phase : angle, curl },
    });
    fx.shape(disc, {
      name: 'reflection', dur: fx.duration,
      pos: u => [slide(angle(u) - 0.2), k * y * spacing - r * 0.76],
      size: [u => r * (1.43 - 0.2 * motion * Math.cos(2 * angle(u) + phase)), r * 0.25],
      color: 'primary', color2: 'accent', glow: 0.65, alpha: flat ? 0.66 : 0.58,
      p: { radius: 0.45, hole: -0.3, bloom: 0.5 }, close,
    });
    fx.shape(hoverPuck, {
      name: 'pucks', dur: fx.duration, pos, size: r,
      rot: u => 0.075 * motion * Math.cos(angle(u)),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.08,
      p: { depth: thickness, glint: u => 0.53 * motion * Math.cos(angle(u)) - 0.15 }, close,
    });
  }
  fx.sound('shield', { volume: 0.18, pitch: 0.72 });
}

export default defineEffect({
  id: 'ambient.mist-pucks',
  title: 'Floating pucks in mist',
  category: 'ambient',
  use: 'Place at the centre of a puzzle to show hovering pucks sliding over their own banks of mist.',
  find: {
    en: ['floating pucks shifting with mist', 'hovering discs with fog wakes', 'levitating puck formation', 'gliding disks in vapor'],
    zh: ['薄雾中漂移的悬浮圆盘', '浮空冰球', '圆盘雾气拖尾'],
  },
  events: ['weather.fog'],
  timing: 'loop', duration: 4, release: 0.65,
  extent: 2.65, extentMax: 3.85, elemental: true,
  kind: 'vapour', objects: ['pucks'],
  params: {
    count: { default: 3, min: 3, max: 5, about: 'Number of pucks in the formation.' },
    radius: { default: 0.62, min: 0.43, max: 0.73, about: 'Radius of each puck and its wake in units.' },
    thickness: { default: 0.19, min: 0.12, max: 0.29, about: 'Depth of the cylindrical side wall relative to the diameter.' },
    spacing: { default: 1.16, min: 1, max: 1.45, about: 'Distance between neighbouring lanes in units.' },
    glide: { default: 0.36, min: 0.1, max: 0.54, about: 'Sideways travel from the centre of each lane in units.' },
    bob: { default: 0.14, min: 0.04, max: 0.21, about: 'Vertical travel above and below the hover height in units.' },
    mist: { default: 1, min: 0.64, max: 1.35, about: 'Scale of the mist banks beneath the pucks.' },
    curl: { default: 0.22, min: 0.05, max: 0.38, about: 'Height of the rolling folds across each mist bank.' },
  },
  variants: {
    flotilla: { about: 'Five small discs weave through a wide formation.', params: { count: 5, radius: 0.46, spacing: 1.36, glide: 0.28 } },
    glacier: { about: 'Thick slabs ride slowly on deep banks of icy fog.', speed: 0.65, colors: ['#6bd4ef', '#27539a', '#d2f9ff'], params: { thickness: 0.28, mist: 1.32, glide: 0.16, bob: 0.07 } },
    skimmers: { about: 'Thin copper pucks dart from side to side with narrow wakes.', speed: 1.38, colors: ['#ffae50', '#9b3342', '#fff2ac'], params: { thickness: 0.12, glide: 0.53, mist: 0.7, bob: 0.05 } },
  },
  build,
  reduced: build,
});
