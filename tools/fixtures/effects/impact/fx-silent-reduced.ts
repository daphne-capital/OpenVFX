// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a hand-made reduced() that forgets the sound.
import { bump, defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

function pop(fx: Fx<'flares'>, count: number): void {
  fx.sprites({
    sprite: 'flare', count, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
    size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
  });
}

export default defineEffect({
  id: 'impact.fx-silent-reduced',
  title: 'Fixture silent calm pop',
  category: 'impact',
  use: 'A test fixture: a star pop whose reduced-motion version is silent because it forgot the sound call.',
  find: { en: ['fixture', 'reduced', 'silent'], zh: ['测试', '静音'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    pop(fx, fx.p.flares);
    fx.sound('sparkle');
  },
  reduced(fx) {
    pop(fx, Math.ceil(fx.p.flares / 2));
  },
});
