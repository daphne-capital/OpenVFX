import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { beadRow, cordAnchor } from '../../shapes/tightened-cord-beads.ts';

type Params =
  | 'length'
  | 'beadCount'
  | 'beadSize'
  | 'thickness'
  | 'slack'
  | 'vibration'
  | 'appearTime'
  | 'sparks';

/** Total duration of one play in seconds. */
const DUR = 1.8;
/** Seconds the cord takes to snap from slack to taut. */
const TIGHTEN_DUR = 0.38;
/** Second at which the beads and cord begin shrinking cleanly away. */
const EXIT_START = 1.34;
/** Second by which all drawn shapes have reached zero size (well ahead of DUR for stepped themes). */
const EXIT_END = 1.62;

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const halfSpan = fx.p.length * 0.5;
  const beadCount = Math.max(2, Math.round(fx.p.beadCount));
  const beadR = fx.p.beadSize;
  const cordW = fx.p.thickness;
  const slack = fx.p.slack * (calm ? 0.35 : 1);
  const vibAmp = fx.p.vibration * (calm ? 0.18 : 1);
  const appearTime = fx.p.appearTime;
  const sparkCount = fx.p.sparks;

  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  // Per-play seeded variation: cascade pattern (left-to-right, right-to-left, or centre-out),
  // subtle cord tilt, slight sag variation, and braid twist phase.
  const dirRoll = fx.rand.next();
  const sweepDir = dirRoll < 0.34 ? 1 : dirRoll < 0.67 ? -1 : 0;
  const tilt = fx.rand.range(-0.11, 0.11);
  const twistPhase = fx.rand.range(0, 6.2831853);
  const sagJitter = fx.rand.range(0.88, 1.12);

  const beadSpan = halfSpan * 0.78;
  const gap = beadCount > 1 ? (2 * beadSpan) / (beadCount - 1) : 2 * beadSpan;

  // Tightening motion helpers shared across every layer so beads, cord, tension and anchors stay locked together.
  const tightAt = (t: number): number => ease.outCubic(clamp01(t / TIGHTEN_DUR));
  const pullShare = 0.06 + 0.12 * clamp01(slack / 0.9);
  const endHalfAt = (t: number): number => halfSpan * (1 - pullShare * (1 - tightAt(t)));
  const sagAt = (t: number): number => slack * sagJitter * (1 - tightAt(t));
  const vibAt = (t: number): number => {
    const vt = Math.max(0, t - 0.15);
    const env = clamp01(vt / 0.10) * Math.exp(-5.0 * vt);
    return vibAmp * env * Math.sin(vt * 26);
  };
  const yCord = (x: number, t: number): number => {
    const h = endHalfAt(t);
    const nx = Math.max(-1, Math.min(1, x / Math.max(h, 0.01)));
    return -sagAt(t) * (1 - nx * nx) + vibAt(t) * Math.sin(Math.PI * (0.5 + 0.5 * nx)) + tilt * x;
  };
  const exitAt = (t: number): number => 1 - ease.inOut(clamp01((t - EXIT_START) / (EXIT_END - EXIT_START)));
  const enterAt = (t: number): number => 0.65 + 0.35 * ease.outCubic(clamp01(t / 0.08));

  // 1. The tightening cord: a main thick band plus a fine twisted braid strand.
  const cordDur = EXIT_END + 0.02;
  const mainW = cordW * (solid ? 1.4 : 1.15) * k;
  const cordTaper = (s: number): number => 0.72 + 0.28 * Math.sin(Math.PI * s);
  fx.ribbon({
    name: 'cord',
    dur: cordDur,
    segments: 36,
    path: (s, u): Vec2 => {
      const t = u * cordDur;
      const h = endHalfAt(t);
      const x = (2 * s - 1) * h;
      return [x, yCord(x, t)];
    },
    width: (u) => {
      const t = u * cordDur;
      return mainW * (0.84 + 0.16 * tightAt(t)) * enterAt(t) * exitAt(t);
    },
    taper: cordTaper,
    color: ['secondary', 'secondary', 'secondary'],
    alpha: solid ? 1 : 0.96,
    glow: soft ? 0.32 : 0,
  });

  // Braided twist highlight riding along the cord so it reads as spun cord rather than a bare line.
  fx.ribbon({
    name: 'cord',
    dur: cordDur,
    segments: 48,
    path: (s, u): Vec2 => {
      const t = u * cordDur;
      const h = endHalfAt(t);
      const x = (2 * s - 1) * h;
      const wave = Math.sin(s * Math.PI * 10 + twistPhase + tightAt(t) * 2.2) * Math.sin(Math.PI * s);
      return [x, yCord(x, t) + cordW * 0.42 * wave];
    },
    width: (u) => {
      const t = u * cordDur;
      return mainW * 0.44 * enterAt(t) * exitAt(t);
    },
    taper: (s) => Math.sin(Math.PI * s) ** 0.5,
    color: ['secondary', 'primary', 'secondary'],
    alpha: solid ? 1 : 0.85,
    glow: soft ? 0.45 : 0,
  });

  // 2. Tension pulse racing along the cord right as it snaps tight.
  const tenAt = 0.08;
  const tenDur = 0.72;
  fx.ribbon({
    name: 'tension',
    at: tenAt,
    dur: tenDur,
    segments: 32,
    path: (s, u): Vec2 => {
      const t = tenAt + u * tenDur;
      const h = endHalfAt(t);
      const x = sweepDir > 0 ? (2 * s - 1) * h : (1 - 2 * s) * h;
      return [x, yCord(x, t)];
    },
    head: ramp(0.08, 1, ease.outCubic),
    tail: keys([0, 0], [0.42, 0.04], [1, 1]),
    width: (u) => {
      const env = u < 0.25 ? 0.55 + 0.45 * (u / 0.25) : 1 - ease.in((u - 0.25) / 0.75);
      return mainW * (solid ? 1.1 : 1.05) * env;
    },
    taper: (s) => Math.sin(Math.PI * s) ** 0.5,
    color: ['accent', 'core', 'primary'],
    alpha: solid ? 1 : fall(0.45, ease.out),
    glow: soft ? 0.92 : 0,
  });

  // 3. Two end-clasps / anchor knots pulling outward at the ends of the cord.
  const anchorR = (0.16 + cordW * 1.25) * (pix ? 1.12 : 1) * k;
  for (const side of [-1, 1]) {
    fx.shape(cordAnchor, {
      name: 'anchors',
      dur: cordDur,
      pos: (u) => {
        const t = u * cordDur;
        const x = side * endHalfAt(t);
        return [x, tilt * x];
      },
      size: (u) => {
        const t = u * cordDur;
        return Math.max(0.001, anchorR * enterAt(t) * exitAt(t));
      },
      color: 'secondary',
      color2: 'core',
      color3: 'accent',
      alpha: solid ? 1 : 0.98,
      glow: soft ? 0.55 : 0,
      p: {
        taut: (u) => {
          const t = u * cordDur;
          return tightAt(t) * (1 - 0.55 * clamp01((t - 0.55) / 0.6));
        },
        bloom: soft ? 0.75 : 0,
      },
    });
  }

  // 4. The beads appearing in sequence along the tightened cord.
  const beadStart = 0.22;
  const beadDur = EXIT_END - beadStart + 0.02;
  const beadQuadW = halfSpan + beadR * 1.8 + 0.18;
  const beadQuadH = Math.max(1.0, slack * 0.8 + vibAmp + beadR * 2.5 + 0.3 + Math.abs(tilt) * halfSpan);
  const shimmerStart = Math.min(1.12, beadStart + appearTime * 0.85);
  fx.shape(beadRow, {
    name: 'beads',
    at: beadStart,
    dur: beadDur,
    pos: [0, 0],
    size: [beadQuadW, beadQuadH],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.72 : 0,
    p: {
      count: beadCount,
      beadSpan,
      halfSpan: (u) => endHalfAt(beadStart + u * beadDur),
      r: beadR * (pix ? 1.05 : 1) * k,
      sag: (u) => sagAt(beadStart + u * beadDur),
      vib: (u) => vibAt(beadStart + u * beadDur),
      tilt,
      dir: sweepDir,
      reveal: (u) => {
        const t = beadStart + u * beadDur;
        return ((t - (beadStart + 0.02)) / appearTime) * (beadCount + 0.75);
      },
      exit: (u) => exitAt(beadStart + u * beadDur),
      shimmer: (u) => {
        const t = beadStart + u * beadDur;
        if (t < shimmerStart || t > EXIT_START) return 0;
        return clamp01((t - shimmerStart) / Math.max(0.22, EXIT_START - shimmerStart));
      },
    },
  });

  // 5. Crisp arrival rings popping around each bead as it locks onto the tightened cord.
  const ringR = Math.min(beadR * 2.35, gap * 0.88) * k;
  const popDur = 0.28;
  for (let i = 0; i < beadCount; i += 1) {
    const xc = beadCount > 1 ? -beadSpan + i * gap : 0;
    const ord = sweepDir > 0 ? i : sweepDir < 0 ? beadCount - 1 - i : Math.abs(i - (beadCount - 1) * 0.5) * 2;
    const popAt = Math.min(EXIT_START - popDur - 0.04, beadStart + 0.04 + (ord / (beadCount + 0.75)) * appearTime);
    fx.shape(ring, {
      name: 'popRings',
      at: popAt,
      dur: popDur,
      pos: (u) => [xc, yCord(xc, popAt + u * popDur)],
      size: ringR,
      color: 'accent',
      color2: 'core',
      alpha: solid ? 1 : fall(0.35, ease.out),
      glow: soft ? 0.85 : 0,
      p: {
        radius: ramp(0.28, 0.90, ease.outCubic),
        width: (u) => (pix ? 0.22 : solid ? 0.21 : 0.16) * (1 - ease.in(u)),
        bloom: soft ? 0.78 : 0,
      },
    });
  }

  // 6. Shimmering flecks shaken off the tightening cord and appearing beads, arcing down under real gravity.
  if (sparkCount > 0) {
    fx.sprites({
      name: 'sparks',
      at: 0.20,
      sprite: 'spark',
      count: sparkCount * fx.intensity,
      emit: Math.min(appearTime * 0.78, 0.70),
      life: [0.36, 0.56],
      from: { shape: 'line', from: [-beadSpan, 0], to: [beadSpan, 0] },
      dir: Math.PI * 0.5,
      spread: 1.9,
      speed: [0.95, 1.85],
      gravity: 4.2,
      drag: 0.9,
      wobble: { amp: 0.08, freq: 3.4 },
      size: pix ? [0.056, 0.084] : [0.068, 0.106],
      aspect: [1.35, 2.0],
      sizeOver: keys([0, 0.4], [0.16, 1], [0.74, 0.78], [1, 0]),
      alphaOver: solid ? undefined : fade(0.08, 0.35),
      color: ['accent', 'primary', 'core'],
      glow: soft ? 0.88 : 0,
    });
  }

  // Subtle light, tactile snap kick and sounds.
  fx.light({
    name: 'tension',
    at: 0.18,
    dur: 0.6,
    color: 'primary',
    intensity: fade(0.18, 0.55),
    radius: halfSpan * 1.4,
  });

  fx.feel({ at: 0.24, shake: 0.05 });
  fx.sound('whoosh', { at: 0.04, volume: 0.45, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.28, volume: 0.52, pitch: 1.2 });
  fx.sound('pop', { at: 0.36, volume: 0.38, pitch: 1.35 });
}

