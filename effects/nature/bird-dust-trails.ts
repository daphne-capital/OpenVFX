import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { flyingBird } from '../../shapes/bird-dust-trails.ts';

type Params =
  | 'count'
  | 'birdSize'
  | 'flapRate'
  | 'flightSpan'
  | 'arcHeight'
  | 'trailLength'
  | 'trailWidth'
  | 'dustDensity';

/** Total play duration in seconds: flock sweeps across and fading dust trails dissolve cleanly before the end. */
const DURATION = 1.8;
/** Seconds each bird takes to glide across the frame from left entry to right exit. */
const FLY_DUR = 0.96;
/** Maximum entry stagger from lead bird to trailing wingmates, creating a wide readable V-echelon. */
const MAX_STAGGER = 0.3;

/** Well-separated echelon vertical lanes so every bird and its dust trail read clearly without overlapping. */
const LANE_OFFSETS: readonly number[] = [0.04, 0.62, -0.58, 1.14, -1.1, 1.48, -1.44, 0.32];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const flatBoost = soft ? 1 : 1 + 0.1 * (fx.look.chunk - 1);

  const count = Math.round(fx.p.count);
  const birdScale = fx.p.birdSize * (soft ? 1 : 1 + 0.08 * (fx.look.chunk - 1));
  const flapHz = fx.p.flapRate * (calm ? 0.42 : 1);
  const spanX = fx.p.flightSpan * (calm ? 0.9 : 1);
  const arcAmp = fx.p.arcHeight * (calm ? 0.42 : 1);
  const trailLen = fx.p.trailLength;
  const trailW = fx.p.trailWidth * flatBoost;
  const density = fx.p.dustDensity * fx.intensity * (calm ? 0.55 : 1);

  // Seed-varied sky glide slope and wave phase so every seed creates a distinct swoop.
  const globalSlope = fx.rand.range(-0.14, 0.2) * (calm ? 0.5 : 1);
  const wavePhase = fx.rand.range(0, TAU);
  const flapGlobal = fx.rand.range(0, TAU);

  // Generous vertical separation so birds and their dust trails stay crisp even in toon and pixel.
  const laneSpread = 0.86 + 0.44 * fx.p.arcHeight;
  const birds: Array<{
    start: number;
    laneY: number;
    sizeMul: number;
    flapPhase: number;
    waveMul: number;
    swirlPhase: number;
  }> = [];

  for (let i = 0; i < count; i += 1) {
    const tFrac = count > 1 ? i / (count - 1) : 0;
    const start = tFrac * MAX_STAGGER + fx.rand.range(0, 0.02) * (i === 0 ? 0 : 1);
    const baseLane = LANE_OFFSETS[i % LANE_OFFSETS.length]!;
    const laneY = baseLane * laneSpread + fx.rand.range(-0.07, 0.07);
    const sizeMul = (i === 0 ? 1.08 : 0.92 + 0.14 * fx.rand.next()) * (i >= 5 ? 0.9 : 1);
    const flapPhase = flapGlobal + i * 1.45 + fx.rand.range(-0.3, 0.3);
    const waveMul = 0.84 + 0.3 * fx.rand.next();
    const swirlPhase = fx.rand.range(0, TAU);
    birds.push({ start, laneY, sizeMul, flapPhase, waveMul, swirlPhase });
  }

  // Airy billowing dust trail profile: dissolves to 0 at tail (s=0), swells mid-wake (s~0.65), tucks cleanly behind tail (s=1).
  const dustTaper = (s: number): number => {
    const c = clamp01(s);
    return Math.pow(c, 1.35) * (0.45 + 0.78 * Math.sin(c * Math.PI));
  };

  // Precompute per-bird trajectories so we can emit layers in 4 batched passes (dustTrails -> dustPuffs -> dustMotes -> birds),
  // keeping consecutive sprite layers batched and ensuring every bird draws crisply in front of the dust wake.
  const birdSpecs = birds.map((b) => {
    const bHalf = 0.63 * birdScale * b.sizeMul;
    const flapCycles = flapHz * FLY_DUR;

    /** Bird's position along its soaring flight curve at normalized progress p in [0, 1]. */
    const posAt = (p: number): Vec2 => {
      const c = clamp01(p);
      const x = -spanX + 2 * spanX * c;
      const swoop = arcAmp * 0.54 * Math.sin(c * TAU * 0.72 + wavePhase) * b.waveMul;
      const climb = globalSlope * spanX * (c - 0.5);
      const beatBob = (calm ? 0 : 0.055 * birdScale) * Math.sin(c * TAU * flapCycles + b.flapPhase - 1.1);
      const y = b.laneY + swoop + climb + beatBob;
      return [x, y];
    };

    /** Bird's flight pitch angle (radians) at progress p in [0, 1]. */
    const pitchAt = (p: number): number => {
      const dt = 0.02;
      const p0 = posAt(Math.max(0, p - dt));
      const p1 = posAt(Math.min(1, p + dt));
      const ang = Math.atan2(p1[1] - p0[1], Math.max(0.01, p1[0] - p0[0]));
      return Math.max(-0.5, Math.min(0.5, ang));
    };

    return { b, bHalf, flapCycles, posAt, pitchAt };
  });

  // ---- Pass 1: Continuous fading dust trails (`dustTrails`) streaming cleanly behind each bird's tail.
  for (const { b, posAt } of birdSpecs) {
    const maxRibDur = Math.max(FLY_DUR + 0.16, DURATION - 0.12 - b.start);
    const ribbonDur = Math.min(FLY_DUR + trailLen, maxRibDur);
    const effTrailLen = Math.max(0.16, ribbonDur - FLY_DUR);
    const mainWidth = trailW * b.sizeMul;
    const trailLag = 0.09;

    const wakePoint = (s: number, u: number, lenFactor: number, swirlAmp: number): Vec2 => {
      const elapsed = u * ribbonDur;
      const effLen = effTrailLen * lenFactor;
      const headT = Math.min(FLY_DUR, elapsed) - trailLag;
      const tailT = Math.max(0, elapsed - effLen) - trailLag;
      const tHead = Math.max(0, headT);
      const tTail = Math.max(0, Math.min(tHead, tailT));
      const sampleT = tTail + (tHead - tTail) * clamp01(s);
      const [px, py] = posAt(sampleT / FLY_DUR);
      const ageBehind = Math.max(0, elapsed - sampleT);
      const driftDown = ageBehind * ageBehind * 0.22;
      const curlY = swirlAmp * Math.sin(sampleT * 8.5 + b.swirlPhase) * (1 - clamp01(s));
      return [px - ageBehind * 0.14, py - driftDown + curlY];
    };

    const ribbonEnv = (u: number, lenFactor: number): number => {
      const elapsed = u * ribbonDur;
      const effLen = effTrailLen * lenFactor;
      const headT = Math.min(FLY_DUR, elapsed);
      const tailT = Math.max(0, elapsed - effLen);
      const activeFrac = clamp01((headT - tailT) / Math.max(0.08, effLen));
      const enter = ease.outCubic(clamp01((elapsed - trailLag * 0.6) / 0.14));
      const exitFade = elapsed > FLY_DUR
        ? 1 - ease.in(clamp01((elapsed - FLY_DUR) / Math.max(0.08, effLen * 0.9)))
        : 1;
      const v = enter * exitFade * Math.pow(activeFrac, 0.45);
      return flat && v < 0.18 ? 0 : v;
    };

    fx.ribbon({
      name: 'dustTrails',
      at: b.start,
      dur: ribbonDur,
      segments: 24,
      path: (s, u) => wakePoint(s, u, 1.0, 0.09 * trailW),
      width: (u) => mainWidth * (soft ? 1.55 : 0.96) * ribbonEnv(u, 1.0),
      taper: dustTaper,
      color: ['secondary', 'secondary', 'primary', 'accent'],
      alpha: soft ? 0.66 : 1,
      glow: soft ? 0.32 : 0,
    });
  }

  // ---- Pass 2: Billowing dissipating dust puffs (`dustPuffs`) blossoming cleanly behind each bird's tail.
  const puffSegs = 4;
  const puffBaseCount = Math.max(1.4, (3.0 * density) / Math.pow(count / 5, 0.38));
  const puffLifeMin = 0.28 + 0.12 * (trailLen - 0.18);
  const puffLifeMax = Math.min(0.56, 0.42 + 0.2 * (trailLen - 0.18));
  for (const { b, posAt, pitchAt } of birdSpecs) {
    for (let k = 0; k < puffSegs; k += 1) {
      const f0 = 0.08 + (k / puffSegs) * 0.74;
      const f1 = f0 + 0.74 / puffSegs;
      const segAt = b.start + f0 * FLY_DUR + 0.06;
      const segEmit = (f1 - f0) * FLY_DUR;
      const pStart = posAt(f0);
      const pEnd = posAt(f1);
      const puffSz = Math.max(0.115, trailW * (soft ? 0.92 : 0.56) * (0.85 + 0.2 * b.sizeMul));

      fx.sprites({
        name: 'dustPuffs',
        sprite: 'puff',
        at: segAt,
        emit: segEmit,
        count: puffBaseCount * (pixel ? 0.52 : flat ? 0.8 : 1.32),
        life: [puffLifeMin, puffLifeMax],
        from: { shape: 'line', from: [pStart[0] - 0.26 * birdScale, pStart[1]], to: [pEnd[0] - 0.26 * birdScale, pEnd[1]] },
        dir: Math.PI + pitchAt((f0 + f1) * 0.5) * 0.35,
        spread: 0.95,
        speed: [0.18, 0.58],
        gravity: 0.7,
        drag: 1.9,
        wobble: { amp: 0.14, freq: 2.5 },
        size: [puffSz * 0.78, puffSz * 1.38],
        sizeOver: flat
          ? keys([0, 0.52], [0.22, 1.05], [0.66, 0.72], [0.82, 0.3], [0.83, 0])
          : keys([0, 0.44], [0.28, 1.28], [0.76, 1.04], [1, 0.24]),
        alphaOver: flat ? 1 : fade(0.08, 0.62),
        color: ['accent', 'primary', 'secondary', 'secondary'],
        glow: soft ? 0.24 : 0,
      });
    }
  }

  // ---- Pass 3: Fine shimmering dust grains (`dustMotes`) settling gently downward from the fading trails.
  const moteSegs = 3;
  const moteBaseCount = Math.max(1.5, (3.4 * density) / Math.pow(count / 5, 0.38));
  const moteLifeMin = 0.3 + 0.12 * (trailLen - 0.18);
  const moteLifeMax = Math.min(0.58, 0.44 + 0.2 * (trailLen - 0.18));
  for (const { b, posAt } of birdSpecs) {
    for (let k = 0; k < moteSegs; k += 1) {
      const f0 = 0.1 + (k / moteSegs) * 0.72;
      const f1 = f0 + 0.72 / moteSegs;
      const segAt = b.start + f0 * FLY_DUR + 0.07;
      const segEmit = (f1 - f0) * FLY_DUR;
      const pStart = posAt(f0);
      const pEnd = posAt(f1);

      fx.sprites({
        name: 'dustMotes',
        sprite: 'mote',
        at: segAt,
        emit: segEmit,
        count: moteBaseCount * (pixel ? 0.58 : flat ? 0.82 : 1.1),
        life: [moteLifeMin, moteLifeMax],
        from: { shape: 'line', from: [pStart[0] - 0.3 * birdScale, pStart[1]], to: [pEnd[0] - 0.3 * birdScale, pEnd[1]] },
        dir: Math.PI,
        spread: 1.5,
        speed: [0.16, 0.64],
        gravity: 1.15,
        drag: 1.65,
        wobble: { amp: 0.18, freq: 3.3 },
        size: [0.056, 0.098 + trailW * 0.08],
        sizeOver: flat
          ? keys([0, 0.5], [0.18, 1], [0.7, 0.68], [0.8, 0])
          : keys([0, 0.35], [0.18, 1], [0.74, 0.74], [1, 0]),
        alphaOver: flat ? 1 : fade(0.08, 0.45),
        color: ['core', 'accent', 'primary'],
        glow: soft ? 0.68 : 0,
      });
    }
  }

  // ---- Pass 4: Bold sculpted soaring birds (`birds`, object part) leading cleanly in front of all dust wakes.
  const birdLife = (u: number): number => {
    if (u < 0.09) return ease.outCubic(u / 0.09);
    if (u < 0.87) return 1;
    const v = 1 - ease.in(clamp01((u - 0.87) / 0.1));
    return flat && v < 0.2 ? 0 : v;
  };
  for (const { b, bHalf, flapCycles, posAt, pitchAt } of birdSpecs) {
    fx.shape(flyingBird, {
      name: 'birds',
      at: b.start,
      dur: FLY_DUR,
      pos: (u) => posAt(u),
      size: (u) => bHalf * birdLife(u),
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: flat ? 1 : keys([0, 0.85], [0.08, 1], [0.88, 1], [0.98, 0]),
      glow: soft ? 0.28 : 0,
      p: {
        flap: (u) => Math.sin(u * TAU * flapCycles + b.flapPhase),
        tilt: (u) => pitchAt(u),
      },
    });
  }

  // ---- 5. Warm atmospheric light sweeping across the flock (`light`).
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.5,
    pos: [0, 0.1],
    color: 'accent',
    intensity: (u) => {
      const env = u < 0.14 ? ease.outCubic(u / 0.14) : 1 - ease.in(clamp01((u - 0.14) / 0.82));
      return 0.75 * env * Math.sqrt(fx.intensity);
    },
    radius: spanX * 1.4,
  });

  // ---- Sounds: soft wing-sweep takeoff, mid-flight rustle, fading glide and settling dust shimmer.
  fx.sound('whoosh', { at: 0.04, volume: 0.3, pitch: 1.25 });
  fx.sound('sweep', { at: 0.36, volume: 0.24, pitch: 1.15 });
  fx.sound('whoosh', { at: 0.86, volume: 0.2, pitch: 1.45 });
  fx.sound('sparkle', { at: 1.08, volume: 0.16, pitch: 1.2 });
}

