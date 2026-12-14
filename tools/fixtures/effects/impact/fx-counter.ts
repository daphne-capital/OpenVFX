// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: "vary each play" with a counter kept between plays. Two plays with the same seed now differ.
import { bump, defineEffect } from '../../core/index.ts';

const plays = { n: 0 };

export default defineEffect({
  id: 'impact.fx-counter',
  title: 'Fixture counted pop',
  category: 'impact',
  use: 'A test fixture: a star pop that turns a little more on every play, using state kept between plays.',
  find: { en: ['fixture', 'counter', 'state'], zh: ['测试', '计数'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    plays.n += 1;
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], dir: plays.n * 0.7, spread: 2, speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
