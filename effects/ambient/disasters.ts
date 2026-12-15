import { clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dome, ridge } from '../../shapes/ambient-ground.ts';
import { ripple } from '../../shapes/warp.ts';

type Param = 'rings' | 'reach' | 'spacing' | 'wave' | 'accel' | 'depth' | 'thickness' | 'ragged' | 'cracks' | 'fissure' | 'dust' | 'pebbles';

/** The whole play, in seconds. Every layer ends a little before it. */
const LENGTH = 3.2;
/** The last stretch, in which the whole plain settles flat again. */
const SETTLE = 0.75;
/** When the first ridge leaves the crack. */
const START = 0.12;
/** Where the crack knots lie along its length, as shares of it: it zigzags between them. */
const KNOTS = 9;

/**
 * The epicentre ripple. `calm` is the reduced-motion version: the same ridges, but slower and shallower, with no
 * warp, no thrown stones and no shake.
 */
function ripples(fx: Fx<Param>, calm: boolean): void {
  const n = Math.max(1, Math.round(fx.p.rings));
  const reach = fx.p.reach * Math.sqrt(fx.intensity);
  const k = calm ? Math.min(0.7, fx.p.wave) : fx.p.wave;
  const depth = fx.p.depth * (calm ? 0.6 : 1);
  const soft = fx.look.edge > 0.2;

  // Where each ridge ends up: the last at `reach`, the others spaced back from it over `spacing` of it.
  const span = fx.p.spacing;
  const step = n > 1 ? (reach * span) / (n - 1) : 0;
  const finalRadius = (i: number): number => (n > 1 ? reach * (1 - span) + i * step : reach);
  // A ridge as wide as asked, narrowed where the ridges lie close together so that they stay separate.
  const band = fx.p.thickness * (n > 1 ? Math.min(1, Math.max(0.4, step / 1.2)) : 1) * (0.55 + 0.45 * depth);
  // Each ridge leaves the crack a beat after the one before and crosses faster than it: its crossing takes less
  // time the later it is, `accel` of it per ridge. All the times are those of the play, then fitted inside it.
  const gap = 0.2 / k;
  const cross = (i: number): number => 1.0 / (k * (1 + 0.4 * fx.p.accel * i));
  const room = LENGTH - SETTLE - 0.1 - START;
  let latest = 0;
  for (let i = 0; i < n; i++) latest = Math.max(latest, i * gap + cross(i));
  const fit = Math.min(1, room / latest);
  const born = (i: number): number => START + i * gap * fit;
  const takes = (i: number): number => cross(i) * fit;
  const end = LENGTH - 0.03;

  // The plain: a low dome that swells under the ridges and sinks back as they flatten.
  const over = end - 0.1;
  const sinks = (u: number): number => ease.smooth(clamp01((u * over - (room - 0.1)) / SETTLE));
  fx.shape(dome, {
    name: 'swell', space: 'ground', at: 0.1, dur: over, size: reach * 1.14, color: 'secondary', color2: 'accent', color3: 'primary',
    alpha: soft ? keys([0, 0], [0.25, 0.3], [0.7, 0.28], [0.95, 0]) : keys([0, 0], [0.12, 0.28], [0.5, 0.28], [0.68, 0.15], [0.78, 0]),
    glow: 0.3,
    p: {
      radius: (u) => lerp(0.2, 0.88, ease.outCubic(clamp01((u * over) / (room * 0.9)))) * (1 - 0.45 * sinks(u)),
      relief: 0.35 + 0.5 * depth, rough: fx.p.ragged, phase: 9,
    },
  });
  if (!calm) {
    // Where the host hands over its picture, the plain also bends: one slow crest with the first ridges, one with the last.
    const last = n - 1;
    for (const [i, share] of [[0, 0.7], [last, 1]] as const) {
      const R = finalRadius(i);
      fx.post(ripple, {
        name: 'swell', anchored: true, at: born(i), dur: takes(i) + 0.25, alpha: fade(0.1, 0.5), fallback: 'none',
        p: { radius: ramp(0.3, R, ease.outCubic), width: ramp(0.5, 0.9 + 0.1 * R), strength: 0.08 * depth * share * Math.min(2, 0.6 + R * 0.15) },
      });
    }
  }

  // The ridges. Each rises from the crack, spreads to its own radius, lifts as it goes, and at the end sinks flat.
  for (let i = 0; i < n; i++) {
    const t0 = born(i);
    const d = takes(i);
    const R = finalRadius(i);
    const life = end - t0;
    const margin = band * 0.6 + 0.4 + 0.05 * R;
    const S = R + margin;
    const arrive = (u: number): number => clamp01((u * life) / d);
    const settle = (u: number): number => ease.smooth(clamp01((u * life + t0 - (LENGTH - SETTLE)) / (SETTLE - 0.05)));
    fx.shape(ridge, {
      name: 'ridges', space: 'ground', at: t0, dur: life, size: S, color: 'primary', color2: 'accent', color3: 'secondary',
      alpha: keys([0, 0], [0.04 / life, 1], [1, 1]), glow: 0.25,
      p: {
        radius: (u) => (0.04 + 0.96 * ease.outCubic(arrive(u))) * (R / S) * (1 + 0.02 * Math.sin(u * 6)),
        width: (u) => (band / S) * (0.3 + 0.7 * ease.smooth(arrive(u) * 1.2)) * (1 - settle(u)),
        relief: (u) => depth * (0.5 + 0.5 * arrive(u)) * (1 - 0.4 * settle(u)),
        rough: fx.p.ragged, phase: i + 1,
      },
    });

    // Dust puffs up where the ridge reaches its radius, and pebbles hop off its crest.
    const arrival = t0 + d * 0.72;
    const share = 0.6 + 0.4 * (R / reach);
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'puff', space: 'ground', at: arrival, count: fx.p.dust * share * fx.intensity, emit: 0.18, life: [0.7, 1.1],
        from: { shape: 'ring', r: R }, speed: [0.2, 0.9], drag: 2, gravity: -0.5, size: [0.3, 0.5], sizeOver: ramp(0.7, 1.5, ease.outCubic),
        rot: [0, 6.28], spin: [-0.6, 0.6], color: ['accent', 'primary', 'secondary'], alpha: 0.7, alphaOver: fade(0.15, 0.6), glow: 0.1,
      });
    }
    if (!calm && fx.p.pebbles >= 1) {
      fx.sprites({
        name: 'pebbles', sprite: 'shard', space: 'ground', at: arrival - 0.05, count: fx.p.pebbles * share * fx.intensity, emit: 0.15, life: [0.5, 0.9],
        from: { shape: 'ring', r: R }, dir: Math.PI / 2, spread: 2.4, speed: [1.2, 3.4], drag: 0.4, gravity: 7, size: [0.05, 0.1], aspect: [1, 1.8],
        rot: [0, 6.28], spin: [-6, 6], sizeOver: ramp(1, 0.4, ease.in), color: ['core', 'primary', 'secondary'], glow: 0.2,
      });
    }
  }

  // The crack: a hairline that opens first, forks outward from the epicentre, and closes up as the plain settles.
  const cracks = Math.max(1, Math.round(fx.p.cracks));
  const reachLen = fx.p.fissure * Math.sqrt(fx.intensity);
  const base = fx.rand.angle();
  for (let c = 0; c < cracks; c++) {
    const angle = base + (c / cracks) * Math.PI * 2 + fx.rand.range(-0.35, 0.35);
    const len = reachLen * fx.rand.range(0.7, 1);
    const side = Array.from({ length: KNOTS + 1 }, (_, j) => (j === 0 ? 0 : fx.rand.range(-0.16, 0.16) * len * (j / KNOTS + 0.2)));
    const along = Array.from({ length: KNOTS + 1 }, (_, j) => (j / KNOTS) * len * (j === 0 ? 1 : fx.rand.range(0.88, 1.08)));
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const path = (s: number): [number, number] => {
      const f = clamp01(s) * KNOTS;
      const j = Math.min(KNOTS - 1, Math.floor(f));
      const t = f - j;
      const x = lerp(along[j] ?? 0, along[j + 1] ?? 0, t);
      const y = lerp(side[j] ?? 0, side[j + 1] ?? 0, t);
      return [x * ca - y * sa, x * sa + y * ca];
    };
    const open = ramp(0, 1, ease.outCubic);
    const shut = keys([0, 0], [0.62, 0], [0.98, 1]);
    const dur = LENGTH - 0.8;
    const wide = (u: number): number => 0.3 * Math.min(1, u * 9) * (1 - ease.smooth(clamp01((u - 0.55) / 0.4)));
    fx.ribbon({
      name: 'crack', space: 'ground', at: 0, dur, path, head: (u) => open(clamp01(u / 0.16)), tail: shut, width: wide, segments: 24,
      taper: (s) => 0.35 + 0.65 * (1 - s * s), color: ['secondary', 'secondary'], alpha: 1, glow: 0.2,
    });
    fx.ribbon({
      name: 'crack', space: 'ground', at: 0, dur, path, head: (u) => open(clamp01(u / 0.16)), tail: shut, width: (u) => wide(u) * 0.45, segments: 24,
      taper: (s) => 0.4 + 0.6 * (1 - s), color: ['core', 'accent'], alpha: 1, glow: 1,
    });
  }

  fx.light({ name: 'swell', dur: LENGTH * 0.7, color: 'primary', radius: 0.9 * reach, intensity: keys([0, 0], [0.2, 0.9], [1, 0]) });
  if (!calm) {
    fx.feel({ shake: 0.45 });
    fx.feel({ at: 0.9, shake: 0.2 });
  }
  fx.sound('heavy');
  fx.sound('rise', { at: 0.4, volume: 0.6, pitch: 0.7 });
}

