import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { stageCurtain } from '../../shapes/ambient-stage-curtain.ts';

type Param = 'width' | 'height' | 'rise' | 'hemWeight' | 'folds' | 'foldDepth' | 'spill' | 'dust';

/** Seconds before the hem leaves the boards. */
const LEAD = 0.18;
/** Seconds the light and the rod hold after the curtain has gone. */
const TAIL = 0.3;

/**
 * A heavy velvet curtain lifts from its weighted hem in slow folds; gold light spills under the rising edge and fans
 * out across the empty boards. The origin is on the boards, in the middle of the curtain's foot. `calm` is the
 * reduced-motion version: the same curtain rising, with a still pool of light instead of a fan of rays, and no dust.
 */
function curtain(fx: Fx<Param>, calm: boolean): void {
  const W = fx.p.width;
  const Hh = fx.p.height / 2;
  const weight = fx.p.hemWeight;
  const k = Math.sqrt(fx.intensity);
  const rise = fx.p.rise;
  const total = LEAD + rise + TAIL;
  const cy = Hh * 0.95; // the quad's centre, so its foot (-0.95 of the half height) is on the boards at y = 0
  const yTop = cy + 0.9 * Hh;
  // How far through the lift we are at the layer time `t` seconds in: 0 on the boards, 1 at the rod. Heavy hems start
  // slowly and gather speed.
  const lift = (t: number): number => {
    const q = clamp01((t - LEAD) / rise);
    return ease.inOut(q ** (0.75 + 0.45 * weight));
  };
  const hemAt = (t: number): number => -0.95 + 2.1 * lift(t);

  // The curtain, its hem dragged up unevenly between the folds: a light hem drags more.
  fx.shape(stageCurtain, {
    name: 'curtain', pos: [0, cy], size: [W, Hh], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.15,
    p: {
      hem: (u) => hemAt(u * total), folds: Math.round(fx.p.folds), depth: fx.p.foldDepth,
      scallop: (u) => (calm ? 0.04 : 0.28 * (1.7 - weight) / 1.4) * Math.sin(Math.PI * lift(u * total)),
      sway: (u) => (calm ? 0 : 0.5 * Math.sin(Math.PI * lift(u * total) * 2)),
    },
    dur: LEAD + rise + 0.05,
  });

  // The rod it hangs from, with a ball at each end.
  fx.ribbon({
    name: 'rod', dur: total, color: 'accent', width: () => 0.075 * fx.look.chunk ** 0.5, taper: () => 1, glow: 0.3, segments: 6,
    path: (s) => [(s - 0.5) * 2 * (W + 0.25), yTop + 0.04], alpha: keys([0, 1], [(total - 0.3) / total, 1], [1, 0]),
  });
  for (const sx of [-1, 1]) {
    fx.shape(disc, {
      name: 'rod', pos: [sx * (W + 0.28), yTop + 0.04], dur: total, size: keys([0, 0.13], [(total - 0.3) / total, 0.13], [1, 0]),
      color: 'accent', color2: 'core', glow: 0.4, p: { radius: 0.6, bloom: 0 },
    });
  }

  // The boards: a line of floor under the curtain.
  fx.ribbon({
    name: 'boards', dur: total, color: 'secondary', width: () => 0.05 * fx.look.chunk ** 0.5, taper: () => 1, glow: 0, segments: 6,
    path: (s) => [(s - 0.5) * 2 * (W + 0.9), -0.02], alpha: keys([0, 1], [(total - 0.25) / total, 1], [1, 0]),
  });

  // The light under the hem: a pool that opens along the boards as the edge rises, and, in the full version, a fan of
  // rays across the boards. It is strongest while the gap is narrow and fades as the curtain clears.
  const S = fx.p.spill;
  const strength = (t: number): number => Math.sin(Math.PI * clamp01((t - LEAD * 0.5) / (rise + 0.3))) ** 0.7;
  const pool = {
    name: 'spill', space: 'ground' as const, at: LEAD * 0.5, dur: rise + 0.3 + TAIL * 0.4, pos: [0, -0.1] as [number, number],
    size: [(W + 0.8) * S * k, (0.55 + 0.5 * S) * k] as [number, number], color: 'accent' as const, color2: 'core' as const,
    alpha: (u: number): number => strength(u * (rise + 0.3 + TAIL * 0.4) + LEAD * 0.5) * 0.85,
  };
  // Soft themes get a soft pool of light; flat ones a solid oval that shrinks away, since a soft glow fades to a ghost.
  if (fx.look.edge > 0.2) fx.shape(glow, { ...pool, glow: 1, p: { power: 1.3 } });
  else fx.shape(disc, { ...pool, size: [pool.size[0] * 0.7, pool.size[1] * 0.55], glow: 0.3, p: { radius: 0.9, bloom: 0 } });
  if (!calm) {
    // Rays fanned out from under the hem and across the boards, longest straight ahead and flatter at the sides.
    const rays = 7;
    for (let i = 0; i < rays; i++) {
      const f = i / (rays - 1);
      const a = -Math.PI * (0.05 + 0.9 * f); // from just under the boards' left edge round to the right
      const len = (1.1 + 0.7 * Math.sin(Math.PI * f)) * S;
      const x0 = (f - 0.5) * W * 1.8;
      const span = rise + 0.3;
      fx.ribbon({
        name: 'spill', at: LEAD * 0.5, dur: span, color: ['core', 'accent'], glow: 0.9,
        path: (q, u) => [x0 + Math.cos(a) * len * q * (0.5 + 0.5 * ease.outCubic(u)), 0.05 + Math.sin(a) * len * q * 0.6 * (0.5 + 0.5 * ease.outCubic(u))],
        head: ramp(0.2, 1, ease.outCubic), tail: ramp(0, 0.1), taper: (q) => 1 - 0.85 * q,
        width: (u) => 0.26 * Math.sin(Math.PI * clamp01(u)) ** 0.7 * (0.7 + 0.3 * S),
        alpha: (u) => 0.4 + 0.5 * Math.sin(Math.PI * clamp01(u)), segments: 8,
      });
    }
  }
  fx.light({
    name: 'spill', at: LEAD * 0.5, dur: rise + 0.5, color: 'accent', radius: (W + 1) * S + 1, pos: [0, 0.4],
    intensity: (u) => 2.2 * S * strength(u * (rise + 0.5) + LEAD * 0.5),
  });

  // Dust turning gold in the light under the edge.
  if (!calm && fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'mote', at: LEAD, count: fx.p.dust * k, emit: rise * 0.8, life: [0.7, 1.2],
      from: { shape: 'box', w: W * 0.9, h: 0.25, at: [0, 0.4] }, dir: Math.PI / 2, spread: 3, speed: [0.05, 0.3], drag: 1, gravity: -0.15,
      size: [0.04, 0.075], sizeOver: bump(0.4), alphaOver: bump(0.4), color: ['core', 'accent', 'core', 'primary'], glow: 0.8,
    });
  }

  fx.sound('rise', { at: LEAD, volume: 0.5, pitch: 0.8 });
  fx.sound('sweep', { at: LEAD + rise * 0.5, volume: 0.25, pitch: 0.7 });
  if (!calm) fx.feel({ at: LEAD, shake: 0.04 });
}

