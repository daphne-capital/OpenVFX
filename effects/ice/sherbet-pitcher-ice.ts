import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  pitcherDripPool,
  pitcherSweatBeads,
  sherbetPitcherVessel,
} from '../../shapes/ice-sherbet-pitcher-ice.ts';

type Params =
  | 'beadCount'
  | 'dripSpeed'
  | 'glassClarity'
  | 'pitcherScale'
  | 'beadSize'
  | 'iceCubes'
  | 'chillMist'
  | 'dripDrops';

/** Seamless 2 s sustained cycle (30 frames at 15 fps toon, 24 at 12 fps pixel). */
const PERIOD = 2;
/** Opening chill-in duration before the sustained loop hands over cleanly (past attack = 0.2 s). */
const OPEN = 0.32;
/** Clean release duration after stop(). */
const RELEASE = 0.55;

/** Shared builder for active chilled pitcher and reduced-motion (`calm`) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const beads = Math.round(fx.p.beadCount);
  const cycles = Math.round(fx.p.dripSpeed);
  const clarity = fx.p.glassClarity;
  const sc = fx.p.pitcherScale;
  const bSize = fx.p.beadSize;
  const ice = fx.p.iceCubes;
  const mist = fx.p.chillMist;
  const drops = fx.p.dripDrops;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Pitcher geometry in world units: foot rests on counter at y = 0, lip reaches y = H.
  const quadHalf = 1.28 * sc;
  const vesselCenterY = 0.74 * quadHalf; // Aligns uv.y = -0.74 right onto y = 0!
  const H = 1.46 * quadHalf;
  const bellyHalfW = 0.56 * quadHalf;

  // Clean flat-theme release curves: beads clear first, pitcher shrinks down onto counter, pool zips shut well before 0.55 s.
  const closeBeads = (e: number): number => {
    const v = 1 - ease.in(Math.min(1, e / 0.36));
    return v < 0.14 ? 0 : v;
  };
  const closeVessel = (e: number): number => {
    const v = 1 - ease.in(Math.min(1, Math.max(0, (e - 0.08) / 0.42)));
    return flat && v < 0.2 ? 0 : Math.max(0, v);
  };
  const closePool = (e: number): number => {
    const v = 1 - ease.in(Math.min(1, Math.max(0, (e - 0.14) / 0.40)));
    return v < 0.22 ? 0 : Math.max(0, v);
  };
  const shrinkParticle = { size: keys([0, 1], [0.34, 0]) };

  // ---- 1. Countertop condensation drip pool hugging the pitcher foot (part: 'baseCoaster')
  const poolW = 1.06 * sc;
  const poolH = poolW * 0.34;
  fx.shape(pitcherDripPool, {
    name: 'baseCoaster',
    loop: false,
    dur: OPEN,
    pos: [0, 0.02],
    size: [
      (u) => poolW * (0.35 + 0.65 * ease.outBack(u)),
      (u) => poolH * (0.35 + 0.65 * ease.outBack(u)),
    ],
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.4,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { cycles, phase, solid: flat ? 1 : 0 },
    close: { size: closePool, alpha: keys([0, 1], [0.46, 1], [0.56, 0]) },
  });
  fx.shape(pitcherDripPool, {
    name: 'baseCoaster',
    at: OPEN,
    dur: PERIOD,
    pos: [0, 0.02],
    size: [poolW, poolH],
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.4,
    p: { cycles, phase, solid: flat ? 1 : 0 },
    close: { size: closePool, alpha: keys([0, 1], [0.46, 1], [0.56, 0]) },
  });
  fx.light({
    name: 'baseCoaster',
    at: OPEN,
    dur: PERIOD,
    pos: [0, H * 0.48],
    color: 'primary',
    intensity: (u) => (calm ? 0.35 : 0.35 + 0.28 * (0.5 + 0.5 * Math.sin(u * cycles * TAU + phase * TAU))),
    radius: 2.2 * sc + 0.8,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- 2. Chilled glass sherbet pitcher with liquid, ice cubes & frost veil (part: 'pitcherBody')
  const vesselParams = {
    clarity,
    ice,
    phase,
    solid: flat ? 1 : 0,
  };
  fx.shape(sherbetPitcherVessel, {
    name: 'pitcherBody',
    loop: false,
    dur: OPEN,
    pos: [0, vesselCenterY],
    size: [quadHalf, quadHalf],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.35,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...vesselParams, progress: ramp(0.22, 1, ease.outCubic) },
    close: { size: (e) => (e >= 0.52 ? 0 : 1), p: { progress: closeVessel } },
  });
  fx.shape(sherbetPitcherVessel, {
    name: 'pitcherBody',
    at: OPEN,
    dur: PERIOD,
    pos: [0, vesselCenterY],
    size: [quadHalf, quadHalf],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.35,
    p: { ...vesselParams, progress: 1 },
    close: { size: (e) => (e >= 0.52 ? 0 : 1), p: { progress: closeVessel } },
  });

  // ---- 3. Blooming & sliding condensation sweat beads with clear tracks (part: 'sweatBeads')
  const beadParams = {
    beads,
    cycles,
    beadScale: bSize,
    phase,
    calm: calm ? 1 : 0,
    solid: flat ? 1 : 0,
  };
  fx.shape(pitcherSweatBeads, {
    name: 'sweatBeads',
    loop: false,
    at: OPEN * 0.35,
    dur: OPEN * 0.65,
    pos: [0, vesselCenterY],
    size: [quadHalf, quadHalf],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0 : 0.72,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...beadParams, progress: ramp(0.15, 1, ease.outCubic) },
    close: { size: (e) => (e >= 0.38 ? 0 : 1), p: { progress: closeBeads } },
  });
  fx.shape(pitcherSweatBeads, {
    name: 'sweatBeads',
    at: OPEN,
    dur: PERIOD,
    pos: [0, vesselCenterY],
    size: [quadHalf, quadHalf],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0 : 0.72,
    p: { ...beadParams, progress: 1 },
    close: { size: (e) => (e >= 0.38 ? 0 : 1), p: { progress: closeBeads } },
  });

  // ---- 4. Cool chilled vapour wisps curling off the cold glass mouth (part: 'frostMist')
  // Lives divide PERIOD (2 s): 1 s, so sustained loop closes seamlessly.
  if (mist > 0) {
    const n = fx.intensity;
    const mistScale = (0.72 + 0.35 * mist) * sc;
    const mistSizeOver = pix ? keys([0, 0.35], [0.25, 1], [0.75, 0.7], [1, 0]) : bump(0.32);
    const mistAlphaOver = pix ? undefined : fade(0.15, 0.5);

    fx.sprites({
      name: 'frostMist',
      at: OPEN,
      sprite: 'puff',
      rate: (4 + 4.5 * mist) * n,
      life: [0.65, 1],
      from: { shape: 'box', w: bellyHalfW * 1.15, h: 0.18 * sc, at: [0, H * 1.03] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: [0.24 * sc, 0.56 * sc],
      drag: 1.5,
      gravity: -0.9,
      size: [0.085 * mistScale, 0.145 * mistScale],
      sizeOver: mistSizeOver,
      alphaOver: mistAlphaOver,
      wobble: { amp: 0.08, freq: 1.1 },
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.35,
      close: shrinkParticle,
    });

    fx.sprites({
      name: 'frostMist',
      at: OPEN,
      sprite: 'mote',
      rate: (4 + 4 * mist) * n,
      life: [0.55, 1],
      from: { shape: 'box', w: bellyHalfW * 1.8, h: H * 0.6, at: [0, H * 0.55] },
      dir: Math.PI / 2,
      spread: 0.7,
      speed: [0.18 * sc, 0.45 * sc],
      drag: 1.2,
      gravity: -0.85,
      size: [0.052 * sc, 0.085 * sc],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.75, 0.65], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.12, 0.45),
      wobble: { amp: 0.07, freq: 1.3 },
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.72,
      close: shrinkParticle,
    });
  }

  // ---- 5. Heavy condensation drops detaching off the pitcher foot & splashing on stop (part: 'fallingDrops')
  // Real positive gravity so drops fall crisply into the counter pool and respond to gravity: 0 & floor.
  if (drops > 0) {
    const n = fx.intensity;
    const dropSize = pix ? ([0.062 * sc, 0.095 * sc] as const) : ([0.068 * sc, 0.105 * sc] as const);

    fx.sprites({
      name: 'fallingDrops',
      at: OPEN,
      sprite: 'drop',
      rate: drops * n,
      life: [0.28, 0.5],
      from: { shape: 'box', w: bellyHalfW * 1.4, h: 0.25 * sc, at: [0, H * 0.34] },
      dir: -Math.PI / 2,
      spread: 0.65,
      speed: [0.35 * sc, 0.85 * sc],
      drag: 0.5,
      gravity: 6.2,
      size: dropSize,
      aspect: pix ? [1, 1.35] : [1.4, 2.2],
      sizeOver: keys([0, 0.65], [0.2, 1], [0.76, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.3),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 0.65,
      close: shrinkParticle,
    });

    // Final crisp splash of chilled droplets on stop().
    fx.sprites({
      name: 'fallingDrops',
      when: 'stop',
      sprite: 'drop',
      count: Math.max(3, Math.round(drops * 0.6 * Math.sqrt(n))),
      emit: 0.05,
      life: [0.18, 0.30],
      from: { shape: 'box', w: bellyHalfW * 1.4, h: 0.2 * sc, at: [0, H * 0.22] },
      dir: Math.PI / 2,
      spread: 1.6,
      speed: [0.8 * sc, 1.6 * sc],
      drag: 1.5,
      gravity: 6.5,
      size: dropSize,
      aspect: pix ? [1, 1.3] : [1.3, 2.0],
      sizeOver: keys([0, 0.7], [0.25, 1], [0.75, 0.6], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.65,
    });
  }

  // ---- Audio (glass ice clink + gentle chill shimmer + final droplet pop)
  fx.sound('sparkle', { volume: 0.45, pitch: 1.35 });
  fx.sound('rain', { loop: true, volume: 0.2, pitch: 1.25 });
  fx.sound('pop', { when: 'stop', volume: 0.42, pitch: 1.3 });
}

export default defineEffect({
  id: 'ice.sherbet-pitcher-ice',
  title: 'Sherbet Pitcher Ice',
  category: 'ice',
  kind: 'drops',
  objects: ['baseCoaster', 'pitcherBody'],
  source: 'sherbet-pitcher-ice/sherbet-pitcher-bead-line',
  use: 'A chilled market sherbet pitcher sweats in warm air: condensation droplets bloom across the glass, grow heavy and slide down in clear tracks into a counter drip ring. Place on the table or counter.',
  find: {
    en: [
      'sherbet pitcher',
      'condensation',
      'sweat beads',
      'chilled glass',
      'iced drink',
      'water beads',
      'frost pitcher',
      'ice cubes',
      'drip line',
      'cold jug',
    ],
    zh: ['冰镇果子露', '冷凝水珠', '冰水壶', '冰块', '玻璃结露', '冷饮壶', '水珠滑落'],
  },
  events: ['debuff.freeze', 'heal'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.25,
  center: [0, 1.0],
  extentMax: 3.4,
  params: {
    beadCount: {
      default: 6,
      min: 3,
      max: 8,
      about: 'Number of condensation beads blooming and sliding down the chilled pitcher wall; rounded to a whole number.',
    },
    dripSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Sliding condensation bead cycles per 2 s loop; rounded to a whole number so the loop stays seamless.',
    },
    glassClarity: {
      default: 0.65,
      min: 0.2,
      max: 1,
      about: 'Clarity of the chilled pitcher glass; lower values thicken the cool condensation frost veil.',
    },
    pitcherScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall scale of the glass sherbet pitcher, sliding sweat beads and counter drip pool.',
    },
    beadSize: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'Size of the swelling condensation droplets and width of their clear sliding tracks.',
    },
    iceCubes: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Size and brightness of the bobbing ice cubes floating beneath the sherbet meniscus.',
    },
    chillMist: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Density of the cool vapour wisps curling around the chilled pitcher mouth; 0 for none.',
    },
    dripDrops: {
      default: 12,
      min: 0,
      max: 24,
      about: 'Heavy condensation droplets detaching off the pitcher foot per second; 0 for none.',
    },
  },
  variants: {
    roseSherbet: {
      about: 'Ruby-rose market sherbet in lightly frosted crystal glass with brisk glistening beads and sweet chill mist.',
      colors: ['#ff4d7d', '#8c1d45', '#ffd166', '#fff5f8'],
      params: { beadCount: 7, dripSpeed: 3, glassClarity: 0.55, beadSize: 1.2 },
    },
    mintLime: {
      about: 'Crisp emerald-mint limeade in high-clarity glass with bright citrus-gold sweat beads and lively falling drops.',
      colors: ['#2ee08c', '#147a56', '#d9ff4d', '#f2fff8'],
      params: { glassClarity: 0.9, beadCount: 6, dripSpeed: 2, dripDrops: 18 },
    },
    saffronMango: {
      about: 'Rich golden saffron-mango pitcher gleaming in midday heat with oversized heavy beads and thick chill vapour.',
      colors: ['#ffaa2b', '#9e4710', '#52e5ff', '#fff8e0'],
      params: { pitcherScale: 1.2, beadSize: 1.55, chillMist: 1.8, iceCubes: 1.45 },
    },
    glacierCarafe: {
      about: 'Heavily frosted icy-cobalt water carafe veiled in cold mist with rapid quadruple bead lines and bold ice.',
      colors: ['#3ea8ff', '#1e468f', '#8cf5ff', '#ffffff'],
      params: { glassClarity: 0.25, beadCount: 8, dripSpeed: 4, iceCubes: 1.7, chillMist: 1.9 },
    },
    quietGlass: {
      about: 'A compact, calm violet-berry carafe resting cleanly with crystal-clear glass and no mist or falling drops.',
      colors: ['#9b6bff', '#4a288c', '#ff96d5', '#ffffff'],
      params: { pitcherScale: 0.82, glassClarity: 0.95, dripSpeed: 1, chillMist: 0, dripDrops: 0 },
      parts: { frostMist: { off: true }, fallingDrops: { off: true } },
      volume: 0.5,
    },
    iceDrops: {
      about: 'Gleaming ice-blue water drops blooming, streaking downward and falling briskly off frozen surfaces without the pitcher.',
      colors: ['#7ce8ff', '#2882c8', '#c8fbff', '#ffffff'],
      glow: 1.35,
      params: { beadCount: 8, dripSpeed: 3, beadSize: 1.3, pitcherScale: 1.1, chillMist: 0.4, dripDrops: 22 },
      parts: {
        pitcherBody: { off: true },
        baseCoaster: { off: true },
        sweatBeads: { stretch: [1.25, 1.06] },
        fallingDrops: { stretch: [1.3, 1] },
        frostMist: { offset: [0, -0.95], stretch: [1.25, 0.9], opacity: 0.45 },
      },
    },
    viewportMist: {
      about: 'Soft condensing mist drifting across slowly beading and streaking condensation droplets on a glass viewport, without the pitcher.',
      colors: ['#a8cfe0', '#547387', '#d9f0fa', '#f4fbff'],
      glow: 0.45,
      density: 1.6,
      speed: 0.75,
      params: { beadCount: 8, dripSpeed: 1, beadSize: 0.9, pitcherScale: 1.1, chillMist: 2, dripDrops: 0 },
      parts: {
        pitcherBody: { off: true },
        baseCoaster: { off: true },
        fallingDrops: { off: true },
        sweatBeads: { stretch: [1.35, 1.08], opacity: 0.85 },
        frostMist: { offset: [0, -1.35], stretch: [1.35, 1.15], size: 2, opacity: 0.38 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
