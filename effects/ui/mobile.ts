import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint, Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'width' | 'stretch' | 'stiffness' | 'bounce' | 'rows' | 'thickness' | 'sharpness' | 'reach' | 'tremble' | 'sparks';

/** One strain cycle. A whole number of frames at 12 and 15 fps, so stepped themes loop exactly. */
const PERIOD = 1;
// Seconds the drag takes to pull the band out, before it holds.
const DRAG = 0.4;
// Seconds the spring-back takes after stop(): it overshoots once, settles and thins away.
const RELEASE = 1.3;
// Distance between one row of the list and the next, in units.
const GAP = 0.42;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Both versions share one builder; `calm` is the reduced-motion one: no strain, no overshoot, a quiet release. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const half = fx.p.width / 2;
  const flat = fx.look.solid > 0;
  const tremble = calm ? 0 : fx.p.tremble;
  const rows = Math.round(fx.p.rows);

  // How far the finger has pulled the list, right now: the game sets it live with handle.set('pull', n), 0 for
  // at rest and 1 for a long drag. A rubber band resists: it gets harder to pull the further it goes, and never
  // goes past `stretch`.
  const held = (): number => fx.p.stretch * (1 - Math.exp(-2.2 * Math.min(2, Math.max(0, fx.input('pull', 1)))));

  // The spring-back: a damped spring let go from rest at the pulled depth. `bounce` is how far it swings past rest
  // as a share of the pull (so the overshoot is the same at any stiffness), `stiffness` how fast it rings.
  const over = Math.max(calm ? 0.002 : fx.p.bounce, 0.002);
  const lg = -Math.log(over);
  const zeta = lg / Math.sqrt(Math.PI * Math.PI + lg * lg);
  const wn = TAU * fx.p.stiffness;
  const wd = wn * Math.sqrt(1 - zeta * zeta);
  const spring = (t: number): number => Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + ((zeta * wn) / wd) * Math.sin(wd * t));
  // Whatever of it is left near the end is eased out, so a slow, loose spring still lands on rest.
  const settle = (u: number): number => 1 - smooth(0.62, 0.95, u);

  // Three clocks per drawn band: the drag out, the hold (a loop), and the spring-back that starts at stop().
  // Depth is how far the band's middle is pulled down; the strain breathes on whole turns of one period, so the
  // hold loops and meets the drag with no jump (the drag's strain grows in from nothing).
  const strain = (t: number, a: number): number => 1 + 0.035 * tremble * a * Math.sin(TAU * 3 * t);
  const drag = (u: number): number => held() * ease.outCubic(u) * strain(u * DRAG, u);
  const hold = (u: number): number => held() * strain(DRAG + u * PERIOD, 1);
  const back = (u: number): number => held() * spring(u * RELEASE) * settle(u);

  type Clock = { name: 'drag' | 'hold' | 'back'; depth: (u: number) => number; time: (u: number) => number; amp: (u: number) => number };
  const clocks: Clock[] = [
    { name: 'drag', depth: drag, time: (u) => u * DRAG, amp: (u) => u },
    { name: 'hold', depth: hold, time: (u) => DRAG + u * PERIOD, amp: () => 1 },
    { name: 'back', depth: back, time: () => 0, amp: (u) => Math.exp(-6 * u * RELEASE) },
  ];
  const timing = {
    drag: { loop: false, dur: DRAG },
    hold: { at: DRAG, dur: PERIOD },
    back: { when: 'stop' as const, dur: RELEASE },
  };
  // The hold hands over to the spring-back at the same shape, so it needs no ending of its own: it is gone a few
  // frames in, under the spring that has taken its place.
  const handOver = { size: (e: number): number => (e < 0.04 ? 1 : 0), alpha: (e: number): number => (e < 0.04 ? 1 : 0) };

  // The band's bend: a plucked line pinned at both ends. `round` is how blunt the tip is; rows further down the
  // list bend more gently.
  const bend = (row: number): ((t: number) => number) => {
    const r = 0.9 / (fx.p.sharpness * fx.p.sharpness) + 0.32 * row;
    const top = Math.sqrt(1 + r * r) - r;
    return (t) => (Math.sqrt(1 + r * r) - Math.sqrt(t * t + r * r)) / top;
  };
  const rowDepth = (row: number, d: number): number => d * Math.pow(fx.p.reach, row);

  // One row of the list, drawn on the three clocks. `row` 0 is the band the finger holds.
  const strip = (name: string, row: number, color: Paint, thick: number, lift: number, sheen: boolean): void => {
    const shape = bend(row);
    for (const c of clocks) {
      const path = (s: number, u: number): Vec2 => {
        const t = 2 * s - 1;
        const wave = 0.045 * tremble * c.amp(u) * (1 - t * t) * Math.sin(TAU * (2 * s - 2 * c.time(u)) + row);
        return [t * half, -row * GAP - rowDepth(row, c.depth(u)) * shape(t) + lift + wave];
      };
      const width = c.name === 'back' ? (u: number) => thick * (1 - smooth(0.68, 1, u)) : thick;
      // The sheen is a short bright stretch that slides along the band once a period.
      const run = (u: number): number => (c.name === 'back' ? 0.55 : -0.3 + 1.6 * (c.name === 'drag' ? 0.6 * u : 0.6 + 0.4 * u));
      fx.ribbon({
        name, ...timing[c.name], ...(c.name === 'back' ? {} : { close: handOver }), path, width, taper: () => 1,
        color, glow: sheen ? 0.5 : 0.8, segments: 32, ...(c.name === 'back' ? { alpha: (u: number) => 1 - smooth(0.7, 0.98, u) } : {}),
        ...(sheen ? { head: (u: number) => Math.min(1, run(u) + 0.3), tail: (u: number) => Math.max(0, run(u)) } : {}),
      });
    }
  };

  const th = 0.16 * fx.p.thickness;
  // ---- The list: the band the finger holds, its bright edge, and the rows below it that bend less and less.
  strip('band', 0, ['secondary', 'primary', 'secondary'], th, 0, false);
  strip('shine', 0, 'core', 0.35 * th, 0.22 * th, true);
  for (let i = 1; i <= rows; i += 1) {
    strip('rows', i, i % 2 ? 'secondary' : 'accent', 0.7 * th * (1 - 0.08 * i), 0, false);
  }

  // ---- The ends of the band, pinned.
  for (const side of [-1, 1]) {
    fx.shape(disc, {
      name: 'pins', pos: [side * half, 0], size: 0.3 * Math.sqrt(fx.p.thickness), color: 'accent', color2: 'core', glow: 0.7,
      p: { radius: 0.58 }, close: { size: keys([0, 1], [0.75, 1], [1, 0]) },
    });
  }

  // ---- The finger: a touch point that rides the tip of the band, and a ripple spreading from it while it holds.
  // The spring-back lifts it away at once.
  const tip = (depth: (u: number) => number) => (u: number): Vec2 => [0, -depth(u)];
  const touch = (name: string, f: boolean): void => {
    for (const c of clocks) {
      const base = { name, ...timing[c.name], ...(c.name === 'back' ? {} : { close: handOver }) };
      const lift = c.name === 'back' ? keys([0, 1], [0.1, 0.55], [0.16, 0]) : c.name === 'drag' ? ramp(0.4, 1, ease.out) : () => 1;
      if (f) {
        fx.shape(disc, { ...base, pos: tip(c.depth), size: (u) => 0.5 * lift(u) * k, color: 'accent', color2: 'core', glow: 0.8, p: { radius: 0.58 } });
      } else if (c.name !== 'back') {
        const rim = flat ? solidRing : ring;
        fx.shape(rim, {
          ...base, pos: tip(c.depth), size: 0.7 * k, color: 'primary', color2: 'core', glow: 0.6,
          p: { radius: ramp(0.35, 0.95, ease.outCubic), width: ramp(0.16, 0.02) },
          ...(flat ? {} : { alpha: fall(0.2, ease.out) }),
        });
      }
    }
  };
  touch('finger', true);
  touch('finger', false);

  // ---- The snap: when the finger lets go, a ring leaves the tip and dust is shaken off the band as it springs.
  const lastTip = (): Vec2 => [0, -held()];
  const ping = flat ? solidRing : ring;
  fx.shape(ping, {
    name: 'snap', when: 'stop', dur: 0.32, pos: lastTip, size: (0.45 + 0.25 * fx.p.stretch) * k, color: 'core', color2: 'primary', glow: 0.8,
    p: { radius: ramp(0.18, 0.95, ease.outCubic), width: ramp(0.14, 0.02, ease.out) },
    ...(flat ? {} : { alpha: fall(0.15, ease.out) }),
  });
  fx.sprites({
    name: 'snap', when: 'stop', at: 0.06, sprite: 'mote', count: fx.p.sparks * k, emit: 0.1, life: [0.3, 0.6],
    from: { shape: 'line', from: [-half * 0.8, 0.05], to: [half * 0.8, 0.05] }, dir: Math.PI / 2, spread: 1.4,
    speed: [0.8, 2.6], drag: 2.5, gravity: 3, size: [0.04, 0.09], sizeOver: fall(0.3), color: ['accent', 'primary'], glow: 1,
  });

  fx.sound('sweep', { volume: 0.4 });
  fx.sound('pop', { when: 'stop', volume: 0.55 });
  if (!calm) fx.feel({ when: 'stop', shake: 0.03 });
}

