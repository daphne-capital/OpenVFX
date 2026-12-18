import { defineEffect, fall } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

function weave(calm: boolean) {
  return function build(fx: Fx) {
    const { length, thickness, opening, teeth, peelTime, sparks, speed, sparkSize } = fx.p as
      Record<'length' | 'thickness' | 'opening' | 'teeth' | 'peelTime' | 'sparks' | 'speed' | 'sparkSize', number>;
    const rows = Math.round(teeth);
    const start = 0.056;
    const dur = start + peelTime + 0.31;
    const lift = opening * (calm ? 0.52 : 1) * fx.rand.range(0.92, 1.08);
    const step = length / rows;
    const xAt = (s: number) => length * (s - 0.5);
    const envelope = (u: number) => smooth(u * dur / start) * smooth((1 - u) * dur / 0.23);
    // The free ends curve away from the last engaged pair, then spring clear together.
    const loose = (s: number, u: number) => Math.max(0, (u * dur - start) / peelTime - s);
    const bend = (d: number) => lift * (1 - Math.exp(-2.5 * d * d - 0.84 * d));
    const trim = (u: number) => smooth((1 - u) * dur / 0.22);
    const solid = () => 1;
    for (const side of [-1, 1]) {
      const name = side > 0 ? 'hookTape' : 'loopTape';
      const pull = side > 0 ? 1 : 0.52;
      const tape = (s: number, u: number, offset: number): [number, number] => {
        const b = bend(loose(s, u)) * pull;
        return [xAt(s) + 0.23 * b, side * (0.087 + b + offset * envelope(u))];
      };
      fx.ribbon({ name, dur, segments: 32, head: trim, taper: solid,
        path: (s, u) => tape(s, u, thickness * 0.5), width: u => thickness * envelope(u),
        color: side > 0 ? 'primary' : 'secondary', glow: 0 });
      fx.ribbon({ name, dur, segments: 32, head: trim, taper: solid,
        path: (s, u) => tape(s, u, thickness * 0.68), width: u => thickness * 0.33 * envelope(u),
        color: 'accent', glow: 0 });
      // Open J hooks on one face, returning loops on the other.
      for (let i = 0; i < rows; i++) {
        const at = (i + 0.5) / rows;
        const reach = fx.rand.range(0.115, 0.15);
        fx.ribbon({ name, dur, segments: 8, taper: solid, color: side > 0 ? 'accent' : 'primary',
          width: u => 0.076 * envelope(u) * smooth((trim(u) - at) * rows + 0.5),
          path: (t, u) => {
            const a = Math.PI * (side > 0 ? 0.79 : 1) * t;
            const s = at + (side * 0.115 - 0.27 * Math.cos(a)) / rows;
            return tape(s, u, 0.023 - reach * Math.sin(a));
          }, glow: 0 });
      }
    }

    const power = Math.sqrt(fx.intensity);
    const velocity = speed * (calm ? 0.42 : 1);
    const white = fx.recoloured('sparks', true) ? 'primary' : 'core';
    for (let i = 0; i < rows; i++) {
      const s = (i + 0.5) / rows;
      const t = start + peelTime * s;
      const x = xAt(s);
      const lean = step * fx.rand.range(-0.26, 0.26);
      const stretch = peelTime * fx.rand.range(0.095, 0.155);
      // A last taut thread spans the gap before it snaps into a spray.
      fx.ribbon({ name: 'threads', at: t, dur: stretch, segments: 5, taper: solid,
        path: (v, u) => {
          const b = bend(u * stretch / peelTime);
          return [x + lean * (v - 0.5) + 0.23 * b * (0.52 + 0.48 * v),
            (0.08 + b) * v - (0.08 + 0.52 * b) * (1 - v)];
        }, width: u => 0.048 * (1 - u * u), color: ['accent', 'core', 'primary'], glow: 0.32 });
      const at = t + stretch * 0.8;
      const dir = (i % 2 ? 1 : -1) * fx.rand.range(1.72, 2.48);
      fx.sprites({ name: 'sparks', at, from: { shape: 'point', at: [x + 0.035, 0.04] },
        sprite: 'spark', count: Math.max(1, Math.round(sparks * fx.intensity)), emit: 0.049,
        life: [0.13, 0.248], dir, spread: 2.3, speed: [velocity * 0.55, velocity], gravity: 4, drag: 4.2,
        size: [sparkSize * 0.56 * power, sparkSize * power], aspect: [1.7, 3.6], sizeOver: fall(0.26),
        color: [white, white, 'accent'], glow: 0.86 });
      if (i % 3 === 0) fx.sound('hit', { at, pitch: fx.rand.range(1.55, 1.95), volume: 0.13 });
    }
    fx.feel({ shake: 0.055 });
  };
}

export default defineEffect({
  id: 'impact.fastener-rip', title: 'Hook-and-loop rip', category: 'impact',
  use: 'Place at the middle of a fabric closure to peel it apart from left to right with white static sparks.',
  find: {
    en: ['hook and loop fastener tearing with white sparks', 'rip open fabric strap', 'peel apart tape', 'static discharge', 'snapping threads'],
    zh: ['撕开魔术贴', '粘扣带撕开冒白色火花', '钩面和毛面分离', '静电火花', '纤维断裂'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.08, extent: 2.35, extentMax: 3.1,
  kind: 'spray', objects: ['hookTape', 'loopTape'],
  params: {
    length: { default: 3.25, min: 2.3, max: 4, about: 'Length of the joined strips.' },
    thickness: { default: 0.27, min: 0.16, max: 0.4, about: 'Width of each woven backing.' },
    opening: { default: 1.18, min: 0.72, max: 1.65, about: 'How far the loose end curls away from the seam.' },
    teeth: { default: 12, min: 7, max: 16, about: 'Number of pairs of hooks and loops that release in sequence.' },
    peelTime: { default: 0.55, min: 0.34, max: 0.64, about: 'Seconds the tear takes to cross the strip.' },
    sparks: { default: 5, min: 2, max: 9, about: 'Sparks thrown from each broken thread.' },
    speed: { default: 5.9, min: 3, max: 7.4, about: 'Launch speed of the static spray.' },
    sparkSize: { default: 0.089, min: 0.052, max: 0.116, about: 'Half-width of the brightest sparks.' },
  },
  variants: {
    cuff: { about: 'A short, quick pull with a fine spray for opening a cuff.', scale: 0.8, speed: 1.25,
      params: { length: 2.4, teeth: 8, sparks: 3, peelTime: 0.36, thickness: 0.17 } },
    heavyStrap: { about: 'A wide work strap resists the pull before springing open.',
      colors: ['#d88230', '#593841', '#f4bc6a', '#fffbea'], params: { thickness: 0.39, opening: 1.58, peelTime: 0.64, teeth: 15 } },
    charged: { about: 'Long electric trails fly from a densely charged closure.',
      colors: ['#5394ed', '#443385', '#73edff', '#ffffff'], params: { sparks: 9, sparkSize: 0.08, speed: 7.3, opening: 0.95 } },
  },
  build: weave(false), reduced: weave(true),
});
