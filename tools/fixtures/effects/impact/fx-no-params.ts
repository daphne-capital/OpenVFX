// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: no parameters, so a game cannot size or tune it.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-no-params',
  title: 'Fixture fixed pop',
  category: 'impact',
  use: 'A test fixture: a star pop with no parameters at all, so a game cannot size or tune it.',
  find: { en: ['fixture', 'parameters', 'none'], zh: ['测试', '无参数'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: {},
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: 9, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
