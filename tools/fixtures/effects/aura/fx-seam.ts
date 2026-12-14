// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a glow that brightens across each period and then starts dark again: a visible jump every period.
// The period is 2 s here; tools/gate.test.mjs also checks the same file with shorter periods.
import { defineEffect, fade } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'aura.fx-seam',
  title: 'Fixture sawtooth aura',
  category: 'aura',
  use: 'A test fixture: an aura whose glow ramps up over each loop and drops back at once when the loop repeats.',
  find: { en: ['fixture', 'seam', 'loop'], zh: ['测试', '接缝'] },
  events: ['buff.attack'],
  timing: 'loop',
  duration: 2,
  release: 0.4,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the glow in units.' } },
  build(fx) {
    fx.shape(glow, { size: fx.p.radius, color: 'primary', color2: 'core', alpha: (u) => 0.1 + 0.8 * u, glow: 0.8 });
    fx.sprites({ sprite: 'mote', rate: 6, life: 1, from: { shape: 'ring', r: fx.p.radius * 0.8 }, speed: 0.3, size: 0.08, alphaOver: fade(0.2, 0.3), color: 'core' });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
