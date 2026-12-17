import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { coldLightOrb, coldMistVeil } from '../../shapes/light-cold-mist-lights.ts';

type Params =
  | 'lights'
  | 'orbSize'
  | 'driftWidth'
  | 'floatHeight'
  | 'trailLength'
  | 'mistRate'
  | 'mistDrop'
  | 'frostGlints';

// Two seconds: exact whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24), so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.65;
const ATTACK = 0.22;

/** Clean solid collapse curve over release (0 at stop, 1 at end): swells briefly, then shuts crisply before end. */
function shutCurve(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.12 ? 1 + 0.08 * ease.out(e / 0.12) : 1.08 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.54)));
    return flat && s < 0.34 ? 0 : Math.max(0, s);
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays so the two cannot drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;
  const lightBg = fx.look.backdrop === 'light';

  const lightCount = Math.max(2, Math.min(6, Math.round(fx.p.lights)));
  const orbR = fx.p.orbSize;
  const driftW = fx.p.driftWidth;
  const floatH = fx.p.floatHeight;
  const trailSpan = calm ? fx.p.trailLength * 0.45 : fx.p.trailLength;
  const mistRate = fx.p.mistRate;
  const mistDrop = fx.p.mistDrop;
  const frostRate = fx.p.frostGlints;

  const seedPhase = fx.rand.next();
  const shut = shutCurve(flat);
  const flatAlphaClose = (e: number): number => (shut(e) > 0 ? 1 : 0);
  const softAlphaClose = keys([0, 1], [0.66, 0]);
  const shrinkParticles = { size: keys([0, 1], [0.32, 0]) };

  // Per-orb staggered anchors and graceful periodic floating curves (closed loop over u in 0..1).
  // Evenly staggered phases and altitudes keep orbs cleanly separated even at max count so glow never clips to white.
  const orbPos = (idx: number, u: number): [number, number] => {
    const frac = lightCount <= 1 ? 0.5 : idx / (lightCount - 1);
    const ax = (frac - 0.5) * driftW * 1.56;
    const altBand = idx % 3 === 0 ? 0.44 : idx % 3 === 1 ? -0.16 : 0.2;
    const ay = 0.28 + altBand * floatH + 0.09 * Math.sin(idx * 2.17 + seedPhase * TAU);
    const ang = (u + idx / lightCount + seedPhase) * TAU;
    const dir = idx % 2 === 0 ? 1 : -1;
    const motion = calm ? 0.2 : 1;
    const wx = ax + driftW * 0.24 * motion * Math.sin(ang * dir);
    const wy = ay + floatH * motion * (0.4 * Math.cos(ang) + 0.14 * Math.sin(2 * ang + idx * 1.15));
    return [wx, wy];
  };

  /** Gentle breathing luminescence per orb (0.55..1.0), periodic in u. */
  const orbBright = (idx: number, u: number): number => {
    const wave = 0.5 + 0.5 * Math.sin((u + idx * 0.37 + seedPhase) * TAU);
    return 0.58 + 0.42 * wave;
  };

  // ---- 1. Drifting lower cold mist veil pooling and curling underneath the floating lights
  fx.shape(coldMistVeil, {
    name: 'mistVeil',
    pos: [0, -0.34 - mistDrop * 0.36],
    size: [driftW * 1.3 + orbR * 0.85, Math.max(0.68, floatH * 0.72 + mistDrop * 0.62)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.36 : 0,
    alpha: flat ? 1 : 0.78,
    p: {
      spread: 0.76,
      wave: calm ? 0.04 : 0.13,
      thickness: 0.74 + 0.34 * ((mistRate - 4) / 40),
      solid: solidFlag,
    },
    close: { size: shut, alpha: flat ? flatAlphaClose : softAlphaClose },
  });

  // ---- 2. Billowing cold mist puffs shedding and sinking beneath the floating lights (gravity > 0: cold air sinks)
  const puffSizeOver = flat
    ? keys([0, 0.38], [0.22, 1], [0.72, 0.84], [0.88, 0.36], [0.89, 0])
    : keys([0, 0.48], [0.32, 1], [1, 1.42]);
  const puffAlphaOver = flat ? fade(0, 0) : fade(0.2, 0.44);
  const mistGrav = 0.8 + mistDrop * 1.0;

  // Main deeper cold vapour puffs (longest life 1 s divides PERIOD = 2 s cleanly).
  fx.sprites({
    name: 'mistPuffs',
    sprite: 'puff',
    rate: mistRate * 0.62 * k * (calm ? 0.5 : 1) * (pix ? 0.72 : 1),
    life: [0.58, 1],
    from: { shape: 'box', w: driftW * 2.0, h: Math.max(0.45, floatH * 1.1), at: [0, 0.2] },
    dir: -Math.PI / 2,
    spread: 1.05,
    speed: [0.16, 0.46],
    gravity: mistGrav,
    drag: 1.15,
    size: pix ? [0.16, 0.25] : flat ? [0.18, 0.29] : [0.24, 0.42],
    sizeOver: puffSizeOver,
    alpha: flat ? 1 : 0.46,
    alphaOver: puffAlphaOver,
    wobble: { amp: calm ? 0.05 : 0.25, freq: 1.3 },
    color: ['secondary', 'primary'],
    glow: soft ? 0.32 : 0,
    close: shrinkParticles,
  });

  // Finer chilled wisps lit by the drifting orbs (longest life 0.5 s divides PERIOD = 2 s cleanly).
  fx.sprites({
    name: 'mistPuffs',
    sprite: 'puff',
    rate: mistRate * 0.38 * k * (calm ? 0.5 : 1) * (pix ? 0.72 : 1),
    life: [0.32, 0.5],
    from: { shape: 'box', w: driftW * 1.8, h: Math.max(0.4, floatH * 1.0), at: [0, 0.26] },
    dir: -Math.PI / 2,
    spread: 1.15,
    speed: [0.14, 0.4],
    gravity: mistGrav * 0.72,
    drag: 1.25,
    size: pix ? [0.11, 0.18] : flat ? [0.13, 0.21] : [0.17, 0.28],
    sizeOver: puffSizeOver,
    alpha: flat ? 1 : 0.54,
    alphaOver: puffAlphaOver,
    wobble: { amp: calm ? 0.04 : 0.2, freq: 1.6 },
    color: lightBg ? ['accent', 'primary'] : ['accent', 'secondary'],
    glow: soft ? 0.5 : 0,
    close: shrinkParticles,
  });

  // ---- 3. Continuous curling mist ribbons trailing behind each floating cold light
  for (let i = 0; i < lightCount; i += 1) {
    const sizeScale = 0.86 + 0.24 * ((i * 7 + 3) % 5) / 4;
    const ribbonColors: readonly Role[] = lightBg
      ? i % 2 === 0
        ? ['secondary', 'primary', 'accent']
        : ['secondary', 'accent', 'primary']
      : i % 2 === 0
        ? ['secondary', 'primary', 'core']
        : ['secondary', 'accent', 'primary'];

    const trailPath = (s: number, u: number): [number, number] => {
      const back = 1 - s;
      const sampleU = (u - back * trailSpan + 1) % 1;
      const [px, py] = orbPos(i, sampleU);
      const droop = -mistDrop * Math.pow(back, 1.55) * (calm ? 0.45 : 1);
      const curlX = (calm ? 0.05 : 0.18) * mistDrop * Math.sin(back * 5.6 + u * TAU + i * 1.7) * back;
      return [px + curlX, py + droop];
    };

    // Soft outer billowing vapour sheath behind each ribbon in soft themes for lush mist depth.
    if (soft) {
      fx.ribbon({
        name: 'mistTrails',
        segments: 16,
        path: trailPath,
        width: (u) => orbR * sizeScale * 1.75 * (0.78 + 0.22 * orbBright(i, u)),
        taper: (s) => Math.pow(s, 0.55) * (0.28 + 0.72 * Math.sin(s * Math.PI * 0.9)),
        color: ['secondary', 'primary'],
        alpha: (u) => 0.2 + 0.14 * orbBright(i, u),
        glow: 0.22,
        close: { size: shut, alpha: softAlphaClose },
      });
    }

    fx.ribbon({
      name: 'mistTrails',
      segments: 18,
      path: trailPath,
      width: (u) => orbR * sizeScale * (pix ? 0.92 : flat ? 0.84 : 1.02) * (0.76 + 0.24 * orbBright(i, u)),
      taper: (s) => Math.pow(s, 0.65) * (0.34 + 0.66 * Math.sin(s * Math.PI * 0.88)),
      color: ribbonColors,
      alpha: flat ? 1 : (u) => 0.42 + 0.24 * orbBright(i, u),
      glow: soft ? 0.44 : 0,
      close: { size: shut, alpha: flat ? flatAlphaClose : softAlphaClose },
    });
  }

  // ---- 4. Floating cold light orbs with frosted coronas and 4-point crystalline glints
  for (let i = 0; i < lightCount; i += 1) {
    const sizeScale = 0.84 + 0.26 * ((i * 7 + 3) % 5) / 4;
    const orbQuad = (orbR * sizeScale) / 0.26;
    const primaryRole: Role = i % 3 === 2 ? 'accent' : 'primary';
    const coronaRole: Role = i % 3 === 2 ? 'primary' : 'accent';

    fx.shape(coldLightOrb, {
      name: 'lights',
      pos: (u) => orbPos(i, u),
      size: (u) => orbQuad * (0.9 + 0.14 * orbBright(i, u)),
      color: primaryRole,
      color2: 'core',
      color3: coronaRole,
      glow: soft ? 0.72 : 0,
      alpha: flat ? 1 : (u) => 0.68 + 0.26 * orbBright(i, u),
      p: {
        radius: 0.26,
        phase: (seedPhase + i * 0.23) % 1,
        bright: (u) => orbBright(i, u),
        solid: solidFlag,
      },
      close: { size: shut, alpha: flat ? flatAlphaClose : softAlphaClose },
    });
  }

  // ---- 5. Tiny crisp frost sparkles shedding from the floating lights and mist (longest life 0.5 s divides PERIOD = 2 s)
  const sparkSizeOver = flat
    ? keys([0, 0.32], [0.18, 1], [0.74, 0.8], [0.89, 0.4], [0.9, 0])
    : keys([0, 0.22], [0.2, 1], [0.76, 0.85], [1, 0.12]);
  const sparkAlphaOver = flat ? fade(0, 0) : fade(0.14, 0.34);

  fx.sprites({
    name: 'frostSparks',
    sprite: 'flare',
    rate: frostRate * k * (calm ? 0.5 : 1) * (pix ? 0.76 : 1),
    life: [0.28, 0.5],
    from: { shape: 'box', w: driftW * 1.85, h: Math.max(0.35, floatH * 1.15), at: [0, 0.18] },
    dir: -Math.PI / 2,
    spread: 1.75,
    speed: [0.18, 0.6],
    gravity: 0.45,
    drag: 1.5,
    size: pix ? [0.06, 0.095] : [0.065, 0.115],
    sizeOver: sparkSizeOver,
    rot: pix ? 0 : [0, 1.57],
    spin: pix ? 0 : [-1.8, 1.8],
    alphaOver: sparkAlphaOver,
    wobble: { amp: calm ? 0.03 : 0.14, freq: 1.8 },
    color: lightBg ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'],
    glow: soft ? 0.94 : 0,
    close: shrinkParticles,
  });

  // ---- 6. Gentle dissolving mist puff when the lights vanish on stop()
  fx.sprites({
    name: 'mistPuffs',
    when: 'stop',
    sprite: 'puff',
    count: Math.max(4, mistRate * 0.35) * k,
    emit: 0.1,
    life: [0.16, 0.28],
    from: { shape: 'box', w: driftW * 1.4, h: Math.max(0.3, floatH * 0.8), at: [0, 0.15] },
    dir: -Math.PI / 2,
    spread: 1.6,
    speed: [0.35, 0.85],
    gravity: 0.6,
    drag: 1.8,
    size: pix ? [0.11, 0.18] : [0.14, 0.24],
    sizeOver: keys([0, 1], [0.58, 0.8], [0.95, 0]),
    alpha: flat ? 1 : 0.55,
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.42),
    color: ['secondary', 'primary'],
    glow: soft ? 0.45 : 0,
  });

  // ---- 7. Soft ambient chill point light
  fx.light({
    name: 'ambientLight',
    pos: [0, 0.2],
    color: 'primary',
    intensity: (u) => 0.55 + 0.55 * orbBright(0, u),
    radius: Math.max(2.4, driftW * 2.2),
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });

  // Cool ethereal hum while drifting, delicate crystalline opening chime, soft mist hush on stop.
  fx.sound('portal', { loop: true, volume: 0.34, pitch: 1.52 });
  fx.sound('sparkle', { loop: false, at: 0.06, volume: 0.45, pitch: 1.28 });
  fx.sound('whoosh', { when: 'stop', volume: 0.44, pitch: 1.35 });
}

