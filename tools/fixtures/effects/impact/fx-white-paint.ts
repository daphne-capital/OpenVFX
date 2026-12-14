// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: colour from a paint function returning a fixed near-white tuple instead of a role. It carries no hex
// literal, so the roles-only rule does not see it, and on a light background the theme cannot darken it.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-white-paint',
  title: 'Fixture white pop',
  category: 'impact',
  use: 'A test fixture: a pop painted a fixed white that disappears on a light background.',
  find: { en: ['fixture', 'white', 'light background'], zh: ['测试', '白色'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 30, min: 10, max: 60, about: 'How many flares fly out.' } },
  build(fx) {
    const white = () => [0.97, 0.97, 0.97] as const;
    fx.sprites({ sprite: 'mote', count: fx.p.flares, life: [0.4, 0.6], speed: [1, 2.5], drag: 3.5, size: [0.25, 0.4], sizeOver: bump(0.3), color: white, glow: 1 });
    fx.sound('sparkle');
  },
});
