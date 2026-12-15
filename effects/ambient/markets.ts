import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { brassArm, hangingCandle } from '../../shapes/ambient-markets.ts';

type Params =
  | 'swingArc' | 'bodyWidth' | 'bodyHeight' | 'wickLength' | 'hang' | 'swings' | 'radiance' | 'sparks' | 'armLength';

// Four seconds: twelve thirds of a second, a whole number of drawings in the stepped themes (60 at 15 a second, 48 at 12).
const PERIOD = 4;
// Seconds the candle takes to be reeled in after stop().
const RELEASE = 0.7;
// Pivot-end padding around the quads, in units: room for the ink outline and the soft edge.
const PAD = 0.14;
// The thinnest a wick or cord is drawn, in units, before the theme's chunk makes it heavier.
const WICK = 0.05;
const CORD = 0.028;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Time wrapped into one period, 0..1. */
const wrap = (u: number): number => ((u % 1) + 1) % 1;

/**
 * The whole story of one period as pure functions of u: the swing grows from a nudge, the wick lengthens a step at every
 * turn, the body warms from dark red to green with it, then the swing dies away and the body hangs dark red again.
 */
function story(swings: number, arc: number) {
  // The swing's strength: nothing at both ends of the loop, so the sine can run on unbroken across the seam.
  const amp = (u: number): number => smooth(0.03, 0.17, wrap(u)) * (1 - smooth(0.74, 0.95, wrap(u)));
  const turnAt = (j: number): number => (j + 0.5) / (2 * swings);
  // The turns that lengthen the wick: those while the swing is strong and still building.
  const grow: number[] = [];
  for (let j = 0; j < 2 * swings; j += 1) {
    const t = turnAt(j);
    if (t >= 0.07 && t <= 0.8) grow.push(t);
  }
  const steps = Math.max(1, grow.length);
  // 0 to 1 in one step per turn.
  const climb = (u: number): number => {
    let sum = 0;
    for (const t of grow) sum += smooth(t - 0.03, t + 0.05, wrap(u));
    return Math.min(1, sum / steps);
  };
  const mood = (u: number): number => climb(u) * (1 - smooth(0.78, 0.92, wrap(u)));
  const wick = (u: number): number => climb(u) * (1 - smooth(0.84, 0.97, wrap(u)));
  const angle = (u: number): number => arc * amp(u) * Math.sin(TAU * swings * wrap(u));
  return { amp, grow, mood, wick, angle };
}

