import { defineEffect, ease } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { burst } from '../../shapes/basic.ts';
import { foldedGlider } from '../../shapes/folded-glider.ts';

const smooth = (v: number) => ease.smooth(Math.min(1, Math.max(0, v)));

function flight(calm: boolean) {
  return function build(fx: Fx) {
    const { reach, arch, size, span, width, persistence, count, bank } = fx.p as Record<'reach' | 'arch' | 'size' | 'span' | 'width' | 'persistence' | 'count' | 'bank', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(-0.34, 0.34);
    const height = arch * fx.rand.range(0.96, 1.04);
    const point = (t: number): Vec2 => [reach * t, 4 * height * t * (1 - t)];
    const progress = (u: number) => calm ? 0.56 + 0.12 * smooth(u) : 1.19 * u - 0.19 * u * u;
    const envelope = (u: number) => smooth(u / 0.115) * smooth((0.97 - u) / 0.21);
    const wing = (u: number) => size * k * envelope(u);
    const roll = (u: number) => calm ? 0 : bank * Math.sin(6.28 * u + phase);
    const heading = (u: number) => Math.atan2(4 * height * (1 - 2 * progress(u)), reach);

    // Parameterise each strip over only the visible wake so the tail stays tapered as it catches up.
    const wake = (s: number, u: number, offset: number): Vec2 => {
      const head = progress(u);
      const length = Math.min(head, persistence) * smooth((0.98 - u) / 0.31);
      const t = head - length * (1 - s);
      const [x, y] = point(t);
      const a = Math.atan2(4 * height * (1 - 2 * t), reach);
      const drift = offset * Math.sin(Math.PI * s) * envelope(u) * k;
      return [x - Math.sin(a) * drift, y + Math.cos(a) * drift];
    };
    const trailTime = 0.97;
    const trail = {
      dur: fx.duration * trailTime,
      alpha: (u: number) => smooth((1 - u) / 0.14),
    };
    fx.ribbon({
      ...trail, name: 'arc', path: (s, u) => wake(s, u * trailTime, 0), segments: 38,
      width: u => width * k * envelope(u * trailTime), taper: s => Math.sqrt(s) * (1.24 - 0.55 * s),
      color: ['secondary', 'accent', 'accent', 'primary'], glow: 0.22,
    });
    fx.ribbon({
      ...trail, name: 'arc', path: (s, u) => wake(s, u * trailTime, width * 0.16), segments: 38,
      width: u => width * 0.62 * k * envelope(u * trailTime), taper: s => Math.sqrt(s) * (1.35 - 0.55 * s),
      color: ['primary', 'core', 'core'], glow: 0.32,
    });
    fx.ribbon({
      ...trail, name: 'slipstream', path: (s, u) => wake(s, u * trailTime, -span * size * 0.35), segments: 34,
      width: u => width * 0.4 * k * envelope(u * trailTime), taper: s => Math.sin(Math.PI * s),
      color: ['secondary', 'accent', 'accent'], glow: 0.25,
    });

    // Small reflections wink on at points the glider has just crossed.
    const n = Math.max(1, Math.round(count * fx.intensity));
    for (let i = 0; i < n; i++) {
      const t = 0.09 + (i + fx.rand.range(0.15, 0.85)) / n * (calm ? 0.42 : 0.62);
      const [x, y] = point(t);
      const side = (i % 2 ? -1 : 1) * fx.rand.range(0.07, 0.24) * k;
      const radius = fx.rand.range(0.19, 0.32) * k;
      const at = calm ? 0.18 : (1.19 - Math.sqrt(1.19 ** 2 - 0.76 * t)) / 0.38 + 0.046;
      fx.shape(burst, {
        name: 'glints', at: at * fx.duration, dur: (calm ? 0.68 : 0.23) * fx.duration,
        pos: [x, y + side], size: u => radius * Math.sin(Math.PI * u) ** 2,
        color: 'accent', color2: 'core', glow: 0.5, rot: fx.rand.range(-0.22, 0.22),
        p: { spikes: 4, radius: 0.86, sharp: 2.5, inner: 0.23 },
      });
    }
    fx.shape(foldedGlider, {
      name: 'glider', pos: u => point(progress(u)), rot: heading,
      size: [wing, u => wing(u) * span], color: 'primary', color2: 'secondary', color3: 'core',
      p: { bank: roll, gleam: u => calm ? 0.15 : 3.5 * u - 1.65 },
    });
    fx.sound('whoosh', { at: 0.08, volume: 0.35, pitch: 1.28 });
  };
}

export default defineEffect({
  id: 'trail.folded-glider',
  title: 'Folded glider',
  category: 'trail',
  use: 'Place at the launch point of a paper plane to send it sweeping right over a bright silver arc.',
  find: {
    en: ['folded glider silver arc', 'paper airplane trail', 'origami plane swoop', 'paper dart flight', 'silver contrail'],
    zh: ['折纸滑翔机银色弧线', '纸飞机飞行轨迹', '纸飞机划过', '银色尾迹', '折纸飞机滑翔'],
  },
  events: ['projectile.fire'],
  timing: 'once', duration: 1.55,
  center: [2.2, 0.8], extent: 2.95, extentMax: 4,
  kind: 'trail', objects: ['glider'],
  params: {
    reach: { default: 4.4, min: 3.5, max: 5.3, about: 'Horizontal distance the plane travels.' },
    arch: { default: 1.52, min: 0.58, max: 2.35, about: 'Height of the arc above the launch point.' },
    size: { default: 1, min: 0.65, max: 1.17, about: 'Half-length of the paper glider from tail to nose.' },
    span: { default: 0.96, min: 0.72, max: 1.22, about: 'Wing spread relative to the length of the glider.' },
    width: { default: 0.21, min: 0.11, max: 0.32, about: 'Thickness of the luminous arc behind the fold.' },
    persistence: { default: 0.56, min: 0.31, max: 0.85, about: 'Fraction of the flight still traced in the wake.' },
    count: { default: 7, min: 3, max: 12, about: 'Number of reflections along the flight path.' },
    bank: { default: 0.15, min: 0.04, max: 0.25, about: 'How far the wings tilt through the turn.' },
  },
  variants: {
    silver: { about: 'Cool silver foil and a long white streak for an elegant delivery.',
      colors: ['#b5c9dc', '#516880', '#8ca8c1', '#ffffff'], params: { persistence: 0.82, width: 0.2, count: 10 } },
    dart: { about: 'A narrow red dart races low for a quick throw.',
      colors: ['#ff6548', '#922d56', '#ffae47'], speed: 1.36, params: { span: 0.78, arch: 0.63, size: 1.03, width: 0.26, persistence: 0.74, count: 3 } },
    thermal: { about: 'Broad golden wings climb slowly on a high updraft.',
      colors: ['#ffd579', '#be6035', '#fff29d'], speed: 0.78, params: { span: 1.18, arch: 2.3, bank: 0.24, reach: 3.7 } },
  },
  build: flight(false),
  reduced: flight(true),
});
