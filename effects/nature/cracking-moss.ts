import { defineEffect } from '../../core/index.ts';
import { mossBanks, mossScroll, mossSlate, slateFracture } from '../../shapes/cracking-moss.ts';

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'nature.cracking-moss',
  title: 'Cracking, curling moss on stone',
  category: 'nature',
  use: 'Play at the centre of a weathered stone when its moss splits and the edges roll back.',
  find: {
    en: ['cracking curling moss on stone', 'moss peeling off rock', 'split moss carpet', 'mossy flagstone', 'curling lichen'],
    zh: ['石头上的青苔开裂卷曲', '苔藓剥落', '长满苔藓的石板', '岩石裂缝'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2.4,
  extent: 2.2,
  extentMax: 2.8,
  kind: 'peel',
  objects: ['stone'],
  params: {
    radius: { default: 2.2, min: 1.45, max: 2.8, about: 'Half size of the patch including its chipped margins.' },
    cushion: { default: 0.23, min: 0.15, max: 0.32, about: 'Breadth of the moss bank on either side of a split.' },
    gap: { default: 0.052, min: 0.023, max: 0.078, about: 'Width of the exposed fissure and its stone rim.' },
    curl: { default: 0.15, min: 0.085, max: 0.195, about: 'Radius of the rolled edges relative to the stone.' },
    count: { default: 4, min: 2, max: 6, about: 'Number of fronds that curl out of the mat.' },
    tuft: { default: 26, min: 13, max: 45, about: 'Number of tufts per unit of the moss pattern.' },
    spread: { default: 0.37, min: 0.23, max: 0.52, about: 'Fraction of the play taken by growth across the stone.' },
    knit: { default: 0, min: 0, max: 1, about: 'At 0 the mat splits open; at 1 moss fills a pre-existing crack.' },
  },
  variants: {
    greenFill: {
      about: 'Green moss grows into open stone cracks and knits the seams closed.',
      colors: ['#63b238', '#435263', '#c8ec59', '#e7ffba'],
      parts: { curls: { off: true } },
      params: { knit: 1, cushion: 0.15, spread: 0.51 },
    },
    dryLichen: {
      about: 'A thin ochre crust curls back quickly from a wide dry split.',
      colors: ['#e69334', '#754437', '#ffdf75', '#fff3b9'],
      params: { count: 3, gap: 0.072, cushion: 0.17, tuft: 40, spread: 0.25 }, speed: 1.3,
    },
    fernBed: {
      about: 'Thick banks of young moss lift six tight spirals in a slow wave.',
      params: { count: 6, cushion: 0.31, curl: 0.12, gap: 0.028, spread: 0.49 }, speed: 0.79,
    },
  },
  build(fx) {
    const { radius, cushion, gap, curl, count, tuft, spread, knit } = fx.p;
    const reach = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => reach * smooth(u / 0.135) * smooth((0.97 - u) / 0.23);
    const wave = (u: number) => smooth((u - 0.115) / spread);
    const green = fx.recoloured('moss') ? 'primary' : 'good';
    const dur = 2.4;
    fx.shape(mossSlate, {
      name: 'stone', dur, size, color: 'secondary', color2: 'core', glow: 0,
      p: { grain: fx.recoloured('stone') ? 0.14 : 0.82 },
    });
    fx.shape(slateFracture, {
      name: 'cracks', dur, size, color: 'secondary', color2: 'core', glow: 0,
      p: {
        reach: u => 0.99 * (knit + (1 - knit) * wave(u)),
        gap: u => gap * (0.47 + 0.53 * (knit + (1 - knit) * wave(u))),
      },
    });
    fx.shape(mossBanks, {
      name: 'moss', dur, size, color: green, color2: 'accent', color3: 'core', glow: 0,
      p: {
        reach: u => 1.05 * (1 - knit + knit * wave(u)), cushion, tuft,
        split: u => 0.99 * wave(u) - 0.026,
        opening: u => -0.049 + (gap * 1.25 + 0.049) * Math.sqrt(wave(u)) * (1 - knit),
      },
    });
    const roots = [-0.135, 0.42, -0.52, 0.082, 0.594, -0.36];
    for (let i = 0; i < Math.round(count); i++) {
      const x = roots[i]!;
      const turn = i % 2 === 0 ? 1 : -1;
      const y = 0.19*x + 0.054*Math.sin(11*x) + 0.027*Math.sin(24*x+0.8) - 0.035;
      const at = 0.14 + spread * (0.23 + 0.89 * Math.abs(x));
      const radius = curl * fx.rand.range(0.82, 1.07);
      fx.shape(mossScroll, {
        name: 'curls', dur, size, color: fx.recoloured('curls') ? 'primary' : 'good', color2: 'accent', color3: 'core', glow: 0,
        p: {
          baseX: x, baseY: y + turn * gap * (1.36 - knit), radius,
          hand: x < 0 ? -1 : 1, turn, roll: u => -0.12 + 1.12 * smooth((u - at) / 0.24),
        },
      });
    }
    fx.feel({ shake: 0.055 * (1 - knit) });
    fx.sound('hit', { at: 0.29, volume: 0.29, pitch: 0.72 });
  },
});
