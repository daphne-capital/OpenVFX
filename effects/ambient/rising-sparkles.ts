import { defineEffect, fade, keys } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function lift(fx: Builder, calm: boolean) {
  const { count, radius, rise, size, flutter, spacing, hollow } = fx.p as Record<'count' | 'radius' | 'rise' | 'size' | 'flutter' | 'spacing' | 'hollow', number>;
  const lift = -(calm ? 0.95 : rise);
  const scale = size / Math.sqrt(fx.look.chunk);
  const pulse = keys([0, 0], [0.11, 0.82], [0.36, 1], [0.76, 0.94], [1, 0]);
  // Give the three flights different starting radii. At full hollowness
  // every point in a flight starts on the same circumference.
  for (let band = 0; band < 3; band++) {
    const start = band * spacing;
    const width = radius * [0.84, 1, 0.7][band]!;
    const tint = (['primary', 'accent', 'secondary'] as const)[band]!;
    const n = Math.round(count * fx.intensity);
    const flight = {
      at: start, gravity: lift, life: [1.21, 1.12, 1.25][band]!,
      emit: 0.015 + (1 - hollow) * 0.24,
      from: { shape: 'ring' as const, r: width * (1 - (1 - hollow) * [0.5, 0.16, 0.67][band]!) },
      speed: [-width * (1 - hollow) * 0.46, width * (1 - hollow) * 0.34] as const,
      wobble: { amp: (calm ? 0.035 : flutter) * (1 - hollow * 0.95), freq: 1.2 },
    };
    fx.sprites({
      ...flight, name: 'dust', sprite: 'mote', count: n * (fx.look.theme.pixel > 0 ? 0.75 : 2),
      size: [0.035 * scale, 0.09 * scale], sizeOver: pulse,
      color: [tint, 'secondary', 'accent'], glow: 0.8, alphaOver: fade(0.14, 0.68),
    });
    fx.sprites({
      ...flight, name: 'stars', sprite: 'flare', count: n,
      rot: [-0.25, 0.25], size: [0.145 * scale, 0.285 * scale], sizeOver: pulse,
      color: [tint, 'primary', 'core', tint], glow: 0.9, alphaOver: fade(0.1, 0.32),
      each(p) {
        const beat = Math.sin((p.r[0] + p.u * (calm ? 0.5 : 1.8)) * Math.PI);
        p.size *= 0.38 + 0.85 * beat ** 4;
      },
    });
    fx.sprites({
      ...flight, name: 'diamonds', sprite: 'spark', count: Math.ceil(n * 0.55),
      size: [0.055 * scale, 0.11 * scale], aspect: 1.65, rot: Math.PI / 2,
      sizeOver: pulse, color: ['accent', tint, 'accent'], glow: 0.65, alphaOver: fade(0.18, 0.65),
    });
  }
  fx.sound('sparkle');
}

export default defineEffect({
  id: 'ambient.rising-sparkles',
  title: 'Rising sparkle cloud',
  category: 'ambient',
  use: 'Play at a reward or enchanted patch of ground to lift a cloud of twinkling stars into the air.',
  find: {
    en: ['sparkle cloud rising up', 'ascending glitter', 'floating star dust', 'magic sparkles drifting upward'],
    zh: ['星光云上升', '向上飘的闪光粒子', '升腾的星尘', '漂浮的魔法闪光'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration: 2.3,
  extent: 2.8, extentMax: 3.7, center: [0, 1.48],
  kind: 'glints', objects: [], elemental: true,
  params: {
    count: { default: 16, min: 8, max: 28, about: 'Number of twinkles per flight, with dust in proportion.' },
    radius: { default: 0.92, min: 0.5, max: 1.25, about: 'Half width of the cloud at launch.' },
    rise: { default: 3.1, min: 1.7, max: 3.9, about: 'Buoyant acceleration of the cloud.' },
    size: { default: 1, min: 0.7, max: 1.45, about: 'Scale of each glittering point.' },
    flutter: { default: 0.14, min: 0.03, max: 0.32, about: 'Sideways flutter of loose stars.' },
    spacing: { default: 0.18, min: 0.08, max: 0.31, about: 'Seconds between flights of stars.' },
    hollow: { default: 0.1, min: 0, max: 0.99, about: 'Fraction of each flight cleared at the center, from filled cloud to ring.' },
  },
  variants: {
    risingRings: { about: 'Three glowing hoops of sparkles rise in succession for a blessing.',
      colors: ['#ffd057', '#ff892e', '#fff49b'], params: { hollow: 0.99, spacing: 0.3, count: 24, radius: 0.83 } },
    fairyDust: { about: 'A slow, wide drift of small lilac and rose flecks hangs over a discovery.',
      colors: ['#fd78dc', '#9554ff', '#94f7ff'], speed: 0.75, params: { count: 26, size: 0.75, radius: 1.22, rise: 2.1 } },
    starSpout: { about: 'A narrow quick puff of large blue stars marks a small pickup.',
      colors: ['#42ecff', '#4284ff', '#a7ffd5'], speed: 1.35, params: { count: 9, radius: 0.52, size: 1.34, rise: 3.8, spacing: 0.1 } },
  },
  build(fx) { lift(fx, false); },
  reduced(fx) { lift(fx, true); },
});
