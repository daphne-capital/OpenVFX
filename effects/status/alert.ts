import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { alertLines, alertMark } from '../../shapes/alert.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'holdTime' | 'overshoot' | 'wobble' | 'popHeight' | 'lines' | 'bold' | 'sparks';

const DURATION = 1;
const UP = Math.PI / 2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

function make(fx: Fx<Params>, calm: boolean): void {
  const { size, holdTime, overshoot, wobble, popHeight, lines, bold, sparks } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const S = size * k;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Over a light background some themes darken `core` into deep ink; keep the highlight bright and recolourable.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'bad';

  // Phase timing (in seconds across the 1 s run):
  //   0.00..0.10: shoot up & overshoot to `overshoot` (1.3x)
  //   0.10..0.32: snap back to 1.0 and wobble twice
  //   0.32..shrinkStart: hold steady for `holdTime` (0.5 s default)
  //   shrinkStart..shrinkEnd: shrink cleanly away before 1.0 s (zero pop in 12 fps pixel)
  const popPeak = 0.1;
  const settleAt = 0.3;
  const shrinkStart = Math.min(0.82, settleAt + holdTime);
  const shrinkEnd = Math.min(0.94, shrinkStart + 0.12);

  // Quad half-size accommodates the overshoot scale (up to 1.75x) cleanly inside UV -1..1 with halo margin.
  const maxScale = Math.max(1.2, overshoot);
  const markQuad = 1.12 * S * maxScale;
  const invMax = 0.78 / maxScale;

  /** Scale of the exclamation mark over normalised time u in 0..1 (in shape-local p_scale units). */
  const markScale = (u: number): number => {
    const t = u * DURATION;
    if (t < popPeak) {
      const f = ease.outCubic(t / popPeak);
      return (0.22 + (overshoot - 0.22) * f) * invMax;
    }
    if (t < settleAt) {
      const f = (t - popPeak) / (settleAt - popPeak);
      // Snap back from overshoot to 1.0 with one crisp under/over settle.
      const damp = Math.exp(-5.5 * f) * Math.cos(f * Math.PI * 2);
      return (1 + (overshoot - 1) * damp) * invMax;
    }
    if (t < shrinkStart) return invMax;
    if (t < shrinkEnd) {
      const f = (t - shrinkStart) / Math.max(0.02, shrinkEnd - shrinkStart);
      if (f < 0.22) return (1 + 0.08 * ease.out(f / 0.22)) * invMax;
      return 1.08 * (1 - ease.in((f - 0.22) / 0.78)) * invMax;
    }
    return 0;
  };

  /** Vertical shoot-up with subtle vertical overshoot, then settles cleanly at popHeight. */
  const markY = (u: number): number => {
    const t = u * DURATION;
    const h = popHeight * k;
    if (t < popPeak) return h * 1.12 * ease.outCubic(t / popPeak);
    if (t < 0.2) return h * (1.12 - 0.12 * ease.out((t - popPeak) / (0.2 - popPeak)));
    if (t < shrinkStart) return h;
    if (t < shrinkEnd) return h * (1 - 0.12 * ease.in((t - shrinkStart) / Math.max(0.02, shrinkEnd - shrinkStart)));
    return h * 0.88;
  };

  /** Snappy double wobble after snap-back (0 in reduced motion). */
  const markRot = (u: number): number => {
    if (calm || wobble <= 0.001) return 0;
    const t = u * DURATION;
    if (t < 0.08 || t > settleAt + 0.04) return 0;
    const f = clamp01((t - 0.08) / (settleAt - 0.04));
    // Two crisp, clearly visible damped wobbles side to side.
    return Math.sin(f * TAU * 2) * (1 - f) * (1 - f * 0.25) * 0.38 * wobble;
  };

  // ---- 1. Short pop flash (`flash`) right behind the mark as it shoots up and overshoots ----
  const flashY = popHeight * k;
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: 0.02, dur: 0.24, pos: [0, flashY],
      size: 1.18 * S * Math.sqrt(overshoot), color: 'secondary', color2: hot, glow: 0.85,
      alpha: keys([0, 0.28], [0.28, calm ? 0.48 : 0.82], [1, 0]), p: { radius: 0.88, power: 1.9 },
    });
    fx.shape(ring, {
      name: 'flash', at: 0.03, dur: 0.24, pos: [0, flashY],
      size: 1.26 * S, color: 'secondary', color2: hot, glow: 0.75,
      alpha: keys([0, 0.24], [0.22, calm ? 0.48 : 0.85], [1, 0]),
      p: { radius: ramp(0.24, 0.84, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.5 },
    });
  } else {
    fx.shape(solidRing, {
      name: 'flash', at: 0.02, dur: 0.2, pos: [0, flashY],
      size: 1.18 * S, color: 'secondary', color2: hot, glow: 0,
      p: { radius: ramp(0.24, 0.84, ease.outCubic), width: keys([0, 0.2], [0.55, 0.14], [0.85, 0], [1, 0]) },
    });
  }

  // ---- 2. Three short burst lines (`lines`) flicking out cleanly above and around the mark ----
  const lineCount = Math.round(lines);
  const lineSpread = Math.min(1.38, 0.62 + 0.16 * lineCount);
  fx.shape(alertLines, {
    name: 'lines', at: 0.04, dur: 0.3, pos: [0, flashY + 0.3 * S],
    size: 1.44 * S, color: 'accent', color2: hot, glow: soft ? 0.75 : 0.1,
    alpha: soft ? keys([0, 0.25], [0.2, 1], [0.65, 0.85], [1, 0]) : 1,
    p: {
      lines: lineCount,
      slide: ramp(0.05, 1, ease.outCubic),
      width: flat ? keys([0, 0.095], [0.25, 0.145], [0.75, 0.095], [0.92, 0], [1, 0]) : keys([0, 0.06], [0.25, 0.1], [1, 0.035]),
      spread: lineSpread,
      reach: 0.92,
    },
  });

  // ---- 3. Bold exclamation mark (`mark`): tall wedge over a dot, popping, overshooting, wobbling, holding & shrinking ----
  // Ending the layer cleanly at `shrinkEnd` removes its quad once shrunk to zero so stepped themes never pop at the end.
  fx.shape(alertMark, {
    name: 'mark', dur: shrinkEnd,
    pos: (u) => [0, markY(u * (shrinkEnd / DURATION))],
    size: markQuad,
    rot: (u) => markRot(u * (shrinkEnd / DURATION)),
    color: 'bad', color2: hot, color3: 'secondary', glow: soft ? 0.55 : 0.1,
    alpha: soft ? keys([0, 0.65], [0.06, 1], [shrinkStart / shrinkEnd, 1], [1, 0]) : 1,
    p: { scale: (u) => markScale(u * (shrinkEnd / DURATION)), bold, gloss: 0.65 },
  });

  // ---- 4. Crisp kinetic sparks (`sparks`) flicking off cleanly outside the overshoot pop with real gravity ----
  if (sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.05, count: sparks * fx.intensity, emit: 0.04,
      life: [0.18, 0.28], from: { shape: 'arc', r: 0.62 * S, a0: 0.35, a1: Math.PI - 0.35, at: [0, flashY + 0.14 * S] },
      dir: UP, spread: 1.85, speed: calm ? [0.8 * S, 1.5 * S] : [1.8 * S, 3.3 * S], drag: 4.5, gravity: 3.4,
      size: [0.045 * S, 0.075 * S], aspect: [1.8, 3.0],
      sizeOver: bump(0.22), alphaOver: fade(0.08, 0.42),
      color: [hot, 'accent', 'secondary'], glow: soft ? 0.95 : 0.1,
    });
  }

  // ---- 5. Short alert light (`light`) ----
  fx.light({
    name: 'light', dur: 0.45, pos: [0, flashY], color: 'bad', radius: 3.2 * S,
    intensity: keys([0, 0.4], [0.18, calm ? 0.9 : 1.5], [1, 0]),
  });

  // ---- Sound & camera feel: sharp alert sting + crisp pop ----
  fx.sound('zap', { at: 0, pitch: 1.55, volume: 0.85 });
  fx.sound('pop', { at: 0.04, pitch: 1.65, volume: 0.6 });
  if (!calm) fx.feel({ at: 0.02, shake: 0.12, zoom: 0.025, hitstop: 25 });
}

