import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';
import { branching } from '../../shapes/ambient-multiverse.ts';

type Param = 'height' | 'forks' | 'depth' | 'spread' | 'jag' | 'width' | 'lean' | 'afterglow' | 'embers' | 'sparks';

/** Seconds the whole play lasts; the tree's curves below are written in seconds and divided by this. */
const DUR = 2.4;
const s = (sec: number): number => sec / DUR;
/** The moment the leader reaches the plain and the whole tree flares. */
const HIT = 0.34;

/**
 * A bolt that hits the plain and splits at every node into thin forks. `calm` is the reduced-motion version: the
 * tree is drawn whole and held, with no leader, no flash and no sparks.
 */
function bolt(fx: Fx<Param>, calm: boolean): void {
  const H = fx.p.height;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const forks = Math.round(fx.p.forks);
  const depth = Math.round(fx.p.depth);
  const AG = fx.p.afterglow;
  const chunk = fx.look.chunk;
  // The forks dim from the end of the flare until only the route is left; the route holds a beat, then goes out.
  const dimEnd = 0.4 + 0.9 * AG;
  const width = fx.p.width * Math.sqrt(chunk);
  // The quad is wide enough for the widest fan of forks, and as tall as the bolt plus room for its glow.
  const reach = H * (0.25 + 0.5 * fx.p.spread) + Math.abs(fx.p.lean) + 0.6;
  const hw = reach;
  const hh = H / 2 + 0.75;
  const mid = H / 2 - 0.05;
  // Where the forks land along the plain.
  const wide = H * (0.2 + 0.45 * fx.p.spread);

  const alpha = calm
    ? keys([0, 0], [s(0.12), 1], [s(dimEnd + 0.12), 1], [s(dimEnd + 0.42), 0], [1, 0])
    : keys([0, 1], [s(dimEnd + 0.12), 1], [s(dimEnd + 0.42), 0], [1, 0]);
  const dim = calm
    ? keys([0, 1], [s(0.3), 1], [s(dimEnd), 0], [1, 0])
    : keys([0, 1], [s(HIT + 0.04), 1], [s(dimEnd), 0], [1, 0]);
  const light = calm
    ? keys([0, 0.8], [1, 0.8])
    : keys([0, 0.5], [s(HIT), 0.5], [s(HIT + 0.02), 1.35], [s(HIT + 0.3), 0.95], [s(dimEnd), 0.6], [1, 0.5]);

  fx.shape(branching, {
    name: 'tree', dur: DUR, pos: [0, mid], size: [hw, hh], color: 'core', color2: 'primary', color3: 'accent', alpha, glow: 0.9,
    p: {
      hw, hh, mid, len: H, width, jag: fx.p.jag + 0.15 * fx.look.jitter, lean: fx.p.lean, spread: fx.p.spread, forks, depth,
      grow: calm ? 1 : keys([0, 0], [s(HIT), 1], [1, 1]), fade: dim, halo: 0.45, glow: light,
    },
  });

  // One brief flash as the leader lands, left out over a light backdrop where it would only darken the screen.
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, { name: 'flash', at: HIT, dur: 0.09, flash: true, color: 'core', alpha: keys([0, 0.3], [0.3, 0.18], [1, 0]) });
  }

  // Where the route lands: a star and a ring that runs out along the plain.
  if (!calm) {
    fx.shape(burst, {
      name: 'strike', at: HIT, dur: 0.16, pos: [0, 0.05], size: ramp(0.6 * k, 1.3 * k, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: fx.recoloured('strike') ? 'primary' : 'core', alpha: fall(0.4), glow: 0.9,
      p: { spikes: 7, sharp: 2.2, inner: ramp(0.35, 0.15), jitter: 0.6 },
    });
  }
  fx.shape(ring, {
    name: 'strike', space: 'ground', at: HIT, dur: 0.5, size: (0.9 + 0.35 * wide) * k, color: 'secondary', color2: 'core',
    alpha: fx.look.solid > 0 ? 1 : fall(0.2, ease.out), glow: 0.8,
    p: {
      radius: ramp(0.1, 0.95, ease.outCubic),
      width: fx.look.solid > 0 ? keys([0, 0.14], [0.6, 0.055], [0.8, 0], [1, 0]) : ramp(0.13, 0, ease.out),
    },
  });

  // The plain where the forks land glows, then lets go as the forks go out.
  const pool = keys([0, 0.9], [0.35, 0.6], [1, 0]);
  const spanSec = dimEnd + 0.3 - HIT;
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'plain', space: 'ground', at: HIT, dur: spanSec, size: (0.8 + 0.7 * wide) * k, color: 'secondary', color2: 'primary', alpha: pool, glow: 1, p: { power: 1.5 },
    });
  } else {
    fx.shape(ring, {
      name: 'plain', space: 'ground', at: HIT, dur: spanSec, size: (0.55 + 0.55 * wide) * k, color: 'secondary', color2: 'primary',
      alpha: 1, glow: 0.6,
      p: { radius: ramp(0.5, 0.92, ease.outCubic), width: keys([0, 0.09], [0.4, 0.06], [0.7, 0.04], [0.78, 0], [1, 0]) },
    });
  }

  // Sparks thrown up where the route lands.
  fx.sprites({
    name: 'sparks', sprite: 'spark', at: HIT, count: fx.p.sparks * n * (calm ? 0 : 1), emit: 0.03, life: [0.18, 0.45], dir: Math.PI / 2, spread: 2.8,
    speed: [3, 7.5], drag: 3.5, gravity: 14, size: [0.05, 0.085], aspect: [3, 5], sizeOver: fall(0.3), color: ['core', 'secondary', 'primary'], glow: 1,
  });

  // Embers left drifting over the plain where the forks landed.
  const emberMax = Math.min(0.55 + 0.72 * AG, DUR - HIT - 0.28);
  fx.sprites({
    name: 'embers', sprite: 'mote', at: HIT + 0.04, count: fx.p.embers * n, emit: 0.15, life: [0.45, emberMax],
    from: { shape: 'box', w: 2 * wide, h: 0.25, at: [0, 0.1] }, dir: Math.PI / 2, spread: 0.7, speed: [0.3, 1.2], drag: 1.5, gravity: -0.4,
    size: [0.08, 0.14], sizeOver: keys([0, 0.4], [0.2, 1], [0.75, 0.8], [1, 0]), color: ['secondary', 'accent', 'core'], glow: 1,
  });

  fx.light({ name: 'light', dur: DUR, color: 'primary', intensity: (u) => 2.6 * light(u) * alpha(u), radius: 4 + 0.6 * H, pos: [0, 1.2] });
  fx.feel({ at: HIT, shake: calm ? 0 : 0.25, hitstop: calm ? 0 : 40 });
  fx.sound('zap');
  fx.sound('thunder', { at: HIT + 0.05, volume: 0.8 });
}

