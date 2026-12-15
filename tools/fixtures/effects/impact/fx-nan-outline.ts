// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: sizes sparks by the theme's outline width to "match the ink". Neon and pixel have no outline, so
// the size is 0.12 / 0 = Infinity there: non-finite numbers in the frame.
import { defineEffect, fall } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-nan-outline',
  title: 'Fixture outline sparks',
  category: 'impact',
  use: 'A test fixture: sparks sized by the theme outline width, which divides by zero in themes without one.',
  find: { en: ['fixture', 'outline', 'sparks'], zh: ['测试', '描边'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.6,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.3, 0.5], speed: [1.5, 3], drag: 3.5,
      size: 0.012 / fx.look.outline, sizeOver: fall(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
