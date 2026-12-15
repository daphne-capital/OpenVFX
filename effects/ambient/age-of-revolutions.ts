import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { inkRoller, paperPage, pressBed, typeInk } from '../../shapes/ambient-press.ts';

type Param = 'rollTime' | 'thick' | 'size' | 'rows' | 'lift' | 'drops' | 'swing' | 'press';

// The roller comes on at this second.
const ROLL_AT = 0.3;
// The roller's quiet entry and exit, in seconds, either side of its sweep.
const ENTER = 0.06;
const EXIT = 0.14;
// The page comes down this long after the roller is clear; it takes this long to come down, to hold, and to lift.
const WAIT = 0.06;
const LOWER = 0.22;
const HOLD = 0.12;
const LIFT = 0.44;
const DURATION = 2.5;

/**
 * One play: a brass press bed with backward type, a leather roller swings across it and inks the type, a sheet of
 * paper is lowered onto it, pressed, and lifted away printed with crisp words wiped on from the left. The calm version
 * has no spatters and a gentler roller.
 */
function press(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const S = fx.p.size;
  const sweep = fx.p.rollTime;
  const rows = Math.round(fx.p.rows);
  const pix = fx.look.theme.pixel > 0;
  // Half-width and half-height of the bed's quad, in units.
  const W = 1.7 * S;
  const H = 1.15 * S;
  // The roller travels between these x positions; its quad's half-size is Q.
  const X = 1.5 * S;
  const Q = 1.53 * S;
  const swing = calm ? 0.3 * fx.p.swing : fx.p.swing;

  const rollEnd = ROLL_AT + ENTER + sweep;
  const pageAt = rollEnd + EXIT + WAIT;
  const pressAt = pageAt + LOWER;
  const liftAt = pressAt + HOLD;
  const liftEnd = liftAt + LIFT;
  // Everything leaves together a little after the page has lifted: fading, then shrinking away.
  const leaveFrom = Math.min(liftEnd + 0.12, DURATION - 0.3);
  const leaveTo = leaveFrom + 0.3;
  const alphaOf = (t: number): number => Math.min(clamp01(t / 0.1), clamp01((leaveTo - 0.08 - t) / 0.2));
  const shrinkOf = (t: number): number => clamp01((leaveTo - t) / 0.12);

  // How far across the roller is, 0 to 1, over time.
  const across = (t: number): number => ease.inOut(clamp01((t - ROLL_AT - ENTER) / sweep));
  const rollerX = (t: number): number => -X + 2 * X * across(t);
  // The bed's squash as the page is pressed on and lifted.
  const squash = (t: number): number => {
    const s = (t - pressAt) / 0.3;
    return s <= 0 || s >= 1 ? 0 : Math.sin(Math.PI * s) * (s < 0.5 ? 1 : 0.6);
  };
  const pressed = (t: number): number => 0.06 * fx.p.press * squash(t);
  // The inked edge on the type, a uv x from -1 to 1; the roller's own x until it has crossed, then all of it.
  const inkEdge = (t: number): number => (t < ROLL_AT + ENTER ? -1 : t > rollEnd ? 1.05 : Math.max(-0.99, rollerX(t) / W));

  // ---- the brass bed with its backward type
  fx.shape(pressBed, {
    name: 'bed', dur: DURATION, size: [(t) => W * shrinkOf(t * DURATION) * (1 + 0.5 * pressed(t * DURATION)), (t) => H * shrinkOf(t * DURATION) * (1 - pressed(t * DURATION))],
    color: 'primary', color2: 'secondary', color3: 'accent', alpha: (u) => alphaOf(u * DURATION), glow: 0.1, p: { cols: 8, rows },
  });

  // ---- the ink on the type, laid on behind the roller
  fx.shape(typeInk, {
    name: 'ink', dur: DURATION, size: [(t) => W * shrinkOf(t * DURATION) * (1 + 0.5 * pressed(t * DURATION)), (t) => H * shrinkOf(t * DURATION) * (1 - pressed(t * DURATION))],
    color: 'primary', color2: 'secondary', color3: 'core', alpha: (u) => alphaOf(u * DURATION), glow: 0,
    p: { cols: 8, rows, ink: (u) => inkEdge(u * DURATION), thick: fx.p.thick },
  });

  // ---- the roller: swings in, crosses the type loading and laying ink, swings out
  const rollDur = ENTER + sweep + EXIT;
  fx.shape(inkRoller, {
    name: 'roller', at: ROLL_AT, dur: rollDur,
    pos: (u) => {
      const t = ROLL_AT + u * rollDur;
      const a = across(t);
      return [rollerX(t), -0.12 * S * swing * Math.sin(Math.PI * a) + 0.1 * S];
    },
    size: (u) => {
      const t = u * rollDur;
      return Q * (t < ENTER ? ease.outBack(t / ENTER) : t > rollDur - EXIT ? Math.max(0, 1 - (t - (rollDur - EXIT)) / EXIT) : 1);
    },
    rot: (u) => 0.22 * swing * Math.sin(Math.PI * across(ROLL_AT + u * rollDur)) - 0.1 * swing,
    color: 'accent', color2: 'secondary', color3: 'core', alpha: keys([0, 0], [0.05, 1], [0.9, 1], [1, 0]), glow: 0.1,
    p: { load: (u) => clamp01(((u * rollDur) - ENTER) / (0.3 * sweep + 0.001)) },
  });

  // ---- ink flecks thrown off the roller as it crosses
  if (!calm && fx.p.drops >= 1) {
    for (const frac of [0.25, 0.55, 0.85]) {
      const tt = ROLL_AT + ENTER + sweep * frac;
      fx.sprites({
        name: 'flecks', sprite: 'mote', at: tt, count: (fx.p.drops / 3) * n, emit: 0.05, life: [0.35, 0.6],
        from: { shape: 'line', from: [rollerX(tt), -0.6 * S], to: [rollerX(tt), 0.7 * S] },
        dir: Math.PI / 2, spread: 2.2, speed: [0.5 * S, 1.8 * S], drag: 1.2, gravity: 5 * S,
        size: [0.06, 0.11], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0.1]),
        alphaOver: pix ? undefined : keys([0, 1], [0.8, 0.9], [1, 0]), color: ['secondary', 'secondary', 'accent'], glow: 0.1,
      });
    }
  }

  // ---- the sheet: lowered onto the bed, pressed, lifted away with the page printed on it
  const lift = fx.p.lift;
  const pageT = (t: number): number => t;
  fx.shape(paperPage, {
    name: 'page', dur: DURATION,
    pos: (u) => {
      const t = pageT(u * DURATION);
      if (t < pressAt) return [0, 0.8 * S * (1 - ease.outCubic(clamp01((t - pageAt) / LOWER)))];
      const l = ease.inOut(clamp01((t - liftAt) / LIFT));
      return [0.2 * S * lift * l, 1.1 * S * lift * l];
    },
    size: [
      (u) => {
        const t = u * DURATION;
        if (t < pageAt) return 0;
        const down = t < pressAt ? 1.2 - 0.2 * ease.outCubic(clamp01((t - pageAt) / LOWER)) : 1 + 0.1 * ease.inOut(clamp01((t - liftAt) / LIFT));
        return W * down * shrinkOf(t) * (1 + 0.02 * fx.p.press * squash(t));
      },
      (u) => {
        const t = u * DURATION;
        if (t < pageAt) return 0;
        const down = t < pressAt ? 1.2 - 0.2 * ease.outCubic(clamp01((t - pageAt) / LOWER)) : 1 + 0.1 * ease.inOut(clamp01((t - liftAt) / LIFT));
        return H * down * shrinkOf(t) * (1 - 0.03 * fx.p.press * squash(t));
      },
    ],
    rot: (u) => 0.12 * lift * ease.inOut(clamp01((u * DURATION - liftAt) / LIFT)),
    color: 'core', color2: 'secondary', color3: 'accent', alpha: (u) => alphaOf(u * DURATION) * (u * DURATION < pageAt ? 0 : 1), glow: 0.1,
    p: {
      cols: 8, rows, thick: fx.p.thick,
      reveal: (u) => -1.05 + 2.1 * ease.out(clamp01((u * DURATION - pressAt - 0.04) / 0.4)),
    },
  });

  // ---- a gleam off the brass at the corner as the page is pressed on
  if (!calm) {
    fx.shape(burst, {
      name: 'gleam', at: pressAt - 0.02, dur: 0.3, pos: [-0.85 * W, 0.8 * H], size: (u) => 0.4 * S * (u < 0.3 ? u / 0.3 : Math.max(0, 1 - (u - 0.3) / 0.7)),
      rot: 0.2, color: 'core', color2: 'primary', alpha: (u) => (u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.7)), glow: 1,
      p: { spikes: 4, sharp: 1.8, inner: 0.12, jitter: 0 },
    });
  }

  fx.light({ name: 'light', at: ROLL_AT, dur: pressAt - ROLL_AT + 0.4, pos: [0, 0], color: 'primary', intensity: keys([0, 0], [0.5, 0.6], [1, 0]), radius: 3.5 * S });
  fx.sound('sweep', { at: ROLL_AT, volume: 0.6 });
  fx.sound('pop', { at: pressAt, volume: 0.7, pitch: 0.8 });
  fx.sound('whoosh', { at: liftAt, volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.age-of-revolutions',
  title: 'Age of revolutions',
  category: 'ambient',
  use: 'A page is printed on a hand press: a roller inks backward type and a sheet is pressed on and lifted with crisp words. Play it on a workshop, a pamphlet, a revolution cutscene or a newspaper unlock.',
  find: {
    en: ['printing press', 'ink roller', 'letterpress', 'pamphlet', 'newspaper', 'print page', 'revolution', 'type set', 'ink'],
    zh: ['印刷', '活字印刷', '油墨', '印刷机', '传单', '报纸'],
  },
  source: 'age-of-revolutions/ink-roller-pass',
  events: ['pickup.item', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [0, 0.4],
  extentMax: 5,
  params: {
    rollTime: { default: 0.45, min: 0.3, max: 0.7, about: 'Seconds the roller takes to swing across the type: short is a quick pass, long a slow careful one.' },
    thick: { default: 1, min: 0.5, max: 1.6, about: 'Thickness of the ink: how heavy the inked type and the printed words are.' },
    size: { default: 1, min: 0.7, max: 1.5, about: 'Size of the whole press, as a share of the usual size.' },
    rows: { default: 4, min: 3, max: 6, about: 'Lines of type on the page. Rounded to a whole number.' },
    lift: { default: 1, min: 0.4, max: 1.5, about: 'How far the printed page is lifted away, and how far it turns.' },
    drops: { default: 12, min: 0, max: 30, about: 'Flecks of ink thrown off the roller; 0 for none.' },
    swing: { default: 1, min: 0, max: 2, about: 'How far the roller arcs and tilts as it swings across; 0 holds it straight.' },
    press: { default: 1, min: 0, max: 2, about: 'How hard the page is pressed on: how far the bed and the sheet squash; 0 for none.' },
  },
  variants: {
    newsprint: {
      about: 'Grey newsprint: a pewter bed, black ink and an off-white sheet, with a dense page of small type.',
      colors: { primary: '#8b8d92', secondary: '#1c1c20', accent: '#5b5f66', core: '#f3f0e6' },
      params: { rows: 6, thick: 0.7, drops: 6 },
    },
    redBanner: {
      about: 'A banner print: broad red ink and bold type on cream, pressed hard, with few lines.',
      colors: { primary: '#c9a04a', secondary: '#a3141c', accent: '#5a2a1c', core: '#fff1d6' },
      params: { rows: 3, thick: 1.5, press: 2, drops: 22 },
    },
    swift: {
      about: 'A rush job: the roller flies across, the page is whisked off, with no flecks.',
      params: { rollTime: 0.3, lift: 1.3, drops: 0, press: 0.5 }, speed: 1.25, parts: { flecks: { off: true } },
    },
    grand: {
      about: 'A grand press: everything larger, a slow roller and a wide sweep of the page.',
      params: { size: 1.4, rollTime: 0.7, lift: 1.4, swing: 1.6, drops: 26 },
    },
  },
  build(fx) {
    press(fx, false);
  },
  reduced(fx) {
    press(fx, true);
  },
});
