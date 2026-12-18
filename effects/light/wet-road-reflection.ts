import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { wetRoadReflection } from '../../shapes/wet-road-reflection.ts';

type Params = 'width' | 'length' | 'spacing' | 'beam' | 'grain' | 'shimmer' | 'stripe' | 'flare';

function reflect(fx: Fx<Params>, calm: boolean): void {
  const { width, length, spacing, beam, grain, shimmer, stripe, flare } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const shared: ShapeSpec = {
    color: 'primary', space: 'ground', size: [width * k, length * k],
    close: { size: keys([0, 1], [0.36, 0.72], [0.8, 0]) },
  };
  const p = { spacing, beam, grain, shimmer: calm ? shimmer * 0.08 : shimmer, stripe, flare };
  fx.shape(wetRoadReflection, {
    ...shared, name: 'lanePaint', color: 'secondary', color2: 'primary',
    p: { ...p, pass: 0 }, glow: 0,
  });
  fx.shape(wetRoadReflection, {
    ...shared, name: 'reflection', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...p, pass: 1 }, glow: 0.24,
  });
  fx.shape(wetRoadReflection, {
    ...shared, name: 'glare', color: fx.recoloured('glare', true) ? 'primary' : 'core', color2: 'accent',
    p: { ...p, pass: 2 }, glow: 0.7,
  });
  fx.sound('rain', { loop: true, volume: 0.12 });
}

export default defineEffect({
  id: 'light.wet-road-reflection',
  title: 'Wet road reflection',
  category: 'light',
  use: 'Center on a rain-slick street for two wavering pools of reflected light between lane markings.',
  find: {
    en: ['blue grey road light reflection', 'wet asphalt glare', 'streetlights reflected in puddles', 'headlights on rainy pavement'],
    zh: ['蓝灰色道路灯光倒影', '雨夜路面反光', '湿沥青路面', '车灯倒影'],
  },
  events: ['weather.rain'],
  kind: 'reflect',
  objects: ['lanePaint'],
  timing: 'loop',
  duration: 3,
  release: 0.5,
  extent: 2.3,
  extentMax: 3,
  params: {
    width: { default: 2.2, min: 1.6, max: 2.8, about: 'Half the width of the street in units.' },
    length: { default: 2.3, min: 1.55, max: 3, about: 'Half the length of the reflected scene in units.' },
    spacing: { default: 0.38, min: 0.29, max: 0.56, about: 'Distance of each reflection from the center line.' },
    beam: { default: 0.22, min: 0.14, max: 0.32, about: 'Spread of the light reflected across each lane.' },
    grain: { default: 27, min: 12, max: 45, about: 'Number of rough wet patches along the reflection.' },
    shimmer: { default: 1, min: 0.1, max: 1.45, about: 'Strength of the glimmer as the water moves.' },
    stripe: { default: 0.042, min: 0.024, max: 0.072, about: 'Thickness of the lane markings.' },
    flare: { default: 1, min: 0.65, max: 1.45, about: 'Size of the bright glint at the far end of each pool.' },
  },
  variants: {
    blueGrey: {
      about: 'Cool blue-grey pools stretch down a quiet street after a shower.',
      colors: ['#769cc1', '#40536c', '#b1c9dc', '#f0faff'],
      params: { length: 2.8, beam: 0.27, shimmer: 0.41 },
    },
    amber: {
      about: 'Warm street lamps cast broad patches of gold on uneven cobbles.',
      colors: ['#ffbc58', '#935530', '#ffe793', '#fff5cb'],
      params: { beam: 0.31, grain: 14, spacing: 0.51 },
    },
    brakeLights: {
      about: 'A pair of close red streaks glints behind a braking car.',
      colors: ['#f14432', '#951543', '#ff9a69', '#ffe4b4'],
      params: { spacing: 0.3, grain: 39, beam: 0.16, flare: 1.34 },
      parts: { lanePaint: { off: true } },
    },
    deckPuddle: {
      about: 'Shivering harbour light ripples across a rain puddle on a wet deck.',
      colors: ['#4ea3b8', '#1e3a4a', '#9ee0ed', '#eefcff'],
      speed: 1.75,
      params: { width: 2.35, length: 1.55, spacing: 0.29, beam: 0.32, grain: 44, shimmer: 1.45, flare: 0.72 },
      parts: { lanePaint: { off: true } },
    },
    goldSheen: {
      about: 'A glossy wet gold sheen throws warm specular glare across a slick lacquered surface.',
      colors: ['#ffd700', '#965d06', '#ffe96b', '#fff5b8'],
      glow: 1.25,
      intensity: 1.12,
      speed: 0.85,
      params: { width: 2.55, length: 1.65, spacing: 0.29, beam: 0.32, grain: 12, shimmer: 0.92, flare: 1.32 },
      parts: {
        lanePaint: { off: true },
        glare: { brightness: 1.08 },
      },
    },
    wetMudGlare: {
      about: 'Pale glints shift across two waterlogged ruts in brown mud.',
      colors: ['#805437', '#3c271b', '#c3b399', '#f1ede2'],
      glow: 0.26,
      speed: 1.35,
      params: { width: 2.65, length: 1.55, spacing: 0.29, beam: 0.32, grain: 15, shimmer: 1.45, flare: 0.65 },
      parts: { lanePaint: { off: true }, glare: { brightness: 0.62 } },
    },
    lightStreak: {
      about: 'Long bright streaks of passing lights smear across rain-slick road lanes.',
      colors: ['#fff0c4', '#415975', '#7ad9ff', '#ffffff'],
      glow: 1.32,
      intensity: 1.05,
      speed: 1.65,
      params: { width: 2.15, length: 2.65, spacing: 0.36, beam: 0.14, grain: 45, shimmer: 1.45, stripe: 0.036, flare: 1.38 },
      parts: {
        glare: { brightness: 1.15 },
      },
    },
  },
  build(fx) { reflect(fx, false); },
  reduced(fx) { reflect(fx, true); },
});
