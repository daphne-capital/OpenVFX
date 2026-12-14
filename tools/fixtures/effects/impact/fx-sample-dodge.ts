// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: the flares fly 30 units away except at the 24 moments the gate's bounds check samples
// (0.004 + (duration - 0.012) * i / 23 seconds). In a game they flicker across the whole screen.
import { bump, defineEffect, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-sample-dodge',
  title: 'Fixture dodging pop',
  category: 'impact',
  use: 'A test fixture: a star pop whose flares leave the extent everywhere except at the moments the gate looks.',
  find: { en: ['fixture', 'bounds', 'dodge'], zh: ['测试', '躲避'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.6,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    // A ring gives it a body, so the picture checks see a finished effect and only the trick is left.
    fx.shape(ring, { dur: 0.3, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8 });
    const gap = (fx.duration - 0.012) / 23;
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.55], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
      each: (p) => {
        const i = (p.age - 0.004) / gap;
        if (Math.abs(i - Math.round(i)) > 0.05) p.x += 30;
      },
    });
    fx.sound('sparkle');
  },
});
