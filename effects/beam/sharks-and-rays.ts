import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { breachShark } from '../../shapes/beam-shark.ts';
import { disc, ring } from '../../shapes/basic.ts';

type Param = 'breach' | 'approach' | 'sprayWidth' | 'spray' | 'sharkSize' | 'column' | 'wake' | 'jaws' | 'drift';

/** Units per second squared the spray falls with, before the game's own gravity. */
const FALL = 12;
const HALF_PI = Math.PI / 2;

export default defineEffect({
  id: 'beam.sharks-and-rays',
  title: 'Shark breach',
  category: 'beam',
  use: 'A hidden predator springs from the water: a shark rises under a floating decoy, bursts out in a column of spray with its jaws open and crashes back. Play it at the waterline where the attack happens.',
  find: {
    en: ['shark breach', 'shark attack', 'ambush', 'water column', 'sea monster', 'jaws', 'surprise attack', 'spray fountain', 'breaching shark'],
    zh: ['鲨鱼跃出', '鲨鱼袭击', '水柱', '海怪', '伏击', '水花'],
  },
  events: ['hit.heavy', 'spawn.enemy'],
  timing: 'once',
  duration: 2.2,
  extent: 4.2,
  center: [0, 1.7],
  extentMax: 8,
  params: {
    breach: { default: 3, min: 1.5, max: 4, about: 'How high the shark clears the water, in units.' },
    approach: { default: 0.5, min: 0.25, max: 0.7, about: 'Seconds the dark shape spends rising under the decoy before it breaks the surface.' },
    sprayWidth: { default: 0.8, min: 0.25, max: 1.5, about: 'How wide the fountain of spray opens, as the angle of its cone in radians.' },
    spray: { default: 30, min: 8, max: 60, about: 'How many drops of spray the breach throws up.' },
    sharkSize: { default: 1.3, min: 0.7, max: 1.8, about: 'Size of the shark: 1 is about two units long.' },
    column: { default: 0.9, min: 0.3, max: 1.5, about: 'Width of the column of water the shark pushes up, in units.' },
    wake: { default: 2.6, min: 1.5, max: 4, about: 'How far the ripples spread across the water when it crashes back, in units.' },
    jaws: { default: 0.55, min: 0.2, max: 0.9, about: 'How wide the jaws open at the top of the leap, as a half-angle in radians.' },
    drift: { default: 0.8, min: -2, max: 2, about: 'How far the shark arcs sideways over its leap, in units: negative leans it the other way, 0 for straight up and down.' },
  },
  variants: {
    abyss: {
      about: 'A deep-sea ambush: a huge pale shark from black water, with a tall column and wide jaws.',
      colors: ['#5ad1ff', '#0b2a4d', '#e8f6ff', '#ffffff'], params: { sharkSize: 1.4, breach: 3.8, column: 1.1, jaws: 0.8 },
    },
    toxic: {
      about: 'A toxic-swamp breach: green spray and a sickly shark leaping straight up.',
      colors: ['#a6ff3a', '#2f7a1c', '#e6ff6a', '#f4ffcc'], params: { drift: 0, spray: 44, wake: 3.4 },
    },
    pup: {
      about: 'A small, quick leap: a little shark hopping out of the water with a light spray.',
      scale: 0.6, speed: 1.4, params: { spray: 14, breach: 2 },
    },
    crimson: {
      about: 'A blood-red attack: red water thrown high around a dark shark with its jaws wide.',
      colors: ['#ff4a3d', '#5a0b14', '#ffb0a0', '#fff0ea'], params: { jaws: 0.9, spray: 50, sprayWidth: 1.2 },
    },
    quiet: {
      about: 'Only the shark and its column: no decoy, no shadow and no ripples.',
      parts: { decoy: { off: true }, shadow: { off: true }, ripples: { off: true } },
    },
  },
  source: 'sharks-and-rays/ambush-column',
  build(fx) {
    const q = fx.p;
    const n = fx.intensity;
    const S = q.sharkSize;
    const h = q.breach;
    const A = q.approach;
    // Seconds in the air: a taller leap takes longer, and the shark always lands before the effect ends.
    const T = 0.6 + 0.12 * h;
    const land = A + T;
    const dir = q.drift >= 0 ? 1 : -1;
    const under = -1.05 * S;
    /** The shark's centre at time t: a leap from under the surface, up to `breach` and back to where it came from. */
    const sharkY = (t: number): number => {
      const s = clamp01((t - A) / T);
      return under + (h - under) * 4 * s * (1 - s);
    };
    const sharkX = (t: number): number => q.drift * (clamp01((t - A) / T) - 0.5);
    /** Nose up as it breaks the surface, tipping over at the top and diving head first. */
    const turn = (t: number): number => -dir * Math.PI * ease.smooth(clamp01((t - A - 0.18 * T) / (0.64 * T)));
    const open = (t: number): number => {
      const s = clamp01((t - A) / T);
      return q.jaws * keys([0, 0.1], [0.2, 1], [0.85, 1], [1, 0.3])(s);
    };
    const sprayFast = Math.sqrt(2 * FALL * h * 0.85);

    // The dark shape rising under the decoy: a pool of deep colour on the water that swells and drops away.
    const sh = A + 0.15;
    fx.shape(disc, {
      name: 'shadow', space: 'ground', dur: sh, size: 1.4 * S, color: 'secondary', color2: 'secondary', alpha: 0.85,
      p: { radius: (u) => 0.8 * keys([0, 0.2], [A / sh, 1], [1, 0])(u), hole: -1, bloom: 0 },
    });
    // The decoy bobs on the water until it is pulled under.
    fx.shape(disc, {
      name: 'decoy', dur: A + 0.12, size: (u) => 0.22 * keys([0, 1], [0.8, 1], [1, 0])(u), color: 'accent', color2: 'core',
      pos: (u) => [0.04 * Math.sin(u * 14), 0.1 + 0.07 * Math.sin(u * 20)],
      p: { radius: 0.7, hole: -1, bloom: 0 },
    });
    // The surface bulging as the shark comes up, and the rings when it falls back.
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: 0.05, dur: A, size: 1.2 * S, color: 'primary', color2: 'core', alpha: keys([0, 0], [0.3, 0.9], [1, 0]),
      p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.18, 0.04, ease.outCubic) },
    });
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: A - 0.05, dur: 0.5, size: 1.8 * S, color: 'primary', color2: 'core', alpha: keys([0, 0.9], [1, 0]),
      p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.14, 0.03, ease.outCubic) },
    });
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: land, dur: 0.55, size: q.wake, color: 'primary', color2: 'core', alpha: keys([0, 1], [1, 0]),
      p: { radius: ramp(0.1, 0.96, ease.outCubic), width: ramp(0.2, 0.03, ease.outCubic) },
    });
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: land + 0.08, dur: 0.5, size: q.wake * 0.7, color: 'accent', color2: 'primary', alpha: keys([0, 1], [1, 0]),
      p: { radius: ramp(0.1, 0.96, ease.outCubic), width: ramp(0.18, 0.03, ease.outCubic) },
    });

    // The column of water the shark pushes up, rooted on the surface and as tall as the shark is high.
    const colAt = A - 0.04;
    const colDur = T + 0.12;
    const colH = (u: number): number => Math.max(0, sharkY(colAt + u * colDur) + 0.2 * S);
    fx.ribbon({
      name: 'column', at: colAt, dur: colDur, color: ['core', 'accent', 'secondary'],
      path: (s, u) => [sharkX(colAt + u * colDur) * s * 0.5 + 0.06 * Math.sin(s * 9 + u * 18) * s, s * colH(u)],
      width: (u) => q.column * keys([0, 0.4], [0.15, 1], [0.8, 1], [1, 0.3])(u) * clamp01(colH(u) / 0.4),
      taper: (s) => 0.5 + 0.5 * (1 - s) ** 0.6,
      alpha: keys([0, 1], [0.9, 1], [1, 0]), glow: 0.5,
    });

    // The shark.
    fx.shape(breachShark, {
      name: 'shark', at: A - 0.02, dur: T + 0.2, size: S, color: 'primary', color2: 'accent', color3: 'core', glow: 0.35,
      pos: (u) => {
        const t = A - 0.02 + u * (T + 0.2);
        return [sharkX(t), sharkY(t)];
      },
      rot: (u) => turn(A - 0.02 + u * (T + 0.2)),
      p: {
        open: (u) => open(A - 0.02 + u * (T + 0.2)),
        py: (u) => sharkY(A - 0.02 + u * (T + 0.2)) / S,
        rot: (u) => turn(A - 0.02 + u * (T + 0.2)),
      },
    });

    // The fountain thrown up as it breaks out, and the splash as it crashes down.
    fx.sprites({
      name: 'spray', sprite: 'mote', at: A + 0.02, count: q.spray * n, emit: 0.18, life: [0.6, 1.15],
      from: { shape: 'line', from: [-0.3 * q.column, 0], to: [0.3 * q.column, 0] }, dir: HALF_PI, spread: q.sprayWidth,
      speed: [0.8 * sprayFast, 1.5 * sprayFast], drag: 0.25, gravity: FALL, size: [0.07, 0.14], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      color: ['core', 'primary', 'accent', 'accent'], glow: 0.4,
    });
    fx.sprites({
      name: 'splash', sprite: 'mote', at: land - 0.04, count: 0.7 * q.spray * n, emit: 0.1, life: [0.35, 0.65],
      from: { shape: 'line', from: [-0.5 * S, 0], to: [0.5 * S, 0] }, dir: HALF_PI, spread: 2.4,
      speed: [2.5, 6.5], drag: 0.8, gravity: FALL, size: [0.08, 0.16], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
      color: ['core', 'primary', 'secondary', 'accent'], glow: 0.4,
    });

    fx.feel({ at: land, shake: 0.3 });
    fx.sound('rise', { at: A - 0.1 });
    fx.sound('whoosh', { at: A });
    fx.sound('heavy', { at: land });
  },
});
