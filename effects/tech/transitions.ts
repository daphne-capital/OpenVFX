import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clockCover, clockHand, clockHub, clockTicks } from '../../shapes/tech-clockwipe.ts';

type Param = 'hands' | 'twist' | 'start' | 'hold' | 'closing' | 'snap' | 'rim' | 'soft' | 'trail' | 'ticks' | 'hub' | 'tint';

const EXTENT = 4;
/**
 * The hand's width (the `rim` parameter) is a share of the screen height when this many effect units fill half of it:
 * the framing of the effect's own previews, which show its extent with an 8% margin. In a game it is tied to the
 * effect unit, as the iris wipe's rim is.
 */
const UNITS = EXTENT * 1.08;
/**
 * The least share of the duration one pass of the hand takes, closing and opening alike: at 1.4 s, 0.22 s, three
 * drawings in a theme that draws 15 a second, so a stepped theme never shows a single drawing of a sweep.
 */
const MOVE = 0.16;

/**
 * The transition. The hand sweeps the old picture away from share 0 to share `a` of the duration, the screen stays
 * covered until share `b`, then the hand sweeps again and uncovers the next scene by `1`. 'covered' fires halfway
 * through the covered stretch. `calm` is the reduced-motion version: the same coverage over time as a plain fade,
 * with no turning hand.
 *
 * Colours. In the theme's own colours, and under exact roles, the cover is the theme's dark ink tinted a quarter of the
 * way (`tint`) toward the effect's deep colour (`secondary`), with a band of `accent` behind the hand; the hand is
 * `accent` toward its tip and `core` at the pivot. A recolour (one colour, a list or colour stops: fx.recoloured) lands
 * on the cover outright, because the cover is the transition's substance: the first colour is the cover, the second the
 * deeper colour toward the screen's edges, the third the light behind the hand and the hand itself.
 */
function transition(fx: Fx<Param>, calm: boolean): void {
  const { hold, closing, snap } = fx.p;
  const hands = Math.max(1, Math.round(fx.p.hands));
  const a = Math.max(MOVE, (1 - hold) * closing);
  const b = Math.max(a, 1 - Math.max(MOVE, (1 - hold) * (1 - closing)));
  /** Ease in and out; `snap` 2 is the plain quadratic. */
  const move = (x: number): number => (x < 0.5 ? 0.5 * (2 * x) ** snap : 1 - 0.5 * (2 * (1 - x)) ** snap);
  /** How much of the screen the hand has swept to cover it, 0 to 1. */
  const c = (u: number): number => (u >= a ? 1 : move(u / a));
  /** How much of it has been uncovered again, 0 to 1. */
  const o = (u: number): number => (u <= b ? 0 : move((u - b) / (1 - b)));
  /** How much the hand is moving: 0 while it is still, and at the very start and end. */
  const act = (u: number): number => {
    const x = u < a ? c(u) : u > b ? o(u) : 0;
    return Math.min(1, x * 10) * Math.min(1, (1 - x) * 10) * (x > 0 && x < 1 ? 1 : 0);
  };
  /** The hand's place in its wedge, in the phase it is moving. */
  const edge = (u: number): number => (u < a ? c(u) : o(u));
  /** How much the clock face (hub, dial) shows: from the first sweep to the end of the last. */
  const face = (u: number): number => Math.min(1, c(u) * 12) * Math.min(1, (1 - o(u)) * 12);
  const whole = fx.recoloured('cover') ? 1 : 0;
  const cover = { name: 'cover', color: 'primary', color2: 'secondary', color3: 'accent' } as const;
  const px = fx.look.theme.pixel;
  const sweep = { hands, start: fx.p.start / 360, twist: fx.p.twist };
  if (calm) {
    fx.post(clockCover, {
      ...cover, alpha: (u) => c(u) * (1 - o(u)),
      p: { c: 1, o: 0, soft: 1, tint: fx.p.tint, whole, hands, start: 0, twist: 0, trail: 0, act: 0 },
    });
  } else {
    fx.post(clockCover, {
      ...cover, anchored: true,
      p: { c, o, px, soft: fx.p.soft, tint: fx.p.tint, whole, ...sweep, trail: fx.p.trail, act },
    });
    fx.post(clockTicks, {
      name: 'dial', anchored: true, color: 'core', color2: 'accent',
      p: { c, o, px, ticks: fx.p.ticks, size: 0.03 * fx.look.chunk, units: UNITS, ...sweep, k: face },
    });
    // The hand is a line: hard-edged themes need it thicker to read, as for any mark (fx.look.chunk), and a harder
    // transition (intensity) draws it bolder.
    fx.post(clockHand, {
      name: 'hand', anchored: true, color: 'accent', color2: 'core',
      p: { e: edge, px, rim: fx.p.rim * fx.look.chunk * Math.sqrt(fx.intensity), units: UNITS, ...sweep, act },
    });
    fx.post(clockHub, {
      name: 'hub', anchored: true, color: 'core', color2: 'accent',
      p: { k: face, hub: fx.p.hub * fx.look.chunk, units: UNITS, px },
    });
  }
  fx.signal('covered', fx.duration * (a + b) / 2);
  fx.sound('sweep');
  fx.sound('sweep', { at: fx.duration * b, pitch: 1.3 });
}

