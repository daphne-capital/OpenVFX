import { defineEffect } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/types.ts';

const turn = 2 * Math.PI;

export default defineEffect({
  id: 'cosmic.astronaut-tether',
  title: 'Drifting astronaut tether',
  category: 'cosmic',
  use: 'Place the midpoint between a spacewalker and an airlock to show their safety line floating slack in zero gravity.',
  find: {
    en: ['astronaut tether drifting in loops', 'spacewalk safety line', 'floating EVA umbilical', 'weightless rope', 'zero gravity cable'],
    zh: ['宇航员安全绳飘成圈', '太空行走系绳', '失重漂浮的缆绳', '舱外活动脐带缆'],
  },
  events: ['buff.defense'],
  timing: 'loop', duration: 8, attack: 0.18, release: 0.55,
  extent: 3.35, extentMax: 4.15,
  kind: 'cord', objects: [],
  params: {
    span: { default: 5.3, min: 4, max: 6.6, about: 'Distance between the two crimp sleeves in units.' },
    loops: { default: 2, min: 1, max: 3, about: 'Number of loose bights, rounded to a whole turn.' },
    depth: { default: 1.72, min: 1.1, max: 2.3, about: 'How far a loop floats out from the line between clips.' },
    slack: { default: 0.39, min: 0.31, max: 0.46, about: 'Sideways curl as a fraction of the room for each loop.' },
    drift: { default: 0.56, min: 0.14, max: 0.88, about: 'Travel of the loose cable across the anchor line.' },
    width: { default: 0.18, min: 0.115, max: 0.235, about: 'Diameter of the reinforced cable in units.' },
    clips: { default: 1, min: 0.7, max: 1.28, about: 'Scale of the locking hooks and their collars.' },
  },
  variants: {
    longReach: { about: 'A thin line with one wide bend for a long traverse.', params: { span: 6.5, loops: 1, width: 0.12, depth: 1.3, slack: 0.32 } },
    serviceCoil: { about: 'Three close folds of spare cable drift slowly beside the hatch.', speed: 0.65, params: { loops: 3, span: 4.8, depth: 1.45, drift: 0.28 } },
    rescue: { about: 'A heavy safety lead with large locking clips rolls in deep loops.', params: { clips: 1.26, width: 0.225, slack: 0.45, depth: 2.2, drift: 0.78 }, hue: 155 },
  },
  build(fx) {
    const { span, loops, depth, slack, drift, width, clips } = fx.p as Record<
      'span' | 'loops' | 'depth' | 'slack' | 'drift' | 'width' | 'clips', number>;
    const count = Math.round(loops);
    const phase = fx.rand.angle();
    const pitch = fx.rand.range(-0.13, 0.13);
    const motion = fx.reduced ? 0.12 : 1;
    const gauge = width * Math.sqrt(fx.intensity) * (fx.look.theme.pixel > 0 ? 1.22 : 1);
    const curl = span / count * slack + 0.095 * (count - 1);
    const close = {
      size: (t: number) => Math.max(0, 1 - t * 1.45) ** 2,
      alpha: (t: number) => Math.max(0, 1 - t * t * 2),
    };

    // The cosine turns alternate sides. Their tangents run along the cable at both ends,
    // so the rolling bights meet without a kink and neither clip is carried along.
    function line(s: number, u: number): Vec2 {
      const t = turn * u + phase;
      const i = Math.min(count - 1, Math.floor(s * count));
      const a = turn * (s * count - i);
      const side = i % 2 ? -1 : 1;
      const roll = t - i * 1.8;
      const bow = (1 - Math.cos(a)) * 0.5;
      const loose = Math.sin(Math.PI * s) ** 2;
      const lean = pitch + motion * (0.28 + drift * 0.55) * Math.sin(roll);
      const reach = depth * (0.95 + 0.05 * side + motion * 0.1 * Math.cos(roll));
      return [span * (s - 0.5) + curl * Math.sin(a) + lean * bow,
        side * reach * bow + motion * drift * loose * Math.sin(t - 3.8 * s)];
    }

    // Lay the outer jacket first at each crossing, then the narrower reflective face.
    function strand(name: string, color: Role, start: number, end: number, size: number, segments: number) {
      fx.ribbon({ name, color, segments, head: 1, tail: 0, width: gauge * size, taper: () => 1,
        path: (s, u) => line(start + (end - start) * s, u), close, glow: 0 });
    }
    for (let i = 0; i < count; i++) {
      for (let half = 0; half < 2; half++) {
        const a = (i + half / 2) / count;
        const b = a + 0.5 / count;
        const steps = count === 1 ? 24 : 16;
        strand('jacket', 'secondary', a, b, 1.25, steps);
        strand('braid', half ? 'primary' : 'accent', a, b, 0.83, steps);
        strand('tracer', 'core', a, b, 0.29, steps);
        for (const mark of [0.26, 0.65]) {
          const from = a + (b - a) * mark;
          strand('bands', 'secondary', from, from + 0.035 / count, 1.38, 2);
          strand('bands', 'accent', from + 0.008 / count, from + 0.026 / count, 1.4, 2);
        }
      }
    }

    // Each lock has a pear-shaped eye, a contrasting spring gate and a swaged barrel.
    for (const side of [-1, 1]) {
      const lock = (x: number, y: number, u: number): Vec2 => {
        const angle = side * 0.18 + motion * 0.35 * Math.sin(turn * u + phase + side);
        return [side * (span / 2 + clips * (x * Math.cos(angle) - y * Math.sin(angle))),
          clips * (x * Math.sin(angle) + y * Math.cos(angle))];
      };
      const eye = (s: number, u: number): Vec2 => {
        const a = turn * s;
        return lock(0.315 - 0.26 * Math.cos(a), (0.19 - 0.045 * Math.cos(a)) * Math.sin(a), u);
      };
      const metal = clips * Math.sqrt(fx.intensity);
      fx.ribbon({ name: 'hooks', path: (s, u) => eye(0.85 + 0.75 * s, u), width: 0.145 * metal, head: 1, tail: 0, segments: 24,
        taper: () => 1, color: ['secondary', 'primary', 'core', 'primary', 'secondary'], close, glow: 0 });
      fx.ribbon({ name: 'hooks', path: (s, u) => lock(0.54 - 0.4 * s, -0.136 + 0.025 * s, u), width: 0.14 * metal,
        head: 1, tail: 0, segments: 6, taper: s => 0.78 + 0.34 * Math.sin(Math.PI * s), color: ['primary', 'accent', 'primary'], close, glow: 0 });
      fx.ribbon({ name: 'collars', path: (s, u) => lock(0.24 * s - 0.105, 0, u),
        width: 0.245 * metal, head: 1, tail: 0, segments: 8, taper: s => 0.83 + 0.17 * Math.sin(Math.PI * s),
        color: ['secondary', 'accent', 'core', 'secondary', 'primary'], close, glow: 0 });
    }
    fx.sound('hit', { volume: 0.13, pitch: 1.6 });
  },
});
