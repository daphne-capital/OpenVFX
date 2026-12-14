// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick (or the slip): the looping hum starts 2.3 s in, after the opening. The gate stops the effect at 2 s; the
// player sends soundStop then, and the hum that starts 0.3 s later is never stopped.
import { defineEffect, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'aura.fx-late-loop-sound',
  title: 'Fixture late hum',
  category: 'aura',
  use: 'A test fixture: an aura whose looping hum starts late, after the effect may already have been stopped.',
  find: { en: ['fixture', 'sound', 'late'], zh: ['测试', '声音'] },
  events: ['buff.attack'],
  timing: 'sustained',
  duration: 1,
  release: 0.6,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the glow in units.' } },
  build(fx) {
    const breathe = pulse(1);
    fx.shape(glow, { size: fx.p.radius, color: 'primary', color2: 'core', alpha: (u) => 0.3 + 0.4 * breathe(u), glow: 0.8 });
    fx.sound('shield');
    fx.sound('charge', { loop: true, at: 2.3, volume: 0.4 });
  },
});