export default defineEffect({
  id: 'light.cold-mist-lights',
  title: 'Floating Cold Lights',
  category: 'light',
  use: 'A cluster of luminous cold lights drifts and weaves in midair while trailing curling ribbons and sinking puffs of chill mist; place over haunted corridors, frost shrines or moonlit glades and stop when the lights vanish.',
  find: {
    en: [
      'floating cold lights trailing mist',
      'floating cold lights',
      'cold lights mist',
      'drifting chill lights',
      'frost wisps trailing mist',
      'cold orbs mist trail',
      'icy floating lights',
      'spectral cold lights',
      'misty floating lights',
    ],
    zh: ['悬浮冷光拖尾薄雾', '漂浮冷光', '寒光雾尾', '冰冷浮灯', '冷雾微光', '漂浮寒光'],
  },
  events: ['ambient.fireflies', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.75,
  center: [0, 0.05],
  // At lights 6, orbSize 0.48, driftWidth 1.9, floatHeight 1.15, mistRate 44, mistDrop 0.82, frostGlints 32,
  // wide orbs and sinking mist reach x ~4.05 and y ~-2.9..+3.1.
  extentMax: 4.15,
  elemental: true,
  kind: 'glow',
  objects: [],
  params: {
    lights: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of floating cold light orbs drifting through the mist (rounded to a whole number).',
    },
    orbSize: {
      default: 0.3,
      min: 0.18,
      max: 0.48,
      about: 'Radius of each floating cold light orb and its frost corona, in units.',
    },
    driftWidth: {
      default: 1.35,
      min: 0.5,
      max: 1.9,
      about: 'Horizontal span across which the cold lights weave and float, in units.',
    },
    floatHeight: {
      default: 0.75,
      min: 0.25,
      max: 1.15,
      about: 'Vertical bobbing range of the floating cold lights, in units.',
    },
    trailLength: {
      default: 0.42,
      min: 0.16,
      max: 0.62,
      about: 'Length of the curling mist ribbon trailing behind each floating light, as a share of the loop.',
    },
    mistRate: {
      default: 22,
      min: 4,
      max: 44,
      about: 'Rate of sinking cold mist puffs shedding from the drifting lights, per second.',
    },
    mistDrop: {
      default: 0.48,
      min: 0.1,
      max: 0.82,
      about: 'How far the trailing mist ribbons droop downward and how fast the cold mist sinks, in units.',
    },
    frostGlints: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Rate of tiny crystalline frost sparkles shedding from the cold lights, per second; 0 for none.',
    },
  },
  variants: {
    arcticDrift: {
      about: 'Slow pale glacial-blue lights trailing long, heavy drooping ribbons of icy vapour and crisp frost glints.',
      colors: ['#8cf0ff', '#1e5b8a', '#d4f7ff'],
      speed: 0.75,
      params: { lights: 5, orbSize: 0.36, trailLength: 0.58, mistRate: 38, mistDrop: 0.74, frostGlints: 26 },
    },
    ghostLanterns: {
      about: 'Wide-drifting emerald-teal spectral lights floating tall with crisp trailing ribbons and no lower mist bank.',
      colors: ['#5cffc6', '#165e54', '#c9ff9e'],
      params: { lights: 6, orbSize: 0.42, driftWidth: 1.75, floatHeight: 1.0, mistRate: 12, trailLength: 0.48 },
      parts: { mistVeil: { off: true } },
    },
    frostSwarm: {
      about: 'Compact, brisk cluster of tiny violet-cyan chill lights weaving tightly with lively frost sparkles and short tails.',
      colors: ['#9b8cff', '#2b2478', '#5ef2ff'],
      speed: 1.3,
      params: { lights: 6, orbSize: 0.2, driftWidth: 0.72, floatHeight: 0.42, trailLength: 0.2, mistRate: 28, frostGlints: 30 },
    },
    lunarHaze: {
      about: 'Two large, serene silver-indigo moons floating lazily through thick billowing cold mist.',
      colors: ['#c2d9ff', '#31447a', '#87f0e6'],
      speed: 0.68,
      params: { lights: 2, orbSize: 0.46, driftWidth: 1.05, floatHeight: 0.48, trailLength: 0.52, mistRate: 40, mistDrop: 0.65, frostGlints: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
