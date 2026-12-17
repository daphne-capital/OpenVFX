import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { kickingBird, sandScratch } from '../../shapes/nature-bird-kick-debris.ts';

type Params =
  | 'kicks'
  | 'kickForce'
  | 'fanSpread'
  | 'debrisCount'
  | 'debrisSize'
  | 'sandSpray'
  | 'dustCloud'
  | 'birdSize';

/** Total play duration in seconds. All kicks finish by ~0.92 s so particles and dust settle cleanly before 1.8 s. */
const DURATION = 1.8;
/** Default backward-upward launch direction (bird faces +x, kicks debris up and back along -x). */
const BACK_DIR = Math.PI * 0.71;
/** Gravity acting on flung beach debris and sand grains, in units/s^2. */
const GRAVITY = 12.2;

/** Shrink kicked debris smoothly as it lands back into the beach sand so nothing falls below the shore line. */
function landInSand(p: Particle): void {
  if (p.y < -0.06) p.size *= Math.max(0, (p.y + 0.32) / 0.26);
}

/** Compute kick timestamps across the active window so 1..5 kicks are rhythmic and finish well before DURATION. */
function kickTimes(count: number, jitter: number): number[] {
  const n = Math.max(1, Math.min(5, Math.round(count)));
  if (n === 1) return [0.22 + jitter * 0.03];
  const start = 0.14 + jitter * 0.02;
  const end = Math.min(0.90, start + (n - 1) * 0.28);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    out.push(start + ((end - start) * i) / (n - 1));
  }
  return out;
}

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;

  const kicks = calm ? 1 : Math.max(1, Math.min(5, Math.round(fx.p.kicks)));
  const kf = fx.p.kickForce * (calm ? 0.72 : 1);
  const fan = fx.p.fanSpread;
  const debrisN = fx.p.debrisCount * (calm ? 0.6 : 1);
  const debrisS = fx.p.debrisSize;
  const sandN = fx.p.sandSpray * (calm ? 0.55 : 1);
  const dustLvl = fx.p.dustCloud;
  const birdS = fx.p.birdSize;

  // Per-seed subtle variation in posture and kick cadence so seeds visibly differ.
  const seedJitter = fx.rand.range(-0.5, 0.5);
  const seedTilt = calm ? 0 : fx.rand.range(-0.08, 0.08);
  const times = kickTimes(kicks, seedJitter);
  const firstKick = times[0] ?? 0.14;
  const lastKick = times[times.length - 1] ?? firstKick;

  // Bird geometry placement: foot rests cleanly on y = 0 at x ≈ 0.92; kicking foot scrapes around (0.48, 0.06).
  // Shape draws inside 0.78 of its quad so its beak, tail and kicking toes never touch the quad border.
  const birdQuad = 1.34 * birdS;
  const birdX = 0.88;
  const birdY = 0.78 * 0.78 * birdQuad;
  const footX = birdX - 0.34 * 0.78 * birdQuad;

  // ---- 1. Ground scratch tracks & claw-rake grooves behind the kicking foot
  const scratchDur = Math.min(DURATION - 0.24, Math.max(1.36, lastKick + 0.56));
  const scratchScale = (u: number): number => {
    if (u < 0.1) return ease.outCubic(u / 0.1);
    if (u > 0.76) {
      const s = 1 - ease.inCubic(clamp01((u - 0.76) / 0.22));
      return s < (flat ? 0.08 : 0.02) ? 0 : s;
    }
    return 1;
  };
  const scratchReveal = (u: number): number => {
    const t = firstKick - 0.04 + u * scratchDur;
    const span = Math.max(0.18, lastKick - firstKick + 0.18);
    return ease.outCubic(clamp01((t - firstKick + 0.02) / span));
  };
  const scratchW = 1.18 * (0.78 + 0.22 * birdS);
  const scratchH = 0.72 * (0.78 + 0.22 * birdS);
  fx.shape(sandScratch, {
    name: 'scratch',
    space: 'ground',
    at: Math.max(0, firstKick - 0.04),
    dur: scratchDur,
    pos: [footX - 0.32, -0.02],
    size: [(u) => scratchW * scratchScale(u), (u) => scratchH * scratchScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.92], [0.76, 0.85], [0.98, 0]),
    glow: soft ? 0.12 : 0,
    p: {
      reveal: scratchReveal,
      shrink: 1,
      spread: 0.55 + 0.55 * (fan / 1.4),
    },
  });

  // ---- 2. Billowing beach sand / dirt cloud kicking back behind the bird (drawn behind bird so legs stay crisp)
  const dustScale = (0.50 + 0.38 * dustLvl) / Math.sqrt(fx.look.chunk);
  const dustCountPerKick = Math.max(2, Math.round((2.4 + 4.4 * dustLvl) * n * (calm ? 0.65 : 1)));
  for (let i = 0; i < times.length; i++) {
    const t = times[i] ?? firstKick;
    const cap = Math.max(0.36, DURATION - 0.14 - t);
    const dustLife: [number, number] = [Math.min(cap * 0.64, 0.48), Math.min(cap, 0.80)];
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: t + 0.03,
      emit: 0.08,
      count: dustCountPerKick,
      life: dustLife,
      from: { shape: 'box', w: 0.24, h: 0.12, at: [footX - 0.44, 0.14] },
      dir: Math.PI * 0.84,
      spread: 0.46 + 0.30 * fan,
      speed: [2.6 * kf, 5.0 * kf],
      drag: 1.55,
      gravity: -0.85 * (0.65 + 0.35 * dustLvl),
      wobble: { amp: calm ? 0.05 : 0.16, freq: 1.3 },
      size: [0.20 * dustScale, 0.38 * dustScale],
      sizeOver: flat
        ? keys([0, 0.30], [0.24, 0.94], [0.68, 1.06], [1, 0])
        : keys([0, 0.28], [0.24, 1.0], [0.72, 1.30], [0.92, 0.48], [1, 0]),
      rot: [0, TAU],
      spin: calm ? [-0.8, 0.8] : [-2.8, 2.8],
      alpha: flat ? 0.92 : 0.66,
      alphaOver: flat ? undefined : fade(0.08, 0.44),
      color: ['secondary', 'primary', 'core'],
      glow: soft ? 0.10 : 0,
    });
    fx.light({
      name: 'dust',
      at: t,
      dur: 0.26,
      pos: [footX - 0.52, 0.24],
      color: 'accent',
      intensity: keys([0, 0.45 * n], [0.35, 0.24 * n], [1, 0]),
      radius: 1.5 + 0.45 * dustLvl,
    });
  }

  // ---- 3. The scratching / kicking bird (object part: turns off cleanly with objects: false)
  const kickPulse = (t: number): { kick: number; swing: number; alt: number } => {
    let bestKick = 0;
    let bestSwing = 0;
    let alt = 0;
    for (let i = 0; i < times.length; i++) {
      const kt = times[i] ?? firstKick;
      const dt = t - kt;
      // Wind-up [-0.08..0], fast kick [0..0.06], expressive peak hold [0.06..0.16], return [0.16..0.28]
      if (dt >= -0.08 && dt <= 0.28) {
        alt = i % 2;
        if (dt < 0) {
          const w = 1 - Math.abs(dt) / 0.08;
          bestSwing = -0.32 * Math.sin(w * Math.PI * 0.5);
          bestKick = 0.2 * w;
        } else if (dt < 0.06) {
          const k = ease.outCubic(dt / 0.06);
          bestKick = Math.max(bestKick, k);
          bestSwing = Math.max(bestSwing, k);
        } else if (dt < 0.16) {
          bestKick = 1;
          bestSwing = 1;
        } else {
          const r = 1 - ease.smooth((dt - 0.16) / 0.12);
          bestKick = Math.max(bestKick, r);
          bestSwing = Math.max(bestSwing, r);
        }
      }
    }
    return { kick: bestKick, swing: bestSwing, alt };
  };

  const birdDur = Math.min(DURATION - 0.24, Math.max(1.38, lastKick + 0.58));
  const birdScale = (u: number): number => {
    if (u < 0.07) return 0.38 + 0.62 * ease.outCubic(u / 0.07);
    if (u > 0.78) {
      const s = 1 - ease.inCubic(clamp01((u - 0.78) / 0.20));
      return s < (flat ? 0.08 : 0.02) ? 0 : s;
    }
    return 1;
  };

  fx.shape(kickingBird, {
    name: 'bird',
    dur: birdDur,
    pos: (u) => [birdX, birdY * birdScale(u)],
    size: (u) => birdQuad * birdScale(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.3], [0.07, 1], [0.78, 1], [0.98, 0]),
    glow: soft ? 0.16 : 0,
    p: {
      kick: (u) => kickPulse(u * birdDur).kick,
      swing: (u) => kickPulse(u * birdDur).swing,
      alt: (u) => kickPulse(u * birdDur).alt,
      vis: 1,
      tilt: seedTilt,
    },
  });

  // ---- 4. Per-kick curved swoosh arcs, flung beach debris, fine sand spray, and sounds
  for (let i = 0; i < times.length; i++) {
    const t = times[i] ?? firstKick;
    const origin: Vec2 = [footX - 0.12, 0.10];
    const cap = Math.max(0.36, DURATION - 0.14 - t);
    const lifeCap = (lo: number, hi: number): [number, number] => [Math.min(cap * 0.64, lo), Math.min(cap, hi)];

    // 4a. Sweeping curved crescent kick-swoosh scooping up and back from the sand
    const arcR = (0.76 + 0.36 * kf) * (0.85 + 0.15 * birdS);
    const arcW = (flat ? 0.095 : 0.078) * (0.8 + 0.2 * kf) * (pixel ? 1.15 : 1);
    const arcDur = calm ? 0.20 : 0.18;
    fx.ribbon({
      name: 'kickArc',
      at: t,
      dur: arcDur,
      segments: 12,
      path: (s, u): Vec2 => {
        const sweep = s * ease.outCubic(Math.min(1, u * 1.4));
        // Circular scoop starting low under the foot (-PI/2) and curling backward-upward toward -PI*1.12
        const ang = -Math.PI * 0.48 - sweep * Math.PI * 0.68;
        const cx = origin[0] - 0.04;
        const cy = origin[1] + arcR * 0.92;
        return [cx + Math.cos(ang) * arcR * 1.15, cy + Math.sin(ang) * arcR * 0.88];
      },
      head: (u) => ease.outCubic(clamp01(u * 1.55)),
      tail: (u) => ease.inCubic(clamp01((u - 0.16) / 0.84)),
      width: (u) => arcW * (u < 0.7 ? 1 : 1 - ease.inCubic((u - 0.7) / 0.3)),
      taper: (s) => Math.sin(Math.PI * clamp01(s)),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : keys([0, 0.92], [0.7, 0.85], [1, 0]),
      glow: soft ? 0.55 : 0,
    });

    // 4b. Chunkier beach debris: shells, pebbles and clods tumbling high & far under real gravity
    const primaryDebris = Math.max(1, Math.round(debrisN * 0.62)) * n;
    const chipDebris = Math.max(1, Math.round(debrisN * 0.48)) * n;
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: t + 0.01,
      emit: 0.04,
      count: primaryDebris,
      life: lifeCap(0.46, 0.75),
      from: { shape: 'disc', r: 0.14, at: origin },
      dir: BACK_DIR,
      spread: fan,
      speed: [4.2 * kf, 7.2 * kf],
      gravity: GRAVITY,
      drag: 0.42,
      size: [0.13 * debrisS, 0.24 * debrisS],
      aspect: [1.0, 1.45],
      rot: [0, TAU],
      spin: calm ? [-3, 3] : [-10, 10],
      sizeOver: flat ? keys([0, 0.85], [0.12, 1], [0.78, 0.9], [1, 0]) : keys([0, 0.7], [0.14, 1], [0.82, 0.88], [1, 0]),
      alpha: 0.98,
      alphaOver: flat ? undefined : fade(0.04, 0.26),
      color: ['primary', 'secondary', 'accent'],
      glow: soft ? 0.2 : 0,
      each: landInSand,
    });
    // Elongated driftwood splinters / broken shell fragments arcing out cleanly
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: t + 0.02,
      emit: 0.05,
      count: chipDebris,
      life: lifeCap(0.42, 0.70),
      from: { shape: 'disc', r: 0.12, at: origin },
      dir: BACK_DIR - 0.06,
      spread: fan * 1.08,
      speed: [3.8 * kf, 6.8 * kf],
      gravity: GRAVITY * 0.92,
      drag: 0.52,
      size: [0.095 * debrisS, 0.16 * debrisS],
      aspect: [1.7, 2.55],
      rot: [0, TAU],
      spin: calm ? [-4, 4] : [-13, 13],
      sizeOver: flat ? keys([0, 0.85], [0.76, 0.85], [1, 0]) : keys([0, 0.7], [0.15, 1], [0.82, 0.78], [1, 0]),
      alpha: 0.96,
      alphaOver: flat ? undefined : fade(0.04, 0.26),
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.3 : 0,
      each: landInSand,
    });

    // 4c. Fine beach sand spray & sunlit shell glints spraying out in a faster fan (0 turns off cleanly)
    if (sandN > 0) {
      fx.sprites({
        name: 'sand',
        sprite: 'mote',
        at: t + 0.01,
        emit: 0.05,
        count: sandN * n,
        life: lifeCap(0.38, 0.66),
        from: { shape: 'disc', r: 0.14, at: origin },
        dir: BACK_DIR + 0.06,
        spread: fan * 1.15,
        speed: [3.6 * kf, 6.9 * kf],
        gravity: GRAVITY * 0.82,
        drag: 0.78,
        size: [0.072, 0.12],
        aspect: [1.4, 2.3],
        rot: 'velocity',
        sizeOver: flat ? keys([0, 0.9], [0.72, 0.72], [1, 0]) : keys([0, 0.8], [0.2, 1], [0.82, 0.55], [1, 0]),
        alpha: 0.96,
        alphaOver: flat ? undefined : fade(0.05, 0.34),
        color: ['accent', 'core', 'primary'],
        glow: soft ? 0.36 : 0,
        each: landInSand,
      });
      // Sunlit quartz & shell glints catching the light mid-air
      fx.sprites({
        name: 'sand',
        sprite: 'spark',
        at: t + 0.02,
        emit: 0.04,
        count: Math.max(2, Math.round(sandN * 0.25)) * n,
        life: lifeCap(0.28, 0.48),
        from: { shape: 'disc', r: 0.12, at: origin },
        dir: BACK_DIR - 0.04,
        spread: fan * 0.9,
        speed: [4.0 * kf, 7.1 * kf],
        gravity: GRAVITY * 0.78,
        drag: 0.74,
        size: [0.07, 0.115],
        aspect: [1.3, 1.9],
        rot: 'velocity',
        sizeOver: flat ? keys([0, 1], [0.68, 0.65], [1, 0]) : keys([0, 0.4], [0.2, 1], [0.8, 0.6], [1, 0]),
        alpha: 0.96,
        alphaOver: flat ? undefined : fade(0.05, 0.36),
        color: ['core', 'accent'],
        glow: soft ? 0.6 : 0,
        each: landInSand,
      });
    }

    // Scratchy sand flick sound per kick
    fx.sound('whoosh', { at: t, volume: 0.42, pitch: 1.35 + i * 0.06 });
    fx.sound('hit', { at: t + 0.02, volume: 0.28, pitch: 1.45 - i * 0.04 });
  }

  fx.feel(calm ? {} : { shake: 0.08 });
}

