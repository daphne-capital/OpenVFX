import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { crackedMirrorPane, memoryHaloRing } from '../../shapes/arcane-memory-shard-recall.ts';

type Params =
  | 'radius'
  | 'shardCount'
  | 'driftSpeed'
  | 'glintRate'
  | 'fractureGap'
  | 'shardSize'
  | 'haloWeight'
  | 'dust';

// Two seconds: exact whole frames in 15 fps toon (30) and 12 fps pixel (24), so the drift loop never stutters.
const PERIOD = 2;
// Opening lift window; standing layers begin here for a clean hand-off in every theme.
const OPEN = 0.32;
// Graceful gathering release after stop().
const RELEASE = 0.55;
const UP = Math.PI / 2;

/** Shrink-shut close curve: draws in gently, then collapses cleanly to 0 before the release ends. */
function closeRecall(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
    if (e >= 0.64) return 0;
    const s = 1.05 * (1 - ease.inCubic((e - 0.14) / (0.64 - 0.14)));
    return flat && s < 0.3 ? 0 : s;
  };
}

/** Thickness collapses crisply so flat themes leave zero hairline ghosts or pixel checkers. */
const closeThick = keys([0, 1], [0.22, 1.04], [0.62, 0], [1, 0]);
const closeParticles = { size: keys([0, 1], [0.32, 0]) };

