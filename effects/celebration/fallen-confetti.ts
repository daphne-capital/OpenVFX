import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'celebration.fallen-confetti',
  title: 'Fallen confetti',
  category: 'celebration',
  use: 'Play at the centre of the victory floor after the shower ends, so settled paper catches a few glints and fades in place.',
  find: {
    en: ['fallen confetti twinkles then fades', 'settled confetti', 'sparkling paper on the floor', 'foil confetti fading in place'],
    zh: ['落地彩纸闪烁后淡出', '地上的彩纸屑', '静止的彩带闪光'],
  },
  events: ['victory'],
  timing: 'once', duration: 2, extent: 2.15, extentMax: 3.05,
  kind: 'glints', objects: [],
  params: {
    count: { default: 34, min: 18, max: 50, about: 'Number of pieces scattered over the floor.' },
    radius: { default: 1.78, min: 1.25, max: 2.5, about: 'Half the width of the scatter.' },
    depth: { default: 0.64, min: 0.36, max: 0.92, about: 'Depth of the patch relative to its width.' },
    size: { default: 0.15, min: 0.1, max: 0.21, about: 'Typical length of a square paper cut.' },
    curl: { default: 0.36, min: 0.08, max: 0.72, about: 'Bend in each long foil strip.' },
    glints: { default: 9, min: 4, max: 14, about: 'How many pieces catch the light in succession.' },
    shine: { default: 0.32, min: 0.18, max: 0.41, about: 'Length of a ray at the peak of a twinkle.' },
    hold: { default: 0.56, min: 0.36, max: 0.7, about: 'Fraction of the play before the first scraps fade.' },
  },
  variants: {
    gilt: { about: 'A compact scatter of oversized gold foil for a podium.', colors: ['#ffb830', '#dc6515', '#ffe56a'], params: { radius: 1.34, count: 23, size: 0.2, shine: 0.31 } },
    parade: { about: 'A wide carpet of multicoloured curled streamers for a parade route.', colors: ['#ff4477', '#46caf1', '#ffdc37'], params: { radius: 2.35, depth: 0.42, curl: 0.69, count: 49, glints: 13 } },
    snowPaper: { about: 'A sparse scattering of cool paper with a few quiet glints for a winter finale.', colors: ['#b8eaff', '#7591ea', '#80f5dc'], params: { count: 19, size: 0.13, depth: 0.87, glints: 4, hold: 0.42 }, speed: 0.78 },
  },
  build(fx) {
    const { count, radius, depth, size, curl, glints, shine, hold } = fx.p as Record<
      'count' | 'radius' | 'depth' | 'size' | 'curl' | 'glints' | 'shine' | 'hold', number>;
    const n = Math.max(4, Math.round(count * fx.intensity));
    const catches = Math.min(n, Math.max(2, Math.round(glints * (fx.reduced ? 0.5 : 1))));
    const phase = fx.rand.range(0, Math.PI * 2);
    const palette = ['primary', 'accent', 'secondary'] as const;
    const flat = fx.look.solid > 0;
    const spots: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      // A loose spiral keeps neighbouring pieces apart without making rows.
      const a = phase + i * 2.39996 + fx.rand.range(-0.18, 0.18);
      const r = radius * Math.sqrt((i + fx.rand.next()) / n);
      const x = r * Math.cos(a), y = r * Math.sin(a) * depth;
      const turn = fx.rand.range(0, Math.PI * 2), dx = Math.cos(turn), dy = Math.sin(turn);
      const foil = i % 4 === 0;
      const length = size * fx.rand.range(0.82, 1.29) * (foil ? 2.35 : 1.23);
      const breadth = size * fx.rand.range(0.67, 1.06) * (foil ? 0.72 : 1);
      const bend = length * (foil ? curl : 0.035) * fx.rand.range(-0.55, 0.55);
      const hue = palette[i % 3]!;
      const shade = palette[(i + 1) % 3]!;
      // Leave a quiet beat after the reflections, before the pieces disappear.
      const fadeAt = hold + (0.12 + 0.48 * fx.rand.next()) * (0.83 - hold);
      const end = fx.rand.range(0.86, 0.98);
      const remain = (u: number) => {
        const t = Math.max(0, Math.min(1, (u - fadeAt) / (end - fadeAt)));
        return 1 - t * t * (3 - 2 * t);
      };
      fx.ribbon({
        name: foil ? 'streamers' : 'paper', space: 'ground', dur: 2, segments: foil ? 8 : 3,
        path: (s, u) => {
          const d = (s - 0.5) * length * (flat ? remain(u) : 1);
          const b = Math.sin(2 * Math.PI * s) * bend * (flat ? remain(u) : 1);
          return [x + d * dx - b * dy, y + d * dy + b * dx];
        },
        width: u => breadth * (flat ? remain(u) : 1), taper: () => 1, alpha: flat ? 1 : remain,
        color: foil ? [shade, hue, 'core', hue, shade] : [hue, hue, shade], glow: 0.06,
      });
      spots.push([x, y]);
    }
    // The light visits different pieces, never moving the paper itself.
    for (let j = 0; j < catches; j++) {
      const [x, y] = spots[Math.floor((j + 0.5) * n / catches)]!;
      const at = 0.03 + j / catches * hold * 2;
      const dur = fx.reduced ? 0.48 : fx.rand.range(0.27, 0.42);
      const reach = shine * fx.rand.range(0.78, 1.18) * (fx.reduced ? 0.68 : 1);
      const rotation = fx.rand.range(-0.32, 0.32);
      const pulse = (u: number) => Math.sin(Math.PI * Math.pow(u, 0.76)) ** 1.4;
      for (let ray = 0; ray < 2; ray++) {
        const angle = rotation + ray * Math.PI / 2;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        fx.ribbon({
          name: 'twinkles', space: 'ground', at, dur, segments: 8,
          path: (s, u) => {
            const d = (2 * s - 1) * reach * (ray ? 1 : 0.75) * pulse(u);
            return [x + dx * d, y + dy * d];
          },
          width: u => reach * 0.56 * pulse(u), taper: s => (1 - Math.abs(2 * s - 1)) ** 1.7,
          color: ['accent', 'core', 'core', 'core', 'accent'], glow: 0.9,
        });
      }
    }
    fx.sound('sparkle', { at: 0.1, volume: 0.28, pitch: 1.15 });
  },
});
