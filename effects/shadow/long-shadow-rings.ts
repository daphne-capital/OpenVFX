import { defineEffect, ease } from '../../core/index.ts';

const tau = Math.PI * 2;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'shadow.long-shadow-rings',
  title: 'Long shadow dissolving into rings',
  category: 'shadow',
  use: 'Play at a vanishing character’s feet to let their long cast shadow melt into ripples across the ground.',
  find: {
    en: ['long shadow softening into rings', 'cast shadow dissolves into ripples', 'stretching silhouette', 'shadow melts into water', 'vanishing shadow'],
    zh: ['长影渐化成涟漪', '人影消散', '影子化成圆环', '拉长的投影', '水面暗影'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.7,
  center: [2.75, 0.68], extent: 3.25, extentMax: 4.75,
  kind: 'rings', objects: [],
  params: {
    length: { default: 4.25, min: 3.2, max: 5.15, about: 'Length of the cast figure from heel to crown.' },
    breadth: { default: 1, min: 0.72, max: 1.32, about: 'Breadth of the shoulders, head and split stance.' },
    angle: { default: 0.32, min: 0.06, max: 0.62, about: 'Angle of the shadow across the ground in radians.' },
    melt: { default: 0.5, min: 0.32, max: 0.68, about: 'Seconds the silhouette holds before its edges flow into rings.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of concentric ripples released by the shadow.' },
    radius: { default: 1.86, min: 1.28, max: 2.32, about: 'Distance reached by the first ripple.' },
    depth: { default: 0.58, min: 0.38, max: 0.9, about: 'Depth of the elliptical wave fronts in the ground plane.' },
    width: { default: 0.12, min: 0.075, max: 0.19, about: 'Thickness of the dark lip beneath each ripple.' },
  },
  variants: {
    sundown: { about: 'A low evening shadow spreads slowly into two copper pools.', speed: 0.78, colors: ['#dc8051', '#452636', '#f5bb72'], params: { length: 5, angle: 0.14, count: 2, depth: 0.4, melt: 0.65 } },
    well: { about: 'A short broad silhouette sinks into tight blue circles.', colors: ['#4593b5', '#182345', '#a4ded4'], params: { length: 3.25, breadth: 1.26, depth: 0.89, count: 4, radius: 1.48 } },
    phantom: { about: 'A thin slanting apparition vanishes quickly in a fan of fine lilac ripples.', speed: 1.35, colors: ['#9582df', '#332747', '#efbaff'], params: { angle: 0.6, breadth: 0.74, melt: 0.33, width: 0.08, count: 5 } },
  },
  build(fx) {
    const { length, breadth, angle, melt, count, radius, depth, width } = fx.p as Record<'length' | 'breadth' | 'angle' | 'melt' | 'count' | 'radius' | 'depth' | 'width', number>;
    const lean = angle + fx.rand.range(-0.045, 0.045);
    const dx = Math.cos(lean), dy = Math.sin(lean);
    const k = Math.sqrt(fx.intensity);
    const b = breadth * k;
    const span = length * k;
    const life = melt + 0.52;
    const soft = fx.look.solid === 0;
    const phase = fx.rand.range(0, tau);
    const release = (u: number) => smooth((u * life - melt) / 0.52);
    const stretch = (u: number) => 0.83 + 0.17 * ease.outCubic(Math.min(1, u * life / melt));
    // Each strip is measured along the same receding axis. The heels wash
    // away first, pulling the last intact patch up under the first crest.
    const strips: [number, number, number, number, number, number][] = [
      [0, 0.52, -0.19, -0.075, 0.24, 0.35], [0.035, 0.52, 0.21, 0.075, 0.24, 0.35],
      [0.39, 0.815, 0, 0, 0.7, 0.32],
      [0.445, 0.79, -0.55, -0.23, 0.2, 0.32], [0.48, 0.79, 0.53, 0.23, 0.2, 0.32],
      [0.73, 0.9, 0, 0, 0.25, 0.1], [0.81, 1, 0, 0, 0.49, 0],
    ];
    for (let pass = 0; pass < 2; pass++) {
      const edge = pass === 0;
      const name = edge ? 'penumbra' : 'shadow';
      for (const [start, end, foot, tip, weight, base] of strips) {
        fx.ribbon({ name, space: 'ground', dur: life, segments: start === 0.81 ? 12 : 8,
          path: (s, u) => {
            const f = release(u);
            const x = (start + (end - start) * s) * (1 - f) + 0.85 * f;
            const y = b * ((foot + (tip - foot) * s) * (1 - f) + 0.055 * Math.sin(19 * x + phase + u * 6) * f);
            const along = span * x * stretch(u);
            return [dx * along - dy * y, dy * along + dx * y];
          },
          taper: s => base + (1 - base) * Math.sqrt(Math.max(0, 4 * s * (1 - s))) * (start === 0.39 ? 0.7 + 0.62 * s : 1),
          width: u => b * (weight + (edge ? (soft ? 0.19 : 0.085) + release(u) * 0.24 : 0)) * (1 - release(u)) * (0.72 + 0.28 * smooth(u * 8)),
          color: edge ? ['secondary', 'primary', 'accent'] : fx.recoloured(name) ? 'secondary' : 'dark',
          alpha: soft ? u => (edge ? 0.72 : 0.96) * (1 - release(u) ** 2) : 1, glow: 0,
        });
      }
    }
    const n = Math.round(count);
    const cx = span * 0.855 * dx, cy = span * 0.855 * dy;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1);
      const at = melt - 0.095 + 0.38 * q;
      const dur = 1.61 - at - 0.065 * (1 - q);
      const reach = radius * k * (1 - 0.46 * q);
      const yaw = phase + i * 2.4;
      for (let j = 0; j < 4; j++) {
        const full = j < 2;
        const a = full ? yaw : yaw + (j - 2) * Math.PI;
        const sweep = full ? tau : 1.32 - q * 0.32;
        fx.ribbon({ name: j === 0 ? 'troughs' : full ? 'ripples' : 'crests', space: 'ground', at, dur,
          segments: full ? Math.round(30 - 10 * q) : 6,
          path: (s, u) => {
            const t = a + s * sweep + (full ? 0 : u * 0.52);
            const bend = 1 + (0.045 * Math.sin(3 * t + phase + 2 * u) + 0.024 * Math.sin(5 * t - yaw)) * (1 - u);
            const r = (0.16 * k + (reach - 0.16 * k) * (1 - (1 - u) ** 2)) * bend + (j === 0 ? 0 : j === 1 ? 0.26 : 0.75) * width * k;
            return [cx + r * Math.cos(t), cy + r * depth * Math.sin(t)];
          },
          tail: u => full ? 0.48 * smooth((u - 0.55) / 0.43) : 0,
          head: u => full ? 1 - 0.52 * smooth((u - 0.55) / 0.43) : 1,
          taper: s => full ? 1 : Math.sin(Math.PI * s),
          width: u => width * k * (j === 0 ? 1.55 : j === 1 ? 0.83 : 0.85) * smooth(u * 6) * (1 - smooth((u - 0.47) / 0.51)),
          color: j === 0 ? 'secondary' : j === 1 ? (i % 2 ? 'accent' : 'primary') : 'accent',
          alpha: soft ? u => (1 - u * u) * (j === 1 ? 0.82 : 1) : 1, glow: full ? 0 : 0.24,
        });
      }
    }
    fx.sound('hit', { at: melt, volume: 0.18 });
  },
});
