import { defineEffect } from '../../core/index.ts';
import { silkLock } from '../../shapes/silk-fluff.ts';

export default defineEffect({
  id: 'ambient.silk-fluff',
  title: 'Bobbing white silk fluff',
  category: 'ambient',
  use: 'Place in a pocket of still air where loose tufts of silk bob and turn on a gentle draft.',
  find: {
    en: ['bobbing white silk fluff', 'floating silk tufts', 'downy white fibres', 'silkworm floss', 'airborne cotton lint'],
    zh: ['上下浮动的白色丝絮', '飘浮的蚕丝', '轻柔的绒毛', '空中飞絮', '棉絮飘动'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 6,
  release: 0.7,
  extent: 2.45,
  extentMax: 3.5,
  kind: 'motes',
  objects: [],
  params: {
    count: { default: 11, min: 5, max: 15, about: 'Number of separate tufts suspended in the air.' },
    radius: { default: 1.72, min: 1.15, max: 2.38, about: 'Radius of the pocket of air holding the silk.' },
    size: { default: 0.58, min: 0.36, max: 0.81, about: 'Half length of a foreground lock before its tips taper.' },
    bob: { default: 0.32, min: 0.08, max: 0.55, about: 'Vertical travel to either side of the resting height.' },
    sway: { default: 0.26, min: 0.06, max: 0.49, about: 'Sideways travel as the draft turns.' },
    fan: { default: 0.37, min: 0.19, max: 0.55, about: 'How widely the fine ends of each tuft spread apart.' },
    roll: { default: 0.54, min: 0.12, max: 1.18, about: 'Rocking angle in radians as the silk changes direction.' },
  },
  variants: {
    gossamer: { about: 'A few long, fine wisps rock almost imperceptibly in still air.',
      speed: 0.62, params: { count: 5, size: 0.76, fan: 0.2, bob: 0.14, roll: 0.18 } },
    cottonwood: { about: 'Many small, full tufts tumble through a gust of spring air.',
      params: { count: 15, size: 0.42, fan: 0.55, sway: 0.46, bob: 0.51, roll: 1.12 }, speed: 1.24 },
    roseSilk: { about: 'A tight cluster of blush silk catches a pearly sheen along the folds.',
      colors: ['#f8bccd', '#ab709e', '#fff3ee'], params: { radius: 1.19, size: 0.72, count: 8, fan: 0.45 } },
  },
  build(fx) {
    const { count, radius, size, bob, sway, fan, roll } = fx.p as Record<
      'count' | 'radius' | 'size' | 'bob' | 'sway' | 'fan' | 'roll', number>;
    const turn = 2 * Math.PI;
    const motion = fx.reduced ? 0.18 : 1;
    const n = Math.min(16, Math.max(3, Math.round(count * Math.sqrt(fx.intensity))));
    const angle = fx.rand.range(0, turn);
    // Scatter on a spiral from the far rim to the nearest, largest lock.
    for (let i = 0; i < n; i++) {
      const depth = i / (n - 1);
      const name = depth < 0.36 ? 'flecks' : depth < 0.72 ? 'wisps' : 'tufts';
      const a = angle + i * 2.4 + fx.rand.range(-0.18, 0.18);
      const r = radius * Math.sqrt((n - i - 0.55) / n) * fx.rand.range(0.93, 1.05);
      const x = r * Math.cos(a), y = r * Math.sin(a);
      const phase = fx.rand.range(0, turn);
      const tilt = fx.rand.range(-1.25, 1.25) + (i % 2) * Math.PI;
      const length = size * (0.48 + 0.62 * depth) * fx.rand.range(0.88, 1.1);
      const bend = fx.rand.range(-0.15, 0.15);
      const wave = (u: number) => turn * u + phase;
      const close = { size: (v: number) => Math.max(0, 1 - v * (1.2 + 0.55 * (1 - depth))) ** 2 };
      fx.shape(silkLock, {
        name, dur: fx.duration, close,
        pos: u => [x + motion * sway * Math.sin(wave(u)),
          y + motion * bob * (0.8 * Math.sin(2 * wave(u) + a) + 0.2 * Math.cos(wave(u)))],
        rot: u => tilt + roll * motion * Math.sin(wave(u) + 0.65),
        size: u => 1.32 * length * (1 + 0.07 * motion * Math.cos(wave(u) * 2)),
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.04,
        p: { seed: phase, fan, bend, twist: u => 0.11 * motion * Math.sin(wave(u) * 2 - 0.4),
          tint: fx.recoloured(name) ? 0.1 : 0.58 },
      });
    }
    fx.sound('wind', { loop: true, volume: 0.085 });
  },
});
