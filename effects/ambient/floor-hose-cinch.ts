import { defineEffect, type Fx } from '../../core/index.ts';

const turn = Math.PI * 2;

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function build(fx: Fx) {
  const { radius, bore, coils, pull, depth, finish, lead, stripe } = fx.p as Record<
    'radius' | 'bore' | 'coils' | 'pull' | 'depth' | 'finish' | 'lead' | 'stripe', number>;
  const R = radius * Math.sqrt(fx.intensity);
  const calm = fx.reduced;
  const exit = -1.91 + fx.rand.range(-0.1, 0.1);
  const phase = fx.rand.angle();
  const time = fx.duration * 0.92;
  const common = { space: 'ground' as const, dur: time, head: 1, taper: () => 1, glow: 0 };
  const tension = (u: number) => {
    const p = smooth((u - 0.08) / (finish - 0.08));
    if (calm) return 0.43 + 0.5 * p;
    return p + 0.035 * Math.sin(Math.PI * smooth((u - finish + 0.07) / 0.17));
  };
  const size = (u: number) => R * (1 - smooth((u - 0.78) / 0.2));
  const width = (u: number) => size(u) * bore * (1 - Math.max(0, 1 - u / 0.065) ** 3);
  // Keep the last tangent facing along the floor. The free length slides out of
  // that tangent while the other end winds into the space left at the centre.
  function point(s: number, u: number, lift = 0): [number, number] {
    const t = tension(u);
    const a = Math.min(1, s / 0.86);
    const wraps = coils + 0.83 * t * pull;
    const angle = exit + turn * wraps * (a - 1);
    const inner = 0.32 - 0.21 * pull * t;
    const outer = Math.max(1 - 0.41 * pull * t, inner + wraps * bore * 1.44);
    const slack = 0.035 * (1 - t) * Math.sin(2 * angle + phase) * Math.sin(Math.PI * a);
    const r = inner + a * (outer - inner) + slack;
    const total = lead + 0.62 * pull * t;
    const sleeve = 2.65 * bore;
    const length = s < 0.95 ? Math.max(0, (s - 0.86) / 0.09) * (total - sleeve)
      : total - (1 - s) * 20 * sleeve;
    const free = length / total;
    const x = r * Math.cos(angle) - length * Math.sin(exit);
    const y = r * Math.sin(angle) + length * Math.cos(exit) + length * free * (0.21 + 0.08 * t);
    return [x * size(u), (y + 0.08) * depth * size(u) + lift * width(u)];
  }
  const hose = { ...common, segments: 100 };
  fx.ribbon({ ...hose, name: 'contact', path: (s, u) => point(s, u, -0.33),
    width: u => width(u) * 1.13, color: 'dark', alpha: fx.look.solid ? 1 : 0.58 });
  fx.ribbon({ ...hose, name: 'jacket', path: (s, u) => point(s, u),
    width, color: 'secondary' });
  fx.ribbon({ ...hose, name: 'jacket', path: (s, u) => point(s, u, 0.1),
    width: u => width(u) * 0.7, color: 'primary' });
  fx.ribbon({ ...hose, name: 'stripe', path: (s, u) => point(s, u, 0.22),
    width: u => width(u) * stripe, color: 'accent' });

  // Crimp sleeve and twin retaining bands ride the cut end, not the floor.
  function collar(start: number, end: number, diameter: number, color: 'secondary' | 'accent' | 'core', lift = 0) {
    fx.ribbon({ ...common, name: 'fitting', segments: 6, color,
      path: (s, u) => point(start + s * (end - start), u, lift),
      width: u => width(u) * diameter });
  }
  collar(0.951, 1, 1.53, 'secondary');
  collar(0.955, 0.993, 1.16, 'accent', 0.08);
  collar(0.958, 0.989, 0.24, 'core', 0.31);
  collar(0.962, 0.967, 1.47, 'secondary');
  collar(0.986, 0.992, 1.56, 'core');
  // A short cuff marks the inner end as it sweeps into the shrinking opening.
  function cuff(end: number, diameter: number, color: 'secondary' | 'accent') {
    fx.ribbon({ ...common, name: 'fitting', segments: 8, color,
      path: (s, u) => {
        const t = tension(u);
        const arc = turn * (coils + 0.83 * t * pull) * (0.32 - 0.21 * pull * t);
        return point(s * 0.86 * bore * end / arc, u);
      }, width: u => width(u) * diameter });
  }
  cuff(1.12, 1.18, 'secondary');
  cuff(0.72, 1.04, 'accent');
  fx.sound('hit', { at: time * finish, volume: 0.33, pitch: 0.83 });
}

export default defineEffect({
  id: 'ambient.floor-hose-cinch', title: 'Coiled tube tightening on the floor', category: 'ambient',
  use: 'Play at the centre of a loose hose on the floor as a tug on the coupling draws the turns tight.',
  find: {
    en: ['coiled tube tightening on floor', 'floor hose pulled tight', 'flat tubing spiral cinching in', 'hose coil contracting'],
    zh: ['地面上的盘管收紧', '软管盘圈缩紧', '拉紧地上的水管'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1.8, kind: 'cord', objects: [],
  extent: 1.94, extentMax: 2.96,
  params: {
    radius: { default: 1.75, min: 1.2, max: 2.25, about: 'Outer radius of the loose hose in ground units.' },
    bore: { default: 0.104, min: 0.074, max: 0.125, about: 'Tube thickness as a fraction of the starting radius.' },
    coils: { default: 2.1, min: 1.55, max: 2.6, about: 'Number of turns lying loose on the floor.' },
    pull: { default: 0.89, min: 0.54, max: 1, about: 'How far the fitting slides and the centre closes.' },
    depth: { default: 0.69, min: 0.55, max: 0.95, about: 'Front to back proportion of the floor coil.' },
    finish: { default: 0.61, min: 0.4, max: 0.71, about: 'Fraction of the play when the hose catches tight.' },
    lead: { default: 0.65, min: 0.46, max: 0.84, about: 'Loose length beyond the outer bend in coil radii.' },
    stripe: { default: 0.24, min: 0.12, max: 0.38, about: 'Width of the tracer stripe relative to the tube.' },
  },
  variants: {
    airLine: { about: 'A slender blue air line takes up slack in a quick tug.', colors: ['#339eea', '#183673', '#9defff'],
      params: { bore: 0.076, coils: 2.55, finish: 0.42, pull: 1 } },
    fireHose: { about: 'A thick red hose drags slowly into a broad double loop.', colors: ['#df4631', '#802034', '#ffcf58'],
      params: { bore: 0.124, coils: 1.62, lead: 0.81, finish: 0.7, stripe: 0.34 }, speed: 0.82 },
    overhead: { about: 'A nearly round coil with a short tail for top-down views.',
      params: { depth: 0.95, lead: 0.47, pull: 0.7, coils: 2.35 }, scale: 0.83 },
  },
  build, reduced: build,
});
