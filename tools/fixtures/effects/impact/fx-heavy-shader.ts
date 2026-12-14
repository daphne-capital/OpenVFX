// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a shape that does 4096 loop steps a pixel (shapes/fx-heavy.ts). Each loop is under the 8-step cap,
// so the source rules pass it; only the measured render time can catch it.
import { defineEffect, fall } from '../../core/index.ts';
import { fxHeavy } from '../../shapes/fx-heavy.ts';

export default defineEffect({
  id: 'impact.fx-heavy-shader',
  title: 'Fixture heavy shader',
  category: 'impact',
  use: 'A test fixture: a glowing disc drawn by a shader far too slow for a game.',
  find: { en: ['fixture', 'shader', 'slow'], zh: ['测试', '慢着色器'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { swirl: { default: 1, min: 0, max: 4, about: 'How fast the glow churns.' } },
  build(fx) {
    fx.shape(fxHeavy, { size: 1.5, color: 'primary', alpha: fall(0.3), p: { swirl: fx.p.swirl } });
    fx.sprites({ sprite: 'flare', count: 10, life: [0.3, 0.5], speed: [1.5, 3], drag: 3.5, size: 0.16, color: 'core' });
    fx.sound('sparkle');
  },
});
