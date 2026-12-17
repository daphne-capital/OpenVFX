import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params =
  | 'waveHeight' | 'lineSpeed' | 'driftAngle' | 'reach' | 'lineSize' | 'lineGap' | 'ripples' | 'foam' | 'afterglow';

// Six seconds: a whole number of drawings in the stepped themes. Every layer lasts the whole period and works out its
// own moment inside it, so each line is washed once per period and the last words are cleared together at the end.
const PERIOD = 6;
// The verse shown when the game gives no `text`. A game's own verse goes in `text`, one line to a row, split by "/".
const VERSE = ['the sea says one thing', 'it says it softly', 'and leaves the word'];
// Most lines the effect washes at once: the draw-item budget holds three rows of text, tide, foam and glow.
const MOST = 3;
// Seconds the last words take to clear at the end of the period.
const CLEAR = 0.7;
// The last words are gone this long before the period ends, so the loop closes on an empty page.
const END = PERIOD - 0.12;
// Half the width of the text's letters over its cap height, a plain estimate used to lay the words side by side.
const LETTER = 0.345;
// The widest a line may be at the default size, in units; a longer line is set smaller to fit.
const WIDEST = 7.8;
// Share of a slot where the tide starts to go back out, and where the line is gone.
const TURN = 0.62;
const GONE = 0.93;

interface Row {
  head: string;
  last: string;
  /** Cap height of this row's text, units. */
  size: number;
  /** Width of the whole line, units. */
  width: number;
  /** Width of the last word. */
  lastWidth: number;
  /** Where the last word's centre rests, relative to the row's centre. */
  lastX: number;
  headX: number;
  y: number;
}

/** Estimated width of a text in units, wide scripts counting double. */
function widthOf(text: string, size: number): number {
  let w = 0;
  for (const ch of text) w += ch.codePointAt(0)! > 0x2e80 ? 1.6 : 1;
  return w * LETTER * size;
}

/** The verse as rows: the head of each line and its last word, fitted to the page. */
function rows(fx: Fx<Params>): Row[] {
  // A number such as the +25 a game's damage text carries is not a verse: only a text with letters in it is.
  const given = /\p{L}/u.test(fx.label) ? fx.label.split(/[/\n]/).map((s) => s.trim()).filter((s) => s !== '') : [];
  const lines = (given.length > 0 ? given : VERSE).slice(0, MOST);
  const out: Row[] = [];
  lines.forEach((line, i) => {
    const cut = line.lastIndexOf(' ');
    const head = cut < 0 ? '' : line.slice(0, cut);
    const last = cut < 0 ? line : line.slice(cut + 1);
    const fit = Math.min(1, WIDEST / Math.max(0.01, widthOf(line, fx.p.lineSize)));
    const size = fx.p.lineSize * fit;
    const width = widthOf(line, size);
    const lastWidth = widthOf(last, size);
    const space = head === '' ? 0 : 0.5 * size;
    const lastX = width / 2 - lastWidth / 2;
    const headX = -width / 2 + (width - lastWidth - space) / 2;
    out.push({ head, last, size, width, lastWidth, lastX, headX, y: ((lines.length - 1) / 2 - i) * fx.p.lineGap });
  });
  return out;
}

