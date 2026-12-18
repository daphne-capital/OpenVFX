import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { timberCot } from '../../shapes/swinging-timber-cradle.ts';

type Setting = 'swing' | 'drop' | 'span' | 'depth' | 'planks' | 'bow' | 'rope' | 'dwell';

const rock = (motion: number) => function build(fx: Fx<Setting>) {
  const { swing, drop, span, depth, planks, bow, rope, dwell } = fx.p as Record<Setting, number>;
  const phase = fx.rand.range(-0.38, 0.38);
  const amplitude = motion * swing * Math.sqrt(fx.intensity);
  // Ease through each reversal; the bridle and cradle rotate about the same eye.
  const angle = (u: number) => {
    const c = Math.cos(TAU * u + phase);
    return amplitude * c * (1 + dwell * (1 - c*c));
  };
  const point = (x: number, y: number, a: number): [number, number] =>
    [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const lines = { size: keys([0, 1], [0.2, 0.7], [0.39, 0]), alpha: keys([0, 1], [0.2, 1], [0.39, 0]) };
  const close = { size: keys([0, 1], [0.35, 0.72], [0.7, 0]) };

  // Two small slipstreams retrace the lower rim, thickest at mid-swing.
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'wake', segments: 20, color: ['secondary', 'primary', 'core'], glow: 0.22,
      width: u => 0.055 * motion * (0.24 + Math.abs(Math.sin(TAU*u+phase))),
      taper: s => Math.sin(Math.PI*s), close: lines,
      path: (s, u) => point(side * span * 0.54, -drop - depth * 0.93, angle(u - (1-s) * 0.14)),
    });
    // Tuck the ends behind the rim, and let the lines thin before the cot closes.
    const end = side * 0.67 * span;
    const height = -drop + depth * 0.24;
    fx.ribbon({
      name: 'ropes', segments: 4, color: ['secondary', 'accent', 'secondary'], width: 1.48 * rope,
      taper: () => 1, close: lines, path: (s, u) => point(s * end, s * height, angle(u)),
    });
    fx.ribbon({
      name: 'ropes', segments: 32, color: ['primary', 'core', 'accent'], width: rope * 0.44,
      taper: s => 0.74 + 0.26 * Math.cos(TAU * 12 * s), close: lines,
      path: (s, u) => point(s * end + 0.16 * rope * Math.sin(TAU * 12 * s), s * height, angle(u)),
    });
  }
  fx.shape(timberCot, {
    name: 'timber', pos: u => point(0, -drop, angle(u)), rot: angle, size: [span, depth],
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: { planks: Math.round(planks), grain: fx.rand.angle(), bow }, close,
  });
  fx.shape(ring, {
    name: 'eye', pos: [0, 0.086], size: 0.185, color: 'accent', color2: 'core',
    p: { radius: 0.62, width: 0.22 + rope * 2, bloom: 0 }, close: lines,
  });
  fx.sound('hit', { volume: 0.09, pitch: 0.64 });
};

export default defineEffect({
  id: 'ambient.swinging-timber-cradle',
  title: 'Swinging timber cradle',
  category: 'ambient',
  use: 'Place the suspension eye at a ceiling hook to rock an empty wooden cradle on twin ropes.',
  find: {
    en: ['swinging suspended timber cradle', 'hanging wooden cot', 'rocking bassinet', 'rope sling cradle', 'pendulum sway'],
    zh: ['悬挂的木摇篮', '木制吊床摇摆', '双绳秋千', '摇晃的婴儿摇篮'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 3, release: 0.46,
  center: [0, -1.1], extent: 2.06, extentMax: 3,
  kind: 'cord', objects: ['timber', 'eye'],
  params: {
    swing: { default: 0.36, min: 0.12, max: 0.57, about: 'Angle in radians to either side of vertical.' },
    drop: { default: 2.02, min: 1.56, max: 2.5, about: 'Distance from the eye to the centre of the cradle.' },
    span: { default: 1.26, min: 0.97, max: 1.51, about: 'Half length of the timber cradle before rounding its ends.' },
    depth: { default: 0.56, min: 0.38, max: 0.73, about: 'Depth of the wooden trough and its curved lip.' },
    planks: { default: 3, min: 2, max: 5, about: 'Number of fitted boards along the front wall.' },
    bow: { default: 0.46, min: 0.32, max: 0.63, about: 'How far the end boards rise above the middle of the rim.' },
    rope: { default: 0.074, min: 0.048, max: 0.124, about: 'Thickness of the twisted suspension ropes.' },
    dwell: { default: 0.14, min: 0, max: 0.44, about: 'Time spent near each turn, from a simple swing to a quick crossing.' },
  },
  variants: {
    oak: { about: 'A deep oak cot with brass fittings rocks slowly in a nursery.',
      colors: ['#e49b51', '#78391e', '#ffdf8a', '#fff1cf'], speed: 0.74, params: { depth: 0.68, swing: 0.21, rope: 0.096 } },
    ferry: { about: 'A broad cargo sling sweeps quickly across a gap on heavy lines.',
      colors: ['#c57846', '#493247', '#80dfcf'], speed: 1.28, params: { span: 1.5, depth: 0.4, swing: 0.51, rope: 0.12, planks: 2 } },
    moonlit: { about: 'A small blue cradle hangs on long silver cords with no speed strokes.',
      colors: ['#91baff', '#4a48a8', '#d3fcff'], params: { span: 0.99, drop: 2.45, planks: 4, bow: 0.62 }, parts: { wake: { off: true } } },
  },
  build: rock(1),
  reduced: rock(0.18),
});
