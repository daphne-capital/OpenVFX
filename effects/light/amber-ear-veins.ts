import { defineEffect } from '../../core/index.ts';
import { auricle } from '../../shapes/amber-auricle.ts';

export default defineEffect({
  id: 'light.amber-ear-veins',
  title: 'Amber veins glowing in ears',
  category: 'light',
  use: 'Centre between a character’s ears as heightened hearing sends warm light from the lobes through the cartilage.',
  find: {
    en: ['amber veins glowing in ears', 'glowing ear veins', 'pulsing ear capillaries', 'backlit ears', 'heightened hearing'],
    zh: ['耳朵里的琥珀色发光血管', '耳廓血管发光', '耳垂脉动', '透光的耳朵', '听觉强化'],
  },
  events: ['enemy.alert'],
  kind: 'glow', objects: ['ears', 'helix'],
  timing: 'sustained', duration: 2, release: 0.45,
  extent: 2, extentMax: 2.6,
  params: {
    radius: { default: 2, min: 1.3, max: 2.6, about: 'Half span of the pair including the space around the tips.' },
    spacing: { default: 0.49, min: 0.41, max: 0.54, about: 'Distance of each ear from the centre in radii.' },
    lean: { default: 0.13, min: -0.04, max: 0.24, about: 'Outward tilt of the upper ear relative to the lobe.' },
    gauge: { default: 0.023, min: 0.015, max: 0.038, about: 'Thickness of the main vein and its branches.' },
    forks: { default: 5, min: 3, max: 7, about: 'Number of vessels growing from each main vein.' },
    roll: { default: 0.094, min: 0.055, max: 0.14, about: 'Width of the rolled rim of the ear.' },
    surge: { default: 0.92, min: 0.25, max: 1.25, about: 'How much each passing pulse brightens and widens the vessels.' },
    travel: { default: 0.62, min: 0.34, max: 0.87, about: 'Fraction of each beat spent travelling from lobe to tip.' },
  },
  variants: {
    honey: { about: 'A slow warm honey glow fills broad channels in closely set ears.', colors: ['#ffb526', '#852e16', '#f77214', '#fff6bc'], params: { gauge: 0.034, spacing: 0.42, forks: 4 }, speed: 0.72 },
    frost: { about: 'Fine blue capillaries spread over upright ears in the cold.', colors: ['#79edff', '#302d75', '#5c91ee', '#ecffff'], params: { lean: 0, gauge: 0.016, forks: 7, roll: 0.06 } },
    alarm: { about: 'A quick crimson beat lights up splayed ears when danger is near.', colors: ['#ff5236', '#75203e', '#f32b5d', '#fff6d6'], speed: 1.48, params: { surge: 1.22, lean: 0.23, travel: 0.39, forks: 3 } },
  },
  build(fx) {
    const { radius, spacing, lean, gauge, forks, roll, surge, travel } = fx.p as Record<'radius' | 'spacing' | 'lean' | 'gauge' | 'forks' | 'roll' | 'surge' | 'travel', number>;
    const seed = fx.rand.range(0, 6.28);
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: (u: number) => Math.max(0, 1 - u * 1.72) ** 1.55 };
    const phase = (u: number) => (u - 0.5) / travel + 0.5;
    const p = { spacing, lean, gauge, forks: Math.round(forks), roll, seed, phase, surge: fx.reduced ? 0.22 * surge : surge };
    const common = { size, close, dur: 2 };
    fx.shape(auricle, {
      ...common, name: 'ears', color: fx.recoloured('ears') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
      p: { ...p, layer: 0 },
    });
    fx.shape(auricle, {
      ...common, name: 'helix', color: 'secondary', color2: fx.recoloured('helix') ? 'accent' : 'gold',
      p: { ...p, layer: 1 }, glow: 0.14,
    });
    fx.shape(auricle, {
      ...common, name: 'veins', color: fx.recoloured('veins') ? 'primary' : 'gold', color2: 'core', color3: fx.recoloured('veins') ? 'accent' : 'gold',
      p: { ...p, layer: 2 }, glow: 0.56,
    });
    fx.sound('sparkle', { volume: 0.2 });
  },
});