export default defineEffect({
  id: 'nature.bird-dust-trails',
  title: 'Birds leaving dust trails',
  category: 'nature',
  kind: 'trail',
  objects: ['birds'],
  use: 'A flock of soaring birds glides across the sky leaving curved fading dust trails, billowing wake puffs and settling grains: play it for scenic flybys, desert winds or dash wakes, or set objects: false for standalone fading dust trails.',
  find: {
    en: [
      'birds leaving fading dust trails',
      'birds leaving dust trails',
      'bird dust trail',
      'flock with dust trails',
      'flying birds dust wake',
      'birds flying with trails',
      'soaring birds trail',
      'flock flyby dust',
    ],
    zh: ['飞鸟尘埃拖尾', '鸟群渐隐尘尾', '飞鸟拖尾', '鸟群飞过尘土', '渐隐尘埃轨迹'],
  },
  events: ['dash', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.68,
  extentMax: 4.15,
  elemental: true,
  params: {
    count: { default: 5, min: 2, max: 6, about: 'Number of flying birds in the flock, rounded to a whole number.' },
    birdSize: { default: 1.0, min: 0.65, max: 1.4, about: 'Size of each soaring bird silhouette relative to the default size.' },
    flapRate: { default: 3.5, min: 1.5, max: 6.5, about: 'Wingbeat cycles per second as the birds glide and bank across the scene.' },
    flightSpan: { default: 2.25, min: 1.4, max: 2.9, about: 'Horizontal half-span of the flock flight path across the scene, in units.' },
    arcHeight: { default: 0.55, min: 0.12, max: 1.05, about: 'Vertical swoop wave and formation height of the flock, in units.' },
    trailLength: { default: 0.44, min: 0.18, max: 0.64, about: 'Seconds of fading dust ribbon trailing behind each bird before it dissolves.' },
    trailWidth: { default: 0.24, min: 0.12, max: 0.42, about: 'Width of the fading dust ribbons and wake puffs behind each bird, in units.' },
    dustDensity: { default: 1.0, min: 0.25, max: 1.8, about: 'Density of billowing dust puffs and settling grains shed along each bird wake.' },
  },
  variants: {
    swallows: {
      about: 'Agile blue-and-gold swallows darting along a high swoop with slim, crisp fading streaks.',
      colors: ['#4fa3ff', '#1e2c59', '#ffe07a'],
      speed: 1.25,
      params: { count: 6, birdSize: 0.78, flapRate: 5.5, arcHeight: 0.88, trailWidth: 0.14, trailLength: 0.38, dustDensity: 0.65 },
    },
    desertSand: {
      about: 'Warm ochre canyon birds gliding low and wide, leaving thick, lingering clouds of golden desert dust.',
      colors: ['#e8a44a', '#7a3e1d', '#fff0b8'],
      speed: 0.85,
      params: { count: 3, birdSize: 1.22, flapRate: 2.2, arcHeight: 0.24, trailLength: 0.6, trailWidth: 0.36, dustDensity: 1.65 },
    },
    phoenixFlock: {
      about: 'Luminous ember-red birds soaring high with bright additive ash-and-spark trails.',
      colors: ['#ff5a1f', '#9c1428', '#ffdf6b'],
      parts: { dustTrails: { blend: 'add' }, dustMotes: { blend: 'add' } },
      params: { count: 5, birdSize: 1.18, flapRate: 3.0, arcHeight: 0.96, trailLength: 0.58, trailWidth: 0.3, dustDensity: 1.4 },
    },
    duskCrows: {
      about: 'A moody twilight murder of dark-winged crows scattering sparse pale ash motes across a flat sky.',
      colors: ['#564a82', '#1c182c', '#cbbcf5'],
      speed: 0.9,
      params: { count: 6, birdSize: 1.26, flapRate: 2.4, arcHeight: 0.34, trailLength: 0.32, trailWidth: 0.18, dustDensity: 0.45 },
    },
    sunlitSandTrail: {
      about: 'A standalone warm golden sand trail drifting and fading in bright sunlight with billowing dust puffs and glinting grains.',
      colors: ['#f0c46c', '#b67d38', '#fff7d4'],
      speed: 0.8,
      glow: 1.25,
      parts: {
        birds: { off: true },
        dustMotes: { blend: 'add', size: 1.25 },
        light: { brightness: 1.35 },
      },
      params: { count: 2, birdSize: 0.68, flapRate: 1.6, flightSpan: 2.35, arcHeight: 0.14, trailLength: 0.62, trailWidth: 0.36, dustDensity: 1.45 },
    },
    starlightSandTrail: {
      about: 'A standalone fading starlight trail shimmering over warm sand dust with bright additive celestial motes and soft afterglow.',
      colors: ['#cfe6ff', '#c99752', '#fff8d6'],
      speed: 0.9,
      glow: 1.45,
      parts: {
        birds: { off: true },
        dustTrails: { blend: 'add', colors: ['#dff0ff', '#9ec4ff', '#fff9d6'] },
        dustPuffs: { colors: ['#e0b36e', '#94632f', '#f5ddb0'] },
        dustMotes: { blend: 'add', size: 1.5, colors: ['#e8f4ff', '#94c4ff', '#ffffff'] },
      },
      params: { count: 2, birdSize: 0.68, flapRate: 1.8, flightSpan: 2.45, arcHeight: 0.22, trailLength: 0.6, trailWidth: 0.26, dustDensity: 1.65 },
    },
    crescentFlyby: {
      about: 'Five pale birds skim in a crescent with short wakes of low, sandy dust.',
      colors: ['#fff6df', '#95bdc9', '#ffce83'],
      speed: 0.78,
      glow: 0.65,
      parts: {
        dustTrails: { offset: [0, -0.12], size: 0.65, colors: ['#aa804e', '#745334', '#dfbc81'] },
        dustPuffs: { offset: [0, -0.16], colors: ['#b68451', '#846343', '#d4ae79'] },
        dustMotes: { offset: [0, -0.2], size: 0.78, colors: ['#deb277', '#ba8454', '#ffe4a6'] },
      },
      params: { count: 5, birdSize: 0.8, flapRate: 2.1, flightSpan: 1.62, arcHeight: 0.14, trailLength: 0.22, trailWidth: 0.2, dustDensity: 0.85 },
    },
    greenSandTrail: {
      about: 'A standalone fading emerald-green trail sweeping across warm sandy dust puffs with glowing green settling grains.',
      colors: ['#22dd55', '#156e35', '#c4ff9e'],
      speed: 0.95,
      glow: 1.15,
      parts: {
        birds: { off: true },
        dustPuffs: { colors: ['#dfb673', '#966b38', '#f2ddb2'] },
        dustMotes: { blend: 'add', size: 1.2 },
      },
      params: { count: 2, birdSize: 0.68, flapRate: 1.7, flightSpan: 2.25, arcHeight: 0.16, trailLength: 0.56, trailWidth: 0.3, dustDensity: 1.25 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
