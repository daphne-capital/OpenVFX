// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: Math.random() for per-play variety instead of fx.rand.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-math-random',
  title: 'Fixture random pop',
  category: 'impact',
  use: 'A test fixture: a star pop that picks its direction with Math.random, so no two plays or seeks agree.',
  find: { en: ['fixture', 'random', 'pop'], zh: ['测试', '随机'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
      each: (p) => {
        p.rot = Math.random() * 6.28;
      },
    });
    fx.sound('sparkle');
  },
});
