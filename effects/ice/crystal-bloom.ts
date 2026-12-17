import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { crystalBloom, frostRing } from '../../shapes/crystal-bloom.ts';

type Param = 'radius' | 'crystals' | 'branches' | 'thickness' | 'frost' | 'glints' | 'shards' | 'powder';

const UP = Math.PI / 2;
const DURATION = 1.8;
const CRYSTAL_DUR = 1.38;
const FROST_DUR = 1.24;
// Inner crystal quad radius share: keeps tips and fracture push well clear of quad edges.
const QUAD_FILL = 0.78;

function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const crystals = Math.round(fx.p.crystals);
  const branches = fx.p.branches;
  const thickness = fx.p.thickness;
  const frostScale = fx.p.frost;
  const rot0 = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const shapeGlow = flat ? 0 : 0.7;
  const partGlow = flat ? 0 : 0.92;
  const chunk = fx.look.chunk;

  // ---- 1. Ground frost ring spreading under the bloom, holding, then thinning cleanly right as it shatters.
  if (frostScale > 0.01) {
    const frostQuad = (R * frostScale) / QUAD_FILL;
    // Grow to full reach by 0.46 s (u = 0.37), hold until fracture at 1.04 s (u = 0.84), thin cleanly away by 1.20 s.
    const frostRadius = (u: number): number => {
      if (u < 0.37) return QUAD_FILL * (0.12 + 0.88 * ease.outCubic(u / 0.37));
      if (u < 0.82) return QUAD_FILL;
      const t = Math.min(1, (u - 0.82) / 0.15);
      return QUAD_FILL * (1 - 0.2 * ease.in(t));
    };
    const baseFrostW = 0.095 * Math.min(1.25, 0.88 + 0.18 * chunk);
    const frostWidth = (u: number): number => {
      if (u < 0.12) return baseFrostW * (0.28 + 0.72 * ease.out(u / 0.12));
      if (u < 0.80) return baseFrostW;
      const t = Math.min(1, (u - 0.80) / 0.16);
      return baseFrostW * (1 - ease.in(t));
    };

    if (soft) {
      fx.shape(glow, {
        name: 'frost', space: 'ground', dur: 1.22, size: frostQuad * 0.92, color: 'secondary', color2: 'secondary',
        alpha: keys([0, 0], [0.18, 0.48 * fx.look.edge], [0.78, 0.4 * fx.look.edge], [0.96, 0]), glow: 0.8,
        p: { radius: 0.9, power: 1.9 },
      });
    }

    fx.shape(frostRing, {
      name: 'frost', space: 'ground', dur: FROST_DUR, size: frostQuad,
      color: 'secondary', color2: 'core', color3: 'primary', glow: shapeGlow,
      p: {
        radius: frostRadius,
        width: frostWidth,
        points: crystals,
        frost: 0.56,
        veins: 1,
        bloom: soft ? 1 : 0,
        rot: rot0,
      },
    });
  }

  // ---- 2. Radial crystal cluster: floor-splaying outer blades + angled-upward inner crown.
  // Linear p_grow from 0..0.50 s (u = 0..0.362) lets the shader's per-arm delay and quadratic ease
  // clearly show longest shards growing first and sprouting side crystals across the opening frames.
  const crystalGrow = (u: number): number => {
    const t = Math.min(1, u / 0.362);
    return calm ? ease.smooth(t) : t;
  };
  const crystalGlint = (u: number): number => {
    const start = 0.36;
    const end = calm ? 0.74 : 0.66;
    if (u <= start || u >= end) return 0;
    return (u - start) / (end - start);
  };
  const crystalCrack = (u: number): number => {
    if (u < 0.66) return 0;
    if (u < 0.79) return ease.in((u - 0.66) / 0.13);
    return 1;
  };
  const crystalFracture = (u: number): number => {
    if (u <= 0.795) return 0;
    return ease.in(Math.min(1, (u - 0.795) / 0.17));
  };

  // Scale shard width slightly with crystal count so dense 12-crystal blooms keep crisp negative space.
  const densityFit = 1.0 - (crystals - 8) * 0.036;
  const bladeW = 0.105 * thickness * densityFit * Math.min(1.22, 0.92 + 0.12 * chunk);
  const outerQuad = R / QUAD_FILL;

  // Outer floor-splaying crystal rosette: primary lit facets, secondary shaded facets, core ridges.
  fx.shape(crystalBloom, {
    name: 'crystals', space: 'ground', dur: CRYSTAL_DUR, size: outerQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: flat ? 0 : 0.68,
    p: {
      radius: QUAD_FILL,
      crystals,
      width: bladeW,
      branches,
      grow: crystalGrow,
      glint: crystalGlint,
      crack: crystalCrack,
      fracture: crystalFracture,
      tier: 0,
      rot: rot0,
      bloom: soft ? 1 : 0,
      lift: 0,
    },
  });

  // Inner angled-upward crystal crown: interleaves between floor blades, rises up at an angle in 2.5D/side view,
  // and showcases the accent colour across its lit facets.
  const crownStart = 0.08;
  const crownDur = CRYSTAL_DUR - crownStart;
  const crownGrow = (u: number): number => {
    const t = Math.min(1, u / 0.34);
    return calm ? ease.smooth(t) : t;
  };
  const crownGlint = (u: number): number => {
    const start = 0.37;
    const end = calm ? 0.75 : 0.68;
    if (u <= start || u >= end) return 0;
    return (u - start) / (end - start);
  };
  const crownCrack = (u: number): number => {
    if (u < 0.64) return 0;
    if (u < 0.785) return ease.in((u - 0.64) / 0.145);
    return 1;
  };
  const crownFracture = (u: number): number => {
    if (u <= 0.79) return 0;
    return ease.in(Math.min(1, (u - 0.79) / 0.175));
  };

  fx.shape(crystalBloom, {
    name: 'crystals', at: crownStart, dur: crownDur,
    pos: [0, 0.16 * R], size: [outerQuad * 0.72, outerQuad * 0.88],
    color: 'accent', color2: 'core', color3: 'primary', glow: flat ? 0 : 0.8,
    p: {
      radius: QUAD_FILL,
      crystals: Math.max(5, Math.round(crystals * 0.75)),
      width: bladeW * 1.06,
      branches: branches * 0.72,
      grow: crownGrow,
      glint: crownGlint,
      crack: crownCrack,
      fracture: crownFracture,
      tier: 1,
      rot: rot0 + 0.5 / crystals,
      bloom: soft ? 1 : 0,
      lift: 1,
    },
  });

  // ---- 3. Specular glints twinkling on the crystal tips during the hold phase.
  if (fx.p.glints >= 1) {
    const glintCount = (calm ? 0.45 : 1) * fx.p.glints * n;
    const gScale = Math.sqrt(R) / Math.pow(chunk, 0.35);
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 0.44, emit: calm ? 0.42 : 0.52, life: calm ? [0.24, 0.34] : [0.16, 0.26],
      count: glintCount, from: { shape: 'ring', r: R * 0.74, at: [0, 0.08 * R] }, speed: 0,
      size: [0.14 * gScale, 0.25 * gScale],
      sizeOver: keys([0, 0], [0.35, 1], [0.65, 0.85], [1, 0]),
      rot: [0, 1.57], spin: calm ? 0 : [-1.2, 1.2],
      alphaOver: flat ? undefined : fade(0.22, 0.38),
      color: 'accent', glow: partGlow,
    });
  }

  // ---- 4. Brittle crystal shards bursting out at fracture (1.08 s) and falling under real gravity.
  if (fx.p.shards >= 1) {
    const shardCount = (calm ? 0.5 : 1) * fx.p.shards * n;
    const shardScale = 1 / Math.pow(chunk, 0.35);
    const shardSize = flat
      ? keys([0, 0.65], [0.12, 1], [0.76, 0.78], [1, 0])
      : keys([0, 0.75], [0.1, 1], [0.75, 0.75], [1, 0.15]);
    fx.sprites({
      name: 'shards', sprite: 'shard', at: 1.08, emit: calm ? 0.12 : 0.08, life: [0.28, 0.46],
      count: shardCount, from: { shape: 'disc', r: R * 0.82, at: [0, 0.08 * R] },
      dir: UP, spread: 2.2, speed: calm ? [0.3 * R, 0.85 * R] : [0.6 * R, 1.7 * R],
      gravity: 5.2 * R, drag: 1.8,
      size: [0.08 * shardScale, 0.145 * shardScale], aspect: [1.35, 2.3],
      sizeOver: shardSize,
      rot: [0, 6.28], spin: calm ? [-2, 2] : [-7, 7],
      alphaOver: flat ? undefined : fade(0.05, 0.32),
      color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.86,
    });
  }

  // ---- 5. Glittering ice powder: crisp frost motes while blooming, then a shimmering powder veil as it crumbles.
  // Scale mote size gently against theme chunk so toon/pixel draw delicate falling powder instead of large discs.
  if (fx.p.powder >= 1) {
    const pScale = 1 / Math.sqrt(chunk);
    const powderSize = flat
      ? keys([0, 0.45], [0.15, 1], [0.72, 0.76], [1, 0])
      : keys([0, 0.35], [0.16, 1], [0.74, 0.75], [1, 0]);

    // Light frost dust shed as the blades grow outward.
    fx.sprites({
      name: 'powder', sprite: 'mote', at: 0.06, emit: 0.34, life: [0.22, 0.34],
      count: Math.max(2, fx.p.powder * 0.25 * n), from: { shape: 'ring', r: R * 0.55 },
      speed: [0.35 * R, 0.9 * R], gravity: 1.4 * R, drag: 2.8,
      size: [0.052 * pScale, 0.08 * pScale], sizeOver: powderSize,
      alphaOver: flat ? undefined : fade(0.12, 0.35),
      color: ['core', 'primary'], glow: partGlow,
    });

    // Main glittering powder veil cascading downward as the bloom fractures.
    fx.sprites({
      name: 'powder', sprite: 'mote', at: 1.10, emit: calm ? 0.16 : 0.12, life: [0.32, 0.48],
      count: (calm ? 0.55 : 1) * fx.p.powder * n, from: { shape: 'disc', r: R * 0.94, at: [0, 0.12 * R] },
      dir: UP, spread: 2.5, speed: calm ? [0.15 * R, 0.45 * R] : [0.25 * R, 0.82 * R],
      gravity: 2.8 * R, drag: 2.2, wobble: { amp: 0.09, freq: 2.2 },
      size: [0.054 * pScale, 0.09 * pScale], sizeOver: powderSize,
      alphaOver: flat ? undefined : fade(0.08, 0.34),
      color: ['core', 'primary', 'secondary'], glow: partGlow,
    });

    // Crisp sparkling accent glints caught inside the falling powder cloud (pure accent avoids muddy mid-gradients).
    if (!calm) {
      fx.sprites({
        name: 'powder', sprite: 'spark', at: 1.14, emit: 0.16, life: [0.22, 0.36],
        count: Math.max(2, fx.p.powder * 0.38 * n), from: { shape: 'disc', r: R * 0.90, at: [0, 0.08 * R] },
        dir: UP, spread: 2.4, speed: [0.22 * R, 0.72 * R],
        gravity: 3.0 * R, drag: 2.1,
        size: [0.05 * pScale, 0.08 * pScale], aspect: [1.1, 1.5], sizeOver: powderSize,
        alphaOver: flat ? undefined : fade(0.15, 0.38),
        color: 'accent', glow: partGlow,
      });
    }
  }

  // ---- 6. Cool crystalline light following growth, glint, and shatter.
  fx.light({
    name: 'light', dur: 1.62, pos: [0, 0.1 * R], color: 'primary', radius: 3.4 * R + 0.8,
    intensity: keys([0, 0], [0.18, 1.05 * n], [0.42, 1.35 * n], [0.68, 1.2 * n], [0.72, 1.45 * n], [1, 0]),
  });

  // ---- Camera feel & crystalline sound sequence.
  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.12, zoom: 0.015 });
    fx.feel({ at: 1.08, shake: 0.18 });
  }
  fx.sound('rise', { at: 0, pitch: 1.3, volume: 0.55 });
  fx.sound('sparkle', { at: 0.48, pitch: 1.15, volume: 0.5 });
  fx.sound('hit', { at: 1.08, pitch: 1.55, volume: 0.5 });
  fx.sound('sparkle', { at: 1.12, pitch: 1.4, volume: 0.45 });
}

