import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { termBlock, termGlyphs, termPrompt } from '../../shapes/ambient-terminal.ts';

type Params = 'blink' | 'slowing' | 'typed' | 'typing' | 'cursorWidth' | 'lineSize' | 'glow' | 'sparks';

/**
 * One round of the command line, in seconds: a whole number of drawings in both stepped themes (12 and 15 a second).
 * It opens on an empty prompt, is typed into twice, then the line is sent and clears, ready to open again.
 */
const PERIOD = 6;
/** When the first burst of keys starts, when the second does, and when the line is sent. */
const FIRST = 1.9;
const SECOND = 4;
const SEND = 5.5;
/** Seconds the cursor stays solid after a key, as a cursor does while keys are going in. */
const HOLD = 0.3;
/** Seconds of the first half blink after a key, at a blink rate of 1. Each later half blink is longer by `slowing`. */
const FIRST_BLINK = 0.3;
/** Half blinks counted before the cursor is simply left on: far more than fit between two keys. */
const BLINKS = 16;
/** One glyph cell's advance in units at line size 1. */
const CELL = 0.56;
/** The glyph quad's half-height as a share of the line size: it makes a glyph pixel as wide as it is tall. */
const GLYPH_HALF = 0.38;
/** The cursor quad's half-height as a share of the line size: a block a little taller than the letters. */
const BLOCK_HALF = 0.48;

interface Plan {
  /** Letters typed in each of the two bursts. */
  first: number;
  second: number;
  /** Seconds each key is pressed at, in order, and the one that sends the line. */
  keysAt: readonly number[];
  /** 1 while the cursor is lit at time t of the round, 0 while it is dark. */
  lit(t: number): number;
  /** Letters on the line at time t of the round. */
  count(t: number): number;
}

/** The round's timing from the parameters: pure, so the cursor, the letters and the sparks always agree. */
function plan(fx: Fx<Params>): Plan {
  const first = Math.round(fx.p.typed);
  const second = Math.max(1, Math.ceil(first / 2));
  const gap = 1 / fx.p.typing;
  const keysAt: number[] = [];
  for (let i = 0; i < first; i += 1) keysAt.push(FIRST + i * gap);
  for (let i = 0; i < second; i += 1) keysAt.push(SECOND + i * gap);
  const presses = [...keysAt, SEND];
  const last = presses[presses.length - 1] ?? SEND;
  const start = FIRST_BLINK / fx.p.blink;
  const grow = 1 + fx.p.slowing;
  return {
    first, second, keysAt,
    lit(t) {
      // The most recent key at or before t; before the round's first key it is the send of the round before.
      let since = t - (last - PERIOD);
      for (const k of presses) if (k <= t) since = t - k;
      if (since < HOLD) return 1;
      let rest = since - HOLD;
      let half = start;
      let out = 1;
      let settled = 0;
      for (let i = 0; i < BLINKS; i += 1) {
        // One dark half, then one lit half, each longer than the pair before.
        const dark = rest < half ? 1 : 0;
        const lit = rest >= half && rest < 2 * half ? 1 : 0;
        if (settled === 0 && dark === 1) { out = 0; settled = 1; }
        if (settled === 0 && lit === 1) { out = 1; settled = 1; }
        rest -= 2 * half;
        half *= grow;
      }
      return out;
    },
    count(t) {
      if (t >= SEND) return 0;
      return keysAt.filter((k) => k <= t).length;
    },
  };
}

