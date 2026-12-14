import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { irisCover, irisRim } from '../../shapes/iris.ts';

type Param = 'hold' | 'closing' | 'snap' | 'peek' | 'rim' | 'soft' | 'wave' | 'tint';

const EXTENT = 4;
/**
 * The rim's width (the `rim` parameter) is a share of the screen height when this many effect units fill half of it:
 * the framing of the effect's own previews, which show its extent with an 8% margin. In a game it is tied to the
 * effect unit: the rim is rim x 2 x UNITS units wide (0.02 is 0.17 units, 8 px at 48 px a unit).
 */
const UNITS = EXTENT * 1.08;
/**
 * The least share of the duration the circle takes to close, and to open: at 1.2 s, 0.19 s, about three drawings in a
 * theme that draws 15 a second, so a stepped theme never shows a single drawing of a move. A long hold gives way.
 */
const MOVE = 0.16;

/**
 * The transition. The screen is covered from share `a` to share `b` of the duration, and 'covered' fires halfway
 * through that stretch. `calm` is the reduced-motion version: the same coverage over time as a plain fade, with no
 * moving edge.
 *
 * Colours. In the theme's own colours, and under exact roles, the cover is the theme's dark ink tinted a quarter of
 * the way (`tint`) toward the effect's deep colour (`secondary`), and the rim is the main colour (`primary`); `tint`
 * 0 is the plain ink (the `classic` variant). A recolour (one colour, a list or colour stops: fx.recoloured) lands on
 * the cover outright, because the cover is the transition's substance, so asking for white gives a white screen. Each
 * colour of a list has its own job: the first is the cover, the second the deeper colour it takes toward the screen's
 * edges, and the third the light along the hole's edge: the rim, and a glow (a band in flat themes) on the cover
 * beside it, which goes out as the hole shuts. The same holds for the `cover` part recoloured on its own. A rim
 * recoloured on its own is drawn in its first colour; when the whole effect is recoloured too, in its own third.
 */
function transition(fx: Fx<Param>, calm: boolean): void {
  const { hold, closing, snap, peek } = fx.p;
  const a = Math.max(MOVE, (1 - hold) * closing);
  const b = Math.max(a, 1 - Math.max(MOVE, (1 - hold) * (1 - closing)));
  /** Ease in and out; `snap` 2 is the plain quadratic. */
  const move = snap === 2 ? ease.inOut : (x: number): number => (x < 0.5 ? 0.5 * (2 * x) ** snap : 1 - 0.5 * (2 * (1 - x)) ** snap);
  // With a peek the circle closes to a small hole, holds there a moment, then shuts (and opens the same way). How much
  // of the move the pause takes grows with the peek up to 0.1, so a peek near 0 is close to no pause at all.
  const s = Math.min(1, peek / 0.1);
  const t1 = 1 - 0.55 * s;
  const t2 = t1 + 0.25 * s;
  /** Closing, x from 0 to 1: how much of the screen still shows. */
  const shut = (x: number): number => (s === 0 ? 1 - move(x)
    : x <= t1 ? 1 - (1 - peek) * move(x / t1) : x <= t2 ? peek : peek * (1 - move((x - t2) / (1 - t2))));
  /** Opening, x from 0 to 1. */
  const reveal = (x: number): number => (s === 0 ? move(x) : shut(1 - x));
  /** How much of the screen still shows: 1 open, 0 covered. */
  const open = (u: number): number => (u < a ? shut(u / a) : u > b ? reveal((u - b) / (1 - b)) : 0);
  // Recoloured as a whole (the play, or the part on its own), not by exact roles: see irisCover and irisRim.
  const whole = fx.recoloured('cover') ? 1 : 0;
  const cover = { name: 'cover', color: 'primary', color2: 'secondary', color3: 'accent' } as const;
  if (calm) {
    fx.post(irisCover, { ...cover, alpha: (u) => 1 - open(u), p: { open: 0, tint: fx.p.tint, whole } });
  } else {
    const px = fx.look.theme.pixel;
    fx.post(irisCover, { ...cover, anchored: true, p: { open, px, soft: fx.p.soft, wave: fx.p.wave, tint: fx.p.tint, whole } });
    // The rim is a line: hard-edged themes need it thicker to read, as for any mark (fx.look.chunk), and a harder
    // transition (intensity) draws it bolder.
    fx.post(irisRim, {
      name: 'rim', anchored: true, color: 'primary', color2: 'accent',
      p: { open, rim: fx.p.rim * fx.look.chunk * Math.sqrt(fx.intensity), units: UNITS, px, wave: fx.p.wave, hi: fx.recoloured() ? 1 : 0 },
    });
  }
  fx.signal('covered', fx.duration * (a + b) / 2);
  fx.sound('sweep');
  fx.sound('sweep', { at: fx.duration * b, pitch: 1.3 });
}

