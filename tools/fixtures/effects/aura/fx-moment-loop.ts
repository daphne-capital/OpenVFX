// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a loop that answers hit.light, a moment event. A moment is fired once and nothing stops what it
// starts, and no binding gives this effect a hold, so a game that cues it gets an aura that never ends.
import { defineEffect, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'aura.fx-moment-loop',
  title: 'Fixture endless hit aura',
  category: 'aura',
  use: 'A test fixture: a breathing aura that answers a one-off hit, though nothing would ever stop it.',
  find: { en: ['fixture', 'event', 'moment'], zh: ['测试', '事件'] },
  events: ['hit.light'],
  timing: 'loop',
  duration: 1,
  release: 0.4,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the glow in units.' } },
  build(fx) {
    const breathe = pulse(1);
    fx.shape(glow, { size: fx.p.radius, color: 'primary', color2: 'core', alpha: (u) => 0.3 + 0.4 * breathe(u), glow: 0.8 });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