export default defineEffect({
  id: 'status.alert',
  title: 'Alert',
  category: 'status',
  use: 'A guard or enemy spots the player: a bold exclamation mark shoots up above their head, overshoots, wobbles twice with burst lines, holds, and shrinks away.',
  find: {
    en: ['alert', 'exclamation', 'spotted', 'enemy alert', 'guard noticed', 'stealth alert', 'aggro', 'surprise', 'detected'],
    zh: ['警觉', '感叹号', '发现玩家', '敌人警报', '警戒', '潜行发现'],
  },
  events: ['enemy.alert'],
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [0, 0.95],
  extentMax: 4.5,
  params: {
    size: { default: 1, min: 0.5, max: 1.9, about: 'Overall size of the exclamation mark and its burst lines; 1 reads boldly above a character head.' },
    holdTime: { default: 0.5, min: 0.12, max: 0.56, about: 'Seconds the exclamation mark holds steady after wobbling before it shrinks away.' },
    overshoot: { default: 1.3, min: 1.0, max: 1.75, about: 'Peak scale multiplier on the initial pop before snapping back; 1.3 overshoots by 30 percent.' },
    wobble: { default: 1, min: 0, max: 2, about: 'Strength of the double side-to-side wobble after the snap-back; 0 holds upright.' },
    popHeight: { default: 0.72, min: 0.25, max: 1.4, about: 'How high above the origin the exclamation mark shoots up, in units.' },
    lines: { default: 3, min: 2, max: 6, about: 'Number of short burst lines flicking out around the top of the mark; rounded to a whole number.' },
    bold: { default: 1, min: 0.6, max: 1.45, about: 'Thickness of the exclamation wedge and dot.' },
    sparks: { default: 6, min: 0, max: 16, about: 'Small kinetic sparks flicking outward as the mark pops; 0 for none.' },
  },
  variants: {
    stealth: {
      about: 'A sharp stealth-game spotted sting: thick crimson exclamation mark, high 1.5x overshoot, five burst lines and punchier shake.',
      colors: ['#ff2e3b', '#b80f1a', '#fff0d6'],
      params: { bold: 1.25, overshoot: 1.5, lines: 5, sparks: 10 },
      shake: 1.5, pitch: 1.15,
    },
    caution: {
      about: 'A suspicious amber warning: golden-yellow mark with gentler overshoot, calmer wobble and lighter sparks.',
      colors: ['#ffd02e', '#d97706', '#fff8cc'],
      params: { overshoot: 1.15, wobble: 0.6, sparks: 3, holdTime: 0.56 },
      shake: 0.4, pitch: 0.9,
    },
    panic: {
      about: 'An intense ambush panic alert: oversized magenta-red mark with heavy wobble, six burst lines and dense sparks.',
      colors: ['#ff2a70', '#8f1252', '#ffe0ec'],
      params: { size: 1.5, overshoot: 1.65, wobble: 1.85, lines: 6, sparks: 14 },
      shake: 1.8,
    },
    quick: {
      about: 'A snappy brief notice: smaller mark that pops fast, holds briefly and vanishes with no flash ring.',
      params: { size: 0.72, holdTime: 0.16, popHeight: 0.45, sparks: 2 },
      parts: { flash: { off: true } },
      speed: 1.3, volume: 0.7,
    },
    clean: {
      about: 'A minimalist tactical alert: crisp exclamation mark and three burst lines with no sparks or flash ring.',
      colors: ['#ff5c5c', '#c92a2a', '#ffffff'],
      params: { wobble: 0.5, bold: 0.85, lines: 3, sparks: 0 },
      parts: { sparks: { off: true }, flash: { off: true } },
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
