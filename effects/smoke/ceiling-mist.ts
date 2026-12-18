import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { ceilingMist } from '../../shapes/ceiling-mist.ts';

const close = { size: keys([0, 1], [0.21, 0.87], [0.74, 0]), alpha: keys([0, 1], [0.76, 0]) };
const disperse = { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.4, 0]) };

export default defineEffect({
  id: 'smoke.ceiling-mist',
  title: 'Warm ceiling mist',
  category: 'smoke',
  use: 'Place at the underside of a ceiling to pool warm haze overhead while leaving the floor clear.',
  find: {
    en: ['warm orange mist near ceiling', 'amber ceiling haze', 'overhead fog bank', 'mist trapped under rafters', 'low hanging indoor vapour', 'smoke layer under roof'],
    zh: ['天花板附近的暖橙色薄雾', '屋顶下的雾气', '梁下积雾', '头顶的烟雾层', '室内暖色雾霭'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 6, attack: 0.48, release: 1.2,
  extent: 3.6, extentMax: 4.9, center: [0, -1.65],
  kind: 'vapour', objects: [],
  params: {
    span: { default: 6.8, min: 4.8, max: 9.2, about: 'Width of the patch of ceiling covered by mist.' },
    depth: { default: 1.95, min: 1.25, max: 2.85, about: 'How far the lowest folds can hang below the ceiling.' },
    drift: { default: 0.8, min: 0.24, max: 1.6, about: 'Sideways travel of each current during a slow draft.' },
    curl: { default: 1, min: 0.38, max: 1.65, about: 'How tightly the currents curl back under themselves.' },
    grain: { default: 1.1, min: 0.65, max: 1.85, about: 'Number of fine folds across each bank relative to its width.' },
    density: { default: 0.93, min: 0.57, max: 1.32, about: 'Thickness of the vapour where the layers overlap.' },
    wisps: { default: 4, min: 2, max: 7, about: 'Number of loose wisps skimming along the underside.' },
  },
  variants: {
    amber: {
      about: 'A deep orange canopy lit by a furnace in a warm room.',
      colors: ['#ff8c37', '#bb471f', '#ffce78'], params: { density: 1.15, depth: 2.45, curl: 1.34 },
    },
    skylight: {
      about: 'A thin strip of cool mist under a long skylight.',
      colors: ['#87c9ef', '#536ea2', '#cef5ff'], params: { span: 8.8, depth: 1.28, wisps: 2 }, speed: 0.65,
    },
    kitchen: {
      about: 'Small quick rolls of thick steam build up above a busy stove.',
      params: { span: 4.9, depth: 2.7, drift: 1.38, wisps: 7, grain: 1.65 }, speed: 1.42,
    },
  },
  build: mist(1),
  reduced: mist(0.16),
});

function mist(motion: number) {
  return (fx: Fx) => {
    const { span, depth, drift, curl, grain, density, wisps } = fx.p as Record<'span' | 'depth' | 'drift' | 'curl' | 'grain' | 'density' | 'wisps', number>;
    const flat = fx.look.solid > 0;
    const width = span * 0.5;
    const drop = depth * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const count = Math.max(1, Math.round(wisps * Math.sqrt(fx.intensity)));
    for (let i = 0; i < count + 2; i++) {
      const bank = i === 0;
      const cap = i === 1;
      const name = bank ? 'bank' : cap ? 'ceilingVeil' : 'wisps';
      const custom = fx.recoloured(name);
      const seed = phase + i * 2.41;
      const side = bank || cap ? 0 : ((i - 1.5) / count - 0.5) * 1.42;
      const w = bank ? 1 : cap ? 0.94 : Math.min(0.37, 0.19 + 0.42 / count + 0.04 * Math.sin(seed));
      const h = bank ? 0.98 : cap ? 0.54 : 0.43 + 0.10 * Math.sin(seed);
      const top = bank || cap ? 0 : 0.31 + 0.10 * Math.cos(seed);
      fx.shape(ceilingMist, {
        name, size: [width * w, drop * h * 0.5], pos: [width * side, -drop * (top + h * 0.5)],
        color: custom ? 'primary' : 'gold', color2: custom ? 'secondary' : 'bad', color3: custom ? 'accent' : 'gold',
        glow: flat ? 0 : 0.08, close: bank || cap ? close : disperse,
        p: { phase: seed, drift: cap ? -drift * 0.5 : drift, curl, grain: grain * (bank || cap ? 1 : 0.57),
          motion, loose: bank || cap ? 0 : 1, weight: density * (bank ? 1 : cap ? 0.86 : 0.74), light: bank ? 0.8 : cap ? 1 : 0.91 },
      });
    }
    fx.sound('whoosh', { volume: 0.08, pitch: 0.72 });
  };
}
