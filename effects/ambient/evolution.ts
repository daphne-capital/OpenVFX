import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { helix } from '../../shapes/ambient-helix.ts';

type Param = 'length' | 'radius' | 'turns' | 'rungs' | 'unzip' | 'split' | 'peel' | 'twist' | 'width' | 'motes';

/** Seconds the ladder takes to light up, hold when it is open, and to leave. */
const BUILD = 0.25;
const HOLD = 0.35;
const LEAVE = 0.35;
/** The longest unzip, so the effect's duration holds the slowest play. */
const UNZIP_MAX = 1.6;

/**
 * The ladder, bottom to top. `calm` is the reduced-motion version: no spin and no glimmer, and no motes; it still
 * opens, because that is the whole idea.
 */
function ladder(fx: Fx<Param>, calm: boolean): void {
  const L = fx.p.length;
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const open = fx.p.unzip;
  const total = BUILD + open + HOLD + LEAVE;
  const tt = (sec: number): number => sec / total;
  const hw = R + fx.p.peel + 0.55;
  const hh = L / 2 + 0.55;
  const hl = L / 2;
  // The fork, in units up the ladder: it starts under the bottom end and runs past the top, far enough that the rails
  // are fully parted at the top when it gets there.
  const forkAt = (sec: number): number => {
    const e = ease.inOut(Math.min(1, Math.max(0, (sec - BUILD) / open)));
    return -hl - 0.2 + e * (1.5 * L + 0.2);
  };
  const front = (u: number): number => (forkAt(u * total) + hl + 0.2) / (1.5 * L + 0.2);
  const spin = calm ? 0 : fx.p.twist;
  const rungW = 0.035 * fx.look.chunk ** 0.5;

  // Lights up, holds, then goes: solid to the end, thinning in the flat styles.
  const alpha = keys([0, 0], [tt(BUILD), 1], [tt(total - LEAVE), 1], [1, 0]);
  const common = {
    hw, hh, len: L, rad: R, turns: fx.p.turns, phase: (u: number) => spin * u * total, front, peel: fx.p.peel, split: fx.p.split,
    rungs: Math.round(fx.p.rungs), width: fx.p.width * fx.look.chunk ** 0.5, rungw: rungW, glow: 1, shimmer: calm ? 0 : 1,
  };
  // The rungs under, the two rails over them; the rails are told apart (first, second) by colour, the rungs by half.
  fx.shape(helix, {
    name: 'rungs', dur: total, pos: [0, 0], size: [hw, hh], color: 'core', color2: 'accent', color3: 'primary', alpha, glow: 0.9,
    p: { ...common, show: 2 },
  });
  fx.shape(helix, {
    name: 'rails', dur: total, pos: [0, 0], size: [hw, hh], color: 'core', color2: 'primary', color3: 'secondary', alpha, glow: 0.9,
    p: { ...common, show: 1 },
  });

  // The bright point where the two rails part, riding the fork up the ladder until it reaches the top end.
  let lo = BUILD;
  let hi = BUILD + open;
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2;
    if (forkAt(mid) < hl) lo = mid;
    else hi = mid;
  }
  const topSec = hi;
  const heat = keys([0, 0], [tt(BUILD), 0], [tt(BUILD) + 0.03, 1], [tt(topSec) - 0.02, 1], [tt(topSec) + 0.04, 0], [1, 0]);
  const at = (u: number): [number, number] => [0, Math.min(hl, Math.max(-hl, forkAt(u * total)))];
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'fork', dur: total, pos: at, size: 0.55 * (0.7 + 0.3 * R) * k, color: 'core', color2: 'secondary', alpha: (u) => 0.9 * heat(u), glow: 1,
      p: { power: 1.6 },
    });
  } else {
    fx.shape(disc, {
      name: 'fork', dur: total, pos: at, size: 0.24 * (0.7 + 0.3 * R) * k, color: 'core', color2: 'primary', alpha: heat, glow: 0.6,
      p: { radius: 0.8, bloom: 0 },
    });
  }

  // Motes shaken off at the fork as it climbs: a short burst at each of eight heights.
  if (!calm) {
    const bursts = 8;
    for (let i = 0; i < bursts; i += 1) {
      const f = (i + 0.5) / bursts;
      const sec = BUILD + open * f * 0.6;
      fx.sprites({
        name: 'motes', sprite: 'mote', at: sec, count: (fx.p.motes / bursts) * n, emit: 0.04, life: [0.3, 0.6],
        from: { shape: 'disc', r: 0.15, at: [0, Math.min(hl, forkAt(sec))] }, speed: [0.5, 1.8], drag: 2.5, gravity: -1.5, size: [0.06, 0.12],
        sizeOver: keys([0, 0.5], [0.2, 1], [0.8, 0.8], [1, 0.2]), color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
      });
    }
  }

  fx.light({ name: 'light', dur: total, color: 'primary', intensity: (u) => 1.4 * fade(0.1, 0.25)(u), radius: 3 + L * 0.4, pos: [0, 0] });
  fx.sound('sparkle', { at: BUILD, volume: 0.6 });
  fx.sound('sweep', { at: BUILD, volume: 0.35, pitch: 1.3 });
}

