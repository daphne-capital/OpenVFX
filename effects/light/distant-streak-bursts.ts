import { defineEffect, ease, keys } from '../../core/index.ts';

const sites = [[-0.36, 0.52, 1], [1.91, -0.34, 0.75], [-2, -0.51, 0.78],
  [1.17, 0.95, 0.62], [0.39, -0.91, 0.93], [-1.71, 0.98, 0.6], [2.08, 0.62, 0.52]];

export default defineEffect({
  id: 'light.distant-streak-bursts',
  title: 'Distant bursts of light streaks',
  category: 'light',
  use: 'Place above a far skyline to show a volley of small flashes throwing out bright, needle-like trails.',
  find: {
    en: ['distant bursts light streaks', 'faraway flashes on the horizon', 'distant sky barrage', 'small bursts of light trails', 'far off starbursts'],
    zh: ['远处光束爆发', '远方天际闪光', '远景放射光迹', '夜空中接连闪耀的光芒'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.28,
  extent: 3.4,
  extentMax: 4.65,
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of separate flashes across the sky.' },
    spread: { default: 1, min: 0.68, max: 1.32, about: 'Spacing between the burst centres.' },
    rays: { default: 10, min: 6, max: 14, about: 'Number of streaks radiating from each flash.' },
    reach: { default: 1.32, min: 0.82, max: 1.65, about: 'How far the longest streaks travel.' },
    width: { default: 0.21, min: 0.13, max: 0.26, about: 'Thickness of each streak at its bright tip.' },
    cadence: { default: 0.42, min: 0.26, max: 0.62, about: 'Seconds from the first ignition to the last.' },
    flare: { default: 0.95, min: 0.5, max: 1.16, about: 'Length of the horizontal glint at each ignition.' },
  },
  variants: {
    horizon: { about: 'A wide band of tiny amber bursts for action well behind the player.', colors: ['#ffbb59', '#e35233', '#fff4bc'], params: { count: 7, spread: 1.28, reach: 1.05, rays: 8, width: 0.2 } },
    salvo: { about: 'Three tightly grouped blue-white flashes break almost together.', colors: ['#68eaff', '#4e78f8', '#b2fff4'], params: { count: 3, spread: 0.72, cadence: 0.26, reach: 1.5, rays: 14 } },
    silent: { about: 'Slow violet pinpricks with long glints for a quiet night sky.', colors: ['#c69cff', '#794eff', '#ffb4f2'], speed: 0.7, volume: 0, params: { cadence: 0.54, rays: 6, flare: 1.16, width: 0.23 } },
  },
  reduced(fx) {
    const { count, spread, flare, width, reach } = fx.p;
    for (let i = 0; i < Math.round(count); i++) {
      const [x, y, depth] = sites[i] as [number, number, number];
      for (let j = 0; j < 3; j++) {
        const a = j * Math.PI / 3;
        const r = depth * (j === 0 ? flare * 1.48 : reach * 0.48);
        fx.ribbon({
          segments: 8,
          name: j === 0 ? 'glints' : j === 1 ? 'needles' : 'streaks',
          at: i * 0.04, dur: 0.86, glow: 0.6,
          width: keys([0, 0], [0.32, 2 * width * depth * Math.sqrt(fx.intensity)], [1, 0]),
          color: ['secondary', j === 1 ? 'accent' : 'primary', 'core', 'primary', 'secondary'],
          taper: s => 1 - Math.abs(2 * s - 1),
          path: s => [x * spread + r * Math.cos(a) * (2 * s - 1), y * spread + r * Math.sin(a) * (2 * s - 1)],
        });
      }
    }
    fx.sound('hit', { volume: 0.22, pitch: 0.68 });
  },
  build(fx) {
    const { count, spread, rays, reach, width, cadence, flare } = fx.p;
    const n = Math.round(count);
    const power = Math.sqrt(fx.intensity);
    const weight = width * (1 + 0.13 * fx.look.solid) * power;
    // Interleave the near and far points so the eye never follows a straight sweep.
    for (let i = 0; i < n; i++) {
      const [sx, sy, depth] = sites[i] as [number, number, number];
      const x = (sx + fx.rand.range(-0.1, 0.1)) * spread;
      const y = (sy + fx.rand.range(-0.16, 0.16)) * spread;
      const at = cadence * i / (n - 1);
      const phase = fx.rand.range(0, Math.PI);
      const radius = depth * reach;
      const w = weight * Math.sqrt(depth);
      const spokes = Math.max(4, Math.round(rays * power * (0.6 + 0.4 * depth)));

      for (let j = 0; j < spokes; j++) {
        const angle = phase + (j + fx.rand.range(-0.29, 0.29)) * Math.PI * 2 / spokes;
        const bright = (i + j) % 3 === 0;
        const distance = radius * (bright ? fx.rand.range(0.87, 1.06) : fx.rand.range(0.44, 0.86));
        const dx = Math.cos(angle) * distance;
        const dy = Math.sin(angle) * distance;
        const thickness = w * fx.rand.range(0.72, 1.18);
        const start = at + fx.rand.range(0.01, 0.065);
        const dur = bright ? fx.rand.range(0.48, 0.56) : fx.rand.range(0.32, 0.48);
        fx.ribbon({
          segments: 5,
          name: bright ? 'needles' : 'streaks', at: start, dur,
          color: bright ? ['secondary', 'accent', 'accent', 'core'] : j % 2 === 0 ? ['primary', 'secondary', 'secondary', 'core'] : ['secondary', 'primary', 'primary', 'core'],
          glow: 0.78, width: keys([0, 0], [0.15, thickness], [0.57, thickness * 0.9], [1, 0]),
          taper: s => Math.pow(s, 0.48) * Math.min(1, (1 - s) * 7),
          path: (s, u) => {
            const head = ease.outCubic(u);
            const tail = head * u * u;
            const d = tail + (head - tail) * s;
            return [x + dx * d, y + dy * d];
          },
        });
      }
      // A coloured lens-shaped bloom under the white glint, anchored at ignition.
      fx.ribbon({
        name: 'bloom', segments: 8, at, dur: 0.49, glow: 0.56,
        color: ['primary', 'secondary', 'secondary', 'accent', 'primary'],
        width: keys([0, 0], [0.16, 3.5 * w], [0.5, 2.1 * w], [1, 0]),
        taper: s => Math.pow(1 - Math.abs(2 * s - 1), 1.5),
        path: (s, u) => [x + (2 * s - 1) * flare * depth * (1.75 - u), y],
      });
      // A short cross glint stays at the source while the rays detach.
      for (let axis = 0; axis < 2; axis++) {
        const length = flare * depth * (axis ? 0.38 : 1);
        fx.ribbon({
          segments: 4,
          name: 'glints', at, dur: 0.43, glow: 0.88,
          color: ['accent', 'core', 'accent'],
          taper: s => Math.pow(1 - Math.abs(s * 2 - 1), 2),
          width: keys([0, w * 0.4], [0.14, w * 1.85], [0.4, w * 0.9], [1, 0]),
          path: (s, u) => {
            const d = (s * 2 - 1) * length * (1 - u * u);
            return axis ? [x, y + d] : [x + d, y];
          },
        });
      }
    }
    fx.sound('hit', { volume: 0.22, pitch: 0.68 });
  },
});
