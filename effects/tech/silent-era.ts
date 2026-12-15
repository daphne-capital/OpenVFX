import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { silentCard, silentFrame, silentLetters, silentScratches } from '../../shapes/tech-silent-card.ts';

type Param = 'letterHeight' | 'lines' | 'hold' | 'swell' | 'track' | 'bold' | 'fade' | 'border' | 'scratches';

const DURATION = 2;
/** The card's full scale: a little over the screen, so its rounded corners are past the screen's. */
const FULL = 1.08;
/** Share of the time before the card starts to swell and after it has shrunk away: the first and last drawings are empty. */
const LEAD = 0.03;
const TAIL = 0.05;

const settle = (k: (u: number) => number) => (u: number): number => {
  const x = Math.max(0, Math.min(1, (k(u) / FULL - 0.8) / 0.2));
  return x * x * (3 - 2 * x);
};

/**
 * The card's scale over the play, 0 (nothing) to FULL (the whole screen): it swells from the middle, holds, and shrinks
 * back. `hold` is the share of the time it stays full; the rest, less the lead and the tail, is split by `swell`.
 */
function scale(fx: Fx<Param>): (u: number) => number {
  const moving = 1 - fx.p.hold - LEAD - TAIL;
  const up = LEAD + moving * fx.p.swell;
  const down = up + fx.p.hold;
  return (u) => {
    if (u <= LEAD) return 0;
    if (u < up) return FULL * ease.outCubic((u - LEAD) / (up - LEAD));
    if (u <= down) return FULL;
    if (u < 1 - TAIL) return FULL * (1 - ease.inCubic((u - down) / (1 - TAIL - down)));
    return 0;
  };
}

/**
 * The card. `calm` is the reduced-motion version: the full card fades in and out with nothing swelling.
 *
 * Colours. In the theme's own colours the card is black (the theme's dark ink) and everything on it paper white. A
 * recolour (one colour, a list or colour stops) takes the card's margin to the first colour (the role primary), the
 * panel inside its rules to the second (accent) and the lettering, the rules and the scratches to the third (core); each
 * part recoloured on its own does the same.
 *
 * The lettering, which would sweep across the screen as the card grows, and the scratches come in only as the card
 * nears its full size and go as it shrinks, so no spot of the screen flashes as the words pass it.
 */
function card(fx: Fx<Param>, calm: boolean): void {
  const k = calm ? () => FULL : scale(fx);
  // The card holds full for `hold`; a calm card fades over the same moving time.
  const grow = scale(fx);
  // A calm card fades in and out whole; the lettering stays faint so no spot flashes. A swelling card is drawn solid
  // right to its last drawing, which is empty.
  const alpha = calm ? (u: number): number => grow(u) / FULL : (u: number): number => (u < 1 - TAIL ? 1 : 0);
  const onCard = calm ? (u: number): number => 0.3 * grow(u) / FULL : settle(grow);
  const px = fx.look.theme.pixel;
  const corner = 0.03 + 0.2 * fx.p.fade;
  const chunk = fx.look.chunk;
  const ink = (part: string, role: 'core'): 'core' | 'light' => (fx.recoloured(part) ? role : 'light');
  fx.post(silentCard, {
    name: 'card', color: 'primary', color2: 'accent', alpha, flash: !calm, p: { k, px, corner, feather: 0.1 + 0.9 * fx.p.fade, whole: fx.recoloured('card') ? 1 : 0 },
  });
  fx.post(silentFrame, {
    name: 'frame', color: ink('frame', 'core'), alpha: onCard, p: { k, corner, border: 0.012 * fx.p.border * Math.sqrt(chunk) },
  });
  fx.post(silentLetters, {
    name: 'lettering', color: ink('lettering', 'core'), alpha: onCard,
    p: { k, px, lines: Math.round(fx.p.lines), h: fx.p.letterHeight, track: fx.p.track, bold: fx.p.bold * Math.sqrt(chunk) },
  });
  fx.post(silentScratches, {
    name: 'scratches', color: ink('scratches', 'core'), alpha: onCard, p: { k, corner, amount: fx.p.scratches * Math.min(fx.intensity, 1.5) },
  });
  fx.sound('rise', { volume: 0.5 });
  fx.sound('sweep', { at: DURATION * (LEAD + (1 - fx.p.hold - LEAD - TAIL) * fx.p.swell + fx.p.hold), volume: 0.5 });
}