export default defineEffect({
  id: 'nature.bird-kick-debris',
  title: 'Bird kicking beach debris',
  category: 'nature',
  kind: 'spray',
  objects: ['bird'],
  use: 'A shorebird or ground bird scratches backward on sand or dirt, flinging a fan of shells, pebbles, sand grains and dust behind it; place at the bird feet facing right.',
  find: {
    en: [
      'bird kicking beach debris',
      'bird kicking sand',
      'bird scratching ground',
      'bird kicking up dirt cloud',
      'shorebird dig',
      'beach debris kick',
      'sand kick',
      'bird dirt cloud',
      'foraging bird',
      'pebble spray',
    ],
    zh: ['鸟踢海滩碎屑', '鸟刨沙', '鸟踢起尘土云', '海鸟踢沙', '鸟刨土扬尘', '海滩碎屑飞溅'],
  },
  events: ['footstep', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [-0.35, 0.85],
  extentMax: 5.5,
  params: {
    kicks: {
      default: 3,
      min: 1,
      max: 5,
      about: 'Number of rapid backward scratches the bird makes in the sand, rounded to a whole number.',
    },
    kickForce: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'How hard the bird kicks: higher throws shells, debris and sand faster and farther back.',
    },
    fanSpread: {
      default: 0.75,
      min: 0.25,
      max: 1.4,
      about: 'Angular spread of the kicked beach debris and sand spray, in radians.',
    },
    debrisCount: {
      default: 11,
      min: 2,
      max: 20,
      about: 'Number of beach debris pieces (shells, pebbles, driftwood chips) thrown per kick.',
    },
    debrisSize: {
      default: 1,
      min: 0.6,
      max: 1.6,
      about: 'Scale of the flung shells, pebbles and clods.',
    },
    sandSpray: {
      default: 16,
      min: 0,
      max: 32,
      about: 'Fine sand grains and shell glints sprayed with each kick; 0 for none.',
    },
    dustCloud: {
      default: 0.78,
      min: 0.3,
      max: 2.4,
      about: 'Volume and puff size of the kicked-up sand or dirt cloud billowing behind the bird.',
    },
    birdSize: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the scratching bird figure.',
    },
  },
  variants: {
    dirtCloud: {
      about: 'A bird kicking up a thick, billowing dry dirt cloud with earthy clods and heavy hanging dust puffs.',
      colors: ['#c89c6c', '#7c5838', '#f2dbb8'],
      params: { dustCloud: 2.3, sandSpray: 26, debrisCount: 5, debrisSize: 0.78, kickForce: 1.15, fanSpread: 1.05 },
      parts: { dust: { size: 1.22 }, debris: { opacity: 0.72 } },
    },
    wetMud: {
      about: 'Heavy clumps of dark wet shoreline mud and shells flung low with no airborne dust.',
      colors: ['#8f623d', '#4d311c', '#d4b48c'],
      params: { debrisCount: 16, debrisSize: 1.5, dustCloud: 0.3, sandSpray: 8, kickForce: 0.85, fanSpread: 0.55 },
      parts: { dust: { off: true } },
    },
    franticDig: {
      about: 'Rapid five-kick beach dig throwing a wide high fountain of bright shells, pebbles and sand.',
      colors: ['#f5cc7a', '#d98a4a', '#fff6dc'],
      params: { kicks: 5, kickForce: 1.4, fanSpread: 1.2, debrisCount: 17, sandSpray: 30, dustCloud: 1.2 },
      speed: 1.15,
      pitch: 1.18,
    },
    snowScratch: {
      about: 'A winter bird scratching through powdery snow, kicking up icy shards and a pale frosty puff.',
      colors: ['#8ed0ff', '#4284c7', '#f0f8ff'],
      params: { kicks: 2, debrisCount: 8, debrisSize: 0.82, sandSpray: 28, dustCloud: 1.55, fanSpread: 0.95 },
      glow: 0.6,
    },
    emberAsh: {
      about: 'A fiery bird kicking glowing cinders and bright ash plumes across scorched ground.',
      colors: ['#ff7a29', '#b8291e', '#ffe073'],
      params: { kicks: 4, kickForce: 1.28, debrisCount: 14, sandSpray: 24, dustCloud: 1.3 },
      parts: { sand: { blend: 'add' }, kickArc: { blend: 'add' } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
