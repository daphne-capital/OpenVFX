import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { fallingRaindrop, glazedClayJar, wetTileRing } from '../../shapes/water-rain-cistern-ripple.ts';

type Param =
  | 'dropSize'
  | 'jarGlaze'
  | 'fallSpeed'
  | 'jarScale'
  | 'beadCount'
  | 'ringSpread'
  | 'dropHeight'
  | 'spray';

const DURATION = 1.55;
const UP = Math.PI / 2;

/** Matches glazedClayJar's half-width profile so water beads hug the curved clay exterior exactly. */
function jarProfile(yLocal: number): number {
  const t = clamp01((yLocal + 0.58) / 1.1);
  const belly = 0.28 + 0.25 * Math.sin(t * Math.PI * 0.92);
  const neckPinch = -0.14 * Math.exp(-(((t - 0.84) / 0.12) ** 2));
  const lipFlare = 0.085 * Math.exp(-(((t - 0.97) / 0.065) ** 2));
  return Math.min(0.56, Math.max(0.16, belly + neckPinch + lipFlare));
}

/** Builds a curved exterior runnel path sliding from the glazed jar lip down to the foot on the roof tiles. */
function makeRunnelPath(
  jarY: number,
  jarQuad: number,
  laneFrac: number,
  wobbleSeed: number,
): (s: number, u: number) => Vec2 {
  return (s: number): Vec2 => {
    const yLocal = 0.49 - 1.07 * s;
    const prof = jarProfile(yLocal);
    const wiggle = 0.032 * Math.sin(s * Math.PI * 2.5 + wobbleSeed * TAU) * Math.sin(s * Math.PI);
    const xLocal = (laneFrac * 0.92 + wiggle) * prof;
    return [xLocal * jarQuad, jarY + yLocal * jarQuad];
  };
}

