import { bump, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { sunburstBeam, sunburstCloth, sunburstEmblem, sunburstRays } from '../../shapes/ambient-sunburst.ts';

type Param = 'rayCount' | 'sweepSpeed' | 'reveal' | 'beamWidth' | 'twist' | 'bands' | 'rayLength' | 'glints' | 'hold';

/** Radius of the emblem in units at reveal 1. */
const BASE = 1.2;
/** The quad is this many times the emblem's radius, so the rays that stand out from its rim have room. */
const ROOM = 1.8;
/** Seconds the cloth takes to appear (it swells in), before the beam sets off. */
const POP = 0.14;
/** Seconds a blade takes to peel away once the beam has reached it. */
const OPEN = 0.5;
/** Seconds the emblem takes to draw in at the end. */
const CLOSE = 0.4;
/** Seconds the beam takes to turn once round at sweepSpeed 1. */
const SWEEP = 0.7;

/**
 * Whole timeline from the parameters. The beam turns once round clockwise from the top; each blade of the cloth peels
 * off as the beam reaches it, over OPEN seconds; the emblem then holds and draws in.
 */
function timeline(fx: Fx<Param>): { sweep: number; peel: number; opened: number; close: number; end: number } {
  const sweep = SWEEP / fx.p.sweepSpeed;
  const opened = POP + sweep + OPEN;
  const close = opened + fx.p.hold;
  return { sweep, peel: OPEN / sweep, opened, close, end: close + CLOSE };
}

function unveil(fx: Fx<Param>, calm: boolean): void {
  const R = BASE * fx.p.reveal;
  const rayCount = 2 * Math.round(fx.p.rayCount / 2);
  const t = timeline(fx);
  const n = fx.intensity;
  const quad = ROOM * R;
  const rim = 1 / ROOM;
  const chunk = fx.look.chunk;
  const twist = calm ? 0 : fx.p.twist;
  const stagger = calm ? 0 : 1;
  const peel = calm ? OPEN / t.sweep : t.peel;
  // Where the beam stands, in turns, at the layer age `age` seconds, for a layer that began at `at`.
  const turnAt = (age: number, at: number): number => (at + age - POP) / t.sweep;

  // The cloth swells in, and the emblem under it with it, so no gold shows round the cloth's edge. At the end the
  // emblem draws in whole, solid, rather than fading: a fade is a ghost in the flat themes.
  const swell = (age: number): number => {
    if (age < POP) return 0.88 + 0.12 * ease.outCubic(age / POP);
    if (age < t.close) return 1;
    return Math.max(0, 1 - ease.in(Math.min(1, (age - t.close) / CLOSE)));
  };

  fx.shape(sunburstEmblem, {
    name: 'emblem', dur: t.end, size: (u) => quad * swell(u * t.end), color: 'gold', color2: 'secondary', color3: 'accent', glow: 0.5,
    p: { radius: rim, rays: rayCount, bands: Math.round(fx.p.bands) },
  });

  fx.shape(sunburstCloth, {
    name: 'cloth', dur: t.opened, size: (u) => quad * swell(u * t.opened), color: 'gold', color2: 'secondary', color3: 'accent', glow: 0.2,
    p: {
      radius: rim, rays: rayCount, sweep: (u) => turnAt(u * t.opened, 0), peel, spin: twist, stagger,
      trim: 0.008 * chunk + 0.22 * fx.look.outline,
    },
  });

  if (!calm) {
    // One beam sweeps the whole circle once, clockwise, from the top. It narrows to nothing at the end of its turn.
    fx.shape(sunburstBeam, {
      name: 'beam', at: POP, dur: t.sweep, size: quad, color: 'core', color2: 'gold', color3: 'accent', glow: 1,
      p: {
        turn: (u) => u, len: rim * 1.12, fan: keys([0, 1], [0.9, 1], [1, 0]),
        width: (u) => 0.075 * fx.p.beamWidth * Math.sqrt(chunk) * (u > 0.94 ? Math.max(0, (1 - u) / 0.06) : 1),
      },
    });

    // The rays stand out from the rim as each blade peels away, turning with it, and draw in as the emblem does.
    fx.shape(sunburstRays, {
      name: 'rays', dur: t.end, size: (u) => quad * swell(u * t.end), color: 'gold', color2: 'core', color3: 'accent', glow: 0.8,
      p: {
        radius: rim, rays: rayCount, sweep: (u) => turnAt(u * t.end, 0), peel, spin: twist, stagger,
        len: 0.29 * fx.p.rayLength, width: 0.03 * Math.sqrt(chunk) * (1 + 0.8 * fx.look.edge),
        grow: (u) => {
          const age = u * t.end;
          return age < t.close ? 1 : Math.max(0, 1 - ease.in(Math.min(1, (age - t.close) / (CLOSE * 0.7))));
        },
      },
    });
  }

  // Glints thrown off the rim as the last blades open.
  fx.sprites({
    name: 'glints', sprite: 'flare', at: calm ? POP : POP + t.sweep * 0.45, count: fx.p.glints * n, emit: calm ? 0.3 : t.sweep * 0.55 + OPEN,
    life: [0.45, 0.8], from: { shape: 'ring', r: R * 0.98 }, speed: [0.3, 0.9], gravity: -0.6, drag: 1.2,
    size: [0.09, 0.17], sizeOver: bump(0.35), color: ['core', 'gold', 'accent'], glow: 1,
  });

  fx.light({
    name: 'light', at: POP + t.sweep * 0.3, dur: t.end - POP - t.sweep * 0.3, color: 'gold', radius: 3.2 * R + 1,
    intensity: keys([0, 0], [0.3, 0.9], [0.6, 1], [1, 0]),
  });

  fx.sound('sweep', { at: POP });
  fx.sound('rise', { at: POP + t.sweep * 0.5, volume: 0.5 });
  fx.sound('sparkle', { at: t.opened - 0.15 });
}

export default defineEffect({
  id: 'ambient.art-deco',
  title: 'Art Deco Glamour',
  category: 'ambient',
  use: 'A treasure, a title, an achievement or a new level is unveiled: play it where the emblem should appear. A dark cloth sits over a gold medallion until a beam sweeps round and each blade peels away, then rays fan out.',
  find: {
    en: ['art deco', 'sunburst', 'unveil', 'reveal', 'gold medallion', 'emblem reveal', 'glamour', 'achievement unlock', 'crest reveal'],
    zh: ['装饰艺术', '日冕', '揭幕', '徽章揭示', '金色徽章', '成就解锁'],
  },
  events: ['chest.open', 'achievement', 'levelup'],
  timing: 'once',
  duration: 2.5,
  extent: 2.2,
  extentMax: 3.5,
  params: {
    rayCount: { default: 12, min: 6, max: 24, about: 'Blades of cloth, sunray stripes and rays standing round the emblem. Rounded to an even number.' },
    sweepSpeed: { default: 1, min: 0.7, max: 2, about: 'How fast the beam turns once round: 2 is twice as fast, 0.7 a slow, solemn sweep.' },
    reveal: { default: 1, min: 0.5, max: 1.6, about: 'Radius of the emblem, as a share of the usual 1.2 units.' },
    beamWidth: { default: 1, min: 0.4, max: 2.5, about: 'Width of the sweeping beam, as a share of the usual width.' },
    twist: { default: 1, min: 0, max: 2, about: 'How far each blade (and its ray) turns, in blade widths, as it peels away; 0 peels them straight out.' },
    bands: { default: 3, min: 1, max: 4, about: 'Concentric stepped lines on the medallion. Rounded to a whole number.' },
    rayLength: { default: 1, min: 0.4, max: 1.4, about: 'How far the rays stand out from the rim, as a share of the usual length.' },
    glints: { default: 18, min: 0, max: 40, about: 'Glints thrown off the rim as the cloth opens; 0 for none.' },
    hold: { default: 0.3, min: 0, max: 0.45, about: 'Seconds the unveiled emblem holds before it draws in.' },
  },
  variants: {
    midnight: {
      about: 'A cool silver and midnight-blue medallion with sixteen fine rays and four stepped lines.',
      colors: ['#b9d4ff', '#1d2f78', '#e6f1ff', '#ffffff'], params: { rayCount: 16, bands: 4, beamWidth: 0.6 },
    },
    ruby: {
      about: 'A ruby and gold crest: a broad beam, blades that spin a long way round as they open.',
      colors: ['#ffc65a', '#a3122f', '#ff4d6a', '#fff2cc'], params: { twist: 2, beamWidth: 1.8, bands: 2 },
    },
    grand: {
      about: 'A grand, slow unveiling: a large emblem, a solemn sweep, long rays and a shower of glints.',
      params: { reveal: 1.5, sweepSpeed: 0.7, rayLength: 1.4, glints: 40, hold: 0.45, rayCount: 20 },
    },
    quick: {
      about: 'A quick flash of an unveil with a short hold, for a notice that should not linger.',
      params: { sweepSpeed: 2, hold: 0.05, twist: 0.4, rayCount: 8 }, speed: 1.2,
    },
    quiet: {
      about: 'A quiet reveal: no rays and no glints, only the cloth drawn away from the medallion.',
      params: { glints: 0, twist: 0 }, parts: { rays: { off: true } },
    },
  },
  source: 'art-deco/sunburst-unveil',
  build(fx) {
    unveil(fx, false);
  },
  // Reduced motion: no beam and no rays; every blade opens at once, without turning.
  reduced(fx) {
    unveil(fx, true);
  },
});
