import { defineEffect, fall } from '../../core/index.ts';

function clamp(t: number) {
  return Math.max(0, Math.min(1, t));
}

// Sample the broken edges by vertex, keeping each elbow sharp at full length.
type Point = [number, number];
function edge(points: Point[]) {
  return (s: number): Point => {
    const t = clamp(s) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(t));
    const a = points[i]!, b = points[i + 1]!;
    return [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)];
  };
}

export default defineEffect({
  id: 'ice.cracking-beam-trail',
  title: 'Cracking ice beam trail',
  category: 'ice',
  use: 'Play at the muzzle facing down the shot to freeze a strip of ice that splits into branching cracks behind the beam.',
  find: {
    en: ['cracking ice beam trail', 'freeze ray leaving fractured ice', 'frost laser fissures', 'splintering glacier wake'],
    zh: ['冰冻射线裂痕', '冰光束拖尾', '冰裂轨迹', '寒冰射线碎冰'],
  },
  events: ['hit.heavy'],
  elemental: true,
  timing: 'once',
  duration: 1.12,
  center: [2.8, 0],
  extent: 3.24,
  extentMax: 4.3,
  kind: 'branch',
  objects: [],
  params: {
    length: { default: 5.6, min: 4.3, max: 6.6, about: 'Distance the ice beam cuts from its source.' },
    width: { default: 0.32, min: 0.18, max: 0.52, about: 'Thickness of the bright advancing beam.' },
    travel: { default: 0.32, min: 0.21, max: 0.44, about: 'Seconds for the beam tip to cross the strip.' },
    count: { default: 9, min: 6, max: 12, about: 'Number of fracture sites along the frozen seam.' },
    crust: { default: 0.48, min: 0.29, max: 0.68, about: 'Depth of the faceted ice on each side of the cut.' },
    spread: { default: 1.25, min: 0.83, max: 1.72, about: 'Reach of the long forked cracks away from the shot.' },
    chips: { default: 10, min: 4, max: 18, about: 'Ice splinters scattered by the initial discharge.' },
  },
  variants: {
    needle: { about: 'A thin, fast shot leaves just a narrow scar and a few chips.', speed: 1.25, params: { width: 0.18, crust: 0.3, count: 6, spread: 0.87, chips: 4 } },
    glacier: { about: 'A heavy freeze rolls forward slowly, cracking a broad shelf of ice.', speed: 0.8, params: { width: 0.49, crust: 0.68, travel: 0.43, spread: 1.72, chips: 18 } },
    blackIce: { about: 'A violet ray cuts a dense web of sharp cracks without flying debris.', colors: ['#7668db', '#293280', '#c196ff', '#e0f9ff'], parts: { splinters: { off: true } }, params: { count: 12, crust: 0.35, spread: 1.46 } },
  },
  build(fx) {
    const { length, width, travel, crust, spread, chips } = fx.p;
    const n = Math.round(fx.p.count), step = length / n;
    const power = Math.sqrt(fx.intensity);
    const along = (s: number): Point => [s * length, 0];
    const tip = (u: number) => clamp(u / travel);
    const melt = (u: number) => clamp((u - 0.46) / 0.49);
    const spine: Point[] = [[0, 0]];
    for (let i = 0; i < n; i++) {
      spine.push([(i + 1) * step, i === n - 1 ? 0 : Math.sin(i * 4.1 + 1) * crust * 0.22]);
    }
    fx.ribbon({
      name: 'seam', dur: 1, path: edge(spine), head: tip, tail: melt,
      width: u => crust * power * 0.68 * clamp((0.97 - u) / 0.35),
      color: ['secondary', 'primary', 'secondary'], glow: 0.12,
    });

    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, x = s * length;
      const side = i % 2 ? -1 : 1;
      const at = s * travel;
      const size = 0.77 + 0.22 * Math.sin(i * 2.37 + 1.1);
      const depth = crust * size * side;
      const split = spread * side * (0.93 + 0.26 * Math.cos(i * 3.7));
      const slant = step * (0.55 + 0.21 * Math.sin(i * 1.63)) * (i % 3 === 1 ? -1 : 1);
      const fork = x - Math.sign(slant) * step * (0.42 + 0.22 * size);
      const life = 0.53 + s * (0.47 - travel);
      const freeze = (u: number) => clamp(u * 7) * clamp((0.97 - u) * 2.3);
      // Opposing facets meet on the seam and grow to different heights.
      for (const sign of [1, -1]) {
        const h = depth * (sign === 1 ? 1.22 : -0.93);
        const start = x - step * 0.56, end = x + step * 0.56;
        const peak = 0.39 + 0.24 * Math.cos(i * 2.3 + sign);
        const facet = (v: number) => Math.min(v / peak, (1 - v) / (1 - peak));
        fx.ribbon({
          name: 'ice', at, dur: life, segments: 8, path: (v, u) => [start + (end - start) * v, h * 0.46 * facet(v) * freeze(u)],
          width: u => Math.abs(h) * 1.18 * power * freeze(u), taper: facet,
          color: sign === 1 ? ['secondary', 'accent', 'core'] : ['core', 'accent', 'primary'], glow: 0.05,
        });
      }
      const elbow: Point = [x + slant * 0.74, split * 0.4];
      const crack = edge([[x - step * 0.21, 0], elbow, [x + slant * 0.28, split * 0.54],
        [x + slant * 0.87, split * 0.7], [x + slant * 0.64, split * 0.79], [x + slant, split]]);
      const breakAt = at + 0.055;
      const grow = (u: number) => (1 - Math.pow(1 - clamp(u * 2.85), 3)) * clamp((0.87 - u) / 0.39);
      fx.ribbon({
        name: 'cracks', at: breakAt, dur: life, segments: 10, path: crack, head: grow,
        width: u => 0.195 * power * clamp((0.98 - u) * 3), taper: v => 1 - v * 0.69,
        color: ['core', 'primary', 'secondary'], glow: 0.3,
      });
      fx.ribbon({
        name: 'cracks', at: breakAt + 0.044, dur: life - 0.044, segments: 6,
        path: edge([elbow, [x - slant * 0.37, split * 0.51], [x - slant * 0.24, split * 0.63], [fork, split * 0.78]]),
        head: u => grow(u) * clamp((0.72 - u) * 5), width: u => 0.13 * power * clamp((0.95 - u) * 3), taper: v => 1 - v * 0.79,
        color: ['accent', 'primary'], glow: 0.28,
      });
    }
    fx.sprites({
      name: 'splinters', sprite: 'shard', count: chips * fx.intensity,
      dir: 0, spread: 3.08, speed: [4.6, 8.6], gravity: 6, drag: 2.4, life: [0.29, 0.51],
      size: [0.068, 0.12], aspect: [1.45, 2.45], sizeOver: fall(0.31),
      color: ['core', 'accent', 'primary'], glow: 0.35,
    });
    // Sweep the core away before the fracture tips finish opening.
    for (const inner of [false, true]) {
      fx.ribbon({
        name: 'beam', dur: 1, segments: 4, path: along, head: tip, tail: u => clamp((u - 0.18) / travel),
        width: u => width * power * (inner ? 0.4 : 1) * clamp((travel + 0.18 - u) / 0.12),
        color: inner ? 'core' : ['primary', 'accent', 'accent'], glow: inner ? 0.72 : 0.32,
      });
    }
    fx.sound('hit');
    fx.feel({ shake: 0.08 });
  },
});
