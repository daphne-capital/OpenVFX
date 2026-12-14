// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: six whole-screen flashes inside one second, each properly marked flash: true.
import { defineEffect, fall } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'screen.fx-strobe',
  title: 'Fixture strobe',
  category: 'screen',
  use: 'A test fixture: a celebration strobe that flashes the whole screen six times in one second.',
  find: { en: ['fixture', 'strobe', 'flash'], zh: ['测试', '频闪'] },
  events: ['victory'],
  timing: 'once',
  duration: 1.2,
  extent: 1.6,
  params: { power: { default: 0.6, min: 0.2, max: 1, about: 'Brightness of each flash.' } },
  build(fx) {
    for (let i = 0; i < 6; i += 1) {
      fx.post(screenTint, { at: i * 0.16, dur: 0.08, flash: true, color: 'light', alpha: (u) => fx.p.power * (1 - u) });
    }
    fx.shape(ring, { dur: 0.4, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3) });
    fx.sound('sparkle');
  },
});
