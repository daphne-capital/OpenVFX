// FIXTURE for the gate's tests, not an effect. Checked only inside a throwaway mirror of the repository
// (tools/lib/test-kit.mjs); it must never be copied into effects/.
// A CORRECT effect, the control for scene warps: a heat-haze warp with a fallback, whose 'amount' parameter only
// tunes the warp. Without a scene image the parameter changes nothing, so the gate must look with one to pass it.
import { defineEffect, fade, fall } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { fxWarp } from '../../shapes/fx-warp.ts';

export default defineEffect({
  id: 'screen.fx-warp-param',
  title: 'Fixture heat haze',
  category: 'screen',
  use: 'A test fixture: a heat haze over the blast area, with a soft glow for hosts that cannot warp the scene.',
  find: { en: ['fixture', 'warp', 'haze'], zh: ['测试', '热浪'] },
  events: ['explode.small'],
  timing: 'once',
  duration: 0.8,
  extent: 1.6,
  needs: ['scene-image'],
  params: { amount: { default: 0.02, min: 0.005, max: 0.05, about: 'How far the scene is pushed.' } },
  build(fx) {
    fx.post(fxWarp, {
      anchored: true, alpha: fade(0.1, 0.5), p: { amount: fx.p.amount },
      fallback: { shape: glow, spec: { size: 1.4, color: 'primary', color2: 'core', alpha: fade(0.1, 0.5) } },
    });
    fx.shape(ring, { dur: 0.3, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8 });
    fx.sprites({ sprite: 'mote', count: 10, life: [0.3, 0.6], speed: [1, 2.5], drag: 3, size: 0.1, color: 'core' });
    fx.sound('whoosh');
  },
});
