// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: an invented event name that no game sends.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-unknown-event',
  title: 'Fixture misnamed pop',
  category: 'impact',
  use: 'A test fixture: a star pop that answers an event name that is not in the vocabulary.',
  find: { en: ['fixture', 'event', 'name'], zh: ['测试', '事件'] },
  events: ['item.pickup'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
