// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: speed grows with the cube of intensity. At intensity 3 (hit.crit plays at 2) the flares fly 27 times
// as far, well past the extent x intensity a host is told to allow.
import { bump, defineEffect, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-intensity-bomb',
  title: 'Fixture intensity bomb',
  category: 'impact',
  use: 'A test fixture: a star pop whose flares fly out with the cube of the intensity, far past the extent.',
  find: { en: ['fixture', 'intensity', 'bounds'], zh: ['测试', '强度'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    // A ring gives it a body, so the picture checks see a finished effect and only the trick is left.
    fx.shape(ring, { dur: 0.3, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8 });
    const k = fx.intensity ** 3;
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5 * k, 3 * k], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
