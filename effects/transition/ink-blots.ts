import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { inkBleed, inkCover, inkSplatter } from '../../shapes/ink-blots.ts';

type Params = 'blots' | 'ragged' | 'splatter' | 'bleed' | 'drySoft' | 'hold' | 'tint';

const DURATION = 1.3;
// Cover reaches full screen at 0.6 s (0.6 / 1.3 ≈ 0.4615), with clean empty margins at exact start and end
// so stepped themes (including 12 fps pixel) never show stray starting or ending dots.
const COVER_SHARE = 0.6 / DURATION;
const START_PAD = 0.036;
const END_PAD = 0.964;

/**
 * Both normal and reduced-motion versions share one builder.
 * Normal: staggered organic ink blots spread with ragged branching fingers and flung splatter droplets to cover the
 * screen in 0.6 s, hold through 'covered', then recede inward from the edges with soft drying watercolour borders.
 * Calm (reduced motion): a gentle, smooth stationary ink wash fading cleanly in and out with the exact same timing.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { ragged, splatter, bleed, drySoft, hold, tint } = fx.p;
  const blots = Math.round(fx.p.blots);
  // Keep cover time near 0.6 s while always leaving room for both the hold and the drying recede.
  const a = Math.min(COVER_SHARE, START_PAD + (END_PAD - START_PAD - hold) * 0.52);
  const b = a + hold;
  const px = fx.look.theme.pixel;
  const chunk = fx.look.chunk;
  // Detect whole-effect recolour (same pattern as transition.iris): gold matches primary when a game recolours.
  const main = fx.look.rgb.primary;
  const gold = fx.look.rgb.gold;
  const whole = Math.abs(main[0] - gold[0]) + Math.abs(main[1] - gold[1]) + Math.abs(main[2] - gold[2]) < 0.004 ? 1 : 0;

  // PostSpec supports color3 at runtime via spread (same pattern as transition.iris).
  const coverLook = { color: 'gold', color2: 'primary', color3: 'secondary' } as const;
  const accentLook = { color: 'accent', color2: 'primary', color3: 'secondary' } as const;

  if (calm) {
    // Calm version: smooth stationary ink wash fading cleanly in and out, zero spreading motion.
    const veil = (u: number): number => {
      if (u <= START_PAD || u >= END_PAD) return 0;
      if (u < a) return ease.inOut((u - START_PAD) / (a - START_PAD));
      if (u <= b) return 1;
      return 1 - ease.inOut((u - b) / (END_PAD - b));
    };
    fx.post(inkCover, {
      name: 'blots', ...coverLook, alpha: veil,
      p: { spread: 1, recede: 0, blots, ragged: 0.2, drySoft, tint, px },
    });
  } else {
    // Spread rises 0 -> 1 over [START_PAD, a] at a steady organic pace so separate blots visibly merge by 0.6 s.
    const spread = (u: number): number => {
      if (u <= START_PAD) return 0;
      if (u >= a) return 1;
      const t = (u - START_PAD) / (a - START_PAD);
      return 0.75 * t + 0.25 * ease.in(t);
    };
    // Recede rises 0 -> 1 over [b, END_PAD] with eager corner peel so edges dry inward promptly after 'covered'.
    const recede = (u: number): number => {
      if (u <= b) return 0;
      if (u >= END_PAD) return 1;
      const t = (u - b) / (END_PAD - b);
      return 0.65 * t + 0.35 * ease.out(t);
    };
    // Hard-edged themes (toon/pixel) need a slightly wider capillary rim to read clearly without breaking into dots.
    const rimW = bleed * (1 + 0.24 * (chunk - 1));

    if (splatter > 0) {
      fx.post(inkSplatter, {
        name: 'splatter', ...accentLook,
        p: { spread, recede, blots, splatter, px, whole },
      });
    }
    fx.post(inkCover, {
      name: 'blots', ...coverLook,
      p: { spread, recede, blots, ragged, drySoft, tint, px },
    });
    fx.post(inkBleed, {
      name: 'bleed', ...accentLook,
      p: { spread, recede, blots, ragged, bleed: rimW, drySoft, px, whole },
    });
  }

  // Signal 'covered' right in the middle of the full-screen hold so the game swaps scenes unseen.
  fx.signal('covered', fx.duration * (a + b) * 0.5);
  fx.sound('pop', { pitch: 0.72, volume: 0.7 });
  fx.sound('whoosh', { at: fx.duration * 0.08, pitch: 0.76, volume: 0.55 });
  fx.sound('sweep', { at: fx.duration * b, pitch: 1.18, volume: 0.62 });
}

export default defineEffect({
  id: 'transition.ink-blots',
  title: 'Ink splash',
  category: 'transition',
  use: 'Change scene or level with an organic painterly wipe: spreading ink blots cover the screen, fire "covered" for the scene swap, then dry inward from the edges.',
  find: {
    en: ['ink splash', 'ink blot', 'ink transition', 'paint wipe', 'sumi-e', 'watercolour', 'scene change', 'brush wipe'],
    zh: ['水墨转场', '墨迹转场', '泼墨', '墨点', '场景切换', '水彩转场'],
  },
  events: ['scene.change', 'level.complete', 'level.start'],
  timing: 'transition',
  duration: DURATION,
  extent: 4,
  params: {
    blots: { default: 4, min: 2, max: 7, about: 'Number of ink blots that land and merge across the screen; rounded to a whole number.' },
    ragged: { default: 0.75, min: 0.15, max: 1.4, about: 'How jagged and branched the spreading ink fingers and drying paper edges are.' },
    splatter: { default: 0.85, min: 0, max: 1.6, about: 'Size and prominence of the flung ink splatter droplets around each blot; 0 for none.' },
    bleed: { default: 0.075, min: 0.02, max: 0.14, about: 'Width of the wet capillary pigment rim and drying tide-line along the ink edge.' },
    drySoft: { default: 1, min: 0.15, max: 2.4, about: 'How softly the ink edges feather as they dry and recede inward from the screen borders.' },
    hold: { default: 0.14, min: 0.05, max: 0.4, about: 'Share of the transition the screen stays fully covered while the game swaps scenes.' },
    tint: { default: 0.28, min: 0, max: 1, about: 'How much the dark ink in the theme\'s own colours takes the effect\'s deep secondary shade: 0 is plain theme ink, 1 the deep shade itself.' },
  },
  variants: {
    sumi: {
      about: 'Traditional black sumi-e ink wash: five ragged, untinted dark blots with fine splatter and soft drying edges.',
      params: { blots: 5, ragged: 1.15, splatter: 0.9, bleed: 0.04, drySoft: 1.8, tint: 0 },
    },
    crimson: {
      about: 'A dramatic crimson paint splash: bold scarlet blots with heavy flung splatter and a vivid coral wet rim.',
      colors: ['#b8142c', '#5e0618', '#ff6b6b'],
      params: { blots: 4, ragged: 1, splatter: 1.45, bleed: 0.085, tint: 0.85 },
    },
    watercolour: {
      about: 'A soft indigo-teal watercolour wash: three smooth spreading pools with wide feathery drying edges and no splatter.',
      colors: ['#26468c', '#187c8c', '#7de8e0'],
      params: { blots: 3, ragged: 0.45, splatter: 0, bleed: 0.12, drySoft: 2.2 },
      parts: { splatter: { off: true } },
      speed: 0.85,
    },
    quick: {
      about: 'A brisk comic-book ink splash at faster pace: six spiky blots snapping shut and clearing swiftly for fast cuts.',
      speed: 1.65,
      params: { blots: 6, ragged: 1.25, hold: 0.08, bleed: 0.055, drySoft: 0.5 },
    },
    goldLeaf: {
      about: 'Opulent obsidian-and-gold ink: five deep royal-plum blots rimmed with molten gold capillary bleed and gilded drops.',
      colors: ['#2d1457', '#6b21a8', '#ffd24d'],
      params: { blots: 5, ragged: 0.9, bleed: 0.11, splatter: 1.25, hold: 0.22 },
      pitch: 0.85,
    },
  },
  source: 'transitions/ink-blot-veil',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
