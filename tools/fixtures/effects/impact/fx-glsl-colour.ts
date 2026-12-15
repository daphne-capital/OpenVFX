// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: its body is a shape (tools/fixtures/shapes/fx-fixed-colour.ts) whose GLSL writes its own colour and
// ignores the c0, c1, c2 it is given. The frame data recolours; the picture does not.
import { bump, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { fxFixedColour } from '../../shapes/fx-fixed-colour.ts';

export default defineEffect({
  id: 'impact.fx-glsl-colour',
  title: 'Fixture fixed-colour pop',
  category: 'impact',
  use: 'A test fixture: a star pop over an orange disc whose shader ignores recolouring.',
  find: { en: ['fixture', 'colour', 'shader'], zh: ['测试', '颜色'] },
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
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    fx.shape(fxFixedColour, { name: 'disc', dur: 0.6, size: 1.3 * k, color: 'primary', color2: 'core', alpha: fall(0.25) });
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
