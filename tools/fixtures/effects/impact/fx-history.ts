// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a closure counts how often the particles were drawn and grows them with it ("pulse over frames").
// Each play starts from zero, so two plays agree, but the picture depends on how many frames were drawn before.
import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-history',
  title: 'Fixture frame pulse',
  category: 'impact',
  use: 'A test fixture: flares that grow with the number of frames drawn so far, not with their age.',
  find: { en: ['fixture', 'history', 'frames'], zh: ['测试', '历史'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    const drawn = { calls: 0 };
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5, size: 0.15,
      color: ['core', 'accent'], glow: 0.9,
      each: (p) => {
        drawn.calls += 1;
        p.size *= 1 + 0.02 * (drawn.calls % 7);
        p.alpha *= 1 - p.u;
      },
    });
    fx.sound('sparkle');
  },
});
