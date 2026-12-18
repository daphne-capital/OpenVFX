import { defineEffect, ease, keys } from '../../core/index.ts';
import { waymark } from '../../shapes/sequential-floor-glyphs.ts';

export default defineEffect({
  id: 'arcane.sequential-floor-glyphs',
  title: 'Sequential glowing floor glyphs',
  category: 'arcane',
  use: 'Place at the middle of a hidden path to light its floor runes one at a time from the near end to the far end.',
  find: {
    en: ['sequential glowing floor glyphs', 'floor runes lighting up in order', 'magic stepping stone path', 'chain of luminous ground sigils', 'puzzle rune sequence'],
    zh: ['依次亮起的地面符文', '发光符印路径', '魔法踏步', '地板符号顺序点亮'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.4,
  extent: 3.5,
  extentMax: 5.2,
  elemental: true,
  kind: 'glyph',
  objects: [],
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of distinct inscriptions in the path.' },
    radius: { default: 0.89, min: 0.7, max: 1.04, about: 'Half width of each circular seal in ground units.' },
    spacing: { default: 1.5, min: 1.25, max: 1.9, about: 'Horizontal distance between consecutive seals.' },
    depth: { default: 1.1, min: 0.75, max: 1.6, about: 'Distance each new inscription steps away into the floor.' },
    sweep: { default: 1.08, min: 0.68, max: 1.42, about: 'Seconds from the first ignition to the last.' },
    weight: { default: 0.082, min: 0.06, max: 0.105, about: 'Thickness of the luminous strokes relative to each seal.' },
    sparks: { default: 6, min: 2, max: 10, about: 'Small flecks released when each rune is written.' },
  },
  variants: {
    temple: { about: 'Three heavy gold seals mark the steps of a temple lock.', colors: ['#ffc64f', '#ba572b', '#fff59d'], params: { count: 3, radius: 1.04, spacing: 1.85, weight: 0.1 }, speed: 0.8 },
    frostTrail: { about: 'Five closely spaced ice runes race across a frozen crossing.', colors: ['#80edff', '#3964ef', '#ceffff'], params: { count: 5, spacing: 1.28, depth: 0.86, radius: 0.71, sweep: 0.75, sparks: 10 }, speed: 1.2 },
    silentWard: { about: 'A steep violet path appears slowly without the scattered sparks.', colors: ['#c783ff', '#7954d8', '#ffb3ea'], params: { depth: 1.6, spacing: 1.25, sweep: 1.4 }, parts: { sparks: { off: true } }, volume: 0 },
  },
  build(fx) {
    const { count, radius, spacing, depth, sweep, weight, sparks } = fx.p as Record<'count' | 'radius' | 'spacing' | 'depth' | 'sweep' | 'weight' | 'sparks', number>;
    const n = Math.round(count);
    const first = fx.rand.int(5);
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const step = i - (n - 1) * 0.5;
      const pos: [number, number] = [step * spacing, step * depth];
      const at = t * sweep;
      const dur = 1.72 + t * 0.56 - at;
      const r = radius * (0.82 + 0.18 * k) * fx.rand.range(0.96, 1.04);
      const open = (u: number) => Math.min(1, u * dur / 0.24);
      const close = (u: number) => {
        const remaining = Math.min(1, (1 - u) * dur / 0.42);
        return remaining * remaining * (3 - 2 * remaining);
      };
      const size = (u: number) => 1.28 * r * (0.76 + 0.24 * ease.outCubic(open(u))) * close(u);
      const heat = (u: number) => Math.max(0, 1 - Math.abs(u * dur - 0.19) / 0.28);
      const stamp = { space: 'ground', pos, at, dur } as const;
      fx.shape(waymark, {
        ...stamp, name: 'settings', size: [size, u => size(u) * 0.8], rot: fx.rand.range(-0.12, 0.12),
        color: 'primary', color2: flat ? 'accent' : 'secondary', color3: flat ? 'secondary' : 'accent', glow: 0.48,
        p: { symbol: -1, weight, reveal: u => ease.outCubic(open(u)), heat },
      });
      fx.shape(waymark, {
        ...stamp, name: 'runes', size: [size, u => size(u) * 0.8],
        color: flat ? 'secondary' : 'accent', color2: 'core', color3: 'primary', glow: 0.56,
        p: { symbol: (first + i) % 5, weight, reveal: open, heat },
      });
      fx.sprites({
        name: 'sparks', space: 'ground', at: at + 0.12, count: sparks * fx.intensity,
        from: { shape: 'ring', r: r * 0.66, at: pos }, life: [0.26, 0.48],
        sprite: 'spark', speed: [0.42, 1.45], drag: 2.4, size: [0.036, 0.066], aspect: [1.2, 2.3],
        sizeOver: keys([0, 0], [0.18, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.85,
      });
      fx.sound('sparkle', { at: at + 0.1, pitch: 0.78 + 0.48 * t, volume: 0.28 });
    }
  },
});
