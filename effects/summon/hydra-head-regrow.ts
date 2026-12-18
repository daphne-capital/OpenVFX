import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { hydraBud, marshLoam } from '../../shapes/summon-hydra-head-regrow.ts';

type Params =
  | 'loamGlow'
  | 'mudShine'
  | 'reedCount'
  | 'poolRadius'
  | 'shootHeight'
  | 'budCount'
  | 'motes'
  | 'sway';

const UP = Math.PI / 2;
// Two seconds: exact whole frames in stepped themes (30 at 15 fps toon, 24 at 12 fps pixel) so loops never stutter.
const PERIOD = 2;
// Seconds for the loam and shoots to rise open from the fen floor.
const OPEN = 0.35;
// Seconds for the marsh glow, reeds and buds to fold cleanly back into the loam after stop().
const RELEASE = 0.65;
// Margin around soft rings so outer glow never clips at the quad edges.
const ROOM = 1.2;

/** Closing size multiplier for the loam pool: subtle swell then clean shrink to zero before release ends. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  return 1.05 * (1 - ease.in(clamp01((e - 0.14) / 0.68)));
}

/** Faster close for upright reeds and hydra stems so they retract cleanly before the loam pool shuts. */
function closeStems(e: number): number {
  return 1 - ease.in(clamp01(e / 0.44));
}

