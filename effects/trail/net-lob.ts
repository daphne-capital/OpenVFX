import { clamp01, defineEffect, ease, fade, type Fx, type Vec2 } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';

type Parameter = 'span' | 'height' | 'width' | 'radius' | 'memory' | 'mesh' | 'netWidth' | 'count';

function lob(fx: Fx<Parameter>, calm: boolean) {
  const { span, height, width, radius, memory, mesh, netWidth, count } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const dur = fx.duration * 0.9;
  const travel = 0.8;
  const progress = (u: number) => calm ? 0.79 : clamp01(u / travel);
  const trailStart = (u: number) => calm ? 0.05 : clamp01((u - memory) / (1 - memory));
  const end = fade(0.09, 0.2);
  const point = (t: number, offset = 0): Vec2 => {
    const x = 2 * t - 1;
    const slope = -2 * height * x / span;
    const dy = offset / Math.hypot(1, slope);
    return [span * x - slope * dy, -1.25 + height * (1 - x * x) + dy];
  };

  // Stretch the mesh between the posts, with the tape sagging in the middle.
  const net = (s: number, row: number, u: number): Vec2 => {
    const x = 2 * s - 1;
    const show = end(u);
    const clearance = Math.min(1, height / 3.25);
    return [netWidth * span * clearance * x * show, (0.06 + x * 0.04 - 0.06 * (1 - x * x) - row * 1.12) * show];
  };
  function cord(path: (s: number, u: number) => Vec2, weight: number, tape = false) {
    fx.ribbon({
      name: 'net', dur, path, segments: 10, width: u => weight * k * end(u),
      taper: () => 1, color: tape ? 'primary' : 'secondary', glow: 0,
    });
  }
  const columns = Math.round(mesh);
  const thread = fx.look.theme.pixel ? 0.106 : 0.078;
  for (let i = 1; i < columns; i++) cord((s, u) => net(i / columns, s, u), thread);
  for (let i = 1; i <= 4; i++) cord((s, u) => net(s, i / 4, u), thread);
  cord((s, u) => net(s, 0, u), 0.155, true);
  for (const side of [0, 1]) {
    cord((s, u) => net(side, 1.28 * s - 0.08, u), 0.15);
    cord((s, u) => net(side, 0.14 * s - 0.08, u), 0.15, true);
  }

  // All three stripes meet at the ball and narrow together at the receding tip.
  const stripe = width * k / 3;
  for (const [i, color] of (['secondary', 'primary', 'accent'] as const).entries()) {
    fx.ribbon({
      name: 'ribbon', dur, segments: 44, color, glow: 0.12,
      path(s, u) {
        const start = trailStart(u);
        const t = start + s * (progress(u) - start);
        return point(t, (i - 1) * stripe * end(u) * Math.sqrt(s) * (1 - s ** 12));
      },
      taper: s => Math.sqrt(s), width: u => stripe * 1.32 * end(u),
    });
  }

  const ball = (u: number) => radius * k * ease.out(end(u));
  fx.shape(disc, {
    name: 'ball', dur, pos: u => point(progress(u)), size: ball,
    color: 'secondary', color2: 'accent', glow: 0, p: { radius: 0.94, hole: -0.1, bloom: 0 },
  });
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'ball', dur, color: 'core', glow: 0, width: u => 0.15 * ball(u), taper: () => 1,
      path(s, u) {
        const [x, y] = point(progress(u));
        const a = progress(u) * -7;
        const v = 2 * s - 1;
        const dx = side * (0.33 + 0.36 * v * v);
        const dy = 0.56 * v;
        return [x + ball(u) * (dx * Math.cos(a) - dy * Math.sin(a)),
          y + ball(u) * (dx * Math.sin(a) + dy * Math.cos(a))];
      },
    });
  }

  const n = Math.ceil(count * k);
  for (let i = 0; i < n; i++) {
    const t = 0.16 + 0.68 * (i + fx.rand.next()) / n;
    const pos = point(t, (i % 2 ? -1 : 1) * fx.rand.range(0.55, 0.96) * width * k);
    const r = fx.rand.range(0.16, 0.25) * k;
    fx.shape(burst, {
      name: 'glints', at: calm ? 0.14 : travel * t * dur, dur: calm ? 1.1 : 0.34,
      pos, size: u => r * fade(0.24, 0.75)(u), rot: fx.rand.range(-0.4, 0.4),
      color: i % 2 ? 'primary' : 'accent', color2: 'core',
      p: { spikes: 4, inner: 0.27, sharp: 2, jitter: 0 },
    });
  }
  fx.sound('pop', { pitch: 1.15, volume: 0.6 });
  fx.sound('whoosh', { at: 0.15, volume: 0.4 });
  fx.sound('pop', { at: travel * dur, pitch: 0.78, volume: 0.45 });
}

export default defineEffect({
  id: 'trail.net-lob',
  title: 'Net lob',
  category: 'trail',
  use: 'Place at the middle of the top tape for a spinning ball lobbed left to right over the net.',
  find: {
    en: ['arched color trail over net', 'tennis lob', 'volleyball rainbow arc', 'ball flight ribbon'],
    zh: ['过网彩色弧线拖尾', '网球挑高球', '排球飞行轨迹'],
  },
  events: ['projectile.fire'],
  timing: 'once',
  duration: 1.5,
  extent: 2.95,
  extentMax: 3.55,
  kind: 'trail',
  objects: ['net', 'ball'],
  params: {
    span: { default: 2.45, min: 2, max: 3, about: 'Horizontal distance from the net center to either end of the shot.' },
    height: { default: 2.95, min: 2.35, max: 3.75, about: 'Rise from the launch point to the top of the arc.' },
    width: { default: 0.47, min: 0.29, max: 0.68, about: 'Width of the three stripes together.' },
    radius: { default: 0.26, min: 0.19, max: 0.39, about: 'Radius of the spinning ball.' },
    memory: { default: 0.56, min: 0.3, max: 0.74, about: 'Fraction of the shot before the ribbon starts to recede.' },
    mesh: { default: 8, min: 4, max: 11, about: 'Number of columns in the net.' },
    netWidth: { default: 0.47, min: 0.36, max: 0.54, about: 'Width of the net relative to the shot span.' },
    count: { default: 8, min: 3, max: 14, about: 'Number of glints along the flight path.' },
  },
  variants: {
    drive: { about: 'A narrow low shot with a short trail for a quick return.', speed: 1.35,
      params: { height: 2.35, width: 0.31, memory: 0.32, count: 4 } },
    moonball: { about: 'A high floating lob with a broad blue wake.', speed: 0.8,
      colors: ['#55eefa', '#4644ba', '#ffaaff'], params: { height: 3.7, width: 0.62, memory: 0.73 } },
    beach: { about: 'A large sunset volleyball clears a wide net with coarse mesh.',
      colors: ['#ff802a', '#c73273', '#ffde36'], params: { radius: 0.39, mesh: 5, netWidth: 0.54, count: 13 } },
  },
  build: fx => lob(fx, false),
  reduced: fx => lob(fx, true),
});
