import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { cloakBody, cloakWarp, glassOutline, shoulderWisp } from '../../shapes/buff-invisibility-shimmer-fade.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'fadeRate'
  | 'shimmerStrength'
  | 'tintDrop'
  | 'cloakHeight'
  | 'rimWidth'
  | 'wispLinger'
  | 'flecks'
  | 'groundRing';

const UP = Math.PI / 2;
const DURATION = 1.05;

/**
 * Rising sweep curve (0 at boots -> 1.18 past the hood) that starts smoothly at the boots,
 * noticeably slows and dwells across the shoulders (~0.62..0.80), then clears the hood before u = 1.
 */
function shoulderSweep(rate: number): (u: number) => number {
  return (u) => {
    const t = clamp01(u * (0.68 + 0.36 * rate));
    const rise = ease.outCubic(Math.min(1, t / 0.5)) * 0.64;
    const stall = t <= 0.5 ? 0 : Math.min(1, (t - 0.5) / 0.32) * 0.2;
    const finish = t <= 0.82 ? 0 : ease.in(Math.min(1, (t - 0.82) / 0.18)) * 0.36;
    return rise + stall + finish;
  };
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.cloakHeight;
  const rate = fx.p.fadeRate;
  const shim = fx.p.shimmerStrength;
  const tintDrop = fx.p.tintDrop;
  const rimScale = fx.p.rimWidth;
  const linger = fx.p.wispLinger;
  const flecks = fx.p.flecks;
  const ringScale = fx.p.groundRing;

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const cloakQuad = 1.06 * H;
  const cloakY = 0.86 * H;
  const sweep = shoulderSweep(rate);
  // Cloak body dissolves cleanly upward; higher fadeRate completes earlier, always well before DURATION.
  const bodyDur = Math.min(DURATION * 0.86, DURATION * (0.8 / Math.sqrt(rate)));
  const outlineDur = Math.min(DURATION * 0.94, Math.max(bodyDur + 0.14, DURATION * (0.76 + 0.26 * linger)));

  // ---- 1. Ground boot ripple where the invisibility vanish begins ----
  if (ringScale > 0) {
    const rQuad = 1.08 * H * ringScale;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', space: 'ground', dur: 0.38, pos: [0, 0.04 * H], size: rQuad,
        color: 'primary', color2: 'accent', glow: 0,
        p: { radius: ramp(0.28, 0.88, ease.outCubic), width: ramp(0.085 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', space: 'ground', dur: 0.42, pos: [0, 0.04 * H], size: rQuad * 1.15,
        color: 'primary', color2: 'accent', glow: 0.75,
        alpha: keys([0, 0], [0.14, 0.72], [1, 0]),
        p: { radius: ramp(0.24, 0.84, ease.outCubic), width: ramp(0.11, 0.025, ease.out), bloom: 0.7 },
      });
    }
  }

  // ---- 2. Painted wrenfeather cloak body dissolving from boots upward ----
  fx.shape(cloakBody, {
    name: 'cloak', dur: bodyDur, pos: [0, cloakY], size: cloakQuad,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.22 : 0,
    alpha: flat ? 1 : keys([0, 0.96], [0.78, 0.96], [1, 0]),
    p: {
      sweep: (u) => sweep(u),
      tintDrop,
      shimmer: shim,
    },
  });

  // ---- 3. Clear glassy outline + refractive scene warp lingering from boots to shoulders ----
  const rimThickness = 0.056 * rimScale * Math.sqrt(chunk);
  fx.shape(glassOutline, {
    name: 'outline', dur: outlineDur, pos: [0, cloakY], size: cloakQuad,
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.85 : 0.15,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.92], [0.74, 0.88], [1, 0]),
    p: {
      rim: (u) => {
        const env = u < 0.14 ? ease.out(u / 0.14) : u < 0.74 ? 1 : 1 - ease.in((u - 0.74) / 0.26);
        return flat && env < 0.18 ? 0 : rimThickness * env;
      },
      // Outline clears from boots upward behind the body dissolve, lingering at shoulders (~0.64) before clearing.
      fadeUp: (u) => (u < 0.34 ? 0 : ease.inOut(clamp01((u - 0.34) / 0.62)) * 1.15),
      shimmer: shim,
      phase: calm ? 0 : ramp(0, 1.4),
    },
  });
  if (!calm) {
    fx.post(cloakWarp, {
      name: 'outline', anchored: true, dur: outlineDur, fallback: 'none',
      alpha: keys([0, 0], [0.16, 1], [0.76, 0.9], [1, 0]),
      p: {
        size: cloakQuad,
        lift: cloakY,
        strength: 0.095 * shim,
        fadeUp: (u) => (u < 0.36 ? 0 : ease.inOut(clamp01((u - 0.36) / 0.6)) * 1.15),
        phase: ramp(0, 1.5),
      },
    });
  }

  // ---- 4. Twin rising shimmer-veil ribbons tracing the vanish frontier up the cloak sides ----
  const veilDur = Math.min(DURATION * 0.86, bodyDur + 0.08);
  const veilW = (0.056 + 0.022 * shim) * Math.sqrt(chunk);
  for (let side = -1; side <= 1; side += 2) {
    fx.ribbon({
      name: 'veil', dur: veilDur,
      path: (s, u) => {
        const y = (0.04 + 1.48 * s) * H;
        const contourX = (0.58 - 0.16 * s - 0.06 * Math.sin(s * Math.PI)) * H;
        const ripple = Math.sin(s * 8.5 - u * TAU * (calm ? 0.5 : 1.5) + side) * 0.045 * H * shim;
        return [side * (contourX + ripple), y];
      },
      head: (u) => clamp01(ease.outCubic(Math.min(1, u * (1.22 + 0.32 * rate)))),
      tail: (u) => (u < 0.22 ? 0 : ease.in(clamp01((u - 0.22) / 0.72))),
      width: (u) => veilW * keys([0, 0.3], [0.2, 1], [0.72, 0.9], [0.96, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['primary', 'accent', 'core'],
      alpha: flat ? keys([0, 1], [0.9, 1], [0.97, 0]) : keys([0, 0.85], [0.74, 0.85], [0.97, 0]),
      glow: soft ? 0.85 : 0.1,
      segments: 18,
    });
  }

  // ---- 5. Thin lingering shimmer wisp hanging on at the shoulders before vanishing ----
  const wispAt = Math.min(0.36, 0.22 + (1.6 - rate) * 0.08);
  const wispDur = Math.min(DURATION - wispAt - 0.04, 0.34 + linger * 0.85);
  fx.shape(shoulderWisp, {
    name: 'shimmer', at: wispAt, dur: wispDur,
    pos: (u) => [0, (1.12 + 0.18 * ease.out(u)) * H],
    size: [(0.9 + 0.24 * shim) * H, (0.48 + 0.15 * shim) * H],
    color: 'secondary', color2: 'accent', color3: 'core',
    glow: soft ? 0.82 : 0.14,
    alpha: flat ? 1 : keys([0, 0], [0.22, 0.94], [0.68, 0.84], [1, 0]),
    p: {
      spread: keys([0, 0.42], [0.26, 0.9], [0.7, 0.84], [1, 0.2]),
      width: (u) => {
        const w = (0.09 + 0.032 * shim) * Math.sqrt(chunk);
        const env = keys([0, 0.12], [0.24, 1], [0.68, 0.92], [1, 0])(u);
        return flat && env < 0.2 ? 0 : w * env;
      },
      strength: shim,
      drift: calm ? 0.2 : ramp(0, 1, ease.out),
    },
  });

  // ---- 6. Wrenfeather flecks & prism glints drifting off the rising dissolve ----
  if (flecks > 0) {
    // Rising buoyant prism glints lifting off the shoulders and outline (real negative gravity).
    fx.sprites({
      name: 'motes', at: 0.06, sprite: 'flare', count: Math.max(2, flecks * 0.55) * k, emit: bodyDur * 0.56,
      life: [0.24, 0.4], from: { shape: 'box', w: 1.0 * H, h: 1.2 * H, at: [0, 0.94 * H] },
      dir: UP, spread: 0.95, speed: [0.4 * H, 0.95 * H], gravity: -1.45 * H, drag: 1.4,
      wobble: { amp: calm ? 0.04 : 0.14, freq: 2.2 },
      size: [0.07 * Math.sqrt(H), 0.125 * Math.sqrt(H)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.74, 0.7], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.12, 0.4),
      spin: calm ? 0 : [-2.5, 2.5],
      color: ['core', 'accent', 'secondary'], glow: 1,
    });
    // Light wrenfeather cloak flecks loosening from the hem and settling gently downward under real gravity.
    fx.sprites({
      name: 'motes', at: 0.04, sprite: 'mote', count: Math.max(2, flecks * 0.45) * k, emit: bodyDur * 0.46,
      life: [0.24, 0.4], from: { shape: 'box', w: 0.94 * H, h: 0.7 * H, at: [0, 0.48 * H] },
      dir: UP, spread: 2.4, speed: [0.5 * H, 1.1 * H], gravity: 2.6 * H, drag: 2.2,
      wobble: { amp: calm ? 0.03 : 0.12, freq: 2.6 },
      size: [0.062 * Math.sqrt(H), 0.105 * Math.sqrt(H)],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.74, 0.7], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.08, 0.42),
      color: ['primary', 'secondary', 'accent'], glow: 0.55,
    });
  }

  // ---- 7. Subtle rising shimmer light ----
  fx.light({
    name: 'light', dur: outlineDur, pos: [0, cloakY], color: 'accent',
    intensity: (u) => 0.85 * shim * keys([0, 0.15], [0.25, 1], [0.72, 0.65], [1, 0])(u),
    radius: 2.4 * H,
  });

  // ---- Sound & gentle feel ----
  fx.sound('whoosh', { pitch: 1.25, volume: 0.48 });
  fx.sound('sparkle', { at: 0.2, pitch: 1.4, volume: 0.42 });
  fx.sound('sweep', { at: wispAt, pitch: 1.15, volume: 0.35 });
  if (!calm) {
    fx.feel({ zoom: -0.012 });
  }
}

