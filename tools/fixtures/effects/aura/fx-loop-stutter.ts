// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a 1.1 s period, which is not a whole number of drawings at 12 or 15 drawings a second.
import { defineEffect, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'aura.fx-loop-stutter',
  title: 'Fixture stutter aura',
  category: 'aura',
  use: 'A test fixture: a breathing aura whose period does not divide into the frames of the stepped themes.',
  find: { en: ['fixture', 'loop', 'stutter'], zh: ['测试', '卡顿'] },
  events: ['buff.attack'],
  timing: 'loop',
  duration: 1.1,
  release: 0.4,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the glow in units.' } },
  build(fx) {
    const breathe = pulse(1);
    fx.shape(glow, { size: fx.p.radius, color: 'primary', color2: 'core', alpha: (u) => 0.3 + 0.4 * breathe(u), glow: 0.8 });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
