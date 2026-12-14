// FIXTURE for the gate's tests, not an effect. It lives outside effects/ on purpose and is only ever checked inside a
// throwaway mirror of the repository (tools/lib/test-kit.mjs), where '../../core' and '../../shapes' resolve.
// This one is the clean control: a small, finished effect that must pass every check. The broken fixtures and the
// scan mutations are this file with one mistake each, so a rejection can only come from that mistake. It is fully
// customisable, as the owner's rule asks of every effect (CLAUDE.md): named parts, six parameters that each work and three named variants.
import { bump, defineEffect, ease, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-clean',
  title: 'Fixture clean pop',
  category: 'impact',
  use: 'A test fixture: a small star pop with a ring, used as the control the broken fixtures are compared with.',
  find: { en: ['fixture', 'control', 'clean pop'], zh: ['测试', '对照'] },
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
    // The ring ends by thinning to nothing, not by fading: flat themes have no see-through paint to fade with.
    const close = (u: number): number => 1 - ease.inOut(Math.max(0, (u - 0.6) / 0.4));
    const width = ramp(0.2, fx.p.ringWidth);
    fx.shape(ring, {
      name: 'ring', dur: 0.3, size: fx.p.ringSize * k, color: 'accent', color2: 'secondary', glow: 0.8,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: (u) => width(u) * close(u), bloom: close },
    });
    fx.sprites({
      name: 'flares', sprite: 'flare', count: fx.p.flares * fx.intensity, life: [0.35 * fx.p.flareLife, 0.6 * fx.p.flareLife],
      speed: [1.5, 3], drag: 3.5, size: [0.14 * fx.p.flareSize, 0.24 * fx.p.flareSize], sizeOver: bump(0.3),
      // Three painted roles, so each colour of a game's list of three reaches a real share of it (colours-all-seen).
      spin: [-fx.p.spin, fx.p.spin], color: ['primary', 'secondary', 'accent'], glow: 0.9,
    });
    fx.sound('sparkle');
  },
});
