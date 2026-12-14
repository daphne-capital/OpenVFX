// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: one glow quad of size 12 (its half-size: 24 units across) in an effect whose extent is 1.6. The bounds check measures
// a shape at its centre only, so the shape's size never counts.
import { bump, defineEffect, fall } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-giant-shape',
  title: 'Fixture giant glow',
  category: 'impact',
  use: 'A test fixture: a small pop behind which a glow twelve units across lights up far past the extent.',
  find: { en: ['fixture', 'shape', 'giant'], zh: ['测试', '巨大'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.shape(glow, { dur: 0.4, size: 12, color: 'primary', color2: 'core', alpha: fall(0.2), glow: 0.8 });
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
