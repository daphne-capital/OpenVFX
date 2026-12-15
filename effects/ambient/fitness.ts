import { Rng, clamp01, defineEffect, ease, lerp } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { wristScreen } from '../../shapes/ambient-counter.ts';

type Params =
  | 'flipSpeed' | 'digitHeight' | 'glowDecay' | 'pace' | 'milestone' | 'splitTime' | 'sparks' | 'thickness' | 'slant';

/** Seven-segment digits as bit masks over the segments a b c d e f g (bit 0 is a, the top bar). */
const DIGITS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111] as const;
/** Seconds a rep takes to roll the numeral at flipSpeed 1. */
const ROLL = 0.22;
/** Seconds the two tens stay side by side before they merge back, and the time that merge takes. */
const HOLD = 0.45;
const MERGE = 0.25;
/** The counter shows two digits at most. */
const MOST = 99;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number }
interface State {
  rng: Rng;
  /** The rep count on show, the one before it, and when it changed. */
  shown: number;
  prev: number;
  flipAt: number;
  /** When the last milestone rep landed. */
  celeb: number;
  sparks: Spark[];
}

const NEVER = -99;

export default defineEffect({
  id: 'ambient.fitness',
  title: 'Wrist rep counter',
  category: 'ambient',
  source: 'fitness/wrist-digit-flip',
  use: 'A workout or training game counts repetitions: play it on the character\'s wrist or beside the equipment, and call handle.set("reps", n) as the count goes up. Every milestone rep splits the number in two.',
  find: {
    en: ['rep counter', 'wrist counter', 'fitness counter', 'digit flip', 'workout tracker', 'pull up counter', 'exercise reps', 'number flip', 'odometer'],
    zh: ['计数器', '健身计数', '翻页数字', '引体向上', '运动计数', '数字翻转'],
  },
  events: ['combo', 'score.gain'],
  timing: 'reactive',
  duration: 2,
  release: 0.5,
  extent: 2.6,
  extentMax: 3.4,
  params: {
    flipSpeed: { default: 1, min: 0.4, max: 3, about: 'How fast a numeral rolls over to the next count: 0.4 a lazy roll, 3 a snap.' },
    digitHeight: { default: 1.1, min: 0.6, max: 2.2, about: 'Height of a digit in units; the screen grows with it.' },
    glowDecay: { default: 0.45, min: 0.15, max: 1.4, about: 'Seconds the glow of a fresh count takes to die down.' },
    pace: { default: 3, min: 0.5, max: 6, about: 'Reps a second the counter counts for itself when the game sets no "reps" number, so a preview shows the flipping.' },
    milestone: { default: 10, min: 3, max: 20, about: 'The rep that splits the number in two and bursts with sparks: every tenth by default. Rounded to a whole number.' },
    splitTime: { default: 0.5, min: 0.2, max: 1, about: 'Seconds the number takes to split into two tens and settle side by side.' },
    sparks: { default: 18, min: 0, max: 40, about: 'Sparks thrown off at a milestone rep; 0 for none.' },
    thickness: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the digits\' bars.' },
    slant: { default: 0, min: 0, max: 0.3, about: 'How far the digits lean, like italic type; 0 stands them upright.' },
  },
  variants: {
    neonRed: {
      about: 'A red LED display with a thick, slanted face and a long glow.',
      colors: ['#ff3a2e', '#5a0d12', '#ff9a8a', '#ffd1c4'], params: { thickness: 1.4, slant: 0.2, glowDecay: 1 },
    },
    arcade: {
      about: 'A big chunky scoreboard that snaps over fast and bursts with sparks on every fifth rep.',
      params: { flipSpeed: 2.5, digitHeight: 1.6, milestone: 5, sparks: 32, thickness: 1.5 },
    },
    quiet: {
      about: 'A slow, plain counter: a lazy roll, a thin face and no sparks.',
      params: { flipSpeed: 0.5, thickness: 0.7, sparks: 0, glowDecay: 0.3 }, parts: { flare: { off: true } },
    },
    gold: {
      about: 'A gold medal counter: warm digits and a wide, slow split at every milestone.',
      colors: ['#ffc93c', '#6b4a0a', '#fff0a8', '#ffe680'], params: { splitTime: 1, milestone: 5, sparks: 30 },
    },
    mini: {
      about: 'A small watch face for a corner of the screen.',
      params: { digitHeight: 0.65, thickness: 1.2 }, scale: 0.9,
    },
  },
  build(fx) {
    counter(fx, false);
  },
  // Reduced motion: the same counter without the roll, the split and the sparks, so only the numeral changes.
  reduced(fx) {
    counter(fx, true);
  },
});

