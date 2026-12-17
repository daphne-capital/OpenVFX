import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'cacheCount' | 'burialDepth' | 'spraySpread' | 'arc' | 'cachePace' | 'dotSize' | 'dust' | 'chips' | 'biteSize';

/** Seconds into the play when the first dot leaves the paws. */
const FIRST = 0.3;
/** The effect's length; the last pit has shrunk away by END. */
const LENGTH = 2.7;
const END = LENGTH - 0.15;
/** Where the bark is, in units, when the game gives no floor; the paws and the acorn are at about y = 0.1. */
const BARK = -0.55;
const PAWS = 0.1;
/** The most dots the sim keeps numbers for (14 caches at intensity 3, with a little to spare). */
const MAX = 48;

/** The numbers one dot keeps for the whole play. */
interface Dot { slot: number; fly: number; side: number; spin: number; tint: number }
interface State { dots: Dot[]; shift: number }

/**
 * Where dot k is at time t, from closed-form flight so any seek gives the same picture: it leaves the paws on a
 * parabola that lands on the bark at its own spot, then sinks straight down into it. The game's gravity shapes the
 * arc (0 flies it straight) and its wind pushes the whole flight sideways; the bark is the game's floor when it
 * gave one.
 */
interface Place { phase: 'wait' | 'fly' | 'sink' | 'done'; x: number; y: number; t: number; land: number; bark: number; k: number; sinkT: number }
function place(fx: Fx<Param>, st: State, k: number, n: number, t: number, io: SimIo): Place {
  const d = st.dots[k]!;
  const bark = io.floor ? io.floor.y : BARK;
  const span = fx.p.cachePace;
  const t0 = FIRST + (k / Math.max(1, n)) * span;
  const fly = d.fly * (0.4 + 0.12 * fx.p.arc);
  const sinkT = 0.1 + fx.p.burialDepth * 0.6;
  const tau = t - t0;
  const sx = 0.14 * d.side;
  const dx = (d.slot * 2 - 1) * fx.p.spraySpread - sx;
  const g = (8 * fx.p.arc) / (fly * fly) * io.gravity;
  const vy = (bark - PAWS + 0.5 * g * fly * fly) / fly;
  const vx = dx / fly;
  const land = t0 + fly;
  const base = { x: 0, y: 0, t: tau, land, bark, k, sinkT };
  if (tau < 0) return { ...base, phase: 'wait' };
  if (tau < fly) {
    return { ...base, phase: 'fly', x: sx + vx * tau + 0.5 * io.wind * tau * tau, y: PAWS + vy * tau - 0.5 * g * tau * tau };
  }
  const lx = sx + vx * fly + 0.5 * io.wind * fly * fly;
  const s = (tau - fly) / sinkT;
  return { ...base, phase: s < 1 ? 'sink' : 'done', x: lx, y: bark - fx.p.burialDepth * ease.outCubic(clamp01(s)) };
}

function count(fx: Fx<Param>, io: SimIo): number {
  return Math.min(MAX, Math.max(1, Math.round(fx.p.cacheCount * fx.intensity * Math.max(0.4, io.density))));
}

function seeds(rng: { next(): number }): State {
  const dots: Dot[] = [];
  const shift = rng.next();
  for (let i = 0; i < MAX; i += 1) {
    dots.push({ slot: (shift + i * 0.6180339887 + 0.06 * (rng.next() - 0.5)) % 1, fly: 0.85 + 0.3 * rng.next(), side: rng.next() < 0.5 ? -1 : 1, spin: rng.next(), tint: i % 3 });
  }
  return { dots, shift };
}

