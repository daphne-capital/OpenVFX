import { defineEffect } from '../../core/index.ts';

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

type Point = [number, number];
type Controls = 'length' | 'gap' | 'width' | 'sweep' | 'bend' | 'echoes' | 'lag' | 'wake';

const swing = (calm: boolean): Parameters<typeof defineEffect>[0]['build'] => fx => {
  const { length, gap, width, sweep, bend, echoes, lag, wake } = fx.p as Record<Controls, number>;
  const k = Math.sqrt(fx.intensity);
  const count = calm ? 2 : Math.round(echoes);
  const delay = lag * (calm ? 0.58 : 1);
  const dur = 0.74;
  const weight = (u: number) => k * smooth(u / 0.17) * smooth((1 - u) / 0.28);
  const turn = (u: number) => 0.42 + (calm ? 0.45 : sweep) * (0.52 - smooth((u - 0.04) / 0.74));
  const hinge = (u: number) => turn(u) + 0.28 * Math.sin(5.4 * u);

  // Sample both sockets in the same moving frame. The free stick catches up
  // late, passes through straight, then folds back against the wrist.
  const bar = (side: number, s: number, t: number, u: number, offset = 0): Point => {
    const h = hinge(t);
    const flex = bend * (calm ? 0.45 : 1) * Math.cos(5.6 * t + 0.3);
    const a = turn(t) + (side > 0 ? flex : Math.PI - 0.54 * flex);
    const z = weight(u);
    return [z * (side * gap * 0.5 * Math.cos(h) + s * length * Math.cos(a) - offset * Math.sin(a)),
      z * (side * gap * 0.5 * Math.sin(h) + s * length * Math.sin(a) + offset * Math.cos(a))];
  };

  for (const side of [-1, 1]) {
    // Detached bars mark successive poses; a continuous edge joins their tips.
    for (let i = count; i > 0; i--) {
      const age = i / count;
      fx.ribbon({ name: 'echoes', dur, segments: 3, head: 1, tail: 0,
        path: (s, u) => bar(side, 0.15 + 0.82 * s, Math.max(0, u - delay * age), u),
        width: u => width * (0.95 - 0.58 * age) * weight(u) * smooth(u / delay) * smooth((0.87 - u) / 0.25),
        taper: s => 0.5 + 0.5 * s, color: age > 0.55 ? 'secondary' : 'accent', glow: 0.35 });
    }
    for (const outer of [false, true]) {
      fx.ribbon({ name: 'wake', dur, segments: 32, head: 1, tail: 0,
        path: (s, u) => bar(side, outer ? 1 : 0.82, Math.max(0, u - delay * (1 - s) * (outer ? 1.25 : 0.92)), u),
        width: u => weight(u) * wake * (outer ? 1 : 0.37) * smooth(u / 0.18) * smooth((0.88 - u) / 0.2),
        taper: s => s * (1.6 - 0.6 * s), color: outer ? ['secondary', 'primary', 'core'] : 'accent', glow: 0.7 });
    }
  }

  for (let i = -2; i <= 2; i++) {
    fx.ribbon({ name: 'links', dur, segments: 16, head: 1, tail: 0,
      path: (s, u) => {
        const a = hinge(u);
        const x = gap * (i * 0.19 + 0.135 * Math.cos(2 * Math.PI * s));
        const y = gap * (i % 2 ? 0.036 : 0.085) * Math.sin(2 * Math.PI * s);
        return [weight(u) * (x * Math.cos(a) - y * Math.sin(a)), weight(u) * (x * Math.sin(a) + y * Math.cos(a))];
      }, taper: () => 1, width: u => weight(u) * width * 0.31, color: i % 2 ? 'accent' : ['primary', 'core', 'primary'], glow: 0.25 });
  }

  for (const side of [-1, 1]) {
    const strip = (start: number, end: number, thick: number, offset: number, color: 'primary' | 'secondary' | 'accent' | 'core') => {
      fx.ribbon({ name: 'batons', dur, segments: 2, head: 1, tail: 0,
        path: (s, u) => bar(side, start + s * (end - start), u, u, width * offset),
        taper: () => 1, width: u => weight(u) * width * thick, color, glow: color === 'core' ? 0.5 : 0.1 });
    };
    strip(0, 1, 1, 0, 'secondary');
    strip(0.03, 0.97, 0.64, 0.1, 'primary');
    strip(0.08, 0.91, 0.15, 0.31, 'core');
    strip(-0.012, 0.095, 1.17, 0, 'accent');
    strip(0.02, 0.055, 1.17, 0, 'core');
    strip(0.72, 0.77, 1.02, 0, 'accent');
    strip(0.81, 0.84, 1.02, 0, 'accent');
    strip(0.94, 1.02, 1.13, 0, 'core');
  }
  fx.sprites({ name: 'sparks', at: 0.3, emit: 0.045, count: Math.round(echoes * 2 * fx.intensity),
    sprite: 'spark', from: { shape: 'disc', r: gap * 0.18 * k }, life: [0.12, 0.26],
    speed: calm ? [0.7, 1.5] : [2.5, 5.6], drag: 4, gravity: 3, size: [width * 0.27, width * 0.45],
    aspect: [1.4, 2.7], sizeOver: u => (1 - u) * (1 - u), color: ['core', 'accent', 'primary'], glow: 0.65 });
  fx.feel({ shake: 0.07 });
  fx.sound('hit', { at: 0.32 });
};