/** Smooth curved memory-stitch ribbon orbiting between outer shards and the recall core. */
function threadPath(arm: number, radius: number, turns: number, phase: number): (s: number, u: number) => Vec2 {
  const base = (arm * TAU) / 3 + phase * TAU;
  return (s, u) => {
    const spin = u * turns * TAU;
    const ang = base + spin + (s - 0.5) * 1.45;
    const r = radius * (0.72 + 0.34 * Math.sin(s * Math.PI));
    const lift = 0.18 * radius * Math.sin(s * TAU + u * TAU);
    return [Math.cos(ang) * r, Math.sin(ang) * r + lift];
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const driftTurns = calm ? 0 : Math.round(fx.p.driftSpeed);
  const glintCycles = calm ? 1 : Math.max(1, Math.round(fx.p.glintRate * 0.5));
  const phase = fx.rand.next();
  const shut = closeRecall(flat);

  const mirrorQuad = 1.06 * R;
  const haloQuad = 1.48 * R;
  const ringW = 0.03 * fx.p.haloWeight * Math.sqrt(chunk);
  const introAlpha = flat ? 1 : fade(0.05, 0);
  const liftUp = (u: number): Vec2 => [0, -0.32 * R * (1 - ease.outCubic(u))];
  const growMirror = (u: number): number => mirrorQuad * (0.48 + 0.52 * ease.outBack(u));
  const growHalo = (u: number): number => haloQuad * (0.44 + 0.56 * ease.outBack(u));

  // ---- Soft memory aura behind the mirror cluster (soft themes only so flat themes stay crisp).
  if (soft) {
    fx.shape(glow, {
      name: 'recallHalo', loop: false, dur: OPEN, pos: liftUp, size: R * 1.12,
      color: 'secondary', color2: 'primary', glow: 0.7,
      alpha: (u) => 0.24 * ease.out(u), p: { radius: 0.96, power: 1.85 },
    });
    fx.shape(glow, {
      name: 'recallHalo', at: OPEN, size: R * 1.16, color: 'secondary', color2: 'primary', glow: 0.7,
      alpha: (u) => 0.18 + 0.1 * pulse(1)(u), p: { radius: 0.96, power: 1.85 },
      close: { size: shut, alpha: keys([0, 1], [0.6, 0], [1, 0]) },
    });
  }

  // ---- Faceted recall halo ring encircling the floating shards (secondary + accent + core).
  fx.shape(memoryHaloRing, {
    name: 'recallHalo', loop: false, dur: OPEN, pos: liftUp, size: growHalo,
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0.65, alpha: introAlpha,
    p: { radius: 0.74, width: ringW, turns: 0, phase, pulse: ramp(0.4, 1, ease.out), thick: ramp(0.55, 1, ease.out) },
  });
  fx.shape(memoryHaloRing, {
    name: 'recallHalo', at: OPEN, size: haloQuad,
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0.65,
    p: {
      radius: 0.74,
      width: ringW,
      turns: driftTurns,
      phase,
      pulse: (u) => 0.65 + 0.35 * pulse(1)(u),
      thick: 1,
    },
    close: { size: shut, p: { thick: closeThick } },
  });

  // ---- Curved luminous memory-stitch ribbons sweeping gracefully between the floating shards.
  const ribbonW = 0.055 * fx.p.haloWeight * Math.sqrt(R) * (flat ? 1.2 : 1);
  const ribTurns = calm ? 0 : Math.max(1, driftTurns);
  for (let arm = 0; arm < 3; arm += 1) {
    fx.ribbon({
      name: 'threads', at: OPEN,
      path: threadPath(arm, R * 0.98, ribTurns, phase),
      head: (u) => 0.72 + 0.24 * pulse(1)(u),
      tail: (u) => 0.04 + 0.18 * pulse(1)(u),
      width: (u) => ribbonW * (0.75 + 0.25 * pulse(1)(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'primary', 'core'],
      alpha: 1,
      glow: 0.85,
      segments: 18,
      close: { size: closeThick, alpha: keys([0, 1], [0.58, 1], [0.64, 0], [1, 0]) },
    });
  }

  // ---- Cracked hand-mirror shards floating at the centre (primary + core + secondary facets).
  fx.shape(crackedMirrorPane, {
    name: 'mirrorCore', loop: false, dur: OPEN, pos: liftUp, size: growMirror,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75, alpha: introAlpha,
    p: {
      gap: ramp(0.025, fx.p.fractureGap, ease.outCubic),
      glintCycles: 1,
      driftCycles: 0,
      phase,
      thick: ramp(0.6, 1, ease.out),
      scale: 1,
    },
  });
  fx.shape(crackedMirrorPane, {
    name: 'mirrorCore', at: OPEN, size: mirrorQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.75,
    p: {
      gap: fx.p.fractureGap,
      glintCycles,
      driftCycles: driftTurns,
      phase,
      thick: 1,
      scale: 1,
    },
    close: { size: shut, p: { thick: closeThick, gap: ramp(1, 0.25, ease.in) } },
  });

  // ---- Loose cracked mirror shards lifting off the floor and drifting in slow buoyant air currents.
  // Real negative gravity (buoyancy) so a game's gravity: 0 option visibly stops the lift.
  const shardScale = fx.p.shardSize * Math.sqrt(R);
  const driftOmega = calm ? 0 : (TAU * Math.max(0.25, fx.p.driftSpeed)) / PERIOD;
  const riseSize = pix ? keys([0, 0.4], [0.16, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.8, 0.85], [1, 0.15]);
  const riseAlpha = pix ? undefined : fade(0.12, 0.28);

  // Opening lift off the attic floor.
  fx.sprites({
    name: 'shards', loop: false, sprite: 'shard', count: fx.p.shardCount * 0.75 * k, emit: 0.16, life: [0.55, 0.9],
    from: { shape: 'box', w: 1.65 * R, h: 0.3 * R, at: [0, -0.68 * R] },
    dir: UP, spread: 0.55, speed: [0.55 * R, 1.15 * R], gravity: -1.75 * R, drag: 1.8,
    size: [0.09 * shardScale, 0.16 * shardScale], aspect: pix ? [1.2, 1.8] : [1.5, 2.6],
    rot: [0, TAU], spin: calm || pix ? 0 : [-2.8, 2.8],
    sizeOver: riseSize, alphaOver: riseAlpha,
    color: ['core', 'primary', 'secondary'], glow: 0.8,
    close: closeParticles,
  });

  // Sustained drifting mirror shards (max life 1.0 divides PERIOD = 2 cleanly).
  fx.sprites({
    name: 'shards', at: OPEN, sprite: 'shard', rate: fx.p.shardCount * 0.65 * fx.intensity, life: [0.65, 1],
    from: { shape: 'ring', r: 1.22 * R },
    dir: UP, spread: 1.0, speed: [0.28 * R, 0.68 * R], gravity: -1.1 * R, drag: 1.5,
    orbit: calm ? 0 : [driftOmega * 0.22, driftOmega * 0.42],
    pull: { to: [0, 0.22 * R], over: (u) => 0.24 * u * u },
    size: [0.095 * shardScale, 0.17 * shardScale], aspect: pix ? [1.2, 1.8] : [1.6, 2.7],
    rot: [0, TAU], spin: calm || pix ? 0 : [-3.2, 3.2],
    sizeOver: riseSize, alphaOver: riseAlpha,
    wobble: { amp: calm ? 0.02 : 0.08, freq: 1.1 },
    color: ['primary', 'core', 'secondary'], glow: 0.85,
    close: closeParticles,
  });

  // Accent glass splinters catching the complementary memory tint.
  fx.sprites({
    name: 'shards', at: OPEN, sprite: 'shard', rate: fx.p.shardCount * 0.35 * fx.intensity, life: [0.5, 1],
    from: { shape: 'ring', r: 0.98 * R },
    dir: UP, spread: 1.2, speed: [0.25 * R, 0.6 * R], gravity: -0.95 * R, drag: 1.6,
    orbit: calm ? 0 : [-driftOmega * 0.28, -driftOmega * 0.14],
    size: [0.08 * shardScale, 0.14 * shardScale], aspect: pix ? [1.1, 1.7] : [1.5, 2.5],
    rot: [0, TAU], spin: calm || pix ? 0 : [-3.6, 3.6],
    sizeOver: riseSize, alphaOver: riseAlpha,
    color: ['accent', 'core'], glow: 0.85,
    close: closeParticles,
  });

  // Ending convergence: loose shards draw back into the centre as the recall concludes.
  fx.sprites({
    name: 'shards', when: 'stop', sprite: 'shard', count: fx.p.shardCount * 0.65 * k, emit: 0.06,
    life: flat ? [0.16, 0.24] : [0.2, 0.3],
    from: { shape: 'ring', r: 1.08 * R }, speed: 0,
    pull: { to: [0, 0], over: (u) => ease.in(u) },
    orbit: calm ? 0 : [driftOmega * 0.35, driftOmega * 0.65],
    size: [0.08 * shardScale, 0.14 * shardScale], aspect: pix ? [1.1, 1.6] : [1.5, 2.3],
    rot: [0, TAU], spin: calm || pix ? 0 : [-4, 4],
    sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
    color: ['core', 'primary', 'accent'], glow: 0.9,
  });

  // ---- Brief white specular glints flashing off turning shards (max life 0.5 divides PERIOD = 2).
  const glintSize = fx.p.shardSize * Math.sqrt(R);
  fx.sprites({
    name: 'glints', at: OPEN, sprite: 'flare', rate: fx.p.glintRate * 2.5 * fx.intensity, life: [0.25, 0.5],
    from: { shape: 'disc', r: 1.25 * R }, speed: 0,
    gravity: -0.45 * R, drag: 2,
    size: [0.16 * glintSize, 0.29 * glintSize],
    sizeOver: pix ? keys([0, 0.4], [0.35, 1], [0.75, 0.65], [1, 0]) : bump(0.35),
    alphaOver: pix ? undefined : bump(0.35),
    spin: calm || pix ? 0 : [-1.8, 1.8],
    color: ['core', 'accent', 'primary'], glow: 1,
    close: closeParticles,
  });

  // Opening and closing specular flash glints.
  if (fx.p.glintRate > 0) {
    fx.sprites({
      name: 'glints', loop: false, at: 0.04, sprite: 'flare', count: Math.max(3, fx.p.glintRate * 0.9) * k, emit: 0.12,
      life: [0.22, 0.36], from: { shape: 'disc', r: 0.95 * R }, speed: 0, gravity: -0.35 * R,
      size: [0.18 * glintSize, 0.3 * glintSize],
      sizeOver: pix ? keys([0, 0.5], [0.35, 1], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : bump(0.35),
      color: ['core', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'glints', when: 'stop', at: 0.06, sprite: 'flare', count: Math.max(3, fx.p.glintRate * 0.7) * k, emit: 0.05,
      life: flat ? [0.14, 0.2] : [0.18, 0.26], from: { shape: 'disc', r: 0.5 * R }, speed: 0,
      size: [0.18 * glintSize, 0.3 * glintSize],
      sizeOver: pix ? keys([0, 0.5], [0.35, 1], [1, 0]) : fall(0.25),
      alphaOver: pix ? undefined : bump(0.35),
      color: ['core', 'accent'], glow: 1,
    });
  }

  // ---- Slow attic dust motes hanging in the light around the shards (max life 1.0 divides PERIOD = 2).
  fx.sprites({
    name: 'dust', at: OPEN, sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [0.7, 1],
    from: { shape: 'box', w: 2.3 * R, h: 1.5 * R, at: [0, 0.05 * R] },
    dir: UP, spread: 1.2, speed: [0.18 * R, 0.42 * R], gravity: -0.8 * R, drag: 1.5,
    size: [0.06 * Math.sqrt(R), 0.105 * Math.sqrt(R)],
    sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.75, 0.7], [1, 0]) : bump(0.4),
    alphaOver: pix ? undefined : fade(0.15, 0.35),
    wobble: { amp: calm ? 0.02 : 0.09, freq: 0.9 },
    color: ['accent', 'secondary'], glow: 0.85,
    close: closeParticles,
  });

  // ---- Soft recall light for lit hosts.
  fx.light({
    name: 'light', loop: false, dur: OPEN, color: 'primary',
    intensity: ramp(0.25, 1.0, ease.out), radius: R * 3.2,
  });
  fx.light({
    name: 'light', at: OPEN, color: 'primary',
    intensity: (u) => 0.72 + 0.28 * pulse(1)(u), radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.62, 0], [1, 0]) },
  });

  // ---- Glass chime, sustained resonance hum, and gentle settle chime on stop.
  fx.sound('sparkle', { volume: 0.65, pitch: 1.15 });
  fx.sound('portal', { loop: true, volume: 0.28, pitch: 1.25 });
  fx.sound('sparkle', { when: 'stop', volume: 0.5, pitch: 1.4 });
  if (!calm) {
    fx.feel({ shake: 0.03, zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.02 });
  }
}

