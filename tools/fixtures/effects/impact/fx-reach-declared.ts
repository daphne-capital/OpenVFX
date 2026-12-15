// FIXTURE for the gate's tests, not an effect. It lives outside effects/ on purpose and is only ever checked inside a
// throwaway mirror of the repository (tools/lib/test-kit.mjs).
// A control for parameter reach: the clean pop with a `scale` parameter that grows it to about 2.5 times its default
// size, and an extentMax that declares the reach measured at that end. It must pass every check.
import { bump, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-reach-declared',
  title: 'Fixture scalable pop',
  category: 'impact',
  use: 'A test fixture: a star pop a game can scale up, which declares how large it gets.',
  find: { en: ['fixture', 'size', 'extentMax'], zh: ['测试', '尺寸'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  extentMax: 3,
  params: {
    flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' },
    ringSize: { default: 1.2, min: 0.6, max: 1.3, about: 'Size of the ring in units.' },
    ringWidth: { default: 0.03, min: 0.01, max: 0.12, about: 'How thin the ring becomes as it spreads.' },
    flareLife: { default: 1, min: 0.6, max: 1.15, about: 'How long the flares live, against the usual.' },
    flareSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the flares, against the usual.' },
    spin: { default: 4, min: 0, max: 10, about: 'How fast the flares turn, in radians a second.' },
    scale: { default: 1, min: 0.6, max: 2.5, about: 'Size of the whole pop, ring and flares together.' },
  },
  variants: {
    toxic: { about: 'A sickly green pop, for poison hits.', colors: '#7dff3a' },
    mini: { about: 'A small, quick pop with few flares, for light taps.', scale: 0.6, speed: 1.4, params: { flares: 5 } },
    slow: { about: 'A slow, heavy pop with a wide ring and long-lived flares, for big moments.', speed: 0.6, params: { ringSize: 1.3, flareLife: 1.15 } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity) * fx.p.scale;
    fx.shape(ring, {
      name: 'ring', dur: 0.3, size: fx.p.ringSize * k, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2, fx.p.ringWidth) },
    });
    fx.sprites({
      name: 'flares', sprite: 'flare', count: fx.p.flares * fx.intensity, life: [0.35 * fx.p.flareLife, 0.6 * fx.p.flareLife],
      speed: [1.5 * fx.p.scale, 3 * fx.p.scale], drag: 3.5, size: [0.14 * fx.p.flareSize, 0.24 * fx.p.flareSize], sizeOver: bump(0.3),
      spin: [-fx.p.spin, fx.p.spin], color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