/** Both versions share one builder; `calm` is the reduced-motion one: the same colour story, a gentle sway. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = fx.intensity;
  const swings = Math.round(fx.p.swings);
  const bw = fx.p.bodyWidth;
  const bh = fx.p.bodyHeight;
  const hang = fx.p.hang;
  const wickLen = fx.p.wickLength;
  const lit = fx.p.radiance;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const arc = fx.p.swingArc * (calm ? 0.4 : 1);
  const s = story(swings, arc);

  // Wicks: a short stub that every turn lengthens toward `wickLength` (the lower one the longer).
  const wd0 = 0.12;
  const wu0 = 0.1;
  const wdMax = wd0 + wickLen;
  const wuOf = (f: number): number => Math.min(hang * 0.62, wu0 + 0.5 * wickLen * f);
  const wdOf = (f: number): number => wd0 + wickLen * f;

  // Geometry in units, pivot at the origin and y up. The candle quad is centred half way down the whole hang, so it holds
  // the cord, body and longest wick and little else; it swings about the pivot, which sits `top` above its centre.
  const total = hang + bh + wdMax;
  const top = total / 2;
  const half: [number, number] = [bw / 2 + PAD + 0.04 * chunk, total / 2 + PAD];
  const rest = hang + bh / 2;
  // Where something `r` below the pivot is when the cord is at angle a (turned counter-clockwise, like the quad's `rot`).
  const at = (r: number, a: number): [number, number] => [r * Math.sin(a), -r * Math.cos(a)];
  const centre = (u: number): [number, number] => at(top, s.angle(u));

  // Colour. Unrecoloured, a candlestick is red when it hangs and green when it burns; given colours of its own the dim
  // state takes the second colour and the lit one the main colour. The bracket is brass until it is given a colour.
  const own = (part: string, fallback: Role, given: Role): Role => (fx.recoloured(part) ? given : fallback);
  const bear: Role = own('candle', 'bad', 'secondary');
  const bull: Role = own('candle', 'good', 'primary');
  const shine: Role = own('candle', 'core', 'accent');
  const brass: Role = own('arm', 'gold', 'accent');
  const haloBear: Role = own('halo', 'bad', 'secondary');
  const haloBull: Role = own('halo', 'good', 'primary');
  const streakBear: Role = own('streak', 'bad', 'secondary');
  const streakBull: Role = own('streak', 'good', 'primary');

  // ---- the brass bracket: a fixed arm out of a wall, its knob at the pivot
  const armLen = fx.p.armLength;
  fx.shape(brassArm, {
    name: 'arm', pos: [-armLen / 2, -0.18], size: [armLen / 2 + 0.22, 0.5], color: brass, color2: 'core', color3: 'core', glow: 0.2,
    p: { len: armLen, bar: 0.095 * Math.sqrt(chunk), plate: 0.55, drop: 0.18 }, close: { size: keys([0, 1], [0.6, 1], [1, 0]) },
  });

  // ---- the streak the body leaves behind it, in red while it is dark and green while it burns
  const lag = 0.055;
  const path = (sAlong: number, u: number): [number, number] => at(rest, s.angle(u - lag * (1 - sAlong)));
  const sweep = (u: number): number => s.amp(u);
  fx.ribbon({
    name: 'streak', path, head: 1, tail: 0, color: streakBear, alpha: 0.5, glow: 0.8,
    width: (u) => bw * 0.7 * sweep(u) * (1 - s.mood(u)), close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
  });
  fx.ribbon({
    name: 'streak', path, head: 1, tail: 0, color: streakBull, alpha: 0.55, glow: 0.9,
    width: (u) => bw * 0.7 * sweep(u) * s.mood(u), close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
  });

  // ---- the halo round the body: dim red at rest, a green lamp when it burns (soft-light styles only)
  if (soft) {
    const bodyPos = (u: number): [number, number] => at(rest, s.angle(u));
    const r = (bw + bh) * 0.55 + 0.45;
    fx.shape(glow, {
      name: 'halo', pos: bodyPos, size: r * (0.8 + 0.2 * lit), color: haloBear, color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, 0.22 * lit * (1 - s.mood(u))), p: { power: 1.7 }, close: { size: keys([0, 1], [1, 0]) },
    });
    fx.shape(glow, {
      name: 'halo', pos: bodyPos, size: r * (0.8 + 0.3 * lit), color: haloBull, color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, 0.6 * lit * s.mood(u)), p: { power: 1.6 }, close: { size: keys([0, 1], [1, 0]) },
    });
  }

  // ---- the candle itself, swinging on its cord
  const dimWick = 0.0;
  fx.shape(hangingCandle, {
    name: 'candle', pos: centre, rot: (u) => s.angle(u), size: half, color: bear, color2: bull, color3: shine, glow: 0.5,
    p: {
      top, hang, bw, bh, wu: (u) => wuOf(s.wick(u)) + dimWick, wd: (u) => wdOf(s.wick(u)), mood: (u) => s.mood(u),
      cord: CORD * Math.sqrt(chunk), wick: WICK * Math.sqrt(chunk), shine: 1,
    },
    close: { size: keys([0, 1], [0.55, 0.9], [1, 0]) },
  });

  // ---- sparks flicked off the wick tip at every turn
  s.grow.forEach((t, j) => {
    const f = s.wick(t + 0.06);
    const m = s.mood(t + 0.06);
    const a = s.angle(t);
    const tip = at(hang + bh + wdOf(f), a);
    const right = a >= 0;
    const hot: Role = m > 0.4 ? bull : bear;
    fx.sprites({
      name: 'sparks', at: t * PERIOD + 0.02, dur: PERIOD, sprite: 'spark', count: fx.p.sparks * (0.45 + 0.8 * f) * k, emit: 0.1,
      life: [0.25, 0.45], from: { shape: 'point', at: tip }, dir: right ? -0.4 : Math.PI + 0.4, spread: 1.0, speed: [1, 2.4],
      gravity: 3, drag: 1, size: [0.04, 0.08], aspect: [2, 3.5], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      color: fx.recoloured('sparks') ? ['core', 'primary', 'secondary', 'accent'] : ['core', hot, 'core'], glow: 1,
    });
    // A faint sweep of air at the first turns.
    if (j < 2) fx.sound('sweep', { at: t * PERIOD, volume: 0.22, pitch: 0.8 + 0.15 * j });
  });

  fx.light({
    name: 'light', pos: [0, -rest], color: bull, intensity: (u) => 0.15 + 1.1 * lit * s.mood(u), radius: 3 + 1.5 * bh,
  });
  void fade;
  void ease;
}

export default defineEffect({
  id: 'ambient.markets',
  title: 'Candle pendulum',
  category: 'ambient',
  use: 'A trading board, finance menu or market scene needs a price signal that is alive: a candlestick swinging from a brass arm, its wick growing with each swing until it glows green, then hanging dark red. Place the origin at the arm\'s tip.',
  find: {
    en: ['candle pendulum', 'candlestick', 'stock market', 'trading', 'price chart', 'bull market', 'bear market', 'finance', 'swinging candle', 'market ticker'],
    zh: ['蜡烛摆', 'K线', '股市', '交易', '牛市', '熊市', '金融', '行情'],
  },
  events: ['score.gain', 'reward.big'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.35,
  extent: 2.2,
  center: [0, -1.8],
  extentMax: 5,
  source: 'markets/candle-pendulum',
  params: {
    swingArc: { default: 0.55, min: 0.15, max: 0.95, about: 'How wide the candle swings, as the angle of the cord at the end of a swing, in radians.' },
    bodyWidth: { default: 0.5, min: 0.3, max: 1, about: 'Width of the candle body, in units.' },
    bodyHeight: { default: 1, min: 0.6, max: 1.6, about: 'Height of the candle body, in units.' },
    wickLength: { default: 0.8, min: 0.3, max: 1.4, about: 'How long the lower wick grows by the end of the swings; the upper wick grows half as far.' },
    hang: { default: 1.6, min: 1, max: 2.6, about: 'Length of cord from the brass arm to the top of the candle, in units.' },
    swings: { default: 3, min: 2, max: 6, about: 'Swings back and forth in each 4 s round; rounded to a whole number.' },
    radiance: { default: 1, min: 0.3, max: 2, about: 'How strongly the body glows and lights its surroundings once it is green; 0.3 is a faint glow.' },
    sparks: { default: 6, min: 0, max: 16, about: 'Sparks flicked off the wick tip at each turn of the swing; 0 for none.' },
    armLength: { default: 1.3, min: 0.6, max: 2.2, about: 'Length of the brass arm the candle hangs from, in units.' },
  },
  variants: {
    crash: {
      about: 'A market crash: a wide, fast swing of a long-wicked candle in blood red with a shower of sparks.',
      colors: ['#ff3b30', '#7a0d12', '#ffd2b8', '#ffffff'], params: { swingArc: 0.9, swings: 5, wickLength: 1.3, sparks: 14 },
    },
    bull: {
      about: 'A bull run: a slow, wide-glowing emerald candle with a tall body and a long wick.',
      colors: ['#22e07a', '#0b6b3a', '#c8ffe0', '#ffffff'], speed: 0.8, params: { swings: 2, radiance: 1.8, bodyHeight: 1.4, wickLength: 1.2 },
    },
    mini: {
      about: 'A small ticker candle on a short arm: thin, short-wicked and with a handful of sparks.',
      params: { hang: 1, bodyWidth: 0.32, bodyHeight: 0.6, wickLength: 0.45, armLength: 0.7, sparks: 3 },
    },
    gilded: {
      about: 'A gold bar on a heavy arm: broad, slow swinging and warm, with no streak behind it.',
      colors: ['#ffcf40', '#8f5a00', '#fff3b8', '#ffffff'], speed: 0.6, params: { bodyWidth: 0.9, bodyHeight: 1.2, armLength: 2 },
      parts: { streak: { off: true } },
    },
    still: {
      about: 'A calm board: a barely swaying candle with no sparks and no streak, for a quiet market.',
      params: { swingArc: 0.2, sparks: 0 }, parts: { streak: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