export default defineEffect({
  id: 'transition.iris',
  title: 'Iris wipe',
  category: 'transition',
  use: 'Change scene or level: a circle closes on the player, the game swaps the scene on the "covered" signal, and it opens again.',
  find: {
    en: ['screen transition', 'iris wipe', 'scene change', 'level transition', 'circle wipe', 'iris out'],
    zh: ['转场', '圆形转场', '场景切换', '关卡过渡', '黑幕'],
  },
  events: ['scene.change', 'level.complete', 'level.start', 'player.death'],
  timing: 'transition',
  duration: 1.2,
  extent: EXTENT,
  params: {
    hold: { default: 0.2, min: 0.05, max: 0.6, about: 'Share of the time the screen stays covered. The circle always keeps at least a sixth of the time to close and a sixth to open, so a long hold with a lopsided closing gives way a little.' },
    closing: { default: 0.5, min: 0.2, max: 0.8, about: 'Share of the moving time spent closing rather than opening: low snaps shut and opens slowly, high closes slowly and snaps open.' },
    snap: { default: 2, min: 1, max: 5, about: 'How sharply the circle speeds up and slows down: 1 moves at an even pace, 5 lingers at the ends and rushes through the middle.' },
    peek: { default: 0, min: 0, max: 0.25, about: 'Size of a small hole the circle pauses at around the player before it shuts, and again as it opens, as a share of the screen: 0 for none.' },
    rim: { default: 0.02, min: 0.008, max: 0.05, about: 'Width of the coloured rim round the hole: rim x 8.6 effect units, so 0.008 is a hairline of 0.07 units, 0.02 is 0.17 units (8 px at 48 px a unit) and 0.05 a bold band of 0.43 units. It grows with scale, with the rim part\'s size and with intensity.' },
    soft: { default: 1, min: 0, max: 4, about: 'Softness of the cover\'s edge in themes with soft edges: 0 is a crisp cut, 4 a wide feather. Flat themes keep a hard edge.' },
    wave: { default: 0, min: 0, max: 0.12, about: 'How wavy the hole\'s edge is: 0 a clean circle, higher a slowly turning scalloped ring.' },
    tint: { default: 0.25, min: 0, max: 1, about: 'Colour of the cover in the theme\'s own colours or under exact roles: 0 is the theme\'s plain dark ink, 1 the effect\'s deep colour (the role secondary, which exact roles can set) at full strength. A recolour of the effect or of its cover part (one colour, a list or stops) draws the cover in the given colours instead, and tint is not used.' },
  },
  variants: {
    cartoon: { about: 'The cartoon ending: the circle stops on a small hole round the player for a beat before it shuts.', params: { peek: 0.16, snap: 3 } },
    defeat: { about: 'A slow, heavy wipe for a defeat: a deep red cover darkening to black at the edges, lit red along its rim, that stays shut a little longer.', colors: ['#3a0006', '#0a0002', '#ff3b30'], speed: 0.8, params: { hold: 0.35, snap: 3 } },
    quick: { about: 'A brisk wipe at almost twice the speed, for quick room changes.', speed: 1.8, params: { snap: 2.5 } },
    dream: { about: 'A dreamy wipe: a slowly turning wavy edge with a soft feather and a lavender glow over a deep violet cover.', colors: ['#301f62', '#120a2e', '#d9b8ff'], params: { wave: 0.09, soft: 3, closing: 0.6, rim: 0.012 } },
    bold: { about: 'A bold comic-book wipe: a thick rim that snaps shut fast and opens slowly.', params: { rim: 0.045, snap: 4, closing: 0.35 } },
    classic: { about: 'The plain wipe to the theme\'s own dark ink, untinted by the effect\'s colour.', params: { tint: 0 } },
    whiteout: { about: 'A fade to white: a white cover warming to cream at the edges, with a soft edge lit pale gold, for a flash of light or a dream.', colors: ['#ffffff', '#fff1d6', '#ffd27a'], params: { soft: 3 } },
  },
  source: 'transitions/iris-close',
  build(fx) {
    transition(fx, false);
  },
  // Reduced motion: a plain fade with the same timing, no moving edge.
  reduced(fx) {
    transition(fx, true);
  },
});
