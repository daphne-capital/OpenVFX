import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { brineStreak } from '../../shapes/water-dark-brine-streak.ts';

export default defineEffect({
  id: 'water.dark-brine-streak',
  title: 'Dark brine streak on water',
  category: 'water',
  use: 'Place on the water at a saltwater spill, with the current pointing along positive x, to leave a dark streak that drifts and mixes away.',
  find: {
    en: ['dark brine streak on water', 'black saltwater trail', 'dense brine drifting on the surface', 'dark saline plume', 'brackish streak in the current'],
    zh: ['水面上的深色卤水痕迹', '随水流漂移的盐水带', '浓盐水拖尾', '深色咸水扩散'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 4,
  extent: 2.8, extentMax: 3.7,
  kind: 'reflect', objects: [],
  params: {
    length: { default: 2.35, min: 1.65, max: 3, about: 'Half the length of the surface patch in units.' },
    width: { default: 0.23, min: 0.14, max: 0.28, about: 'Thickness of the concentrated brine before mixing.' },
    drift: { default: 0.68, min: 0.2, max: 1.2, about: 'Distance the patch travels downstream in units.' },
    bend: { default: 0.16, min: 0.05, max: 0.23, about: 'Height of the broad bends across the current.' },
    folds: { default: 5, min: 3, max: 8, about: 'Number of smaller folds in the salt front.' },
    shear: { default: 0.75, min: 0.15, max: 1, about: 'How strongly eddies pull at the two edges of the streak.' },
    flow: { default: 3.4, min: 1.3, max: 5.2, about: 'Travel of the wave pattern in radians over the spill.' },
  },
  variants: {
    seep: { about: 'A hairline leak spreads slowly through sheltered water.', speed: 0.72, params: { length: 1.75, width: 0.14, drift: 0.24, bend: 0.07, shear: 0.2 } },
    tidalRace: { about: 'A fast tide pulls the spill into a long line with ragged edges.', speed: 1.4, params: { length: 3, width: 0.18, drift: 1.2, flow: 5.2, shear: 1, folds: 8 } },
    mineralSpill: { about: 'A broad rust-coloured tongue of mineral water twists into a blue inlet.', colors: ['#ae6236', '#361a24', '#5e9b9b', '#fff3c2'], params: { width: 0.28, bend: 0.23, folds: 3, length: 2.05 } },
  },
  build(fx) {
    const { length, width, drift, bend, folds, shear, flow } = fx.p as Record<'length' | 'width' | 'drift' | 'bend' | 'folds' | 'shear' | 'flow', number>;
    const phase = fx.rand.angle();
    const motion = fx.reduced ? 0.18 : 1;
    const k = Math.sqrt(fx.intensity);
    const mix = (u: number) => ease.smooth(clamp01((u - 0.54) / 0.43));
    const open = (u: number) => ease.outCubic(clamp01(u / 0.37));
    const spread = (u: number) => ease.out(clamp01(u / 0.19)) * (1 - mix(u));
    const surface = {
      space: 'ground', glow: 0,
      pos: (u: number): [number, number] => [drift * motion * (u - 0.5), 0],
      size: [length, (u: number) => k * (1 - mix(u) ** 4)] as const,
    } as const;
    const current = {
      phase, bend, folds, shear,
      clock: (u: number) => motion * flow * u,
      width: (u: number) => width * spread(u),
      front: (u: number) => -0.48 + 1.4 * open(u),
      back: (u: number) => -0.92 + 1.5 * mix(u),
    };
    fx.shape(brineStreak, {
      ...surface, name: 'mixingEdge', color: 'primary', color2: 'accent',
      p: { ...current, pass: 0, shade: fx.recoloured('mixingEdge') ? 1 : 0.87 },
    });
    fx.shape(brineStreak, {
      ...surface, name: 'brine', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...current, pass: 1, shade: fx.recoloured('brine') ? 1 : 0.23 },
    });
    fx.shape(brineStreak, {
      ...surface, name: 'reflections', color: 'accent', color2: 'core',
      p: { ...current, pass: 2 },
    });
    fx.sound('rain', { volume: 0.13 });
  },
});
