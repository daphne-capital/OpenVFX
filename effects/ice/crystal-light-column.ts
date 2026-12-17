import { defineEffect, bump, keys, ease, clamp01, type Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { frostPrism, frostShaft } from '../../shapes/crystal-light-column.ts';

type Controls = 'height' | 'width' | 'crystalSize' | 'spread' | 'thaw' | 'count' | 'poolRadius';

function column(fx: Fx<Controls>, calm: boolean) {
  const { height, width, crystalSize, spread, thaw, count, poolRadius } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const swell = 0.8 + 0.2 * k;
  const melt = (u: number) => clamp01((u - thaw) / (0.86 - thaw));
  const ripple = keys([0, 0.16], [0.18, 0.85], [0.84, 1], [0.97, 0]);
  const pool = (u: number) => poolRadius * swell * ripple(u) * (0.56 + melt(u) * 0.44);
  fx.shape(disc, {
    name: 'pool', space: 'ground', dur: 1.6, size: [u => pool(u) * 1.3, u => pool(u) * 0.442],
    color: 'secondary', color2: 'primary', p: { radius: 0.64, hole: -0.1, bloom: 0.3 },
  });
  fx.shape(ring, {
    name: 'ripples', space: 'ground', dur: 1.6, size: [u => pool(u) * 1.3, u => pool(u) * 0.442],
    color: 'accent', color2: 'core', p: { radius: u => 0.34 + 0.21 * melt(u), width: 0.115, bloom: 0.4 },
  });

  const reach = (u: number) => calm ? 1 : ease.outCubic(clamp01(u / 0.2));
  const close = (u: number) => calm ? 1 : 1 - clamp01((u - 0.77) / 0.15) ** 2;
  const opening = keys([0, 0], [0.22, 1.1], [0.33, 0.92], [0.65, 1], [0.92, 0]);
  fx.shape(frostShaft, {
    name: 'beam', at: 0.08, dur: 1.43,
    pos: u => [0, height * close(u) * (1 - reach(u) / 2)],
    // Reserve a margin on all four sides for the halo around the cut ends.
    size: [u => 1.34 * width * swell * opening(u), u => 1.34 * height * close(u) * reach(u) / 2],
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.5,
    p: { spine: u => 0.22 + (calm ? 0 : 0.06 * Math.sin(9 * u)) },
  });

  // Pivot each prism at its buried end so the tips sink as the pool spreads.
  for (const index of [0, -2, 2, -1, 1]) {
    const rank = Math.abs(index);
    const tilt = index * spread * 0.5 + fx.rand.range(-0.06, 0.06);
    const h = crystalSize * (1 - 0.19 * rank) * fx.rand.range(0.94, 1.06) * 0.5;
    const w = (0.43 - 0.04 * rank) * swell;
    const length = (u: number) => h * ease.outCubic(clamp01((u - rank * 0.025) / 0.2))
      * (1 - clamp01(melt(u) * (1 + rank * 0.1)));
    fx.shape(frostPrism, {
      name: 'crystals', dur: 1.6, rot: -tilt,
      pos: u => [index * 0.23 + Math.sin(tilt) * length(u) * 0.88,
        Math.cos(tilt) * length(u) * 0.88 - rank * 0.03],
      size: [u => w * Math.min(1, length(u) / (h * 0.48)), length],
      color: 'primary', color2: 'secondary', color3: 'core',
      p: { glint: u => calm ? 0.3 : 1.6 - u * 4.2 + rank * 0.24 },
    });
  }
  fx.sprites({
    name: 'splinters', sprite: 'shard', at: 0.19, count: count * fx.intensity, emit: 0.67,
    from: { shape: 'box', w: 2.3, h: 1.1, at: [0, crystalSize * 0.82] },
    life: [0.34, 0.56], dir: Math.PI / 2, spread: 1.55, speed: calm ? 0.4 : [1.2, 2.9],
    gravity: calm ? 0.8 : 4.5, spin: [-2, 2], size: [0.055, 0.11], aspect: [1.2, 2.1],
    sizeOver: bump(0.32), color: ['core', 'accent', 'primary'], glow: 0.6,
  });
  fx.sound('sweep', { at: 0.08, pitch: 1.32, volume: 0.5 });
  fx.sound('sparkle', { at: 0.29, pitch: 1.17, volume: 0.72 });
}

export default defineEffect({
  id: 'ice.crystal-light-column',
  title: 'Ice crystal light column',
  category: 'ice',
  use: 'Place at a frost spell target to strike a cluster of ice crystals with a vertical beam of light.',
  find: {
    en: ['ice crystal light beam column', 'frozen prism pillar', 'ice crystals melting under beam', 'frost ray'],
    zh: ['冰晶光柱', '寒冰射线', '光束融化冰晶'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 1.6, elemental: true,
  center: [0, 1.65], extent: 2.38, extentMax: 3.2,
  kind: 'lightcast', objects: ['crystals'],
  params: {
    height: { default: 3.9, min: 3.1, max: 4.7, about: 'Height of the shaft above the ice.' },
    width: { default: 0.81, min: 0.4, max: 1.35, about: 'Half width of the column including the outer rays.' },
    crystalSize: { default: 2, min: 1.25, max: 2.65, about: 'Height of the tallest ice crystal.' },
    spread: { default: 0.87, min: 0.35, max: 1.21, about: 'Outward tilt of the outer crystals in radians.' },
    thaw: { default: 0.64, min: 0.21, max: 0.73, about: 'Fraction of the play before the ice starts melting.' },
    count: { default: 23, min: 6, max: 46, about: 'Number of loose ice splinters in the beam.' },
    poolRadius: { default: 1.6, min: 0.8, max: 2.2, about: 'Radius of the meltwater as the crystals disappear.' },
  },
  variants: {
    melting: {
      about: 'A broad sunbeam melts the ice early and leaves a wide pool of water.',
      params: { thaw: 0.21, width: 1.19, poolRadius: 2.2, count: 9 }, speed: 0.76,
      colors: ['#7deaff', '#3161b3', '#dafaff'],
      parts: { beam: { colors: ['#ffcb62', '#ff914a', '#fff5c6'] } },
    },
    needle: {
      about: 'A fine ray lights a tight group of long violet ice needles.',
      params: { spread: 0.41, width: 0.43, crystalSize: 2.55, count: 12 }, hue: 75,
    },
    polarBurst: {
      about: 'A short green flash scatters fragments over a wide low crown of ice.',
      colors: ['#34ffc0', '#297ca1', '#79ffef'], speed: 1.42,
      params: { height: 3.2, width: 1.28, crystalSize: 1.34, spread: 1.17, count: 44 },
    },
    warmLight: {
      about: 'Warm golden light shines down through a tall cluster of pale blue ice crystals.',
      params: { thaw: 0.73, width: 1.12, crystalSize: 2.45, spread: 0.78, poolRadius: 0.95, count: 18 },
      colors: ['#8ceeff', '#2e6db8', '#e6fbff'],
      glow: 1.2,
      parts: {
        beam: { colors: ['#ffd270', '#ff8c3a', '#fff6d1'] },
        splinters: { colors: ['#fff4cc', '#ffbe66', '#9ceeff'] },
      },
    },
  },
  build(fx) { column(fx, false); },
  reduced(fx) { column(fx, true); },
});
