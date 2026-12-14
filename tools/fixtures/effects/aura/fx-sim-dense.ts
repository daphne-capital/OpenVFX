// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: a sim that draws its 80 dots whatever io.density says, so reduced motion and low-density games get
// every particle.
import { defineEffect, TAU } from '../../core/index.ts';

interface Dots { a: number[] }

export default defineEffect({
  id: 'aura.fx-sim-dense',
  title: 'Fixture busy orbit',
  category: 'aura',
  use: 'A test fixture: a sim of orbiting dots that ignores the density it is given, so it never gets lighter.',
  find: { en: ['fixture', 'sim', 'density'], zh: ['测试', '密度'] },
  events: ['buff.speed'],
  timing: 'sustained',
  duration: 2,
  release: 0.4,
  extent: 1.6,
  params: { radius: { default: 1, min: 0.5, max: 1.4, about: 'Radius of the orbit in units.' } },
  build(fx) {
    const r = fx.p.radius;
    fx.sim<Dots>({
      init: (rng) => ({ a: Array.from({ length: 80 }, () => rng.angle()) }),
      step(s, dt) {
        for (let i = 0; i < s.a.length; i += 1) s.a[i] = ((s.a[i] ?? 0) + dt * (1 + (i % 5) * 0.2)) % TAU;
      },
      draw(s, pen) {
        for (const a of s.a) pen.mark({ x: Math.cos(a) * r, y: Math.sin(a) * r, size: 0.07, sprite: 'mote', color: 'primary', rand: a });
      },
    });
    fx.sound('charge', { loop: true, volume: 0.4 });
  },
});