export default defineEffect({
  id: 'ambient.tightened-cord-beads',
  title: 'Beads on tightened cord',
  category: 'ambient',
  kind: 'cord',
  objects: ['anchors', 'beads'],
  use: 'A slack cord pulls taut and glossy beads appear along its length: play it where a strand snaps tight, charms materialize, or a progress tether locks in.',
  find: {
    en: [
      'beads appearing on tightened cord',
      'tightened cord beads',
      'beaded cord',
      'taut string beads',
      'cord tightening',
      'string of beads',
      'prayer beads appear',
      'beads materialize on rope',
      'taut cord',
    ],
    zh: ['紧绷绳索现珠', '绷紧绳上的珠子', '串珠浮现', '绳索拉紧', '珠串'],
  },
  events: ['spawn', 'ui.ready'],
  timing: 'once',
  duration: DUR,
  extent: 2.2,
  // At length 4.6 (halfSpan 2.3), anchors/popRings/sparks reach ~2.9 units.
  extentMax: 3.1,
  elemental: true,
  params: {
    length: { default: 3.4, min: 2.0, max: 4.6, about: 'Total length of the tightened cord from anchor to anchor, in units.' },
    beadCount: { default: 5, min: 3, max: 9, about: 'Number of beads that appear along the tightened cord; rounded to a whole number.' },
    beadSize: { default: 0.21, min: 0.12, max: 0.28, about: 'Radius of each bead along the cord, in units.' },
    thickness: { default: 0.115, min: 0.055, max: 0.18, about: 'Thickness of the tightened cord, in units.' },
    slack: { default: 0.82, min: 0, max: 1.25, about: 'How far the cord sags downward before pulling tight, in units; 0 starts straight.' },
    vibration: { default: 0.26, min: 0.06, max: 0.48, about: 'How far the cord twangs up and down when it snaps tight, in units.' },
    appearTime: { default: 0.62, min: 0.25, max: 0.98, about: 'Seconds taken for the beads to cascade into view along the tightened cord.' },
    sparks: { default: 18, min: 0, max: 36, about: 'Shimmering flecks shaken loose as the cord tightens and beads appear; 0 for none.' },
  },
  variants: {
    pearlStrand: {
      about: 'Lustrous cool-blue pearls appearing quickly along a fine taut cord with golden accents.',
      colors: ['#6b9de0', '#2b436e', '#d6b86e', '#eef6ff'],
      params: { beadCount: 9, beadSize: 0.15, thickness: 0.065, slack: 0.35, vibration: 0.1, appearTime: 0.48, sparks: 8 },
    },
    jadePrayer: {
      about: 'Large glowing emerald beads snapping onto a heavy braided cord with deep initial sag.',
      colors: ['#2fe092', '#136b4b', '#b4ff5c', '#eafff3'],
      glow: 1.3,
      params: { length: 4.2, beadCount: 4, beadSize: 0.27, thickness: 0.15, slack: 1.1, vibration: 0.34, appearTime: 0.44 },
    },
    emberWire: {
      about: 'Molten amber beads sparking along a violently snapped crimson wire with heavy flecks.',
      colors: ['#ff7a29', '#8f1d14', '#ffd84d', '#fff6cc'],
      speed: 1.25,
      shake: 1.5,
      params: { beadCount: 7, beadSize: 0.18, thickness: 0.075, slack: 1.15, vibration: 0.45, appearTime: 0.32, sparks: 32 },
    },
    arcaneThread: {
      about: 'Wide violet and cyan energy beads materializing slowly along a straight taut thread with no sparks.',
      colors: ['#9e5bff', '#2c1f7a', '#3cf0ff', '#f0e6ff'],
      params: { length: 4.3, beadCount: 5, beadSize: 0.25, slack: 0, vibration: 0.12, appearTime: 0.92 },
      parts: { sparks: { off: true } },
    },
    wireCondensation: {
      about: 'Cool pale water droplets slowly condensing along a thin, straight steel wire.',
      colors: ['#95d0ec', '#6e7c8a', '#c8e4f5', '#f2faff'],
      glow: 0.28,
      speed: 0.85,
      shake: 0,
      params: { length: 4.1, beadCount: 9, beadSize: 0.135, thickness: 0.058, slack: 0, vibration: 0.06, appearTime: 0.92, sparks: 0 },
      parts: {
        cord: { colors: ['#b8c6d6', '#697785', '#d4e0ec', '#f2f7fc'] },
        anchors: { size: 0.72, colors: ['#8c9bab', '#566270', '#c4d0dd', '#e8f0f7'] },
        tension: { off: true },
        popRings: { off: true },
      },
    },
    tentRopeGlow: {
      about: 'Warm golden light lines glowing and sweeping along a taut braided tent guy-rope.',
      colors: ['#ffe066', '#7a5f3e', '#fff0a8', '#fffdf0'],
      glow: 1.55,
      shake: 0,
      params: { length: 4.4, thickness: 0.135, slack: 0.35, vibration: 0.1, sparks: 0 },
      parts: {
        beads: { off: true },
        popRings: { off: true },
        tension: { speed: 0.58 },
      },
    },
    glowingRainWire: {
      about: 'Luminous cyan rain beads glowing along a thin wet overhead wire with fine splashing rain flecks.',
      colors: ['#26e2ff', '#1b2c44', '#70c8ff', '#f4ffff'],
      glow: 1.85,
      speed: 0.9,
      shake: 0,
      params: { length: 4.4, beadCount: 7, beadSize: 0.148, thickness: 0.058, slack: 0.04, vibration: 0.08, appearTime: 0.84, sparks: 32 },
      parts: {
        cord: { colors: ['#486988', '#182436', '#72caf0', '#dbf6ff'] },
        anchors: { size: 0.45, colors: ['#354a61', '#151f2d', '#5c90b2', '#bce4f5'] },
        tension: { off: true },
        popRings: { size: 0.56, brightness: 0.85, colors: ['#58d8ff', '#1c7ca8', '#b0f4ff', '#ffffff'] },
        sparks: { size: 0.7, offset: [0, -0.16], stretch: [0.95, 1.4], brightness: 0.85, colors: ['#5cb8ff', '#255c9e', '#a8ebff', '#eefbff'] },
      },
    },
    postRopePull: {
      about: 'Heavy braided hemp rope pulling taut from deep slack between two weathered wooden mooring posts.',
      colors: ['#d9b474', '#7e592c', '#ebd09a', '#f5e2ba'],
      glow: 0.05,
      speed: 0.85,
      shake: 1.25,
      params: { length: 3.5, thickness: 0.18, slack: 1.22, vibration: 0.24, sparks: 12 },
      parts: {
        beads: { off: true },
        popRings: { off: true },
        tension: { off: true },
        cord: { colors: ['#d9b474', '#7e592c', '#ebd09a', '#f5e2ba'] },
        anchors: { size: 1.22, stretch: [0.85, 1.5], brightness: 0.88, colors: ['#52351b', '#754e2c', '#9c6e44', '#b88b5e'] },
        sparks: { size: 0.65, brightness: 0.78, colors: ['#c9a972', '#7a5d36', '#e0c696', '#f2e4c4'] },
      },
    },
    brassThreadSnap: {
      about: 'Fine silk thread snapping sharply taut with a metallic glint between gleaming brass guide eyelets.',
      colors: ['#fff7e6', '#bfb090', '#f5c84c', '#ffffff'],
      glow: 0.55,
      speed: 1.38,
      shake: 1.15,
      params: { length: 4.0, thickness: 0.055, slack: 0.95, vibration: 0.45, sparks: 16 },
      parts: {
        beads: { off: true },
        popRings: { off: true },
        cord: { colors: ['#fff7e6', '#bfb090', '#ffe6a3', '#ffffff'] },
        anchors: { size: 1.55, colors: ['#a66e14', '#e8b33c', '#ffea94', '#fff7d1'] },
        tension: { colors: ['#f5c84c', '#a87018', '#ffe894', '#fffbe6'] },
        sparks: { size: 0.6, colors: ['#f2c249', '#9e6814', '#ffe88c', '#fff9d6'] },
      },
    },
    foamRidge: {
      about: 'A ridge of sea foam snaps into a row of pale beads in a burst of spray.',
      colors: ['#b1f5ed', '#51babc', '#5cd5dc', '#f8ffff'],
      glow: 0.22,
      shake: 0.15,
      speed: 1.15,
      params: { length: 4.1, beadCount: 9, beadSize: 0.174, thickness: 0.18, slack: 0.32, vibration: 0.35, appearTime: 0.25, sparks: 34 },
      parts: {
        anchors: { off: true },
        cord: { speed: 3.2, stretch: [0.87, 1.12], colors: ['#ffffff', '#70dcd3', '#4fb6c1', '#ffffff'] },
        tension: { stretch: [0.87, 1.1], colors: ['#cef8f5', '#50bac8', '#8fe5de', '#ffffff'] },
        popRings: { size: 0.86, colors: ['#96eeef', '#5dcad3', '#e3fffc', '#ffffff'] },
        sparks: { speed: 1.45, size: 1.12, stretch: [1, 0.85] },
      },
    },
    glowingLine: {
      about: 'Luminous cyan energy line pulling sharply from deep slack into a taut glowing beam.',
      colors: ['#7ef5ff', '#0096ff', '#c8fcff', '#ffffff'],
      glow: 2.2,
      intensity: 1.2,
      speed: 0.9,
      shake: 0.25,
      params: { length: 4.5, thickness: 0.125, slack: 1.15, vibration: 0.24, sparks: 0 },
      parts: {
        beads: { off: true },
        popRings: { off: true },
        anchors: { off: true },
        tension: { brightness: 1.25 },
      },
    },
    pouchDrawstring: {
      about: 'A short flax drawstring for a cloth pouch pulls tight between two russet knots.',
      colors: ['#ffe1a5', '#b87c43', '#b15332', '#f0ba75'],
      speed: 0.72,
      glow: 0,
      shake: 0,
      params: { length: 2.55, thickness: 0.145, slack: 0.96, vibration: 0.09, sparks: 0 },
      parts: {
        anchors: { size: 0.86, colors: ['#ad6547', '#803e29', '#b86342', '#df9863'] },
        tension: { off: true },
        popRings: { off: true },
        beads: { off: true },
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