export default defineEffect({
  id: 'ui.mobile',
  title: 'Rubber band overscroll',
  category: 'ui',
  kind: 'jolt',
  objects: ['finger'],
  use: 'A finger drags a list past its edge: the first row stretches like a rubber band, then springs back. Drive it with handle.set("pull", n) and keep that value when you stop().',
  find: {
    en: ['overscroll', 'rubber band', 'pull to refresh', 'scroll bounce', 'elastic scroll', 'stretch edge', 'mobile ui', 'spring back', 'swipe'],
    zh: ['橡皮筋', '过度滚动', '下拉刷新', '回弹', '弹性滚动', '手机界面'],
  },
  events: ['ui.error', 'ui.select'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 1.7,
  center: [0, -0.6],
  extentMax: 3.4,
  params: {
    width: { default: 3, min: 1.6, max: 5, about: 'Width of the list in units; the band is pinned at both ends.' },
    stretch: { default: 1, min: 0.4, max: 1.8, about: 'The most the band can be pulled down, in units: a hard drag goes close to it and no further. The game sets how hard live with handle.set("pull", n).' },
    stiffness: { default: 1.4, min: 1.2, max: 3, about: 'How stiff the spring is, in turns a second: low swings back slowly, high snaps back fast.' },
    bounce: { default: 0.22, min: 0, max: 0.4, about: 'How far it swings back past rest, as a share of the pull: 0 settles with no overshoot, 0.4 swings well past.' },
    rows: { default: 3, min: 0, max: 5, about: 'Rows of the list that bend under the first one; 0 for none. Rounded to a whole number.' },
    thickness: { default: 1, min: 0.5, max: 1.8, about: 'How thick the band and the rows are drawn.' },
    sharpness: { default: 1.8, min: 0.8, max: 3.5, about: 'How pointed the stretched tip is: low pulls a round hill, high a tent with the finger at its peak.' },
    reach: { default: 0.6, min: 0.3, max: 0.9, about: 'How much of its bend each row passes on to the next: low bends only the first rows, high bends the whole list.' },
    tremble: { default: 0.6, min: 0, max: 1.5, about: 'Strain shivering through the held band: 0 holds it still.' },
    sparks: { default: 10, min: 0, max: 30, about: 'Specks shaken off the band when it lets go; 0 for none.' },
  },
  variants: {
    taut: {
      about: 'A stiff, tight band that hardly stretches and snaps back with no overshoot.',
      params: { stretch: 0.55, stiffness: 2.8, bounce: 0.03, sharpness: 3, tremble: 1.1 },
    },
    jelly: {
      about: 'A loose, soft band that stretches far and wobbles back slowly, past rest more than once.',
      params: { stretch: 1.7, stiffness: 1.3, bounce: 0.38, sharpness: 0.9, reach: 0.82, thickness: 1.4 }, speed: 0.85,
    },
    neon: {
      about: 'A cyan and magenta list of thin lines, bending only a little each row.',
      colors: ['#3cf0ff', '#ff2d95', '#fff36b'], params: { thickness: 0.6, rows: 4, reach: 0.5 },
    },
    mini: {
      about: 'A small strip for a phone menu, with a short pull and a quiet snap.',
      params: { width: 1.8, stretch: 0.5, rows: 2, sparks: 4 }, scale: 0.8, volume: 0.6, shake: 0,
    },
    elasticBand: {
      about: 'A single rubber band stretches into a deep V, snaps back and wobbles to rest.',
      colors: ['#ffb24d', '#e34c32', '#ffce83'], glow: 0.35,
      params: { rows: 0, stretch: 1.65, stiffness: 2.6, bounce: 0.4, thickness: 1.25, sharpness: 3, tremble: 0.55, sparks: 0 },
      parts: { finger: { off: true }, pins: { off: true }, snap: { off: true }, shine: { off: true } },
    },
    bare: {
      about: 'Only the band and its finger: no list under it, no shine and no dust.',
      params: { rows: 0, sparks: 0 }, parts: { shine: { off: true } },
    },
  },
  source: 'mobile/rubber-band-overscroll',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
