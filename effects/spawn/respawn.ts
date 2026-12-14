import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { respawnColumn, respawnShimmer, respawnSigil } from '../../shapes/respawn.ts';

type Param = 'radius' | 'height' | 'points' | 'spin' | 'motes' | 'flash' | 'shimmer' | 'ringWidth';

const UP = Math.PI / 2;
/** Total length of the respawn sequence in seconds. */
const DURATION = 1.6;
/** Moment the floor sigil finishes drawing and lifts into the column of light. */
const LIFT_AT = 0.3;
/** Moment the column narrows onto the body, flashes once, and the game reveals the character. */
const ARRIVED_AT = 0.9;
/** Length of the post-arrival protection shimmer clinging to the body outline. */
const SHIMMER_DUR = 0.6;

/**
 * Shared builder for both normal and reduced-motion (`calm`) plays.
 * Calm mode keeps the floor sigil, steady rising column, gentle arrival glow, protective outline shimmer and sounds,
 * removing sigil spin, starburst spikes, camera zoom punch and brisk spark bursts.
 */
function respawn(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const solid = fx.look.solid > 0 ? 1 : 0;
  const soft = fx.look.edge > 0.2;
  const chunkRoot = Math.sqrt(fx.look.chunk);

  const R = fx.p.radius * k;
  const H = fx.p.height;
  const F = fx.p.flash;
  const SH = fx.p.shimmer;
  const spin = calm ? 0 : fx.p.spin;

  // ---- 1. Floor sigil (0 .. 1.52 s): draws itself in 0.3 s, turns, brightens into the column, then fades cleanly.
  const sigilDur = 1.52;
  const sigilQuad = R * 1.28;
  const liftU = LIFT_AT / sigilDur;
  const arrU = ARRIVED_AT / sigilDur;
  const sigW = 0.062 * fx.p.ringWidth * (solid > 0 ? Math.min(1.4, chunkRoot) : 1);
  fx.shape(respawnSigil, {
    name: 'sigil', space: 'ground', dur: sigilDur, size: sigilQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
    p: {
      radius: 0.76,
      width: sigW,
      points: Math.round(fx.p.points),
      draw: (u) => 0.06 + 0.94 * ease.out(Math.min(1, u / liftU)),
      spin: (u) => (u <= liftU * 0.4 ? 0 : spin * ((u - liftU * 0.4) / (1 - liftU * 0.4))),
      bright: keys([0, 0.2], [liftU, 0.78], [arrU, 1], [arrU + 0.12, 0.45], [1, 0]),
      life: keys([0, 1], [solid > 0 ? 0.72 : 0.62, 1], [0.92, 0], [1, 0]),
      solid,
    },
  });

  // ---- 2. Rising column of light (0.28 .. 0.96 s): lifts from the floor sigil to character height, then narrows onto the body.
  const colAt = LIFT_AT - 0.02;
  const colDur = 0.68;
  const padBot = 0.35;
  const padTop = 0.4;
  const colHh = (H + padBot + padTop) * 0.5;
  const colMidY = (H + padTop - padBot) * 0.5;
  const baseUv = -colMidY / colHh;
  const colHw = R * 1.55 + 0.35;
  const fullColW = Math.min(0.68, (R * 0.88) / colHw);
  const bodyW = fullColW * 0.34;
  fx.shape(respawnColumn, {
    name: 'column', at: colAt, dur: colDur, pos: [0, colMidY], size: [colHw, colHh],
    color: 'core', color2: 'primary', color3: 'secondary', glow: 0.95,
    alpha: keys([0, 0], [0.08, 1], [0.88, 1], [1, 0]),
    p: {
      width: (u) => {
        // Holds wide as it rises, then narrows sharply onto the body right before arrival.
        if (u < 0.6) return fullColW * (0.92 + 0.08 * ease.outCubic(u / 0.6));
        if (u < 0.88) return fullColW - (fullColW - bodyW) * ease.inOut((u - 0.6) / 0.28);
        return bodyW * (1 - ease.in((u - 0.88) / 0.12));
      },
      reach: (u) => Math.min(1, ease.outCubic(u / 0.36)),
      base: baseUv,
      flow: calm ? 0 : ramp(0, 2.2),
      hollow: keys([0, 0.85], [0.55, 0.75], [0.88, 0.08], [1, 0]),
      solid,
    },
  });

  // ---- 3. Motes streaming upward inside the rising column (buoyant negative gravity).
  if (fx.p.motes >= 1) {
    const riseScale = H / 2.2;
    const moteChunk = Math.sqrt(chunkRoot);
    fx.sprites({
      name: 'motes', sprite: 'mote', at: LIFT_AT - 0.02, count: fx.p.motes * n,
      emit: 0.48, life: [0.36, 0.62],
      from: { shape: 'box', w: R * 1.45, h: 0.28, at: [0, 0.14] },
      dir: UP, spread: calm ? 0.14 : 0.26,
      speed: calm ? [1.3 * riseScale, 2.3 * riseScale] : [1.9 * riseScale, 3.6 * riseScale],
      drag: 0.5, gravity: (calm ? -1.4 : -2.6) * riseScale,
      wobble: { amp: calm ? 0.02 : 0.06, freq: 2.2 },
      size: [0.072 / moteChunk, 0.118 / moteChunk], aspect: [1.35, 2.1], rot: UP,
      sizeOver: bump(0.25), alphaOver: fade(0.1, 0.35),
      color: ['core', 'accent', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- 4. Arrival flash & shock ring at ARRIVED_AT (0.9 s), when the game shows the respawned character.
  fx.signal('arrived', ARRIVED_AT);
  const flashScale = 0.7 + 0.3 * F;
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: ARRIVED_AT - 0.02, dur: 0.28, pos: [0, H * 0.44],
      size: [R * 1.15 * flashScale, H * 0.65 * flashScale],
      color: 'primary', color2: 'core', glow: 1,
      alpha: calm ? keys([0, 0], [0.22, 0.58 * Math.min(F, 1.3)], [1, 0]) : keys([0, 0.92 * Math.min(F, 1.3)], [0.2, 0.62 * Math.min(F, 1.3)], [1, 0]),
      p: { power: 1.75 },
    });
  }
  if (!calm) {
    // In flat themes, keep the starburst crisp and snap it shut by size rather than fading alpha (avoids toon beige smudge and pixel checkerboard).
    fx.shape(burst, {
      name: 'flash', at: ARRIVED_AT, dur: solid > 0 ? 0.16 : 0.18, pos: [0, H * 0.45],
      size: solid > 0
        ? keys([0, R * 0.72 * flashScale], [0.25, R * 1.42 * flashScale], [0.7, R * 0.88 * flashScale], [1, 0])
        : ramp(R * 0.65 * flashScale, R * 1.45 * flashScale, ease.outExpo),
      rot: fx.rand.angle(), color: 'primary', color2: 'core',
      alpha: solid > 0 ? keys([0, 1], [0.78, 1], [0.95, 0], [1, 0]) : fall(0.35),
      glow: 0.95,
      p: { spikes: 8, sharp: 2.1, inner: ramp(0.36, 0.12), jitter: 0.35 },
    });
  }
  // Expanding ground ring on arrival; crisp solid exit in flat themes.
  const ringQuad = R * 1.45 * flashScale;
  fx.shape(ring, {
    name: 'flash', space: 'ground', at: ARRIVED_AT, dur: solid > 0 ? 0.24 : 0.38,
    size: ringQuad, color: 'accent', color2: 'core', glow: 0.9,
    alpha: solid > 0 ? keys([0, 1], [0.7, 1], [0.94, 0], [1, 0]) : fall(0.25, ease.out),
    p: {
      radius: ramp(0.22, 0.76, ease.outCubic),
      width: solid > 0 ? ramp(0.105 * chunkRoot, 0.055 * chunkRoot, ease.out) : ramp(0.14 * chunkRoot, 0.03 * chunkRoot, ease.out),
      bloom: Math.min(1.4, 0.65 + 0.35 * F),
    },
  });
  // Brief celebratory arrival sparks arcing outward and falling under real positive gravity.
  if (!calm) {
    fx.sprites({
      name: 'flash', sprite: 'spark', at: ARRIVED_AT, count: Math.max(4, Math.round(10 * F)) * n,
      emit: 0.03, life: [0.24, 0.42],
      from: { shape: 'box', w: R * 0.7, h: H * 0.55, at: [0, H * 0.42] },
      dir: UP, spread: 2.6, speed: [2.2 * flashScale, 4.5 * flashScale],
      drag: 2.2, gravity: 6.5,
      size: [0.05 / chunkRoot, 0.085 / chunkRoot], aspect: [2.0, 3.6],
      sizeOver: fall(0.35), alphaOver: fall(0.45),
      color: ['core', 'accent', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- 5. Protection shimmer (0.94 .. 1.54 s): clings to the character's standing outline for 0.6 s.
  // Extra vertical and horizontal quad room ensures the halo never clips flat at shimmer=max, height=max.
  const shimW = Math.max(0.62, R * 0.66) * 1.62;
  const shimH = H * 0.78;
  const shimRx = Math.min(0.48, (Math.max(0.42, R * 0.52)) / shimW);
  fx.shape(respawnShimmer, {
    name: 'shimmer', at: ARRIVED_AT + 0.04, dur: SHIMMER_DUR, pos: [0, H * 0.5], size: [shimW, shimH],
    color: 'accent', color2: 'core', color3: 'primary', glow: 0.9,
    p: {
      rx: shimRx,
      ry: 0.63,
      band: 0.068 * SH * (solid > 0 ? Math.min(1.35, chunkRoot) : 1),
      sweep: calm ? 0.5 : ramp(0.08, 0.94, ease.outCubic),
      life: keys([0, 0.8], [0.08, 1], [solid > 0 ? 0.6 : 0.45, 1], [0.88, 0], [1, 0]),
      solid,
    },
  });
  // Delicate protective glints clinging to the body outline during the 0.6 s shimmer; snap out by size in flat themes so no stray specks linger.
  fx.sprites({
    name: 'shimmer', sprite: 'flare', at: ARRIVED_AT + 0.05, count: Math.max(2, Math.round(7 * SH)) * n,
    emit: 0.26, life: [0.16, 0.24],
    from: { shape: 'box', w: R * 0.9, h: H * 0.82, at: [0, H * 0.5] },
    dir: UP, spread: 0.5, speed: [0.15, 0.35], drag: 1.5, gravity: -0.6,
    size: [0.065 * Math.sqrt(SH) / chunkRoot, 0.11 * Math.sqrt(SH) / chunkRoot],
    sizeOver: solid > 0 ? keys([0, 0.5], [0.22, 1], [0.74, 0.85], [1, 0]) : bump(0.35),
    alphaOver: solid > 0 ? fade(0.06, 0) : fade(0.15, 0.35),
    rot: [0, 3.14],
    color: ['core', 'accent'], glow: 1,
  });

  // ---- 6. Dynamic light, subtle arrival zoom punch and sound.
  fx.light({
    name: 'light', dur: sigilDur, pos: [0, H * 0.4], color: 'primary',
    intensity: keys([0, 0.25], [liftU, 0.95], [arrU, (calm ? 1.6 : 2.5) * F], [arrU + 0.15, 0.95 * SH], [1, 0]),
    radius: R * 3.2 + 1.4,
  });
  if (!calm) {
    fx.feel({ at: ARRIVED_AT, zoom: 0.025 });
  }
  fx.sound('charge', { pitch: 1.05, volume: 0.48 });
  fx.sound('heal', { at: ARRIVED_AT, pitch: 1.1, volume: 0.85 });
  fx.sound('sparkle', { at: ARRIVED_AT + 0.04, pitch: 1.25, volume: 0.55 });
}

export default defineEffect({
  id: 'spawn.respawn',
  title: 'Respawn',
  category: 'spawn',
  use: 'A player comes back after dying: a floor sigil draws itself, lifts into a narrowing column of light, flashes on the arrived signal and leaves a short protection shimmer. Play at the feet.',
  find: {
    en: ['respawn', 'player respawn', 'reappear', 'come back', 'return sigil', 'spawn column', 'protection shimmer', 'revive spawn'],
    zh: ['重生', '复活', '玩家重生', '复活光柱', '重生法阵'],
  },
  events: ['respawn'],
  timing: 'once',
  duration: DURATION,
  // Origin (0, 0) is the character's feet; the sigil lies on the floor while the column and shimmer rise to character height.
  extent: 2.35,
  center: [0, 0.7],
  // At radius 2, height 3.8 and flash 1.8, the arrival ring reaches y = -3.6 (4.3 below center) and column reaches y = 4.2 (3.5 above center).
  extentMax: 4.5,
  elemental: true,
  source: 'spawn-and-death/respawn-sigil-ground',
  params: {
    radius: { default: 1.05, min: 0.55, max: 2, about: 'Radius of the floor respawn sigil and initial light column in units; 1.05 frames a character cleanly.' },
    height: { default: 2.2, min: 1.2, max: 3.8, about: 'Height of the rising column of light and protective shimmer in units; 2.2 matches a standing character.' },
    points: { default: 4, min: 3, max: 8, about: 'Number of vertices in the geometric sigil drawn inside the floor ring; rounded to a whole number.' },
    spin: { default: 0.65, min: -1.5, max: 1.5, about: 'Turns the floor sigil rotates over the respawn; negative turns the other way, 0 holds it still.' },
    motes: { default: 22, min: 0, max: 48, about: 'How many glowing motes stream upward inside the rising column of light; 0 for none.' },
    flash: { default: 1, min: 0.3, max: 1.8, about: 'Size and brilliance of the arrival flash and shock ring when the character appears.' },
    shimmer: { default: 1, min: 0.3, max: 1.8, about: 'Strength and thickness of the protective outline shimmer clinging to the body after arrival.' },
    ringWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the floor sigil ring and geometric lines.' },
  },
  variants: {
    sacred: {
      about: 'A golden celestial return: six-pointed sun sigil, tall radiant pillar and strong protective shimmer.',
      colors: ['#ffd24a', '#d97800', '#fff8cc'],
      params: { points: 6, height: 3, shimmer: 1.5, flash: 1.4, motes: 32 },
    },
    cyber: {
      about: 'A neon-cyan digital re-materialisation: crisp octagonal grid ring, fast spin and diamond data motes.',
      colors: ['#2ef2ff', '#0062ff', '#d6ffff'],
      shapes: { mote: 'diamond', spark: 'square' },
      params: { points: 8, spin: 1.3, ringWidth: 1.4, motes: 30 },
    },
    phantom: {
      about: 'A ghostly violet soul-return: pale lavender triangle sigil with slow drifting wisps and no arrival flash.',
      colors: ['#b57bff', '#4a1d96', '#f2e6ff'],
      params: { points: 3, spin: -0.5, height: 2.5, motes: 26, shimmer: 1.3 },
      parts: { flash: { off: true } },
    },
    quick: {
      about: 'A snappy arena respawn: compact sigil, shorter column and brisk speed for fast-paced matches.',
      speed: 1.35,
      params: { radius: 0.75, height: 1.55, motes: 12, flash: 0.8 },
    },
    emerald: {
      about: 'A rejuvenating forest return: vibrant emerald-green bloom with lush rising motes and a wide floor sigil.',
      colors: ['#45f08a', '#0c7a48', '#d9ffea'],
      params: { radius: 1.5, points: 5, motes: 36, shimmer: 1.4, ringWidth: 1.3 },
    },
  },
  build(fx) {
    respawn(fx, false);
  },
  reduced(fx) {
    respawn(fx, true);
  },
});
