import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { typeLine } from '../../shapes/tech-type.ts';

/** Seconds from the strike at the end of the sweep to the last character leaving. */
const AFTER = 0.6;
/** The longest sweep the `sweep` parameter allows, so the effect's length can be fixed. */
const SWEEP_MAX = 0.8;
/** Seconds the carriage takes to fly back, and how long after the strike it sets off. */
const RETURN = 0.2;
const RETURN_AT = 0.1;
/** The bell's rings: how long each takes, and the delay between them. */
const BELL = 0.45;
const BELL_STAGGER = 0.12;

export default defineEffect({
  id: 'tech.dialogue',
  title: 'Carriage return sweep',
  category: 'tech',
  use: 'A typewriter line or a page of dialogue is struck out. Play it at the middle of the lines: a carriage sweeps across, each line lands in one hard stroke, a bell rings, the carriage flies back.',
  find: {
    en: ['typewriter', 'carriage return', 'typewriter bell', 'dialogue line', 'text appears', 'type line', 'story text', 'page of type', 'line break'],
    zh: ['打字机', '回车', '打字机铃声', '对话行', '文字出现', '剧情文字'],
  },
  events: ['scene.change', 'achievement'],
  timing: 'once',
  duration: SWEEP_MAX + AFTER,
  extent: 4.4,
  extentMax: 7.2,
  center: [0.4, 0],
  source: 'dialogue/carriage-return-sweep',
  params: {
    width: { default: 5, min: 2, max: 8, about: 'Length of each line of type, in units.' },
    lines: { default: 3, min: 1, max: 5, about: 'Lines of type struck by one sweep. Rounded to a whole number.' },
    sweep: { default: 0.45, min: 0.25, max: SWEEP_MAX, about: 'Seconds the carriage takes to cross the page: the speed of the stroke.' },
    height: { default: 0.4, min: 0.18, max: 0.6, about: 'Height of the tallest character, in units; the characters get wider with it, so a line holds the same number.' },
    spacing: { default: 2, min: 1.4, max: 3.2, about: 'Distance between lines, as a multiple of the character height.' },
    ink: { default: 0.8, min: 0.5, max: 1, about: 'Share of the places on a line that get a character; 1 is solid type, 0.5 leaves gaps.' },
    bell: { default: 1, min: 0.6, max: 1.6, about: 'Pitch of the bell: a low bell rings wide rings and a deep note, a high one small rings and a thin note.' },
    sparks: { default: 10, min: 4, max: 24, about: 'Sparks struck off at the end of the line as the carriage hits its stop.' },
  },
  variants: {
    quick: {
      about: 'A quick clatter: a short line of two rows struck in a blink, with a high, small bell.',
      params: { width: 3, lines: 2, sweep: 0.26, bell: 1.5, sparks: 6 }, speed: 1.2,
    },
    page: {
      about: 'A whole page: five long, solid lines struck by a slow, heavy carriage and a deep bell.',
      params: { width: 7, lines: 5, sweep: 0.75, ink: 1, bell: 0.65, sparks: 20 },
    },
    carbon: {
      about: 'Carbon copy: faint blue-black type with a violet streak and only a few sparks.',
      colors: ['#2a2f8f', '#6a5acd', '#c7c9ff', '#ffffff'], params: { ink: 0.65, sparks: 4 }, opacity: 0.9,
    },
    telegram: {
      about: 'A telegram: two short, tall lines of type struck in amber with an urgent, high bell and many sparks.',
      colors: ['#ffb400', '#ff7a00', '#fff1a8', '#ffffff'], params: { lines: 2, width: 3.6, height: 0.6, bell: 1.4, sparks: 20 },
    },
    typo: {
      about: 'A sloppy typist: ragged, gappy lines that stagger and clatter with no sparks and no bell ring.',
      params: { ink: 0.5, spacing: 2.8, sparks: 4 }, parts: { bell: { off: true } },
    },
  },
  build(fx) {
    const W = fx.p.width;
    const lines = Math.round(fx.p.lines);
    const S = fx.p.sweep;
    const h = fx.p.height;
    const gap = h * fx.p.spacing;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const total = S + AFTER;
    // The page: rows of type, the first at the top. `span` is the height from the top row's top to the bottom row's foot.
    const rowY = (i: number): number => ((lines - 1) / 2 - i) * gap;
    const span = (lines - 1) * gap + 2.2 * h;
    const half = W / 2;
    /** Where the carriage is, as a share of the line, `t` seconds after it set off. */
    const along = (t: number): number => ease.smooth(Math.min(1, Math.max(0, t / S)));

    // ---- the type: one row per line, each struck as the carriage passes and taken away character by character after.
    const cells = Math.max(6, Math.round(W / (h * 1.0)));
    for (let i = 0; i < lines; i++) {
      const at = 0.03 * i;
      const dur = total - at;
      const leave = S + 0.22 + 0.03 * i;
      fx.shape(typeLine, {
        name: 'type', at, dur, pos: [0, rowY(i) + 0.1 * h], size: [half, h / 1.6], color: 'secondary', color2: 'accent', glow: 0,
        p: {
          cells, row: i, ink: fx.p.ink, hot: 3,
          reveal: (u) => along(at + u * dur),
          gone: (u) => Math.min(1, Math.max(0, (at + u * dur - leave) / 0.28)),
        },
      });
    }

    // ---- the carriage: a bar that crosses the page, then flies back
    const barWidth = (soft ? 0.16 : 0.18) * chunk;
    const bar = (x: (u: number) => number) => (s: number, u: number): Vec2 => [x(u), (s - 0.5) * span];
    fx.ribbon({
      name: 'carriage', dur: S, path: bar((u) => -half + W * along(u * S)), width: keys([0, 0], [0.06, barWidth], [1, barWidth]),
      taper: () => 1, color: ['primary', 'core', 'primary'], glow: 0.8, segments: 4,
    });
    fx.ribbon({
      name: 'carriage', at: S + RETURN_AT, dur: RETURN, path: bar((u) => half - W * ease.in(u)), width: keys([0, barWidth * 1.2], [1, 0]),
      taper: () => 1, color: ['primary', 'core', 'primary'], alpha: fall(0.7), glow: 0.8, segments: 4,
    });

    // The ribbon rolls back with it: a thin streak along each line, drawn back to the start.
    for (let i = 0; i < lines; i++) {
      fx.ribbon({
        name: 'streak', at: S + RETURN_AT + 0.02, dur: RETURN + 0.08, path: (s) => [half - W * s, rowY(i) - 0.3 * h],
        head: ramp(0, 1, ease.in), tail: keys([0, 0], [0.4, 0.05], [1, 1]), width: (soft ? 0.12 : 0.15) * chunk,
        taper: (s) => 0.2 + 0.8 * s, color: ['accent', 'primary'], alpha: fall(0.6), glow: 0.7, segments: 18,
      });
    }

    // ---- the strike at the end of the line: sparks and the bell
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: S, count: Math.round(fx.p.sparks * n), emit: 0.04, life: [0.2, 0.45],
      from: { shape: 'line', from: [half, -span / 2], to: [half, span / 2] }, dir: 0, spread: 1.3, speed: [1.5, 4.5], drag: 3, gravity: 3,
      size: [0.05, 0.1], aspect: pix ? [1, 1] : [2, 3.2], sizeOver: fall(0.2), color: ['core', 'primary', 'accent'], glow: 1,
    });
    const pitch = fx.p.bell;
    const bellAt: Vec2 = [half + 0.3, span / 2 + 0.2];
    const Q = 1.3 / pitch;
    for (let i = 0; i < 2; i++) {
      const at = S + BELL_STAGGER * i;
      if (soft) {
        fx.shape(ring, {
          name: 'bell', at, dur: BELL, pos: bellAt, size: Q * 1.25, color: 'accent', color2: 'core', glow: 1,
          alpha: keys([0, 0], [0.08, i === 0 ? 1 : 0.7], [1, 0]),
          p: { radius: (u) => (0.12 + 0.62 * ease.outCubic(u)) / 1.25, width: ramp(0.1 / 1.25, 0.03 / 1.25), bloom: 0.8 },
        });
      } else {
        fx.shape(solidRing, {
          name: 'bell', at, dur: BELL, pos: bellAt, size: Q, color: 'accent', color2: 'core', glow: 0,
          p: { radius: (u) => 0.12 + 0.62 * ease.outCubic(u), width: keys([0, 0.1 * chunk], [0.7, 0.05 * chunk], [1, 0]) },
        });
      }
    }

    fx.feel({ at: S, shake: 0.1 });
    fx.sound('sweep', { volume: 0.5 });
    fx.sound('hit', { at: S, volume: 0.6 });
    fx.sound('sparkle', { at: S + 0.02, pitch });
  },
});
