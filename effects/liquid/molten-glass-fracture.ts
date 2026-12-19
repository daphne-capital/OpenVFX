import { defineEffect, ease } from '../../core/index.ts';
import { glassQuench } from '../../shapes/glass-quench.ts';

function phase(u: number, start: number, end: number) {
  return ease.smooth(Math.max(0, Math.min(1, (u - start) / (end - start))));
}

export default defineEffect({
  id: 'liquid.molten-glass-fracture',
  title: 'Molten glass cooling and cracking',
  category: 'liquid',
  use: 'Play at the point where molten glass hits a cold surface, spreads and develops branching stress fractures.',
  find: {
    en: ['molten glass cooling and cracking', 'thermal shock glass', 'glass crazing', 'hot glass fractures', 'glass splat hardening'],
    zh: ['熔融玻璃冷却开裂', '玻璃热冲击', '玻璃液凝固龟裂', '玻璃炸裂纹'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.6, extent: 1.85, extentMax: 2.4,
  kind: 'branch', objects: [],
  params: {
    radius: { default: 1.8, min: 1.2, max: 2.28, about: 'Half width of the spread glass including its longest lobes.' },
    depth: { default: 0.75, min: 0.44, max: 0.94, about: 'Depth of the pool as a fraction of its width.' },
    lobes: { default: 0.53, min: 0.1, max: 1, about: 'How far the hot fingers reach out from the lip.' },
    cooling: { default: 0.64, min: 0.41, max: 0.77, about: 'Fraction of the play before the last heat leaves the centre.' },
    cells: { default: 3.1, min: 1.9, max: 4.8, about: 'Density of stress centres across one glass radius.' },
    seam: { default: 0.018, min: 0.009, max: 0.032, about: 'Thickness of the fracture bevel as a fraction of the radius.' },
    shine: { default: 1, min: 0.6, max: 1.45, about: 'Breadth of the reflections on the curved glass.' },
    impact: { default: 0.16, min: 0.085, max: 0.25, about: 'Fraction of the play needed to flatten the bead.' },
  },
  variants: {
    darkSplat: {
      about: 'A hot bead pancakes into a wide splat and cools to dark glass without splitting.',
      colors: ['#ff5519', '#371840', '#ffbc42', '#fffae7'],
      params: { depth: 0.46, lobes: 1, cooling: 0.5, impact: 0.11, shine: 0.78 },
      parts: { fractures: { off: true } },
    },
    seaGlass: {
      about: 'A rounded green gather sets slowly with just a few broad fault lines.',
      colors: ['#17b797', '#164e64', '#adffe1', '#fffbee'], speed: 0.8,
      params: { depth: 0.93, lobes: 0.14, cells: 1.95, seam: 0.026, cooling: 0.75 },
    },
    iceShock: {
      about: 'A small blue glass button flash-cools into a dense mesh of hairline cracks.',
      colors: ['#6faeff', '#342073', '#71fafa', '#ecffff'], speed: 1.32,
      params: { radius: 1.32, cells: 4.7, seam: 0.011, cooling: 0.42, depth: 0.87 },
    },
  },
  build(fx) {
    const { radius, depth, lobes, cooling, cells, seam, shine, impact } = fx.p as Record<
      'radius' | 'depth' | 'lobes' | 'cooling' | 'cells' | 'seam' | 'shine' | 'impact', number>;
    const seed = fx.rand.range(0.2, 15);
    const scale = radius * Math.sqrt(fx.intensity);
    const spread = (u: number) => phase(u, 0, impact);
    const vanish = (u: number) => 1 - phase(u, 0.8, 0.975);
    const width = (u: number) => scale * vanish(u) * (1 - (fx.reduced ? 0.16 : 0.65) * (1 - spread(u))
      + (fx.reduced ? 0 : 0.055) * Math.sin(Math.PI * phase(u, impact * 0.55, impact + 0.1)));
    const height = (u: number) => scale * vanish(u) * (depth + ((fx.reduced ? depth : 0.56) - depth) * (1 - spread(u)));
    const heat = (u: number) => 1 - phase(u, impact * 0.78, cooling);
    const onset = cooling * 0.46;
    const front = (u: number) => Math.max(0, Math.min(1, (u - onset) / (0.49 + 0.12 * cooling)));
    const p = { seed, heat, spread, lobes, shine, front, cells, seam };
    const base = { space: 'ground', size: [width, height], dur: fx.duration } as const;
    fx.shape(glassQuench, { ...base, name: 'glass', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...p, layer: 0 } });
    const dyed = fx.recoloured('heat');
    fx.shape(glassQuench, { ...base, name: 'heat', color: dyed ? 'primary' : 'bad', color2: dyed ? 'secondary' : 'gold',
      color3: dyed ? 'accent' : 'gold', glow: 0.22, p: { ...p, layer: 1 } });
    fx.shape(glassQuench, { ...base, name: 'fractures', color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ...p, layer: 3 } });
    fx.shape(glassQuench, { ...base, name: 'reflections', color: 'primary', color2: 'accent',
      color3: fx.recoloured('reflections') ? 'core' : 'light',
      p: { ...p, layer: 2 } });
    fx.feel({ shake: 0.055 });
    fx.sound('hit', { at: impact * fx.duration * 0.36, volume: 0.32, pitch: 0.8 });
    fx.sound('hit', { at: (onset + 0.07) * fx.duration, volume: 0.21, pitch: 1.85 });
  },
});
