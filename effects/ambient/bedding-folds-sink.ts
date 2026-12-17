import { bump, clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { beddingCreases, beddingSheet, sinkHollow } from '../../shapes/ambient-bedding-folds-sink.ts';

type Params =
  | 'radius'
  | 'sinkDepth'
  | 'wrinkleFreq'
  | 'sinkSpeed'
  | 'shading'
  | 'hollowWaves'
  | 'lint'
  | 'foldWidth';

const DURATION = 1.9;
const UP = Math.PI / 2;

/** Horizontal envelope: rises cleanly, holds through the sink, narrows gently at the settle-out to 0 by u = 0.94. */
function envX(u: number, calm: boolean): number {
  if (u < 0.09) {
    const t = u / 0.09;
    return 0.42 + 0.58 * (calm ? ease.outCubic(t) : ease.out(t));
  }
  if (u < 0.8) return 1;
  if (u < 0.94) {
    return 1 - 0.72 * ease.in(clamp01((u - 0.8) / 0.14));
  }
  return 0;
}

/** Vertical envelope: settles flat downward into stillness by u = 0.94 so flat themes end with zero ghost or tiny box. */
function envY(u: number, calm: boolean): number {
  if (u < 0.09) {
    const t = u / 0.09;
    return 0.35 + 0.65 * (calm ? ease.outCubic(t) : ease.out(t));
  }
  if (u < 0.79) return 1;
  if (u < 0.94) {
    return 1 - ease.inCubic(clamp01((u - 0.79) / 0.15));
  }
  return 0;
}

/** Shared builder for full and reduced-motion plays so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const depth = fx.p.sinkDepth;
  const wrinkles = Math.round(fx.p.wrinkleFreq);
  const speed = fx.p.sinkSpeed;
  const shading = fx.p.shading;
  const waves = Math.round(fx.p.hollowWaves);
  const foldWidth = fx.p.foldWidth;
  const k = Math.sqrt(fx.intensity);

  const foldPhase = fx.rand.next();
  const offsetX = (fx.rand.next() - 0.5) * 0.22;
  const wavePhase = fx.rand.next();
  const lineJitter = (fx.rand.next() - 0.5) * 0.14;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = soft && fx.look.backdrop === 'light' ? 1 : 0;

  // Slow, deliberate sinking curve: begins smoothly after entry and deepens steadily into the mattress.
  const sinkStartU = 0.06;
  const sinkSpan = Math.min(0.74, Math.max(0.32, 0.56 / speed));
  const sinkEndU = Math.min(0.84, sinkStartU + sinkSpan);
  const sinkMidT = (sinkStartU + sinkSpan * 0.45) * DURATION;

  const sinkProgress = (u: number): number => {
    if (u <= sinkStartU) return 0;
    if (u >= sinkEndU) return 1;
    const t = (u - sinkStartU) / Math.max(0.01, sinkEndU - sinkStartU);
    return calm ? ease.smooth(t) : ease.inOut(t);
  };

  // Gentle downward settle of the bedding quad as the weight sinks deeper into the mattress.
  const quad = R * 1.12;
  const sizeW = (u: number): number => quad * (1 - 0.035 * sinkProgress(u) * Math.min(depth, 1.4));
  const sizeH = (u: number): number => quad * (1 - 0.055 * sinkProgress(u) * Math.min(depth, 1.4));
  const settleY = (u: number): Vec2 => [0, -0.07 * R * sinkProgress(u) * Math.min(depth, 1.35)];

  // ---- 1. Plush draped duvet surface with folded top cuff (object part: 'bedding')
  fx.shape(beddingSheet, {
    name: 'bedding',
    pos: settleY,
    size: [sizeW, sizeH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.28 : 0.05,
    alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0.25], [0.08, 1], [0.8, 1], [0.94, 0]),
    p: {
      sink: sinkProgress,
      depth,
      wrinkles,
      shading,
      phase: foldPhase,
      offsetX,
      scaleX: (u) => envX(u, calm),
      scaleY: (u) => envY(u, calm),
      solid: flat ? 1 : 0,
      onLight,
    },
  });

  fx.light({
    name: 'bedding',
    color: 'primary',
    intensity: keys([0, 0.15], [0.24, 0.52], [0.76, 0.4], [0.94, 0]),
    radius: R * 2.5,
  });

  // ---- 2. Catenary cloth-fold crease highlights, cuff piping & sunken hollow crescent ('creases')
  fx.shape(beddingCreases, {
    name: 'creases',
    pos: settleY,
    size: [sizeW, sizeH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.62 : 0.12,
    alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0.18], [0.1, 1], [0.8, 1], [0.94, 0]),
    p: {
      sink: sinkProgress,
      depth,
      wrinkles,
      width: foldWidth,
      shading,
      phase: foldPhase,
      offsetX,
      scaleX: (u) => envX(u, calm),
      scaleY: (u) => envY(u, calm),
      solid: flat ? 1 : 0,
      onLight,
    },
  });

  // ---- 3. Slow inward-collapsing U-shaped depression crescents strictly inside the bedding footprint ('hollow')
  const waveStep = waves > 1 ? 0.34 / (waves - 1) : 0;
  const waveBaseW = (flat ? 0.074 * Math.sqrt(chunk) : 0.082) * (0.72 + 0.28 * foldWidth);
  for (let i = 0; i < waves; i += 1) {
    const at = 0.16 + i * waveStep * DURATION * 0.62;
    const dur = Math.min(0.84, Math.max(0.4, DURATION * 0.9 - at));
    const phase = (wavePhase + i * 0.33) % 1;
    fx.shape(sinkHollow, {
      name: 'hollow',
      at,
      dur,
      space: 'ground',
      pos: [offsetX * R * 0.7, -0.08 * R],
      size: R * 1.04,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: soft ? 0.38 : 0.05,
      alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0.08], [0.22, 0.78], [0.74, 0.56], [0.94, 0]),
      p: {
        radius: calm ? ramp(0.56, 0.2, ease.smooth) : ramp(0.62, 0.14, ease.inOut),
        width: (u) => (u >= 0.94 ? 0 : waveBaseW * bump(0.38)(u / 0.94)),
        wrinkles,
        depth,
        phase,
        solid: flat ? 1 : 0,
      },
    });
  }

  // ---- 4. Graceful catenary drapery fold-pull ribbons bowing inward and downward across the bedding ('foldLines')
  const rowCount = Math.min(3, Math.max(2, Math.round(wrinkles * 0.35)));
  const lineW = (0.044 + 0.024 * foldWidth) * (flat ? 1.12 : 1) * (R / 1.35);
  const lineDur = Math.max(0.5, Math.min(DURATION * 0.74, sinkEndU * DURATION));
  for (let i = 0; i < rowCount; i += 1) {
    const rowFrac = rowCount === 1 ? 0 : i / (rowCount - 1) - 0.5;
    const baseY = (-0.02 - rowFrac * 0.36 + lineJitter * 0.3) * R;
    const dirSign = i % 2 === 0 ? 1 : -1;
    const spanX = (0.64 - Math.abs(rowFrac) * 0.12) * R;
    fx.ribbon({
      name: 'foldLines',
      at: 0.14 + i * 0.08,
      dur: Math.min(lineDur, DURATION * 0.92 - (0.14 + i * 0.08)),
      path: (s, u): Vec2 => {
        const pullU = ease.inOut(u);
        const x = dirSign * (-spanX + 2 * spanX * s) * (1 - 0.12 * pullU);
        // Smooth U-shaped catenary dip that deepens in the middle as the bedding slowly sinks!
        const sag = Math.sin(s * Math.PI) * (0.12 + 0.2 * depth * pullU) * R * (calm ? 0.65 : 1);
        const y = baseY - sag - 0.05 * R * pullU;
        return [x, y];
      },
      head: ramp(0.1, 1, ease.inOut),
      tail: keys([0, 0], [0.48, 0], [0.95, 1]),
      width: (u) => (u > 0.95 ? 0 : lineW * bump(0.45)(u / 0.95)),
      taper: (s) => 0.15 + 0.85 * Math.sin(s * Math.PI),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? (u) => (u < 0.95 ? 1 : 0) : keys([0, 0.12], [0.22, 0.82], [0.76, 0.68], [0.95, 0]),
      glow: soft ? 0.58 : 0.1,
      segments: 20,
    });
  }

  // ---- 5. Escaping cotton lint puffs & sunlit bedroom dust motes under real gravity ('lint')
  if (fx.p.lint > 0) {
    const lintCount = fx.p.lint * k;
    const puffStart = Math.max(0.2, sinkMidT * 0.68);
    const puffAvail = Math.max(0.4, DURATION * 0.93 - puffStart);
    const puffEmit = Math.min(0.42, puffAvail * 0.45);
    const puffLife = Math.max(0.28, puffAvail - puffEmit);
    const sizeCurve = pix ? keys([0, 0.35], [0.22, 1], [0.74, 0.82], [1, 0]) : bump(0.36);
    const alphaCurve = pix ? undefined : fade(0.14, 0.44);

    // Buoyant air & soft cotton puffs drifting gently upward from the bedding edges as air escapes (negative gravity).
    fx.sprites({
      name: 'lint',
      at: puffStart,
      sprite: 'puff',
      count: lintCount * 0.55,
      emit: puffEmit,
      life: [puffLife * 0.55, puffLife],
      from: { shape: 'box', w: R * 1.28, h: R * 0.28, at: [0, 0.14 * R] },
      dir: UP,
      spread: 1.25,
      speed: [0.16 * R, 0.4 * R],
      gravity: -0.95 * R,
      drag: 2.2,
      size: [0.068 * R, 0.115 * R],
      sizeOver: sizeCurve,
      alpha: soft ? 0.5 : 1,
      alphaOver: alphaCurve,
      wobble: calm ? { amp: 0.015, freq: 0.5 } : { amp: 0.085, freq: 0.95 },
      color: ['primary', 'secondary', 'core'],
      glow: soft ? 0.38 : 0.04,
    });

    // Soft down flecks and bedroom dust motes settling lazily downward into the hollow (positive gravity).
    fx.sprites({
      name: 'lint',
      at: puffStart + 0.08,
      sprite: 'mote',
      count: lintCount * 0.45,
      emit: puffEmit,
      life: [puffLife * 0.5, puffLife * 0.92],
      from: { shape: 'box', w: R * 1.18, h: R * 0.36, at: [0, 0.24 * R] },
      dir: UP,
      spread: 1.35,
      speed: [0.2 * R, 0.48 * R],
      gravity: 1.65 * R,
      drag: 3.1,
      size: [0.048 * R, 0.082 * R],
      sizeOver: sizeCurve,
      alphaOver: alphaCurve,
      wobble: calm ? { amp: 0.015, freq: 0.45 } : { amp: 0.09, freq: 1.05 },
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.72 : 0.12,
    });
  }

  // ---- Soft fabric rustle and unhurried settling sigh audio
  fx.sound('whoosh', { at: 0.12, volume: 0.36, pitch: 0.64 });
  fx.sound('sweep', { at: sinkMidT, volume: 0.28, pitch: 0.58 });
  if (!calm) {
    fx.feel({ at: sinkMidT, zoom: -0.01 });
  }
}

export default defineEffect({
  id: 'ambient.bedding-folds-sink',
  title: 'Bedding Folds Sinking',
  category: 'ambient',
  use: 'A plush duvet with a turned-back sheet cuff and layered cloth folds slowly sags and sinks inward into a soft hollow with gentle depression contours and drifting cotton lint; place it on a bed, cushion or sleeping spot.',
  find: {
    en: [
      'bedding folds slowly sinking',
      'bedding folds',
      'bedsheet sinking',
      'duvet sink',
      'mattress depression',
      'cloth folds sinking',
      'blanket indent',
      'pillow sink',
      'soft fabric sag',
    ],
    zh: ['床品褶皱下陷', '被褥褶皱', '床单凹陷', '被子下沉', '布料褶皱下陷', '枕头压痕'],
  },
  events: ['land', 'item.drop'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  extentMax: 3.0,
  elemental: true,
  kind: 'deform',
  objects: ['bedding'],
  params: {
    radius: { default: 1.35, min: 0.8, max: 1.9, about: 'Half-width of the sinking bedding surface, in units.' },
    sinkDepth: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'How deeply the centre of the bedding sags and sinks into the surrounding folds.',
    },
    wrinkleFreq: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of layered cloth folds gathering across the sinking hollow; rounded to a whole number.',
    },
    sinkSpeed: {
      default: 0.85,
      min: 0.45,
      max: 1.6,
      about: 'How slowly or briskly the folds give way and settle into the hollow.',
    },
    shading: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Contrast of the sunlit fold ridges and deep crease valleys across the bedding.',
    },
    hollowWaves: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of slow inward-collapsing settling waves pulsing inside the depression; rounded to a whole number.',
    },
    lint: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Soft cotton lint puffs and bedroom dust motes drifting as air escapes the sinking bedding; 0 for none.',
    },
    foldWidth: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Breadth of the catenary cloth creases and fold-pull ribbons.',
    },
  },
  variants: {
    silkDuvet: {
      about: 'A warm golden-cream silk duvet sinking slowly with fine luminous folds and extra drifting down lint.',
      colors: ['#f2d28b', '#9e6b3b', '#fff0c2'],
      speed: 0.82,
      params: { sinkDepth: 1.35, wrinkleFreq: 8, shading: 1.65, lint: 22 },
    },
    heavyQuilt: {
      about: 'A thick indigo-and-plum quilted blanket giving way slowly into a deep heavy hollow with broad folds and no lint.',
      colors: ['#6b7be8', '#2a2e6e', '#c99eff'],
      speed: 0.72,
      params: { radius: 1.65, sinkDepth: 1.7, wrinkleFreq: 4, foldWidth: 1.55, lint: 0 },
      parts: { lint: { off: true } },
    },
    crispLinen: {
      about: 'A fresh mint-and-teal cotton bedsheet pressing down briskly with many sharp pleats and bright crease highlights.',
      colors: ['#5ce0c4', '#1d6b68', '#d9ff8c'],
      speed: 1.25,
      params: { wrinkleFreq: 9, sinkSpeed: 1.4, shading: 1.5, hollowWaves: 3 },
    },
    pillowPress: {
      about: 'A compact blush-rose pillow depression: smaller cushion sinking softly with gentle settling waves and no fold ribbons.',
      colors: ['#ff8fb8', '#8f305a', '#ffd4a3'],
      volume: 0.7,
      params: { radius: 0.9, sinkDepth: 0.8, wrinkleFreq: 4, foldWidth: 0.65, lint: 8 },
      parts: { foldLines: { off: true } },
    },
    packedCloth: {
      about: 'A dense olive-canvas cloth bundle shifting and settling inward with tight compressed creases, matte folds and faint escaping fabric dust.',
      colors: ['#969f79', '#4a523b', '#dde3c8'],
      speed: 0.78,
      glow: 0.24,
      stretch: [0.94, 0.82],
      params: {
        radius: 1.2,
        sinkDepth: 1.42,
        wrinkleFreq: 8,
        sinkSpeed: 0.65,
        shading: 1.45,
        hollowWaves: 3,
        lint: 6,
        foldWidth: 0.78,
      },
      parts: {
        hollow: { offset: [-0.04, 0.01] },
        foldLines: { offset: [0.05, 0.03], rotation: -0.05, delay: 0.06 },
      },
    },
    sheerFabric: {
      about: 'Delicate pearl-white sheer fabric drifting down and settling gently into fine translucent folds.',
      colors: ['#c9d8f0', '#687ea8', '#f5f9ff'],
      speed: 0.68,
      glow: 0.48,
      stretch: [1.14, 0.88],
      volume: 0.55,
      params: {
        radius: 1.5,
        sinkDepth: 0.92,
        wrinkleFreq: 9,
        sinkSpeed: 0.62,
        shading: 0.82,
        hollowWaves: 1,
        lint: 0,
        foldWidth: 0.52,
      },
      parts: {
        bedding: { brightness: 0.78 },
        hollow: { off: true },
        lint: { off: true },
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
