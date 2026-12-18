import { defineEffect, keys } from '../../core/index.ts';
import { grainSun } from '../../shapes/grain-sun.ts';

function surface(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: number) {
  const { radius, across, depth, blade, reach, gleam, rays } = fx.p as Record<'radius' | 'across' | 'depth' | 'blade' | 'reach' | 'gleam' | 'rays', number>;
  const size = radius * Math.sqrt(fx.intensity);
  const p = { across, depth, blade, reach, gleam, rays, calm, power: Math.sqrt(fx.intensity) };
  const close = { size: keys([0, 1], [0.35, 0.78], [0.85, 0], [1, 0]) };
  const base = { size, dur: 3, close, space: 'ground' as const };
  fx.shape(grainSun, {
    ...base, name: 'grains', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...p, pass: 0, dyed: fx.recoloured('grains') ? 1 : 0 },
  });
  fx.shape(grainSun, {
    ...base, name: 'reflections', color: fx.recoloured('reflections') ? 'primary' : 'gold',
    color2: 'accent', color3: 'core', glow: 0.35, p: { ...p, pass: 1 },
  });
  fx.shape(grainSun, {
    ...base, name: 'sunStars', color: fx.recoloured('sunStars') ? 'primary' : 'gold',
    color2: 'accent', color3: 'core', glow: 0.72, p: { ...p, pass: 2 },
  });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], {});
}

export default defineEffect({
  id: 'light.dark-grain-glints',
  title: 'Sunlight glints on dark grains',
  category: 'light',
  use: 'Place on a patch of black sand or gravel where sunlight catches a few shifting facets at a time.',
  find: {
    en: ['sunlight glints on dark grains', 'black sand sparkle', 'sunlit gravel', 'glittering mineral flakes'],
    zh: ['阳光照在深色颗粒上', '黑沙闪光', '砂砾反光', '矿砂闪烁'],
  },
  events: ['weather.rain'],
  timing: 'loop', duration: 3, release: 0.5,
  extent: 2.3, extentMax: 3.2,
  kind: 'glow', objects: ['grains'],
  params: {
    radius: { default: 2.3, min: 1.35, max: 3.2, about: 'Half-width of the sunlit patch in world units.' },
    across: { default: 8.2, min: 4.2, max: 12, about: 'Number of grain spacings along one radius.' },
    depth: { default: 0.68, min: 0.44, max: 1, about: 'Depth of the scatter relative to its width.' },
    blade: { default: 0, min: 0, max: 1, about: 'Taper into veined leaves with dew, or use 0 for plain mineral facets.' },
    reach: { default: 0.93, min: 0.68, max: 1.18, about: 'Size of each grain relative to its neighbours.' },
    gleam: { default: 0.18, min: 0.11, max: 0.34, about: 'Fraction of a cycle from first reflection to peak light.' },
    rays: { default: 1.15, min: 0.62, max: 1.72, about: 'Length of the four rays around each sun star.' },
  },
  variants: {
    wetLeaves: {
      about: 'Dew catches the sunlight on broad green leaves after a shower.',
      colors: ['#75cb43', '#14634a', '#cbf67a', '#ffffee'],
      params: { blade: 1, across: 4.5, reach: 1.14, depth: 0.92, gleam: 0.24, rays: 0.87 },
      parts: { sunStars: { colors: ['#ffeb99', '#ffe777', '#ffffff'] } },
    },
    ironSand: {
      about: 'Tiny silver points glitter close together in a narrow seam of iron sand.',
      colors: ['#718ca7', '#233353', '#b4ddff', '#ebfbff'], speed: 1.4,
      params: { across: 11.8, reach: 1.12, depth: 0.46, rays: 0.75, gleam: 0.27 },
    },
    goldRush: {
      about: 'Long warm rays pick out chunky flecks of gold in loose river gravel.',
      colors: ['#ce8527', '#683f27', '#ffdd67', '#ffffd0'], speed: 0.74,
      params: { across: 5.8, depth: 0.81, reach: 0.8, rays: 1.55, gleam: 0.29 },
    },
  },
  build(fx) { surface(fx, 0); },
  reduced(fx) { surface(fx, 1); },
});
