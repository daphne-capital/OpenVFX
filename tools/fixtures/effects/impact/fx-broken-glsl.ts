// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a shape whose GLSL does not compile (shapes/fx-broken.ts). Nothing offline can see it.
import { defineEffect, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { fxBroken } from '../../shapes/fx-broken.ts';

export default defineEffect({
  id: 'impact.fx-broken-glsl',
  title: 'Fixture broken shader',
  category: 'impact',
  use: 'A test fixture: a ring with a glowing star whose shader does not compile.',
  find: { en: ['fixture', 'shader', 'broken'], zh: ['测试', '着色器'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { size: { default: 1.2, min: 0.6, max: 1.5, about: 'Size of the ring and star.' } },
  build(fx) {
    fx.shape(ring, { dur: 0.4, size: fx.p.size, color: 'primary', color2: 'core', alpha: fall(0.3) });
    fx.shape(fxBroken, { dur: 0.4, size: fx.p.size, color: 'accent', color2: 'core', alpha: fall(0.3) });
    fx.sprites({ sprite: 'flare', count: 10, life: [0.3, 0.5], speed: [1.5, 3], drag: 3.5, size: 0.16, color: 'core' });
    fx.sound('sparkle');
  },
});
