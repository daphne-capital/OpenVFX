import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { winkStar } from '../../shapes/wink-star.ts';

type Params = 'count' | 'span' | 'radius' | 'cycles' | 'pinch' | 'depth' | 'glints';

function build(fx: Fx<Params>, calm = false) {
  const { count, span, radius, cycles, pinch, depth, glints } = fx.p as Record<Params, number>;
  const n = Math.round(count);
  const step = span / (n - 1);
  const strength = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const close = { size: keys([0, 1], [0.24, 0.74], [0.56, 0]) };
  const phase = fx.rand.next();
  const stars: (() => void)[] = [];
  const closeRay = { ...close, alpha: keys([0, 1], [0.34, 1], [0.56, 0]) };
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    const position: Vec2 = [x, 0];
    const delay = phase + i / n + fx.rand.range(-0.023, 0.023);
    const r = radius * fx.rand.range(0.9, 1.08) * (0.65 + 0.35 * strength);
    const width = Math.min(step * 0.49, 0.86 * r);
    // A brief contraction precedes the flare. Integer waves put the last
    // star's afterglint on the same clock as the first star's next wink.
    const wave = (u: number, offset = 0) => 0.5 + 0.5 * Math.cos(TAU * (u * (calm ? 1 : Math.round(cycles)) - delay - offset));
    const beam = (u: number) => wave(u) ** 5;
    const open = (u: number) => calm ? 0.77 + 0.12 * wave(u)
      : 0.76 + 0.27 * beam(u) - 0.63 * depth * wave(u, -0.26) ** 10;
    const reach = (u: number) => r * open(u);
    const tilt = fx.rand.range(-0.1, 0.1);
    const side = i % 2 ? -1 : 1;
    const diagonal = (u: number) => Math.min(step * 0.62, r * 0.84) * open(u) * (calm ? 0.86 : 0.76 + 0.29 * wave(u, 0.055) ** 5);
    const echo = (u: number) => calm ? 0.68 + 0.09 * wave(u) : 0.16 + 0.84 * wave(u, 0.105) ** 4;
    const glint = (u: number) => r * glints * echo(u);
    // Group the tapered strokes behind the stars so the renderer can batch them.
    for (const sign of [-1, 1]) {
      const angle = tilt + sign * Math.PI / 4;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      fx.ribbon({
        name: 'rays', segments: 6, color: ['secondary', 'primary', 'secondary'], glow: flat ? 0 : 0.44,
        path: (s, u) => {
          const t = (2 * s - 1) * diagonal(u);
          return [x + dx * t, dy * t];
        },
        taper: s => (1 - Math.abs(2 * s - 1)) ** 1.4,
        width: u => diagonal(u) * 0.55, close: closeRay,
      });
      fx.ribbon({
        name: 'glints', segments: 4, color: ['accent', 'core', 'accent'], glow: flat ? 0 : 0.73,
        path: (s, u) => {
          const t = (2 * s - 1) * glint(u);
          return [x + side * width * 0.77 + (sign > 0 ? t * 0.82 : 0), side * r * 0.83 + (sign < 0 ? t : 0)];
        },
        taper: s => 1 - Math.abs(2 * s - 1), width: u => glint(u) * 0.73, close: closeRay,
      });
    }
    stars.push(() => fx.shape(winkStar, {
      name: 'stars', pos: position, size: [u => 1.24 * width * open(u), u => 1.24 * reach(u)], rot: tilt,
      color: i % 3 === 1 ? 'accent' : i % 3 === 2 ? 'secondary' : 'primary',
      color2: i % 3 === 2 ? 'primary' : 'secondary', color3: 'core', glow: flat ? 0 : 0.68,
      p: { pinch, haze: flat ? 0 : 0.42 }, close,
    }));
  }
  for (const draw of stars) draw();
  fx.sound('sparkle', { volume: 0.21, pitch: 1.24 });
}

export default defineEffect({
  id: 'light.winking-starlight-row',
  title: 'Winking starlight row',
  category: 'light',
  use: 'Center on a reward banner or a stretch of night sky for a line of fixed stars that wink in turn.',
  find: {
    en: ['winking starlight row', 'line of twinkling stars', 'starry divider', 'sparkles blinking in sequence', 'horizontal star lights'],
    zh: ['一排闪烁的星光', '星星依次眨眼', '星光分隔线', '横排闪亮星星'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.48, attack: 0.18,
  extent: 3.15, extentMax: 4.1,
  kind: 'glow', objects: [], elemental: true,
  params: {
    count: { default: 7, min: 4, max: 9, about: 'Number of fixed stars along the row.' },
    span: { default: 5.2, min: 3.6, max: 6.6, about: 'Distance between the first and last stars.' },
    radius: { default: 0.63, min: 0.4, max: 0.85, about: 'Height of a vertical ray at the peak of a wink.' },
    cycles: { default: 2, min: 1, max: 4, about: 'Whole passes of the wink along the row in three seconds.' },
    pinch: { default: 3.5, min: 1.2, max: 7, about: 'Higher values carve the stars into finer points.' },
    depth: { default: 0.88, min: 0.25, max: 1, about: 'How far each star closes before opening bright.' },
    glints: { default: 0.28, min: 0.15, max: 0.37, about: 'Size of each trailing glint relative to its star.' },
  },
  variants: {
    quartet: { about: 'Four broad stars pulse slowly above a reward.', params: { count: 4, span: 4.1, radius: 0.82, cycles: 1, pinch: 1.5 } },
    frost: { about: 'A long rank of slender ice blue sparks winks in quick succession.', colors: ['#83deff', '#506de2', '#dffaff'], params: { count: 9, span: 6.4, pinch: 6.7, cycles: 4 } },
    dusk: { about: 'Quiet amber stars with no satellite glints mark a subdued divider.', colors: ['#ee8f25', '#ba4254', '#ffbd53'], parts: { glints: { off: true } }, params: { depth: 0.32, radius: 0.72, cycles: 1, pinch: 2.1 } },
  },
  build,
  reduced: fx => build(fx, true),
});