export default defineEffect({
  id: 'buff.invisibility-shimmer-fade',
  title: 'Invisibility Shimmer Fade',
  category: 'buff',
  kind: 'creep',
  objects: ['cloak', 'outline'],
  source: 'invisibility-shimmer-fade/wrenfeather-fade-thinning',
  use: 'A character turns invisible: their cloaked outline loses colour from the boots upward into clear refractive glass, lingering briefly at the shoulders before vanishing.',
  find: {
    en: ['invisibility', 'stealth fade', 'cloak vanish', 'shimmer fade', 'optical camo', 'transparent outline', 'rogue vanish', 'glassy shimmer'],
    zh: ['隐身', '潜行消失', '微光隐匿', '光学迷彩', '轮廓消散'],
  },
  events: ['teleport.out'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  center: [0, 0.88],
  extentMax: 4.0,
  elemental: true,
  needs: ['scene-image'],
  params: {
    fadeRate: { default: 1, min: 0.55, max: 1.6, about: 'How fast the upward dissolve sweeps from boots to shoulders; lower values linger longer.' },
    shimmerStrength: { default: 1, min: 0.25, max: 2, about: 'Brightness and ripple depth of the glassy outline, shoulder wisp and refractive bend.' },
    tintDrop: { default: 0.85, min: 0.15, max: 1, about: 'How deeply the cloak drains to clear glass behind the rising edge: 0.15 keeps a faint tint, 1 clears completely.' },
    cloakHeight: { default: 1, min: 0.6, max: 1.65, about: 'Height and breadth scale of the cloaked figure silhouette; 1 fits a standing character.' },
    rimWidth: { default: 1, min: 0.45, max: 2, about: 'Thickness of the glassy shimmering outline left behind as the cloak fades.' },
    wispLinger: { default: 0.3, min: 0.1, max: 0.55, about: 'How long the thin shimmer wisp hangs on at the shoulders before vanishing.' },
    flecks: { default: 18, min: 0, max: 40, about: 'Wrenfeather flecks and prism glints drifting off the rising fade edge; 0 for none.' },
    groundRing: { default: 1, min: 0, max: 1.8, about: 'Radius of the subtle ripple ring around the boots when the vanish begins; 0 for none.' },
  },
  variants: {
    wrenfeather: {
      about: 'A woodland scout vanish in soft sage, moss and warm glass gold that lingers gently at the shoulders.',
      colors: ['#6db88a', '#355e4c', '#e8f5b0'],
      params: { wispLinger: 0.48, fadeRate: 0.85, flecks: 26 },
    },
    prism: {
      about: 'A crystalline optical cloak with vivid cyan-violet refraction, a thick glassy rim and sparkling flecks.',
      colors: ['#4be8ff', '#6d4aff', '#ffffff'],
      params: { shimmerStrength: 1.8, rimWidth: 1.7, flecks: 34 },
    },
    shadow: {
      about: 'A swift rogue vanish in deep twilight indigo that clears quickly with no boot ripple and sparse dust.',
      colors: ['#5646b8', '#1d1647', '#a896ff'],
      params: { fadeRate: 1.5, tintDrop: 1, groundRing: 0, flecks: 8 },
      speed: 1.25,
    },
    frost: {
      about: 'A rime-glass thaw in pale glacial blue with a broad icy outline, slow drain and crisp falling flecks.',
      colors: ['#8ce4ff', '#2d7fb8', '#e6fbff'],
      params: { fadeRate: 0.7, tintDrop: 0.35, rimWidth: 1.5, shimmerStrength: 1.4 },
      speed: 0.85,
    },
    quick: {
      about: 'A blink-fast combat cloak vanish with a tight outline, brief shoulder shimmer and muted sound.',
      params: { fadeRate: 1.55, wispLinger: 0.14, rimWidth: 0.7, flecks: 10 },
      speed: 1.4,
      volume: 0.6,
    },
    fadingStrands: {
      about: 'Two pale, wavering strands linger briefly as their outlines fade from the bottom up.',
      colors: ['#426788', '#7976a7', '#93afca'],
      parts: {
        cloak: { off: true }, outline: { off: true }, shimmer: { off: true }, light: { off: true },
        veil: { size: 2.5 },
      },
      params: { flecks: 0, groundRing: 0, shimmerStrength: 1.65, fadeRate: 0.9, cloakHeight: 1.26 },
      glow: 0.55,
      intensity: 0.85,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
