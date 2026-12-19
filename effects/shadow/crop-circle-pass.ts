import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { cropBed, cropCanopy, cropProjection } from '../../shapes/crop-circle-pass.ts';

export default defineEffect({
  id: 'shadow.crop-circle-pass',
  title: 'Round shadow over crops',
  category: 'shadow', kind: 'shadow', objects: ['furrows', 'plants'],
  use: 'Center on a planted field as something overhead casts one moving circle of shade across the rows.',
  find: {
    en: ['moving dark circle over crops', 'round shadow crossing a field', 'circular shade over wheat', 'passing shadow on farm rows'],
    zh: ['圆形阴影掠过庄稼', '农田上移动的黑影', '麦田上方的圆影', '扫过田垄的阴影'],
  },
  events: ['weather.thunder'], timing: 'once', duration: 3.6, extent: 3.2, extentMax: 4.2,
  params: {
    size: { default: 3.2, min: 2.3, max: 4.2, about: 'Half span of the crop bed in ground units.' },
    count: { default: 7, min: 5, max: 9, about: 'Number of planted furrows across the bed.' },
    growth: { default: 0.94, min: 0.68, max: 1.09, about: 'Spread of the leaves within each planting.' },
    bloom: { default: 0, min: 0, max: 1, about: 'Size of the flower heads, with 0 for ears of grain instead.' },
    radius: { default: 0.355, min: 0.21, max: 0.46, about: 'Outer radius of the moving circle relative to the half span.' },
    softness: { default: 0.23, min: 0.05, max: 0.54, about: 'Fraction of the radius taken by the soft edge.' },
    slope: { default: -0.16, min: -0.32, max: 0.32, about: 'Vertical offset at the right end of the crossing, opposite at the left.' },
    crossing: { default: 0.82, min: 0.56, max: 0.95, about: 'Fraction of the play spent moving between field edges.' },
  },
  variants: {
    lanternFlowers: {
      about: 'A single circle of warm lantern light sweeps gently across a bed of open flowers.',
      params: { bloom: 1, count: 5, slope: 0.19, softness: 0.48, crossing: 0.91 },
      parts: { furrows: { colors: ['#323145', '#18192d', '#59404d'] }, plants: { colors: ['#55a780', '#20545a', '#ff9bb2'] },
        circle: { colors: ['#ffab32', '#ff7720', '#ffe09d'], blend: 'add' } },
    },
    eclipse: {
      about: 'A large soft shadow rolls slowly and level across young, widely spaced grain.',
      speed: 0.72, params: { growth: 0.75, count: 5, slope: 0, radius: 0.46, softness: 0.44 },
    },
    flyover: {
      about: 'A small sharply defined shadow darts diagonally across closely spaced rows.',
      speed: 1.5, params: { crossing: 0.62, count: 9, slope: 0.31, radius: 0.22, softness: 0.08 },
    },
  },
  build(fx) {
    const { size, count, growth, bloom, radius, softness, slope, crossing } = fx.p as Record<
      'size' | 'count' | 'growth' | 'bloom' | 'radius' | 'softness' | 'slope' | 'crossing', number>;
    const seed = fx.rand.range(0.1, 9.9);
    const span = size * Math.sqrt(fx.intensity);
    const rows = Math.round(count);
    const calm = fx.reduced;
    const envelope = (u: number) => ease.smooth(clamp01(u / 0.13)) * ease.smooth(clamp01((0.97 - u) / 0.15));
    const reach = calm ? 0.15 : 0.98 - radius;
    const travel = (u: number) => {
      const t = clamp01((u - 0.49) / crossing + 0.5);
      return (1.52 * t + 0.48 * ease.smooth(t) - 1) * reach;
    };
    const bed = { dur: fx.duration, space: 'ground' as const, size: (u: number) => span * envelope(u), glow: 0 };
    const tinted = fx.recoloured('circle');
    const y = (u: number) => slope * travel(u) / 0.79 + 0.038 * Math.sin(seed + u * Math.PI);
    const disk = (u: number) => radius * ease.smooth(clamp01((u - 0.055) / 0.14)) * ease.smooth(clamp01((0.92 - u) / 0.14));
    const soil = fx.recoloured('furrows');
    fx.shape(cropBed, { ...bed, name: 'furrows', color: soil ? 'primary' : 'gold', color2: soil ? 'secondary' : 'good', color3: 'accent', p: { rows, seed } });
    fx.shape(cropCanopy, { ...bed, name: 'plants', color: fx.recoloured('plants') ? 'primary' : 'good',
      color2: 'secondary', color3: fx.recoloured('plants') ? 'accent' : 'gold', p: { rows, seed, growth, bloom, sway: calm ? 0 : 1 } });
    fx.shape(cropProjection, {
      ...bed, name: 'circle', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { x: travel, y, radius: disk, softness, tint: tinted ? 1 : 0.085 },
    });
    fx.sound('whoosh', { at: fx.duration * (0.49 - 0.29 * crossing), volume: 0.11, pitch: 0.63 });
  },
});
