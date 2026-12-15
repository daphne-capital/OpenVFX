import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { eyeshine } from '../../shapes/ambient-eyeshine.ts';

type Param = 'eyeRadius' | 'spacing' | 'pupil' | 'glowDecay' | 'sweepSpeed' | 'beamWidth' | 'leaves' | 'blink' | 'pairs';

/** Half the distance the beam travels across the scene, in units. */
const W = 2;
/** Seconds before the beam sets off. */
const LEAD = 0.1;
/** Seconds an eye takes to flare to full once the beam reaches it, and to stay at full after that. */
const FLARE = 0.06;
const HOLD = 0.15;
/** Seconds the beam takes to cross at sweepSpeed 1. */
const CROSS = 0.8;
const MAX_PAIRS = 3;

const num = (list: readonly number[], i: number): number => list[i] ?? 0;

function scene(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pairs = Math.round(fx.p.pairs);
  const cross = CROSS / fx.p.sweepSpeed;
  const decay = fx.p.glowDecay;

  // Every random choice first, in a fixed order, so no parameter shifts the others.
  const jx = Array.from({ length: MAX_PAIRS }, () => fx.rand.range(-0.15, 0.15));
  const jy = Array.from({ length: MAX_PAIRS }, () => fx.rand.range(-0.1, 0.1));
  const sign = fx.rand.sign();

  // Where each pair sits: the first at the centre, the next two off to either side at other heights.
  const spots: Vec2[] = [[0, 0], [-0.95 * sign, 0.55], [0.9 * sign, -0.45]];
  const radiusOf = [1, 0.75, 0.6];
  const place = (i: number): Vec2 => [(spots[i]?.[0] ?? 0) + num(jx, i), (spots[i]?.[1] ?? 0) + num(jy, i)];
  const hitAt = (i: number): number => {
    const x = place(i)[0];
    return calm ? LEAD + 0.18 * i : LEAD + (cross * (x + W)) / (2 * W);
  };
  const beamX = (u: number): number => -W + 2 * W * Math.min(1, u);

  const R = Math.max(fx.p.eyeRadius, 0.09 * chunk);

  // The hedge: dark leaf shapes that show as the beam passes and settle back into the dark.
  fx.sprites({
    name: 'leaves', at: LEAD, sprite: 'shard', count: fx.p.leaves * n, emit: calm ? 0.2 : cross, life: [0.7, 1.4],
    from: { shape: 'box', w: 2 * W, h: 1.1, at: [0, 0.05] }, speed: [0, 0.25], gravity: 0.15, drag: 1, size: [0.06, 0.14], aspect: [1.4, 2.4],
    rot: [0, 6.28], spin: calm ? 0 : [-1.5, 1.5], sizeOver: keys([0, 0], [0.2, 1], [0.7, 0.9], [1, 0]),
    color: ['secondary', 'secondary', 'accent'], glow: 0.2,
  });

  // The headlight crossing the yard: a tall soft pool in soft themes, a thin solid streak in flat ones.
  if (!calm) {
    const bw = 0.55 * fx.p.beamWidth;
    if (soft) {
      fx.shape(glow, {
        name: 'beam', at: LEAD, dur: cross, pos: (u) => [beamX(u), 0], size: [bw, 1.6], color: 'accent', color2: 'core', color3: 'secondary', glow: 1,
        alpha: keys([0, 0], [0.12, 0.55], [0.88, 0.55], [1, 0]), p: { power: 1.4 },
      });
    } else {
      fx.ribbon({
        name: 'beam', at: LEAD, dur: cross, path: (s, u) => [beamX(u), -1.5 + 3 * s], width: 0.12 * bw * Math.sqrt(chunk),
        taper: (s) => Math.sin(Math.PI * s) ** 0.5, head: 1, tail: 0, segments: 12, color: 'secondary', glow: 0, alpha: 1,
      });
    }
  }

  // Each pair of eyes flares as the beam reaches it, holds a moment, blinks once, and fades out over `glowDecay`.
  for (let i = 0; i < pairs; i++) {
    const r = R * num(radiusOf, i);
    const gap = fx.p.spacing * (0.7 + 0.3 * num(radiusOf, i));
    const quad = gap + 3 * r;
    const total = FLARE + HOLD + decay;
    const sec = (u: number): number => u * total;
    const life = (s: number): number => {
      if (s < FLARE) return s / FLARE;
      if (s < FLARE + HOLD) return 1;
      return Math.max(0, 1 - (s - FLARE - HOLD) / decay);
    };
    const lid = (s: number): number => {
      const t = (s - FLARE - HOLD) / decay;
      return t > 0.25 && t < 0.5 ? fx.p.blink * Math.sin(((t - 0.25) / 0.25) * Math.PI) : 0;
    };
    fx.shape(eyeshine, {
      name: 'eyes', at: hitAt(i), dur: total, pos: place(i), size: (u) => quad * (flat ? 0.4 + 0.6 * life(sec(u)) ** 0.5 : 1) * (life(sec(u)) > 0 ? 1 : 0),
      color: 'good', color2: 'core', color3: 'accent', glow: 0.8, alpha: (u) => (flat ? 1 : life(sec(u))),
      p: { radius: r / quad, gap: gap / quad, slit: fx.p.pupil, lid: (u) => lid(sec(u)), bloom: 1 },
    });
    // The glow the eyes throw on the leaves round them, soft themes only: fainter and wider than the discs.
    if (soft) {
      fx.shape(glow, {
        name: 'halo', at: hitAt(i), dur: total, pos: place(i), size: [gap + 2.2 * r, 1.8 * r + 0.2], color: 'secondary', color2: 'good', glow: 1,
        alpha: (u) => 0.55 * life(sec(u)), p: { power: 1.6 },
      });
    }
  }

  fx.light({
    name: 'light', at: LEAD, dur: calm ? 1.2 : cross + HOLD + decay, pos: [0, 0], color: 'good', radius: 3.2,
    intensity: keys([0, 0], [0.25, 0.9], [0.5, 0.8], [1, 0]),
  });
  fx.sound('whoosh', { at: LEAD, volume: 0.5, pitch: 0.8 });
  fx.sound('rise', { at: hitAt(0), volume: 0.4, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.found-footage',
  title: 'Found Footage and Analog Horror',
  category: 'ambient',
  use: 'Something watches from the dark: a headlight or torch sweeps over a hedge or a doorway and pairs of glowing eyes flare out of the leaves, blink and sink back. Place it on the spot the creatures hide in.',
  find: {
    en: ['eyeshine', 'glowing eyes', 'eyes in the dark', 'headlight eyes', 'creature in the bushes', 'found footage', 'analog horror', 'night watcher', 'tapetum'],
    zh: ['夜视眼睛', '发光的眼睛', '黑暗中的眼睛', '灌木丛中的生物', '手电筒', '恐怖'],
  },
  events: ['enemy.alert', 'spawn.enemy'],
  timing: 'once',
  duration: 2.3,
  extent: 2.4,
  extentMax: 3.2,
  params: {
    eyeRadius: { default: 0.34, min: 0.15, max: 0.7, about: 'Radius of each glowing eye in units.' },
    spacing: { default: 0.8, min: 0.4, max: 1.4, about: 'Half the distance between the two eyes of a pair, in units.' },
    pupil: { default: 0.3, min: 0.1, max: 0.9, about: 'Width of the dark slit in each eye, as a share of the eye\'s radius: 0.1 a hairline, 0.9 nearly a round pupil.' },
    glowDecay: { default: 0.7, min: 0.3, max: 1, about: 'Seconds the glow takes to fade back into the leaves once the eyes have flared.' },
    sweepSpeed: { default: 1, min: 0.8, max: 2, about: 'How fast the beam crosses the yard: 2 is twice as fast.' },
    beamWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the beam of light that sweeps across.' },
    leaves: { default: 18, min: 0, max: 40, about: 'Leaves the beam picks out round the eyes; 0 for none.' },
    blink: { default: 0.8, min: 0, max: 0.9, about: 'How far the eyes close in their one blink as they fade: 0 for no blink, 0.9 nearly shut.' },
    pairs: { default: 1, min: 1, max: 3, about: 'Pairs of eyes in the hedge, each flaring as the beam reaches it. Rounded to a whole number.' },
  },
  variants: {
    wolf: {
      about: 'Three pairs of amber eyes with thin slits, flaring one after another along the hedge.',
      colors: ['#ffb02e', '#6b3a0a', '#ff7a1a', '#fff1c4'], params: { pairs: 3, pupil: 0.15, eyeRadius: 0.2 },
    },
    owl: {
      about: 'One pair of huge round yellow eyes with a wide pupil, and few leaves.',
      colors: ['#ffe14a', '#4a3a00', '#ffb300', '#fffbd1'], params: { eyeRadius: 0.55, pupil: 0.8, spacing: 0.9, leaves: 6, blink: 0.9 },
    },
    cat: {
      about: 'A pair of green slit eyes in a quick sweep, with a long glow that lingers in the leaves.',
      params: { pupil: 0.12, sweepSpeed: 1.8, glowDecay: 1 },
    },
    demon: {
      about: 'Burning red eyes with a deep red cloud of leaves, in a slow, wide beam.',
      colors: ['#ff2a2a', '#3a0000', '#ff7a00', '#ffd6d6'], params: { eyeRadius: 0.4, sweepSpeed: 0.8, beamWidth: 1.8, blink: 0 },
    },
    still: {
      about: 'Eyes only: no leaves, no beam and no halo, just the pair glowing in the dark.',
      params: { leaves: 0 }, parts: { beam: { off: true }, halo: { off: true } },
    },
  },
  source: 'found-footage/tapetum-flash',
  build(fx) {
    scene(fx, false);
  },
  reduced(fx) {
    scene(fx, true);
  },
});