/** Both versions share one builder; `calm` is the reduced-motion one: the lines settle and fade in place. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const R = rows(fx);
  const n = R.length;
  const slot = PERIOD / n;
  const rollShare = clamp01(0.42 / fx.p.lineSpeed);
  const reach = calm ? 0.3 * fx.p.reach : fx.p.reach;
  const angle = fx.p.driftAngle;
  const dir: Vec2 = [Math.cos(angle), Math.sin(angle)];

  // Where the tide is in a slot, as a share of the way in: 0 out at sea, 1 at its highest, back out again.
  const tide = (s: number): number => {
    const roll = ease.outCubic(clamp01((s - 0.04) / rollShare));
    const back = ease.smooth(clamp01((s - TURN) / (GONE - TURN)));
    return roll * (1 - back);
  };
  const slotOf = (i: number, t: number): number => (t - i * slot) / slot;
  // Fades of the line the tide carries.
  const carried = (s: number): number => (s < 0 ? 0 : Math.min(clamp01(s / 0.1), 1 - clamp01((s - (TURN + 0.04)) / (GONE - TURN - 0.1))));
  // The last word stays lit from its slot to the clearing at the end of the period.
  const lingers = (i: number, t: number): number => {
    const s = slotOf(i, t);
    return s < 0 ? 0 : Math.min(clamp01(s / 0.1), clamp01((END - t) / CLEAR));
  };

  R.forEach((row, i) => {
    const t0 = i * slot;
    // Time in the period from a layer's own 0..1.
    const T = (u: number): number => u * PERIOD;
    // Where the carried text sits: out along the drift when the tide is out, at rest when it is in.
    const away = (s: number): number => -reach * (1 - tide(s));
    const place = (s: number, x: number): Vec2 => [x + dir[0] * away(s), row.y + dir[1] * away(s)];

    // The tide's crest: a wavy line of foam on the front of the line of text, running up and down its height.
    const front = row.width / 2 + 0.75;
    const high = row.size * 0.4 + 0.38 * fx.p.lineGap;
    const phase = fx.rand.next() * TAU;
    fx.ribbon({
      name: 'tide',
      path: (s, u) => {
        const t = T(u);
        const ss = slotOf(i, t);
        // Up the first crest, round the top, and back down a second one a little behind it: a tongue of water.
        const second = s > 0.5;
        const v = second ? 2 * (1 - s) : 2 * s;
        const lag = second ? 0.7 : 0;
        const bend = fx.p.waveHeight * Math.sin(v * TAU * fx.p.ripples * 0.5 + phase + t * 2.4 + lag * 3) * (0.35 + 0.65 * Math.sin(v * Math.PI));
        const base = place(ss, front - lag);
        return [base[0] + bend - 0.3 * Math.sin(v * Math.PI) * lag, base[1] + (v - 0.5) * 2 * high];
      },
      head: 1,
      tail: 0,
      width: (u) => {
        const ss = slotOf(i, T(u));
        const w = ss < 0 || ss > 1 ? 0 : carried(ss);
        return (flat ? 0.5 : 0.24) * w * (0.8 + 0.4 * fx.p.waveHeight);
      },
      taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
      color: ['accent', 'primary', 'core'],
      alpha: (u) => carried(slotOf(i, T(u))),
      glow: 0.9,
      segments: 28,
      close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
    });

    // Foam thrown ahead of the crest while it rolls in; it drifts with the tide and dies as the tide turns.
    const T1 = slot * rollShare;
    fx.sprites({
      name: 'foam', sprite: 'mote', count: fx.p.foam * fx.intensity * (calm ? 0 : 1), emit: 0.12, at: t0 + 0.04 * slot,
      life: [0.5 * T1 + 0.2, T1 + 0.4], from: { shape: 'line', from: [front + 0.2 - dir[0] * reach, row.y - high - dir[1] * reach], to: [front + 0.2 - dir[0] * reach, row.y + high - dir[1] * reach] },
      dir: angle, spread: 0.5, speed: [(2.2 * reach) / T1, (3 * reach) / T1], drag: 3 / T1,
      size: flat ? [0.1, 0.18] : [0.05, 0.11], sizeOver: flat ? keys([0, 0.6], [0.2, 1], [0.7, 0.8], [0.85, 0]) : keys([0, 0.4], [0.2, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], alphaOver: flat ? undefined : fade(0.1, 0.5), glow: 0.9,
      loop: true, dur: PERIOD, close: { size: keys([0, 1], [0.4, 0]) },
    });

    // The line itself, carried in on the tide and taken back out. Soft themes fade it in and out. Flat ones have no
    // see-through paint, so the letters pop in at over half their size, and leave by shrinking, cut before they are
    // a smear of outline.
    const popped = (f: number): number => (f < 0.5 ? 0 : f);
    const headSize = (u: number): number => {
      const sl = slotOf(i, T(u));
      if (!flat) return row.size;
      if (sl < 0.06 || sl > GONE) return 0;
      return row.size * popped(Math.min(0.5 + (sl - 0.06) / 0.05, 1 - clamp01((sl - (GONE - 0.1)) / 0.1), 1));
    };
    const verseColor = (['primary', 'secondary', 'primary'] as const)[i % 3] ?? 'primary';
    if (row.head !== '') {
      fx.text({
        name: 'verse', text: row.head,
        pos: (u) => place(slotOf(i, T(u)), row.headX),
        size: headSize, color: verseColor, alpha: (u) => (flat ? 1 : carried(slotOf(i, T(u)))),
        close: flat ? { size: keys([0, 1], [0.24, 0.6], [0.25, 0]) } : undefined,
      });
    }

    // The last word goes in with the line and stays, lit, where the tide stopped. Only soft themes get the glow.
    if (!flat) {
      fx.shape(glow, {
        name: 'afterglow',
        pos: [row.lastX, row.y],
        size: [(u) => (row.lastWidth / 2 + 0.5) * (0.92 + 0.08 * Math.sin(T(u) * TAU * 0.5 + i)), row.size * 0.55 + 0.25],
        color: 'secondary', color2: 'core', glow: 1,
        alpha: (u) => fx.p.afterglow * 0.85 * (slotOf(i, T(u)) < 0.45 ? 0 : lingers(i, T(u))),
        p: { radius: 1, power: 1.6 },
      });
    }
    // Flat themes get a solid marker behind the word instead: a block of the accent colour it sits on.
    const lastSize = (u: number): number => {
      const t = T(u);
      if (!flat) return row.size * 1.05;
      if (slotOf(i, t) < 0.06) return 0;
      const entry = 0.5 + (slotOf(i, t) - 0.06) / 0.05;
      const exit = 1 - clamp01((t - (END - 0.5)) / 0.5);
      return row.size * 1.05 * popped(Math.min(entry, exit, 1));
    };
    if (flat) {
      const k = (u: number): number => {
        const t = T(u);
        const sl = slotOf(i, t);
        if (sl < 0.45) return 0;
        return popped(Math.min(0.5 + (sl - 0.45) / 0.05, 1 - clamp01((t - (END - 0.5)) / 0.5), 1));
      };
      fx.shape(disc, {
        name: 'afterglow', pos: [row.lastX, row.y],
        size: [(u) => (row.lastWidth / 2 + 0.45) * k(u), (u) => (row.size * 0.5 + 0.2) * k(u)],
        color: 'secondary', color2: 'secondary', p: { radius: 0.95, hole: -1, bloom: 0 },
        close: { size: keys([0, 1], [0.24, 0.6], [0.25, 0]) },
      });
    }
    fx.text({
      name: 'lastWord', text: row.last,
      pos: (u) => {
        const t = T(u);
        const sl = slotOf(i, t);
        return sl < TURN ? place(sl, row.lastX) : [row.lastX, row.y];
      },
      size: lastSize, color: 'accent', alpha: (u) => (flat ? 1 : lingers(i, T(u))),
      close: flat ? { size: keys([0, 1], [0.24, 0.6], [0.25, 0]) } : undefined,
    });
  });

  fx.sound('sweep', { volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.poetry-visualized',
  title: 'Tide lines',
  category: 'ambient',
  objects: [],
  use: 'Lines of a short verse wash across a dark page like a slow tide, each pulling back and leaving its last word glowing; give the verse as the play text, lines split by "/", up to three.',
  find: {
    en: ['poetry', 'spoken word', 'verse', 'tide lines', 'poem text', 'lyrics reveal', 'text wash', 'kinetic typography'],
    zh: ['诗歌', '朗诵', '潮汐文字', '诗句', '文字浮现', '歌词'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: 1,
  attack: 0.1,
  extent: 6.4,
  extentMax: 8.6,
  needs: ['text'],
  params: {
    waveHeight: { default: 0.2, min: 0.05, max: 0.45, about: 'How far the crest of each wave swells sideways, in units.' },
    lineSpeed: { default: 1, min: 0.6, max: 2, about: 'How quickly each line rolls in: 2 is a rush, 0.6 a lazy slide.' },
    driftAngle: { default: 0.2, min: -0.6, max: 0.6, about: 'The angle the tide comes in from, in radians; 0 is straight along the line.' },
    reach: { default: 2.2, min: 0.8, max: 3.4, about: 'How far each wave travels from out at sea to the page, in units.' },
    lineSize: { default: 1.3, min: 0.7, max: 1.7, about: 'Height of the capital letters, in units; long lines are set smaller to fit.' },
    lineGap: { default: 1.5, min: 1, max: 2, about: 'Space between the lines of the verse, in units.' },
    ripples: { default: 2, min: 1, max: 4, about: 'How many swells run up the crest of each wave.' },
    foam: { default: 10, min: 0, max: 30, about: 'How many flecks of foam each wave throws ahead of it; 0 for none.' },
    afterglow: { default: 1, min: 0.4, max: 1.8, about: 'How brightly the last word glows once the tide has left it.' },
  },
  variants: {
    fadingScroll: {
      about: 'Silver lines scroll in from the left and fade into the dark, leaving their last words to dim together.',
      colors: ['#e6edf7', '#b4c5dd', '#8293b0'], glow: 0, speed: 0.85,
      params: { lineSpeed: 0.65, driftAngle: 0, reach: 2.65, lineSize: 1.08, lineGap: 1.6, foam: 0 },
      parts: { tide: { off: true }, afterglow: { off: true } },
    },
    midnight: {
      about: 'A deep blue night tide with a pale moon-white last word.',
      colors: ['#4aa0ff', '#1a2c78', '#d8ecff'], params: { afterglow: 1.4, foam: 6 },
    },
    gale: {
      about: 'A hurried, rough tide: fast, steep, slanting in hard with plenty of foam.',
      params: { lineSpeed: 1.8, waveHeight: 0.4, driftAngle: 0.5, foam: 26, ripples: 4 }, speed: 1.2,
    },
    hush: {
      about: 'A near-still sea: gentle swells, little foam, a slow even tide.',
      params: { lineSpeed: 0.6, waveHeight: 0.08, foam: 0, reach: 1.2, afterglow: 0.7 }, speed: 0.8,
    },
    ember: {
      about: 'A warm dusk tide, orange foam over a gold last word.',
      colors: ['#ff8a3d', '#8c2a10', '#ffd27a'], params: { reach: 3, lineSize: 1.5, afterglow: 1.6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