export default defineEffect({
  id: 'ambient.disasters',
  title: 'Epicenter ripple',
  category: 'ambient',
  use: 'A quake strikes dry ground: a crack opens at the epicentre and rings of earth lift and race outward until the plain heaves and settles flat. Play it on the ground where the tremor starts.',
  find: {
    en: ['earthquake', 'epicenter', 'epicentre', 'ripple', 'tremor', 'seismic wave', 'ground heave', 'fissure', 'shockwave ridges', 'ground crack'],
    zh: ['地震', '震中', '地裂', '地面波纹', '震波', '裂缝'],
  },
  events: ['break.stone'],
  timing: 'once',
  duration: LENGTH,
  extent: 6.5,
  extentMax: 10,
  elemental: true,
  needs: ['scene-image'],
  params: {
    rings: { default: 4, min: 2, max: 7, about: 'How many concentric ridges of ground lift out from the crack: few are broad swells, many a tight ripple.' },
    reach: { default: 5, min: 2.5, max: 8, about: 'Radius in units that the outermost ridge spreads to; the other ridges and the swelling plain follow it.' },
    spacing: { default: 0.6, min: 0.25, max: 0.85, about: 'How far apart the ridges lie, as a share of the reach: low bunches them at the rim, high spaces them all the way in.' },
    wave: { default: 1, min: 0.6, max: 1.8, about: 'How fast the ridges travel: below 1 they crawl out one by one, above 1 they race out almost together.' },
    accel: { default: 0.8, min: 0, max: 1.5, about: 'How much faster each ridge crosses than the one before it; 0 sends every ridge across at the same pace.' },
    depth: { default: 1, min: 0.3, max: 1.6, about: 'How far the ground heaves: the steepness and shading of each ridge, how thick it is and how far the plain swells.' },
    thickness: { default: 0.7, min: 0.3, max: 1.3, about: 'Width of a ridge in units, narrowed where the ridges lie close together.' },
    ragged: { default: 0.4, min: 0, max: 1, about: 'How ragged and lumpy the ridges are: 0 for clean rings, 1 for broken ground.' },
    cracks: { default: 3, min: 1, max: 6, about: 'How many fissures fork out from the epicentre.' },
    fissure: { default: 2.4, min: 0.8, max: 3.5, about: 'Length in units of the longest fissure.' },
    dust: { default: 7, min: 0, max: 16, about: 'Puffs of dust thrown up where each ridge arrives; 0 for none.' },
    pebbles: { default: 5, min: 0, max: 12, about: 'Stones that hop off each ridge as it passes; 0 for none.' },
  },
  variants: {
    dustbowl: {
      about: 'Parched earth: a dry brown field that cracks wide and fills the air with pale dust.',
      colors: { primary: '#b9824a', secondary: '#5b3a1f', accent: '#e8c48a', core: '#fff0cf' },
      params: { dust: 16, ragged: 0.8, cracks: 5 },
    },
    tremor: {
      about: 'A faint tremor: thin, tight ripples that barely lift the ground and throw nothing.',
      params: { rings: 6, spacing: 0.35, depth: 0.4, thickness: 0.4, pebbles: 0 }, shake: 0.4,
    },
    megaquake: {
      about: 'A city-wrecking quake: a few huge ridges that heave far and fast, with a long ragged split.',
      scale: 1.3, speed: 1.2, params: { rings: 3, depth: 1.6, thickness: 1.2, fissure: 3, pebbles: 12 }, shake: 1.6,
    },
    glacial: {
      about: 'A slow ice-sheet groan: pale blue ridges that creep out one after another over a frozen plain.',
      colors: ['#bfe9ff', '#5aa9e6', '#ffffff'], speed: 0.7, params: { wave: 0.7, accel: 0.2, dust: 0, ragged: 0.1 },
    },
  },
  source: 'disasters/epicenter-ripple',
  build(fx) {
    ripples(fx, false);
  },
  reduced(fx) {
    ripples(fx, true);
  },
});
