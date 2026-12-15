import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { gossamerLoom, weaverShuttle } from '../../shapes/trail-ribbon-knot-unknot.ts';

type Params =
  | 'shuttleSpeed'
  | 'threadCount'
  | 'loomWidth'
  | 'loomHeight'
  | 'bandWidth'
  | 'clothGlow'
  | 'silkSparks'
  | 'gossamerMotes';

// 2 seconds: exact whole frames in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.55;
const GONE = 0.78;
const ROOM = 1.2;
const UP = Math.PI / 2;

/** Clean unknot close over the release: holds briefly while silk & shuttle snap away, then shrinks to 0 before GONE. */
function closeLoom(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.24) return 1 + 0.04 * Math.sin((e / 0.24) * Math.PI);
    if (e >= GONE) return 0;
    const x = (e - 0.24) / (GONE - 0.24);
    const s = 1 - ease.inCubic(x);
    return flat && s < 0.22 ? 0 : s;
  };
}

/** Brisk close for the shuttle and silk weft bands so they vanish cleanly inside the loom before the frame shrinks. */
function closeSilk(flat: boolean): (e: number) => number {
  return (e) => {
    if (e >= 0.24) return 0;
    const s = 1 - ease.in(e / 0.24);
    return flat && s < 0.22 ? 0 : s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.loomWidth * Math.sqrt(fx.intensity);
  const H = fx.p.loomHeight * Math.sqrt(fx.intensity);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const passes = calm ? 1 : Math.round(fx.p.shuttleSpeed);
  const threads = Math.round(fx.p.threadCount);
  const bandW = fx.p.bandWidth;
  const clothGlow = fx.p.clothGlow;

  // Loom quad half-dimensions so wooden stiles span [-W/2, +W/2] by [-H/2, +H/2] (roller pegs extend slightly past)
  const loomHW = (W * 0.5) / 0.82;
  const loomHH = (H * 0.5) / 0.8;
  // Shuttle travels cleanly between left and right selvedge edges
  const spanX = W * 0.41;
  const weaveUvY = -0.04;
  const weaveY = weaveUvY * loomHH;

  const shut = closeLoom(flat);
  const shutSilk = closeSilk(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const introAlpha = flat ? 1 : fade(0.1, 0);
  const introGrow = (u: number): number => 0.38 + 0.62 * ease.outBack(u);

  const shuttleX = (u: number): number => -spanX * Math.cos(u * TAU * passes);
  const shuttleY = (u: number): number => weaveY + (calm ? 0.03 : 0.1 * Math.abs(Math.sin(u * TAU * passes))) * (H / 1.65);

  const particleSize = pix
    ? keys([0, 0.45], [0.18, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.3], [0.18, 1], [0.75, 0.85], [1, 0.15]);
  const particleAlpha = pix ? undefined : fade(0.1, 0.35);

  // ====================================================================
  // 1. LOOM FRAME: carved wooden loom, warp silk threads & woven cloth
  // ====================================================================
  fx.shape(gossamerLoom, {
    name: 'loomFrame', loop: false, dur: OPEN,
    size: [(u) => loomHW * introGrow(u), (u) => loomHH * introGrow(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.28,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { halfW: 0.82, halfH: 0.8, threads, passes: 1, clothGlow: clothGlow * 0.7, weaveY: weaveUvY },
  });
  fx.shape(gossamerLoom, {
    name: 'loomFrame', at: OPEN,
    size: [loomHW, loomHH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.28,
    p: { halfW: 0.82, halfH: 0.8, threads, passes, clothGlow, weaveY: weaveUvY },
    close: { size: shut },
  });

  // ====================================================================
  // 2. SILK BAND: active glowing gossamer weft ribbon laid by shuttle
  // ====================================================================
  const ribbonBaseW = (0.115 + 0.038 * Math.sqrt(chunk)) * bandW;
  // Settled glowing weft row sitting flush along the newly woven cloth crest
  fx.ribbon({
    name: 'silkBand', at: OPEN,
    path: (s, u) => {
      const x = -spanX + 2 * spanX * s;
      const settle = calm ? 0 : 0.028 * Math.sin(s * Math.PI * 3 + u * TAU * passes);
      return [x, weaveY - 0.04 * (H / 1.65) + settle];
    },
    width: (u) => ribbonBaseW * (0.74 + 0.26 * Math.abs(Math.sin(u * TAU * passes))),
    taper: (s) => 0.55 + 0.45 * Math.sin(s * Math.PI),
    color: ['primary', 'accent', 'primary'],
    alpha: 1,
    glow: 0.85,
    segments: 18,
    close: { alpha: shutSilk, size: shutSilk },
  });
  // Active flying weft thread pulled directly behind the darting wooden shuttle
  const flutterAmp = (calm ? 0.025 : 0.08 + 0.024 * fx.p.shuttleSpeed) * (H / 1.65);
  fx.ribbon({
    name: 'silkBand', at: OPEN,
    path: (s, u) => {
      const cyc = (u * passes * 2) % 2;
      const goingRight = cyc < 1;
      const anchorX = goingRight ? -spanX : spanX;
      const headX = shuttleX(u);
      const x = anchorX + (headX - anchorX) * s;
      const headY = shuttleY(u);
      const baseY = weaveY + (headY - weaveY) * s;
      // Bow rises mid-pass and flattens smoothly as the weft settles at either selvedge
      const spanRatio = Math.abs(headX - anchorX) / Math.max(2 * spanX, 1e-4);
      const settleFlat = Math.sin(Math.min(1, spanRatio) * Math.PI);
      const bow = flutterAmp * settleFlat * Math.sin(s * Math.PI) * (goingRight ? 1 : -1);
      return [x, baseY + bow];
    },
    width: (u) => {
      const passFrac = (u * passes * 2) % 1;
      const turn = Math.sin(passFrac * Math.PI);
      return ribbonBaseW * (0.28 + 0.68 * Math.pow(turn, 0.45));
    },
    taper: (s) => 0.4 + 0.6 * Math.sin(s * Math.PI),
    color: ['primary', 'accent', 'core'],
    alpha: 1,
    glow: 0.95,
    segments: 20,
    close: { alpha: shutSilk, size: shutSilk },
  });

  // ====================================================================
  // 3. SHUTTLE: carved wooden boat-shuttle darting across the warp
  // ====================================================================
  const shuttleHW = 0.36 * Math.sqrt(W / 2.2);
  const shuttleHH = 0.19 * Math.sqrt(W / 2.2);
  fx.shape(weaverShuttle, {
    name: 'shuttle', loop: false, dur: OPEN,
    pos: (u) => [-spanX * introGrow(u), weaveY],
    size: [(u) => shuttleHW * introGrow(u), (u) => shuttleHH * introGrow(u)],
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0.62,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { len: 0.82, thick: 0.36, glow: clothGlow },
  });
  fx.shape(weaverShuttle, {
    name: 'shuttle', at: OPEN,
    pos: (u) => [shuttleX(u), shuttleY(u)],
    size: [shuttleHW, shuttleHH],
    rot: (u) => (calm ? 0 : 0.15 * Math.sin(u * TAU * passes * 2)),
    color: 'secondary', color2: 'accent', color3: 'core', glow: 0.62,
    p: { len: 0.82, thick: 0.36, glow: clothGlow },
    close: { size: shutSilk },
  });
  fx.light({
    name: 'shuttle', at: OPEN, pos: [0, weaveY],
    color: 'accent',
    intensity: (u) => (0.45 + 0.35 * Math.abs(Math.sin(u * TAU * passes))) * clothGlow,
    radius: W * 1.35,
    close: { alpha: keys([0, 1], [0.4, 0]) },
  });

  // ====================================================================
  // 4. SELVEDGE RING: knot-start flare on open & unknot pulse on stop
  // ====================================================================
  const ringQuad = Math.max(W * 0.44, H * 0.52);
  if (flat) {
    fx.shape(solidRing, {
      name: 'selvedgeRing', loop: false, dur: 0.3,
      pos: [0, weaveY],
      size: ringQuad, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.24, 0.92, ease.outCubic), width: ramp(0.11 * Math.sqrt(chunk), 0) },
    });
    fx.shape(solidRing, {
      name: 'selvedgeRing', when: 'stop', dur: 0.3,
      pos: [0, weaveY],
      size: ringQuad, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.88, 0.28, ease.outCubic), width: ramp(0.11 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'selvedgeRing', loop: false, dur: 0.32,
      pos: [0, weaveY],
      size: ringQuad * ROOM, color: 'primary', color2: 'core', glow: 0.85,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.24 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.1 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(ring, {
      name: 'selvedgeRing', when: 'stop', dur: 0.32,
      pos: [0, weaveY],
      size: ringQuad * ROOM, color: 'accent', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.15], [0.22, 0.8], [1, 0]),
      p: { radius: ramp(0.88 / ROOM, 0.28 / ROOM, ease.outCubic), width: ramp(0.1 / ROOM, 0.03 / ROOM, ease.out) },
    });
  }

  // ====================================================================
  // 5. SILK SPARKS: glowing tension sparks falling under real gravity
  // ====================================================================
  if (fx.p.silkSparks > 0) {
    const speedBoost = 0.8 + 0.14 * fx.p.shuttleSpeed;
    fx.sprites({
      name: 'silkSparks', at: OPEN, sprite: 'spark',
      rate: fx.p.silkSparks * n,
      life: [0.3, 0.5],
      from: { shape: 'box', w: W * 0.78, h: 0.14, at: [0, weaveY + 0.05] },
      dir: UP, spread: 2.1, speed: [1.0 * speedBoost, 2.2 * speedBoost],
      // Fine silk tension sparks fall cleanly under real gravity (scaled by io.gravity)
      gravity: 4.4, drag: 1.5,
      size: [0.05, 0.08], aspect: [2.0, 3.6],
      sizeOver: particleSize, alphaOver: particleAlpha,
      color: ['core', 'accent', 'primary'], glow: 0.95,
      close: shrinkOut,
    });
    // Final release sparks on stop
    fx.sprites({
      name: 'silkSparks', when: 'stop', at: 0.02, sprite: 'spark',
      count: Math.max(4, fx.p.silkSparks * 0.7) * k, emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'box', w: W * 0.75, h: 0.16, at: [0, weaveY] },
      dir: UP, spread: 2.3, speed: [1.3 * speedBoost, 2.6 * speedBoost],
      gravity: 4.8, drag: 1.6,
      size: [0.055, 0.085], aspect: [2.2, 3.8],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
  }

  // ====================================================================
  // 6. GOSSAMER MOTES: buoyant silk motes drifting up off the weave
  // ====================================================================
  if (fx.p.gossamerMotes > 0) {
    fx.sprites({
      name: 'gossamerMotes', at: OPEN, sprite: 'flare',
      rate: fx.p.gossamerMotes * 0.55 * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: W * 0.82, h: H * 0.52, at: [0, weaveY + 0.06] },
      dir: UP, spread: 0.8, speed: [0.25, 0.65],
      // Buoyant gossamer silk fibres rise gently (scaled by io.gravity)
      gravity: -1.0, drag: 0.7,
      wobble: calm ? undefined : { amp: 0.09, freq: 1.2 },
      size: [0.08, 0.13],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      spin: calm || pix ? 0 : [-2.5, 2.5],
      color: ['core', 'accent'], glow: 0.95,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'gossamerMotes', at: OPEN, sprite: 'mote',
      rate: fx.p.gossamerMotes * 0.45 * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: W * 0.85, h: H * 0.48, at: [0, weaveY] },
      dir: UP, spread: 1.0, speed: [0.2, 0.6],
      gravity: -0.9, drag: 0.8,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.1 },
      size: [0.06, 0.1],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      color: ['primary', 'secondary'], glow: 0.85,
      close: shrinkOut,
    });
  }

  // ====================================================================
  // SOUND & SUBTLE FEEL
  // ====================================================================
  fx.sound('whoosh', { volume: 0.42, pitch: 1.25 });
  fx.sound('charge', { loop: true, volume: 0.2, pitch: 1.15 });
  fx.sound('sparkle', { when: 'stop', volume: 0.48, pitch: 1.1 });

  if (!calm) {
    fx.feel({ zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'trail.ribbon-knot-unknot',
  title: 'Ribbon Knot Unknot',
  category: 'trail',
  source: 'ribbon-knot-unknot/shuttle-thread-gossamer-loom',
  use: 'A carved wooden shuttle darts back and forth across a gossamer silk loom, laying luminous weft bands that settle flat row by row; place over a weaver craft station, enchantment loom or binding ritual.',
  find: {
    en: [
      'silk loom', 'gossamer ribbon', 'shuttle weave', 'ribbon knot', 'weaver loom', 'glowing thread',
      'silk tapestry', 'weft band', 'magic weave', 'cloth craft', 'shuttle trail', 'binding silk',
    ],
    zh: ['丝绸织布机', '薄纱丝带', '梭子织布', '丝带编织', '发光丝线', '魔法织布', '锦缎纹理', '流光丝带'],
  },
  events: ['charge.gather', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.9,
  // At loomWidth 3.2, loomHeight 2.4, bandWidth 1.9, loom frame + shuttle + rising motes stay inside 3.2.
  extentMax: 3.2,
  elemental: true,
  params: {
    shuttleSpeed: {
      default: 2, min: 1, max: 4,
      about: 'Full back-and-forth shuttle passes per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    threadCount: {
      default: 10, min: 5, max: 16,
      about: 'Number of taut vertical gossamer warp silk threads strung across the loom; rounded to a whole number.',
    },
    loomWidth: {
      default: 2.2, min: 1.3, max: 3.2,
      about: 'Width of the wooden weaver loom frame and shuttle travel span, in units.',
    },
    loomHeight: {
      default: 1.65, min: 1.0, max: 2.4,
      about: 'Height of the loom frame from lower cloth roller to upper warp beam, in units.',
    },
    bandWidth: {
      default: 1.0, min: 0.45, max: 1.9,
      about: 'Thickness of the glowing gossamer silk weft ribbon laid by each shuttle pass.',
    },
    clothGlow: {
      default: 1.0, min: 0.35, max: 2.0,
      about: 'Luminous intensity of the interlaced woven silk bands and shuttle bobbin.',
    },
    silkSparks: {
      default: 10, min: 0, max: 26,
      about: 'Glowing silk tension sparks flicked off each shuttle pass per second; 0 for none.',
    },
    gossamerMotes: {
      default: 12, min: 0, max: 28,
      about: 'Pale gossamer silk motes drifting upward off the loom per second; 0 for none.',
    },
  },
  variants: {
    moonSilk: {
      about: 'Pale silver-blue gossamer silk woven on a dark walnut loom with wide luminous bands and drifting motes.',
      colors: ['#8ecae6', '#4a3728', '#e0fbfc'],
      params: { threadCount: 14, bandWidth: 1.45, clothGlow: 1.5, gossamerMotes: 24 },
    },
    madderCrimson: {
      about: 'Rich madder-dyed crimson and gold guild tapestry woven rapidly across a wide loom with lively sparks.',
      colors: ['#e63946', '#5c2c1d', '#ffd166'],
      params: { shuttleSpeed: 4, loomWidth: 2.9, silkSparks: 24, clothGlow: 1.4 },
    },
    emeraldTapestry: {
      about: 'Tall forest-emerald and pale gold banner loom running at a stately slow pace with thick woven bands.',
      colors: ['#2a9d8f', '#264653', '#e9c46a'],
      speed: 0.7,
      params: { loomHeight: 2.25, bandWidth: 1.75, threadCount: 8, silkSparks: 0 },
      parts: { silkSparks: { off: true } },
    },
    pocketLoom: {
      about: 'A compact, calm miniature hand-loom weaving fine silk slowly with no sparks or rising motes.',
      params: { loomWidth: 1.4, loomHeight: 1.1, shuttleSpeed: 1, silkSparks: 0, gossamerMotes: 0 },
      parts: { silkSparks: { off: true }, gossamerMotes: { off: true } },
      volume: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
