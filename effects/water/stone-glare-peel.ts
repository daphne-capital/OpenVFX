import { defineEffect, ease, TAU } from '../../core/index.ts';
import { shoalStone, shoalWater } from '../../shapes/water-stone-glare-peel.ts';

function phase(u: number, a: number, b: number): number {
  return ease.smooth(Math.max(0, Math.min(1, (u - a) / (b - a))));
}

export default defineEffect({
  id: 'water.stone-glare-peel', title: 'Water glare peeling off stones', category: 'water',
  use: 'Place over a shallow ford when the reflected sky slips away and shows the stones underfoot.',
  find: {
    en: ['peeling water glare revealing stones', 'riverbed revealed through glints', 'reflection rolls off pebbles', 'sun glare lifting from shallows'],
    zh: ['水面反光褪去露出石头', '浅滩眩光退去', '水下卵石显现', '河床倒影散开'],
  },
  events: ['water.splash'], timing: 'once', duration: 2.6, elemental: true,
  kind: 'reflect', objects: ['riverbed', 'stones'], extent: 2.5, extentMax: 3.2,
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.1, about: 'Half span of the patch of reflected sky.' },
    depth: { default: 0.69, min: 0.48, max: 0.9, about: 'Front to back span as a fraction of the width.' },
    count: { default: 10, min: 5, max: 13, about: 'Number of water-worn stones on the bed.' },
    stoneSize: { default: 1, min: 0.7, max: 1.19, about: 'Width of each cobble relative to its spacing.' },
    clearAt: { default: 0.65, min: 0.48, max: 0.78, about: 'Fraction of the play when the last glare lifts.' },
    feather: { default: 0.09, min: 0.035, max: 1.4, about: 'Spread of the clearing edge, from a sharp peel to an even fade.' },
    slant: { default: 0.48, min: -0.73, max: 0.73, about: 'Tilt of the peeling edge across the water.' },
    chop: { default: 0.88, min: 0.24, max: 1.4, about: 'Height of the uneven wavelets in the reflection.' },
    bands: { default: 6, min: 3, max: 10, about: 'Number of bright ripples across the shallows.' },
  },
  variants: {
    thinning: { about: 'The reflection thins evenly until a quiet bed of stones shows through.',
      params: { feather: 1.4, chop: 0.26, clearAt: 0.76, bands: 4 }, speed: 0.82, colors: ['#69c7ce', '#194258', '#d1bb8b', '#fff9df'] },
    sunset: { about: 'A low copper reflection slips sideways off a few broad stepping stones.',
      colors: ['#ec9362', '#403455', '#ffd17f', '#fff5df'], params: { slant: -0.71, depth: 0.52, count: 8, stoneSize: 1.15 } },
    riffle: { about: 'A fast current breaks the glare into fine silver ribbons above small gravel.',
      params: { count: 13, stoneSize: 0.81, chop: 1.38, bands: 10, clearAt: 0.51, depth: 0.83 }, speed: 1.27 },
  },
  build(fx) {
    const { radius, depth, count, stoneSize, clearAt, feather, slant, chop, bands } = fx.p as Record<
      'radius' | 'depth' | 'count' | 'stoneSize' | 'clearAt' | 'feather' | 'slant' | 'chop' | 'bands', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const seed = fx.rand.next() * TAU;
    const wave = (u: number) => seed + (fx.reduced ? 1.2 : 7.5) * u;
    const reveal = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.1) / (clearAt - 0.1)));
      return 0.74 * t + 0.26 * ease.smooth(t);
    };
    const span = (u: number) => r * phase(u, 0, 0.1) * (1 - phase(u, 0.79, 0.975));
    const water = {
      space: 'ground' as const, dur: fx.duration, glow: 0, size: [span, (u: number) => span(u) * depth] as const,
    };
    const ripples = { wave, seed, reveal, chop: fx.reduced ? chop * 0.35 : chop, bands, slant, feather };
    fx.shape(shoalWater, { ...water, name: 'riverbed', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...ripples, layer: 0 } });

    // A golden-angle packing puts the largest cobbles in the middle, with gravel at the shore.
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const angle = seed + i * 2.39996 + 0.15 * fx.rand.next();
      const distance = 0.69 * Math.sqrt((i + 0.18) / n);
      const x = distance * Math.cos(angle), y = distance * Math.sin(angle);
      const width = Math.min(0.82 - distance, stoneSize * (0.91 + 0.34 * fx.rand.next()) * (1 - distance * 0.57) / Math.sqrt(n));
      const height = width * (0.67 + 0.32 * fx.rand.next());
      const grain = fx.rand.next() * TAU;
      fx.shape(shoalStone, {
        name: 'stones', space: 'ground', dur: fx.duration, glow: 0,
        pos: u => [x * span(u), y * depth * span(u)], rot: 0.73 * Math.sin(grain),
        size: [u => span(u) * width, u => span(u) * depth * height],
        color: i % 3 === 0 ? 'secondary' : i % 3 === 1 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
        p: { wave, grain, wet: ripples.chop },
      });
    }
    fx.shape(shoalWater, { ...water, name: 'glare', color: 'primary', color2: 'secondary', color3: 'core',
      p: { ...ripples, layer: 1 } });
    fx.shape(shoalWater, { ...water, name: 'glints', color: 'primary', color2: 'core', color3: 'accent',
      glow: 0.36, p: { ...ripples, layer: 2 } });
    fx.sound('pop', { at: fx.duration * (0.12 + clearAt) * 0.5, volume: 0.16, pitch: 0.83 });
  },
});
