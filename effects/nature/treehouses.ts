import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { ladderRopes, ladderRungs, ropeCoil } from '../../shapes/nature-ladder.ts';

type Param = 'drop' | 'spacing' | 'width' | 'unroll' | 'sway' | 'thick' | 'coil' | 'dust' | 'flecks';

/** Seconds from the start to the hatch letting go. */
const RELEASE = 0.1;
/** How far the quad stands above the hatch: room for the coil's plank and the ropes' tie-off. */
const TOP = 0.35;
/** The last share of the duration over which the ladder is hauled back up and the coil and plank dwindle. */
const HAUL_END = 0.88;

/**
 * The ladder. The hatch lets go at RELEASE: the coil on its plank pays out rope, the free end falls faster and faster
 * (rungs snap taut as it passes them), lands in the grass at `land` with a puff of dust and a thud, the slack runs up
 * the ropes as a wave that dies away, and after a hang the ladder is hauled back up into the coil, which then dwindles
 * with its plank. `calm` is the reduced-motion version: the whole ladder hangs at once and fades in and out, still,
 * with the same sounds.
 *
 * Colours. Ropes are `primary` with strands of `secondary` and a highlight of `core`; rungs are `accent`, shaded
 * `secondary` and lit `core`; the coil is `primary` and `secondary` rings on a plank of `accent`; the dust is `accent`
 * and `secondary`, the flecks `core` and `accent`.
 */
function ladder(fx: Fx<Param>, calm: boolean): void {
  const { drop, spacing, width, unroll, sway, coil, dust, flecks } = fx.p;
  const D = fx.duration;
  const gap = width / 2;
  const thick = fx.p.thick * fx.look.chunk;
  const land = RELEASE + unroll * D;
  const haul = land + 0.28 * D;
  const end = HAUL_END * D;
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const t = (u: number): number => u * D;
  /** How far the free end has fallen: faster and faster, like a weight on a rope. */
  const f = (u: number): number => (calm ? drop : drop * ease.in(clamp((t(u) - RELEASE) / (land - RELEASE))));
  /** The end hauled back up: more than `drop` while the ladder hangs. */
  const h = (u: number): number => (calm || t(u) < haul ? drop + 1 : drop * (1 - ease.inOut(clamp((t(u) - haul) / (end - haul)))));
  /** How much of the ladder is out. */
  const out = (u: number): number => Math.min(f(u), h(u));
  /** The plank and the coil arrive with the effect and leave with it, thinning rather than fading. */
  const plank = (u: number): number => Math.min(1, t(u) / 0.12) * Math.min(1, Math.max(0, (D - 0.07 - t(u)) / 0.2));
  const rem = (u: number): number => (calm ? 0 : 1 - out(u) / drop);
  const ink = fx.look.outline > 0 ? 1 : 0;
  // The quad stands from TOP above the hatch to a little under the ladder's foot.
  const halfH = (drop + TOP + 0.55) / 2;
  const cy = TOP - halfH;
  const halfW = gap + 0.9;
  const shared = { f, h, drop, gap, thick, sway: calm ? 0 : sway, land: calm ? 99 : land, top: TOP, ink };
  // Everything is gone well before the end (the ladder is hauled in, the coil and plank dwindle); the alpha only says so.
  const calmAlpha = calm ? fade(0.2, 0.3) : (u: number): number => clamp((1 - u) / 0.05);

  fx.shape(ladderRopes, {
    name: 'ropes', size: [halfW, halfH], pos: [0, cy], color: 'primary', color2: 'secondary', color3: 'core', alpha: calmAlpha,
    p: shared,
  });
  fx.shape(ladderRungs, {
    name: 'rungs', size: [halfW, halfH], pos: [0, cy], color: 'accent', color2: 'secondary', color3: 'core', alpha: calmAlpha,
    p: { ...shared, spacing },
  });
  // The coil's quad covers the plank and the coil at its largest, from just under the hatch to its top.
  const coilTop = 0.12 + 1.6 * coil;
  const coilBottom = -0.2;
  fx.shape(ropeCoil, {
    name: 'coil', size: [gap + 0.7, (coilTop - coilBottom) / 2], pos: [0, (coilTop + coilBottom) / 2],
    color: 'primary', color2: 'secondary', color3: 'accent', alpha: calmAlpha,
    p: { rem, plank, radius: coil, plankW: gap + 0.6, cy: (coilTop + coilBottom) / 2 },
  });

  if (!calm) {
    // The hatch lets go: fibres and splinters shaken loose.
    fx.sprites({
      name: 'flecks', sprite: 'shard', count: flecks * fx.intensity, at: RELEASE, life: [0.4, 0.8],
      from: { shape: 'line', from: [-gap, 0.05], to: [gap, 0.05] }, dir: Math.PI / 2, spread: 2.4, speed: [0.8, 2.4], gravity: 5, drag: 0.6,
      size: [0.05, 0.1], sizeOver: fall(0.3), aspect: [1, 2], color: ['core', 'accent'], alpha: 1, alphaOver: fall(0.5),
    });
    // The foot lands in the grass: a thud ring flat on the ground, and a puff thrown up and let fall.
    const ground = -drop;
    fx.shape(ring, {
      name: 'dust', at: land, dur: 0.32, size: [gap + 0.9, 0.38], pos: [0, ground + 0.03], color: 'secondary', color2: 'accent',
      alpha: fall(0.15, ease.out), glow: 0.3, p: { radius: ramp(0.25, 0.95, ease.outCubic), width: ramp(0.2, 0.03, ease.out), bloom: 0.4 },
    });
    fx.sprites({
      name: 'dust', sprite: 'puff', count: dust * fx.intensity, at: land, life: [0.4, 0.9],
      from: { shape: 'line', from: [-gap - 0.3, ground + 0.05], to: [gap + 0.3, ground + 0.05] }, dir: Math.PI / 2, spread: 2.6,
      speed: [0.6, 2.2], gravity: 3.2, drag: 1.4, size: [0.12, 0.28], sizeOver: keys([0, 0.6], [0.3, 1], [1, 0.2]),
      color: ['accent', 'secondary'], alpha: 1, alphaOver: fall(0.45),
    });
    fx.feel({ at: land, shake: 0.08 });
  }
  fx.sound('whoosh', { at: RELEASE, pitch: 0.9 });
  fx.sound('hit', { at: land, pitch: 0.7 });
  fx.sound('pop', { at: haul, pitch: 1.2 });
}

