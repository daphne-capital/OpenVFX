// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: declares a 'spin' parameter and never reads it.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-dead-param',
  title: 'Fixture dead knob pop',
  category: 'impact',
  use: 'A test fixture: a star pop with a declared spin parameter that the build never reads.',
  find: { en: ['fixture', 'parameter', 'unused'], zh: ['测试', '参数'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: {
    flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' },
    spin: { default: 1, min: 0, max: 4, about: 'How fast the flares turn.' },
  },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
