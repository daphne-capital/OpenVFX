import { defineEffect } from '../../core/index.ts';

// The grain is pinned to the surface. Only its two cut ends and its thickness recede.
function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'ambient.wood-grain-fade',
  title: 'Pale wooden marks fade inward',
  category: 'ambient',
  use: 'Place at the centre of a scuffed wooden surface to erase its pale grain marks from both ends back to a knot.',
  find: {
    en: ['pale wooden marks fade inward', 'wood grain receding', 'fading timber scuffs', 'wood knot dissolves', 'vanishing grain lines'],
    zh: ['浅色木纹向内淡去', '木质痕迹消散', '木纹收缩', '木结渐隐'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.4,
  extent: 2.15,
  extentMax: 2.9,
  kind: 'rings',
  objects: [],
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Pairs of grain lines passing around the knot.' },
    length: { default: 1.85, min: 1.25, max: 2.45, about: 'Reach of the longest fibres on either side.' },
    spread: { default: 0.82, min: 0.56, max: 1.12, about: 'Distance from the centre to the outer grain.' },
    width: { default: 0.138, min: 0.08, max: 0.18, about: 'Thickness of each cut in the wood.' },
    knot: { default: 0.42, min: 0.27, max: 0.58, about: 'Half length of the eye at the centre of the grain.' },
    bend: { default: 0.12, min: 0.04, max: 0.24, about: 'Amount of natural bow along the fibres.' },
    linger: { default: 0.18, min: 0.06, max: 0.36, about: 'Fraction of the play before the ends start to disappear.' },
  },
  variants: {
    birch: { about: 'Close white and honey lines for a fine birch surface.', colors: ['#f4d193', '#b68455', '#fff8de'], params: { count: 6, width: 0.085, bend: 0.065 }, speed: 0.8 },
    driftwood: { about: 'A long grey wash with a small eye for weathered planks.', colors: ['#bcaf98', '#786858', '#eae4d3'], params: { length: 2.4, knot: 0.28, spread: 0.64 }, speed: 0.68 },
    redOak: { about: 'Thick reddish cuts around a broad knot for rough oak.', colors: ['#cb7847', '#7f3b29', '#ffce83'], params: { count: 3, knot: 0.56, width: 0.155, bend: 0.19 }, speed: 1.3 },
  },
  build(fx) {
    const { count, length, spread, width, knot, bend, linger } = fx.p as Record<'count' | 'length' | 'spread' | 'width' | 'knot' | 'bend' | 'linger', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const phase = fx.rand.range(0, Math.PI * 2);
    const stroke = Math.min(width, spread * 0.87 / n + width * 0.15);
    const flat = fx.look.solid > 0;
    const bow = (x: number) => bend * (Math.sin(2.5 * x + phase) - Math.sin(phase)) * 0.5 + x * 0.12;
    const eye = Math.min(knot * 0.52, spread * 0.32);
    for (let i = n; i >= 1; --i) {
      const row = i / n;
      for (const side of [-1, 1]) {
        const reach = length * (1 - 0.34 * row ** 3) * (0.89 + fx.rand.range(0, 1) * 0.15);
        const bias = (fx.rand.range(0, 1) - 0.5) * reach * 0.18;
        const grain = 0.75 + fx.rand.range(0, 1) * 0.42;
        const start = linger + (1 - row) * 0.15 + fx.rand.range(0, 1) * 0.04;
        const end = 0.86 - 0.21 * row + fx.rand.range(0, 1) * 0.045;
        const left = (u: number) => smooth((u - start) / (end - start));
        const part = i % 2 ? 'fibres' : 'ridges';
        const dyed = fx.recoloured(part);
        fx.ribbon({
          name: part, space: 'ground', dur: 1.4, glow: 0,
          color: i % 2 ? ['gold', dyed ? 'accent' : 'core', 'gold'] : dyed ? ['gold', 'secondary', 'secondary', 'gold'] : ['secondary', 'gold', 'gold', 'secondary'],
          path: (s, u) => {
            const x = ((2 * s - 1) * reach + bias) * (1 - left(u));
            const d = x / (knot * (1.2 + row));
            const rise = eye * (1 - 0.4 * row) / (1 + d * d);
            const y = bow(x) + side * (row * spread * 0.94 + rise + 0.018 * Math.cos(x * 6 + i));
            return [x * k, y * k];
          },
          taper: s => Math.pow(Math.sin(Math.PI * s), 0.54) * (0.9 + 0.1 * Math.sin(19 * s + i)),
          width: u => stroke * grain * k * (1 - left(u) ** 2),
          alpha: u => 1 - left(u) ** (flat ? 3 : 1),
        });
      }
    }
    for (let j = 0; j < 2; j++) {
      const scale = j ? 0.49 : 1;
      const vanish = (u: number) => 1 - smooth((u - 0.54 - j * 0.12) / (0.37 - j * 0.07));
      fx.ribbon({
        name: 'knot', space: 'ground', dur: 1.4, glow: 0,
        color: j ? 'gold' : [fx.recoloured('knot') ? 'primary' : 'gold', 'core', 'gold'],
        taper: s => 0.84 - 0.16 * Math.cos(s * Math.PI * 2),
        path: (s, u) => {
          const a = Math.PI * 2 * s;
          const x = knot * scale * Math.cos(a) * vanish(u);
          const y = eye * scale * Math.sin(a) * (1 + 0.22 * Math.cos(a)) * vanish(u);
          return [x * k, (y + bow(x)) * k];
        },
        width: u => width * k * (j ? 0.72 : 1) * vanish(u),
        alpha: u => flat ? 1 - (1 - vanish(u)) ** 3 : vanish(u),
      });
    }
    fx.sound('hit', { volume: 0.12 });
  },
});