export default defineEffect({
  id: 'arcane.memory-shard-recall',
  title: 'Memory Shard Recall',
  category: 'arcane',
  source: 'memory-shard-recall/cracked-mirror-shard-drift',
  use: 'Fragments of a cracked mirror lift into the air and hang like slow dust, turning to catch bright glints while drifting together until the memory fades.',
  find: {
    en: [
      'memory shard', 'mirror shards', 'cracked mirror', 'recall', 'psychic memory',
      'floating glass', 'arcane shards', 'glinting fragments', 'attic dust', 'sepia recall',
    ],
    zh: ['记忆碎片', '碎镜', '记忆回溯', '漂浮玻璃', '灵能碎片', '镜片闪光', '回忆共鸣'],
  },
  events: ['absorb', 'charge.gather', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.3,
  center: [0, 0.22],
  extentMax: 3.9,
  elemental: true,
  params: {
    radius: {
      default: 1.1, min: 0.6, max: 1.9,
      about: 'Radius of the floating cracked mirror cluster and recall halo in units; 1.1 wraps one character or relic.',
    },
    shardCount: {
      default: 14, min: 4, max: 32,
      about: 'Floating mirror fragments lifted and drifting per second around the cracked glass centre.',
    },
    driftSpeed: {
      default: 1, min: 0, max: 3,
      about: 'Orbital drift and halo turn rate per 2 s cycle; 0 holds the fragments nearly still. Rounded to a whole number.',
    },
    glintRate: {
      default: 3, min: 0, max: 8,
      about: 'Specular white glints flashing off turning shards per second; 0 for none.',
    },
    fractureGap: {
      default: 0.1, min: 0.03, max: 0.2,
      about: 'Width of the luminous cracks separating the seven mirror shards: 0.03 keeps the glass nearly whole, 0.2 pulls them wide apart.',
    },
    shardSize: {
      default: 1, min: 0.55, max: 1.8,
      about: 'Size of the drifting mirror splinters and specular glints: 0.55 makes fine glass dust, 1.8 bold fragments.',
    },
    haloWeight: {
      default: 1, min: 0.45, max: 1.9,
      about: 'Thickness of the faceted recall ring and memory stitch threads framing the shards: 0.45 is delicate, 1.9 bold.',
    },
    dust: {
      default: 12, min: 0, max: 32,
      about: 'Slow attic dust motes hanging in the light around the shards per second; 0 for none.',
    },
  },
  variants: {
    sepiaMemory: {
      about: 'A warm sepia-toned recollection with slower drifting shards, dense attic dust and gentle golden glints.',
      colors: ['#e0a96d', '#7c5335', '#fff0c8'],
      params: { driftSpeed: 1, shardCount: 18, dust: 28, glintRate: 2, fractureGap: 0.14 },
      speed: 0.75,
    },
    shatteredFlash: {
      about: 'A sudden psychic overload of wide-split icy shards spinning fast with intense white glints and heavy threads.',
      colors: ['#80e8ff', '#3152c9', '#ffffff'],
      params: { radius: 1.45, shardCount: 28, driftSpeed: 3, glintRate: 8, fractureGap: 0.19, haloWeight: 1.6 },
      speed: 1.25, shake: 1.6,
    },
    quietAttic: {
      about: 'A hushed, sparse memory hanging almost still with tight mirror cracks, no recall ring and delicate floating dust.',
      colors: ['#c7d4e8', '#5c6b85', '#f2e8cf'],
      params: { shardCount: 6, driftSpeed: 0, glintRate: 1, fractureGap: 0.04, dust: 22 },
      parts: { recallHalo: { off: true }, threads: { off: true } }, volume: 0.5, shake: 0,
    },
    heirloomGold: {
      about: 'A compact gilded keepsake mirror with bold, thick fragments and luminous amber stitch threads.',
      colors: ['#ffd15c', '#a85c1b', '#ff9e44'],
      params: { radius: 0.72, shardSize: 1.45, haloWeight: 1.5, glintRate: 5, dust: 6 },
      volume: 0.75,
    },
    violetVision: {
      about: 'A mystical amethyst memory cluster with sweeping cyan-lit threads, wide glass splinters and crisp star glints.',
      colors: ['#c66bff', '#4a1c8c', '#63f5ff'],
      params: { radius: 1.35, shardCount: 22, shardSize: 1.25, driftSpeed: 2, glintRate: 6, dust: 0 },
      parts: { recallHalo: { hue: 22 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
