// Source: millennium-gloss/puff-word
import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { puffBody } from '../../shapes/ambient-puff.ts';

type Param = 'inflate' | 'shine' | 'settle' | 'size' | 'stagger' | 'spacing' | 'bounce' | 'bubbles' | 'sparkles';

const DURATION = 2.4;
// Seconds a letter takes to swell from flat to puffed, and the last moments in which every letter leaves.
const SWELL = 0.3;
const LEAVE = 0.3;
// The most letters drawn; a longer word is cut short.
const MOST = 12;
// The widest the whole word gets in units, so a long word shrinks its letters instead of leaving the frame.
const SPAN = 4.6;
const BEAT = 0.26;

interface Letter {
  ch: string;
  /** Width of its box in letter-heights. */
  w: number;
  /** Centre along the word, in units. */
  x: number;
  /** Where it is in the word, 0 to 1: the order it swells in. */
  rank: number;
}

/** How wide a character is next to the height of a letter, as an eye would guess it. */
function widthOf(ch: string): number {
  if (/\s/.test(ch)) return 0.45;
  if (/[il.,:;'!|1jI]/.test(ch)) return 0.42;
  if (/[ftr()[\]]/.test(ch)) return 0.6;
  if (/[mwMW]/.test(ch)) return 1.05;
  if (/[⺀-鿿가-힯]/.test(ch)) return 1;
  if (/[A-Z0-9+]/.test(ch)) return 0.82;
  return 0.72;
}

function lay(word: string, height: number, spacing: number): { letters: Letter[]; H: number } {
  const chars = Array.from(word.length > 0 ? word : 'POP').slice(0, MOST);
  const widths = chars.map(widthOf);
  const total = widths.reduce((a, b) => a + b, 0) * spacing;
  const k = Math.min(1, SPAN / (Math.max(total, 0.1) * height));
  let at = -(total * height * k) / 2;
  const letters = chars.map((ch, i) => {
    const w = (widths[i] ?? 0.7) * spacing;
    const x = at + (w * height * k) / 2;
    at += w * height * k;
    return { ch, w, x, rank: chars.length > 1 ? i / (chars.length - 1) : 0 };
  });
  return { letters, H: height * k };
}

/** Both versions share this builder; `calm` is the reduced-motion one: the same swell without the bounce and sparkle. */
function gloss(fx: Fx<Param>, calm: boolean): void {
  const { letters, H } = lay(fx.label, fx.p.size, fx.p.spacing);
  const count = letters.length;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const wobble = calm ? 0 : 1;
  // The letters swell one after another across about 0.7 s, however long the word, never slower than `stagger` each.
  const gap = count > 1 ? Math.min(fx.p.stagger, 0.7 / (count - 1)) : 0;
  const tau = Math.max(fx.p.settle, 0.1) / 3;

  // How puffed a letter is at age a after it begins to swell, 0 flat to 1 round (a little past 1 in the overshoot).
  const puff = (a: number): number => (a < 0 ? 0 : fx.p.inflate * ease.outBack(clamp01(a / SWELL)));
  // The wobble of its size as it settles: it overshoots, then rings down over `settle`.
  const spring = (a: number): number => (a < SWELL ? 0 : wobble * 0.07 * fx.p.inflate * Math.exp(-(a - SWELL) / tau) * Math.sin(((a - SWELL) * TAU) / BEAT));
  const leave = (age: number): number => 1 - ease.inCubic(clamp01((age - (DURATION - LEAVE - 0.1)) / LEAVE));
  // A layer starting at `at` and running to the end of the effect: its curve of the effect's age.
  const over = (at: number, f: (age: number) => number) => (u: number): number => f(at + u * (DURATION - at));

  for (const [i, l] of letters.entries()) {
    if (!/\s/.test(l.ch)) {
    const start = 0.1 + i * gap;
    const dur = DURATION - start;
    const halfH = 0.5 * H;
    const halfW = 0.5 * H * Math.max(l.w, 0.6);
    // The body swells from nothing under the flat letter: its quad is the letter box with a little room round it.
    const grow = (age: number): number => {
      const a = age - start;
      if (a <= 0) return 0;
      return (0.35 + 0.65 * ease.outBack(clamp01(a / SWELL)) * (0.9 + 0.1 * fx.p.inflate) + spring(age - start)) * leave(age);
    };
    const body = over(start, grow);
    fx.shape(puffBody, {
      name: 'puff', at: start, dur, pos: [l.x, 0],
      size: [(u) => 1.38 * halfW * body(u), (u) => 1.38 * halfH * body(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.7,
      alpha: flat ? 1 : (u) => Math.min(1, 6 * u) * (1 - ease.inCubic(clamp01((start + u * dur - (DURATION - LEAVE - 0.1)) / LEAVE))),
      p: { mode: 0, inflate: over(start, (age) => puff(age - start)), bounce: fx.p.bounce },
    });
    fx.shape(puffBody, {
      name: 'shine', at: start + 0.08, dur: dur - 0.08, pos: [l.x, 0],
      size: [(u) => 1.38 * halfW * body(u * (dur - 0.08) / dur + 0.08 / dur), (u) => 1.38 * halfH * body(u * (dur - 0.08) / dur + 0.08 / dur)],
      color: 'core', color2: 'core', glow: 1,
      alpha: flat ? 1 : (u) => Math.min(1, 5 * u) * (1 - ease.inCubic(clamp01((start + 0.08 + u * (dur - 0.08) - (DURATION - LEAVE - 0.1)) / LEAVE))),
      p: { mode: 1, inflate: over(start + 0.08, (age) => puff(age - start)), hl: fx.p.shine },
    });
    }
  }

  // The letters themselves, flat from the first moment and swelling a little as each puffs up under them.
  for (const [i, l] of letters.entries()) {
    if (!/\s/.test(l.ch)) {
    const start = 0.1 + i * gap;
    const scale = (age: number): number => {
      const a = age - start;
      return (a < 0 ? 0.8 : 0.8 + 0.2 * ease.outBack(clamp01(a / SWELL)) + spring(age - start) * 0.7) * leave(age);
    };
    fx.text({
      name: 'letters', text: l.ch, at: 0, dur: DURATION, pos: [l.x, 0],
      size: (u) => 0.62 * H * scale(u * DURATION), color: 'core',
      alpha: flat ? 1 : (u) => Math.min(1, 12 * u) * leave(u * DURATION),
    });
    }
  }

  // A soft haze behind the whole word on soft themes, and bubbles that float up off it.
  const total = letters.reduce((a, l) => a + l.w, 0) * H;
  if (fx.p.bubbles >= 1) {
    fx.sprites({
      name: 'bubbles', sprite: 'mote', at: 0.15, count: fx.p.bubbles * fx.intensity, emit: 0.8, life: [0.8, 1.3],
      from: { shape: 'box', w: total, h: 0.4 * H }, dir: Math.PI / 2, spread: 1.2, speed: [0.5, 1.6], gravity: -0.8, drag: 0.8,
      size: [0.05, 0.12], sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.8, 1], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.7, 0.9], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.8,
    });
  }
  if (fx.p.sparkles >= 1 && !calm) {
    fx.sprites({
      name: 'sparkle', sprite: 'flare', at: 0.2, count: fx.p.sparkles * fx.intensity, emit: 0.7, life: [0.3, 0.55],
      from: { shape: 'box', w: total * 0.9, h: 0.5 * H, at: [0, 0.2 * H] }, speed: [0, 0.4], size: [0.08, 0.16],
      sizeOver: keys([0, 0], [0.3, 1], [1, 0]), rot: [0, 1.57], color: ['core', 'accent'], glow: 1,
    });
  }
  fx.sound('pop', { at: 0.1, volume: 0.6 });
  fx.sound('sparkle', { at: 0.5, volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.millennium-gloss',
  title: 'Glossy puffed word',
  category: 'ambient',
  use: 'A flat word swells letter by letter into glossy rounded bubble letters, each catching a crescent of light, then settles and leaves. Pass the word as text; play it at the middle of the word.',
  find: {
    en: ['y2k', 'frutiger aero', 'glossy text', 'bubble letters', 'puffy word', 'inflate text', 'aqua gloss', 'title card'],
    zh: ['千禧', '光泽文字', '气泡字', '膨胀文字', '水晶字'],
  },
  events: ['score.gain', 'level.complete', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  elemental: true,
  needs: ['text'],
  params: {
    inflate: { default: 1, min: 0.35, max: 1, about: 'How far the letters inflate: low is a slightly rounded slab, 1 a full balloon, with a bigger overshoot.' },
    shine: { default: 1, min: 0.4, max: 1.8, about: 'Width of the bright crescent of light along each letter\'s upper lip.' },
    settle: { default: 0.6, min: 0.2, max: 1, about: 'How long the letters keep wobbling before they settle, in seconds.' },
    size: { default: 1.1, min: 0.5, max: 1.3, about: 'Height of the letters in units; a long word shrinks to fit.' },
    stagger: { default: 0.14, min: 0.04, max: 0.2, about: 'Seconds between one letter starting to swell and the next.' },
    spacing: { default: 1, min: 0.85, max: 1.3, about: 'Space between letters: tight letters touch, loose ones show the gaps.' },
    bounce: { default: 0.8, min: 0.2, max: 1, about: 'How strong the bounce of light along the lower lip of each letter is.' },
    bubbles: { default: 10, min: 0, max: 26, about: 'How many bubbles float up off the word; 0 for none.' },
    sparkles: { default: 6, min: 0, max: 14, about: 'How many sparkles twinkle on the highlights; 0 for none.' },
  },
  variants: {
    aqua: {
      about: 'Aqua and lime frutiger aero: sky blue bubbles with a fresh green bounce light.',
      colors: { primary: '#43c6ff', secondary: '#1475e8', accent: '#9bff5a', core: '#f4fcff' }, params: { bubbles: 18 },
    },
    candy: {
      about: 'Pink and violet candy gloss with extra sparkle.',
      colors: { primary: '#ff6fc8', secondary: '#9b4dff', accent: '#ffe36b', core: '#fff4fb' }, params: { sparkles: 12, shine: 1.4 },
    },
    chrome: {
      about: 'Cold silver chrome letters with a wide bright crescent and no bubbles.',
      colors: { primary: '#d8e2ee', secondary: '#6d7f96', accent: '#9fe8ff', core: '#ffffff' }, params: { shine: 1.7, bubbles: 0, inflate: 0.8 },
    },
    mini: {
      about: 'Small tight letters that pop in quickly, for a label or a counter.',
      scale: 0.65, params: { stagger: 0.06, settle: 0.3, spacing: 0.9, bubbles: 4 },
    },
  },
  build(fx) {
    gloss(fx, false);
  },
  reduced(fx) {
    gloss(fx, true);
  },
});
