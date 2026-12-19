import { defineEffect, keys, TAU } from '../../core/index.ts';
import { buckleFrame, buckleSand } from '../../shapes/sand-buckle-glints.ts';

type Controls = 'size' | 'spacing' | 'cant' | 'rail' | 'grit' | 'ripples' | 'flare' | 'polish' | 'passes';

export default defineEffect({
  id: 'ambient.sand-buckle-glints',
  title: 'Glinting brass buckles on sand',
  category: 'ambient',
  use: 'Place between two lost belt buckles on a beach or dune to draw attention to a clue.',
  find: {
    en: ['glinting brass buckles on sand', 'sunlight on belt buckles', 'shining metal clasps in beach sand', 'desert loot glint'],
    zh: ['沙地上闪光的黄铜带扣', '沙滩上的皮带扣', '金属搭扣反光', '沙漠宝物闪光'],
  },
  events: ['objective'],
  kind: 'glints',
  objects: ['sand', 'grains', 'buckles'],
  timing: 'loop', duration: 3, release: 0.56,
  extent: 2.25, extentMax: 2.88,
  params: {
    size: { default: 1.08, min: 0.8, max: 1.33, about: 'Scale of the buckles and their patch of sand.' },
    spacing: { default: 0.82, min: 0.74, max: 0.98, about: 'Horizontal distance from the centre to each clasp in buckle units.' },
    cant: { default: 0.33, min: 0.09, max: 0.65, about: 'Angle in radians at which the two buckles lie across the sand.' },
    rail: { default: 0.16, min: 0.11, max: 0.22, about: 'Thickness of the cast brass around each opening.' },
    grit: { default: 22, min: 12, max: 34, about: 'Grain count per half height of the sand bank.' },
    ripples: { default: 5, min: 2, max: 9, about: 'Number of wind ridges across the sand.' },
    flare: { default: 0.32, min: 0.16, max: 0.45, about: 'Reach of each four-point reflection from the rim.' },
    polish: { default: 0.88, min: 0.25, max: 1, about: 'Brightness of the travelling bands on the brass.' },
    passes: { default: 1, min: 1, max: 3, about: 'Whole cycles of sunlight across the pair per loop.' },
  },
  variants: {
    relic: {
      about: 'Wide tarnished copper clasps in coarse red sand catch a dull light.',
      colors: ['#dc8a48', '#6a352c', '#edb677', '#fff2bf'],
      params: { rail: 0.22, grit: 14, cant: 0.56, polish: 0.36, flare: 0.2 },
    },
    moonlit: {
      about: 'Pale silver fittings glimmer slowly on a dark blue shore.',
      colors: ['#92c9ec', '#293957', '#627faa', '#ebffff'], speed: 0.67,
      params: { spacing: 0.96, ripples: 3, rail: 0.12, cant: 0.18 },
    },
    treasure: {
      about: 'Quick bright flashes pick out heavy gold buckles in fine sand.',
      colors: ['#ffbe33', '#ab501c', '#ffe389', '#fffbe4'],
      params: { passes: 2, flare: 0.44, rail: 0.2, grit: 30, size: 1.24, polish: 1 },
    },
  },
  build(fx) {
    const { size, spacing, cant, rail, grit, ripples, flare, polish, passes } = fx.p as Record<Controls, number>;
    const close = { size: keys([0, 1], [0.16, 0.97], [0.57, 0.33], [0.84, 0]) };
    const bed = { grit, ripples, seed: fx.rand.next() * 4 };
    const width = size * (1.41 + spacing);
    const depth = size * 1.55;
    for (const name of ['sand', 'grains']) {
      const tinted = fx.recoloured(name);
      const base = name === 'grains' ? 'accent' : 'secondary';
      fx.shape(buckleSand, {
        name, space: 'ground', size: [width, depth], close,
        color: tinted ? (fx.recoloured(name, true) ? 'primary' : base) : 'gold',
        color2: tinted ? 'accent' : 'core', color3: tinted ? 'primary' : 'accent',
        p: { ...bed, grains: name === 'grains' ? 1 : 0, tinted: tinted ? 1 : 0 },
      });
    }
    const phase = fx.rand.next() * 0.09;
    const energy = Math.min(1.15, Math.sqrt(fx.intensity));
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const rot = side * cant + 0.15 * (fx.rand.next() - 0.5);
      const placement = { offsetX: side * spacing, offsetY: -side * 0.255, span: i === 0 ? 1.08 : 0.88, turn: rot };
      const box = [2.23 * size, depth] as const;
      const sweep = (u: number) => fx.reduced ? -0.16 + i * 0.36 :
        1.21 * Math.sin(TAU * (u * Math.round(passes) + phase + 0.23 * i));
      const settings = { ...placement, rail, sweep, polish, flare: flare * energy * (fx.reduced ? 0.62 : 1), angle: rot - 0.18 };
      fx.shape(buckleFrame, {
        name: 'buckles', space: 'ground', size: box, close,
        color: fx.recoloured('buckles') ? 'primary' : 'gold', color2: 'secondary',
        color3: fx.recoloured('buckles') ? 'core' : 'light',
        p: settings,
      });
      fx.shape(buckleFrame, {
        name: 'glints', space: 'ground', size: box, close, glow: 0.44,
        color: fx.recoloured('glints') ? 'primary' : 'light', color2: 'gold',
        p: { ...settings, glints: 1 },
      });
    }
    fx.sound('coin', { volume: 0.12, pitch: 1.22 });
  },
});
