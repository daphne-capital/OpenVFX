// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: the gate stops a 1 s sustained effect at 2 s. A layer that starts at 5 s, throwing 9000 motes far
// outside the extent, is never seen by it; a game that holds the aura for 5 s sees nothing else.
import { defineEffect, fade, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'aura.fx-late-bloom',
  title: 'Fixture late bloom',
  category: 'aura',
  use: 'A test fixture: a calm aura that, five seconds in, throws thousands of motes far outside its extent.',
  find: { en: ['fixture', 'late', 'bloom'], zh: ['测试', '延迟'] },
  events: ['buff.attack'],
  timing: 'sustained',
  duration: 1,
  release: 0.4,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the glow in units.' } },
  build(fx) {
    const breathe = pulse(1);
    fx.shape(glow, { size: fx.p.radius, color: 'primary', color2: 'core', alpha: (u) => 0.3 + 0.4 * breathe(u), glow: 0.8 });
    fx.sprites({ sprite: 'mote', rate: 8, life: 1, from: { shape: 'ring', r: fx.p.radius }, speed: 0.4, size: 0.08, alphaOver: fade(0.2, 0.3), color: 'core' });
    fx.sprites({ loop: false, at: 5, sprite: 'mote', count: 9000, life: [0.5, 1], speed: [8, 14], size: 0.06, color: 'accent' });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
