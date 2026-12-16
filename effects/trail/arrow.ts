import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { airChevron } from '../../shapes/air-chevron.ts';
import { glow } from '../../shapes/basic.ts';

type Params =
  | 'length'
  | 'width'
  | 'vortex'
  | 'twist'
  | 'chevrons'
  | 'headSize'
  | 'airDashes'
  | 'flecks';

// 1.0 s period is a whole number of drawings in every stepped theme (15 at 15 fps toon, 12 at 12 fps pixel).
const PERIOD = 1;
const RELEASE = 0.35;
const BACK = Math.PI;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays so both versions stay aligned.
 * Streams a taut aerodynamic slipstream backward along -x behind an arrow facing +x: central needle
 * ribbon, twin helical fletching vortices, gliding air-cut chevrons, sharp leading wedge, parallel
 * wind-shear dashes and feather flecks drifting under real gravity.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const W = fx.p.width;
  const vortexAmp = fx.p.vortex;
  const twist = fx.p.twist;
  const chevronCount = Math.round(fx.p.chevrons);
  const headSize = fx.p.headSize;
  const dashRate = fx.p.airDashes;
  const fleckRate = fx.p.flecks;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  // Flat themes carry ink borders or pixel steps; give ribbons a measured cushion without bloating pixel art.
  const ribbonW = W * (soft ? 1 : pixel ? 0.92 : 1 + 0.15 * (fx.look.chunk - 1));
  const chunkBalance = 1 / Math.sqrt(fx.look.chunk);
  const seedPhase = fx.rand.next() * TAU;
  const seedFlip = fx.rand.sign();
  const seedScale = 0.9 + fx.rand.next() * 0.2;
  const flutterAmp = calm ? 0.008 : 0.05;

  // Optional live flight speed multiplier (handle.set('speed', 0..2)); 0 collapses the wake when stationary.
  const liveSpeed = (): number => Math.max(0, Math.min(2, fx.input('speed', 1)));

  // Clean release curves: flat themes shrink width/size to 0 while opaque (no grey ghosts or pixel checkerboards),
  // then drop alpha to 0 immediately after size hits 0 so zero vertices remain before the last held frame.
  const ribbonClose = pixel
    ? { size: keys([0, 1], [0.24, 0.5], [0.32, 0], [1, 0]), alpha: keys([0, 1], [0.32, 1], [0.35, 0], [1, 0]) }
    : flat
      ? { size: keys([0, 1], [0.42, 0], [1, 0]), alpha: keys([0, 1], [0.42, 1], [0.46, 0], [1, 0]) }
      : { size: keys([0, 1], [0.7, 0], [1, 0]), alpha: keys([0, 1], [0.68, 0], [1, 0]) };

  const headClose = flat
    ? { size: keys([0, 1], [0.18, 0], [1, 0]), alpha: keys([0, 1], [0.18, 1], [0.22, 0], [1, 0]) }
    : { size: keys([0, 1], [0.26, 0], [1, 0]), alpha: keys([0, 1], [0.24, 0], [1, 0]) };

  const particleClose = {
    size: keys([0, 1], [0.32, 0], [1, 0]),
    alpha: flat ? keys([0, 1], [0.32, 1], [0.36, 0], [1, 0]) : keys([0, 1], [0.55, 0], [1, 0]),
  };

  // ---- 1. Central aerodynamic slipstream ribbon: taut and sharp at the nock (s=1), needle-tapered at tail (s=0).
  const slipPath = (span: number) => (s: number, u: number): readonly [number, number] => {
    const spd = Math.max(0.25, liveSpeed());
    const effLen = span * (0.35 + 0.65 * Math.min(1.4, spd));
    const x = -(1 - s) * effLen;
    const tailFactor = (1 - s) * (1 - s);
    const wave =
      flutterAmp *
      Math.min(1.3, 0.5 + W * 1.8) *
      tailFactor *
      Math.sin((1 - s) * (2.2 + twist * 0.45) * TAU - u * TAU * 2 + seedPhase) *
      seedFlip;
    return [x, wave];
  };

  const slipTaper = (s: number): number => {
    const tail = Math.pow(s, 1.3);
    const nosePinch = s > 0.86 ? 1 - 0.58 * Math.pow((s - 0.86) / 0.14, 2) : 1;
    return tail * nosePinch;
  };

  // Outer slipstream band painted secondary -> primary so the rear wake carries secondary and the front carries primary.
  fx.ribbon({
    name: 'slipstream',
    dur: PERIOD,
    path: slipPath(L),
    width: (u) => {
      const spd = liveSpeed();
      if (spd <= 0.01) return 0;
      const breath = calm ? 1 : 1 + 0.06 * Math.sin(u * TAU * 3 + seedPhase);
      return ribbonW * breath * Math.min(1.35, 0.45 + 0.55 * spd);
    },
    taper: slipTaper,
    color: ['secondary', 'secondary', 'primary', 'primary'],
    alpha: (u) => (liveSpeed() <= 0.01 ? 0 : flat ? 1 : 0.92 + 0.06 * Math.sin(u * TAU * 2)),
    glow: soft ? 0.72 : 0.1,
    segments: 28,
    close: ribbonClose,
  });

  // Hot inner needle core inside the slipstream, running from primary into bright core right behind the arrow.
  fx.ribbon({
    name: 'slipstream',
    dur: PERIOD,
    path: slipPath(L * 0.76),
    width: (u) => {
      const spd = liveSpeed();
      if (spd <= 0.01) return 0;
      const coreShare = flat ? 0.34 : 0.42;
      const breath = calm ? 1 : 1 + 0.08 * Math.cos(u * TAU * 3 + seedPhase);
      return ribbonW * coreShare * breath * Math.min(1.35, 0.45 + 0.55 * spd);
    },
    taper: slipTaper,
    color: ['primary', 'core', 'core'],
    alpha: () => (liveSpeed() <= 0.01 ? 0 : 1),
    glow: soft ? 1 : 0.2,
    segments: 24,
    close: ribbonClose,
  });

  // ---- 2. Twin helical fletching air-vortex ribbons corkscrewing backward around the slipstream.
  if (vortexAmp > 0.005) {
    const vortexLen = L * 0.95;
    const vortexW = Math.max(0.058, ribbonW * (pixel ? 0.32 : flat ? 0.4 : 0.35));
    const pixelLift = pixel ? 1.2 : 1;
    const calmVortex = calm ? 0.72 : 1;
    for (let v = 0; v < 2; v++) {
      const phase = seedPhase + v * Math.PI;
      const strandSign = (v === 0 ? 1 : -1) * seedFlip;
      fx.ribbon({
        name: 'vortex',
        dur: PERIOD,
        path: (s, u) => {
          const spd = Math.max(0.25, liveSpeed());
          const effLen = vortexLen * (0.35 + 0.65 * Math.min(1.4, spd));
          const x = -0.06 - (1 - s) * effLen;
          // Strictly 0 at both ends (no forked tail): tight at fletching (s=1), full swirl mid-wake, needle-closed at tail (s=0).
          const env = Math.pow(Math.sin(s * Math.PI), 0.72) * (0.55 + 0.65 * (1 - s));
          const spinRate = calm ? 1 : 2;
          const ang = (1 - s) * twist * Math.PI - u * TAU * spinRate + phase;
          const y = vortexAmp * pixelLift * calmVortex * seedScale * env * Math.sin(ang) * strandSign;
          return [x, y];
        },
        width: (u) => {
          const spd = liveSpeed();
          if (spd <= 0.01) return 0;
          const pulse = calm ? 1 : 1 + 0.1 * Math.sin(u * TAU * 2 + phase);
          return vortexW * pulse * Math.min(1.25, 0.45 + 0.55 * spd);
        },
        taper: (s) => Math.sin(s * Math.PI) * (0.3 + 0.7 * Math.pow(s, 0.55)),
        color: ['secondary', 'accent', 'accent', 'primary'],
        alpha: () => (liveSpeed() <= 0.01 ? 0 : flat ? 1 : 0.88),
        glow: soft ? 0.84 : 0.12,
        segments: 28,
        close: ribbonClose,
      });
    }
  }

  // ---- 3. Swept aerodynamic air-cut chevrons gliding backward down the slipstream.
  if (chevronCount >= 1) {
    const calmChev = calm ? 0.84 : 1;
    const chevBaseX = (0.34 + W * 0.54) * (flat ? 1.05 : 1) * calmChev;
    const chevBaseY = (0.28 + W * 0.48 + vortexAmp * 0.34) * (flat ? 1.04 : 1) * calmChev;
    const chevSeedShift = (seedPhase / TAU) * 0.35;
    for (let k = 0; k < chevronCount; k++) {
      const offset = (k / chevronCount + chevSeedShift) % 1;
      const cuAt = (u: number): number => (u + offset) % 1;
      fx.shape(airChevron, {
        name: 'chevrons',
        dur: PERIOD,
        pos: (u) => {
          const cu = cuAt(u);
          const spd = Math.max(0.25, liveSpeed());
          const effLen = L * 0.82 * (0.35 + 0.65 * Math.min(1.4, spd));
          const travel = cu * 0.66 + ease.outCubic(cu) * 0.34;
          return [-0.12 - travel * effLen, 0];
        },
        size: [
          (u) => {
            const cu = cuAt(u);
            if (liveSpeed() <= 0.01 || cu >= 0.88) return 0;
            const grow = cu < 0.12 ? ease.out(cu / 0.12) : 1;
            const shrink = cu > 0.58 ? Math.max(0, 1 - ease.in((cu - 0.58) / 0.3)) : 1;
            return chevBaseX * (0.78 + 0.32 * cu) * grow * shrink;
          },
          (u) => {
            const cu = cuAt(u);
            if (liveSpeed() <= 0.01 || cu >= 0.88) return 0;
            const grow = cu < 0.12 ? ease.out(cu / 0.12) : 1;
            const shrink = cu > 0.58 ? Math.max(0, 1 - ease.in((cu - 0.58) / 0.3)) : 1;
            return chevBaseY * (0.78 + 0.44 * cu) * grow * shrink;
          },
        ],
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        alpha: (u) => {
          const cu = cuAt(u);
          if (liveSpeed() <= 0.01 || cu >= 0.88) return 0;
          if (flat) return cu < 0.86 ? 1 : 0;
          const up = cu < 0.1 ? cu / 0.1 : 1;
          const down = cu > 0.5 ? Math.max(0, 1 - (cu - 0.5) / 0.38) : 1;
          return 0.88 * up * down;
        },
        glow: soft ? 0.88 : 0.12,
        p: {
          width: (u) => {
            const cu = cuAt(u);
            const base = pixel ? 0.2 : flat ? 0.24 : 0.19;
            return base * (1 - 0.42 * cu);
          },
          nose: 0.64,
          sweep: 1.22,
          span: 0.66,
          bloom: soft ? 1 : 0,
        },
        close: ribbonClose,
      });
    }
  }

  // ---- 4. Sharp leading air-cut nose cone riding right at the arrow head (0, 0).
  const headX = (0.32 + W * 0.48) * headSize;
  const headY = (0.24 + W * 0.44) * headSize;
  if (soft) {
    fx.shape(glow, {
      name: 'headCut',
      dur: PERIOD,
      pos: [0.02, 0],
      size: [
        (u) => headX * 1.45 * (1 + (calm ? 0.03 : 0.08) * Math.sin(u * TAU * 3)),
        (u) => headY * 1.15 * (1 + (calm ? 0.03 : 0.08) * Math.sin(u * TAU * 3)),
      ],
      color: 'primary',
      color2: 'core',
      alpha: () => (liveSpeed() <= 0.01 ? 0 : 0.52),
      glow: 1,
      p: { power: 2.2 },
      close: headClose,
    });
  }
  fx.shape(airChevron, {
    name: 'headCut',
    dur: PERIOD,
    pos: [0.06, 0],
    size: [
      (u) => (liveSpeed() <= 0.01 ? 0 : headX * (1 + (calm ? 0.03 : 0.09) * Math.sin(u * TAU * 3))),
      (u) => (liveSpeed() <= 0.01 ? 0 : headY * (1 + (calm ? 0.03 : 0.07) * Math.cos(u * TAU * 3))),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: () => (liveSpeed() <= 0.01 ? 0 : 1),
    glow: soft ? 1 : 0.18,
    p: {
      width: pixel ? 0.28 : flat ? 0.32 : 0.26,
      nose: 0.68,
      sweep: 1.15,
      span: 0.64,
      bloom: soft ? 1 : 0,
    },
    close: headClose,
  });

  // ---- 5. Fast parallel wind-shear streak dashes peeling backward into world space.
  // Max life 0.25 s divides PERIOD (1.0 s) exactly so the stream loops seamlessly.
  const gateParticle = (p: Particle): void => {
    const spd = liveSpeed();
    if (spd < 0.02) {
      p.size = 0;
      p.alpha = 0;
    } else if (spd < 0.99) {
      p.size *= 0.4 + 0.6 * clamp01(spd);
    }
  };

  if (dashRate > 0) {
    fx.sprites({
      name: 'airDashes',
      sprite: 'spark',
      dur: PERIOD,
      rate: dashRate * (calm ? 0.5 : 1) * n,
      life: [0.16, 0.25],
      world: true,
      from: { shape: 'box', w: L * 0.38, h: Math.max(0.32, W * 1.55 + vortexAmp * 1.3), at: [-L * 0.24, 0] },
      dir: BACK,
      spread: 0.1,
      speed: calm ? [L * 0.5, L * 0.82] : [L * 0.72, L * 1.2],
      drag: 2.6,
      gravity: 0.35,
      size: [0.052 * chunkBalance, 0.074 * chunkBalance],
      aspect: [3.4, 5.4],
      rot: 'velocity',
      sizeOver: keys([0, 0.5], [0.18, 1], [0.76, 0.65], [1, 0]),
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? keys([0, 1], [0.82, 1], [1, 0]) : fade(0.08, 0.36),
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.94 : 0.14,
      each: gateParticle,
      close: particleClose,
    });
  }

  // ---- 6. Light feather flecks and air motes shaken loose behind the arrow, falling under real gravity.
  // Max life 0.5 s divides PERIOD (1.0 s) exactly so the stream loops seamlessly.
  if (fleckRate > 0) {
    fx.sprites({
      name: 'flecks',
      sprite: 'shard',
      dur: PERIOD,
      rate: fleckRate * (calm ? 0.55 : 1) * n,
      life: [0.28, 0.5],
      world: true,
      from: { shape: 'box', w: L * 0.34, h: Math.max(0.36, W * 1.4 + vortexAmp * 1.15), at: [-L * 0.24, 0] },
      dir: BACK,
      spread: 0.58,
      speed: calm ? [L * 0.24, L * 0.48] : [L * 0.32, L * 0.65],
      drag: 2.0,
      gravity: 2.8,
      wobble: calm ? undefined : { amp: 0.12, freq: 3.0 },
      size: [0.068 * chunkBalance, 0.104 * chunkBalance],
      aspect: [1.35, 1.9],
      rot: [0, TAU],
      spin: calm ? 0 : [-4.5, 4.5],
      sizeOver: keys([0, 0.45], [0.16, 1], [0.74, 0.78], [1, 0]),
      alpha: flat ? 1 : 0.96,
      alphaOver: flat ? keys([0, 1], [0.84, 1], [1, 0]) : fade(0.08, 0.35),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.8 : 0.08,
      each: gateParticle,
      close: particleClose,
    });
  }

  // ---- 7. Subtle travelling point light at the arrow head for lit hosts.
  fx.light({
    name: 'light',
    dur: PERIOD,
    color: 'primary',
    radius: 2.2 + L * 0.32,
    intensity: (u) => (0.65 + 0.12 * Math.sin(u * TAU * 3)) * Math.sqrt(n) * clamp01(liveSpeed()),
    close: { alpha: keys([0, 1], [0.45, 0]) },
  });

  // Crisp high-pitched arrow flight whistle, settling smoothly on stop.
  fx.sound('whoosh', { loop: true, volume: 0.36, pitch: 1.48 });
  fx.sound('whoosh', { when: 'stop', volume: 0.24, pitch: 0.92 });
}

