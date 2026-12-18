import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { mossHill, rollingVeil, tuftWalker } from '../../shapes/ambient-mist-climbers.ts';

type Params = 'count' | 'size' | 'rise' | 'hop' | 'pace' | 'fogDepth' | 'drift';

function buildScene(calm: boolean) {
  return function build(fx: Fx<Params>) {
    const { count, size, rise, hop, pace, fogDepth, drift } = fx.p as Record<Params, number>;
    const n = Math.min(5, Math.max(2, Math.round(count * Math.sqrt(fx.intensity))));
    const phase = fx.rand.range(0, 2 * Math.PI);
    const width = 3.6 * Math.sqrt(fx.intensity);
    const open = keys([0, 0], [0.09, 0.8], [0.16, 1], [0.8, 1], [0.9, 0.62], [0.97, 0]);
    const span = (u: number) => width * open(u);
    const gust = (u: number) => phase + (calm ? 0 : u * drift);
    const climb = (u: number) => calm ? 0.44 + 0.12 * u : Math.min(1, Math.max(0, (u - 0.08) / 0.8)) ** pace;

    fx.shape(rollingVeil, {
      name: 'haze', pos: u => [0, 0.084 * span(u)], size: [span, u => 0.38 * span(u)],
      color: 'primary', color2: 'core', glow: 0, p: { phase: gust, depth: fogDepth },
    });
    fx.shape(mossHill, {
      name: 'hill', size: span, color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { rise, phase },
    });

    // Fit the entire procession on the walkable slope. The same cubic forms the turf in the hill shader.
    const gap = Math.min(0.92 / (n - 1), 0.33);
    const travel = 1.42 - gap * (n - 1);
    for (let i = 0; i < n; i++) {
      const radius = Math.min(size, gap * 0.55) * fx.rand.range(0.86, 1.05);
      const beat = fx.rand.range(0, 2 * Math.PI);
      const stride = (u: number) => beat + climb(u) * travel * 24;
      const step = (u: number) => calm ? 0 : Math.sin(stride(u));
      fx.shape(tuftWalker, {
        name: 'climbers', size: u => span(u) * radius,
        pos: u => {
          const x = -0.84 + gap * i + travel * climb(u);
          const t = (x + 0.93) / 1.53;
          const turf = -0.43 + rise * t * t * (3 - 2 * t) + 0.016 * Math.sin(13 * x + phase);
          const slope = rise * 6 * t * (1 - t) / 1.53 + 0.208 * Math.cos(13 * x + phase);
          const lift = radius * (0.5 + 0.13 * Math.abs(slope - 0.34) + hop * step(u) ** 2);
          return [span(u) * x, span(u) * (turf + lift)];
        },
        color: 'accent', color2: 'core', color3: 'secondary', glow: 0,
        p: { step, ears: fx.rand.range(0.78, 1.1) },
      });
    }
    fx.shape(rollingVeil, {
      name: 'mist', pos: u => [0, -0.635 * span(u)], size: [span, u => span(u) * 0.355],
      color: 'primary', color2: 'accent', glow: 0, p: { phase: u => gust(u) + 2.8, depth: fogDepth },
    });
    fx.sound('sweep', { volume: 0.18, pitch: 0.6 });
  };
}

export default defineEffect({
  id: 'ambient.mist-climbers',
  title: 'Little climbers on a misty hill',
  category: 'ambient',
  use: 'Play at the centre of a woodland clearing as a family of long-eared creatures bounds up a foggy hillside.',
  find: {
    en: ['small creatures climbing misty hill', 'little animals hopping uphill', 'rabbit procession', 'bunnies on a foggy slope', 'valley mist', 'woodland critters climbing a ridge'],
    zh: ['小动物爬上雾蒙蒙的山坡', '小兔子排队上山', '雾中山丘', '林间小兽', '山谷薄雾'],
  },
  events: ['level.start', 'spawn'],
  timing: 'once', duration: 5, extent: 3.75, extentMax: 3.95,
  kind: 'fog', objects: ['hill', 'climbers'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of little walkers in the procession.' },
    size: { default: 0.176, min: 0.095, max: 0.18, about: 'Body size relative to the hillside, limited by the space between neighbours.' },
    rise: { default: 0.8, min: 0.55, max: 0.94, about: 'Height gained between the foot of the hill and its crest.' },
    hop: { default: 0.27, min: 0.08, max: 0.56, about: 'Height of each bound in body radii.' },
    pace: { default: 1, min: 0.6, max: 1.8, about: 'Higher values put the fastest part of the climb near the summit.' },
    fogDepth: { default: 1, min: 0.48, max: 1.36, about: 'Thickness of the rolling cloud banks.' },
    drift: { default: 5, min: 1, max: 10, about: 'Distance the crests of the mist roll across the hill.' },
  },
  variants: {
    sunrise: { about: 'A pair of big hares takes long bounds into a peach sunrise.', colors: ['#e99376', '#683366', '#ffcd64', '#fffae2'], params: { count: 2, hop: 0.52, size: 0.18, fogDepth: 0.6 } },
    cloudForest: { about: 'A busy line of tiny green forest sprites crosses a steep bank of cloud.', colors: ['#549d91', '#143945', '#d5fb83', '#effffd'], params: { rise: 0.94, fogDepth: 1.33, size: 0.106, count: 5 }, speed: 1.25 },
    moonwalk: { about: 'Three pale walkers slow to a stroll on a low moonlit hill.', colors: ['#6770ac', '#222144', '#b2e9ff', '#fffbd6'], params: { rise: 0.58, count: 3, drift: 1.4, hop: 0.1 }, speed: 0.72 },
  },
  build: buildScene(false),
  reduced: buildScene(true),
});
