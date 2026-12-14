// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: extent 8 "to be safe" for an effect that reaches about 1.5 units: previews and sheets are empty.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-tiny-extent',
  title: 'Fixture lost pop',
  category: 'impact',
  use: 'A test fixture: a small star pop that declares a huge extent, so it is a dot in the middle of every preview.',
  find: { en: ['fixture', 'extent', 'small'], zh: ['测试', '范围'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 8,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
