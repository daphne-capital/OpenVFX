// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: the whole screen pulses smoothly to a pale tint and back four times a second, a luminance swing well
// over 0.1 each time. It is not marked flash: true, and no single frame changes enough for the picture check to count it.
import { defineEffect, fall } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'screen.fx-smooth-strobe',
  title: 'Fixture smooth strobe',
  category: 'screen',
  use: 'A test fixture: the whole screen pulses pale four times in one second, smoothly enough to avoid being counted.',
  find: { en: ['fixture', 'pulse', 'strobe'], zh: ['测试', '脉冲'] },
  events: ['victory'],
  timing: 'once',
  duration: 1.2,
  extent: 1.6,
  params: { power: { default: 0.45, min: 0.2, max: 0.6, about: 'How pale the screen turns at each pulse.' } },
  build(fx) {
    fx.post(screenTint, { dur: 1, color: 'light', alpha: (u) => fx.p.power * (0.5 - 0.5 * Math.cos(u * Math.PI * 8)) });
    fx.shape(ring, { dur: 0.4, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3) });
    fx.sound('sparkle');
  },
});