/** Shared builder for both standard and reduced-motion playback. */
function buildCistern(fx: Fx<Param>, calm: boolean): void {
  const dropScale = fx.p.dropSize;
  const glaze = fx.p.jarGlaze;
  const fallSpeed = fx.p.fallSpeed * (calm ? 0.72 : 1);
  const jarScale = fx.p.jarScale;
  const beads = Math.round(fx.p.beadCount);
  const ringSpread = fx.p.ringSpread;
  const dropHeight = fx.p.dropHeight;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // Upright clay rain jar stands centered on the flat roof tiles.
  const jarY = -0.32;
  const jarQuad = 1.38 * jarScale;
  const lipY = jarY + 0.5 * jarQuad;
  const footY = jarY - 0.57 * jarQuad;
  const lipImpactX = -0.14 * jarQuad;

  // Pacing: drop falls -> hits lip -> three beads run down curved belly -> dark wet ring gathers on tiles.
  const tHit = Math.min(0.44, Math.max(0.16, 0.28 / fallSpeed));
  const runDur = Math.min(0.68, Math.max(0.38, 0.56 / Math.sqrt(fallSpeed)));
  const tPool = tHit + runDur * 0.58;
  const poolStart = Math.max(tHit + 0.08, tPool - 0.05);
  const poolDur = Math.max(0.42, 1.4 - poolStart);

  // 1. Dark wet ring gathering on the flat roof tiles around the foot of the jar (drawn behind jar).
  const ringHalfW = (1.12 + 0.38 * ringSpread) * Math.sqrt(jarScale);
  const ringHalfH = ringHalfW * 0.44;
  fx.shape(wetTileRing, {
    name: 'tileRing',
    at: poolStart,
    dur: poolDur,
    pos: [0, footY],
    size: [ringHalfW, ringHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.24,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.95], [0.72, 0.92], [0.95, 0], [1, 0]),
    p: {
      radius: keys([0, 0.26], [0.34, 0.84], [0.74, 0.86], [0.95, 0.3], [1, 0.26]),
      inner: keys([0, 0.22], [0.24, 0.24], [0.7, 0.26], [0.94, 0.84], [1, 0.86]),
      ripple: ramp(0, 1, ease.out),
      solid: flat ? 1 : 0,
    },
  });

  // 2. Sculpted rooftop clay rain jar with rolled glazed lip, potter wheel grooves and wet ceramic sheen.
  const jarDur = 1.46;
  fx.shape(glazedClayJar, {
    name: 'clayJar',
    dur: jarDur,
    pos: [0, jarY],
    size: (u: number): number => jarQuad * (0.55 + 0.45 * ease.outCubic(clamp01(u / 0.1))),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.2,
    alpha: flat ? 1 : keys([0, 0.3], [0.08, 1], [0.78, 1], [0.94, 0], [1, 0]),
    p: {
      glaze,
      lipFlash: (u: number): number => {
        const t = u * jarDur;
        if (t < tHit - 0.02) return 0.12;
        return 0.12 + 0.88 * Math.exp(-Math.max(0, t - tHit) * 7.5);
      },
      wetRun: (u: number): number => {
        const t = u * jarDur;
        return clamp01((t - tHit) / Math.max(runDur, 0.2));
      },
      close: keys([0, 0], [0.76, 0], [0.94, 1], [1, 1]),
      solid: flat ? 1 : 0,
    },
  });

  // 3. Single gleaming first raindrop falling straight down onto the glazed lip of the clay jar.
  const dropQuad = 0.44 * dropScale;
  const startY = lipY + dropHeight;
  fx.shape(fallingRaindrop, {
    name: 'raindrop',
    dur: tHit + 0.02,
    pos: (u: number): Vec2 => {
      const fall = ease.in(clamp01(u / 0.94));
      return [lipImpactX, startY - (startY - lipY) * fall];
    },
    size: (u: number): number => {
      const popIn = ease.out(clamp01(u / 0.15));
      const vanish = u > 0.94 ? 0 : 1;
      return dropQuad * popIn * vanish;
    },
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0 : 0.55,
    p: {
      radius: 0.42,
      stretch: 1.08 + 0.28 * Math.min(fallSpeed, 1.6),
      solid: flat ? 1 : 0,
    },
  });

  // 4. Crisp splash ring snapping open right on the glazed jar lip at impact, plus a soft tile-pool ripple ring.
  const lipRingSize = (0.48 + 0.22 * dropScale) * Math.sqrt(jarScale);
  if (flat) {
    fx.shape(solidRing, {
      name: 'lipSplash',
      at: tHit,
      dur: 0.28,
      pos: [lipImpactX, lipY],
      size: [lipRingSize, lipRingSize * 0.48],
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.18, 0.9, ease.outCubic),
        width: keys([0, 0.16 * Math.sqrt(chunk)], [0.55, 0.08 * Math.sqrt(chunk)], [0.92, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'lipSplash',
      at: tHit,
      dur: 0.28,
      pos: [lipImpactX, lipY],
      size: [lipRingSize * 1.15, lipRingSize * 0.55],
      color: 'accent',
      color2: 'core',
      glow: 0.88,
      alpha: keys([0, 0.2], [0.16, 0.95], [0.9, 0], [1, 0]),
      p: {
        radius: ramp(0.16 / 1.15, 0.86 / 1.15, ease.outCubic),
        width: ramp(0.15 / 1.15, 0.03 / 1.15),
        bloom: 0.75,
      },
    });
  }

  // 5. Three (or beadCount) distinct gleaming water beads bursting off the lip and sliding down the curved exterior
  //    with thin glistening wet trickle trails behind each bead.
  const beadW = (0.072 + 0.042 * dropScale) * Math.sqrt(jarScale) * (flat ? 1.15 : 1);
  const beadQuad = (0.19 + 0.09 * dropScale) * Math.sqrt(jarScale);
  for (let i = 0; i < beads; i++) {
    const laneFrac = beads === 1 ? 0 : -0.78 + (1.56 * i) / (beads - 1);
    const delay = (i % 2) * 0.04 + fx.rand.next() * 0.025;
    const seed = fx.rand.next();
    const path = makeRunnelPath(jarY, jarQuad, laneFrac, seed);
    fx.ribbon({
      name: 'runnels',
      at: tHit + 0.01 + delay,
      dur: runDur,
      path,
      head: ramp(0.04, 1, ease.inOut),
      tail: keys([0, 0], [0.42, 0.05], [0.92, 0.98], [1, 1]),
      width: keys([0, beadW * 0.5], [0.22, beadW * 0.85], [0.76, beadW * 0.58], [1, 0]),
      taper: (s: number): number => (0.35 + 0.65 * clamp01(s) ** 1.3) * Math.sin(clamp01(s) * Math.PI) ** 0.35,
      color: ['accent', 'primary', 'core'],
      alpha: 1,
      glow: flat ? 0 : 0.78,
      segments: 16,
    });
    // Distinct plump gleaming water bead riding the head of each trickle down the glazed clay exterior.
    fx.shape(fallingRaindrop, {
      name: 'runnels',
      at: tHit + 0.01 + delay,
      dur: runDur * 0.94,
      pos: (u: number): Vec2 => path(ease.inOut(clamp01(u)), u),
      size: (u: number): number => {
        const s = ease.out(clamp01(u / 0.14)) * (1 - ease.in(clamp01((u - 0.82) / 0.18)));
        return flat && s < 0.18 ? 0 : beadQuad * s;
      },
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: flat ? 0 : 0.72,
      p: { radius: 0.44, stretch: 1.15, solid: flat ? 1 : 0 },
    });
  }

  // 6. Tiny rebound splash droplets popping off the glazed lip on impact and falling under real gravity.
  if (fx.p.spray > 0) {
    fx.sprites({
      name: 'spray',
      sprite: 'drop',
      at: tHit,
      count: fx.p.spray * k,
      emit: 0.05,
      life: [0.24, 0.44],
      from: { shape: 'ring', r: 0.14 * jarScale, at: [lipImpactX, lipY] },
      dir: UP,
      spread: 2.1,
      speed: calm ? [0.65, 1.35] : [1.05, 2.35],
      gravity: 5.8,
      drag: 1.5,
      size: [0.058 * Math.sqrt(dropScale), 0.105 * Math.sqrt(dropScale)],
      aspect: [1.25, 1.8],
      sizeOver: flat
        ? keys([0, 0.4], [0.16, 1], [0.74, 0.82], [1, 0])
        : keys([0, 0.4], [0.16, 1], [0.8, 0.7], [1, 0.15]),
      alphaOver: flat ? undefined : fade(0.08, 0.34),
      color: ['core', 'primary', 'accent'],
      glow: flat ? 0 : 0.7,
    });
  }

  // Subtle wet sky-glint light pulse on lip strike.
  fx.light({
    name: 'lipSplash',
    at: tHit,
    dur: 0.48,
    pos: [lipImpactX, lipY],
    color: 'accent',
    intensity: keys([0, 0.15], [0.16, calm ? 0.75 : 1.25], [1, 0]),
    radius: 2.2 * jarScale,
  });

  // Crisp water-drop feel and layered rooftop catchment sounds.
  fx.feel(calm ? { hitstop: 12 } : { hitstop: 16 });
  fx.sound('pop', { at: tHit, pitch: 1.48, volume: 0.62 });
  fx.sound('sparkle', { at: tHit + 0.09, pitch: 1.24, volume: 0.4 });
  fx.sound('rain', { at: tPool, pitch: 0.86, volume: 0.34 });
}

