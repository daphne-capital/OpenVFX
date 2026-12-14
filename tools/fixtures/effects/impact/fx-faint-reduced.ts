// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a hand-made reduced-motion version that draws one dim speck, so players with reduced motion on see
// nothing happen.
import { bump, defineEffect, fade, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-faint-reduced',
  title: 'Fixture faint reduced pop',
  category: 'impact',
  use: 'A test fixture: a star pop whose reduced-motion version is all but invisible.',
  find: { en: ['fixture', 'reduced motion', 'faint'], zh: ['测试', '减弱动态'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 12, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.shape(ring, { dur: 0.3, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8 });
    fx.sprites({ sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5, size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9 });
    fx.sound('sparkle');
  },
  reduced(fx) {
    fx.sprites({ sprite: 'mote', count: Math.min(1, fx.p.flares), life: 0.6, speed: 0, size: 0.05, alphaOver: fade(0.1, 0.3), color: 'secondary' });
    fx.sound('sparkle');
  },
});
