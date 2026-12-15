import { bump, clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { counterTiles, pitcher } from '../../shapes/ambient-time-control.ts';

type Param = 'drops' | 'riseSpeed' | 'tilt' | 'spread' | 'height' | 'arc' | 'jugSize' | 'dropSize';

/** Length of the whole play, in seconds. The slowest rise (0.9) is over, jug gone, a little before it. */
const D = 2.5;
/** Seconds the jug and the counter take to shrink away at the end. */
const OUT = 0.34;
/** Seconds the jug stays upright and full before it goes. */
const HOLD = 0.3;
const UP = Math.PI / 2;
/** Rings drawn in a quad this much bigger than they reach, so their glow is not cut off. */
const ROOM = 1.2;

/**
 * Milk returns to the jug. `calm` is the reduced-motion version: the same milk climbing the same way, but the jug barely
 * swings, the droplets leave in low gentle arcs and nothing trails them.
 */
function rewind(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const s = fx.p.riseSpeed;
  const spread = fx.p.spread;
  const Q = 2 * fx.p.jugSize;
  const H = fx.p.height;
  const arc = fx.p.arc * (calm ? 0.45 : 1);
  const tilt0 = fx.p.tilt * (calm ? 0.4 : 1);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // The timeline, in seconds. Droplets leave from the first 0.45/s after `START` and each takes 0.7 to 1.0 over s to
  // reach the mouth. The jug has filled and stands upright at G, holds, then shrinks away.
  const START = 0.2;
  const EMIT = 0.45 / s;
  const G = START + EMIT + 1.0 / s;
  const gone = G + HOLD + OUT;
  const time = (f: (t: number) => number) => (u: number): number => f(u * D);
  // 0 while the jug is held, then 1 to 0 as the jug and counter shrink away.
  const vanish = (t: number): number => 1 - ease.in(clamp01((t - G - HOLD) / (OUT * 0.85)));

  // The mouth of the jug, where every droplet ends: a little inside the rim, above the counter.
  const mouth: Vec2 = [0.12 * Q, H + 0.32 * Q];

  // ---- the counter: two rows of tiles under the splash
  const W = 1.2 + 1.1 * spread;
  const cols = Math.max(2, Math.round((2 * W) / 0.6));
  fx.shape(counterTiles, {
    name: 'counter', pos: [0, -0.31], size: [time((t) => 1.06 * W * ease.outBack(clamp01(t / 0.25)) * vanish(t)), time((t) => 0.33 * ease.outCubic(clamp01(t / 0.2)) * vanish(t))],
    color: 'accent', color2: 'secondary', p: { cols, gap: 0.08 },
  });

  // ---- time running backward: rings that draw in to the splash instead of spreading from it
  const RB = 1.3 * spread;
  const ringAt = (at: number, dur: number): void => {
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', space: 'ground', at, dur, size: RB, color: 'secondary', color2: 'core',
        p: { radius: ramp(0.95, 0.12, ease.inOut), width: keys([0, 0], [0.12, 0.08 * chunk], [0.8, 0.06 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', space: 'ground', at, dur, size: RB * ROOM, color: 'secondary', color2: 'core', glow: 0.7,
        alpha: keys([0, 0], [0.15, 0.6], [0.8, 0.5], [1, 0]),
        p: { radius: (u) => ramp(0.95, 0.12, ease.inOut)(u) / ROOM, width: ramp(0.02 / ROOM, 0.09 / ROOM, ease.in), bloom: 0.6 },
      });
    }
  };
  ringAt(0.1, 0.55 + 0.6 / s);
  ringAt(0.1 + 0.3 / s, 0.5 + 0.5 / s);

  // ---- the puddle on the counter: it lies there at first and shrinks away as its milk leaves
  fx.shape(disc, {
    name: 'puddle', space: 'ground', size: time((t) => 0.75 * spread * ease.outBack(clamp01(t / 0.18)) * (1 - 0.9 * ease.smooth(clamp01((t - START) / (G - START - 0.15)))) * (t > G - 0.15 ? 0 : 1)),
    color: 'primary', color2: 'core', glow: 0.5, p: { radius: 0.8, bloom: 0.25 },
  });

  // ---- the jug overhead: it tilts as if still pouring, and rights itself as it fills
  const filling = START + 0.7 / s;
  const fill = (t: number): number => ease.smooth(clamp01((t - filling) / (G - filling + 0.05)));
  const swing = (t: number): number => tilt0 * (1 - ease.outBack(clamp01((t - 0.1) / (G + 0.1 - 0.1))));
  fx.shape(pitcher, {
    name: 'jug', pos: [0, H],
    size: time((t) => Q * ease.outBack(clamp01((t - 0.05) / 0.3)) * vanish(t)),
    color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.4,
    p: {
      tilt: time(swing),
      level: time((t) => -0.35 + 0.65 * fill(t)),
      slosh: time((t) => (calm ? 0 : keys([0, 0], [filling, 0.4], [G, 1.2], [G + 0.35, 0])(t))),
      wall: 0.1,
    },
  });

  // ---- the droplets: each leaves the puddle on its own arc and is drawn up into the jug's mouth
  const pull = { to: mouth, over: ramp(0, 1, ease.inOut) };
  const dropSize = fx.p.dropSize;
  if (!calm) {
    fx.sprites({
      name: 'streaks', sprite: 'spark', at: START, count: fx.p.drops * 0.45 * n, emit: EMIT, life: [0.55 / s, 0.8 / s],
      from: { shape: 'box', w: 1.6 * spread, h: 0.3, at: [0, 0.15] }, dir: UP, spread: 1.1, speed: [1.5 * arc, 3 * arc], drag: 2.4,
      size: [0.035, 0.06], aspect: [3, 5], rot: 'velocity', pull,
      sizeOver: keys([0, 0.5], [0.15, 1], [0.7, 0.7], [1, 0]), alpha: 0.9, alphaOver: pix ? undefined : keys([0, 0], [0.15, 0.7], [0.75, 0.6], [1, 0]),
      color: ['accent', 'primary'], glow: 0.8,
    });
  }
  fx.sprites({
    name: 'drops', sprite: 'mote', at: START, count: fx.p.drops * n, emit: EMIT, life: [0.7 / s, 1.0 / s],
    from: { shape: 'box', w: 1.6 * spread, h: 0.5, at: [0, 0.2] }, dir: UP, spread: 1.4, speed: [1.2 * arc, 3.4 * arc], drag: 2.2,
    size: [0.08 * dropSize, 0.15 * dropSize], pull,
    sizeOver: pix ? keys([0, 0.6], [0.1, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.5], [0.1, 1], [0.8, 0.9], [1, 0.1]),
    color: ['core', 'primary', 'primary'], glow: 0.9,
  });

  // ---- the last drop falls in: a few bright flecks off the rim as the jug stands upright and full
  fx.sprites({
    name: 'glints', sprite: 'flare', at: G - 0.05, count: (calm ? 3 : 7) * n, emit: 0.08, life: [0.25, 0.4],
    from: { shape: 'arc', r: 0.35 * Q, a0: 0.2, a1: Math.PI - 0.2, at: mouth }, speed: [0.8, 1.8], drag: 3,
    size: [0.07, 0.12], sizeOver: bump(0.25), color: ['core', 'accent'], glow: 1,
  });
  fx.light({ name: 'light', at: START, dur: gone - START, pos: [0, H], color: 'primary', intensity: keys([0, 0], [0.2, 0.7], [0.9, 0.9], [1, 0]), radius: 2.4 * Q + 1 });

  fx.sound('rise', { at: START, volume: 0.7 });
  fx.sound('pop', { at: G - 0.05, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.time-control',
  title: 'Time manipulation',
  category: 'ambient',
  use: 'Spilled milk, water or any liquid flies back up into its jug: a rewind or an undo. Play it on the spill, on the counter or floor where the liquid landed.',
  find: {
    en: ['time rewind', 'milk returns to jug', 'reverse splash', 'undo', 'rewind', 'time reversal', 'spilled milk', 'liquid flies up', 'pour backward', 'unspill'],
    zh: ['时间倒流', '牛奶回罐', '倒带', '时间回溯', '洒出的牛奶', '撤销'],
  },
  events: ['respawn', 'debuff.clear'],
  timing: 'once',
  duration: D,
  extent: 3.4,
  center: [0, 2.3],
  extentMax: 4.7,
  params: {
    drops: { default: 24, min: 8, max: 60, about: 'How many droplets of the splash leap back up into the jug.' },
    riseSpeed: { default: 1, min: 0.9, max: 2, about: 'How fast the droplets climb back: 2 is a quick snatch, 0.9 a slow lingering return.' },
    tilt: { default: 0.9, min: 0.2, max: 1.1, about: 'How far the jug leans, in radians, as the milk begins to return; it rights itself by the end.' },
    spread: { default: 1, min: 0.5, max: 1.6, about: 'Width of the splash and the tiled counter under it, as a share of the usual width.' },
    height: { default: 3.4, min: 2.6, max: 4.2, about: 'How high above the counter the jug is held, in units.' },
    arc: { default: 1, min: 0.3, max: 2, about: 'How wildly each droplet leaps before it curves into the jug: 0.3 nearly straight, 2 a big loop.' },
    jugSize: { default: 1, min: 0.7, max: 1.2, about: 'Size of the jug, as a share of the usual size.' },
    dropSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of each droplet, as a share of the usual size.' },
  },
  variants: {
    cocoa: {
      about: 'Hot cocoa: brown liquid climbing back into a darker jug.',
      colors: ['#b5733f', '#6b3a1e', '#f2c79a', '#fff0dc'], params: { drops: 32, dropSize: 1.2 },
    },
    mini: {
      about: 'A tiny spill and a small jug held low, for a cup or a quick undo.',
      scale: 0.6, params: { drops: 10, height: 2.8, jugSize: 0.8 },
    },
    spill: {
      about: 'A big messy splash: a wide counter, many droplets thrown on high, tight loops and a tilted jug.',
      params: { drops: 56, arc: 1.9, spread: 1.5, tilt: 1.1, dropSize: 0.8 }, parts: { streaks: { hue: 20 } },
    },
    gentle: {
      about: 'A slow, calm return: a few big droplets drifting almost straight up with no rewinding rings.',
      params: { drops: 12, riseSpeed: 0.9, arc: 0.4, dropSize: 1.6, tilt: 0.5 }, parts: { ripple: { off: true }, streaks: { off: true } },
    },
    berry: {
      about: 'A berry smoothie in magenta and violet, snapping back fast.',
      colors: ['#e8479b', '#7b2ccf', '#ffb0d8', '#fff0f8'], params: { riseSpeed: 1.6, drops: 40 },
    },
  },
  build(fx) {
    rewind(fx, false);
  },
  reduced(fx) {
    rewind(fx, true);
  },
});
