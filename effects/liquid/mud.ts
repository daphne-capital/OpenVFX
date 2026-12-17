import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { liquidCrown } from '../../shapes/liquid-crown.ts';

type Params =
  | 'dropHeight' | 'clodSize' | 'crownWidth' | 'crownHeight' | 'points' | 'spray' | 'beadSize' | 'ripples' | 'rippleReach';

/** Seconds the clod takes to fall `drop` units: it speeds up as it falls, so a long drop is faster at the end. */
const fallTime = (drop: number): number => 0.14 + 0.12 * Math.sqrt(drop);
/** Gravity the beads fall under, units per second squared. */
const G = 9;

function make(fx: Fx<Params>, calm: boolean): void {
  const { dropHeight, clodSize, crownWidth, crownHeight, points, spray, beadSize, ripples, rippleReach } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const tf = fallTime(dropHeight);
  const R = crownWidth;
  const H = crownHeight;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;

  // ---- the puddle the clod lands in: a flat pool on the ground that dents as the clod hits and settles.
  const gone = (u: number): number => 1 - ease.in(clamp01((u - 0.72) / 0.28));
  fx.shape(disc, {
    name: 'puddle', space: 'ground', size: (u) => R * 1.45 * (1 + 0.05 * Math.sin(u * 14) * (1 - u) * (u > 0.2 ? 1 : 0)) * gone(u),
    color: 'secondary', color2: 'secondary', alpha: keys([0, 0], [0.04, 0.85], [0.85, 0.85], [1, 0]), glow: 0,
    p: { radius: 0.72, hole: -1, bloom: 0 },
  });

  // ---- the clod falls from above, stretching, and flattens as it meets the surface.
  const sq = (u: number): number => clamp01((u - 0.82) / 0.18);
  fx.shape(disc, {
    name: 'clod', loop: false, dur: tf, pos: (u) => [0, dropHeight * (1 - ease.in(u)) + clodSize * 0.3 * sq(u)],
    size: [(u) => clodSize * (0.92 + 0.5 * ease.in(sq(u))), (u) => clodSize * (1.08 - 0.6 * ease.in(sq(u)))],
    rot: 0, color: 'primary', color2: 'core', alpha: 1, glow: 0.2, p: { radius: 0.8, hole: -1, bloom: 0.3 },
  });

  // ---- the crown: a thin wall that is thrown up, flares and its rim fills with points, then slumps back.
  const Q = Math.max(R * 1.6, H * 2.6, 1.4);
  const CROWN = 0.78;
  const peak = 0.3;
  const rise = (u: number): number => (u < peak ? ease.outCubic(u / peak) : 1 - ease.in((u - peak) / (1 - peak)));
  const wide = (u: number): number => 0.6 + 0.45 * ease.outCubic(clamp01(u / 0.5));
  fx.shape(liquidCrown, {
    name: 'crown', at: tf, loop: false, dur: CROWN, pos: [0, Q * 0.6], size: Q, color: 'primary', color2: 'core', color3: 'accent',
    alpha: 1, glow: 0.1,
    p: {
      lift: Q * 0.6, w0: (u) => R * 0.45 * (1 - 0.25 * (1 - rise(u))), w1: (u) => R * wide(u), h: (u) => H * rise(u), tilt: 0.28,
      points, tall: (u) => H * 0.3 * Math.max(0, rise(u) - 0.15) * ease.outCubic(clamp01(u / 0.4)), shift: (u) => u * 0.8,
    },
  });

  // ---- the rim breaks into beads that arc out and fall back (gravity is the game's), and flecks of clod.
  const bead = beadSize * Math.sqrt(R) * (calm ? 0.9 : 1);
  fx.sprites({
    name: 'beads', at: tf + CROWN * peak * 0.8, loop: false, sprite: 'mote', count: spray * k, life: [0.5, 0.85],
    from: { shape: 'line', from: [-R * 0.9, H * 0.9], to: [R * 0.9, H * 0.9] }, dir: Math.PI / 2, spread: 2,
    speed: [1.6, 4.2], gravity: G, drag: 0.4, size: [0.06 * bead, 0.12 * bead], sizeOver: fall(0.25), color: ['primary', 'accent', 'secondary', 'core'], glow: 0.2,
    ...(flat ? {} : { alphaOver: fall(0.6) }),
  });
  fx.sprites({
    name: 'flecks', at: tf, loop: false, sprite: 'shard', count: spray * 0.4 * k, life: [0.3, 0.55],
    from: { shape: 'line', from: [-R * 0.5, 0.05], to: [R * 0.5, 0.05] }, dir: Math.PI / 2, spread: 2.2, speed: [1.5, 3.8],
    gravity: G, drag: 0.5, size: [0.05, 0.1], aspect: [1, 1.8], rot: [0, 6.28], spin: calm ? 0 : [-8, 8], sizeOver: fall(0.3),
    color: ['accent', 'secondary'], glow: 0.1,
  });

  // ---- rings run out across the surface, one after another, as the beads fall back.
  const n = Math.max(1, Math.round(ripples));
  const reach = R * rippleReach * 1.3;
  for (let i = 0; i < n; i += 1) {
    const dur = 0.55 + 0.05 * i;
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: tf + 0.06 + i * 0.13, loop: false, dur, size: reach * 1.15, color: 'accent', color2: 'core',
      alpha: fall(0.2, ease.out), glow: 0.3,
      p: { radius: (u) => (R * 0.55 + (reach - R * 0.55) * ease.outCubic(u)) / (reach * 1.15), width: (u) => (0.1 + 0.02 * chunk) * (1 - ease.out(u) * 0.8), bloom: 0.3 },
    });
  }

  fx.sound('heavy', { at: tf, volume: 0.6 });
  if (!calm) fx.feel({ at: tf, shake: 0.05 });
}

