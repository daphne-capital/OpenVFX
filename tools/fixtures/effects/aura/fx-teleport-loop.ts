// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: forty still motes at full strength that are all re-placed at random when the loop repeats. The amount
// drawn never changes, so a seam check that only sums area x alpha sees nothing, but every mote jumps.
import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'aura.fx-teleport-loop',
  title: 'Fixture jumping motes',
  category: 'aura',
  use: 'A test fixture: a loop of still motes that all jump to new places at the start of every period.',
  find: { en: ['fixture', 'seam', 'teleport'], zh: ['测试', '跳变'] },
  events: ['buff.speed'],
  timing: 'loop',
  duration: 2,
  release: 0.4,
  extent: 1.6,
  params: { motes: { default: 40, min: 10, max: 60, about: 'How many motes hang in the air.' } },
  build(fx) {
    fx.sprites({ sprite: 'mote', count: fx.p.motes, life: 2, from: { shape: 'disc', r: 1.2 }, speed: 0, size: 0.1, alphaOver: 1, color: 'primary' });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