export default defineEffect({
  id: 'nature.treehouses',
  title: 'Rope ladder',
  category: 'nature',
  kind: 'cord',
  objects: ['ropes', 'rungs', 'coil'],
  use: 'A treehouse hatch lets go of a coiled rope ladder: it unrolls down the trunk, rung by rung, and its end lands in the grass. Place it on the hatch; the ladder hangs straight down from there, then is hauled back up.',
  find: {
    en: ['rope ladder', 'ladder unrolls', 'treehouse ladder', 'drop ladder', 'hatch', 'climb', 'rope'],
    zh: ['绳梯', '树屋', '放下绳梯', '攀爬', '爬梯'],
  },
  events: ['level.start', 'ui.ready'],
  timing: 'once',
  duration: 2,
  extent: 2.5,
  extentMax: 3.2,
  center: [0, -1.6],
  params: {
    drop: { default: 3, min: 2, max: 4.2, about: 'How far the ladder hangs below the hatch, in units: the end lands on the ground that far down.' },
    spacing: { default: 0.55, min: 0.35, max: 1, about: 'Distance between rungs in units: 0.35 is a close ladder, 1 a few widely spaced rungs.' },
    width: { default: 0.9, min: 0.6, max: 1.5, about: 'Distance between the two side ropes in units.' },
    unroll: { default: 0.3, min: 0.15, max: 0.5, about: 'Share of the duration the ladder spends paying out before its end lands: low is a fast spool, high a slow, careful one.' },
    sway: { default: 0.6, min: 0.1, max: 1, about: 'How much the ropes swing, and how big the slack wave is that runs up them when the end lands.' },
    thick: { default: 0.045, min: 0.03, max: 0.09, about: 'Half-thickness of the ropes in units; the rungs are a little thicker.' },
    coil: { default: 0.5, min: 0.3, max: 0.8, about: 'Radius in units of the coil of rope waiting on the plank.' },
    dust: { default: 10, min: 3, max: 24, about: 'Puffs of dust thrown up when the end lands.' },
    flecks: { default: 7, min: 0, max: 18, about: 'Fibres and splinters shaken loose when the hatch lets go: 0 for none.' },
  },
  variants: {
    quick: { about: 'A brisk drop: the ladder spools out fast and is gone again quickly.', speed: 1.5, params: { unroll: 0.18, sway: 0.9 } },
    longLadder: { about: 'A tall ladder with close rungs, for a high platform, unrolling slowly.', params: { drop: 4.2, spacing: 0.38, unroll: 0.45, dust: 16 }, speed: 0.85 },
    rickety: { about: 'A weathered ladder: a few far-apart rungs on thin, swinging ropes in faded browns.', colors: ['#8a6a43', '#4a3724', '#c9b27c'], params: { spacing: 0.9, thick: 0.035, sway: 1, flecks: 16 } },
    sturdy: { about: 'A solid rope ladder of thick ropes, wide and steady, with a heavy landing.', params: { thick: 0.085, width: 1.3, sway: 0.2, dust: 22 }, scale: 1.1 },
    frost: { about: 'An icy ladder: pale blue ropes and rungs that land without any dust.', colors: ['#bfe9ff', '#5a9bd6', '#ffffff'], params: { sway: 0.3 }, parts: { dust: { off: true } } },
    sandDrop: {
      about: 'A coil of hemp rope pays out both ends, kicking up sand as they land.',
      colors: ['#bc8142', '#704526', '#edc47b', '#fff0bc'],
      params: { width: 0.6, thick: 0.075, coil: 0.68, unroll: 0.4, sway: 0.5, dust: 22, flecks: 0 },
      parts: { rungs: { off: true }, dust: { size: 1.55 } },
    },
  },
  source: 'treehouses/rope-ladder-unrolls',
  build(fx) {
    ladder(fx, false);
  },
  // Reduced motion: the whole ladder hangs still, fading in and out.
  reduced(fx) {
    ladder(fx, true);
  },
});
