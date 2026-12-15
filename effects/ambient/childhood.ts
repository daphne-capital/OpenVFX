import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'stride' | 'steps' | 'wobble' | 'lag' | 'glow' | 'rug' | 'motes' | 'prints';

// Seconds the whole effect lasts, and the beat of one step: the foot lifts, swings and lands within STEP seconds,
// and the next step starts GAP seconds after the last began.
const DUR = 2.4;
const FIRST = 0.3;
const STEP = 0.46;
const GAP = 0.56;
// Seconds before the end by which the shadow has caught up with the body.
const SETTLE = 0.5;

/** Both versions share one builder; `calm` is the reduced-motion one: no wobble, no sway, the shadow keeps up. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.steps);
  const stride = fx.p.stride;
  const span = stride * n;
  const wob = calm ? 0 : fx.p.wobble;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const x0 = -span / 2;
  const landAt = (i: number): number => FIRST + GAP * i + STEP;
  // Where the body is at time t: still at the start, one stride further after each step, easing through each one.
  const bodyX = (t: number): number => {
    let x = x0;
    for (let i = 0; i < n; i += 1) {
      const s = Math.min(1, Math.max(0, (t - (FIRST + GAP * i)) / STEP));
      x += stride * ease.inOut(s);
    }
    return x;
  };
  // The sway of a toddler's body: side to side with each step, never more than a hand's width.
  const sway = (t: number): number => {
    const w = 0.13 * wob;
    const ph = Math.min(1, Math.max(0, (t - FIRST) / (GAP * n)));
    return w * Math.sin(TAU * n * 0.5 * ph * 2) * Math.sin(Math.PI * ph);
  };
  const body = (u: number): Vec2 => [bodyX(u * DUR), sway(u * DUR)];
  // The shadow trails behind the body by `lag` seconds and catches up as the body settles.
  const shade = (u: number): Vec2 => {
    const t = u * DUR;
    const behind = fx.p.lag * (1 - ease.smooth(Math.min(1, Math.max(0, (t - (DUR - SETTLE - 0.4)) / 0.4))));
    const at = Math.max(0, t - behind);
    return [bodyX(at), sway(at) - 0.04];
  };
  // The stepping foot: lifts, swings forward past the body to the next print, one foot then the other.
  const foot = (u: number): Vec2 => {
    const t = u * DUR;
    let best: Vec2 = [x0, 0.12];
    for (let i = 0; i < n; i += 1) {
      const s = Math.min(1, Math.max(0, (t - (FIRST + GAP * i)) / STEP));
      if (s > 0 || i === 0) {
        const side = i % 2 === 0 ? 0.13 : -0.13;
        best = [x0 + stride * (i + ease.outCubic(s)), side + wob * 0.04 * Math.sin(Math.PI * s)];
      }
    }
    return best;
  };

  const rugX = span / 2 + 0.55 * fx.p.rug;
  const rugY = 0.8 * fx.p.rug + 0.2;

  // ---- The rug the toddler crosses: a soft oval, edged by a thin ring, laid down first.
  const edge = flat ? solidRing : ring;
  if (!flat) {
    fx.shape(disc, {
      name: 'rug', size: [rugX, rugY], space: 'ground', color: 'secondary', color2: 'secondary', glow: 0.2,
      alpha: keys([0, 0], [0.05, 0.16], [0.8, 0.16], [0.92, 0]), p: { radius: 0.85, hole: -1, bloom: 0.2 },
    });
  }
  fx.shape(edge, {
    name: 'rug', size: [rugX, rugY], space: 'ground', color: 'accent', color2: 'primary', glow: 0.3,
    alpha: keys([0, 0], [0.05, 0.9], [0.8, 0.9], [0.92, 0]), p: { radius: 0.9, width: 0.07, bloom: 0.3 },
  });
  fx.shape(edge, {
    name: 'rug', size: [rugX, rugY], space: 'ground', color: 'secondary', color2: 'primary', glow: 0.3,
    alpha: keys([0, 0], [0.05, 0.9], [0.8, 0.9], [0.92, 0]), p: { radius: 0.72, width: 0.05, bloom: 0.3 },
  });

  // ---- The floor-glow under the body: a warm pool that follows it and swells a little at each landing.
  const pool = fx.p.glow;
  fx.shape(flat ? disc : glow, {
    name: 'glow', size: flat ? [0.45 * pool + 0.1, 0.32 * pool + 0.08] : [1.1 * pool + 0.2, 0.8 * pool + 0.15], space: 'ground', pos: body, color: 'secondary', color2: 'primary', glow: 1,
    alpha: keys([0, 0], [0.12, 0.8], [0.8, 0.8], [0.92, 0]), p: flat ? { radius: 0.68, hole: -1, bloom: 0 } : { radius: 1, power: 1.4 },
  });
  // ---- The shadow beneath the feet: it lags behind the body, then catches up as it settles.
  fx.shape(disc, {
    name: 'shadow', size: [0.5, 0.26], space: 'ground', pos: shade, color: 'dark', color2: 'dark', glow: 0,
    alpha: keys([0, 0], [0.1, 0.55], [0.8, 0.55], [0.95, 0]), p: { radius: 0.68, hole: -1, bloom: 0 },
  });
  // ---- The foot itself: a bright spot that swings from print to print.
  fx.shape(disc, {
    name: 'foot', size: [0.2, 0.13], space: 'ground', pos: foot, color: 'core', color2: 'primary', glow: 1,
    alpha: keys([0, 0], [0.1, 1], [0.8, 1], [0.92, 0]), p: { radius: 0.68, hole: -1, bloom: 1 },
  });

  // ---- Each landing leaves a print and a ripple, and a handful of warm motes.
  for (let i = 0; i < n; i += 1) {
    const at = landAt(i);
    const px = x0 + stride * (i + 1);
    const py = i % 2 === 0 ? 0.13 : -0.13;
    if (fx.p.prints > 0) {
      fx.shape(disc, {
        name: 'prints', at, dur: DUR - at, size: [0.2 * fx.p.prints, 0.13 * fx.p.prints], space: 'ground', pos: [px, py],
        color: 'accent', color2: 'primary', glow: 0.3,
        alpha: keys([0, 0.9], [0.6, 0.9], [1, 0]), p: { radius: 0.68, hole: -1, bloom: 0.4 },
      });
    }
    fx.shape(flat ? solidRing : ring, {
      name: 'ripple', at, dur: 0.5, size: [0.9 + 0.25 * pool, 0.6 + 0.2 * pool], space: 'ground', pos: [px, py], color: 'primary', color2: 'core', glow: 0.7,
      alpha: fall(0.3, ease.out), p: { radius: ramp(0.12, 0.95, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.5 },
    });
    fx.sprites({
      name: 'motes', at, sprite: 'mote', count: fx.p.motes * k * (i === n - 1 ? 1.5 : 1), life: [0.5, 0.9], from: { shape: 'disc', r: 0.18, at: [px, py] },
      speed: [0.3, 1.1], gravity: -0.5, drag: 2, size: [0.04, 0.08], sizeOver: fall(0.4), alphaOver: bump(0.3),
      color: ['core', 'primary', 'secondary', 'accent'], glow: 1,
    });
  }
  // The hand lets go of the sofa: a small ring where the first step starts.
  fx.shape(flat ? solidRing : ring, {
    name: 'ripple', at: FIRST - 0.05, dur: 0.35, size: [0.7, 0.5], space: 'ground', pos: [x0, 0], color: 'secondary', color2: 'core', glow: 0.6,
    alpha: fall(0.3, ease.out), p: { radius: ramp(0.9, 0.2, ease.out), width: ramp(0.04, 0.18, ease.out), bloom: 0.5 },
  });

  fx.sound('sparkle', { at: FIRST + 0.1, volume: 0.5, pitch: 1.2 });
  for (let i = 0; i < n; i += 1) fx.sound('pop', { at: landAt(i), volume: 0.4, pitch: 1.3 - 0.1 * (i % 2) });
}

export default defineEffect({
  id: 'ambient.childhood',
  title: 'First steps',
  category: 'ambient',
  use: 'A tender moment of a child (or a small creature) taking its first steps. Play it on the floor at the spot the first step starts, with the walk running along +x.',
  find: {
    en: ['first steps', 'toddler', 'childhood', 'baby steps', 'footprints', 'wobbly walk', 'memory', 'nostalgia', 'cosy rug'],
    zh: ['第一步', '蹒跚学步', '童年', '脚印', '温暖回忆', '宝宝学走路'],
  },
  events: ['footstep', 'checkpoint', 'achievement'],
  timing: 'once',
  duration: DUR,
  source: 'childhood/first-steps',
  extent: 1.9,
  // Three steps of the longest stride, with the largest rug at its ends.
  extentMax: 5.2,
  params: {
    stride: { default: 1.6, min: 0.6, max: 2.4, about: 'Length of each step in units; a toddler takes short ones, 2.4 is a confident stride.' },
    steps: { default: 1, min: 1, max: 3, about: 'Number of steps taken. Rounded to a whole number.' },
    wobble: { default: 1, min: 0, max: 1.5, about: 'How much the body sways from side to side; 0 for a steady walk.' },
    lag: { default: 0.25, min: 0, max: 0.4, about: 'Seconds the shadow trails behind the body before it catches up; 0 keeps it right under the feet.' },
    glow: { default: 1, min: 0.5, max: 1.8, about: 'Size of the warm floor-glow that follows the body.' },
    rug: { default: 1, min: 0.6, max: 1.6, about: 'Size of the rug round the walk.' },
    motes: { default: 8, min: 0, max: 24, about: 'Warm motes thrown up at each landing; 0 for none.' },
    prints: { default: 1, min: 0, max: 2, about: 'Size of the footprint left at each landing; 0 leaves none.' },
  },
  variants: {
    nightLight: {
      about: 'A dim, gold night-light glow with a long soft shadow, for a sleepy scene after bedtime.',
      colors: ['#ffc46b', '#7a5cff', '#ff8a6b', '#fff1d6'], params: { glow: 1.6, lag: 0.4, motes: 4 }, speed: 0.8,
    },
    parade: {
      about: 'Three bold, bouncy steps with big prints and a burst of colourful motes at every landing.',
      colors: ['#ff4f8b', '#3fb6ff', '#ffd23f', '#ffffff'], params: { steps: 3, stride: 1.2, motes: 22, prints: 1.6, wobble: 1.4 },
    },
    steady: {
      about: 'A sure-footed walk with no sway and no trailing shadow, for a grown-up or a robot taking over the rug.',
      params: { wobble: 0, lag: 0, stride: 2.2, motes: 2 }, pitch: 0.8,
    },
    tiptoe: {
      about: 'Tiny, careful steps on a small rug with faint prints and almost no sparkle.',
      params: { stride: 0.7, steps: 2, rug: 0.7, prints: 0.5, motes: 2, glow: 0.6 }, volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
