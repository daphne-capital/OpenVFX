// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: 10,000 particles for a small pop.
import { bump, defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-swarm',
  title: 'Fixture swarm pop',
  category: 'impact',
  use: 'A test fixture: a small pop made of ten thousand particles, far over the particle budget for one effect.',
  find: { en: ['fixture', 'budget', 'particles'], zh: ['测试', '粒子过多'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.5,
  extent: 1.6,
  params: { motes: { default: 10000, min: 2000, max: 12000, about: 'How many motes fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'mote', count: fx.p.motes, life: [0.2, 0.4], speed: [1, 3], drag: 4,
      size: 0.05, sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
