import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { cellRow, gemRow } from '../../shapes/ambient-puzzles.ts';
import { solidRing } from '../../shapes/solid.ts';

const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
/** Half the width of a gem at gemSize 1, in units. */
const GEM = 0.55;
/** The gem fills this share of its quad. */
const FILL = 0.8;

export default defineEffect({
  id: 'ambient.puzzles',
  title: 'Triple gem pop',
  category: 'ambient',
  use: 'A match is made in a tile puzzle: play it on the middle of the matched row, and the gems light up, burst, and the cells above drop in.',
  find: {
    en: ['match three', 'gem pop', 'puzzle match', 'tile clear', 'gem burst', 'candy crush style', 'row clear', 'puzzle sparks'],
    zh: ['三消', '宝石爆裂', '消除', '拼图匹配', '宝石消除'],
  },
  events: ['combo', 'pickup.gem'],
  timing: 'once',
  duration: 1.6,
  extent: 3.4,
  center: [0, 0.7],
  // At five wide gems at the widest spacing and size, cells dropped from two rows up, and sparks thrown at full spread.
  extentMax: 6.6,
  params: {
    gems: { default: 3, min: 2, max: 5, about: 'How many matching gems are in the row. Rounded to a whole number.' },
    gemSize: { default: 1, min: 0.7, max: 1.2, about: 'Size of each gem; 1 is about a character\'s width.' },
    gap: { default: 1.4, min: 1.25, max: 1.7, about: 'Spacing of the row, as a share of one gem\'s width: 1.25 close together, 1.7 well apart.' },
    hold: { default: 0.3, min: 0.12, max: 0.4, about: 'Seconds the gems brighten before they pop: the beat of waiting.' },
    popSpeed: { default: 1, min: 0.8, max: 2, about: 'How fast everything after the pop goes: the burst, the shock ring and the cells sliding down.' },
    sparks: { default: 14, min: 3, max: 22, about: 'Sparks thrown out by each gem.' },
    sparkSpread: { default: 1, min: 0.5, max: 1.8, about: 'How far the sparks fly; 2 is twice as far.' },
    sparkSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the sparks; 2 is twice as big.' },
    drop: { default: 1, min: 0.6, max: 1.6, about: 'How many cells high the board cells start above the row before they slide down.' },
  },
  variants: {
    ruby: {
      about: 'Hot red gems that pop in a wide shower of embers, for a big match.',
      colors: ['#ff3b4e', '#ff8a3d', '#ffd36b', '#ffffff'], params: { sparks: 16, sparkSpread: 1.4, sparkSize: 1.2 },
    },
    emerald: {
      about: 'Cool green gems in a long, calm beat before a soft pop.',
      colors: ['#2fe08a', '#18a974', '#b8ffd8'], params: { hold: 0.4, popSpeed: 0.8, sparkSpread: 0.8 }, speed: 0.9,
    },
    chain: {
      about: 'A five-gem line that pops quickly, for a long match in a fast chain.',
      params: { gems: 5, hold: 0.15, popSpeed: 1.7, gemSize: 0.85, sparks: 6 },
    },
    quiet: {
      about: 'Small gems and few sparks with no glow, for a match that must not draw the eye.',
      params: { gemSize: 0.75, sparks: 4, sparkSpread: 0.6 }, parts: { glow: { off: true }, glints: { off: true } }, volume: 0.6,
    },
  },
  build(fx) {
    const N = Math.round(fx.p.gems);
    const s = fx.p.popSpeed;
    const gs = GEM * fx.p.gemSize;
    const pitch = 2 * gs * fx.p.gap;
    const hold = fx.p.hold;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const xs: number[] = [];
    for (let i = 0; i < N; i += 1) xs.push((i - (N - 1) / 2) * pitch);
    const wide = (N * pitch) / 2;
    // The seconds the gems brighten for, then the pop.
    const tp = 0.1 + hold;
    const slide = 0.5 / s;
    // The pop kills the gems within a short step.
    const vanish = 0.1 / Math.sqrt(s);
    const k = Math.sqrt(fx.intensity);

    // A soft pool of light under the row that fills as the gems brighten and flares at the pop.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', dur: tp + 0.45 / s, size: [wide + 0.7, 0.95 * gs * 2 + 0.3], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => {
          const t = u * (tp + 0.45 / s);
          if (t < tp) return 0.1 + 0.28 * ease.smooth(t / tp);
          return 0.55 * (1 - ease.out(clamp((t - tp) / (0.45 / s))));
        },
        p: { power: 1.7 },
      });
    }

    // The board cells above the row hold still, then slide down one by one into the gap the gems leave, and are
    // gone a beat after they land. One shape draws the whole row of them.
    const stay = 0.06;
    const cellDur = tp + 0.05 + (0.035 * (N - 1)) / s + slide + stay + 0.23;
    const dropY = fx.p.drop * pitch;
    fx.shape(cellRow, {
      name: 'cells', dur: cellDur, pos: [0, dropY / 2], color: 'accent', color2: 'secondary', glow: 0.5,
      size: [wide, dropY / 2 + 0.7 * pitch],
      p: {
        n: N, pitch, cy: dropY / 2, drop: dropY, t0: tp + 0.05, slide, lag: 0.035 / s, stay,
        half: 0.8, corner: 0.26, width: 0.17, tint: flat ? 0 : 0.1,
      },
    });

    // The gems: pop into the row, brighten and swell a little, then burst.
    const gemDur = tp + vanish;
    fx.shape(gemRow, {
      name: 'gems', dur: gemDur, pos: [0, 0], size: [wide, gs * 1.4], color: 'primary', color2: 'core', color3: 'secondary', glow: 0.25,
      p: {
        n: N, pitch, radius: gs,
        swell: (u) => {
          const t = u * gemDur;
          if (t < tp) return 1 + 0.1 * ease.smooth(t / tp);
          const e = clamp((t - tp) / vanish);
          return (1.1 + 0.1 * Math.sin(Math.PI * e * 0.9)) * (1 - ease.in(e));
        },
        shine: (u) => {
          const t = u * gemDur;
          return 0.55 * (t < tp ? ease.inOut(clamp((t - 0.06) / Math.max(0.05, tp - 0.06))) : 1);
        },
      },
    });

    // The shock: a flash where the row was and a wide ring that sweeps outward along it.
    const popAt = tp;
    const wave = 0.3 / s;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: popAt, dur: wave, size: [wide + 0.9, 0.9 + gs], color: 'accent', color2: 'core', glow: 0,
        p: { radius: (u) => 0.25 + 0.7 * ease.outCubic(u), width: (u) => 0.2 * (1 - u) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', at: popAt, dur: wave, size: [wide + 0.9, 0.9 + gs], color: 'accent', color2: 'core', glow: 0.9,
        alpha: (u) => 1 - ease.in(u),
        p: { radius: (u) => 0.25 + 0.7 * ease.outCubic(u), width: (u) => 0.22 * (1 - u) + 0.02, bloom: 0.8 },
      });
    }
    fx.shape(disc, {
      name: 'ring', at: popAt, dur: 0.14 / Math.sqrt(s), pos: [0, 0], size: [(u) => wide * (0.7 + 0.5 * ease.outCubic(u)), (u) => gs * (1.1 + 0.6 * ease.outCubic(u))],
      color: 'primary', color2: 'core', glow: 0.6, alpha: (u) => (flat ? 1 : 0.8 * (1 - ease.in(u))), p: { radius: (u) => (flat ? 0.8 * (1 - ease.in(u)) : 0.8), bloom: 1.2 },
    });

    // The sparks: a ring of them from each gem.
    const spread = fx.p.sparkSpread;
    const sz = fx.p.sparkSize * (pix ? 0.8 : 1);
    const count = (fx.p.sparks * fx.intensity) / (pix ? 1.4 : 1);
    for (let i = 0; i < N; i += 1) {
      const at: [number, number] = [xs[i] ?? 0, 0];
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: popAt, count, emit: 0.03, life: [0.3, 0.5].map((v) => v / s) as [number, number],
        from: { shape: 'ring', r: gs * 0.6, at }, speed: [2.2 * s * spread, 4.8 * s * spread], drag: 3.2 * s, gravity: 4 * s * s,
        size: [0.07 * sz, 0.12 * sz], aspect: [2.2, 4], sizeOver: flat ? keys([0, 1], [0.7, 0.7], [1, 0]) : fade(0, 0.8),
        alphaOver: flat ? undefined : fade(0, 0.5), color: ['core', 'primary', 'secondary'], glow: 1,
      });
      fx.sprites({
        name: 'sparks', sprite: 'flare', at: popAt, count: count / 3, emit: 0.04, life: [0.35, 0.55].map((v) => v / s) as [number, number],
        from: { shape: 'ring', r: gs * 0.5, at }, speed: [1.2 * s * spread, 2.8 * s * spread], drag: 3 * s, gravity: 3 * s * s,
        size: [0.12 * sz, 0.2 * sz], sizeOver: bump(0.25), rot: [0, 1.5], spin: [-4, 4],
        alphaOver: flat ? undefined : fade(0.05, 0.5), color: ['accent', 'accent', 'secondary'], glow: 0.9,
      });
    }

    // Little lights left hanging a moment after the burst.
    fx.sprites({
      name: 'glints', sprite: 'mote', at: popAt + 0.05, count: 6 * k * N / 3, emit: 0.1, life: [0.35, 0.6],
      from: { shape: 'box', w: wide, h: gs * 0.7 }, dir: Math.PI / 2, spread: 1.2, speed: [0.5, 1.4], drag: 2, gravity: -1,
      size: [0.05, 0.09], sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : bump(0.3), color: ['core', 'accent'], glow: 1,
      alphaOver: flat ? undefined : fade(0.1, 0.4),
    });

    fx.light({ name: 'glow', dur: tp + 0.5, pos: [0, 0], color: 'primary', intensity: keys([0, 0.2], [tp / (tp + 0.5), 1], [1, 0]), radius: wide + 2.5 });
    fx.feel({ at: popAt, shake: 0.06 });
    fx.sound('sparkle', { at: 0.04, volume: 0.35 });
    fx.sound('pop', { at: popAt });
    fx.sound('sweep', { at: popAt + 0.05, volume: 0.3, pitch: 1.2 });
  },
});
