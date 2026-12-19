import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import { inkSwift, wetSky } from '../../shapes/watercolor-flock.ts';

// Horizontal offset, height and apparent wingspan in a loose, receding flight.
const flight = [
  [0.12, -0.04, 1], [-0.24, 0.18, 0.72], [-0.34, -0.2, 0.64],
  [0.39, 0.22, 0.55], [0.02, 0.33, 0.47], [0.24, -0.32, 0.5],
  [-0.55, 0.02, 0.44], [-0.45, 0.31, 0.36], [0.55, -0.12, 0.42],
  [-0.08, -0.36, 0.39], [0.28, 0.43, 0.34], [-0.11, 0.02, 0.32],
] as const;

export default defineEffect({
  id: 'shadow.watercolor-flock', title: 'Bird silhouettes against watercolor', category: 'shadow',
  use: 'Place in an open sky for a flock of swifts crossing a spreading watercolor wash at a scene change.',
  find: {
    en: ['bird silhouettes against purple watercolor', 'watercolour sky with birds', 'ink swifts in flight', 'flock over a wet paint wash', 'birds on violet painted paper'],
    zh: ['紫色水彩背景上的飞鸟剪影', '水彩天空鸟群', '水墨飞燕', '掠过晕染画面的群鸟'],
  },
  events: ['attack.warning'], timing: 'once', duration: 3.6,
  extent: 3.2, extentMax: 4.4, kind: 'flock', objects: ['wash'],
  params: {
    radius: { default: 3.2, min: 2.2, max: 4.4, about: 'Half-width of the wet paper in world units.' },
    count: { default: 8, min: 3, max: 12, about: 'Number of swifts in the flight.' },
    span: { default: 0.235, min: 0.16, max: 0.29, about: 'Wingspan of the nearest bird relative to the wash width.' },
    beats: { default: 4.2, min: 1.5, max: 7, about: 'Wing beats during the crossing.' },
    spread: { default: 1, min: 0.7, max: 1.15, about: 'Vertical spread of the birds and their wash.' },
    tooth: { default: 1, min: 0.45, max: 1.4, about: 'Roughness of the paper grain and bleeding edges.' },
    pool: { default: 1, min: 0.4, max: 1.5, about: 'Depth of pigment pooled along the wet strokes.' },
    slope: { default: 0.24, min: -0.26, max: 0.43, about: 'Climb per unit of horizontal travel.' },
  },
  variants: {
    violet: { about: 'Deep violet and lilac washes frame a slow flight at dusk.', colors: ['#c49aea', '#62409e', '#9847b1'], params: { beats: 2.6, pool: 1.24 }, speed: 0.84 },
    migration: { about: 'A dozen small distant birds climb across a broad, grainy wash.', params: { count: 12, span: 0.17, slope: 0.41, spread: 1.14, tooth: 1.37 } },
    dawn: { about: 'Three broad wings dive through a narrow band of peach and rose.', colors: ['#ffdcac', '#b04d76', '#f58b77'], params: { count: 3, span: 0.28, slope: -0.23, spread: 0.78 }, speed: 1.18 },
  },
  build(fx) {
    const { radius, count, span, beats, spread, tooth, pool, slope } = fx.p as Record<
      'radius' | 'count' | 'span' | 'beats' | 'spread' | 'tooth' | 'pool' | 'slope', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const smooth = (v: number) => ease.smooth(clamp01(v));
    const open = (u: number) => smooth(u / 0.18) * smooth((0.98 - u) / 0.19);
    fx.shape(wetSky, {
      name: 'wash', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => r * open(u), p: { spread, tooth, pool, soak: u => calm ? 0.45 : u },
    });
    for (let i = Math.round(count) - 1; i >= 0; i--) {
      const [offset, height, scale] = flight[i]!;
      const name = i < 2 ? 'swifts' : 'flock';
      const phase = fx.rand.range(0, TAU);
      const drift = fx.rand.range(-0.038, 0.038);
      const speed = (calm ? 0.24 : 1.95) * (0.78 + 0.22 * scale);
      const beat = (u: number) => phase + TAU * u * beats * (1.18 - scale * 0.23 + drift) * (calm ? 0.08 : 1);
      const travel = (u: number) => (u - 0.5) * speed;
      const x = (u: number) => travel(u) + offset + drift;
      const y = (u: number) => (height + 0.026 * Math.sin(beat(u) * 0.5)) * spread + slope * travel(u);
      const shade = fx.recoloured(name, true) ? 1 : 0.024 + 0.145 * (1 - scale);
      fx.shape(inkSwift, {
        name, color: i < 2 ? 'secondary' : 'primary', glow: 0,
        pos: u => [r * open(u) * x(u), r * open(u) * y(u)],
        size: u => {
          const edge = Math.hypot(0.96 * x(u), 1.24 * (y(u) - 0.13 * x(u)) / spread);
          return r * span * scale * open(u) * smooth((0.79 - edge) / 0.27);
        },
        rot: u => -0.24 + 0.23 * Math.sin(phase + u * (calm ? 0.36 : 4.7)),
        p: { lift: u => 0.22 + (calm ? 0.22 : 0.73) * Math.sin(beat(u)), bank: drift * 3, shade },
      });
    }
    fx.sound('whoosh', { at: 0.88, volume: 0.2, pitch: 0.72 });
  },
});