export default defineEffect({
  id: 'ambient.evolution',
  title: 'DNA unzipping',
  category: 'ambient',
  use: 'A twisted ladder of glowing rungs, a DNA molecule, unzips from one end: a copy, a mutation, a genetic spell or a lab. Play it at the middle of the ladder; it stands upright.',
  find: {
    en: ['dna', 'dna unzip', 'double helix', 'helix', 'genetic', 'mutation', 'replication', 'evolution', 'unzip', 'ladder'],
    zh: ['脱氧核糖核酸', '基因', '双螺旋', '解旋', '复制', '突变', '进化'],
  },
  events: ['spawn', 'levelup'],
  source: 'evolution/zipper-ladder',
  timing: 'once',
  duration: BUILD + UNZIP_MAX + HOLD + LEAVE,
  extent: 2.2,
  // A longer, wider ladder with the rails parted further than usual.
  extentMax: 3.6,
  params: {
    length: { default: 3, min: 1.8, max: 5, about: 'Height of the ladder, in units.' },
    radius: { default: 0.5, min: 0.25, max: 0.8, about: 'How far the twisting rails swing to each side while the ladder is closed, in units.' },
    turns: { default: 1.5, min: 0.75, max: 3, about: 'How many full twists the closed ladder has along its length.' },
    rungs: { default: 12, min: 6, max: 20, about: 'How many rungs the ladder has. Rounded to a whole number.' },
    unzip: { default: 0.9, min: 0.4, max: UNZIP_MAX, about: 'How long the ladder takes to open from bottom to top, in seconds: 0.4 a snap, 1.6 a slow peel.' },
    split: { default: 0.8, min: 0.3, max: 1, about: 'How far each rung splits once open: 0.3 leaves long halves still reaching across, 1 leaves short stubs on each rail.' },
    peel: { default: 0.9, min: 0.45, max: 1.4, about: 'How far each opened rail parts from the middle, in units.' },
    twist: { default: 2.2, min: 0, max: 5, about: 'How fast the closed ladder turns, in radians a second; 0 holds it still.' },
    width: { default: 0.055, min: 0.03, max: 0.11, about: 'Thickness of the two rails, in units.' },
    motes: { default: 22, min: 0, max: 60, about: 'Glowing motes shaken off the fork as it climbs; 0 for none.' },
  },
  variants: {
    mutant: {
      about: 'A mutated strand: a toxic green ladder with tight twists, fast and wide open, shedding many motes.',
      colors: ['#7cff6b', '#1f9e3a', '#ffe14a'],
      params: { turns: 2.6, unzip: 0.55, peel: 1.3, twist: 4, motes: 48 },
    },
    tiny: {
      about: 'A small, quick ladder for a micro-scale cutaway: short, thin and few rungs.',
      params: { length: 1.8, radius: 0.3, rungs: 7, width: 0.035, peel: 0.55, motes: 8, unzip: 0.5 },
    },
    slowPeel: {
      about: 'A long, patient unzip of a tall ladder, with the rails barely parting and the rungs staying long.',
      colors: ['#ffb44a', '#ff6a1a', '#fff0b0'],
      params: { length: 4.2, unzip: 1.5, peel: 0.55, split: 0.35, twist: 0.8, rungs: 18 },
    },
    cold: {
      about: 'A pale frozen strand: still, wide and heavy, with few rungs and no motes.',
      colors: ['#9fe8ff', '#4aa8ff', '#e8fbff'],
      params: { twist: 0, radius: 0.75, rungs: 8, width: 0.1, motes: 0, turns: 1 },
    },
  },
  build(fx) {
    ladder(fx, false);
  },
  reduced(fx) {
    ladder(fx, true);
  },
});