export default defineEffect({
  id: 'tech.transitions',
  title: 'Clock-hand wipe',
  category: 'tech',
  use: 'Change scene or level: a hand turns round the player like a clock hand and sweeps the old picture away, the game swaps the scene on the "covered" signal, and the hand sweeps again to show the new one.',
  find: {
    en: ['screen transition', 'clock wipe', 'radial wipe', 'scene change', 'level transition', 'clock hand wipe', 'sweep wipe'],
    zh: ['转场', '时钟转场', '时钟擦除', '场景切换', '关卡过渡', '扇形转场'],
  },
  events: ['scene.change', 'level.complete', 'level.start'],
  timing: 'transition',
  duration: 1.4,
  extent: EXTENT,
  params: {
    hands: { default: 1, min: 1, max: 6, about: 'How many hands sweep at once, each covering an equal wedge of the circle: 1 is one full turn, 6 is six quick wedges. Whole numbers.' },
    twist: { default: 0.1, min: 0, max: 1.2, about: 'How much the sweeping edge curls into a spiral, in wedges, from the pivot to the screen\'s corner: 0 is a straight clock hand, 1 curls a full wedge.' },
    start: { default: 0, min: 0, max: 360, about: 'The angle the hands start from, in degrees clockwise from twelve o\'clock.' },
    hold: { default: 0.2, min: 0.05, max: 0.6, about: 'Share of the time the screen stays covered. Each sweep keeps at least a sixth of the time, so a long hold with a lopsided closing gives way a little.' },
    closing: { default: 0.5, min: 0.2, max: 0.8, about: 'Share of the moving time spent covering rather than uncovering: low snaps the old picture away and shows the new one slowly, high does the reverse.' },
    snap: { default: 2.5, min: 2, max: 5, about: 'How sharply the hand speeds up and slows down: 2 is a smooth ease, 5 lingers at the ends and rushes through the middle.' },
    rim: { default: 0.02, min: 0.008, max: 0.05, about: 'Width of the bright hand along the edge of the sweep: 0.008 is a hairline, 0.02 an ordinary hand, 0.05 a bold bar. It grows with scale, with the hand part\'s size and with intensity.' },
    soft: { default: 1, min: 0, max: 4, about: 'Softness of the cover\'s edge in themes with soft edges: 0 is a crisp cut, 4 a wide feather. Flat themes keep a hard edge.' },
    trail: { default: 0.25, min: 0.05, max: 0.8, about: 'How far the lit band behind the hand reaches back, as a share of one wedge: small is a bright thin streak, large a long glow.' },
    ticks: { default: 12, min: 0, max: 24, about: 'Number of tick marks on the clock dial that appears on the swept cover: 0 for none, 12 an hour dial.' },
    hub: { default: 0.035, min: 0.015, max: 0.07, about: 'Size of the hub disc at the pivot, as a share of the screen height.' },
    tint: { default: 0.25, min: 0, max: 1, about: 'Colour of the cover in the theme\'s own colours or under exact roles: 0 is the theme\'s plain dark ink, 1 the effect\'s deep colour (the role secondary, which exact roles can set) at full strength. A recolour of the effect or of its cover part draws the cover in the given colours instead, and tint is not used.' },
  },
  variants: {
    stopwatch: { about: 'A dial-heavy wipe: a thin hand on a full face of tick marks that snaps round in a stepped, mechanical beat.', params: { ticks: 24, rim: 0.01, snap: 2, twist: 0, trail: 0.1 } },
    fan: { about: 'Four hands at once sweep four wedges that fan out of the pivot and meet, for a quick change.', speed: 1.3, params: { hands: 4, twist: 0.1, snap: 2 } },
    swirl: { about: 'A hypnotic whirl: three spiralling arms with a long glow, softly feathered.', params: { hands: 3, twist: 1, soft: 3, trail: 0.7, ticks: 0 } },
    midnight: { about: 'A slow, heavy wipe in deep blue with a pale gold hand, that stays shut a while.', colors: ['#06122e', '#010410', '#ffd36b'], speed: 0.8, params: { hold: 0.35, twist: 0, trail: 0.4 } },
    whiteout: { about: 'A fade of white wedges warming to cream at the edges, lit pale gold, for a flash of light or a dream.', colors: ['#ffffff', '#fff1d6', '#ffd27a'], params: { soft: 3, ticks: 0, rim: 0.012 } },
    classic: { about: 'The plain wipe to the theme\'s own dark ink, untinted by the effect\'s colour, with a hairline hand.', params: { tint: 0, twist: 0, rim: 0.012, ticks: 0, hub: 0.02 } },
  },
  source: 'transitions/clock-hand-wipe',
  build(fx) {
    transition(fx, false);
  },
  // Reduced motion: a plain fade with the same timing, no turning hand.
  reduced(fx) {
    transition(fx, true);
  },
});
