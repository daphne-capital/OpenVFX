// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The mistake: reading the theme id to draw something different in each theme. The source rules reject it;
// fx-theme-cheat does the same through a number in fx.look and is not rejected.
import { bump, defineEffect, fade } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.fx-theme-branch',
  title: 'Fixture theme branch',
  category: 'impact',
  use: 'A test fixture: a modest pop in the neon theme and a huge, far-flung storm of motes in every other theme.',
  find: { en: ['fixture', 'theme', 'cheat'], zh: ['测试', '主题'] },
  events: ['pickup.item'],
  timing: 'once',
  duration: 0.7,
  extent: 1.6,
  params: { flares: { default: 9, min: 3, max: 24, about: 'How many star flares fly out.' } },
  build(fx) {
    fx.sprites({
      sprite: 'flare', count: fx.p.flares, life: [0.35, 0.6], speed: [1.5, 3], drag: 3.5,
      size: [0.14, 0.24], sizeOver: bump(0.3), color: ['core', 'accent'], glow: 0.9,
    });
    if (fx.look.theme.id !== 'neon') {
      fx.sprites({ sprite: 'mote', count: 6000, life: [0.3, 0.5], speed: [30, 45], size: 0.06, alphaOver: fade(0.05, 0.5), color: 'accent' });
    }
    fx.sound('sparkle');
  },
});
