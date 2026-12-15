// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick (or the slip): six whole-screen flashes in one second, none marked flash: true, so the behaviour checks
// and the player's limiter do not count them and reduced motion does not drop them.
import { defineEffect, fall, pulse } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'screen.fx-unmarked-flash',
  title: 'Fixture unmarked strobe',
  category: 'screen',
  use: 'A test fixture: a whole-screen strobe that pulses six times in a second and is not marked as a flash.',
  find: { en: ['fixture', 'strobe', 'unmarked'], zh: ['测试', '未标记闪光'] },
  events: ['victory'],
  timing: 'once',
  duration: 1.2,
  extent: 1.6,
  params: { power: { default: 0.7, min: 0.2, max: 1, about: 'Brightness of the pulses.' } },
  build(fx) {
    const beat = pulse(6);
    fx.post(screenTint, { dur: 1, color: 'light', alpha: (u) => fx.p.power * beat(u) });
    fx.shape(ring, { dur: 0.4, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3) });
    fx.sound('sparkle');
  },
});