export default defineEffect({
  id: 'trail.arrow',
  title: 'Arrow trail',
  category: 'trail',
  kind: 'trail',
  objects: [],
  use: 'A taut aerodynamic slipstream with helical fletching vortices, swept air chevrons and wind flecks behind a flying arrow or bolt. Attach facing +x (live speed via handle.set("speed", n)) and call stop() on impact.',
  find: {
    en: ['arrow trail', 'arrow slipstream', 'bow trail', 'bolt trail', 'archery trail', 'projectile trail', 'wind wake', 'fletching trail', 'dart trail', 'flight streak'],
    zh: ['箭矢拖尾', '弓箭拖尾', '箭尾气流', '羽箭尾迹', '箭道', '飞行尾迹', '弩箭拖尾'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.02,
  extent: 2.15,
  extentMax: 4.8,
  center: [-1.55, 0],
  elemental: true,
  params: {
    length: { default: 3.35, min: 1.5, max: 5.4, about: 'Length of the central slipstream and wake stretching behind the arrow, in units.' },
    width: { default: 0.28, min: 0.12, max: 0.52, about: 'Width of the central arrow slipstream ribbon in units.' },
    vortex: { default: 0.32, min: 0, max: 0.58, about: 'Amplitude of the twin helical fletching air-vortex ribbons weaving down the wake, in units; 0 for none.' },
    twist: { default: 2.2, min: 0.8, max: 4.5, about: 'Number of helical half-turns the flanking air-vortex ribbons make along the wake.' },
    chevrons: { default: 3, min: 0, max: 5, about: 'Swept aerodynamic air-cut chevrons gliding backward along the trail; 0 for none.' },
    headSize: { default: 1, min: 0.45, max: 1.75, about: 'Size of the sharp leading air-cut chevron cone riding at the arrow head.' },
    airDashes: { default: 24, min: 0, max: 48, about: 'Fast parallel wind-shear streak dashes peeling backward into the wake per second; 0 for none.' },
    flecks: { default: 14, min: 0, max: 32, about: 'Light feather flecks and air motes shaken loose behind the arrow per second; 0 for none.' },
  },
  variants: {
    hunting: {
      about: 'A crisp, understated steel-blue hunting arrow wake: slender needle slipstream, tight vortices and a few stray feather flecks.',
      colors: ['#389cff', '#1a4278', '#22d4b8'],
      params: { length: 2.8, width: 0.23, vortex: 0.18, chevrons: 2, headSize: 0.9, airDashes: 22, flecks: 14 },
    },
    piercing: {
      about: 'A supersonic armor-piercing bolt wake: long razor-tight cyan-and-gold streak packed with swept shock chevrons and high-speed dashes.',
      colors: ['#22d8ff', '#1652cc', '#ffe652'],
      speed: 1.45,
      params: { length: 4.5, width: 0.24, vortex: 0.18, twist: 3.6, chevrons: 5, headSize: 1.45, airDashes: 44, flecks: 0 },
      parts: { flecks: { off: true } },
      pitch: 1.35,
    },
    fireArrow: {
      about: 'A blazing incendiary arrow wake: thick amber-crimson slipstream with rising glowing flecks and no chevrons.',
      colors: ['#ff6b1a', '#a8190d', '#ffe04d'],
      gravity: -0.6,
      params: { length: 3.7, width: 0.44, vortex: 0.36, twist: 1.6, chevrons: 0, headSize: 1.25, airDashes: 34, flecks: 30 },
      parts: { chevrons: { off: true } },
      pitch: 0.85,
    },
    frostBolt: {
      about: 'A crystalline ice-arrow slipstream: icy blue and violet ribbons with wide slow-turning vortices and frosty star shards.',
      colors: ['#4ee2ff', '#4b45d6', '#b89eff'],
      speed: 0.78,
      shapes: { spark: 'diamond', shard: 'star' },
      params: { length: 3.4, width: 0.34, vortex: 0.42, twist: 1.4, chevrons: 4, headSize: 1.2, airDashes: 18, flecks: 22 },
      pitch: 1.2,
    },
    venom: {
      about: 'A venomous hunter arrow wake: vivid toxic-green slipstream with heavy drooping flecks, wide coiled vortices and no leading head cut.',
      colors: ['#36e848', '#156e28', '#d4ff47'],
      gravity: 1.8,
      params: { length: 3.2, width: 0.36, vortex: 0.4, twist: 2.8, chevrons: 2, airDashes: 12, flecks: 28 },
      parts: { headCut: { off: true } },
      pitch: 0.9,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
