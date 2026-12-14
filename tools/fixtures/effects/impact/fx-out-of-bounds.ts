// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: sparks thrown at 14 units a second with no drag, in an effect that declares an extent of 1.2.
import { defineEffect, fall } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-out-of-bounds',
  title: 'Fixture wild sparks',
  category: 'impact',
  use: 'A test fixture: fast sparks that fly far past the declared extent, so previews and culling cut them off.',
  find: { en: ['fixture', 'bounds', 'sparks'], zh: ['测试', '越界'] },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.6,
  extent: 1.2,
  params: { sparks: { default: 14, min: 4, max: 30, about: 'How many sparks fly off.' } },
  build(fx) {
    fx.sprites({
      sprite: 'spark', count: fx.p.sparks, life: [0.3, 0.5], speed: [10, 14], size: [0.05, 0.08], aspect: 3,
      sizeOver: fall(0.3), color: ['core', 'primary'], glow: 1,
    });
    fx.sound('hit');
  },
});
