import { defineEffect, keys } from '../../core/index.ts';
import { faintGlimmer } from '../../shapes/faint-glimmer.ts';

const turn = Math.PI * 2;

export default defineEffect({
  id: 'ambient.faint-glimmers',
  title: 'Faint glimmers',
  category: 'ambient',
  use: 'Place at the middle of a quiet patch of air or water to keep tiny glints breathing in and out of view.',
  find: {
    en: ['faint glimmers looping slowly', 'quiet twinkling lights', 'subtle idle sparkles', 'slow scattered glints'],
    zh: ['缓慢循环的微光', '若隐若现的星芒', '轻柔闪烁的光点'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 6,
  release: 0.8,
  extent: 2.14,
  extentMax: 3.15,
  elemental: true,
  kind: 'glow',
  objects: [],
  params: {
    count: { default: 12, min: 8, max: 15, about: 'Number of glimmers scattered across the patch.' },
    radius: { default: 1.52, min: 0.95, max: 2.1, about: 'Horizontal reach of the scattered lights.' },
    height: { default: 0.75, min: 0.28, max: 1, about: 'Height of the patch relative to its width.' },
    size: { default: 0.53, min: 0.36, max: 0.65, about: 'Size of the brightest glints at their peak.' },
    rays: { default: 0.72, min: 0.25, max: 1, about: 'Length of the four fine points on each glint.' },
    linger: { default: 1.6, min: 0.7, max: 3.2, about: 'Sharpness of the pulse; higher values shorten the bright portion.' },
    drift: { default: 0.085, min: 0.02, max: 0.21, about: 'Width of each glimmer’s slow wandering path.' },
  },
  variants: {
    stillWater: { about: 'A low, wide band of lingering glints for a quiet pool.', params: { height: 0.28, radius: 2, linger: 0.8, drift: 0.04 }, colors: ['#52adcc', '#408aaa', '#90f4df'] },
    fireflies: { about: 'Round amber lights meander in a tall patch of dusk.', params: { height: 1, rays: 0.34, drift: 0.21, size: 0.62, count: 11, linger: 0.9 }, colors: ['#e09927', '#bf6837', '#96ac36'] },
    starDust: { about: 'A dense, cool veil of pointed stars for a magical backdrop.', params: { count: 15, size: 0.49, rays: 1, linger: 1.9 }, colors: ['#8760d2', '#6765cb', '#d261a1'], speed: 0.75 },
  },
  build(fx) {
    const { count, radius, height, size, rays, linger, drift } = fx.p;
    const n = Math.max(3, Math.round(count * Math.sqrt(fx.intensity)));
    const flat = fx.look.solid > 0;
    const close = { size: keys([0, 1], [0.32, 0.68], [0.69, 0], [1, 0]) };
    const offset = fx.rand.range(0, 1) * turn;
    for (let i = 0; i < n; i++) {
      const group = i % 3;
      const angle = offset + i * 2.39996 + (fx.rand.range(0, 1) - 0.5) * 0.36;
      const r = radius * Math.sqrt((i + 0.5) / n);
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle) * height;
      const phase = (i * 0.231 + fx.rand.range(-0.12, 0.12)) * turn;
      const color = (['primary', 'secondary', 'accent'] as const)[group]!;
      const span = size * fx.rand.range(0.91, 1.09) * (flat ? 1.19 : 1);
      const pulse = (u: number) => Math.pow(0.5 + 0.5 * Math.cos(turn * u * (i % 4 === 0 ? 2 : 1) + phase), linger);
      fx.shape(faintGlimmer, {
        name: ['glints', 'dust', 'twinkles'][group], dur: 6,
        pos: u => [x + drift * Math.cos(turn * u + phase), y + drift * 0.6 * Math.sin(turn * u + angle)],
        size: u => span * (0.38 + 0.62 * pulse(u)),
        rot: u => 0.17 * Math.sin(turn * u + phase) + group * 0.18,
        color, color2: 'core', color3: color,
        alpha: u => (flat ? 0.48 : 0.14) + (flat ? 0.52 : 0.55) * pulse(u), glow: 0.62,
        p: { rays: u => rays * (0.19 + 0.81 * pulse(u)), bloom: 0.62 }, close,
      });
    }
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.09 });
  },
});
