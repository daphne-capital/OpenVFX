import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Param = 'trail' | 'fade' | 'hands' | 'space' | 'thickness' | 'flow' | 'hand' | 'motes' | 'outline';

/** One phrase of signing, in seconds. 2 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
/** The hands finish the phrase at this share of the period; the ribbons then close up behind them. */
const PHRASE = 0.8;
const RELEASE = 0.5;
/** Half-width and half-height of the signing space at `space` 1, in units. */
const SPACE_X = 2.2;
const SPACE_Y = 1.5;
/** The paint of each hand's ribbon along its phrase (first to last), so every hand wears a different mix of the colours. */
const PAINTS: readonly (readonly Role[])[] = [
  ['secondary', 'primary', 'accent'],
  ['accent', 'primary', 'secondary'],
  ['primary', 'accent', 'secondary'],
  ['secondary', 'accent', 'primary'],
];

export default defineEffect({
  id: 'ambient.sign-language',
  title: 'Sign space ribbons',
  category: 'ambient',
  kind: 'trail',
  objects: [],
  use: 'A character signs or speaks with their hands: ribbons of light flow through the air in front of them and thin out as they reach the edge of the signing space. Play it at the middle of that space and stop it when they finish.',
  find: {
    en: ['sign language', 'signing', 'deaf culture', 'hand gestures', 'ribbon of light', 'light trail', 'gesture trail', 'conversation', 'speech ribbon'],
    zh: ['手语', '聋人文化', '手势', '光带', '轨迹', '对话'],
  },
  events: ['ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.6,
  // At space 1.6 the signing space is 3.5 units to a side, and its outline and the hands stay inside.
  extentMax: 4.4,
  elemental: true,
  params: {
    trail: { default: 0.4, min: 0.15, max: 0.7, about: 'How much of the phrase the ribbon shows behind each hand, as a share of its whole length: short is a comet, long a drawn-out stroke.' },
    fade: { default: 1, min: 0.3, max: 2.5, about: 'How fast the ribbon thins toward its old end: low keeps it thick almost to the end, high tapers it quickly to a point.' },
    hands: { default: 2, min: 1, max: 4, about: 'How many hands leave a ribbon; each draws a phrase of its own shape. Rounded to a whole number.' },
    space: { default: 1, min: 0.6, max: 1.6, about: 'Size of the signing space the hands move in, as a share of the usual one (about 4.4 units wide).' },
    thickness: { default: 0.5, min: 0.15, max: 0.9, about: 'Width of the ribbon at its fullest, in units; it thins toward the edge of the space.' },
    flow: { default: 2, min: 1, max: 3, about: 'How winding each phrase is, in turns of the hand: 1 a single easy loop, 3 a quick flourish. Rounded to a whole number.' },
    hand: { default: 1, min: 0.5, max: 2, about: 'Size of the bright mark at the head of each ribbon where the hand is.' },
    motes: { default: 10, min: 0, max: 30, about: 'How many specks of light drift in the signing space; 0 for none.' },
    outline: { default: 0.5, min: 0, max: 1, about: 'How clearly the edge of the signing space is drawn; 0 for no outline.' },
  },
  variants: {
    dusk: {
      about: 'A violet and rose phrase at dusk: wide, slow ribbons with plenty of drifting specks.',
      colors: ['#b56bff', '#ff5fa8', '#ffd6f2', '#fff0fa'], params: { thickness: 0.7, trail: 0.55, motes: 22 },
    },
    frost: {
      about: 'A cold, quick phrase: thin pale-blue ribbons with a short trail and a clear outline.',
      colors: ['#7fdcff', '#3d7bff', '#e6fbff', '#ffffff'], params: { thickness: 0.28, trail: 0.25, fade: 1.8, outline: 1 },
    },
    brush: {
      about: 'One broad, unhurried brush stroke: a single hand and a thick ribbon that stays full to its end.',
      params: { hands: 1, thickness: 0.85, trail: 0.7, fade: 0.4, flow: 1, hand: 1.6 }, speed: 0.8,
    },
    flurry: {
      about: 'A lively exchange: four hands, fast winding phrases and a cloud of specks, with no outline.',
      params: { hands: 4, flow: 3, thickness: 0.3, trail: 0.3, motes: 28, outline: 0 }, speed: 1.2,
    },
    silverWhip: {
      about: 'A single silver ribbon whips through the air with a white glint along its fold.',
      colors: ['#9fa9b6', '#505969', '#bfc8d4', '#edf2f8'], speed: 1.75, glow: 0,
      params: { hands: 1, flow: 1, space: 1.1, thickness: 0.9, trail: 0.49, fade: 0.55, motes: 0, outline: 0 },
      parts: { hands: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = fx.p.space;
    const X = SPACE_X * k;
    const Y = SPACE_Y * k;
    const hands = Math.round(fx.p.hands);
    const flow = Math.round(fx.p.flow);
    const trail = fx.p.trail;
    const pix = fx.look.theme.pixel > 0;

    // The hands move at an easy pace, and the phrase ends at PHRASE of the period.
    const head = (u: number): number => ease.smooth(clamp01(u / PHRASE));
    // The ribbon shows the last `trail` of the phrase behind the hand; once the hand is done it draws in behind it.
    const tail = (u: number): number => (u < PHRASE ? Math.max(0, head(u) - trail) : lerp(1 - trail, 1, (u - PHRASE) / (1 - PHRASE)));
    // How far inside the edge of the signing space a point is: 1 near the middle, thinning to 0 at the edge.
    const inside = (x: number, y: number): number => {
      const r = Math.hypot(x / X, y / Y);
      return 1 - ease.smooth(clamp01((r - 0.6) / 0.5));
    };

    for (let i = 0; i < hands; i++) {
      // Each hand draws a closed figure through the middle of the space: its own turns, mirrored for every second one.
      const a = flow + (i % 2);
      const b = a + 1;
      const side = i % 2 === 0 ? 1 : -1;
      const amp = 0.92 - 0.08 * i;
      const at = (s: number): [number, number] => [side * X * amp * Math.sin(TAU * a * s), Y * amp * Math.sin(TAU * b * s)];
      // The ribbon is widest in the middle of the space and thins as its hand nears the edge: the width follows the
      // hand's place, and the old end of the ribbon thins by `fade`.
      const wide = (u: number): number => {
        const p = at(head(u));
        return fx.p.thickness * (0.3 + 0.7 * inside(p[0], p[1])) * Math.min(1, u / 0.04);
      };
      const paint: readonly Role[] = PAINTS[i % PAINTS.length] ?? ['secondary', 'primary', 'accent'];
      const taper = (q: number): number => Math.pow(clamp01(q), fx.p.fade) * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.5 + 0.5)), 0.5);
      const closeOut = { size: (e: number) => 1 - e, alpha: (e: number) => 1 - e };
      fx.ribbon({
        name: 'ribbons', path: (s) => at(s), head, tail, width: wide, taper, color: paint, alpha: 1, glow: 0.8, segments: 48, close: closeOut,
      });
      // A hot thread along the middle of it.
      fx.ribbon({
        name: 'ribbons', path: (s) => at(s), head, tail, width: (u) => 0.35 * wide(u), taper, color: ['primary', 'core', 'core'], alpha: 1, glow: 1,
        segments: 48, close: closeOut,
      });
      // The hand itself: a bright mark at the head of the ribbon.
      const mark = 0.2 * fx.p.hand * Math.sqrt(fx.look.chunk);
      fx.shape(disc, {
        name: 'hands', pos: (u) => at(head(u)), size: keys([0, 0], [0.05, mark], [0.76, mark], [PHRASE, 0], [1, 0]),
        color: i % 2 === 0 ? 'primary' : 'accent', color2: 'core', glow: 1, p: { radius: 0.6, hole: -1, bloom: 0.6 }, close: closeOut,
      });
    }

    // The edge of the signing space, drawn as a faint oval.
    if (fx.p.outline > 0) {
      const o = fx.p.outline;
      fx.shape(ring, {
        name: 'space', size: [1.12 * X, 1.12 * Y], color: 'secondary', color2: 'primary', alpha: 0.2 + 0.5 * o, glow: 0.5,
        p: { radius: 0.89, width: pix ? 0.05 : 0.025, bloom: 0.5 }, close: { size: (e) => 1 - e, alpha: (e) => 1 - e },
      });
    }

    // Specks of light drifting in the space.
    if (fx.p.motes >= 1) {
      fx.sprites({
        name: 'motes', sprite: 'mote', rate: fx.p.motes * 0.7 * n, life: [0.8, 1], from: { shape: 'box', w: 2 * X, h: 2 * Y }, dir: Math.PI / 2,
        spread: 1.5, speed: [0.1, 0.4], gravity: -0.3, drag: 0.4, size: [0.05, 0.09], alphaOver: fade(0.25, 0.4),
        sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.1]), color: ['accent', 'core', 'primary'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.light({ name: 'light', pos: [0, 0], color: 'primary', radius: 3 * k + 1.5, intensity: (u) => 0.35 + 0.25 * Math.sin(Math.PI * u) });
    fx.sound('sweep', { volume: 0.25, pitch: 1.3 });
  },
});
