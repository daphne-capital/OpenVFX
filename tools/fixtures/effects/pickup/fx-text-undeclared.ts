// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: draws text without declaring needs: ['text'].
import { defineEffect, fade, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'pickup.fx-text-undeclared',
  title: 'Fixture score text',
  category: 'pickup',
  use: 'A test fixture: a score number that floats up, from an effect that does not declare it needs text.',
  find: { en: ['fixture', 'text', 'score'], zh: ['测试', '文字'] },
  events: ['score.gain'],
  timing: 'once',
  duration: 0.8,
  extent: 1.6,
  params: { rise: { default: 1, min: 0.4, max: 1.4, about: 'How far the number floats up, in units.' } },
  build(fx) {
    fx.shape(ring, { dur: 0.3, size: 1, color: 'gold', color2: 'core', alpha: fall(0.3), p: { radius: ramp(0.2, 0.9) } });
    fx.text({ size: 0.5, color: 'gold', pos: (u) => [0, 0.2 + fx.p.rise * u], alpha: fade(0.05, 0.3) });
    fx.sound('coin');
  },
});
