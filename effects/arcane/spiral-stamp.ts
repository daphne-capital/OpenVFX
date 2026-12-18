import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const tau = 2 * Math.PI;
const duration = 1.5;
const unit = (x: number) => Math.max(0, Math.min(1, x));

function stamp(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, turns, stroke, height, press, depth, points, scatter } = fx.p as Record<
      'radius' | 'turns' | 'stroke' | 'height' | 'press' | 'depth' | 'points' | 'scatter', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const count = Math.round(points);
    const inkLife = duration * 0.9;
    const landing = press / inkLife;
    const flat = fx.look.solid > 0;
    const release = (u: number) => ease.smooth(unit((u - 0.73) / 0.27));
    const settle = (u: number) => ease.smooth(unit((u / landing - 0.26) / 0.74));
    const pressure = (u: number) => Math.sin(Math.PI * unit((u - landing) / 0.14));
    const weight = (u: number) => size * stroke * ease.outCubic(unit(u / 0.12)) * (1 - release(u));

    // Project the same pen stroke through the tilt; the lower lip stays nearest the ground.
    function project(a: number, r: number, u: number): [number, number] {
      const up = (1 - settle(u)) * (calm ? 0.16 : 1);
      const angle = a + phase - up * 0.62;
      const span = size * r * (1 - 0.29 * up + (calm ? 0 : 0.055) * pressure(u));
      const tilt = depth + (1 - depth) * up - (calm ? 0 : 0.055) * pressure(u);
      return [Math.cos(angle) * span, height * size * up + Math.sin(angle) * span * tilt];
    }
    const curl = (s: number, u: number) => project((s - 1) * turns * tau, 0.044 + 0.89 * s, u);
    const head = (u: number) => calm ? 1 : 0.18 + 0.82 * ease.outCubic(unit(u / (landing * 0.69)));
    const tail = (u: number) => calm ? 0 : release(u);
    const nib = (s: number) => (0.56 + 0.57 * s) * Math.min(1, (1 - s) * 16);

    // A thin footprint shows where the upright seal is about to land.
    fx.ribbon({ dur: inkLife,
      name: 'footprint', space: 'ground', segments: 72,
      path: (s, u) => {
        const a = phase + s * tau;
        const r = size * (0.37 + 0.92 * ease.outCubic(unit((u - landing) / 0.23)));
        return [r * Math.cos(a), r * depth * Math.sin(a)];
      },
      width: u => weight(u) * (0.22 + 0.38 * pressure(u)) * (1 - ease.smooth(unit((u - landing) / 0.32))),
      taper: () => 1, color: 'secondary', glow: 0.32,
    });
    fx.ribbon({ dur: inkLife,
      name: 'spiral', path: curl, segments: 112, head, tail, taper: nib,
      width: u => weight(u) * (1 + 0.23 * pressure(u)),
      color: ['accent', 'primary', 'primary', 'secondary'], glow: flat ? 0 : 0.46,
    });
    fx.ribbon({ dur: inkLife,
      name: 'filament', path: curl, segments: 112, head, tail, taper: nib,
      width: u => weight(u) * (0.28 + 0.19 * pressure(u)),
      color: ['core', 'accent', 'core'], glow: 0.64,
    });

    // Short engraved arcs with a pointed stud in each break rotate with the glyph.
    for (let i = 0; i < count; i++) {
      const a = tau * i / count;
      const reach = fx.rand.range(0.074, 0.14);
      fx.ribbon({ dur: inkLife,
        name: 'border', segments: 18,
        path: (s, u) => project(a + (0.14 + 0.72 * s) * tau / count, 1.042, u),
        width: u => weight(u) * 0.68, taper: s => 0.24 + 0.76 * Math.sin(Math.PI * s),
        color: ['secondary', 'primary', 'accent'], glow: 0.45,
      });
      fx.ribbon({ dur: inkLife,
        name: 'points', segments: 4,
        path: (s, u) => project(a, 0.99 + (reach + 0.07 * pressure(u)) * 1.65 * s, u),
        width: u => weight(u) * 0.96, taper: s => 1 - Math.abs(2 * s - 1),
        color: ['primary', 'accent', 'core'], glow: 0.58,
      });
    }
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'flecks', at: press, emit: 0.055, sprite: 'spark', count: Math.round(scatter * fx.intensity / 2),
        from: { shape: 'line', from: [side * size * 0.7, 0], to: [side * size, 0] },
        life: [0.2, 0.41], dir: Math.PI / 2 - side * 0.56, spread: 0.56,
        speed: [0.52 * size, (calm ? 0.74 : 1.72) * size],
        drag: 2.4, gravity: 4.6 * size, size: [0.032 * size, 0.057 * size], aspect: [1.35, 2.3],
        sizeOver: fall(0.12), color: ['core', 'accent', 'primary'], glow: 0.68,
      });
    }
    fx.signal('land', press);
    fx.sound('hit', { at: press, pitch: 1.3, volume: 0.48 });
    fx.feel({ at: press, shake: 0.075 });
  };
}

export default defineEffect({
  id: 'arcane.spiral-stamp',
  title: 'Spiral ground seal',
  category: 'arcane',
  use: 'Place at the target’s feet to stamp a hovering spiral glyph flat against the floor when a spell lands.',
  find: {
    en: ['spiral symbol flattening onto ground', 'spiral glyph stamp', 'magic seal pressed flat', 'rune tipping onto floor'],
    zh: ['螺旋符号压平落地', '螺旋法印', '符文压向地面', '魔法印记落地'],
  },
  events: ['spell.cast'], timing: 'once', duration, elemental: true,
  extent: 1.97, extentMax: 2.78, center: [0, 0.65], kind: 'rings', objects: [],
  params: {
    radius: { default: 1.32, min: 0.86, max: 1.65, about: 'Radius of the seal once pressed flat.' },
    turns: { default: 2.14, min: 1.45, max: 2.65, about: 'Number of turns from the eye to the pen tip.' },
    stroke: { default: 0.108, min: 0.075, max: 0.134, about: 'Thickness of the spiral relative to its radius.' },
    height: { default: 0.92, min: 0.76, max: 1.1, about: 'Starting height of the eye in seal radii.' },
    press: { default: 0.71, min: 0.49, max: 0.86, about: 'Seconds until the seal contacts the floor.' },
    depth: { default: 0.42, min: 0.32, max: 0.56, about: 'Depth of the flattened impression relative to its width.' },
    points: { default: 6, min: 3, max: 9, about: 'Number of pointed ornaments around the rim.' },
    scatter: { default: 17, min: 6, max: 32, about: 'Number of loose sparks kicked up on contact.' },
  },
  variants: {
    wax: { about: 'A broad vermilion stamp lands quickly with a few flecks of gold.',
      colors: ['#f54533', '#9a1830', '#ffba47'], params: { turns: 1.52, stroke: 0.134, points: 4, press: 0.51, scatter: 8 } },
    moon: { about: 'A fine silver spiral hangs high before folding into a deep blue seal.',
      colors: ['#66afff', '#535be3', '#a5fff9'], params: { turns: 2.6, height: 1.09, stroke: 0.079, press: 0.86, points: 9, depth: 0.55 } },
    thorn: { about: 'A small green three-point sigil stamps a narrow mark with a spray of sparks.',
      colors: ['#6cdb5d', '#1b885b', '#ebff66'], params: { radius: 0.98, depth: 0.34, scatter: 30, points: 3 }, parts: { border: { off: true } } },
  },
  build: stamp(false), reduced: stamp(true),
});
