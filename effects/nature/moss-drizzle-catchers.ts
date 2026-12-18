import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bogWaterPool, sphagnumHummock } from '../../shapes/nature-moss-drizzle-catchers.ts';

type Param =
  | 'swellAmount'
  | 'beadSize'
  | 'drinkRate'
  | 'cushionScale'
  | 'tuftCount'
  | 'drizzleRate'
  | 'beadGlints'
  | 'mistAmount';

/** One drink cycle: 5/3 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon), so loops join cleanly. */
const PERIOD = 5 / 3;
/** Opening grow-in duration in seconds. */
const GROW = 0.28;
/** Release duration in seconds after stop(). */
const RELEASE = 0.55;

/** Clean release shrink curve: gentle plumped exhale then crisp draw-in to nothing before RELEASE ends. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.56)));
}

/** Shared builder for full and reduced motion (`calm`: softens swell amplitude, drizzle speed and mist wobble). */
function buildMoss(fx: Fx<Param>, calm: boolean): void {
  const { swellAmount, beadSize, cushionScale, drizzleRate, beadGlints, mistAmount } = fx.p;
  const cycles = Math.round(fx.p.drinkRate);
  const tufts = Math.round(fx.p.tuftCount);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  const hotFor = (part: string, fallback: Role): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  const effSwell = calm ? swellAmount * 0.42 : swellAmount;
  const poolW = 1.12 * cushionScale * k;
  const poolH = 0.42 * cushionScale * k;
  const poolY = -0.32 * cushionScale * k;
  const mossW = 0.94 * cushionScale * k;
  const mossH = 0.76 * cushionScale * k;
  const mossY = -0.04 * cushionScale * k;

  const flatClose = flat
    ? { size: (e: number) => (closeIn(e) < 0.28 ? 0 : closeIn(e)), alpha: (e: number) => (closeIn(e) < 0.28 ? 0 : 1) }
    : { size: closeIn };
  const shrinkOut = { size: keys([0, 1], [0.38, 0]) };

  // ---- 1. Wet bog hollow water pool (`bogPool`): reflective bog water rim below the cushion with seamless
  // concentric rainwater ripples expanding each drink cycle.
  const poolP = { cycles, swell: effSwell, solid: flat ? 1 : 0 };
  fx.shape(bogWaterPool, {
    name: 'bogPool',
    loop: false,
    dur: GROW,
    pos: [0, poolY],
    size: [(u) => poolW * (0.3 + 0.7 * ease.outCubic(u)), (u) => poolH * (0.3 + 0.7 * ease.outCubic(u))],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.9 * ease.out(u)) : 0),
    glow: soft ? 0.36 : 0,
    p: poolP,
  });
  fx.shape(bogWaterPool, {
    name: 'bogPool',
    at: GROW,
    pos: [0, poolY],
    size: [poolW, poolH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : 0.9,
    glow: soft ? 0.36 : 0,
    p: poolP,
    close: flatClose,
  });

  // ---- 2. Swelling sphagnum moss hummock (`mossCushion`): plump scalloped moss tufts that swell smoothly as they
  // drink the drizzle, crowning every leaf edge with sparkling water beads.
  const mossP = { swell: effSwell, bead: beadSize, cycles, tufts, solid: flat ? 1 : 0 };
  fx.shape(sphagnumHummock, {
    name: 'mossCushion',
    loop: false,
    dur: GROW,
    pos: [0, mossY],
    size: [(u) => mossW * (0.28 + 0.72 * ease.outBack(u)), (u) => mossH * (0.28 + 0.72 * ease.outBack(u))],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.96 * ease.out(u)) : 0),
    glow: soft ? 0.34 : 0,
    p: mossP,
  });
  fx.shape(sphagnumHummock, {
    name: 'mossCushion',
    at: GROW,
    pos: [0, mossY],
    size: [mossW, mossH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.96,
    glow: soft ? 0.34 : 0,
    p: mossP,
    close: flatClose,
  });

  // ---- 3. Fine falling bog drizzle (`drizzleDrops`): steady rain droplets settling from above onto the moss dome
  // under real downward gravity (so `gravity: 0` visibly floats them -> forces-kept).
  const dropHot = hotFor('drizzleDrops', 'accent');
  const dropSize: readonly [number, number] = pixel
    ? [0.044, 0.068]
    : flat
      ? [0.052, 0.082]
      : [0.06, 0.095];
  const dropSizeOver = flat
    ? keys([0, 0.45], [0.16, 1], [0.78, 0.85], [0.85, 0])
    : keys([0, 0.35], [0.15, 1], [0.82, 0.9], [1, 0.15]);

  fx.sprites({
    name: 'drizzleDrops',
    sprite: 'drop',
    rate: drizzleRate * n,
    life: [0.42, 0.64],
    from: { shape: 'box', w: mossW * 1.85, h: 0.38 * cushionScale * k, at: [0, 0.92 * cushionScale * k] },
    dir: Math.PI * 1.48,
    spread: 0.24,
    speed: calm ? [0.45, 0.85] : [0.85, 1.55],
    drag: 0.5,
    gravity: calm ? 3.2 : 6.2,
    size: dropSize,
    aspect: pixel ? 1 : [0.72, 1.45],
    sizeOver: dropSizeOver,
    alphaOver: flat ? fade(0, 0) : fade(0.12, 0.25),
    color: flat ? 'accent' : [dropHot, 'accent', 'primary'],
    glow: soft ? 0.78 : 0,
    close: shrinkOut,
  });

  // ---- 4. Leaf-edge dew glints (`dewGlints`): tiny bright water-bead sparkles twinkling along the swollen moss
  // tuft crown as each drop is drunk in.
  if (beadGlints >= 0.5) {
    const glintHot = hotFor('dewGlints', 'accent');
    const gScale = 0.65 + 0.42 * beadSize;
    const glintSize: readonly [number, number] = pixel
      ? [0.048 * gScale, 0.072 * gScale]
      : flat
        ? [0.056 * gScale, 0.086 * gScale]
        : [0.068 * gScale, 0.112 * gScale];
    const glintOver = flat
      ? keys([0, 0.35], [0.24, 1], [0.72, 0.7], [0.76, 0])
      : bump(0.28);

    fx.sprites({
      name: 'dewGlints',
      sprite: 'flare',
      rate: beadGlints * n,
      life: [0.45, 0.72],
      from: { shape: 'arc', r: mossW * 0.68, a0: 0.15, a1: Math.PI - 0.15, at: [0, mossY - 0.08 * cushionScale * k] },
      dir: Math.PI * 0.5,
      spread: 1.2,
      speed: calm ? [0.12, 0.3] : [0.22, 0.55],
      drag: 2.2,
      gravity: calm ? -0.4 : -0.85,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-2.2, 2.2],
      size: glintSize,
      sizeOver: glintOver,
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.35),
      color: flat ? 'accent' : [glintHot, 'accent', 'primary'],
      glow: soft ? 0.92 : 0,
      close: shrinkOut,
    });
  }

  // ---- 5. Damp bog mist wisps (`bogMist`): soft cool vapour curling off the wet moss perimeter under gentle
  // negative buoyancy, framed around the outer cushion rim so the scalloped moss dome stays unobstructed.
  if (mistAmount >= 0.5) {
    const themePuff = pixel ? 0.52 : soft ? 1.05 : 0.72;
    const pScale = (0.76 * cushionScale / Math.sqrt(chunk)) * themePuff * Math.sqrt(k);
    const puffOver = flat
      ? keys([0, 0.35], [0.22, 1.0], [0.68, 0.85], [0.76, 0.45], [0.78, 0])
      : keys([0, 0.25], [0.24, 1.12], [0.72, 1.0], [1, 0.25]);
    const puffAlpha = flat ? fade(0, 0) : keys([0, 0], [0.18, 0.56], [0.66, 0.48], [1, 0]);

    fx.sprites({
      name: 'bogMist',
      sprite: 'puff',
      rate: mistAmount * n,
      life: [0.65, 0.95],
      from: { shape: 'box', w: poolW * 1.45, h: 0.22 * cushionScale * k, at: [0, poolY + 0.14 * cushionScale * k] },
      dir: Math.PI * 0.5,
      spread: 0.95,
      speed: calm ? [0.16, 0.35] : [0.28, 0.65],
      drag: 1.6,
      gravity: calm ? -0.4 : -0.82,
      wobble: calm ? undefined : { amp: 0.06, freq: 1.6 },
      size: [0.15 * pScale, 0.24 * pScale],
      sizeOver: puffOver,
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-0.8, 0.8],
      alpha: flat ? 1 : 0.64,
      alphaOver: puffAlpha,
      color: flat ? 'secondary' : ['secondary', 'primary', 'accent'],
      glow: soft ? 0.3 : 0,
      close: shrinkOut,
    });
  }

  // ---- 6. Breathing bog cushion light & ambient rain audio cues.
  fx.light({
    name: 'mossLight',
    at: GROW,
    pos: [0, mossY + 0.18 * cushionScale * k],
    color: 'primary',
    intensity: (u) => {
      const drink = 0.5 - 0.5 * Math.cos(u * TAU * cycles);
      return (calm ? 0.45 : 0.65) + (calm ? 0.22 : 0.48) * Math.min(1.5, swellAmount) * drink;
    },
    radius: (2.2 + 0.8 * cushionScale) * k,
  });

  fx.sound('rain', { at: 0, pitch: 1.05, volume: 0.38 });

  // ---- 7. Clean stop/release bead-shake flourish (`when: 'stop'`): a brief crisp flick of dew droplets lifting
  // off the cushion as it contracts away cleanly before RELEASE finishes.
  const stopShrink = keys([0, 1], [0.68, 0.85], [1, 0]);
  fx.sprites({
    name: 'drizzleDrops',
    when: 'stop',
    sprite: 'drop',
    count: Math.max(6, Math.round(drizzleRate * 0.35)) * n,
    emit: 0.08,
    life: [0.2, 0.28],
    from: { shape: 'arc', r: mossW * 0.62, a0: 0.2, a1: Math.PI - 0.2, at: [0, mossY] },
    dir: Math.PI * 0.5,
    spread: 1.5,
    speed: calm ? [0.6, 1.2] : [1.1, 2.2],
    drag: 1.8,
    gravity: calm ? 2.8 : 5.5,
    size: dropSize,
    sizeOver: stopShrink,
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.35),
    color: flat ? 'accent' : [dropHot, 'accent', 'primary'],
    glow: soft ? 0.78 : 0,
  });
  fx.sound('pop', { when: 'stop', at: 0.02, pitch: 1.12, volume: 0.42 });
}

