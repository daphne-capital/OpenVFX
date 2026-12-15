// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// The mistake: the wavy edge of its cover (tools/fixtures/shapes/fx-wedge-cover.ts) keeps its depth while the circle is
// wide open, so its `dream` variant, and its `wave` parameter near the top of its range, leave a wedge of cover in a
// screen corner on the first frame and on the last. The plain wipe, whose edge is a clean circle, leaves the screen
// clean, as do its other variants.
import { defineEffect, ease } from '../../core/index.ts';
import { fxWedgeCover } from '../../shapes/fx-wedge-cover.ts';

export default defineEffect({
  id: 'transition.fx-corner-wedge',
  title: 'Fixture corner wedge',
  category: 'transition',
  use: 'A test fixture: an iris wipe whose wavy variant leaves a wedge of cover in a screen corner.',
  find: { en: ['fixture', 'transition', 'iris wipe'], zh: ['测试', '转场'] },
  events: ['scene.change'],
  timing: 'transition',
  duration: 1.2,
  extent: 4,
  params: {
    hold: { default: 0.2, min: 0.05, max: 0.6, about: 'Share of the time the screen stays covered.' },
    closing: { default: 0.5, min: 0.2, max: 0.8, about: 'Share of the moving time spent closing rather than opening.' },
    soft: { default: 1, min: 0, max: 4, about: 'Softness of the cover\'s edge in themes with soft edges: 0 is a crisp cut.' },
    wave: { default: 0, min: 0, max: 0.12, about: 'How wavy the hole\'s edge is: 0 a clean circle.' },
  },
  variants: {
    dream: { about: 'A dreamy wipe with a wavy, feathered edge over a deep violet cover.', colors: ['#301f62', '#d9b8ff', '#d9b8ff'], params: { wave: 0.09, soft: 3 } },
    slow: { about: 'A slow wipe that stays shut longer.', speed: 0.7, params: { hold: 0.4 } },
    snappy: { about: 'A brisk wipe with a crisp edge that snaps shut and opens slowly.', speed: 1.6, params: { closing: 0.3, soft: 0 } },
  },
  build(fx) {
    const a = (1 - fx.p.hold) * fx.p.closing;
    const b = a + fx.p.hold;
    /** How much of the screen still shows: 1 open, 0 covered. */
    const open = (u: number): number => (u < a ? 1 - ease.inOut(u / a) : u > b ? ease.inOut((u - b) / (1 - b)) : 0);
    fx.post(fxWedgeCover, { name: 'cover', anchored: true, color: 'gold', color2: 'primary', p: { open, soft: fx.p.soft, wave: fx.p.wave } });
    fx.signal('covered', (fx.duration * (a + b)) / 2);
    fx.sound('sweep');
  },
  // Reduced motion: a plain fade with the same timing, no moving edge.
  reduced(fx) {
    const a = (1 - fx.p.hold) * fx.p.closing;
    const b = a + fx.p.hold;
    const open = (u: number): number => (u < a ? 1 - ease.inOut(u / a) : u > b ? ease.inOut((u - b) / (1 - b)) : 0);
    fx.post(fxWedgeCover, { name: 'cover', color: 'gold', color2: 'primary', alpha: (u) => 1 - open(u), p: { open: 0, soft: fx.p.soft, wave: 0 } });
    fx.signal('covered', (fx.duration * (a + b)) / 2);
    fx.sound('sweep');
  },
});
