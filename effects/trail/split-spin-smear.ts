import { defineEffect } from '../../core/index.ts';

const tau = 2 * Math.PI;
const duration = 0.78;

function smooth(t: number) {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
}

// A strip of brush marks shares the same rotating centre until the leading edge
// breaks free. The tail leaves the hub later, so the strip uncoils in flight.
function stroke(axis: number, radius: number, travel: number, turn: number, sweep: number,
  split: number, weight: number, offset: number, lag: number, length: number) {
  const dx = Math.cos(axis), dy = Math.sin(axis);
  return {
    dur: duration,
    path(s: number, u: number): [number, number] {
      const back = (1 - s) * length + lag;
      const pull = smooth((u - split - 0.13 * back) / (0.88 - split));
      const wind = 1 - (1 - u) ** 2;
      const span = sweep * (0.32 + 0.68 * smooth(u / 0.24)) * (1 - 0.68 * smooth((u - split) / 0.56));
      const angle = axis + turn * (wind - 0.86) + 0.21 - span * back;
      const r = radius * (0.74 + 0.26 * smooth(u / 0.24) - 0.17 * back) + offset * (1 + pull * 0.65);
      return [Math.cos(angle) * r + dx * travel * pull, Math.sin(angle) * r + dy * travel * pull];
    },
    tail: (u: number) => smooth((u - 0.66 + lag * 0.2) / 0.25),
    alpha: (u: number) => 1 - smooth((u - 0.71) / 0.2),
    width: (u: number) => weight * smooth(u / 0.12) * (1 - smooth((u - split - 0.17) / (0.76 - split - lag * 0.42))),
    taper: (s: number) => Math.pow(s, 0.74) * Math.sqrt(Math.max(0, 1 - s ** 9)) * 1.34,
  };
}

export default defineEffect({
  id: 'trail.split-spin-smear',
  title: 'Split spin smear',
  category: 'trail',
  use: 'Place at the pivot of a spinning strike as its motion trail tears into separate sweeping crescents.',
  find: {
    en: ['spinning motion smear separating', 'spin trail splitting apart', 'rotating brush streaks', 'centrifugal slash trails', 'spin attack afterimage'],
    zh: ['旋转残影分离', '旋风斩拖尾散开', '旋转笔触分裂', '回旋斩弧光'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.25, extentMax: 3.1,
  kind: 'trail', objects: [], elemental: true,
  params: {
    count: { default: 2, min: 2, max: 4, about: 'Number of crescents that peel away from the pivot.' },
    radius: { default: 0.86, min: 0.62, max: 1.16, about: 'Radius of the initial spinning brush stroke.' },
    width: { default: 0.32, min: 0.19, max: 0.44, about: 'Thickness of the loaded end of each stroke.' },
    turns: { default: 1.08, min: 0.6, max: 1.4, about: 'Revolutions of the brush before it comes to rest.' },
    sweep: { default: 1.07, min: 0.76, max: 1.32, about: 'Length of the smear as a fraction of the spacing between tips.' },
    split: { default: 0.34, min: 0.22, max: 0.49, about: 'Fraction of the spin before the tips start to pull apart.' },
    travel: { default: 1.09, min: 0.54, max: 1.52, about: 'Distance each crescent travels away from the shared centre.' },
  },
  variants: {
    pinwheel: { about: 'Four short curling strokes fan out for a quick flurry.', params: { count: 4, sweep: 0.85, width: 0.22, split: 0.24 }, speed: 1.24 },
    broadside: { about: 'A slow, heavy pair of wide brush strokes hangs together before breaking away.', params: { width: 0.44, split: 0.48, turns: 0.69, sweep: 1.26 }, speed: 0.82 },
    filament: { about: 'Three fine threads fly far apart after a tightly wound spin.', params: { count: 3, width: 0.19, radius: 0.66, travel: 1.49, turns: 1.32 }, parts: { wake: { off: true } } },
  },
  build(fx) {
    const { count, radius, width, turns, sweep, split, travel } = fx.p as Record<'count' | 'radius' | 'width' | 'turns' | 'sweep' | 'split' | 'travel', number>;
    const k = Math.sqrt(fx.intensity), n = Math.round(count);
    const start = fx.rand.range(-0.48, 0.48);
    for (let i = 0; i < n; i++) {
      const axis = start + tau * i / n;
      const reach = travel * k * fx.rand.range(0.9, 1.04);
      const w = width * k;
      const strip = (size: number, offset: number, lag: number, length: number) =>
        stroke(axis, radius * k, reach, turns * tau, sweep * tau / n, split, w * size, w * offset, lag, length);
      fx.ribbon({ name: 'wake', ...strip(0.36, -0.69, 0.1, 0.8), color: ['secondary', 'accent'], glow: 0.28 });
      fx.ribbon({ name: 'smear', ...strip(1, 0, 0, 1), color: ['secondary', 'secondary', 'primary', 'primary', 'accent'], glow: 0.36 });
      fx.ribbon({ name: 'edge', ...strip(0.19, 0.24, 0.016, 0.6), color: ['primary', 'core', 'core'], glow: 0.62 });
      fx.ribbon({ name: 'bristles', ...strip(0.21, 0.6, 0.19, 0.58), color: ['secondary', 'accent', 'accent'], glow: 0.33 });
    }
    fx.sound('hit', { at: duration * split, volume: 0.36 });
  },
  reduced(fx) {
    const { count, radius, width, turns, sweep, split, travel } = fx.p as Record<'count' | 'radius' | 'width' | 'turns' | 'sweep' | 'split' | 'travel', number>;
    const k = Math.sqrt(fx.intensity), n = Math.round(count);
    const start = fx.rand.range(-0.48, 0.48);
    for (let i = 0; i < n; i++) {
      const axis = start + tau * i / n;
      const strip = (size: number, offset: number, lag: number, length: number) =>
        stroke(axis, radius * k, travel * k * 0.32, turns * 0.36, sweep * tau / n, split, width * k * size, width * k * offset, lag, length);
      fx.ribbon({ name: 'wake', ...strip(0.36, -0.69, 0.1, 0.8), color: ['secondary', 'accent'] });
      fx.ribbon({ name: 'smear', ...strip(1, 0, 0, 1), color: ['secondary', 'primary', 'accent'] });
      fx.ribbon({ name: 'edge', ...strip(0.19, 0.24, 0.016, 0.6), color: ['primary', 'core'] });
    }
    fx.sound('hit', { at: duration * split, volume: 0.36 });
  },
});
