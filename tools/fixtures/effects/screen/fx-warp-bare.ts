// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a scene warp with no fallback, so hosts without a scene image draw nothing at all.
import { defineEffect, fade } from '../../core/index.ts';
import { fxWarp } from '../../shapes/fx-warp.ts';

export default defineEffect({
  id: 'screen.fx-warp-bare',
  title: 'Fixture bare warp',
  category: 'screen',
  use: 'A test fixture: a heat-haze warp of the scene with no plain fallback for hosts without a scene image.',
  find: { en: ['fixture', 'warp', 'haze'], zh: ['测试', '扭曲'] },
  events: ['explode.small'],
  timing: 'once',
  duration: 0.8,
  extent: 1.6,
  needs: ['scene-image'],
  params: { amount: { default: 0.02, min: 0.005, max: 0.05, about: 'How far the scene is pushed.' } },
  build(fx) {
    fx.post(fxWarp, { anchored: true, alpha: fade(0.1, 0.5), p: { amount: fx.p.amount } });
    fx.sprites({ sprite: 'mote', count: Math.round(fx.p.amount * 400), life: [0.3, 0.6], speed: [1, 2], drag: 3, size: 0.1, color: 'core' });
    fx.sound('whoosh');
  },
});