export default defineEffect({
  id: 'nature.moss-drizzle-catchers',
  title: 'Moss Drizzle Catchers',
  category: 'nature',
  kind: 'drops',
  objects: ['mossCushion', 'bogPool'],
  use: 'A rounded cushion of sphagnum moss sits on a wet bog hollow drinking in fine drizzle, swelling its scalloped tufts and crowning every leaf edge with beads of water. Stop when the rain clears.',
  find: {
    en: [
      'moss drizzle',
      'sphagnum cushion',
      'bog moss',
      'water beads',
      'dew moss',
      'rain catcher',
      'wet hummock',
      'moss swell',
      'peat cushion',
      'forest drizzle',
    ],
    zh: ['苔藓接雨', '泥炭藓垫', '水珠挂叶', '湿地青苔', '细雨润苔', '苔丘吸水'],
  },
  events: ['weather.rain', 'heal', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 1.55,
  center: [0, 0.08],
  // At max cushionScale 1.5, swellAmount 1.85, beadSize 1.85, all layers stay comfortably inside 2.35.
  extentMax: 2.35,
  elemental: true,
  params: {
    swellAmount: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'How deeply each scalloped sphagnum moss tuft plumps and swells outward as it drinks in the drizzle.',
    },
    beadSize: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Size and brilliance of the glistening water beads crowning the edges of every moss tuft.',
    },
    drinkRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Swelling drink cycles per loop period; rounded to a whole number so the sustained loop stays seamless.',
    },
    cushionScale: {
      default: 1.05,
      min: 0.65,
      max: 1.5,
      about: 'Overall scale of the rounded sphagnum moss cushion and wet bog water hollow below, in units.',
    },
    tuftCount: {
      default: 6,
      min: 4,
      max: 8,
      about: 'Number of scalloped moss tufts arching across the hummock dome; rounded to a whole number.',
    },
    drizzleRate: {
      default: 22,
      min: 4,
      max: 44,
      about: 'Fine falling drizzle drops settling onto the moss cushion per second.',
    },
    beadGlints: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Sparkling dew-bead highlights twinkling along the wet moss tuft edges per second; 0 for none.',
    },
    mistAmount: {
      default: 8,
      min: 0,
      max: 20,
      about: 'Soft damp bog mist wisps curling off the wet moss perimeter per second; 0 for none.',
    },
  },
  variants: {
    emeraldBog: {
      about: 'Lush peat-bog sphagnum cushion: vibrant moss green tufts, sparkling crystal dew beads and steady fine drizzle.',
      colors: ['#47d16a', '#1d5e3a', '#9eeeff'],
      params: { swellAmount: 1.35, beadSize: 1.3, drizzleRate: 28, beadGlints: 20 },
    },
    amberPeatMire: {
      about: 'Autumn copper-and-rust peat hummock: deep golden-ochre tufts drinking slowly under warm evening bog mist.',
      colors: ['#d98a2b', '#5e3819', '#ffe88c'],
      speed: 0.82,
      params: { cushionScale: 1.3, tuftCount: 8, swellAmount: 1.55, mistAmount: 16, drizzleRate: 16 },
    },
    frostDewTuft: {
      about: 'Crisp highland winter moss in cold sleet: pale mint-blue tufts, oversized icy dew beads and zero bog mist.',
      colors: ['#63e6c8', '#274d6e', '#e3f9ff'],
      speed: 1.2,
      params: { beadSize: 1.75, drinkRate: 2, drizzleRate: 36, beadGlints: 26, mistAmount: 0 },
      parts: { bogMist: { off: true } },
    },
    glossyRainThreads: {
      about: 'Fine silver rain threads glisten as they fall onto a cushion of deep green moss.',
      colors: ['#62b744', '#164934', '#c9f9ed'],
      params: { drizzleRate: 42, beadSize: 0.58, beadGlints: 6, mistAmount: 0, tuftCount: 8, swellAmount: 0.65 },
      parts: {
        drizzleDrops: {
          colors: ['#83d5eb', '#b8f4ff', '#f3ffff'],
          size: 1.7,
          stretch: [0.37, 1.52],
          offset: [0, -0.12],
        },
      },
    },
    quietSprinkle: {
      about: 'A small compact cushion sipping a gentle sprinkle: subtle swell, tiny beads and calm sparse rain with no glints.',
      colors: ['#82c94b', '#395725', '#d9ffb3'],
      params: { cushionScale: 0.75, swellAmount: 0.45, beadSize: 0.65, drizzleRate: 8, beadGlints: 0, mistAmount: 4 },
      parts: { dewGlints: { off: true } },
    },
  },
  source: 'moss-drizzle-catchers/hummock-bead-swell',
  build(fx) {
    buildMoss(fx, false);
  },
  reduced(fx) {
    buildMoss(fx, true);
  },
});