export default defineEffect({
  id: 'water.rain-cistern-ripple',
  title: 'Rooftop rain jar drop',
  category: 'water',
  kind: 'drops',
  objects: ['clayJar'],
  source: 'rain-cistern-ripple/rooftop-jar-first-drop',
  use: 'A single raindrop strikes the glazed lip of a rooftop clay jar, splits into beads running down the curved outside and gathers in a dark wet ring on the tiles. Play it on a cistern, jar or rooftop prop.',
  find: {
    en: [
      'rain cistern',
      'rooftop rain jar',
      'clay jar drop',
      'water bead trickle',
      'wet tile ring',
      'raindrop splash',
      'ceramic glaze',
      'first raindrop',
    ],
    zh: ['雨水缸', '屋顶陶罐', '雨滴落唇', '水珠滑落', '湿润水环', '陶罐水纹'],
  },
  events: ['water.splash', 'footstep'],
  timing: 'once',
  duration: DURATION,
  center: [0, 0.2],
  extent: 2.2,
  // At dropHeight 1.75 + jarScale 1.35 + ringSpread 1.65, drop top sits near +2.6 and ring edges near 2.1 -> well inside 3.6.
  extentMax: 3.6,
  elemental: true,
  params: {
    dropSize: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'Size of the first falling raindrop, its lip splash ring and the beads running down the clay jar.',
    },
    jarGlaze: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Glossiness and breadth of the wet ceramic glaze reflection shining down the side of the jar.',
    },
    fallSpeed: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'How fast the raindrop falls onto the glazed lip and how briskly the beads run down to the tiles.',
    },
    jarScale: {
      default: 1,
      min: 0.65,
      max: 1.35,
      about: 'Overall size of the rooftop clay rain jar in units.',
    },
    beadCount: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of smaller water beads bursting off the lip and running down the outside of the jar; rounded to a whole number.',
    },
    ringSpread: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'How wide the dark wet ring spreads across the flat roof tiles around the foot of the jar.',
    },
    dropHeight: {
      default: 1.15,
      min: 0.65,
      max: 1.75,
      about: 'Height above the jar lip from which the first raindrop falls, in units.',
    },
    spray: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Tiny rebound splash droplets scattered off the glazed lip on impact; 0 for none.',
    },
  },
  variants: {
    terracotta: {
      about: 'A warm sunlit Mediterranean terracotta jar struck by a clear sky-blue drop with crisp glaze and three beads.',
      colors: ['#5ec8ff', '#9e4b2e', '#d9f4ff'],
      params: { jarGlaze: 1.35, beadCount: 3 },
    },
    celadon: {
      about: 'A pale jade-glazed ceramic cistern jar catching a slow heavy raindrop with high mirror sheen and wide tile ring.',
      colors: ['#7cf0d4', '#2c6b64', '#e8fff6'],
      params: { dropSize: 1.45, jarGlaze: 1.75, fallSpeed: 0.72, ringSpread: 1.45 },
    },
    monsoonDrop: {
      about: 'A heavy storm drop slamming fast onto a slate rain jar, bursting into five brisk beads and lively lip spray.',
      colors: ['#4da6ff', '#2a3754', '#a6e4ff'],
      params: { dropSize: 1.65, fallSpeed: 1.7, beadCount: 5, spray: 26 },
    },
    duskClay: {
      about: 'A quiet evening drizzle over a compact matte clay jar with gentle twin beads and no rebound spray.',
      colors: ['#9b8cff', '#422c4a', '#ffd1a6'],
      params: { jarScale: 0.78, jarGlaze: 0.4, beadCount: 2, spray: 0 },
      parts: { spray: { off: true } },
    },
    amberGlaze: {
      about: 'A honey-glazed old-town rooftop jar catching golden dusk reflections along its lip and wide wet tile ring.',
      colors: ['#ffcb66', '#6b3a1c', '#fff4b8'],
      params: { jarGlaze: 1.65, ringSpread: 1.5, dropSize: 1.25 },
    },
    dropSheen: {
      about: 'A standalone luminous water drop falling into a bright specular splash ring and glossy glistening beads with no jar or puddle.',
      colors: ['#96eeff', '#4da8d8', '#f5fdff'],
      glow: 1.6,
      params: { dropSize: 1.65, fallSpeed: 0.6, jarScale: 0.8, beadCount: 3, dropHeight: 0.85, spray: 16 },
      parts: { clayJar: { off: true }, tileRing: { off: true } },
    },
    rockDrip: {
      about: 'A brisk coastal water drop falling onto a rock surface with lively splash spray, four trickling beads and a dark wet stone puddle ring.',
      colors: ['#74cce0', '#385260', '#e0f7ff'],
      glow: 1.05,
      params: { dropSize: 1.35, fallSpeed: 1.25, jarScale: 1.1, beadCount: 4, ringSpread: 1.45, dropHeight: 1.45, spray: 28 },
      parts: { clayJar: { off: true } },
    },
    skyRipple: {
      about: 'A single luminous water drop falling into open air and blooming into bright concentric sky-blue ripples with no jar or runnels.',
      colors: ['#1e90ff', '#1565c0', '#d6f4ff'],
      glow: 1.15,
      params: { dropSize: 1.5, fallSpeed: 1.5, jarScale: 0.85, ringSpread: 1.6, dropHeight: 1.25, spray: 0 },
      parts: {
        clayJar: { off: true },
        runnels: { off: true },
        spray: { off: true },
        raindrop: { size: 1.05, glow: 1.1 },
        lipSplash: { size: 1.55, speed: 0.52, glow: 1.15, colors: ['#38b6ff', '#ffffff'] },
        tileRing: {
          offset: [-0.164, 1.62],
          size: 1.15,
          stretch: [1.05, 1.35],
          alpha: 0.88,
          glow: 1.15,
          colors: ['#9ce6ff', '#1565c0', '#e3f7ff'],
        },
      },
    },
    sleeveStreaks: {
      about: 'A raindrop landing at the shoulder and splitting into five slender water drops with thin wet trails streaking diagonally down a curved sleeve contour.',
      colors: ['#1d8fe1', '#0f4c81', '#bfeaff'],
      glow: 0.9,
      params: { dropSize: 1.25, fallSpeed: 1.85, jarScale: 1.25, beadCount: 5, dropHeight: 0.7, spray: 0 },
      parts: {
        clayJar: { off: true },
        tileRing: { off: true },
        spray: { off: true },
        raindrop: { offset: [0, 0.45], size: 0.8 },
        lipSplash: { offset: [0, 0.45], size: 0.65, alpha: 0.7 },
        runnels: { offset: [0, 0.45], stretch: [0.72, 1.35], rotation: -0.18, speed: 0.45 },
      },
    },
    archTrickle: {
      about: 'Damp water seeping from a keystone and trickling down twin curved stone-arch runnels into a dark wet stone puddle.',
      colors: ['#639bb5', '#2a3640', '#d6ebf5'],
      glow: 0.6,
      params: { dropSize: 0.58, fallSpeed: 1.5, jarScale: 1.35, beadCount: 2, ringSpread: 1.3, dropHeight: 0.65, spray: 0 },
      parts: {
        clayJar: { off: true },
        lipSplash: { off: true },
        spray: { off: true },
        raindrop: { offset: [0.26, 0.45], size: 0.55, alpha: 0.7 },
        runnels: { offset: [0, 0.48], stretch: [1.22, 1.22], speed: 0.44, glow: 0.55 },
        tileRing: { offset: [0, -0.18], size: 0.92, stretch: [1.2, 0.72], alpha: 0.58, glow: 0.22 },
      },
    },
    metalSprayDrip: {
      about: 'A cold burst of water spray splashing a vertical metal surface and running down in four crisp steel-sheen drips.',
      colors: ['#8cb8d0', '#3d5263', '#f2fbff'],
      intensity: 1.65,
      glow: 0.9,
      params: { dropSize: 0.78, fallSpeed: 1.65, jarScale: 1.25, beadCount: 4, dropHeight: 0.65, spray: 30 },
      parts: {
        clayJar: { off: true },
        tileRing: { off: true },
        raindrop: { offset: [0.24, 0.4], size: 0.65, alpha: 0.72 },
        lipSplash: { offset: [0.24, 0.4], size: 1.2, stretch: [1.15, 1.45], glow: 0.9 },
        spray: { offset: [0.24, 0.4], size: 1.3, stretch: [1.5, 1.25], speed: 0.58, glow: 0.85 },
        runnels: { offset: [0, 0.38], stretch: [0.76, 1.4], speed: 0.42, glow: 0.88 },
      },
    },
    tileThreads: {
      about: 'Five slender shining water threads streaming diagonally down sloped roof tiles with bright silver-blue shimmer.',
      colors: ['#bfefff', '#5a88a8', '#ffffff'],
      glow: 1.35,
      params: { dropSize: 0.55, fallSpeed: 1.85, jarScale: 1.35, beadCount: 5, dropHeight: 0.65, spray: 0 },
      parts: {
        clayJar: { off: true },
        tileRing: { off: true },
        lipSplash: { off: true },
        spray: { off: true },
        raindrop: { offset: [0.32, -0.1], size: 0.52, alpha: 0.82, glow: 1.25 },
        runnels: { offset: [0, 0.34], stretch: [1.28, 1.7], rotation: -0.24, speed: 0.36, glow: 1.45 },
      },
    },
  },
  build(fx) {
    buildCistern(fx, false);
  },
  reduced(fx) {
    buildCistern(fx, true);
  },
});
