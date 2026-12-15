import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Pen, SimIo } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { critterRow, tallyDots, tallyTotal } from '../../shapes/ambient-critter.ts';

type Params = 'count' | 'hopHeight' | 'spacing' | 'pace' | 'critterSize' | 'dotSize' | 'sparkle' | 'dust' | 'shine';

/** One counting rhyme. 6 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 6;
const RELEASE = 0.5;
/** The grass line the critters stand on. */
const GROUND = -0.6;
/** Seconds before the first hop, one hop's time in the air at most, and the time the row is cleared at the end. */
const LEAD = 0.35;
const AIR = 0.55;
const CLEAR = 0.45;

function build(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.max(2, Math.round(p.count));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const hop = calm ? p.hopHeight * 0.35 : p.hopHeight;
  const Q = 0.64 * p.critterSize;
  const beat = (p.pace * PERIOD) / n;
  const air = Math.min(AIR, beat * 1.05);
  const slot = (k: number): number => (k - (n - 1) / 2) * p.spacing;
  const takeoff = (k: number): number => LEAD + k * beat;
  const landing = (k: number): number => takeoff(k) + air;
  const total = landing(n - 1) + 0.3;
  const dotHalf = 0.3 * p.dotSize;
  const dotY = GROUND + 2 * Q * 0.82 + dotHalf + 0.12;
  // The colours the critters wear, in turn, so a game's list reaches the whole row.
  const coats = ['primary', 'secondary', 'accent'] as const;
  const wide = (n - 1) * p.spacing;

  // ---- the meadow they stand on
  const half = wide / 2 + Q + 0.3;
  fx.ribbon({
    name: 'meadow', path: (s, u) => [(s - 0.5) * 2 * half, GROUND - 0.02 + 0.025 * Math.sin(TAU * (s * 7 + 2 * u))], width: soft ? 0.12 : 0.16,
    taper: () => 1, color: ['good', 'good'], alpha: 1, glow: 0.4, close: { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- the row's own glow once the last one has landed: a soft light and a bright line under their feet
  if (p.shine > 0) {
    if (soft) {
      fx.shape(glow, {
        name: 'shine', pos: [0, GROUND + Q * 0.9], size: [wide / 2 + Q + 0.8, Q * 2 + 0.6], color: 'core', color2: 'accent', glow: 1,
        alpha: (u) => 0.4 * p.shine * glowIn(u * PERIOD), p: { power: 1.5 },
        close: { alpha: fade(0, 1) },
      });
    }
    fx.ribbon({
      name: 'shine', path: (s) => [(s - 0.5) * 2 * (wide / 2 + Q + 0.4), GROUND - 0.22],
      width: (u) => 0.16 * p.shine * glowIn(u * PERIOD), taper: () => 1, color: ['accent', 'core', 'accent'],
      alpha: soft ? 0.8 : 1, glow: 1, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
  }
  function glowIn(t: number): number {
    const up = ease.smooth(clamp01((t - total) / 0.3));
    const down = ease.smooth(clamp01((PERIOD - t) / CLEAR));
    return up * down;
  }

  // ---- the critters: one quad for each coat, holding the critters that wear it
  const top = GROUND + Q * 1.8 * 1.25 + hop + 0.3;
  const bottom = GROUND - 0.25;
  const yc = (top + bottom) / 2;
  const reach = wide / 2 + Q + 0.5;
  for (let m = 0; m < Math.min(3, n); m += 1) {
    const since = (j: number) => (u: number): number => (m + 3 * j < n ? u * PERIOD - takeoff(m + 3 * j) : -9);
    fx.shape(critterRow, {
      name: 'critters', pos: [0, yc], size: [reach, (top - bottom) / 2], color: coats[m] ?? 'primary', color2: 'core', color3: 'ink', glow: 0.3,
      p: { n, m, gap: p.spacing, q: Q, hop, air, ground: GROUND - yc, ph0: since(0), ph1: since(1), ph2: since(2) },
      close: { size: keys([0, 1], [0.6, 0]) },
    });
  }

  // ---- the numbered dots that light above each head as it lands, and pulse together at the end
  const lit = (k: number, t: number): number => {
    const L = landing(k);
    if (t < L) return 0;
    const pop = ease.outBack(clamp01((t - L) / 0.28));
    const beatUp = t > total ? 1 + 0.1 * Math.sin(((t - total) * TAU) / 0.8) : 1;
    return pop * beatUp * ease.smooth(clamp01((PERIOD - t) / CLEAR));
  };
  const dotCurves: Record<string, (u: number) => number> = {};
  for (let k = 0; k < 8; k += 1) dotCurves['lit' + k] = (u) => (k < n ? lit(k, u * PERIOD) : 0);
  fx.shape(tallyDots, {
    name: 'dots', pos: [0, dotY], size: [reach, dotHalf * 2.2], color: 'secondary', color2: 'accent', color3: 'ink', glow: 0.7,
    p: { n, gap: p.spacing, r: dotHalf * 1.25, ...dotCurves }, close: { size: keys([0, 1], [0.5, 0]) },
  });
  // The total, over the middle of the row, once everyone has landed.
  const bigR = 0.6 * p.dotSize;
  fx.shape(tallyTotal, {
    name: 'dots', pos: [0, dotY + dotHalf + bigR + 0.25], size: bigR * 1.5, color: 'secondary', color2: 'accent', color3: 'ink', glow: 0.8,
    p: {
      digit: n,
      r: (u) => bigR * ease.outBack(clamp01((u * PERIOD - total) / 0.3)) * ease.smooth(clamp01((PERIOD - u * PERIOD) / CLEAR)),
    },
    close: { size: keys([0, 1], [0.5, 0]) },
  });

  // ---- a puff of dust where each one lands, as one part: a few round puffs thrown out along the ground
  if (p.dust > 0) {
    const drawDust = (pen: Pen, lt: number, io: SimIo): void => {
      const tt = lt - PERIOD * Math.floor(lt / PERIOD);
      for (let k = 0; k < n; k += 1) {
        const tau = tt - landing(k);
        if (tau > 0 && tau < 0.5) {
          const grow = Math.sqrt(Math.sin((Math.PI * tau) / 0.5));
          for (let i = 0; i < 6; i += 1) {
            const dir = i % 2 === 0 ? 1 : -1;
            const reachX = (0.35 + 0.18 * i) * dir * (tau / 0.5) ** 0.6;
            const y = GROUND + 0.06 + (0.5 * tau - 1.2 * io.gravity * tau * tau) * (0.5 + 0.1 * i);
            const floorY = io.floor ? io.floor.y : GROUND + 0.03;
            pen.mark({
              x: slot(k) + reachX, y: Math.max(floorY, y), size: (0.07 + 0.012 * i) * p.dust * grow / fx.look.chunk, sprite: 'puff',
              color: i % 3 === 0 ? 'good' : 'core', alpha: 0.9 * (1 - tau / 0.6), glow: 0.3, rand: i / 6,
            });
          }
        }
      }
    };
    fx.sim<null>({ name: 'dust', init: () => null, step: () => {}, draw: (_s, pen, lt, io) => drawDust(pen, lt, io) });
  }

  // ---- the celebration: stars burst over the row as the total lights
  if (p.sparkle > 0 && !calm) {
    fx.sprites({
      name: 'confetti', at: total, dur: PERIOD, sprite: 'flare', count: Math.round(14 * p.sparkle * fx.intensity), emit: 0.25, life: [0.7, 1.1],
      from: { shape: 'box', w: wide + 1.2, h: 0.3, at: [0, dotY + 0.2] }, dir: Math.PI / 2, spread: 1.5, speed: [1.5, 3.2], drag: 1.2, gravity: 2.2,
      size: [0.07, 0.13], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), spin: [-4, 4], alphaOver: flat ? undefined : fade(0.05, 0.4),
      color: ['accent', 'primary', 'core', 'secondary'], glow: 1, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  fx.sound(calm ? 'sparkle' : 'pop', { volume: 0.4, at: 0 });
  for (let k = 0; k < n; k += 1) fx.sound('pop', { at: landing(k), pitch: 0.9 + 0.12 * k, volume: 0.35 });
  fx.sound('sparkle', { at: total, volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.kids-tv',
  title: 'Counting hop',
  category: 'ambient',
  use: 'A counting game for small children: critters hop in a row one at a time and light a numbered dot each. Play it over a meadow scene and let it loop while the lesson runs.',
  find: {
    en: ['counting', 'kids tv', 'preschool', 'hop', 'tally', 'numbers', 'critters', 'toddler', 'count to five', 'learning game'],
    zh: ['数数', '儿童节目', '学前', '跳跳', '数字', '幼儿', '小动物'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 3.7,
  center: [0, 1],
  extentMax: 9,
  params: {
    count: { default: 5, min: 3, max: 8, about: 'How many critters are in the row, rounded to a whole number.' },
    hopHeight: { default: 1.1, min: 0.5, max: 2.2, about: 'How high each critter hops, in units.' },
    spacing: { default: 1.25, min: 0.9, max: 1.8, about: 'Distance between neighbouring critters, in units.' },
    pace: { default: 0.65, min: 0.4, max: 0.8, about: 'How much of the loop the counting takes: low counts slowly with a long glowing rest, high counts briskly with a short one.' },
    critterSize: { default: 1.15, min: 0.75, max: 1.5, about: 'Size of each critter.' },
    dotSize: { default: 1.3, min: 0.8, max: 1.8, about: 'Size of the numbered dots and the total above the row.' },
    sparkle: { default: 1, min: 0, max: 3, about: 'How many stars burst over the row when the total lights; 0 for none.' },
    dust: { default: 1, min: 0, max: 3, about: 'How big a puff of dust each landing kicks up; 0 for none.' },
    shine: { default: 1, min: 0, max: 2, about: 'How brightly the row glows once it is counted; 0 for none.' },
  },
  variants: {
    sunny: {
      about: 'A sunny meadow: warm yellow and orange critters, slow gentle hops.',
      colors: ['#ffb62e', '#ff7a2b', '#fff0a0', '#ffffff'], params: { hopHeight: 0.8, pace: 0.5 },
    },
    bouncy: {
      about: 'Extra-bouncy critters: high hops, big dust and a shower of stars.',
      params: { hopHeight: 2, sparkle: 2.5, dust: 2, pace: 0.7 },
    },
    tiny: {
      about: 'A small row of three tiny critters close together, for a corner of the screen.',
      params: { count: 3, critterSize: 0.75, spacing: 0.95, hopHeight: 0.7, dotSize: 0.8 },
    },
    big: {
      about: 'Big friendly critters and big dots for a lesson on the whole screen.',
      params: { critterSize: 1.35, dotSize: 1.5, spacing: 1.7, count: 4 },
    },
    night: {
      about: 'A bedtime count: soft violet critters, slow hops and a glowing row, with no dust.',
      colors: ['#8f7bff', '#5b49c9', '#ffd8f2', '#fff7e0'], params: { pace: 0.45, dust: 0, shine: 1.6, hopHeight: 0.7 },
    },
  },
  build(fx) {
    build(fx, false);
  },
  // Reduced motion: small hops, no burst of stars.
  reduced(fx) {
    build(fx, true);
  },
});
