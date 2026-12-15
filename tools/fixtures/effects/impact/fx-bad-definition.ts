// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a two-letter title and a one-word use line: defineEffect throws when the file is imported.
import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-bad-definition',
  title: 'Ok',
  category: 'impact',
  use: 'Pop.',
  find: { en: ['fixture', 'definition', 'bad'], zh: ['测试', '定义'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.5,
  extent: 1.6,
  params: { size: { default: 1, min: 0.5, max: 2, about: 'Size of the ring.' } },
  build(fx) {
    fx.shape(ring, { size: fx.p.size, color: 'accent' });
    fx.sound('pop');
  },
});