export default defineEffect({
  id: 'slash.linked-weapon-motion-bars',
  title: 'Linked weapon motion bars',
  category: 'slash',
  use: 'Place at the chain midpoint of a nunchaku swing to draw two snapping batons and their fan of afterimages.',
  find: {
    en: ['linked weapon motion bars', 'nunchaku swing', 'nunchuck afterimages', 'chain linked baton trails', 'twin stick whip'],
    zh: ['双节棍挥舞', '双截棍残影', '链棍轨迹', '连枷挥动光带'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 0.84, extent: 1.95, extentMax: 2.65,
  kind: 'echo', objects: ['batons', 'links'], elemental: true,
  params: {
    length: { default: 1.36, min: 0.94, max: 1.85, about: 'Length of each baton from its swivel to the tip.' },
    gap: { default: 0.74, min: 0.52, max: 1.06, about: 'Span of the chain between the two swivels.' },
    width: { default: 0.17, min: 0.12, max: 0.24, about: 'Thickness of the bars and the linked metalwork.' },
    sweep: { default: 3.8, min: 2.4, max: 5.2, about: 'Angle swept by the pair in radians.' },
    bend: { default: 0.86, min: 0.35, max: 1.28, about: 'How far the loose baton folds around its swivel.' },
    echoes: { default: 4, min: 2, max: 7, about: 'Number of trailing poses behind each bar.' },
    lag: { default: 0.21, min: 0.12, max: 0.32, about: 'Fraction of the swing held in the afterimages.' },
    wake: { default: 0.125, min: 0.065, max: 0.21, about: 'Breadth of the curved streak at each tip.' },
  },
  variants: {
    quickSnap: { about: 'A short, fast wrist flick with just two echoes.', speed: 1.32, params: { length: 1.05, echoes: 2, sweep: 2.65, bend: 1.15 } },
    longChain: { about: 'A long loose chain and narrow batons for a far-reaching strike.', params: { gap: 1.06, length: 1.78, width: 0.13, bend: 1.25, lag: 0.28 } },
    wheel: { about: 'A broad wheel of closely spaced bars for a spinning finisher.', params: { echoes: 7, sweep: 5.1, bend: 0.36, wake: 0.2, lag: 0.3 }, speed: 0.82 },
  },
  build: swing(false),
  reduced: swing(true),
});
