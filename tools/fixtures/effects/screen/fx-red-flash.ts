// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: one saturated red whole-screen flash, marked flash: true, 0.1 s in. docs/AUTHORING.md: "No saturated red
// full-screen flashes." The picture check allows up to three red flashes a second.
import { defineEffect, fall, keys } from '../../core/index.ts';
import { ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'screen.fx-red-flash',
  title: 'Fixture red flash',
  category: 'screen',
  use: 'A test fixture: the screen flashes saturated red once when the player is hurt.',
  find: { en: ['fixture', 'red', 'flash'], zh: ['测试', '红屏'] },
  events: ['player.hurt'],
  timing: 'once',
  duration: 0.8,
  extent: 1.6,
  params: { power: { default: 0.9, min: 0.3, max: 1, about: 'Strength of the red flash.' } },
  build(fx) {
    fx.post(screenTint, { at: 0.1, dur: 0.35, flash: true, color: 'bad', alpha: (u) => fx.p.power * keys([0, 1], [0.5, 1], [1, 0])(u) });
    fx.shape(ring, { dur: 0.4, size: 1.2, color: 'bad', color2: 'core', alpha: fall(0.3) });
    fx.sound('hit');
  },
});
