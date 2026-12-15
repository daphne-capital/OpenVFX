import { bump, clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

/** Seconds the whole quake takes: crack, lift, a hold with dust in the air, then the seam closes. */
const DUR = 1.8;
/** Half the thickness of each slab on either side of the seam, in units, at its widest. */
const SLAB = 0.38;
/** Points the seam's jagged line bends at, along its length. */
const KNOTS = 14;

export default defineEffect({
  id: 'arcane.elemental-magic',
  title: 'Quake split',
  category: 'arcane',
  use: 'A caster presses a palm to the ground and the earth splits ahead of them. Place it at their hand and point it the way they face; the crack runs away along +x.',
  find: {
    en: ['earthquake', 'ground split', 'crack', 'fissure', 'earth magic', 'quake', 'stone slabs', 'ground crack', 'chasm', 'tremor'],
    zh: ['地裂', '地震', '裂缝', '大地魔法', '岩石', '土系法术', '裂开'],
  },
  events: ['spell.cast', 'attack.heavy'],
  timing: 'once',
  duration: DUR,
  extent: 3,
  center: [2.4, 0.2],
  extentMax: 5.6,
  elemental: true,
  params: {
    crackLength: { default: 4.5, min: 2, max: 7, about: 'How far the seam runs from the caster\'s hand, in units.' },
    crackWidth: { default: 0.3, min: 0.1, max: 0.6, about: 'Width of the seam as the ground first breaks, in units.' },
    liftHeight: { default: 0.5, min: 0.2, max: 1.6, about: 'How far the two slabs lift apart, in units.' },
    jag: { default: 0.6, min: 0, max: 1, about: 'How jagged the seam is: 0 runs it dead straight, 1 a wild lightning-like zigzag.' },
    dust: { default: 20, min: 6, max: 60, about: 'Puffs of dust that pour from the seam.' },
    dustSpread: { default: 1, min: 0.2, max: 2.5, about: 'How wide the dust fans out, in radians: 0.2 a tight jet straight up, 2.5 a wide cloud.' },
    rubble: { default: 12, min: 0, max: 30, about: 'Chunks of rock flung from the split. 0 for none.' },
    shadow: { default: 0.6, min: 0, max: 1, about: 'How deep the shadow sinks in the gap: 0 leaves it level with the seam, 1 drops it away.' },
  },
  variants: {
    chasm: {
      about: 'A great chasm: a long, wide seam whose slabs heave far apart over a deep shadow.',
      scale: 1.2, params: { crackLength: 6.5, crackWidth: 0.5, liftHeight: 1.4, shadow: 1, dust: 48 },
    },
    tremor: {
      about: 'A small tremor: a short hairline crack that barely lifts, with a puff of fine dust.',
      speed: 1.3, params: { crackLength: 2.5, crackWidth: 0.12, liftHeight: 0.25, dust: 10, rubble: 2, jag: 0.3 },
    },
    frost: {
      about: 'Ice splitting: a pale blue, straight and glassy crack with a scatter of shards and a little mist.',
      colors: ['#aee6ff', '#5aa9e6', '#ffffff'], params: { jag: 0.15, rubble: 28, dust: 12, dustSpread: 0.5 },
    },
    magma: {
      about: 'Molten ground: an orange seam torn open by a jagged crack, with a wide shower of burning rubble.',
      colors: ['#ff6a1a', '#c21e00', '#ffd23a'], params: { jag: 1, rubble: 26, dustSpread: 1.8, shadow: 0.2 },
    },
  },
  source: 'elemental-magic/quake-hand-opens',
  build(fx) {
    const { crackLength: L, crackWidth, liftHeight, jag, dustSpread, shadow } = fx.p;
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const line = (): readonly number[] => Array.from({ length: KNOTS + 1 }, () => fx.rand.next() - 0.5);
    const centre = line();
    const upper = line();
    const lower = line();
    /** A jagged line through the knots: straight pieces, so the edges of the tear read as broken stone. */
    const wander = (knots: readonly number[], s: number): number => {
      const x = clamp01(s) * KNOTS;
      const i = Math.min(KNOTS - 1, Math.floor(x));
      const a = knots[i] ?? 0;
      const b = knots[i + 1] ?? 0;
      return a + (b - a) * (x - i);
    };
    // The seam's centre line stays within a third of a unit of the ground; each edge of the tear is its own ragged line.
    const bend = (s: number): number => wander(centre, s) * 0.5 * jag * Math.min(1, s * 6);
    const rag = (knots: readonly number[], s: number): number => 1 + jag * wander(knots, s) * Math.min(1, s * 6);

    // ---- time, in seconds: the crack runs out, the slabs lift, hold, then sink back as the seam closes.
    const sweep = (u: number): number => ease.outExpo(clamp01((u * DUR) / 0.4));
    const rise = (u: number): number => ease.out(clamp01((u * DUR - 0.12) / 0.55));
    const gone = (u: number): number => 1 - ease.in(clamp01((u * DUR - 1.1) / 0.62));
    /** Half the gap between the two slabs: the seam's own width, and the lift on top. */
    const open = (u: number): number => ((crackWidth * ease.out(clamp01((u * DUR) / 0.25))) / 2 + liftHeight * rise(u)) * gone(u);
    const slab = (u: number): number => Math.max(0.08, SLAB * gone(u));
    const floor = (w: number): number => (flat ? Math.max(w, 0.06 * chunk) : w);
    const out = keys([0, 1], [0.93, 1], [0.97, 0]);

    /** The edge of the tear on one side (1 above the seam, -1 below), ragged. */
    const edge = (side: 1 | -1) => (s: number, u: number): Vec2 => [s * L, bend(s) + side * open(u) * rag(side > 0 ? upper : lower, s)];
    /** The gap between the edges: centred between them, as wide as the tear is at s. */
    const gapPath = (s: number, u: number): Vec2 => [s * L, bend(s) + (open(u) * (rag(upper, s) - rag(lower, s))) / 2];
    const gapWidth = (s: number): number => Math.max(0.35, (rag(upper, s) + rag(lower, s)) / 2);

    // ---- the palm: a ring of force on the ground where the hand presses.
    fx.shape(ring, {
      name: 'palm', space: 'ground', dur: 0.4, size: 1.1, color: 'primary', color2: 'core', alpha: keys([0, 1], [0.6, 0.8], [1, 0]), glow: 0.8,
      p: { radius: ramp01(0.2, 0.9), width: ramp01(0.2, 0.03) },
    });

    // ---- the slabs: the ground either side of the seam, heaving up and apart. Each reaches under the tear's ragged edge,
    // which is drawn over it, and has a bright rim along its outer edge.
    for (const side of [1, -1] as const) {
      fx.ribbon({
        name: 'slabs', path: (s, u) => [s * L, bend(s) * 0.6 + side * (open(u) + slab(u) / 2)], head: sweep, tail: 0,
        width: (u) => floor(slab(u) + open(u) * jag * 0.9), taper: (s) => 1 - 0.45 * s ** 2, color: 'secondary', alpha: out, glow: 0.2, segments: 44,
      });
      fx.ribbon({
        name: 'slabs', path: (s, u) => [s * L, bend(s) * 0.6 + side * (open(u) + slab(u))], head: sweep, tail: 0,
        width: (u) => floor(0.1 * gone(u)), taper: (s) => 1 - 0.45 * s ** 2, color: ['primary', 'primary', 'core'], alpha: out, glow: 0.6, segments: 44,
      });
    }

    // ---- the gap: the deep colour showing in the tear, with a shadow sinking in it.
    fx.ribbon({
      name: 'gap', path: gapPath, head: sweep, tail: 0, width: (u) => floor(2 * open(u)), taper: gapWidth,
      color: ['accent', 'secondary'], alpha: out, glow: 0.6, segments: 44,
    });
    fx.ribbon({
      name: 'shadow', path: (s, u) => {
        const g = gapPath(s, u);
        return [g[0], g[1] - shadow * 0.45 * rise(u) * gone(u)];
      }, head: sweep, tail: 0,
      width: (u) => floor(1.3 * open(u) * (0.55 + 0.45 * Math.min(1, shadow * 2 + 0.3))), taper: (s) => gapWidth(s) * (1 - 0.5 * s ** 2),
      color: 'dark', alpha: out, glow: 0, segments: 44,
    });

    // ---- the crack: a hot, thin edge along each side of the tear.
    for (const side of [1, -1] as const) {
      fx.ribbon({
        name: 'crack', path: edge(side), head: sweep, tail: 0, width: (u) => floor(0.1 * gone(u)), taper: (s) => 1 - 0.5 * s,
        color: ['core', 'accent', 'accent'], alpha: out, glow: 1, segments: 44,
      });
    }

    // ---- dust pours from the seam and settles (gravity and wind reach it).
    fx.sprites({
      name: 'dust', sprite: 'puff', count: fx.p.dust * n, at: 0.1, emit: 0.55, life: [0.6, 1.2],
      from: { shape: 'line', from: [0, 0], to: [L, 0] }, dir: Math.PI / 2, spread: dustSpread, speed: [0.6, 2.6], gravity: 1.2, drag: 1.4,
      size: [0.18, 0.36], sizeOver: bump(0.35), alphaOver: flat ? undefined : fade(0.12, 0.5), color: ['secondary', 'primary', 'core'], glow: 0.2,
    });
    // ---- rubble: chunks thrown up from the tear, falling back heavy.
    if (fx.p.rubble > 0) {
      fx.sprites({
        name: 'rubble', sprite: 'shard', count: fx.p.rubble * n, at: 0.12, emit: 0.3, life: [0.5, 0.95],
        from: { shape: 'line', from: [0.3, 0], to: [L, 0] }, dir: Math.PI / 2, spread: 0.7 + 0.3 * dustSpread, speed: [3, 6.5], gravity: 11, drag: 0.2,
        size: [0.05, 0.11], rot: [0, 6.28], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), color: ['primary', 'secondary', 'accent'], glow: 0.3,
      });
    }

    fx.feel({ shake: 0.35 });
    fx.sound('heavy', { at: 0.02, volume: 0.9 });
    fx.sound('slash', { at: 0.1, volume: 0.35, pitch: 0.6 });
  },
});

/** A straight ramp over a layer's own time, from a to b. */
function ramp01(a: number, b: number): (u: number) => number {
  return (u) => a + (b - a) * ease.outCubic(u);
}
