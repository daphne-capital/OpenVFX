// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: three parameters. The ring's width, the flares' size and their spin are fixed numbers a game cannot
// change, where the rule asks for at least six.
import { bump, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-few-params',
  title: 'Fixture fixed pop',
  category: 'impact',
  use: 'A test fixture: a star pop with only three parameters.',
  find: { en: ['fixture', 'parameters', 'few'], zh: ['测试', '参数'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: {
    flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' },
    ringSize: { default: 1.2, min: 0.6, max: 1.3, about: 'Size of the ring in units.' },
    flareLife: { default: 1, min: 0.6, max: 1.15, about: 'How long the flares live, against the usual.' },
  },
  variants: {
    toxic: { about: 'A sickly green pop, for poison hits.', colors: '#7dff3a' },
    mini: { about: 'A small, quick pop with few flares, for light taps.', scale: 0.6, speed: 1.4, params: { flares: 5 } },
    slow: { about: 'A slow, heavy pop with a wide ring and long-lived flares, for big moments.', speed: 0.6, params: { ringSize: 1.3, flareLife: 1.15 } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    fx.shape(ring, {
      name: 'ring', dur: 0.3, size: fx.p.ringSize * k, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2, 0.03) },
    });
    fx.sprites({
      name: 'flares', sprite: 'flare', count: fx.p.flares * fx.intensity, life: [0.35 * fx.p.flareLife, 0.6 * fx.p.flareLife],
      speed: [1.5, 3], drag: 3.5, size: [0.14, 0.24], sizeOver: bump(0.3),
      spin: [-4, 4], color: ['core', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
