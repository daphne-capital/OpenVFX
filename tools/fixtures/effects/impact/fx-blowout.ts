// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a hot white core twice the size of the effect, at full strength for most of its life. Most of the
// picture is pure white.
import { defineEffect, fade } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-blowout',
  title: 'Fixture blown-out core',
  category: 'impact',
  use: 'A test fixture: a burst whose white core fills most of the picture.',
  find: { en: ['fixture', 'white', 'blown out'], zh: ['测试', '过曝'] },
  events: ['explode.large'],
  timing: 'once',
  duration: 0.9,
  extent: 1.6,
  params: { size: { default: 1.6, min: 1, max: 1.6, about: 'Size of the core.' } },
  build(fx) {
    fx.shape(disc, { size: fx.p.size, color: 'core', color2: 'core', alpha: fade(0.02, 0.25), glow: 1, p: { radius: 0.95 } });
    fx.shape(disc, { size: fx.p.size * 0.9, color: 'core', color2: 'core', alpha: fade(0.02, 0.25), glow: 1, p: { radius: 0.95 } });
    fx.sound('boom');
  },
});