export default defineEffect({
  id: 'ambient.multiverse',
  title: 'Branching lightning',
  category: 'ambient',
  kind: 'branch',
  objects: [],
  use: 'A bolt hits the ground and splits into thin forks that glow, then dim until one route stays lit: a storm, a fork in the road, a choice made between worlds. Play it where the main route lands.',
  find: {
    en: ['branching lightning', 'forked lightning', 'multiverse', 'parallel selves', 'lightning tree', 'fork', 'split paths', 'branching paths', 'chain lightning'],
    zh: ['分叉闪电', '树状闪电', '多重宇宙', '平行世界', '分支', '叉状闪电'],
  },
  events: ['strike.lightning', 'spell.lightning', 'weather.thunder'],
  timing: 'once',
  duration: DUR,
  extent: 4.4,
  extentMax: 9.4,
  center: [0, 2.4],
  params: {
    height: { default: 5, min: 3, max: 8, about: 'How far above the landing point the bolt starts, in units.' },
    forks: { default: 1, min: 1, max: 2, about: 'Side forks leaving every node besides the route itself: 1 splits in two, 2 in three. Rounded to a whole number.' },
    depth: { default: 3, min: 1, max: 3, about: 'How many times the bolt splits on its way down. Rounded to a whole number.' },
    spread: { default: 0.7, min: 0.3, max: 1.2, about: 'How wide the forks fan out, from steep and close to nearly flat.' },
    jag: { default: 0.35, min: 0.1, max: 0.8, about: 'How jagged each limb is: 0.1 nearly straight, 0.8 a wild zigzag.' },
    width: { default: 0.075, min: 0.04, max: 0.16, about: 'Thickness of the route in units; the forks are thinner.' },
    lean: { default: 0, min: -2, max: 2, about: 'Where the top of the bolt sits sideways of the landing point, in units; negative leans left.' },
    afterglow: { default: 1, min: 0.3, max: 1.6, about: 'How long the forks stay lit before only the brightest route is left: 0.3 gone in a flash, 1.6 a slow fade.' },
    embers: { default: 10, min: 0, max: 24, about: 'Glowing motes left drifting over the plain where the forks landed; 0 for none.' },
    sparks: { default: 12, min: 0, max: 36, about: 'Sparks thrown up where the route lands; 0 for none.' },
  },
  variants: {
    storm: {
      about: 'A violent storm: every fork on every node, wide and jagged, in cold blue-white, gone quickly.',
      colors: ['#7fb6ff', '#3a63ff', '#b2f0ff', '#ffffff'], params: { forks: 2, depth: 3, jag: 0.65, spread: 1.0, afterglow: 0.45, sparks: 24 },
    },
    ember: {
      about: 'A slow burn: orange forks that hang glowing for a long time over a plain of drifting embers.',
      colors: ['#ff7a1a', '#c8261a', '#ffd36b', '#fff2c8'], params: { afterglow: 1.6, embers: 24, jag: 0.25, width: 0.1 },
    },
    thread: {
      about: 'A single thin thread that splits once: a fine, nearly straight bolt for a quiet moment.',
      params: { depth: 1, forks: 1, width: 0.045, jag: 0.15, spread: 0.5, sparks: 4, embers: 4 }, shake: 0, hitstop: 0,
    },
    grand: {
      about: 'A tall, thick bolt that fans into a broad crown of golden forks over a wide plain.',
      colors: ['#ffc83a', '#ff8a2a', '#fff0a8', '#ffffff'], params: { height: 7.5, spread: 1.1, width: 0.13, afterglow: 1.3 }, scale: 0.8,
    },
  },
  build(fx) {
    bolt(fx, false);
  },
  reduced(fx) {
    bolt(fx, true);
  },
});