export default defineEffect({
  id: 'ambient.stagecraft',
  title: 'Velvet curtain rise',
  category: 'ambient',
  use: 'A theatre curtain lifts to reveal a stage, a scene or a level: gold light spills under the rising hem. Play it on the boards, in the middle of the curtain\'s foot.',
  find: {
    en: ['curtain', 'velvet curtain', 'stage curtain', 'theatre', 'curtain rise', 'curtain up', 'reveal', 'show starts'],
    zh: ['幕布', '舞台', '开幕', '天鹅绒幕布', '剧场', '升幕'],
  },
  events: ['level.start', 'scene.change'],
  source: 'stagecraft/velvet-hem-rise',
  timing: 'once',
  duration: 2.4,
  extent: 2.2,
  // At width 2.2, height 3 the curtain's quad half-size and the spill's rays reach about this far.
  extentMax: 4.4,
  params: {
    width: { default: 1.3, min: 0.8, max: 2.2, about: 'Half the width of the curtain in units.' },
    height: { default: 2, min: 1.2, max: 3, about: 'How tall the curtain hangs, from the boards to the rod, in units.' },
    rise: { default: 1.4, min: 0.7, max: 1.9, about: 'Seconds the hem takes to climb from the boards to the rod: how slow and stately the lift is.' },
    hemWeight: { default: 0.8, min: 0.3, max: 1.5, about: 'How heavy the hem is: a heavy hem starts slowly, gathers speed and drags in fewer scallops; a light one lifts evenly and ripples.' },
    folds: { default: 5, min: 3, max: 10, about: 'How many deep folds the velvet has. Rounded to a whole number.' },
    foldDepth: { default: 0.7, min: 0.2, max: 1, about: 'How dark the valleys of the folds are: 1 is deep velvet, 0.2 nearly smooth.' },
    spill: { default: 1, min: 0.4, max: 1.6, about: 'How far and how strongly the gold light fans across the boards under the rising edge.' },
    dust: { default: 14, min: 0, max: 30, about: 'How many motes of dust turn gold in the light; 0 for none.' },
  },
  variants: {
    grand: {
      about: 'A grand opera house curtain: wide, tall, deep-folded and slow, with a broad spill of light.',
      params: { width: 2.2, height: 3, folds: 8, foldDepth: 0.95, rise: 1.9, hemWeight: 1.4, spill: 1.5, dust: 24 }, speed: 0.9,
    },
    puppet: {
      about: 'A small puppet-theatre curtain that flicks up quickly with light folds and a little spill.',
      params: { width: 0.9, height: 1.3, folds: 3, foldDepth: 0.35, rise: 0.8, hemWeight: 0.3, spill: 0.6, dust: 6 }, scale: 0.8,
    },
    midnight: {
      about: 'A midnight-blue curtain with silver light, for a ghost story or a moonlit stage.',
      colors: ['#2b3a9c', '#10153f', '#c9d6ff', '#f0f4ff'], params: { foldDepth: 0.9, spill: 1.2, dust: 20 },
    },
    emerald: {
      about: 'An emerald curtain with bright citrus light and plenty of dust, for a magician\'s reveal.',
      colors: ['#1f9d55', '#0a4a2a', '#ffe14d', '#fff8c9'], params: { folds: 7, spill: 1.3, dust: 28, hemWeight: 0.5 },
    },
  },
  build(fx) {
    curtain(fx, false);
  },
  reduced(fx) {
    curtain(fx, true);
  },
});
