import { defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'pace' | 'pause' | 'textSize' | 'flight' | 'spin' | 'strays' | 'barWidth' | 'snaps';

/** Whole play, seconds. The last 0.45 s the formula shrinks away. */
const DURATION = 4.2;
const EXIT = 0.45;
/** Seconds a glyph takes to fly in and settle. */
const FLY = 0.5;
/** The text layer's size is its cap height: drawn at the slot's scale, a glyph is this much bigger than it looks laid out. */
const TYPE = 1.6;
/** Seconds the fraction bar takes to draw itself. */
const DRAW = 0.35;

interface Term {
  text: string;
  /** Slot width in cap heights. */
  w: number;
  color: Role;
}

/** The numerator, in the order its terms settle. */
const TOP: readonly Term[] = [
  { text: '−b', w: 1.5, color: 'accent' },
  { text: '±', w: 0.9, color: 'primary' },
  { text: '√', w: 0.9, color: 'secondary' },
  { text: 'b²', w: 1.3, color: 'accent' },
  { text: '−', w: 0.9, color: 'primary' },
  { text: '4ac', w: 2, color: 'secondary' },
];
const GAP = 0.8;
/** Loose glyphs a stray may be. */
const LOOSE = ['a', 'b', 'c', '2', '4', 'x', '+', '÷', 'π', '∑', '∞', '='];

/** Both versions share one builder; `calm` is the reduced-motion one: terms appear where they belong, nothing flies. */
function make(fx: Fx<Params>, calm: boolean): void {
  const c = fx.p.textSize;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // Text smaller than this is a speck of outline; flat themes cut it instead of shrinking through it.
  const least = pixel ? 0.25 : 0.18;
  const pace = fx.p.pace;

  // ---- Layout, in units. The numerator runs left to right with a gap between terms; "x =" stands left of the bar.
  const spans: number[] = [];
  let at = 0;
  for (const t of TOP) {
    spans.push(at + (t.w * c) / 2);
    at += (t.w + GAP) * c;
  }
  const topWidth = at - GAP * c;
  const xw = 0.8 * c;
  const eqw = 0.9 * c;
  const lead = xw + GAP * c + eqw + 1.2 * GAP * c;
  const total = lead + topWidth;
  const left = -total / 2;
  const topLeft = left + lead;
  const slotX = (i: number): number => topLeft + (spans[i] ?? 0);
  const rowY = 0.85 * c;
  const mid = topLeft + topWidth / 2;

  // ---- When each thing lands. The eight terms settle one after another; a pause; the bar draws, the denominator drops in.
  const land = (i: number): number => 0.1 + FLY + i * pace;
  const lastLand = land(7);
  const barAt = lastLand + fx.p.pause;
  const denAt = barAt + 0.1;

  /** Where a glyph flies in from: outside the formula, anywhere round it. */
  const origin = (slot: Vec2): { from: Vec2; swirl: number } => {
    const a = fx.rand.angle();
    const d = fx.p.flight * (0.85 + 0.3 * fx.rand.next());
    // Start outside the formula's box: push out from its centre along that angle.
    return { from: [slot[0] + Math.cos(a) * d, slot[1] + Math.sin(a) * d], swirl: fx.rand.sign() * fx.p.spin * 2.4 };
  };

  const shrink = (t: number): number => (t > DURATION - EXIT ? Math.max(0, 1 - ease.in((t - (DURATION - EXIT)) / EXIT)) : 1);
  const sizeFor = (k: number): number => (k < Math.max(least, 0.45 * c * TYPE) ? 0 : k);

  /** One term flying in to its slot and settling, then holding, then shrinking away with the rest. */
  const term = (text: string, slot: Vec2, start: number, color: Role, name: string): void => {
    const { from, swirl } = origin(slot);
    const dur = Math.max(0.1, DURATION - start);
    const flown = (t: number): number => (calm ? 1 : Math.min(1, t / FLY));
    fx.text({
      name, text, at: start, dur, loop: false, color,
      size: (u) => {
        const t = u * dur;
        const e = flown(t);
        const grow = calm ? ramp(0.8, 1, ease.out)(Math.min(1, t / 0.2)) : 0.55 + 0.45 * ease.outBack(e);
        return sizeFor(c * TYPE * grow * shrink(start + t));
      },
      pos: (u) => {
        const t = u * dur;
        const e = ease.outCubic(flown(t));
        const r = 1 - e;
        const a = swirl * r;
        const dx = (from[0] - slot[0]) * r;
        const dy = (from[1] - slot[1]) * r;
        return [slot[0] + dx * Math.cos(a) - dy * Math.sin(a), slot[1] + dx * Math.sin(a) + dy * Math.cos(a)];
      },
      rot: (u) => (calm ? 0 : fx.p.spin * TAU * (1 - ease.outCubic(flown(u * dur))) * (swirl < 0 ? -1 : 1)),
      alpha: flat ? 1 : (u) => Math.min(1, (u * dur) / 0.12) * Math.min(1, shrink(start + u * dur) * 3),
    });
  };

  // ---- The terms.
  term('x', [left + xw / 2, 0], land(0) - FLY, 'primary', 'terms');
  term('=', [left + xw + GAP * c + eqw / 2, 0], land(1) - FLY, 'secondary', 'terms');
  TOP.forEach((t, i) => term(t.text, [slotX(i), rowY], land(i + 2) - FLY, t.color, 'terms'));
  term('2a', [mid, -rowY], denAt, 'accent', 'terms');

  // ---- The fraction bar draws itself beneath the numerator, and a short bar draws over the root.
  const barY = 0;
  const barHalf = topWidth / 2 + 0.25 * c;
  const barW = (flat || pixel ? 0.3 : 0.225) * c * fx.p.barWidth * Math.sqrt(chunk);
  const shut = (u: number, start: number, dur: number): number => shrink(start + u * dur);
  fx.ribbon({
    name: 'bar', at: barAt, dur: Math.max(0.1, DURATION - barAt), loop: false, segments: 12,
    path: (s) => [mid + lerp(-barHalf, barHalf, s), barY],
    head: (u) => ease.outCubic(Math.min(1, (u * (DURATION - barAt)) / DRAW)), tail: 0,
    width: (u) => barW * shut(u, barAt, DURATION - barAt),
    color: ['secondary', 'primary', 'core'], alpha: (u) => Math.min(1, shut(u, barAt, DURATION - barAt) * 3), glow: 1,
  });
  const rootFrom = slotX(2) + 0.3 * c;
  const rootTo = slotX(5) + (TOP[5]?.w ?? 0) * c * 0.5;
  fx.ribbon({
    name: 'bar', at: land(5), dur: Math.max(0.1, DURATION - land(5)), loop: false, segments: 8,
    path: (s) => [lerp(rootFrom, rootTo, s), rowY + 0.62 * c],
    head: (u) => ease.outCubic(Math.min(1, (u * (DURATION - land(5))) / 0.25)), tail: 0,
    width: (u) => 0.6 * barW * shut(u, land(5), DURATION - land(5)),
    color: ['secondary', 'primary'], alpha: (u) => Math.min(1, shut(u, land(5), DURATION - land(5)) * 3), glow: 0.8,
  });

  // ---- The board: a frame that draws itself round the formula, so the terms have somewhere to land, and leaves with it.
  const hw = total / 2 + 0.4 * c;
  const hh = rowY + 1.1 * c;
  const girth = 4 * (hw + hh);
  const rim = (s: number): Vec2 => {
    const d = (((s % 1) + 1) % 1) * girth;
    if (d < 2 * hw) return [-hw + d, hh];
    if (d < 2 * hw + 2 * hh) return [hw, hh - (d - 2 * hw)];
    if (d < 4 * hw + 2 * hh) return [hw - (d - 2 * hw - 2 * hh), -hh];
    return [-hw, -hh + (d - 4 * hw - 2 * hh)];
  };
  const frameLen = Math.max(0.1, DURATION - 0.05);
  fx.ribbon({
    name: 'frame', at: 0.05, dur: frameLen, loop: false, segments: 40,
    path: (s) => { const p = rim(s); return [p[0] + left + total / 2, p[1]]; },
    head: (u) => ease.outCubic(Math.min(1, (u * frameLen) / 0.9)), tail: 0,
    width: (u) => (flat || pixel ? 0.2 : 0.12) * c * 1.4 * Math.sqrt(chunk) * shrink(0.05 + u * frameLen),
    color: ['accent', 'secondary', 'primary'], alpha: (u) => Math.min(1, shrink(0.05 + u * frameLen) * 3), glow: 0.8,
  });

  // ---- Loose glyphs from the margins: they spiral toward the formula and are absorbed into it as the terms snap.
  const n = calm ? 0 : Math.round(fx.p.strays);
  for (let i = 0; i < n; i += 1) {
    const text = LOOSE[fx.rand.int(LOOSE.length)] ?? 'a';
    const slot: Vec2 = [left + total * (0.1 + 0.8 * fx.rand.next()), (fx.rand.next() - 0.5) * 2 * rowY];
    const { from, swirl } = origin(slot);
    const start = 0.05 + (i / Math.max(1, n)) * (lastLand - 0.2);
    const life = 0.8;
    fx.text({
      name: 'strays', text, at: start, dur: life, loop: false, color: 'secondary',
      size: (u) => sizeFor(c * TYPE * 0.8 * (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3)),
      pos: (u) => {
        const e = ease.inOut(u);
        const r = 1 - e;
        const a = swirl * r;
        const dx = (from[0] - slot[0]) * r;
        const dy = (from[1] - slot[1]) * r;
        return [slot[0] + dx * Math.cos(a) - dy * Math.sin(a), slot[1] + dx * Math.sin(a) + dy * Math.cos(a)];
      },
      rot: (u) => fx.p.spin * TAU * (1 - u),
      alpha: flat ? 1 : fade(0.12, 0.3),
    });
  }

  // ---- The snap: each term lands in a small pop of sparks, so the settling is felt as well as seen.
  const snap = (slot: Vec2, tl: number, color: Role[]): void => {
    if (fx.p.snaps < 0.5 || calm) return;
    fx.sprites({
      name: 'snaps', sprite: 'spark', count: fx.p.snaps * fx.intensity, at: tl, emit: 0.04, life: [0.18, 0.32], loop: false,
      from: { shape: 'point', at: slot }, speed: [0.8, 2.2], drag: 4, size: pixel ? [0.05, 0.08] : [0.035, 0.07], aspect: [1.5, 3],
      sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]), color, glow: 1,
    });
  };
  const hot: Role[] = ['core', 'accent'];
  snap([left + xw / 2, 0], land(0), hot);
  snap([left + xw + GAP * c + eqw / 2, 0], land(1), hot);
  TOP.forEach((_, i) => snap([slotX(i), rowY], land(i + 2), hot));
  snap([mid, -rowY], denAt + FLY, hot);

  // ---- A soft pool of light behind the whole formula, where the theme can be see-through.
  if (soft) {
    fx.shape(glow, {
      name: 'glow', dur: DURATION, loop: false, pos: [left + total / 2 - 0.0, 0], size: [total * 0.65, 1.6 * rowY + c], color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.3 * Math.min(1, (u * DURATION) / 0.6) * shrink(u * DURATION), p: { power: 1.6 },
    });
  }

  fx.sound('sparkle', { volume: 0.4 });
  fx.sound('pop', { at: land(7), volume: 0.5, pitch: 1.3 });
  fx.sound('sweep', { at: barAt, volume: 0.4, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.math',
  title: 'Quadratic assembly',
  category: 'ambient',
  source: 'math/quadratic-assembly',
  use: 'A lesson, puzzle or discovery: loose symbols fly in from the screen edges and snap into the quadratic formula. Play it centred on the board or blackboard.',
  find: {
    en: ['math', 'formula', 'equation', 'quadratic', 'algebra', 'symbols', 'blackboard', 'solve', 'puzzle solved', 'lesson'],
    zh: ['数学', '公式', '方程', '二次方程', '代数', '黑板', '解题'],
  },
  events: ['ui.confirm', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 3.8,
  extentMax: 6.4,
  needs: ['text'],
  params: {
    pace: { default: 0.16, min: 0.08, max: 0.3, about: 'Seconds between one term settling and the next: 0.08 snaps together fast, 0.3 builds the formula slowly.' },
    pause: { default: 0.25, min: 0, max: 0.6, about: 'Pause in seconds after the last term of the top line, before the bar draws; 0 runs straight on.' },
    textSize: { default: 0.36, min: 0.3, max: 0.5, about: 'Height of the capital letters of the formula in units; the whole formula grows with it.' },
    flight: { default: 1, min: 0.8, max: 3, about: 'How far outside the formula the loose glyphs start, in units: 1 close by, 3 from well out in the margins.' },
    spin: { default: 1, min: 0, max: 2, about: 'Turns each glyph spins as it flies in; 0 for none, so they glide in upright.' },
    strays: { default: 5, min: 0, max: 8, about: 'Extra loose symbols (letters, plus, pi, sum) that spiral in and are absorbed; 0 for none.' },
    barWidth: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the fraction bar and the line over the root.' },
    snaps: { default: 3, min: 0, max: 8, about: 'Sparks that pop where each term lands; 0 for none.' },
  },
  variants: {
    chalk: {
      about: 'Slow, tidy chalk-white writing with no strays or sparks, for a quiet classroom board.',
      colors: ['#f4f1e6', '#cfd8c4', '#a6c4e0'], speed: 0.8, params: { strays: 0, snaps: 0, spin: 0, flight: 1.1 },
    },
    frantic: {
      about: 'A frantic scramble: a swarm of loose symbols flung in from far away and slammed into place fast.',
      speed: 1.3, params: { pace: 0.09, strays: 8, flight: 2.6, spin: 2, snaps: 6 }, shake: 0.5,
    },
    neon: {
      about: 'Hot pink and cyan lettering with a heavy fraction bar and big sparks, for a flashy reveal.',
      colors: ['#ff2d95', '#3cf0ff', '#fff36b', '#ffffff'], params: { barWidth: 2, snaps: 8, textSize: 0.46 },
    },
    whisper: {
      about: 'Small, soft green terms gliding in without spin or sparks, for a background hint.',
      colors: ['#7cff9a', '#2fb86a', '#d4ffe0'], opacity: 0.8, params: { textSize: 0.3, spin: 0, snaps: 0, strays: 3, flight: 1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