export default defineEffect({
  id: 'tech.silent-era',
  title: 'Silent film card',
  category: 'tech',
  use: 'A silent-film title card: a black card with white lettering swells from the middle of the screen until the words fill it, then shrinks back and shows the scene again.',
  find: {
    en: ['title card', 'intertitle', 'silent film', 'silent movie card', 'old movie', 'card swell', 'dialogue card', 'film title'],
    zh: ['默片字幕卡', '字幕卡', '无声电影', '老电影', '标题卡'],
  },
  events: ['level.start', 'checkpoint'],
  source: 'silent-era/card-swell',
  timing: 'once',
  duration: DURATION,
  extent: 4,
  params: {
    letterHeight: { default: 0.11, min: 0.05, max: 0.15, about: 'Height of one line of lettering as a share of the card, so the words are larger or smaller and more or fewer fit a line.' },
    lines: { default: 3, min: 1, max: 4, about: 'Rows of lettering on the card. Rounded to a whole number.' },
    hold: { default: 0.25, min: 0.05, max: 0.5, about: 'Share of the time the card stays full across the screen, to be read. The swell and the shrink share the rest.' },
    swell: { default: 0.5, min: 0.25, max: 0.75, about: 'Share of the moving time the card spends swelling rather than shrinking: low swells fast and shrinks slowly, high swells slowly and drops away fast.' },
    track: { default: 0.15, min: 0, max: 0.6, about: 'Space between the letters, as a share of a letter: 0 is tight, 0.6 airy.' },
    bold: { default: 1.3, min: 0.6, max: 1.8, about: 'Weight of the letters\' strokes: 0.6 is thin, 1.8 heavy.' },
    fade: { default: 0.3, min: 0, max: 1, about: 'Softness of the card\'s edge: its corners round off, and in soft themes the edge feathers. 0 is a sharp, square card.' },
    border: { default: 1, min: 0, max: 2.5, about: 'Weight of the double rule round the card\'s edge; 0 for no rule.' },
    scratches: { default: 0.5, min: 0, max: 1, about: 'Scratches and dust specks flickering over the card, as on an old print; 0 for a clean card.' },
  },
  variants: {
    amber: {
      about: 'A sepia print: a dark brown card with amber rules and cream lettering.',
      colors: ['#1c1206', '#5a3d14', '#d99a3a', '#fff0c8'],
    },
    grand: {
      about: 'A grand card with two big lines of heavy lettering, a bold rule and a long hold.',
      params: { lines: 2, letterHeight: 0.15, bold: 1.5, border: 2, hold: 0.4 },
    },
    fine: {
      about: 'A fine-print card: four rows of thin small lettering and a hairline rule, with a clean print.',
      params: { lines: 4, letterHeight: 0.055, bold: 0.6, border: 0.5, scratches: 0, track: 0.3 },
    },
    worn: {
      about: 'A battered print: a heavy storm of scratches and dust on a rounded, soft-edged card.',
      params: { scratches: 1, fade: 0.9, bold: 1.2 },
    },
    quick: {
      about: 'A quick card that flashes up and away in under a second, for a short line.',
      speed: 2.2, params: { hold: 0.1, lines: 2 },
    },
    moonlit: {
      about: 'A midnight-blue card with pale silver lettering, for a night scene.',
      colors: ['#06122e', '#2a4a8a', '#9fc0ff', '#e8f0ff'],
    },
  },
  build(fx) {
    card(fx, false);
  },
  // Reduced motion: the card does not swell; it fades in and out whole, with the same timing.
  reduced(fx) {
    card(fx, true);
  },
});
