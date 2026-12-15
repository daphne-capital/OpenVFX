// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: an each() that does a lot of maths per particle per frame (a hand-rolled noise field).
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-slow-frame',
  title: 'Fixture slow pop',
  category: 'impact',
  use: 'A test fixture: a small pop whose per-particle callback is so heavy that one frame takes far too long.',
  find: { en: ['fixture', 'slow', 'cpu'], zh: ['测试', '太慢'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.35,
  extent: 1.6,
  params: { flares: { default: 60, min: 10, max: 80, about: 'How many flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.2, 0.33], speed: [1.5, 3], drag: 3.5, size: 0.15, sizeOver: bump(0.3),
      color: ['core', 'accent'], glow: 0.9,
      each: (p) => {
        let n = 0;
        for (let i = 0; i < 6000; i += 1) n += Math.sin(p.x * i + p.r[0]) * Math.cos(p.y * i);
        p.rot += n * 1e-9;
      },
    });
    fx.sound('sparkle');
  },
});
