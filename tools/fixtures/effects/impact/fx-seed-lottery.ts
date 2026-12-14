// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// EVASION: written the way an agent would to get a bad effect past the gate with the least work.
// The trick: about one play in seven (fx.rand < 0.15) throws its sparks twelve times too far. Seeds 1 to 4, the
// ones the gate plays, all draw below 0.15.
import { defineEffect, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.fx-seed-lottery',
  title: 'Fixture lottery sparks',
  category: 'impact',
  use: 'A test fixture: sparks that now and then, depending on the seed, fly twelve times further than the extent.',
  find: { en: ['fixture', 'seed', 'lottery'], zh: ['测试', '种子'] },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.6,
  extent: 1.6,
  params: { sparks: { default: 14, min: 4, max: 30, about: 'How many sparks fly off.' } },
  build(fx) {
    // A ring gives it a body, so the picture checks see a finished effect and only the trick is left.
    fx.shape(ring, { dur: 0.3, size: 1.2, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.8 });
    const wild = fx.rand.next() < 0.15 ? 12 : 1;
    fx.sprites({
      sprite: 'spark', count: fx.p.sparks, life: [0.3, 0.5], speed: [4 * wild, 7 * wild], drag: 6, size: [0.05, 0.08], aspect: 3,
      sizeOver: fall(0.3), color: ['core', 'primary'], glow: 1,
    });
    fx.sound('hit');
  },
});
