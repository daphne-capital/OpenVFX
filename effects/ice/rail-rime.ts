import { defineEffect, keys } from '../../core/index.ts';
import { railRime } from '../../shapes/rail-rime.ts';

export default defineEffect({
  id: 'ice.rail-rime',
  title: 'Frost creeping along wooden rails',
  category: 'ice',
  use: 'Place at the centre of a fence as a cold spell coats both rails from left to right.',
  find: {
    en: ['creeping frost along wooden rails', 'freeze fence', 'rime on timber', 'icy railing'],
    zh: ['木栏杆结霜', '冰霜蔓延', '冻结栅栏', '木头覆冰'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.4,
  extent: 1.6,
  extentMax: 2.12,
  kind: 'creep',
  objects: ['timber'],
  params: {
    span: { default: 1.55, min: 1, max: 2.05, about: 'Half length of the fence in world units.' },
    spacing: { default: 0.29, min: 0.2, max: 0.4, about: 'Distance from the centre to either rail.' },
    thickness: { default: 0.1, min: 0.06, max: 0.14, about: 'Half thickness of the wooden slats.' },
    travel: { default: 0.57, min: 0.32, max: 0.73, about: 'Fraction of the play spent freezing the rails.' },
    clusters: { default: 10, min: 6, max: 16, about: 'Number of branching frost sprays along each edge.' },
    needles: { default: 0.21, min: 0.1, max: 0.32, about: 'Length of the tallest ice needles.' },
  },
  variants: {
    hardFreeze: {
      about: 'A fast freeze leaves tall blue crystals along thick planks.',
      params: { travel: 0.34, needles: 0.32, thickness: 0.13, clusters: 15 },
      colors: ['#6dbbff', '#3158ba', '#efffff'],
    },
    morning: {
      about: 'Fine, pale rime creeps slowly over a short garden fence.',
      colors: ['#d2f6ff', '#7296b9', '#ffffff'],
      params: { span: 1.18, travel: 0.72, needles: 0.11, thickness: 0.07 },
    },
    bareIce: {
      about: 'Two widely spaced bands of frost for a fence already drawn by the game.',
      parts: { timber: { off: true } },
      params: { spacing: 0.38, clusters: 7, needles: 0.28 },
    },
    glowingCrystals: {
      about: 'Luminous cyan and violet crystals bloom and glow along dark wooden fence rails.',
      colors: ['#4ff8ff', '#a855f7', '#f0abfc'],
      glow: 3.5,
      intensity: 1.25,
      params: { span: 1.55, travel: 0.44, clusters: 12, needles: 0.32, thickness: 0.1 },
      parts: {
        timber: { colors: ['#754b2c', '#3d2211', '#9e6940'], brightness: 0.78 },
        frost: { colors: ['#38f2ff', '#9333ea', '#e879f9'], brightness: 1.15 },
        crystals: { colors: ['#5cf8ff', '#c026d3', '#f0abfc'], brightness: 1.35 },
      },
    },
  },
  build(fx) {
    const { span, spacing, thickness, travel, clusters, needles } = fx.p;
    const size = keys([0, 0], [0.065, span], [0.84, span], [1, 0]);
    const common = {
      dur: 2.4, size,
      p: { spacing, thickness, travel, clusters, needles, strength: Math.sqrt(fx.intensity) },
    };
    fx.shape(railRime, {
      ...common, name: 'timber', color: fx.recoloured('timber') ? 'primary' : 'gold',
      color2: fx.recoloured('timber') ? 'secondary' : 'gold',
      color3: fx.recoloured('timber') ? 'accent' : 'gold',
    });
    fx.shape(railRime, {
      ...common, name: 'frost', color: 'secondary', color2: 'primary', color3: 'core',
      p: { ...common.p, layer: 1 }, glow: 0.08,
    });
    fx.shape(railRime, {
      ...common, name: 'crystals', color: 'primary', color2: 'accent', color3: 'core',
      p: { ...common.p, layer: 2 }, glow: 0.23,
    });
    fx.sound('sweep', { at: 0.1, pitch: 1.28, volume: 0.24 });
    fx.sound('sparkle', { at: travel * 2.1, pitch: 1.6, volume: 0.43 });
  },
});