export default defineEffect({
  id: 'liquid.mud',
  title: 'Mud clod splash',
  category: 'liquid',
  kind: 'liquid',
  objects: [],
  use: 'A clod of mud or thick liquid drops onto a puddle: it lifts a thin crown that breaks into beads, and rings run out across the surface. Play it at the puddle.',
  find: {
    en: ['mud splash', 'clod', 'puddle', 'crown splash', 'thick liquid drop', 'swamp', 'splat', 'mud drop'],
    zh: ['泥巴溅射', '泥块', '水坑', '皇冠水花', '泥浆', '沼泽'],
  },
  events: ['water.splash', 'item.drop'],
  timing: 'once',
  duration: 1.5,
  extent: 3,
  center: [0, 1.2],
  extentMax: 5.8,
  elemental: true,
  params: {
    dropHeight: { default: 2.2, min: 0.8, max: 4, about: 'How high above the surface the clod starts, in units: a higher drop falls longer and lands harder.' },
    clodSize: { default: 0.5, min: 0.25, max: 0.9, about: 'Radius of the clod in units.' },
    crownWidth: { default: 1, min: 0.5, max: 1.6, about: 'Radius of the crown at its rim, in units; the puddle and the rings scale with it.' },
    crownHeight: { default: 0.9, min: 0.4, max: 1.6, about: 'How high the thin wall of the crown is thrown, in units.' },
    points: { default: 8, min: 4, max: 14, about: 'Number of points along the crown\'s rim; rounded to a whole number of points.' },
    spray: { default: 16, min: 0, max: 40, about: 'Beads that break off the rim and fall back; 0 for none. A third as many flecks of clod fly from the base.' },
    beadSize: { default: 1, min: 0.5, max: 2, about: 'Size of the beads: 0.5 fine droplets, 2 fat blobs.' },
    ripples: { default: 3, min: 1, max: 4, about: 'Rings that run out over the surface, one after another. Rounded to a whole number.' },
    rippleReach: { default: 1.4, min: 0.8, max: 1.9, about: 'How far the rings travel, as a multiple of the crown\'s width.' },
  },
  variants: {
    peat: {
      about: 'Dark peat-brown mud, for a swamp or a bog.',
      colors: ['#6b4a2b', '#3b2614', '#a37a4b', '#e8d3a8'],
    },
    gloop: {
      about: 'A fat, slow lump of green sludge that throws a tall crown and few big beads.',
      colors: ['#7dc23a', '#3a6b1c', '#c8f070'], params: { clodSize: 0.8, crownHeight: 1.4, spray: 8, beadSize: 1.8 }, speed: 0.8,
    },
    pebble: {
      about: 'A small quick drop: a low crown, fine droplets and a single ring.',
      params: { clodSize: 0.3, dropHeight: 1.2, crownWidth: 0.6, crownHeight: 0.5, spray: 12, beadSize: 0.6, ripples: 1 },
    },
    boulder: {
      about: 'A huge drop that heaves a wide spiky crown and a storm of beads with many rings.',
      params: { dropHeight: 3.6, clodSize: 0.9, crownWidth: 1.5, crownHeight: 1.5, points: 12, spray: 34, ripples: 4 }, shake: 2,
    },
    clean: {
      about: 'Only the crown and the clod: no beads, flecks or rings, for a quiet splash.',
      parts: { beads: { off: true }, flecks: { off: true }, ripples: { off: true } },
    },
    rainDrying: {
      about: 'A muddy raindrop splashes into gritty brown spatter, drying rings and a shrinking mud puddle.',
      colors: ['#946b42', '#5c3e24', '#c9a271', '#e8d1ae'],
      glow: 0,
      params: { dropHeight: 2.6, clodSize: 0.3, crownWidth: 0.85, crownHeight: 0.62, points: 12, spray: 38, beadSize: 0.9, ripples: 2, rippleReach: 1.45 },
      parts: {
        clod: { stretch: [0.42, 1.85] },
        flecks: { size: 1.5 },
        ripples: { colors: ['#b89162', '#7a5836', '#d6b68a', '#edd8b9'] },
      },
    },
  },
  source: 'mud/clod-crown',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
