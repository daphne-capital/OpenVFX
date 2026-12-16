import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { marbleTile, petalInlay } from '../../shapes/ambient-mughal.ts';

/** The whole play, in seconds: the petal is lowered, slides home at FIT, then the seam glints and the tile clears. */
const DURATION = 2.6;
/** The moment the petal sinks flush. */
const FIT = 1.1;
/** Seconds the end of the play takes to clear. */
const CLEAR = 0.38;
/** Margin before DURATION so stepped themes end completely empty with no ghost or pop. */
const END = DURATION - 0.1;
/** The petal's slight turn on the tile, in radians. */
const TURN = 0.35;

type ParamKey = 'petal' | 'seam' | 'depth' | 'polish' | 'slide' | 'tilt' | 'dust' | 'glints';

/** A curve written in the effect's own seconds, for a layer that starts at 0 and runs for DURATION. */
const secs = <T>(f: (s: number) => T) => (u: number): T => f(u * DURATION);

const buildInlay = (fx: Fx<ParamKey>, calm: boolean) => {
  const P = fx.p.petal;
  const depth = fx.p.depth;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // The quad of the tile; the petal and its hollow share a smaller one.
  const Q = P * 1.7;
  const half = P * 1.05;
  const LOWER = 0.8;
  const SLIDE = FIT - 0.25;
  const seam = 0.032 * fx.p.seam * (flat ? chunk : 1);
  const slideAmt = calm ? fx.p.slide * 0.25 : fx.p.slide;
  const tiltAmt = calm ? fx.p.tilt * 0.25 : fx.p.tilt;
  const liftAmt = calm ? depth * 0.45 : depth;

  // The petal's height above the tile (1 high up, 0 flush), the share of its slide left, and its turn.
  const height = (s: number): number => 1 - ease.outCubic(clamp01((s - 0.1) / (LOWER - 0.1)));
  const left = (s: number): number => (1 - ease.outCubic(clamp01((s - SLIDE) / (FIT - SLIDE)))) * slideAmt;
  const turn = (s: number): number => tiltAmt * (1 - ease.outCubic(clamp01((s - 0.1) / (FIT - 0.1))));

  // Clear before END: soft themes fade smoothly, flat themes shrink cleanly to zero with no semi-transparent ghost.
  const exit = (s: number): number => 1 - ease.in(clamp01((s - (END - CLEAR)) / CLEAR));
  const shapeAlpha = flat
    ? secs((s) => (s < END ? 1 : 0))
    : keys([0, 1], [(END - CLEAR) / DURATION, 1], [END / DURATION, 0], [1, 0]);
  const shapeScale = (s: number): number => (flat ? exit(s) : 1);
  const intro = (s: number): number => 0.9 + 0.1 * ease.out(clamp01(s / 0.18));

  const tileRecoloured = fx.recoloured('tile', true);
  const seamRecoloured = fx.recoloured('seam', true);

  // ---- the white marble tile
  fx.shape(marbleTile, {
    name: 'tile', dur: DURATION, size: secs((s) => Q * 1.12 * intro(s) * shapeScale(s)),
    color: tileRecoloured ? 'primary' : 'core', color2: 'secondary', color3: tileRecoloured ? 'core' : 'accent',
    glow: 0, alpha: shapeAlpha,
    p: { veins: 1, round: 0.14 },
  });

  // ---- the hollow cut into it
  fx.shape(petalInlay, {
    name: 'hollow', dur: DURATION, size: secs((s) => half * intro(s) * shapeScale(s)), rot: TURN,
    color: 'secondary', glow: 0, alpha: shapeAlpha,
    p: { mode: 0, grow: seam },
  });

  // ---- the shadow the petal casts while it is held up
  const shadowEnd = FIT - 0.02;
  fx.shape(petalInlay, {
    name: 'shadow', dur: shadowEnd,
    size: (u) => {
      const s = u * shadowEnd;
      const shrink = flat ? (1 - ease.inCubic(clamp01((s - (shadowEnd - 0.2)) / 0.2))) : 1;
      return half * (1 + 0.36 * liftAmt * height(s)) * 0.96 * shrink;
    },
    rot: (u) => TURN + turn(u * shadowEnd),
    color: 'dark', glow: 0,
    pos: (u) => {
      const s = u * shadowEnd;
      return [-left(s) * 1.45 * P + 0.16 * liftAmt * height(s) * P, -0.18 * liftAmt * height(s) * P - 0.05 * P];
    },
    alpha: flat ? 1 : (u) => 0.65 * clamp01(1 - (u * shadowEnd - (shadowEnd - 0.18)) / 0.18),
    p: { mode: 3 },
  });

  // ---- the carved stone petal, lowered beside its hollow and slid in
  fx.shape(petalInlay, {
    name: 'petal', dur: DURATION,
    size: secs((s) => half * (1 + 0.38 * liftAmt * height(s)) * intro(s) * shapeScale(s)),
    rot: secs((s) => TURN + turn(s)),
    pos: secs((s): Vec2 => [-left(s) * 1.45 * P, 0.72 * liftAmt * height(s) * P]),
    color: 'primary', color2: 'accent', color3: 'core', glow: 0, alpha: shapeAlpha,
    p: { mode: 1, grain: 3, sweep: secs((s) => clamp01((s - FIT) / fx.p.polish)), flush: secs((s) => (s > FIT ? 1 : 0)) },
  });

  // ---- the hairline seam, with a glint that runs round it once the stone is flush
  const seamDur = END - FIT;
  fx.shape(petalInlay, {
    name: 'seam', at: FIT, dur: seamDur,
    size: (u) => half * (flat ? exit(FIT + u * seamDur) : 1),
    rot: TURN,
    color: seamRecoloured ? 'primary' : 'core', color2: 'accent', glow: 1,
    alpha: flat ? (u) => (u < 0.98 ? 1 : 0) : (u) => exit(FIT + u * seamDur),
    p: {
      mode: 2, grow: seam,
      sweep: (u) => clamp01((u * seamDur) / fx.p.polish),
      lit: (u) => {
        const dt = u * seamDur;
        const up = clamp01(dt / 0.06);
        const hold = 1 - clamp01((dt - fx.p.polish) / 0.35);
        return up * (0.28 + 0.72 * hold);
      },
    },
  });

  // ---- dust puffed up as it seats, and sparkles off the seam as the glint passes
  fx.sprites({
    name: 'dust', sprite: 'puff', at: FIT - 0.03, count: fx.p.dust * n, emit: 0.08, life: [0.42, 0.75],
    from: { shape: 'ring', r: 0.65 * P },
    speed: [0.65 * P, 1.45 * P], drag: 1.8, size: [0.11, 0.21],
    sizeOver: keys([0, 0.45], [0.25, 1], [1, 0]), rot: [0, 6.28],
    color: ['secondary', 'accent', 'primary'], alphaOver: fall(0.35), glow: 0.15,
  });
  fx.sprites({
    name: 'glints', sprite: 'flare', at: FIT, count: fx.p.glints * n, emit: fx.p.polish, life: [0.25, 0.48],
    from: { shape: 'ring', r: 0.62 * P },
    speed: [0.25, 0.95], drag: 1.6, size: [0.09, 0.16], aspect: [1.3, 2.2],
    sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]),
    color: ['core', 'accent', 'primary'], alphaOver: fall(0.45), glow: 1,
  });

  fx.light({ name: 'light', at: FIT - 0.04, dur: fx.p.polish + 0.4, color: 'accent', radius: 2.4 * P + 1, intensity: keys([0, 0], [0.12, 1.3], [1, 0]) });
  fx.sound('whoosh', { at: SLIDE, volume: 0.35 });
  fx.sound('pop', { at: FIT, volume: 0.55 });
  fx.sound('sparkle', { at: FIT + 0.1, volume: 0.7 });
};