export default defineEffect({
  id: 'ambient.small-mammals',
  title: 'Squirrel acorn cache',
  category: 'ambient',
  kind: 'spray',
  objects: ['acorn'],
  use: 'A squirrel or other small animal bites into a nut and stashes crumbs: a ring of dust rises and pale dots arc from its paws and sink into bark or ground one by one. Place it at the nut or the animal\'s paws; the bark is a little below.',
  find: {
    en: ['squirrel', 'acorn', 'nut cache', 'hoard', 'stash', 'bury', 'food store', 'rodent', 'chipmunk', 'forest critter', 'small mammal'],
    zh: ['松鼠', '橡果', '藏食物', '囤积', '埋藏', '坚果', '啮齿动物', '森林小动物'],
  },
  events: ['item.drop', 'break.wood', 'pickup.item'],
  timing: 'once',
  duration: LENGTH,
  extent: 1.75,
  // Spread 2.4 puts the far dots 2.4 units out and the largest arc (1.8) lifts them to about 2 units up.
  extentMax: 2.9,
  elemental: true,
  params: {
    cacheCount: { default: 7, min: 3, max: 14, about: 'How many dots are stashed, one after another.' },
    burialDepth: { default: 0.2, min: 0.05, max: 0.5, about: 'How deep each dot sinks into the bark, in units; deeper takes longer and leaves a wider pit.' },
    spraySpread: { default: 1.3, min: 0.6, max: 2.4, about: 'How far along the bark the dots land either side of the nut, in units.' },
    arc: { default: 0.9, min: 0.3, max: 1.8, about: 'How high the dots lob from the paws, in units.' },
    cachePace: { default: 0.9, min: 0.5, max: 1.0, about: 'Seconds from the first dot leaving the paws to the last; short is a flurry, long is careful.' },
    dotSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the dots; 1.8 is nearly twice as big.' },
    dust: { default: 1, min: 0.5, max: 2, about: 'Size of the dust ring that rises from the bite, and how many puffs ride it.' },
    chips: { default: 6, min: 0, max: 14, about: 'How many flecks of shell fly from the bite; 0 for none.' },
    biteSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the nut that is bitten away.' },
  },
  variants: {
    pantry: {
      about: 'A big stash: a dozen small dots flung wide and low along the bark, one after another.',
      params: { cacheCount: 12, dotSize: 0.7, spraySpread: 2, arc: 0.5, cachePace: 1 },
    },
    frost: {
      about: 'A cold-weather cache: pale icy dots and dust, buried deep in the snow.',
      colors: ['#bfeaff', '#4f8bff', '#ffffff'], params: { burialDepth: 0.4, chips: 3 },
    },
    mini: {
      about: 'A small, quick nibble for a chipmunk or mouse: few tiny dots buried close to the nut.',
      scale: 0.8, speed: 1.3, colors: ['#6b3a12', '#c4742a', '#e8b25a'], params: { cacheCount: 4, spraySpread: 0.8, dotSize: 1.2, chips: 2, dust: 0.8 },
    },
    deep: {
      about: 'Slow, careful burying: big dots lobbed high that sink far into the ground, with no shell flecks.',
      speed: 0.85, params: { burialDepth: 0.5, arc: 1.5, dotSize: 1.4, chips: 0 },
    },
    plain: {
      about: 'Only the dots and the pits they leave: no nut, no dust and no flecks.',
      parts: { acorn: { off: true }, dust: { off: true }, dustRing: { off: true }, chips: { off: true } },
    },
    sunlitSeeds: {
      about: 'A bright handful of golden seeds and chaff tossed in a wide sunlit arc with warm glowing dust.',
      intensity: 1.3,
      glow: 1.4,
      colors: ['#f2b729', '#c47218', '#ffe885'],
      params: { cacheCount: 14, burialDepth: 0.1, spraySpread: 2.2, arc: 1.55, cachePace: 0.85, dotSize: 0.85, dust: 1.5, chips: 14 },
      parts: {
        acorn: { off: true },
        dustRing: { off: true },
        dust: { delay: 0.2, speed: 0.85 },
        chips: { delay: 0.25, speed: 0.75 },
        pits: { colors: ['#f2b729', '#d48b24', '#ffe885'], size: 0.75 },
      },
    },
  },
  source: 'small-mammals/acorn-ledger',
  build(fx) {
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const { dust, chips, biteSize, dotSize } = fx.p;
    const k = Math.sqrt(fx.intensity);

    // ---- the nut: it pops as the teeth go in, then is eaten away. Two shapes make one part: the body and its cap.
    const nut = 0.4 * biteSize * k;
    const eaten = keys([0, 0.6], [0.12, 1.05], [0.25, 1], [0.8, 0.45], [1, 0]);
    fx.shape(disc, {
      name: 'acorn', dur: 0.5, size: (u) => nut * eaten(u), color: 'primary', color2: 'accent', glow: 0,
      alpha: keys([0, 1], [0.85, 1], [1, 0]), p: { radius: 0.85, hole: -1, bloom: 0 },
    });
    fx.shape(disc, {
      name: 'acorn', dur: 0.5, size: (u) => 0.55 * nut * eaten(u), pos: [0, 0.8 * nut], color: 'secondary', color2: 'primary', glow: 0,
      alpha: keys([0, 1], [0.85, 1], [1, 0]), p: { radius: 0.85, hole: -1, bloom: 0 },
    });

    // ---- the ring of dust that rises from the bite.
    const ringSize = 0.9 * dust * k;
    if (flat) {
      fx.shape(solidRing, {
        name: 'dustRing', at: 0.04, dur: 0.55, size: ringSize, color: 'accent', color2: 'primary', glow: 0,
        pos: (u) => [0, 0.1 + 0.5 * dust * ease.outCubic(u)],
        p: { radius: ramp(0.3, 0.85, ease.outCubic), width: ramp(0.2, 0.02) },
      });
    } else {
      fx.shape(ring, {
        name: 'dustRing', at: 0.04, dur: 0.55, size: ringSize, color: 'accent', color2: 'primary', alpha: fall(0.45), glow: 0.8,
        pos: (u) => [0, 0.1 + 0.5 * dust * ease.outCubic(u)],
        p: { radius: ramp(0.3, 0.85, ease.outCubic), width: ramp(0.24, 0.04), bloom: 1 },
      });
    }
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.05, count: 7 * dust * fx.intensity, life: [0.45, 0.8], from: { shape: 'ring', r: 0.3 * dust, at: [0, 0.1] },
      dir: Math.PI / 2, spread: 1.3, speed: [0.6, 1.4], drag: 2.5, gravity: -0.6, size: [0.09, 0.15],
      sizeOver: keys([0, 0.5], [0.3, 1], [1, 0]), color: ['accent', 'primary'], glow: soft ? 0.6 : 0,
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.5), alpha: 0.85,
    });

    // ---- flecks of shell from the bite: they fly out and fall.
    fx.sprites({
      name: 'chips', sprite: 'shard', at: 0.02, count: chips * fx.intensity, life: [0.3, 0.55], from: { shape: 'disc', r: 0.12 * biteSize },
      dir: Math.PI / 2, spread: 2.4, speed: [1.6, 3.2], drag: 1.5, gravity: 7, size: [0.04, 0.07],
      sizeOver: flat ? keys([0, 1], [0.7, 1], [0.701, 0]) : fall(0.4), rot: [0, 6], spin: [-8, 8],
      color: ['secondary', 'primary', 'accent'], alphaOver: flat ? fade(0, 0) : fade(0, 0.35),
    });

    // ---- the dots and the pits they leave. Both parts follow the same flight, so two sims draw it from the same seed.
    const dotColors: readonly Role[] = ['core', 'accent', 'primary'];
    fx.sim<State>({
      name: 'dots',
      init: (rng) => seeds(rng),
      step: () => undefined,
      draw(st, pen: Pen, t, io) {
        const n = count(fx, io);
        const size = (soft ? 0.17 : 0.13) * dotSize;
        for (let i = 0; i < n; i += 1) {
          const d = st.dots[i]!;
          const q = place(fx, st, i, n, t, io);
          const sunk = q.phase === 'sink' ? clamp01(1 - (q.y - (q.bark - fx.p.burialDepth)) / Math.max(1e-3, fx.p.burialDepth)) : 0;
          const shrink = q.phase === 'sink' ? 1 - sunk * sunk : 1;
          if (q.phase !== 'wait' && q.phase !== 'done' && shrink > 0.02) {
            pen.mark({
              x: q.x, y: q.y, size: size * (0.8 + 0.4 * d.spin) * shrink, sprite: 'mote', color: dotColors[d.tint]!,
              alpha: 1, glow: soft ? 0.8 : 0, rand: d.spin,
            });
          }
        }
      },
    });
    fx.sim<State>({
      name: 'pits',
      init: (rng) => seeds(rng),
      step: () => undefined,
      draw(st, pen: Pen, t, io) {
        const n = count(fx, io);
        const hold = 0.4;
        for (let i = 0; i < n; i += 1) {
          const d = st.dots[i]!;
          const q = place(fx, st, i, n, t, io);
          const age = t - q.land;
          const life = Math.min(q.sinkT + hold, END - q.land);
          if (q.phase !== 'wait' && q.phase !== 'fly' && life > 0.05) {
            // The pit opens as the dot lands, holds, then closes up over its last fifth of a second.
            const open = clamp01(age / 0.06);
            const close = clamp01((life + 0.2 - age) / 0.2);
            const size = (soft ? 0.12 : 0.08) * (0.6 + 0.4 * fx.p.burialDepth / 0.2) * dotSize * (0.85 + 0.3 * d.spin) * Math.min(open, close);
            if (size > 0.01) pen.mark({ x: q.x, y: q.bark - 0.02, size, sprite: 'mote', color: 'secondary', alpha: 1, glow: soft ? 0.5 : 0, aspect: 1.8, rot: 0, rand: d.spin });
            // A breath of dust from the landing, over in a fifth of a second.
            const puff = clamp01(age / 0.22);
            if (age >= 0 && puff < 1) {
              pen.mark({ x: q.x, y: q.bark + 0.1 * puff, size: 0.07 * (0.6 + 0.8 * puff) * (1 - puff) * 1.6 * dust, sprite: 'puff', color: 'accent', alpha: 1, glow: soft ? 0.4 : 0, rand: d.spin });
            }
          }
        }
      },
    });

    fx.sound('pop');
    fx.sound('hit', { at: 0.02, volume: 0.4, pitch: 1.4 });
  },
});
