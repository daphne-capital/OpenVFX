import { defineEffect, keys } from '../../core/index.ts';
import { bladeBevel } from '../../shapes/blade-bevel.ts';

export default defineEffect({
  id: 'light.coral-blade-bevel',
  title: 'Coral blade bevel glow',
  category: 'light',
  use: 'Centre on a blade pointing right to light just its cutting bevel while charged; hide the steel for an overlay on existing art.',
  find: {
    en: ['coral glow along blade bevel', 'salmon pink cutting edge', 'glowing sword grind', 'luminous knife edge', 'charged blade rim'],
    zh: ['刀刃斜面珊瑚色辉光', '剑刃发光', '粉橙色刀锋', '刀刃充能'],
  },
  events: ['charge.gather'],
  timing: 'sustained', duration: 2, attack: 0.14, release: 0.5,
  extent: 2.35, extentMax: 3.15,
  kind: 'glow', objects: ['steel'],
  params: {
    length: { default: 4, min: 2.6, max: 5.4, about: 'Blade length from heel to point in units.' },
    breadth: { default: 0.9, min: 0.62, max: 1.18, about: 'Height of the blade profile in units before tapering.' },
    bevel: { default: 0.21, min: 0.12, max: 0.32, about: 'Width of the polished cutting facet relative to blade breadth.' },
    sweep: { default: 0.26, min: 0.14, max: 0.46, about: 'Fraction of the blade that curves up to meet the spine.' },
    bloom: { default: 0.28, min: 0.14, max: 0.39, about: 'Reach of the light spilling below the cutting edge.' },
    count: { default: 3, min: 1, max: 6, about: 'Number of reflection bands crossing the grind.' },
    passes: { default: 1, min: 1, max: 3, about: 'Whole passes of the brightest edge reflection per cycle.' },
  },
  variants: {
    coral: {
      about: 'A broad salmon bevel with a peach hot line on deep plum steel.',
      colors: ['#ff685e', '#502644', '#ffa285', '#fff1cc'], params: { bevel: 0.27, bloom: 0.33, count: 2 },
    },
    scalpel: {
      about: 'A short, needle-fine edge with a single cool reflection for delicate blades.',
      colors: ['#70eaff', '#284776', '#a9ffef'], params: { length: 2.9, breadth: 0.63, bevel: 0.13, sweep: 0.43, count: 1 },
    },
    cleaver: {
      about: 'A deep heavy blade with a short nose and fast gold reflections.',
      colors: ['#ff922d', '#602e36', '#ffde75'], params: { breadth: 1.17, sweep: 0.15, passes: 2, count: 4, bevel: 0.31 },
    },
  },
  build(fx) {
    const { length, breadth, bevel, sweep, bloom, count, passes } = fx.p as Record<
      'length' | 'breadth' | 'bevel' | 'sweep' | 'bloom' | 'count' | 'passes', number>;
    const offset = fx.rand.next();
    const phase = (u: number) => offset + (fx.reduced ? 0 : u * Math.round(passes));
    const size = [length / 1.76, breadth] as const;
    const power = Math.min(1.28, Math.sqrt(fx.intensity));
    const p = { bevel, sweep, bloom, phase, count: Math.round(count), power, reach: 1 };
    const close = { size: keys([0, 1], [0.76, 1], [0.84, 0]), p: { reach: keys([0, 1], [0.73, 0]) } };
    const soft = fx.look.edge > 0.2;
    const warm = (part: string) => fx.recoloured(part) ? 'primary' : 'bad';

    fx.shape(bladeBevel, {
      name: 'spill', size, close, p: { ...p, layer: 1 }, color: warm('spill'), color2: 'accent',
      alpha: soft ? 0.57 : 1, glow: soft ? 0.83 : 0,
    });
    fx.shape(bladeBevel, {
      name: 'steel', size, close, p: { ...p, layer: 0 }, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    });
    fx.shape(bladeBevel, {
      name: 'bevel', size, close, p: { ...p, layer: 2 }, color: warm('bevel'),
      color2: fx.recoloured('bevel') ? 'accent' : 'gold', color3: 'secondary', glow: 0.26,
    });
    fx.shape(bladeBevel, {
      name: 'filament', size, close, p: { ...p, layer: 3 },
      color: fx.recoloured('filament', true) ? 'primary' : 'accent', color2: 'core', glow: 0.78,
    });
    fx.sound('charge', { loop: true, pitch: 1.28, volume: 0.12 });
  },
});