export default defineEffect({
  id: 'ice.crystal-bloom',
  title: 'Crystal bloom',
  category: 'ice',
  kind: 'branch',
  objects: [],
  use: 'A radial cluster of ice crystals grows outward from a spot like a frozen flower, glints, and shatters into glittering powder. Play it where a frost spell lands.',
  find: {
    en: ['crystal bloom', 'ice flower', 'frost crystal', 'ice bloom', 'crystal cluster', 'frost nova', 'ice shatter', 'frozen flower'],
    zh: ['冰晶绽放', '水晶花', '冰花', '寒冰结晶', '冰霜绽放'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  // At radius 2.2 and frost 1.4 the ground frost ring quad half-size reaches 3.95 units.
  extentMax: 4.15,
  elemental: true,
  params: {
    radius: { default: 1, min: 0.5, max: 2.2, about: 'Outer radius of the crystal bloom in units; 1 makes a star-shaped cluster about two units across.' },
    crystals: { default: 8, min: 6, max: 12, about: 'Number of main crystal shards radiating from the centre; rounded to a whole number.' },
    branches: { default: 1, min: 0, max: 1.4, about: 'Size of the smaller side crystals sprouting off each main shard; 0 for none.' },
    thickness: { default: 1, min: 0.6, max: 1.5, about: 'Width of the crystal shards, as a share of their usual thickness.' },
    frost: { default: 0.96, min: 0, max: 1.4, about: 'Reach of the ground frost ring relative to the crystals; 0 for none.' },
    glints: { default: 10, min: 0, max: 24, about: 'Number of specular star glints twinkling on the crystals while they hold; 0 for none.' },
    shards: { default: 18, min: 0, max: 42, about: 'Number of broken crystal shards falling when the bloom fractures; 0 for none.' },
    powder: { default: 28, min: 0, max: 64, about: 'Number of glittering frost powder motes cascading down as the crystals crumble; 0 for none.' },
  },
  variants: {
    glacial: {
      about: 'A massive glacial blossom: twelve thick, branching ice blades, a wide frost ring and heavy falling shards.',
      colors: ['#5ce1ff', '#1b5fd9', '#a6f4ff'],
      params: { radius: 1.75, crystals: 12, branches: 1.35, thickness: 1.35, frost: 1.35, shards: 36, powder: 48 },
      shake: 1.5,
    },
    amethyst: {
      about: 'A vivid violet crystal flower: sleek ten-pointed amethyst spires with cyan glints and luminous powder.',
      colors: ['#c75cff', '#5c18a8', '#52f0ff'],
      params: { crystals: 10, branches: 0.7, thickness: 0.8, glints: 20, powder: 44 },
    },
    mini: {
      about: 'A compact frost bud: half the size with six crisp needles, light powder and no ground frost ring.',
      params: { radius: 0.55, crystals: 6, branches: 0.55, frost: 0, shards: 10, powder: 16, glints: 6 },
    },
    brittle: {
      about: 'A jagged crystal burst that shatters fast into a dense storm of sharp shards and glittering dust.',
      speed: 1.35,
      params: { crystals: 9, branches: 1.25, thickness: 0.75, shards: 40, powder: 56 },
    },
    emerald: {
      about: 'An enchanted emerald crystal rosette: broad faceted jade blades blooming slowly with bright glints.',
      colors: ['#32e685', '#0e7a4b', '#d9ff4d'],
      speed: 0.78,
      params: { radius: 1.35, crystals: 7, branches: 1.1, thickness: 1.4, glints: 18 },
    },
    steelBloom: {
      about: 'Steel spikes unfurl like petals in two tiers and catch a silver glint along their edges.',
      colors: ['#a5b1c0', '#161b24', '#fffaf0'],
      speed: 0.72,
      glow: 0.14,
      params: { radius: 1.3, crystals: 8, branches: 0, thickness: 0.91, frost: 0, glints: 4, shards: 0, powder: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