export default defineEffect({
  id: 'ambient.mughal',
  title: 'Carved petal fit',
  category: 'ambient',
  kind: 'rim',
  objects: ['tile', 'hollow', 'shadow', 'petal'],
  use: 'A stone petal is lowered into a hollow in white marble and slides into place with a hairline seam, glinting as it sinks flush. Play it where an inlay or a collectible is set into a panel, a lock or a floor.',
  find: {
    en: ['marble inlay', 'stone inlay', 'petal inlay', 'pietra dura', 'jasper', 'fit into place', 'seam glint', 'mughal', 'flower inlay', 'puzzle piece'],
    zh: ['大理石镶嵌', '宝石镶嵌', '花瓣镶嵌', '拼合', '莫卧儿', '接缝闪光', '嵌入'],
  },
  events: ['checkpoint', 'ui.confirm', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  // At petal 1.6, depth 2 and slide 1.2 the raised petal starts beside and above the tile.
  extentMax: 5.6,
  params: {
    petal: { default: 0.9, min: 0.5, max: 1.6, about: 'Size of the petal and its hollow, as the half-length of the petal in units.' },
    seam: { default: 1, min: 0.3, max: 2.5, about: 'Width of the hairline gap between the stone and its hollow, as a share of the usual width.' },
    depth: { default: 1, min: 0.3, max: 2, about: 'How deep the hollow is cut: how high the petal is held, how big it looks coming down and how dark its shadow.' },
    polish: { default: 0.6, min: 0.3, max: 1, about: 'Seconds the glint takes to run once round the seam and the gloss to cross the stone.' },
    slide: { default: 0.5, min: 0, max: 1.2, about: 'How far the petal lands beside its hollow and slides in, in petal lengths; 0 lowers it straight in.' },
    tilt: { default: 0.3, min: 0, max: 0.7, about: 'How far the petal is turned out of line when it is lowered, in radians, straightening as it sinks.' },
    dust: { default: 12, min: 0, max: 30, about: 'Marble dust puffed up when the stone seats; 0 for none.' },
    glints: { default: 14, min: 4, max: 32, about: 'Tiny sparkles that fly off the seam as the glint passes.' },
  },
  variants: {
    jade: {
      about: 'A green jade petal in cool white marble with a bright, quick glint.',
      colors: ['#3fbf7a', '#14694a', '#b8ffd8', '#f2fff8'], params: { polish: 0.4 },
    },
    lapis: {
      about: 'A deep blue lapis petal set in a thick, dark seam with slow, heavy glints.',
      colors: ['#2d4fd8', '#0c1a5e', '#ffd36b', '#e8f0ff'], params: { seam: 2, polish: 0.9, depth: 1.6 },
    },
    tiny: {
      about: 'A small petal set straight in with a hairline seam and hardly any dust, like a jewel on a ring.',
      params: { petal: 0.55, slide: 0, tilt: 0.1, seam: 0.5, dust: 3, glints: 8 }, scale: 0.85,
    },
    grand: {
      about: 'A grand slab: a big petal lowered from a long way up, sliding far in and raising a cloud of dust.',
      params: { petal: 1.4, depth: 2, slide: 1, tilt: 0.55, dust: 26, glints: 28 },
    },
  },
  build(fx) {
    buildInlay(fx, false);
  },
  reduced(fx) {
    buildInlay(fx, true);
  },
});