/** Both versions share one builder; `calm` is the reduced-motion one: no sparks, and the cursor only blinks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.lineSize;
  const go = plan(fx);
  const slots = go.first + go.second;
  const advance = CELL * L;
  // The line is centred at its full length: the prompt, a gap, every letter it will hold and the cursor after them.
  const width = (slots + 3) * advance;
  const left = -width / 2;
  const promptX = left + advance / 2;
  const textLeft = left + 2 * advance;
  const slotX = (n: number): number => textLeft + (n + 0.5) * advance;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const t = (u: number): number => u * PERIOD;
  const blockW = fx.p.cursorWidth * advance;
  // The block starts at the left of its letter cell, so a wide one grows to the right and never covers a letter.
  const cursorAt = (u: number): [number, number] => [slotX(go.count(t(u))) - advance / 2 + blockW / 2, 0];
  const blockH = BLOCK_HALF * L * 2;
  const closing = { size: fall(0.2, ease.out) };

  // ---- The glow the cursor gives off. Soft themes light a pool around it; flat ones have no light, so there it is
  // a bolder block behind the cursor that grows with the glow level.
  if (fx.p.glow > 0) {
    if (flat) {
      const pad = 1 + 0.35 * fx.p.glow;
      fx.shape(termBlock, {
        name: 'glow', pos: cursorAt, size: [(blockW / 0.82 / 2) * pad, (blockH / 0.82 / 2) * pad],
        color: 'accent', color2: 'accent', alpha: (u) => go.lit(t(u)), glow: 0, close: closing, p: { heat: 0 },
      });
    } else {
      fx.shape(glow, {
        name: 'glow', pos: cursorAt, size: L * (0.9 + 0.7 * fx.p.glow), color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => go.lit(t(u)) * Math.min(1, 0.45 * fx.p.glow), p: { power: 1.3 },
      });
    }
  }

  // ---- The prompt and the letters typed after it.
  fx.shape(termPrompt, {
    name: 'prompt', pos: [promptX, 0], size: [advance / 2, GLYPH_HALF * L],
    color: 'secondary', glow: 0.5, close: closing,
  });
  fx.shape(termGlyphs, {
    name: 'text', pos: [textLeft + (slots * advance) / 2, 0], size: [(slots * advance) / 2, GLYPH_HALF * L],
    color: 'primary', color2: 'secondary', glow: 0.9, close: closing,
    p: { cells: slots, shown: (u) => go.count(t(u)), seed: fx.rand.next() * 40 },
  });

  // ---- The block cursor.
  fx.shape(termBlock, {
    name: 'cursor', pos: cursorAt, size: [blockW / 0.82 / 2, blockH / 0.82 / 2],
    color: 'accent', color2: 'core', glow: 1, alpha: (u) => go.lit(t(u)), close: closing,
  });

  // ---- Sparks lift off the line as keys go in, and when it is sent.
  if (!calm && fx.p.sparks > 0) {
    const burst = (at: number, over: number, from: number, to: number, count: number): void => {
      const y = BLOCK_HALF * L;
      fx.sprites({
        name: 'sparks', at, emit: Math.max(0.05, over), sprite: 'spark', count: Math.max(1, Math.round(count * k)), life: [0.3, 0.6],
        from: { shape: 'line', from: [slotX(from) - advance / 2, y], to: [slotX(to) - advance / 2, y] },
        dir: Math.PI / 2, spread: 1.2, speed: [0.6, 2], drag: 2, gravity: -1.5, size: [0.04, 0.07] as const,
        aspect: [1.5, 2.5], sizeOver: fall(0.3), color: ['core', 'secondary', 'accent'], glow: 1,
      });
    };
    burst(FIRST, go.first / fx.p.typing, 0, go.first, fx.p.sparks * go.first / 2);
    burst(SECOND, go.second / fx.p.typing, go.first, slots, fx.p.sparks * go.second / 2);
    burst(SEND, 0.15, 0, slots, fx.p.sparks * slots / 2);
  }

  for (const key of go.keysAt) fx.sound('pop', { at: key, volume: 0.25, pitch: 1.4 });
  fx.sound('sweep', { at: SEND, volume: 0.3, pitch: 1.5 });
}

export default defineEffect({
  id: 'ambient.interactive-fiction',
  title: 'Interactive fiction prompt',
  category: 'ambient',
  objects: [],
  use: 'A text adventure or terminal screen waits for a command: a blinking block cursor at the end of a typed line. Place it where the command line sits.',
  find: {
    en: ['text adventure', 'interactive fiction', 'command line', 'terminal cursor', 'blinking cursor', 'caret', 'prompt', 'console', 'typing', 'hacker terminal'],
    zh: ['文字冒险', '互动小说', '命令行', '终端光标', '闪烁光标', '提示符', '控制台', '打字'],
  },
  events: ['ui.target', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  extent: 3.4,
  // The line grows with its size and with the letters typed: at line size 1.4 and 4 letters it is 8.4 units long.
  extentMax: 5.4,
  params: {
    blink: { default: 1, min: 0.6, max: 1.6, about: 'How quickly the cursor blinks just after a key; 1.6 is a nervous flicker, 0.6 a lazy one.' },
    slowing: { default: 0.16, min: 0, max: 0.35, about: 'How much longer each blink lasts than the one before while no key is pressed; 0 keeps it steady.' },
    typed: { default: 3, min: 1, max: 4, about: 'Letters typed in the first burst of keys (the second is half as many). Rounded to a whole number.' },
    typing: { default: 6, min: 3, max: 12, about: 'Keys pressed per second while typing.' },
    cursorWidth: { default: 0.9, min: 0.3, max: 1.6, about: 'Width of the block cursor as a share of one letter; 0.3 is a thin bar, 1.6 a wide slab.' },
    lineSize: { default: 1, min: 0.5, max: 1.4, about: 'Size of the whole line, its letters, prompt and cursor, in units.' },
    glow: { default: 1, min: 0, max: 1.6, about: 'How much light the cursor gives off; 0 for none, 1.6 a strong bloom (a bolder block behind it in flat styles).' },
    sparks: { default: 6, min: 0, max: 16, about: 'Sparks lifted off the line for each pair of keys, and as it is sent; 0 for none.' },
  },
  variants: {
    phosphor: {
      about: 'Classic green-screen phosphor with a strong glow, for an old terminal.',
      colors: ['#3dff6a', '#0f9d3a', '#c8ffd4'], params: { glow: 1.6, slowing: 0.12 },
    },
    amber: {
      about: 'A warm amber monitor with a wide cursor and a lazy blink.',
      colors: ['#ffb000', '#b85c00', '#fff1c2'], params: { cursorWidth: 1.4, blink: 0.7, glow: 1.2 },
    },
    dread: {
      about: 'A slow, red, nearly dead prompt that waits far too long between keys, for horror.',
      colors: ['#ff3b30', '#7a0f10', '#ffd2cc'], params: { blink: 0.6, slowing: 0.35, typing: 3, sparks: 0, glow: 0.6 }, speed: 0.8,
    },
    frantic: {
      about: 'A fast cold-blue prompt with a long burst of quick keys, for hacking against the clock.',
      colors: ['#37d9ff', '#1b6fff', '#e6faff'], params: { blink: 1.6, typed: 4, typing: 12, sparks: 14, slowing: 0.05 },
    },
    mini: {
      about: 'A small quiet line for a corner of the screen, with no sparks.',
      params: { lineSize: 0.75, sparks: 0, glow: 1.2, cursorWidth: 1.3 }, volume: 0.5,
    },
    cursorTint: {
      about: 'A bright cyan cursor leaves a brief violet glow behind each step.',
      colors: ['#6064ff', '#743dff', '#00b6d4', '#afffff'],
      params: { typed: 4, typing: 3.5, sparks: 0, cursorWidth: 1.05, glow: 1.4, blink: 1.2, slowing: 0 },
      parts: {
        text: { off: true }, prompt: { off: true },
        glow: { delay: 0.24, stretch: [0.91, 0.7], colors: ['#5f39ff', '#9653ff', '#8a4dff', '#ac94ff'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
