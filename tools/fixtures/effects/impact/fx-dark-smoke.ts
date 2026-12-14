// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: smoke in the 'ink' role only, faint and thin. On the near-black preview and game backgrounds it
// cannot be seen at all.
import { defineEffect, fade } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-dark-smoke',
  title: 'Fixture dark smoke',
  category: 'impact',
  use: 'A test fixture: a puff of dark smoke that cannot be seen on a dark background.',
  find: { en: ['fixture', 'smoke', 'dark'], zh: ['测试', '黑烟'] },
  events: ['explode.small'],
  timing: 'once',
  duration: 1,
  extent: 1.6,
  params: { puffs: { default: 10, min: 4, max: 20, about: 'How many puffs of smoke.' } },
  build(fx) {
    fx.sprites({ sprite: 'puff', count: fx.p.puffs, life: [0.6, 0.9], speed: [0.6, 1.4], drag: 2, size: [0.3, 0.5], alphaOver: fade(0.1, 0.5), color: 'ink' });
    fx.sound('whoosh');
  },
});
