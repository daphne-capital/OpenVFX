import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { sweepingAsh, uncoveredCoals } from '../../shapes/ash-swept-embers.ts';

const duration = 2.4;

export default defineEffect({
  id: 'fire.ash-swept-embers',
  title: 'Ash swept off live embers',
  category: 'fire',
  use: 'Place at the centre of a banked fire when a gust blows the ash aside and bares the glowing coals beneath.',
  find: {
    en: ['ash swept aside revealing embers', 'blow ash off hot coals', 'uncover a banked fire', 'rekindle a campfire', 'cinders under ash'],
    zh: ['吹开灰烬露出余火', '拂去炉灰', '露出炭火', '营火复燃', '灰下余烬'],
  },
  events: ['spawn'],
  elemental: true,
  timing: 'once', duration, extent: 2.25, extentMax: 3.2,
  kind: 'grains', objects: [],
  params: {
    radius: { default: 1.65, min: 1.1, max: 2.15, about: 'Half width of the ash bed in world units.' },
    depth: { default: 0.51, min: 0.32, max: 0.76, about: 'Depth of the bank relative to its width.' },
    sweep: { default: 1.04, min: 0.65, max: 1.36, about: 'Seconds for the gust to cross the bed.' },
    chunks: { default: 4.6, min: 2.7, max: 7.5, about: 'Number of coal fragments per bed radius.' },
    heat: { default: 1.18, min: 0.68, max: 1.65, about: 'Brightness and spread of the incandescent seams.' },
    count: { default: 70, min: 28, max: 116, about: 'Amount of loose ash picked up by the moving edge.' },
    gust: { default: 3.2, min: 1.6, max: 4.4, about: 'Launch speed of the windblown ash in units per second.' },
    sparks: { default: 21, min: 9, max: 42, about: 'Number of bright cinders released behind the ash.' },
  },
  variants: {
    hearth: { about: 'A slow breath uncovers a small pocket of deep red coals.', colors: ['#ed4921', '#9e2416', '#ffad37'], params: { radius: 1.22, sweep: 1.34, chunks: 3.2, count: 34, gust: 1.8 } },
    bellows: { about: 'A hard blast scatters flakes and fans a wide bed to yellow heat.', colors: ['#ff9125', '#cb2e10', '#fff292'], params: { radius: 2, depth: 0.38, sweep: 0.69, heat: 1.58, sparks: 40, gust: 4.2, count: 110 } },
    ghostFire: { about: 'A shower of pale blue sparks rises from fine spectral cinders.', colors: ['#3ebaff', '#4328ad', '#aefff2'], params: { chunks: 7.1, depth: 0.7, sparks: 36, count: 38 }, speed: 0.85 },
  },
  build(fx) {
    const { radius, depth, sweep, chunks, heat, count, gust, sparks } = fx.p as Record<
      'radius' | 'depth' | 'sweep' | 'chunks' | 'heat' | 'count' | 'gust' | 'sparks', number>;
    const calm = fx.reduced ? 0.38 : 1;
    const grain = fx.rand.range(0.2, 8);
    const span = radius / 0.86;
    const start = 0.14;
    const front = (u: number) => -1.15 + 2.5 * ease.smooth(clamp01((u * duration - start) / sweep));
    const spent = (u: number) => ease.smooth(clamp01((u - 0.68) / 0.29));
    const size = [span, span * depth] as const;
    const tinted = fx.recoloured('ash');
    fx.shape(uncoveredCoals, {
      name: 'coals', space: 'ground', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.24,
      p: { grain, front, chunks, spent, heat: u => heat * (1 - 0.72 * spent(u)) },
      alpha: keys([0, 1], [0.76, 1], [0.93, 0], [1, 0]),
    });
    fx.shape(sweepingAsh, {
      name: 'ash', space: 'ground', size, color: tinted ? 'primary' : 'core', color2: 'secondary', color3: 'accent', glow: 0,
      dur: start + sweep,
      p: { grain, front: u => front(u * (start + sweep) / duration), mound: gust * 0.024, tint: tinted ? 0.79 : 0.09 },
    });

    // Break the advancing lip into short launches. Each spark starts just behind its own flake cloud.
    const lanes = 7;
    for (let i = 0; i < lanes; ++i) {
      const t = 0.285 + i * 0.064;
      const at = start + sweep * t;
      const x = front(at / duration) * span;
      const height = depth * radius * Math.sqrt(Math.max(0.1, 1 - (x / radius) ** 2));
      const y = fx.rand.range(-0.16, 0.16) * height;
      const launch = gust * calm;
      fx.sprites({
        name: 'flakes', sprite: 'shard', at, emit: sweep * 0.09, count: count * fx.intensity / lanes,
        from: { shape: 'box', w: radius * 0.18, h: height * 1.25, at: [x, y] },
        life: [0.36, 0.74], dir: 0.80, spread: 1.12, speed: [launch * 0.7, launch * 1.26], gravity: 2.2, drag: 2.15,
        rot: [-1.6, 1.6], spin: [-9 * calm, 9 * calm], size: [0.045, 0.097], aspect: [1.15, 2.1],
        sizeOver: keys([0, 0.38], [0.15, 1], [0.54, 0.78], [1, 0]),
        color: ['secondary', 'primary', 'accent', 'core'], material: 'smoke', glow: 0,
      });
      fx.sprites({
        name: 'cinders', sprite: 'spark', at: at + 0.11, emit: 0.23, count: sparks * fx.intensity / lanes,
        from: { shape: 'box', w: 0.15 * radius, h: 0.68 * height, at: [x, y] },
        life: [0.46, 0.79], dir: 1.22, spread: 0.86, speed: [1.2 * calm, 2.6 * calm], drag: 1.65, gravity: -1.55 * calm,
        size: [0.047, 0.084], aspect: [1.2, 2.3], sizeOver: fall(0.34),
        color: ['core', 'accent', 'primary', 'secondary'], material: 'embers', glow: 0.88,
      });
    }
    // A band of bright grains rides the lip before the looser flakes fan out.
    fx.sprites({
      name: 'flakes', sprite: 'mote', at: start + 0.52 * sweep, emit: 0.14 * sweep,
      from: { shape: 'box', w: 0.19 * radius, h: 1.25 * depth * radius, at: [0.27 * radius, 0] },
      count: 0.42 * count * fx.intensity, life: [0.29, 0.58], size: [0.046, 0.091],
      dir: 0.42, spread: 0.92, speed: [gust * calm, gust * 1.35 * calm], drag: 2.4, gravity: 1.9,
      color: 'accent', sizeOver: fall(0.21), glow: 0.29,
    });
    fx.sound('whoosh', { at: start, volume: 0.35, pitch: 0.83 });
    fx.sound('pop', { at: start + 0.54 * sweep, volume: 0.23, pitch: 1.28 });
  },
});