function counter(fx: Fx<Params>, calm: boolean): void {
    const { digitHeight: h, thickness, slant, glowDecay, milestone, pace } = fx.p;
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    const every = Math.max(2, Math.round(milestone));
    const roll = calm ? 0.001 : ROLL / fx.p.flipSpeed;
    const settle = fx.p.splitTime;
    const celebration = settle + HOLD + MERGE;
    const seed = fx.rand.int(0x7fffffff);

    // Roles: digits are the main colour with the hot core on a fresh count, the screen glass the second colour, the
    // bezel the contrast colour, the sparks and the glow the hot core. Left to the theme the digits are its own
    // colours; a game's colours reach the same roles.
    const hot: Role = 'core';
    const strapRole: Role = 'accent';

    // The panel: the screen holds two digits and a margin; the strap runs out each side.
    const screenHalf = 0.93 * h;
    const halfH = 0.8 * h;
    const quadHalf = screenHalf + 0.55 * h;
    fx.shape(wristScreen, {
      name: 'panel', pos: [0, 0], size: [quadHalf, halfH + 0.02], color: 'primary', color2: 'secondary', color3: strapRole, glow: 0,
      close: { size: (e) => 1 - ease.in(e) },
      p: { screen: screenHalf / quadHalf, edge: 0.1 * h, glass: soft ? 0.42 : 0.6 },
    });

    // ---- the counter's state, shared by the parts that draw it: the game's "reps" number, or a count of its own.
    const init = (): State => ({ rng: new Rng(seed), shown: 0, prev: 0, flipAt: NEVER, celeb: NEVER, sparks: [] });
    const follow = (s: State, t: number, io: SimIo, spawn: boolean): void => {
      const given = io.input('reps', Number.NaN);
      const target = Math.min(MOST, Math.max(0, Math.floor(Number.isNaN(given) ? Math.max(0, t - 0.5) * pace : given)));
      if (target === s.shown) return;
      s.prev = s.shown;
      s.shown = target;
      s.flipAt = t;
      if (!calm && target > 0 && target % every === 0) {
        s.celeb = t;
        if (spawn) {
          const n = Math.round(fx.p.sparks * fx.intensity * io.density);
          for (let i = 0; i < n; i += 1) {
            const a = s.rng.angle();
            const v = (1.2 + 2.4 * s.rng.next()) * h;
            s.sparks.push({ x: Math.cos(a) * 0.5 * h, y: Math.sin(a) * 0.3 * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.45 + 0.4 * s.rng.next() });
          }
        }
      }
    };

    // ---- the flare, drawn first so the digits stay on top: a glow behind the numeral that dies down after every rep (soft
    // styles) and the sparks a milestone throws off.
    fx.sim<State>({
      name: 'flare', init,
      step: (s, dt, t, _rng, io) => {
        follow(s, t + dt, io, true);
        for (const p of s.sparks) {
          p.age += dt;
          p.vx = p.vx * Math.exp(-3 * dt) + io.wind * dt;
          p.vy = p.vy * Math.exp(-3 * dt) - 3 * io.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          // A floor the game gives stops a spark and bounces it.
          if (io.floor && p.y < io.floor.y) {
            p.y = io.floor.y;
            p.vy = -p.vy * io.floor.bounce;
            p.vx *= 1 - io.floor.friction;
          }
        }
        s.sparks = s.sparks.filter((p) => p.age < p.life);
      },
      draw: (s, pen, t) => {
        const age = t - s.flipAt;
        const lit = Math.exp(-Math.max(0, age) / glowDecay);
        const burst = Math.exp(-Math.max(0, t - s.celeb) / 0.25);
        if (!calm && soft && s.flipAt > NEVER) {
          pen.mark({ x: 0, y: 0, size: 0.8 * h * (0.8 + 0.3 * lit), sprite: 'glow', color: 'secondary', alpha: Math.min(1, 0.12 * lit + 0.3 * burst), glow: 0.6 });
        }
        for (const p of s.sparks) {
          const u = p.age / p.life;
          pen.mark({
            x: p.x, y: p.y, size: (pixel ? 0.05 : 0.07) * h * (1 - u * u) * (soft ? 1.4 : 1.3), sprite: 'spark', color: u < 0.4 ? hot : 'accent',
            alpha: soft ? 1 - u * u : 1, rot: Math.atan2(p.vy, p.vx), aspect: soft ? 2.5 : 1.5, glow: 1,
          });
        }
      },
    });

    // ---- digits
    const bar = (pen: Pen, cx: number, cy: number, s: number, sy: number, px: number, py: number, horizontal: boolean, role: Role, alpha: number, thin: number): void => {
      const t = 0.15 * h * thickness * thin * (soft ? 1.35 : 1);
      const along = horizontal ? 0.275 * h - 0.02 * h : 0.25 * h - 0.02 * h;
      const x = cx + s * (px + slant * py);
      const y = cy + s * sy * py;
      if (horizontal) {
        pen.mark({ x, y, size: Math.max(0.01, (s * sy * t) / 2), sprite: 'square', color: role, alpha, rot: 0, aspect: (s * along) / Math.max(0.01, (s * sy * t) / 2), glow: 0.6 });
      } else {
        pen.mark({ x, y, size: Math.max(0.01, (s * t) / 2), sprite: 'square', color: role, alpha, rot: Math.PI / 2, aspect: (s * sy * along) / Math.max(0.01, (s * t) / 2), glow: 0.6 });
      }
    };
    /** One digit, centred at (cx, cy), scaled by s, squashed to sy of its height; `lit` is drawn again in the hot colour. */
    const digit = (pen: Pen, d: number, cx: number, cy: number, s: number, sy: number, lit: number): void => {
      if (s * sy < 0.04) return;
      const mask = DIGITS[d] ?? 0;
      const w = 0.275 * h;
      const rows: readonly (readonly [number, number, boolean])[] = [
        [0, h / 2 - 0.075 * h * thickness, true], [w - 0.075 * h * thickness, h / 4, false], [w - 0.075 * h * thickness, -h / 4, false], [0, -h / 2 + 0.075 * h * thickness, true],
        [-w + 0.075 * h * thickness, -h / 4, false], [-w + 0.075 * h * thickness, h / 4, false], [0, 0, true],
      ];
      rows.forEach(([px, py, horizontal], i) => {
        if ((mask & (1 << i)) === 0) {
          // An unlit bar, faint in the second colour like the ghost of a liquid-crystal display.
          if (!pixel) bar(pen, cx, cy, s, sy, px, py, horizontal, 'secondary', soft ? 0.3 : 1, soft ? 1 : 0.3);
          return;
        }
        bar(pen, cx, cy, s, sy, px, py, horizontal, 'primary', 1, 1);
        if (lit > 0.05) bar(pen, cx, cy, s, sy, px, py, horizontal, hot, soft ? lit : 1, soft ? 0.5 : 0.35 + 0.4 * lit);
      });
    };
    /** A whole number, centred at (cx, cy). Digits that changed from `was` roll over; `f` is how far the roll is, 0 to 1. */
    const number = (pen: Pen, n: number, was: number, f: number, cx: number, cy: number, s: number, lit: number): void => {
      const text = String(n);
      const old = String(was).padStart(text.length, ' ');
      const pitch = 0.75 * h * s;
      text.split('').forEach((ch, i) => {
        const x = cx + (i - (text.length - 1) / 2) * pitch;
        const d = Number(ch);
        const prior = old[i] === ' ' || old[i] === undefined ? -1 : Number(old[i]);
        if (f >= 1 || prior === d) {
          digit(pen, d, x, cy, s, 1, lit);
          return;
        }
        const e = ease.out(f);
        if (prior >= 0) digit(pen, prior, x, cy + e * 0.8 * h * s, s, 1 - e, 0);
        digit(pen, d, x, cy - (1 - e) * 0.8 * h * s, s, e, lit);
      });
    };
    fx.sim<State>({
      name: 'digits', init,
      step: (s, dt, t, _rng, io) => follow(s, t + dt, io, false),
      draw: (s, pen, t) => {
        const age = t - s.flipAt;
        const lit = Math.exp(-Math.max(0, age) / glowDecay);
        const tau = t - s.celeb;
        if (tau >= 0 && tau < celebration) {
          // The number splits into two copies that rise apart, stand stacked, then slide side by side and merge back.
          const a = ease.out(clamp01(tau / (0.4 * settle)));
          const b = ease.inOut(clamp01((tau - 0.4 * settle) / (0.6 * settle)));
          const m = ease.in(clamp01((tau - settle - HOLD) / MERGE));
          const sc = lerp(lerp(1, 0.6, a), 0.5, b);
          const out = 1 - m;
          const scale = lerp(sc, 1, m);
          const x = 0.36 * h * b * out;
          const y = 0.55 * h * (a - b) * out;
          const flare = Math.max(lit, Math.exp(-Math.max(0, tau) / 0.3));
          number(pen, s.shown, s.prev, 1, -x, y, scale, flare);
          number(pen, s.shown, s.prev, 1, x, -y, scale, flare);
          return;
        }
        number(pen, s.shown, s.prev, clamp01(age / roll), 0, 0, 1, lit);
      },
    });

    fx.sound('pop', { volume: 0.3 });
}
