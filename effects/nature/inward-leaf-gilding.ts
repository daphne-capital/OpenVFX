import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { gildedLeaf } from '../../shapes/inward-leaf-gilding.ts';

const duration = 2.6;
const smooth = (u: number) => ease.smooth(clamp01(u));

// Ground positions, heading and relative size. Draw the broad centre blade last.
const litter = [
  [0.04, -0.06, 0.46, 1.18], [-0.67, 0.31, 2.15, 0.91], [0.52, -0.62, 3.24, 0.78],
  [0.37, 0.65, -0.47, 0.8], [-0.63, -0.55, -0.74, 0.69], [-0.22, 0.78, 0.46, 0.55],
  [0.82, -0.09, 1.12, 0.59],
] as const;

export default defineEffect({
  id: 'nature.inward-leaf-gilding', category: 'nature', title: 'Fallen leaves turning gold inward',
  use: 'Place on a patch of ground when a spell turns fallen leaves to gold from their edges to their veins.',
  find: {
    en: ['fallen leaves turning gold inward', 'leaf edges turning golden', 'gilding leaf litter', 'gold creeping from margin to midrib', 'autumn transmutation'],
    zh: ['落叶从边缘向内变金', '落叶镀金', '叶缘逐渐金黄', '金色蔓延到叶脉'],
  },
  events: ['spawn'], timing: 'once', duration, extent: 2.24, extentMax: 2.95,
  kind: 'sweep', objects: ['leaves'],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of fallen leaves on the ground.' },
    spread: { default: 1.65, min: 1.34, max: 2.04, about: 'Distance in units across a half patch of litter.' },
    leafSize: { default: 0.98, min: 0.74, max: 1.2, about: 'Half-length of a full leaf including its stalk.' },
    breadth: { default: 0.46, min: 0.32, max: 0.59, about: 'Blade width relative to its length.' },
    crossing: { default: 1.23, min: 0.75, max: 1.48, about: 'Seconds for the gilding to reach the heart of each leaf.' },
    seam: { default: 0.12, min: 0.05, max: 0.25, about: 'Width of the bright advancing seam relative to the blade half-width.' },
    flecks: { default: 4, min: 1, max: 8, about: 'Glints released per leaf as the gold closes over its veins.' },
  },
  variants: {
    trove: { about: 'A tight heap of broad leaves turns quickly to gold with a shower of glints.',
      params: { count: 7, breadth: 0.56, spread: 1.36, crossing: 0.78, flecks: 8 }, speed: 1.2 },
    frost: { about: 'A pale silver edge creeps slowly over three blue willow leaves.',
      colors: ['#c6f4ff', '#21498f', '#709fc9', '#f4ffff'], parts: { leaves: { colors: ['#3781a3', '#172f70', '#50cacb'] } },
      params: { count: 3, leafSize: 1.19, breadth: 0.33, crossing: 1.46, seam: 0.22 }, speed: 0.85 },
    copper: { about: 'A fine copper seam spreads over a loose scattering of small russet leaves.',
      colors: ['#fa9032', '#72233f', '#ef4933', '#ffec9f'], params: { count: 6, spread: 1.91, leafSize: 0.79, flecks: 2, seam: 0.06 } },
  },
  build(fx) {
    const { count, spread, leafSize, breadth, crossing, seam, flecks } = fx.p as Record<
      'count' | 'spread' | 'leafSize' | 'breadth' | 'crossing' | 'seam' | 'flecks', number>;
    const k = Math.sqrt(fx.intensity);
    for (let i = Math.round(count) - 1; i >= 0; i--) {
      const [px, py, angle, weight] = litter[i]!;
      const x = (px + fx.rand.range(-0.054, 0.054)) * spread * k;
      const y = (py + fx.rand.range(-0.054, 0.054)) * spread * k;
      const rot = angle + fx.rand.range(-0.33, 0.33);
      const radius = leafSize * weight * k * fx.rand.range(0.94, 1.05);
      const bend = fx.rand.range(-0.16, 0.16);
      const phase = fx.rand.range(0, 6.28);
      const delay = 0.29 + 0.13 * (px + 0.7) + fx.rand.range(0, 0.09);
      const size = (u: number) => radius * smooth((u * duration - i * 0.012) / 0.22)
        * smooth((2.55 - u * duration - i * 0.026) / 0.43);
      const progress = (u: number) => -0.05 + 1.24 * clamp01((u * duration - delay) / crossing);
      const shared = { dur: duration, pos: [x, y] as const, rot, size, space: 'ground' as const, glow: 0 };
      const tinted = fx.recoloured('leaves');
      fx.shape(gildedLeaf, { ...shared, name: 'leaves',
        color: tinted ? (i % 2 ? 'accent' : 'secondary') : 'good',
        color2: tinted ? (i % 2 ? 'secondary' : 'accent') : 'secondary', color3: 'accent',
        p: { breadth, bend, phase, tinted: tinted ? 1 : 0 } });
      const metal = fx.recoloured('gilding');
      fx.shape(gildedLeaf, { ...shared, name: 'gilding', color: 'gold', color2: metal ? 'secondary' : 'core', color3: 'accent',
        p: { breadth, bend, phase, overlay: 1, progress, seam, tinted: metal ? 1 : 0 } });
    }
    fx.sprites({ name: 'glints', space: 'ground', at: 0.36 + crossing * 0.68, emit: 0.44,
      from: { shape: 'disc', r: spread * k * 0.85 }, count: Math.round(count) * flecks * fx.intensity,
      sprite: 'flare', life: [0.26, 0.46], speed: [0.12, 0.42], drag: 2,
      size: [0.09 * leafSize * k, 0.2 * leafSize * k], sizeOver: u => Math.sin(Math.PI * u),
      color: ['gold', 'core', 'gold'], glow: 0.6 });
    fx.sound('whoosh', { at: 0.33, volume: 0.12, pitch: 1.24 });
  },
});
