// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: alphaOver: 1 and lives longer than the effect, so the sparks are still bright when it is cut off.
import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-pop-end',
  title: 'Fixture cut-off sparks',
  category: 'impact',
  use: 'A test fixture: sparks that never fade and outlive the effect, so they vanish at once at its end.',
  find: { en: ['fixture', 'pop', 'ending'], zh: ['测试', '突然消失'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.6,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.8, 1.2], speed: [2.5, 4], drag: 3.5,
      size: [0.14, 0.24], alphaOver: 1, color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
