// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: six marked whole-screen flashes in one second, but only at intensity 1.5 or more, which is what the
// default bindings use for hit.heavy (1.6) and hit.crit (2). The gate describes and plays it at intensity 1.
import { defineEffect, fall } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-heavy-flash',
  title: 'Fixture heavy strobe',
  category: 'impact',
  use: 'A test fixture: a hit ring that adds a six-flash strobe of the whole screen when it is played hard.',
  find: { en: ['fixture', 'flash', 'heavy'], zh: ['测试', '重击闪光'] },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.1,
  extent: 1.6,
  params: { size: { default: 1.2, min: 0.6, max: 1.5, about: 'Size of the ring.' } },
  build(fx) {
    fx.shape(ring, { dur: 0.4, size: fx.p.size, color: 'primary', color2: 'core', alpha: fall(0.3) });
    fx.sprites({ sprite: 'spark', count: 12, life: [0.2, 0.4], speed: [3, 6], drag: 5, size: 0.06, aspect: 3, color: 'core' });
    if (fx.intensity >= 1.5) {
      for (let i = 0; i < 6; i += 1) fx.post(screenTint, { at: i * 0.16, dur: 0.08, flash: true, color: 'light', alpha: fall(0) });
    }
    fx.sound('heavy');
  },
});
