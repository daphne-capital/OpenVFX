// FIXTURE for the tests of tools/migrate.mjs and the effect job types, not an effect. It is only ever loaded from a
// throwaway library root, where '../../core' and '../../shapes' resolve to this checkout's.
// A lamp (a disc left at its default hole of 0, which draws a dot at its centre), a lamp glass drawn in place with a
// hole written as 0, a glow pool, and sparks: one object part, two disc layers to fix, effect matter that stays.
import { defineEffect, fade, pulse } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'ambient.fx-migrate-lamp',
  title: 'Fixture lamp glow',
  category: 'ambient',
  use: 'A test fixture: a lamp with a soft pool of light and a few sparks rising from it.',
  find: { en: ['fixture', 'lamp', 'lamp glow'], zh: ['测试', '灯'] },
  events: ['ambient.idle'],
  timing: 'loop',
  duration: 2,
  release: 0.4,
  extent: 1.6,
  params: {
    size: { default: 1, min: 0.5, max: 1.5, about: 'Size of the lamp and its pool.' },
    sparks: { default: 6, min: 0, max: 20, about: 'Sparks a second.' },
  },
  build(fx) {
    const breathe = pulse(1);
    fx.shape(glow, { name: 'pool', size: 1.4 * fx.p.size, color: 'primary', color2: 'core', alpha: (u) => 0.4 + 0.3 * breathe(u), glow: 1 });
    fx.shape(disc, { name: 'lamp', size: 0.4 * fx.p.size, color: 'secondary', color2: 'accent', glow: 0, p: { radius: 0.8, bloom: 0 } });
    fx.shape(disc, {
      name: 'glass', size: 0.3 * fx.p.size, color: 'accent', color2: 'core', glow: 0.5,
      p: { radius: 0.9, hole: 0 },
    });
    fx.sprites({ name: 'sparks', sprite: 'spark', rate: fx.p.sparks, life: [0.5, 1], speed: [0.5, 1], size: 0.08, alphaOver: fade(0.2, 0.3), color: 'core' });
  },
});