/** Buds close just ahead of their stem tips so they never float detached during release. */
function closeBuds(e: number): number {
  return 1 - ease.in(clamp01(e / 0.30));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const loamGlow = fx.p.loamGlow;
  const mudShine = fx.p.mudShine;
  const reedN = Math.round(fx.p.reedCount);
  const poolR = fx.p.poolRadius;
  const shootH = fx.p.shootHeight;
  const budN = Math.round(fx.p.budCount);
  const swayAmp = fx.p.sway * (calm ? 0.12 : 1);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // On flat themes cut shrinking silhouettes cleanly before they collapse into a 1-pixel dot.
  const shut = flat ? (e: number): number => (closeIn(e) < 0.24 ? 0 : closeIn(e)) : closeIn;
  const shutStems = flat ? (e: number): number => (closeStems(e) < 0.24 ? 0 : closeStems(e)) : closeStems;
  // Once a closing ribbon has shrunk to zero width, drop alpha to 0 so zero vertices are emitted during late release.
  const shutStemsAlpha = (e: number): number => (shutStems(e) > 0.005 ? 1 : 0);
  const shutBuds = flat ? (e: number): number => (closeBuds(e) < 0.24 ? 0 : closeBuds(e)) : closeBuds;
  const shrinkMotes = { size: keys([0, 1], [0.35, 0]) };
  const loamPhase = fx.rand.next();
  const breathe = pulse(1);

  // ---- 1. Glowing wet marsh loam on the floor (`space: 'ground'`).
  const loamQuad = poolR * 1.20 * k;
  const loamParams = {
    glow: loamGlow,
    shine: mudShine,
    roots: 6,
    phase: loamPhase,
    solid: flat ? 1 : 0,
  };
  if (soft) {
    fx.shape(glow, {
      name: 'loam',
      loop: false,
      dur: OPEN,
      space: 'ground',
      size: (u) => loamQuad * (1.05 + 0.22 * loamGlow) * (0.3 + 0.7 * ease.outCubic(u)),
      color: 'secondary',
      color2: 'primary',
      glow: 0.75,
      alpha: (u) => (u < 1 ? (0.28 + 0.18 * loamGlow) * ease.out(u) : 0),
      p: { power: 1.7 },
    });
    fx.shape(glow, {
      name: 'loam',
      at: OPEN,
      space: 'ground',
      size: loamQuad * (1.05 + 0.22 * loamGlow),
      color: 'secondary',
      color2: 'primary',
      glow: 0.75,
      alpha: (u) => (0.28 + 0.18 * loamGlow) * (0.85 + 0.2 * breathe(u)),
      p: { power: 1.7 },
      close: { size: closeIn, alpha: fall(0.1) },
    });
  }
  fx.shape(marshLoam, {
    name: 'loam',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: (u) => loamQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.7,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...loamParams, pulse: 0 },
  });
  fx.shape(marshLoam, {
    name: 'loam',
    at: OPEN,
    space: 'ground',
    size: loamQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.7,
    alpha: 1,
    p: { ...loamParams, pulse: 1 },
    close: { size: shut },
  });

  // ---- 2. Slow spreading glow rings across the shallow fen water (`space: 'ground'`).
  const rippleSize = poolR * (1.2 + 0.16 * loamGlow) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripples',
      loop: false,
      dur: 0.72,
      space: 'ground',
      size: rippleSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.2, 0.9, ease.outCubic),
        width: keys([0, 0.085 * chunk], [0.25, 0.075 * chunk], [0.88, 0]),
      },
    });
    fx.shape(solidRing, {
      name: 'ripples',
      at: OPEN,
      space: 'ground',
      size: rippleSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.18 + 0.78 * ease.out(clamp01((u - 0.12) / 0.88)),
        width: keys([0, 0], [0.12, 0], [0.20, 0.08 * chunk], [0.88, 0]),
      },
      close: { size: shut },
    });
  } else {
    fx.shape(ring, {
      name: 'ripples',
      loop: false,
      dur: 0.72,
      space: 'ground',
      size: rippleSize * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: keys([0, 0], [0.18, 0.75], [1, 0]),
      p: {
        radius: ramp(0.2 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: ramp(0.11 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.8,
      },
    });
    fx.shape(ring, {
      name: 'ripples',
      at: OPEN,
      space: 'ground',
      size: rippleSize * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0], [0.10, 0], [0.26, 0.85], [0.95, 0]),
      p: {
        radius: (u) => (0.18 + 0.78 * ease.out(clamp01((u - 0.10) / 0.90))) / ROOM,
        width: ramp(0.11 / ROOM, 0.03 / ROOM),
        bloom: 0.9,
      },
      close: { size: closeIn, alpha: fall(0.1) },
    });
  }

  // ---- 3. Lit reed stalks standing around the shallow water perimeter flanks, catching the rising glow.
  const reedW = Math.max(0.08 * k * (flat ? Math.max(1.15, chunk * 0.8) : 1), pix ? 0.12 : 0);
  for (let i = 0; i < reedN; i += 1) {
    // Cluster reeds cleanly along the left and right shallows so they frame the rising hydra buds.
    const side = i % 2 === 0 ? 1 : -1;
    const rank = Math.floor(i / 2);
    const perSide = Math.max(1, Math.ceil(reedN / 2));
    const fan = perSide === 1 ? 0 : (rank / (perSide - 1)) * 2 - 1;
    const baseAng = (side > 0 ? 0 : Math.PI) + fan * 0.92 + (fx.rand.next() - 0.5) * 0.18;
    const radJitter = 0.82 + 0.16 * fx.rand.next();
    const rx = Math.cos(baseAng) * poolR * radJitter;
    const ry = Math.sin(baseAng) * poolR * radJitter * 0.36;
    const h = (0.72 + 0.45 * fx.rand.next()) * (0.48 + 0.42 * shootH);
    const leanDir = side;
    const rPhase = (i / Math.max(1, reedN)) * TAU;
    const reedLean = (u: number): number =>
      0.16 * leanDir + swayAmp * (0.45 * leanDir + 0.55 * Math.sin(u * TAU + rPhase));
    const standingPath = (s: number, u: number): Vec2 => {
      const bend = reedLean(u) * s * s;
      return [rx + bend, ry + h * s];
    };
    const introPath = (s: number, u: number): Vec2 => {
      const grow = ease.outCubic(u);
      const bend = reedLean(0) * grow * s * s;
      return [rx + bend, ry + h * grow * s];
    };

    fx.ribbon({
      name: 'reeds',
      loop: false,
      dur: OPEN,
      path: introPath,
      width: (u) => (u < 1 ? reedW * (0.4 + 0.6 * ease.out(u)) : 0),
      taper: (s) => 1 - 0.72 * s,
      color: ['core', 'primary', 'accent'],
      alpha: 1,
      glow: 0.78,
      segments: 12,
    });
    fx.ribbon({
      name: 'reeds',
      at: OPEN,
      path: standingPath,
      width: reedW,
      taper: (s) => 1 - 0.72 * s,
      color: ['core', 'primary', 'accent'],
      alpha: 1,
      glow: 0.78,
      segments: 12,
      close: { size: shutStems, alpha: shutStemsAlpha },
    });
  }

  // ---- 4. Hydra regrowth shoots & breathing glowing buds rising proudly above the glowing root centre.
  const stemW = Math.max(0.105 * k * (flat ? Math.max(1.2, chunk * 0.85) : 1), pix ? 0.13 : 0);
  // Scaled by 1.32 to match the quad-margin padding inside hydraBud so the visible bud keeps its size with zero border clip.
  const budQuad = (0.46 + 0.09 * Math.min(1.8, shootH)) * 1.32 * k;
  for (let i = 0; i < budN; i += 1) {
    const spreadT = budN === 1 ? 0 : (i / (budN - 1)) * 2 - 1;
    const bPhase = i * 1.15;
    const baseX = spreadT * poolR * 0.22;
    const baseY = -Math.abs(spreadT) * poolR * 0.06;
    const archX = spreadT * (0.55 + 0.24 * poolR);
    const height = shootH * (1 - 0.16 * Math.abs(spreadT));
    const swayAt = (u: number): number => {
      const dir = spreadT === 0 ? 1 : Math.sign(spreadT);
      return swayAmp * (0.42 * dir + 0.58 * Math.sin(u * TAU + bPhase));
    };
    const stemPoint = (s: number, u: number, grow: number): Vec2 => {
      const tipX = baseX + archX * grow + swayAt(u) * grow;
      const midWave = Math.sin(s * Math.PI) * (0.18 * spreadT + 0.10 * swayAt(u)) * grow;
      const x = baseX + (tipX - baseX) * ease.smooth(s) + midWave;
      const y = baseY + height * grow * s + (calm ? 0 : 0.06 * Math.sin(u * TAU + bPhase) * s * grow);
      return [x, y];
    };
    const tipAt = (u: number, grow: number): Vec2 => stemPoint(1, u, grow);
    const tipTilt = (u: number): number => -0.26 * spreadT - 0.35 * swayAt(u);

    // Stem ribbon: intro grow + standing periodic sway.
    fx.ribbon({
      name: 'buds',
      loop: false,
      dur: OPEN,
      path: (s, u) => stemPoint(s, 0, ease.outCubic(u)),
      width: (u) => (u < 1 ? stemW * (0.35 + 0.65 * ease.out(u)) : 0),
      taper: (s) => 1.0 - 0.42 * s,
      color: ['secondary', 'primary', 'core'],
      alpha: 1,
      glow: 0.85,
      segments: 16,
    });
    fx.ribbon({
      name: 'buds',
      at: OPEN,
      path: (s, u) => stemPoint(s, u, 1),
      width: stemW,
      taper: (s) => 1.0 - 0.42 * s,
      color: ['secondary', 'primary', 'core'],
      alpha: 1,
      glow: 0.85,
      segments: 16,
      close: { size: shutStems, alpha: shutStemsAlpha },
    });

    // Breathing hydra bud head riding the stem tip.
    const budOpen = (u: number): number => 0.22 + (calm ? 0.25 : 0.68) * (0.5 - 0.5 * Math.cos(u * TAU + bPhase));
    fx.shape(hydraBud, {
      name: 'buds',
      loop: false,
      dur: OPEN,
      pos: (u) => tipAt(0, ease.outCubic(u)),
      size: (u) => budQuad * (0.2 + 0.8 * ease.outBack(u)),
      rot: tipTilt(0),
      color: 'primary',
      color2: 'core',
      color3: 'secondary',
      glow: 0.88,
      alpha: (u) => (u < 1 ? 1 : 0),
      p: { open: budOpen(0), glow: loamGlow, solid: flat ? 1 : 0 },
    });
    fx.shape(hydraBud, {
      name: 'buds',
      at: OPEN,
      pos: (u) => tipAt(u, 1),
      size: (u) => budQuad * (0.94 + 0.1 * breathe(u)),
      rot: tipTilt,
      color: 'primary',
      color2: 'core',
      color3: 'secondary',
      glow: 0.88,
      alpha: 1,
      p: { open: budOpen, glow: loamGlow, solid: flat ? 1 : 0 },
      close: { size: shutBuds },
    });
  }

  // ---- 5. Buoyant marsh-gas spore motes drifting upward (max life 1.0 divides PERIOD = 2 cleanly).
  if (fx.p.motes > 0) {
    const moteSize = pix
      ? keys([0, 0.35], [0.18, 1], [0.74, 0.75], [1, 0])
      : keys([0, 0.25], [0.18, 1], [0.76, 0.7], [1, 0.15]);
    const moteAlpha = pix ? undefined : fade(0.12, 0.32);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.6, 1.0],
      from: { shape: 'box', w: poolR * 1.65, h: 0.45, at: [0, 0.12] },
      dir: UP,
      spread: 0.42,
      speed: [0.35, 0.85],
      gravity: -(1.0 + 0.42 * shootH),
      drag: 1.25,
      size: [0.06, 0.115],
      sizeOver: moteSize,
      alphaOver: moteAlpha,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.3 },
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
      close: shrinkMotes,
    });
  }

  // ---- 6. Shimmering marsh-dew sparks rising off the shallow water around the reeds (always active).
  const sparkRate = (5 + 3.5 * mudShine) * fx.intensity;
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    rate: sparkRate,
    life: [0.5, 1.0],
    from: { shape: 'ring', r: poolR * 0.82, at: [0, 0.08] },
    dir: UP,
    spread: 0.55,
    speed: [0.35, 0.95],
    gravity: -0.9,
    drag: 1.8,
    size: [0.05, 0.085],
    aspect: [1.8, 3.0],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.28),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['core', 'accent', 'secondary'],
    glow: 1,
    close: shrinkMotes,
  });

  // Gentle closing puff of rising glints on stop(), finishing cleanly before RELEASE ends.
  fx.sprites({
    name: 'sparks',
    when: 'stop',
    sprite: 'spark',
    count: (6 + 3 * loamGlow) * fx.intensity,
    emit: 0.14,
    life: [0.18, 0.28],
    from: { shape: 'ring', r: poolR * 0.6, at: [0, 0.12] },
    dir: UP,
    spread: 0.65,
    speed: [1.2, 2.2],
    gravity: -1.1,
    drag: 2.2,
    size: [0.055, 0.09],
    aspect: [1.8, 2.8],
    sizeOver: keys([0, 1], [0.72, 0.85], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 7. Breathing fen light warming the loam and reed stalks from below.
  fx.light({
    name: 'light',
    loop: false,
    dur: OPEN,
    pos: [0, 0.5],
    color: 'primary',
    intensity: (u) => (0.55 + 0.45 * loamGlow) * ease.out(u),
    radius: poolR * 2.5 + 1,
  });
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, 0.5],
    color: 'primary',
    intensity: (u) => (0.55 + 0.45 * loamGlow) * (0.82 + 0.25 * breathe(u)),
    radius: poolR * 2.5 + 1,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  fx.feel({ at: 0.08, zoom: 0.02, shake: 0.04 });
  fx.sound('heal', { volume: 0.55 });
  fx.sound('sparkle', { when: 'stop', volume: 0.38, pitch: 0.92 });
}

export default defineEffect({
  id: 'summon.hydra-head-regrow',
  title: 'Hydra Head Regrow',
  category: 'summon',
  kind: 'growth',
  objects: ['loam', 'reeds'],
  source: 'hydra-head-regrow/lerna-marsh-glow-loam',
  use: 'Dark wet fen loam glows from below with pulsing roots, spreading a slow ring of light that brightens standing reeds while luminous hydra regrowth buds rise and breathe until stopped. Play it on the ground beneath the target.',
  find: {
    en: [
      'hydra regrow',
      'marsh glow loam',
      'fen roots',
      'glowing reeds',
      'swamp regeneration',
      'serpent buds',
      'bog summon',
      'marsh regrowth',
      'living loam',
    ],
    zh: ['九头蛇再生', '沼泽微光', '发光芦苇', '沼泥光环', '再生嫩芽', '水泽召唤', '根脉复苏'],
  },
  events: ['buff.regen'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.75,
  center: [0, 0.72],
  // At max params (poolRadius 1.85, shootHeight 2.55, loamGlow 1.4, sway 0.65), the glowing rings, reeds, hydra buds
  // and buoyant motes reach ~4.4 above origin and -2.6 below origin (~3.7 from center [0, 0.72]).
  extentMax: 4.6,
  elemental: true,
  params: {
    loamGlow: {
      default: 0.85,
      min: 0.2,
      max: 1.4,
      about: 'Strength and breadth of the subsurface root light glowing up through the wet loam and buds.',
    },
    mudShine: {
      default: 0.8,
      min: 0.15,
      max: 1.4,
      about: 'Brightness and size of the wet mud specular sheen arcs across the marsh loam.',
    },
    reedCount: {
      default: 6,
      min: 2,
      max: 12,
      about: 'Number of glowing reed stalks standing in the shallow water around the pool; rounded to a whole number.',
    },
    poolRadius: {
      default: 1.15,
      min: 0.65,
      max: 1.85,
      about: 'Radius of the glowing marsh loam pool on the floor, in units.',
    },
    shootHeight: {
      default: 1.85,
      min: 0.85,
      max: 2.55,
      about: 'Height of the rising hydra regrowth shoots and glowing buds, in units.',
    },
    budCount: {
      default: 3,
      min: 1,
      max: 5,
      about: 'Number of glowing hydra regrowth buds sprouting from the root centre; rounded to a whole number.',
    },
    motes: {
      default: 16,
      min: 0,
      max: 40,
      about: 'Buoyant marsh-gas spore motes drifting upward per second; 0 for none.',
    },
    sway: {
      default: 0.25,
      min: 0,
      max: 0.65,
      about: 'Gentle breeze lean and sway of the reed stalks and hydra shoots; 0 holds them upright.',
    },
  },
  variants: {
    emeraldFen: {
      about: 'A lush green marsh regrowth: bright emerald root veins, golden-lime buds, strong wet sheen and nine reeds.',
      colors: ['#4af27c', '#186b4a', '#d8ff6e'],
      params: { loamGlow: 1.15, mudShine: 1.1, reedCount: 9, budCount: 3, motes: 24 },
    },
    deepBog: {
      about: 'A slow, misty violet-teal bog awakening: wide loam pool, five tall swaying hydra shoots and heavy spore drift.',
      colors: ['#56e6d8', '#3a2278', '#b88aff'],
      speed: 0.72,
      params: { poolRadius: 1.7, shootHeight: 1.9, budCount: 5, reedCount: 10, motes: 34, sway: 0.48 },
    },
    amberSpring: {
      about: 'A compact golden mineral spring: brisk breathing pulse, a single tall sprout, gleaming mud shine and no sparks.',
      colors: ['#ffbe42', '#8f4716', '#fff29c'],
      speed: 1.35,
      params: { poolRadius: 0.9, budCount: 1, reedCount: 4, mudShine: 1.3, loamGlow: 1.2 },
      parts: { sparks: { off: true } },
    },
    reedMist: {
      about: 'Mint light from swaying reeds scatters through a low haze drifting up from shallow water.',
      colors: ['#69dfb8', '#245c68', '#c9ffae'],
      speed: 0.58,
      glow: 1.05,
      density: 1.85,
      params: { reedCount: 12, poolRadius: 1.26, shootHeight: 2.4, sway: 0.32, loamGlow: 0.55, motes: 40 },
      parts: {
        buds: { off: true },
        sparks: { off: true },
        loam: { off: true },
        ripples: { colors: ['#245359', '#488c7f'] },
        reeds: { size: 1.5 },
        motes: { size: 7.5, colors: ['#122928', '#10252b', '#162f2c'] },
      },
    },
    breathingRoots: {
      about: 'A bed of glowing green roots brightens and dims slowly beneath the soil.',
      colors: ['#1d7759', '#092b22', '#85e699'],
      speed: 0.5,
      glow: 0.62,
      params: { poolRadius: 1.85, loamGlow: 0.88, mudShine: 0.15, motes: 9 },
      parts: {
        reeds: { off: true },
        buds: { off: true },
        ripples: { colors: ['#16523c', '#2b8861'] },
        motes: { colors: ['#7bdba1', '#45ad7b', '#207759'] },
        sparks: { off: true },
      },
    },
    bareShoots: {
      about: 'Crimson-coral hydra buds rising directly from the glowing root pool with the surrounding reeds switched off.',
      colors: ['#ff5e78', '#701836', '#ffd06b'],
      params: { budCount: 4, shootHeight: 1.75, loamGlow: 1.0, motes: 22 },
      parts: { reeds: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
