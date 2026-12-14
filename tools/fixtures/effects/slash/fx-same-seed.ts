// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: nothing random at all, so every play of a frequent effect looks stamped.
import { defineEffect, ease, keys, lerp, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'slash.fx-same-seed',
  title: 'Fixture stamped slash',
  category: 'slash',
  use: 'A test fixture: a sword arc built only from a ribbon, with nothing random, so every swing is identical.',
  find: { en: ['fixture', 'slash', 'same'], zh: ['测试', '刀光'] },
  events: ['attack.slash'],
  timing: 'once',
  duration: 0.4,
  extent: 1.6,
  params: { reach: { default: 1.2, min: 0.6, max: 1.5, about: 'Radius of the swing in units.' } },
  build(fx) {
    const r = fx.p.reach;
    fx.ribbon({
      path: (s) => { const a = lerp(1.2, -1.2, s); return [Math.cos(a) * r, Math.sin(a) * r]; },
      head: ramp(0, 1, ease.outQuint), tail: keys([0, 0], [0.3, 0], [1, 1]), width: 0.4, color: ['secondary', 'primary', 'core'],
      // Gone by three quarters of its life, so the stepped themes' held last drawing does not pop.
      alpha: keys([0, 1], [0.4, 1], [0.75, 0]),
    });
    fx.sound('slash');
  },
});
