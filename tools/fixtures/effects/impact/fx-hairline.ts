// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a spray of hair-thin streaks in a wide extent. At 384 pixels they read; shrunk to a 96 pixel
// thumbnail each streak is under a pixel wide and the picture is nearly empty.
import { defineEffect, fall } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-hairline',
  title: 'Fixture hairline spray',
  category: 'impact',
  use: 'A test fixture: a spray of hair-thin streaks that vanishes at thumbnail size.',
  find: { en: ['fixture', 'thin', 'thumbnail'], zh: ['测试', '细线'] },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.8,
  extent: 7,
  params: { streaks: { default: 900, min: 200, max: 1000, about: 'How many streaks fly out.' } },
  build(fx) {
    fx.sprites({ sprite: 'spark', count: fx.p.streaks, life: [0.5, 0.7], speed: [3, 6], drag: 2, size: 0.04, aspect: 16, alphaOver: fall(0.3), color: 'primary' });
    fx.sound('hit');
  },
});
