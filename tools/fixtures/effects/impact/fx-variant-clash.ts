// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: its build cannot draw a ring as large as its flares, so its variants `small` (a smaller ring) and
// `hot` (smaller flares), fine one at a time, cannot be laid one over the other.
import { bump, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-variant-clash',
  title: 'Fixture clashing variants',
  category: 'impact',
  use: 'A test fixture: a star pop two of whose variants cannot be combined.',
  find: { en: ['fixture', 'variants', 'clash'], zh: ['测试', '变体'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: {
    flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' },
    ringSize: { default: 1.2, min: 0.6, max: 1.3, about: 'Size of the ring in units.' },
    ringWidth: { default: 0.03, min: 0.01, max: 0.12, about: 'How thin the ring becomes as it spreads.' },
    flareLife: { default: 1, min: 0.6, max: 1.15, about: 'How long the flares live, against the usual.' },
    flareSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the flares, against the usual.' },
    spin: { default: 4, min: 0, max: 10, about: 'How fast the flares turn, in radians a second.' },
  },
  variants: {
    toxic: { about: 'A sickly green pop, for poison hits.', colors: '#7dff3a' },
    mini: { about: 'A small, quick pop with few flares, for light taps.', scale: 0.6, speed: 1.4, params: { flares: 5 } },
    slow: { about: 'A slow, heavy pop with a wide ring and long-lived flares, for big moments.', speed: 0.6, params: { ringSize: 1.3, flareLife: 1.15 } },
    small: { about: 'A tighter ring around the usual flares.', params: { ringSize: 0.9 } },
    hot: { about: 'Smaller, hotter flares inside the usual ring.', params: { flareSize: 0.9 } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    if (Math.abs(fx.p.ringSize - fx.p.flareSize) < 0.01) throw new Error('the ring and the flares must differ in size');
    fx.shape(ring, {
      name: 'ring', dur: 0.3, size: fx.p.ringSize * k, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2, fx.p.ringWidth) },
    });
    fx.sprites({
      name: 'flares', sprite: 'flare', count: fx.p.flares * fx.intensity, life: [0.35 * fx.p.flareLife, 0.6 * fx.p.flareLife],
      speed: [1.5, 3], drag: 3.5, size: [0.14 * fx.p.flareSize, 0.24 * fx.p.flareSize], sizeOver: bump(0.3),
      spin: [-fx.p.spin, fx.p.spin], color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
