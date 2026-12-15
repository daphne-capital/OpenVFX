import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { glitchSlices } from '../../shapes/glitch-jump.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'blockSize' | 'jitter' | 'slices' | 'jump' | 'blocks' | 'streaks' | 'split' | 'sparks';

const UP = Math.PI / 2;
const DURATION = 0.74;
const BODY_H = 1.8;
const BODY_QUAD_W = 1.04;
const BODY_QUAD_H = 1.08;

/** Shared builder for normal and reduced-motion plays. `calm` removes rapid slice ticks and softens snap flashes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const glowAmt = flat ? 0 : 0.9;

  // Start and target points: when the game gives `target`, jump from origin to it; otherwise span `jump` across 0.
  const halfJump = fx.p.jump * 0.5;
  const p0: Vec2 = fx.target ? [0, 0] : [-halfJump, 0];
  const p1: Vec2 = fx.target ?? [halfJump, 0];
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const jumpDir = dx >= 0 ? 1 : -1;
  const travelAngle = Math.atan2(dy, dx);

  const sliceCount = Math.round(fx.p.slices);
  const blockSize = fx.p.blockSize;
  const blockUvW = Math.min(0.28, Math.max(0.065, blockSize * 1.4));
  const jitterAmp = calm ? fx.p.jitter * 0.52 : fx.p.jitter;
  const splitAmp = fx.p.split;
  const ticks = calm ? 0 : 8;
  const seedA = fx.rand.next();
  const seedB = fx.rand.next();

  // ---- 1. Departure & arrival ground anchors: compact ground pads under the character's feet.
  const anchorR = 0.56 * k;
  const footY = -BODY_H * 0.48;
  const flatRingW = pix ? 0.24 : 0.14;
  if (flat) {
    fx.shape(solidRing, {
      name: 'anchors', at: 0, dur: 0.22, space: 'ground', pos: [p0[0], p0[1] + footY],
      size: anchorR, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.82, 0.24, ease.inCubic), width: ramp(flatRingW, 0) },
    });
    fx.shape(solidRing, {
      name: 'anchors', at: 0.42, dur: 0.2, space: 'ground', pos: [p1[0], p1[1] + footY],
      size: anchorR * 1.1, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.24, 0.86, ease.outCubic), width: ramp(flatRingW * 1.05, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'anchors', at: 0, dur: 0.22, space: 'ground', pos: [p0[0], p0[1] + footY],
      size: anchorR * 1.1, color: 'accent', color2: 'core', glow: 0.75,
      alpha: keys([0, 0.65], [0.2, 0.65], [1, 0]),
      p: { radius: ramp(0.76, 0.24, ease.inCubic), width: ramp(0.09, 0.015), bloom: 0.6 },
    });
    fx.shape(ring, {
      name: 'anchors', at: 0.42, dur: 0.2, space: 'ground', pos: [p1[0], p1[1] + footY],
      size: anchorR * 1.18, color: 'accent', color2: 'core', glow: 0.8,
      alpha: keys([0, 0.15], [0.22, 0.7], [1, 0]),
      p: { radius: ramp(0.22, 0.82, ease.outCubic), width: ramp(0.1, 0.015), bloom: 0.65 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'anchors', at: 0, dur: 0.18, pos: p0, size: [0.85, 1.05],
      color: 'secondary', color2: 'primary', glow: 0.85, alpha: ramp(0.42, 0, ease.out), p: { power: 2.3 },
    });
    fx.shape(glow, {
      name: 'anchors', at: 0.45, dur: 0.18, pos: p1, size: [0.95, 1.1],
      color: 'accent', color2: 'core', glow: 0.9, alpha: keys([0, 0], [0.22, 0.52], [1, 0]), p: { power: 2.1 },
    });
  }

  // ---- 2. Departure slices (0.00 - 0.30 s): body splits into horizontal slices, jitters sideways, breaks into blocks.
  fx.shape(glitchSlices, {
    name: 'slices', at: 0, dur: 0.3, pos: p0, size: [BODY_QUAD_W, BODY_QUAD_H],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: glowAmt,
    alpha: flat ? 1 : fall(0.76, ease.out),
    p: {
      slices: sliceCount,
      jitter: keys([0, jitterAmp * 0.28], [0.26, jitterAmp * 0.95], [0.65, jitterAmp * 1.1], [1, jitterAmp]),
      breakup: keys([0, 0], [0.22, 0.06], [0.78, 0.78], [0.94, 1], [1, 1]),
      blockW: blockUvW,
      gap: keys([0, 0.06], [0.3, 0.16], [0.85, 0.26], [0.96, 0.5]),
      split: keys([0, splitAmp * 0.45], [0.28, splitAmp], [0.85, splitAmp * 1.15], [1, splitAmp]),
      dir: jumpDir,
      ticks,
      flash: calm ? 0.12 : keys([0, 0.35], [0.16, 0.08], [0.55, 0.22], [1, 0]),
      solid: flat ? 1 : 0,
      seed: seedA,
    },
  });

  // ---- 3. Departure blocks (0.04 - 0.42 s): small square blocks scatter upward from the breaking body.
  const blockCount = Math.max(4, Math.round(fx.p.blocks * fx.intensity));
  const blockSizeOver = pix
    ? keys([0, 0.7], [0.16, 1], [0.76, 0.85], [0.92, 0], [1, 0])
    : keys([0, 0.55], [0.14, 1], [0.74, 0.85], [1, 0]);
  const blockAlphaOver = flat ? undefined : fade(0.06, 0.24);
  const departCount = Math.max(3, Math.round(blockCount * 0.58));
  fx.sprites({
    name: 'blocks', at: 0.04, emit: 0.12, sprite: 'square', count: departCount, life: [0.17, 0.26],
    from: { shape: 'box', w: 0.82, h: BODY_H * 0.82, at: p0 },
    dir: UP, spread: 1.15, speed: [1.25, 2.65], gravity: -6.8, drag: 1.65,
    size: [blockSize * 0.66, blockSize * 1.14], sizeOver: blockSizeOver, rot: 0,
    alphaOver: blockAlphaOver, color: ['core', 'primary', 'accent'], glow: glowAmt,
  });

  // ---- 4. Transit streaks (0.14 - 0.44 s): stepped horizontal data ribbons & streaking blocks racing to the target.
  const streakCount = Math.round(fx.p.streaks);
  if (streakCount >= 1) {
    const ribbonPalettes: readonly (readonly Role[])[] = [
      ['secondary', 'primary', 'core'],
      ['accent', 'core', 'primary'],
      ['secondary', 'accent', 'core'],
      ['primary', 'accent', 'core'],
      ['secondary', 'primary', 'accent'],
    ];
    for (let i = 0; i < streakCount; i += 1) {
      const frac = streakCount === 1 ? 0.5 : i / (streakCount - 1);
      const yOff = (frac - 0.5) * BODY_H * 0.72;
      const jogSign = i % 2 === 0 ? 1 : -1;
      const jogAmp = calm ? 0.03 : 0.075 * (0.6 + 0.7 * fx.rand.next());
      const startAt = 0.14 + i * 0.024;
      const dur = 0.22;
      const bandW = Math.max(0.068, blockSize * (0.95 + 0.35 * (1 - Math.abs(frac - 0.5) * 1.4)));
      fx.ribbon({
        name: 'streaks', at: startAt, dur, segments: 18,
        path: (s) => {
          // Crisp stepped vertical jogs along the jump path so the streaks read as glitch packets, not smooth lasers.
          const stepJog = s > 0.28 && s < 0.72 ? jogSign * jogAmp : 0;
          return [lerp(p0[0], p1[0], s), lerp(p0[1], p1[1], s) + yOff + stepJog];
        },
        head: ramp(0, 1, ease.outCubic),
        tail: ramp(0, 1, ease.inCubic),
        width: (u) => bandW * (1 - 0.28 * u),
        taper: (s) => 0.65 + 0.35 * Math.sin(s * Math.PI),
        color: ribbonPalettes[i % ribbonPalettes.length] ?? ['primary', 'accent', 'core'],
        alpha: flat ? 1 : keys([0, 0.9], [0.72, 0.9], [1, 0]),
        glow: glowAmt,
      });
    }

    // A handful of streaking rectangular data blocks zipping across alongside the ribbons.
    const chipCount = Math.max(2, Math.round((2 + streakCount * 1.6) * fx.intensity));
    fx.sprites({
      name: 'streaks', at: 0.15, emit: 0.11, sprite: 'square', count: chipCount, life: [0.16, 0.22],
      from: { shape: 'box', w: 0.36, h: BODY_H * 0.74, at: p0 },
      dir: travelAngle, spread: 0.22, speed: [0.5, 1.3], drag: 1.5,
      pull: { to: p1, over: (u) => ease.inOut(u) },
      size: [blockSize * 0.52, blockSize * 0.88], aspect: [2.2, 3.6], rot: travelAngle,
      sizeOver: blockSizeOver, alphaOver: blockAlphaOver,
      color: ['accent', 'core', 'secondary'], glow: glowAmt,
    });
  }

  // ---- 5. Arrival converging blocks (0.27 - 0.58 s): square blocks fly in around the target and stack inward.
  const arriveCount = Math.max(3, Math.round(blockCount * 0.55));
  fx.sprites({
    name: 'blocks', at: 0.27, emit: 0.1, sprite: 'square', count: arriveCount, life: [0.16, 0.22],
    from: { shape: 'ring', r: 1.0, at: [p1[0] - jumpDir * 0.18, p1[1] + 0.08] },
    speed: [0.3, 0.9], drag: 2.0,
    pull: { to: p1, over: (u) => ease.in(u) },
    size: [blockSize * 0.64, blockSize * 1.12], sizeOver: blockSizeOver, rot: 0,
    alphaOver: blockAlphaOver, color: ['secondary', 'accent', 'core'], glow: glowAmt,
  });

  // ---- 6. Arrival slices (0.31 - 0.65 s): blocks stack into slices, snap into line, hold a crisp last jitter, close.
  fx.shape(glitchSlices, {
    name: 'slices', at: 0.31, dur: 0.34, pos: p1, size: [BODY_QUAD_W, BODY_QUAD_H],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: glowAmt,
    alpha: flat ? 1 : keys([0, 0.65], [0.15, 1], [0.84, 1], [1, 0]),
    p: {
      slices: sliceCount,
      // Stack with wide jitter -> snap cleanly to 0 at u=0.58 -> brief sharp final jitter at u=0.72 -> aligned exit.
      jitter: keys(
        [0, jitterAmp * 1.08],
        [0.44, jitterAmp * 0.42],
        [0.57, 0],
        [0.66, 0],
        [0.73, calm ? jitterAmp * 0.18 : jitterAmp * 0.48],
        [0.82, 0],
        [1, 0],
      ),
      breakup: keys([0, 0.96], [0.06, 0.82], [0.46, 0.04], [0.56, 0], [0.82, 0], [0.95, 0.85], [1, 1]),
      blockW: blockUvW,
      gap: keys([0, 0.24], [0.45, 0.1], [0.58, 0.03], [0.72, 0.09], [0.82, 0.05], [0.96, 0.5]),
      split: keys([0, splitAmp * 1.1], [0.55, splitAmp * 0.25], [0.64, 0.02], [0.73, splitAmp * 0.85], [0.84, 0.02], [1, 0]),
      dir: -jumpDir,
      ticks,
      flash: calm
        ? keys([0, 0], [0.56, 0.32], [0.7, 0.1], [1, 0])
        : keys([0, 0.05], [0.52, 0.2], [0.6, 0.85], [0.68, 0.18], [0.75, 0.45], [0.86, 0]),
      solid: flat ? 1 : 0,
      seed: seedB,
    },
  });

  // ---- 7. Arrival snap sparks (0.45 - 0.62 s): crisp digital sparks pop off the realigned perimeter and fall.
  const sparkCount = Math.round(fx.p.sparks * fx.intensity);
  if (sparkCount >= 1) {
    fx.sprites({
      name: 'sparks', at: 0.45, emit: 0.02, sprite: 'spark', count: sparkCount, life: [0.1, 0.15],
      from: { shape: 'ring', r: 0.48, at: [p1[0], p1[1] + BODY_H * 0.18] },
      speed: [2.2, 4.4], drag: 3.4, gravity: 8.5,
      size: [0.05, 0.078], aspect: [2.0, 3.2],
      sizeOver: pix ? keys([0, 0.85], [0.22, 1], [0.74, 0.8], [0.9, 0], [1, 0]) : keys([0, 0.8], [0.22, 1], [0.72, 0.7], [1, 0]),
      alphaOver: flat ? undefined : fade(0.04, 0.22),
      color: ['core', 'accent', 'primary'], glow: glowAmt,
    });
  }

  // ---- 8. Lights, camera feel, arrival signal and sounds.
  fx.light({ name: 'light', at: 0, dur: 0.3, pos: p0, color: 'primary', intensity: ramp(1.4, 0, ease.out), radius: 2.8 });
  fx.light({
    name: 'light', at: 0.42, dur: 0.26, pos: p1, color: 'accent',
    intensity: keys([0, 0.2], [0.28, 1.7], [1, 0]), radius: 3.2,
  });

  fx.feel({ at: 0.03, shake: 0.09 });
  fx.feel({ at: 0.5, shake: 0.15, hitstop: 28, zoom: 0.025 });
  fx.signal('arrive', 0.5);

  fx.sound('zap', { at: 0.01, pitch: 1.05, volume: 0.75 });
  fx.sound('whoosh', { at: 0.17, pitch: 1.35, volume: 0.55 });
  fx.sound('pop', { at: 0.49, pitch: 1.25, volume: 0.8 });
}

export default defineEffect({
  id: 'teleport.glitch-jump',
  title: 'Glitch teleport',
  category: 'teleport',
  use: 'A digital character teleports by splitting into jittering horizontal slices and square blocks that streak across and snap back into alignment at the target.',
  find: {
    en: ['glitch teleport', 'glitch jump', 'digital teleport', 'pixel teleport', 'cyber blink', 'data warp', 'slice teleport'],
    zh: ['故障传送', '数据瞬移', '像素传送', '赛博闪烁', '切片传送', '故障跳跃'],
  },
  events: ['teleport.out', 'teleport.in'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  center: [0, 0.24],
  extentMax: 3.7,
  elemental: true,
  params: {
    blockSize: {
      default: 0.11, min: 0.055, max: 0.18,
      about: 'Size of the square glitch blocks and slice cells in units: 0.055 fine pixel dust, 0.18 chunky tiles.',
    },
    jitter: {
      default: 0.26, min: 0.06, max: 0.42,
      about: 'How far the horizontal body slices slip sideways as they break apart and snap back into line.',
    },
    slices: {
      default: 9, min: 5, max: 15,
      about: 'Number of horizontal slices the body splits into; rounded to a whole number.',
    },
    jump: {
      default: 2.4, min: 1.3, max: 4.4,
      about: 'Distance between the start and target in units when no target is given.',
    },
    blocks: {
      default: 26, min: 8, max: 48,
      about: 'Number of square blocks scattering upward at departure and flying in at arrival.',
    },
    streaks: {
      default: 3, min: 0, max: 5,
      about: 'Horizontal data-streak ribbons and chips racing from start to target; 0 for none. Rounded to a whole number.',
    },
    split: {
      default: 0.09, min: 0.02, max: 0.18,
      about: 'Horizontal colour-channel echo shift on the glitching slices.',
    },
    sparks: {
      default: 12, min: 0, max: 28,
      about: 'Digital sparks popping off the realigned body on arrival; 0 for none.',
    },
  },
  variants: {
    corrupt: {
      about: 'A violently corrupted jump: crimson-magenta tears with heavy sideways jitter, wide colour split and chunky blocks.',
      colors: ['#ff2a6d', '#7b1fa2', '#05d9e8', '#ffffff'],
      params: { jitter: 0.4, split: 0.17, blockSize: 0.15, slices: 7, blocks: 38 },
    },
    matrix: {
      about: 'A crisp green data-stream jump: fine pixel dust, many thin slices and five swift transit streaks.',
      colors: ['#00ff88', '#007a44', '#b8ffcf', '#ffffff'],
      params: { slices: 14, blockSize: 0.065, streaks: 5, jitter: 0.18, sparks: 18 },
    },
    shortHop: {
      about: 'A tight close-range sidestep: short distance, fast snap and compact blocks with no ground anchor rings.',
      speed: 1.35,
      params: { jump: 1.5, blockSize: 0.08, blocks: 16, streaks: 2 },
      parts: { anchors: { off: true } },
    },
    holo: {
      about: 'A sleek cyan-gold hologram blink: clean wide streaks, light jitter and lively golden snap sparks.',
      colors: ['#26e8ff', '#2a5bff', '#ffd54f', '#ffffff'],
      params: { jitter: 0.12, split: 0.05, streaks: 4, sparks: 24 },
    },
    overclock: {
      about: 'A long-range heavy glitch leap: wide reach, dense block scatter, strong camera punch and brisk snap sparks.',
      params: { jump: 4.0, blocks: 44, streaks: 5, jitter: 0.36, sparks: 26 },
      shake: 1.8, intensity: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
