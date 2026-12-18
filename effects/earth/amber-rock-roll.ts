import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { amberSlab } from '../../shapes/amber-rock-roll.ts';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
type Control = 'count' | 'length' | 'depth' | 'thickness' | 'curl' | 'unroll' | 'chips';

function roll(calm: boolean) {
  return (fx: Fx<Control>) => {
    const { count, length, depth, thickness, curl, unroll, chips } = fx.p as Record<Control, number>;
    const links = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const pitch = length / links;
    const base = -0.5;
    const half = Math.max(0.56, (pitch + thickness) * 0.51 + depth * 0.52);
    const tint = fx.recoloured('panels');
    const bend = (i: number, t: number) => calm ? 0 : Math.max(0, i + 0.55 - links * t / unroll) * curl;
    for (let i = 0; i < links; i++) {
      const seat = (i + 0.55) * unroll / links;
      const grain = fx.rand.range(0, 1);
      const shrink = (t: number) => 1 - smooth((t - 1.22 - 0.28 * i / links) / 0.27);
      const weight = (t: number) => (calm ? smooth((t + 0.1 - seat * 0.5) / 0.38)
        : smooth(t / 0.13) * smooth((5.85 - bend(i, t)) / 1.3)) * shrink(t);
      // Alternate mineral beds along the path; keep the gold of unstyled stone.
      const bed = i % 3;
      fx.shape(amberSlab, {
        name: 'panels', dur: 1.8,
        pos: u => {
          const t = 1.8 * u;
          const opening = calm ? 1 : smooth(t / 0.13);
          const inset = calm ? 0 : 0.8 * pitch * (1 - smooth(t * links / (2 * unroll)));
          let px = -length * 0.5 + inset;
          let py = base;
          for (let j = 0; j <= i; j++) {
            const a = bend(j, t);
            const w = pitch * opening * (i === j ? 0.5 : 1);
            px += w * Math.cos(a);
            py += w * Math.sin(a);
          }
          return [px * k, py * k];
        },
        size: u => k * half * weight(u * 1.8),
        color: !tint ? 'gold' : bed === 1 ? 'secondary' : bed === 2 ? 'accent' : 'primary',
        color2: tint && bed === 1 ? 'primary' : 'secondary', color3: tint ? 'accent' : 'core',
        p: { angle: u => bend(i, u * 1.8), half: pitch * 0.474 / half, depth: depth / half,
          thick: thickness * (0.45 + grain * 0.1) / half, grain,
          heat: u => 1 - smooth(Math.abs(1.8 * u - seat) / 0.21) },
      });
    }
    // Batch the chips after the solid faces, so even the foremost slab sheds visible grit.
    for (let i = 0; i < links; i++) {
      const seat = (i + 0.55) * unroll / links;
      const x = -length * 0.5 + (i + 0.5) * pitch;
      fx.ribbon({ name: 'joints', at: seat, dur: 1.65 * unroll / links,
        path: s => [(x + pitch * 0.46 + (s - 0.5) * depth * 0.68) * k, (base + thickness * 0.5 + (s - 0.5) * depth) * k],
        width: u => 0.085 * k * (1 - u) ** 2, color: ['accent', 'core', 'primary'], glow: 0.6,
      });
      if (i % 2 === 0 || i === links - 1) fx.sound('hit', { at: seat, volume: 0.23, pitch: 0.65 + i * 0.035 });
    }
    for (let i = 0; i < links; i++) {
      const x = -length * 0.5 + (i + 0.5) * pitch;
      fx.sprites({ name: 'chips', at: (i + 0.55) * unroll / links, sprite: 'shard', count: Math.round(chips * fx.intensity), life: [0.18, 0.39],
        from: { shape: 'point', at: [(x - depth * 0.34) * k, (base - depth * 0.5 - thickness * 0.38) * k] },
        dir: 1.38, spread: 3.3, speed: [1.4 * k, 2.8 * k], gravity: 9 * k, drag: 1.4,
        size: [0.052 * k, 0.11 * k], sizeOver: u => 1 - u * u, color: ['core', 'gold', 'secondary'],
      });
    }
    fx.feel({ at: unroll * 0.94, shake: 0.08 });
  };
}

export default defineEffect({
  id: 'earth.amber-rock-roll',
  title: 'Amber rock panels unrolling',
  category: 'earth',
  use: 'Place at the midpoint of a temporary stone crossing as the curled leading edge lays a path to the right.',
  find: {
    en: ['rock panels unrolling in amber', 'unfurl stone bridge', 'rolling slab path', 'hinged flagstones', 'golden rock scroll'],
    zh: ['琥珀色岩板展开', '石桥铺开', '卷曲石板路', '金色岩石卷轴'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.8,
  extent: 3.1,
  extentMax: 3.95,
  kind: 'peel',
  objects: [],
  params: {
    count: { default: 8, min: 6, max: 10, about: 'How many separate rock panels form the crossing.' },
    length: { default: 4.8, min: 3.6, max: 6, about: 'Length of the path once the last joint settles.' },
    depth: { default: 1.1, min: 0.68, max: 1.45, about: 'Projected depth of the exposed stone faces.' },
    thickness: { default: 0.26, min: 0.16, max: 0.4, about: 'Thickness of the broken edge of each panel.' },
    curl: { default: 0.82, min: 0.71, max: 1.34, about: 'Angle in radians between links at the leading curl.' },
    unroll: { default: 1, min: 0.72, max: 1.18, about: 'Seconds taken to lay the stone from left to right.' },
    chips: { default: 5, min: 2, max: 10, about: 'Pebbles shaken free when a panel seats.' },
  },
  variants: {
    amber: { about: 'Warm amber slabs unfurl slowly into a broad ceremonial crossing.', colors: ['#ffb328', '#8d4013', '#fff19a'], params: { depth: 1.42, unroll: 1.16, count: 7 } },
    basalt: { about: 'Six thick blocks of dark volcanic stone slam into place with showers of cinders.', colors: ['#776c80', '#352a41', '#ff6c20'], params: { count: 6, thickness: 0.39, chips: 10, unroll: 0.75 } },
    jade: { about: 'Thin jade tiles roll into a narrow footpath with a tight curl.', colors: ['#65dfaf', '#106366', '#e6ffad'], params: { count: 10, curl: 1.3, depth: 0.74, thickness: 0.18 } },
  },
  build: roll(false),
  reduced: roll(true),
});
