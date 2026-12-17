import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  glassFigureBody,
  glassFigureRipple,
  scanCrownTip,
  scanFloorPad,
} from '../../shapes/light-body-scan-outline-ripple.ts';

type Params =
  | 'strokeWidth'
  | 'traceSpeed'
  | 'lineGlow'
  | 'figureHeight'
  | 'figureWidth'
  | 'rippleReach'
  | 'moteCount'
  | 'dustCount';

const DUR = 2.6;
const UP = Math.PI / 2;

// Symmetric abstract standing figure contour in normalised coordinates (crown at [0, 0.79], base at [0, -0.80]).
// Calibrated sub-pixel flush against the zero-isoline of sdFigure in shapes/light-body-scan-outline-ripple.ts.
const RIGHT_HALF: readonly Vec2[] = [
  [0.00, 0.79],
  [0.10, 0.765],
  [0.175, 0.695],
  [0.205, 0.58],
  [0.175, 0.46],
  [0.148, 0.385],
  [0.215, 0.335],
  [0.305, 0.275],
  [0.348, 0.18],
  [0.342, 0.04],
  [0.322, -0.14],
  [0.295, -0.34],
  [0.268, -0.54],
  [0.242, -0.695],
  [0.188, -0.775],
  [0.095, -0.795],
  [0.00, -0.795],
];

// Full closed perimeter clockwise from crown -> right side -> base -> left side -> crown.
const CONTOUR: readonly Vec2[] = [
  ...RIGHT_HALF,
  ...RIGHT_HALF.slice(0, -1).reverse().map(([x, y]): Vec2 => [-x, y]),
];

// Cumulative arc-length table (read-only) so the silver trace glides at constant visual speed around the figure.
const ARC_LEN: readonly number[] = (() => {
  const acc: number[] = [0];
  let total = 0;
  for (let i = 1; i < CONTOUR.length; i++) {
    const a = CONTOUR[i - 1]!;
    const b = CONTOUR[i]!;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    acc.push(total);
  }
  return acc.map((v) => (total > 0 ? v / total : 0));
})();

/** Sample a point along the closed standing figure perimeter at normalised arc-length s in 0..1. */
function figurePoint(s: number, halfH: number, widthScale: number): Vec2 {
  const t = clamp01(s);
  let idx = 0;
  for (let i = 1; i < ARC_LEN.length; i++) {
    if (ARC_LEN[i - 1]! <= t) idx = i - 1;
  }
  const t0 = ARC_LEN[idx]!;
  const t1 = ARC_LEN[Math.min(idx + 1, ARC_LEN.length - 1)]!;
  const f = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
  const p0 = CONTOUR[idx]!;
  const p1 = CONTOUR[Math.min(idx + 1, CONTOUR.length - 1)]!;
  return [
    (p0[0] + (p1[0] - p0[0]) * f) * widthScale * halfH,
    (p0[1] + (p1[1] - p0[1]) * f) * halfH,
  ];
}

/** Smooth closing scale over the tail of the effect; reaches 0 cleanly well before the last frame. */
function holdClose(u: number, flat: boolean): number {
  let s: number;
  if (u < 0.08) {
    s = 0.22 + 0.78 * ease.outCubic(u / 0.08);
  } else if (u < 0.75) {
    s = 1;
  } else if (u < 0.91) {
    s = 1 - ease.inCubic((u - 0.75) / 0.16);
  } else {
    s = 0;
  }
  const cut = flat ? 0.28 : 0.08;
  return s < cut ? 0 : s;
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const strokeW = fx.p.strokeWidth;
  const speed = fx.p.traceSpeed;
  const lineGlow = fx.p.lineGlow;
  const figH = fx.p.figureHeight;
  const figW = fx.p.figureWidth;
  const ripReach = fx.p.rippleReach;
  const moteN = Math.round(fx.p.moteCount);
  const dustN = Math.round(fx.p.dustCount);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Vertical half-height of the figure quad; ripple quad is 1.38x larger (matching shader scale) so outer echoes never clip.
  const halfH = figH * 0.56;
  const quadW = halfH * Math.max(0.75, 0.56 * figW + 0.24);
  const rippleQuadW = quadW * 1.38;
  const rippleQuadH = halfH * 1.38;

  // Time when the silver outline trace finishes its loop back at the crown (scales with traceSpeed).
  const traceDur = clamp01(1.18 / speed / DUR) * DUR;
  const lockAt = Math.min(1.75, Math.max(0.68, traceDur));
  const lockU = lockAt / DUR;

  // Progress of the trace around the perimeter (0 at crown -> 1 back at crown).
  const traceProg = (u: number): number => {
    const t = clamp01((u * DUR - 0.06) / Math.max(lockAt - 0.06, 0.3));
    return calm ? ease.smooth(t) : ease.inOut(t);
  };

  // ---- 1. Quiet glass-floor reflection pad anchored directly under the standing figure's heels.
  const floorY = -0.80 * halfH;
  const floorR = Math.max(0.36, 0.37 * figW * halfH + 0.10);
  fx.shape(scanFloorPad, {
    name: 'floorGlow',
    space: 'ground',
    dur: DUR,
    pos: (u) => [0, floorY * holdClose(u, flat)],
    size: (u) => {
      const env = holdClose(u, flat);
      const breath = 0.88 + 0.12 * ease.outCubic(clamp01((u - lockU * 0.45) / 0.35));
      return env <= 0 ? 0 : floorR * breath * env;
    },
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.30 * Math.min(1.4, lineGlow) : 0,
    p: {
      ring: 0.78,
      glow: lineGlow,
    },
  });

  // ---- 2. Abstract standing glass figure interior & steady luminous outline that holds once the trace closes.
  const strokeUv = 0.042 * strokeW;
  fx.shape(glassFigureBody, {
    name: 'glassBody',
    dur: DUR,
    size: [(u) => quadW * holdClose(u, flat), (u) => halfH * holdClose(u, flat)],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.28 * Math.min(1.4, lineGlow) : 0,
    p: {
      stroke: strokeUv,
      outlineOn: (u) => ease.outCubic(clamp01((u - lockU * 0.72) / Math.max(0.18, lockU * 0.36))),
      glow: lineGlow,
      widthScale: figW,
    },
  });

  // ---- 3. Calm concentric outline ripple expanding gently from the figure once the trace reaches its crown start.
  const ripDur = Math.max(0.68, DUR - lockAt - 0.16);
  fx.shape(glassFigureRipple, {
    name: 'outlineEcho',
    at: lockAt - 0.04,
    dur: ripDur,
    size: [(u) => (u < 0.88 ? rippleQuadW : 0), (u) => (u < 0.88 ? rippleQuadH : 0)],
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.45 * Math.min(1.4, lineGlow) : 0.06,
    p: {
      expand: (u) => 0.02 + Math.min(0.42, 0.23 * ripReach) * ease.outCubic(clamp01(u / 0.80)),
      width: (u) => {
        const w = (0.050 * strokeW) * (1 - ease.inCubic(clamp01((u - 0.46) / 0.42)));
        return w < (flat ? 0.018 : 0.006) ? 0 : w;
      },
      fade: (u) => {
        const up = ease.out(clamp01(u / 0.14));
        const dn = 1 - ease.in(clamp01((u - 0.38) / 0.48));
        return up * dn;
      },
      glow: lineGlow,
      widthScale: figW,
    },
  });

  // ---- 4. Hero silver outline trace ribbon starting at the crown and sweeping around the figure back to its start.
  const ribBaseW = 0.072 * strokeW * (0.78 + 0.22 * (figH / 1.85));
  fx.ribbon({
    name: 'traceLine',
    at: 0.06,
    dur: DUR - 0.22,
    segments: 44,
    path: (s) => figurePoint(s, halfH, figW),
    head: (u) => {
      const t = clamp01((u * (DUR - 0.22)) / Math.max(lockAt - 0.06, 0.3));
      return calm ? ease.smooth(t) : ease.inOut(t);
    },
    tail: 0,
    width: (u) => {
      const closeT = clamp01((u - 0.72) / 0.20);
      // Softens slightly once the trace closes into the steady outline, then tapers cleanly to 0 before the end.
      const settle = 1 - 0.24 * ease.out(clamp01((u - lockU) / 0.22));
      const w = ribBaseW * settle * (1 - ease.inCubic(closeT));
      return w < (flat ? 0.025 : 0.008) ? 0 : w;
    },
    taper: (s) => 0.72 + 0.28 * Math.sin(clamp01(s) * Math.PI),
    color: ['core', 'primary', 'accent'],
    alpha: flat ? 0.96 : 0.90,
    glow: soft ? 0.78 * Math.min(1.4, lineGlow) : 0.14,
  });

  // ---- 5. Luminous silver tracer bead riding the leading edge of the line, blooming gently at crown closure.
  const tipSize = (0.14 + 0.06 * strokeW) * (0.76 + 0.24 * lineGlow);
  fx.shape(scanCrownTip, {
    name: 'traceTip',
    at: 0.06,
    dur: Math.min(DUR - 0.24, lockAt + 0.54),
    pos: (u) => {
      const tipDur = Math.min(DUR - 0.24, lockAt + 0.54);
      const t = clamp01((u * tipDur) / Math.max(lockAt - 0.06, 0.3));
      const p = calm ? ease.smooth(t) : ease.inOut(t);
      return figurePoint(p, halfH, figW);
    },
    size: (u) => {
      const tipDur = Math.min(DUR - 0.24, lockAt + 0.54);
      const lockFrac = clamp01((lockAt - 0.06) / Math.max(tipDur, 0.1));
      const swell = 1 + 0.75 * Math.exp(-Math.pow((u - lockFrac) / 0.14, 2));
      const fadeOut = 1 - ease.inCubic(clamp01((u - lockFrac - 0.14) / Math.max(0.18, 0.82 - lockFrac)));
      const s = tipSize * swell * fadeOut;
      return s < (flat ? 0.045 : 0.015) ? 0 : s;
    },
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.92 * Math.min(1.4, lineGlow) : 0.18,
    p: {
      flare: (u) => {
        const tipDur = Math.min(DUR - 0.24, lockAt + 0.54);
        const lockFrac = clamp01((lockAt - 0.06) / Math.max(tipDur, 0.1));
        return Math.exp(-Math.pow((u - lockFrac) / 0.18, 2));
      },
      glow: lineGlow,
    },
  });

  // ---- 6. Delicate silver light motes lifting softly upward off the traced edge (negative buoyant gravity).
  if (moteN > 0) {
    const moteSize: readonly [number, number] = soft ? [0.062, 0.102] : [0.054, 0.086];
    const moteSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.74, 0.75], [1, 0])
      : bump(0.32);
    fx.sprites({
      name: 'edgeMotes',
      at: 0.14,
      sprite: 'mote',
      count: Math.max(2, Math.round(moteN * k)),
      emit: Math.min(1.1, lockAt),
      life: [0.58, 0.96],
      from: { shape: 'box', w: 0.62 * figW * halfH, h: 1.45 * halfH },
      dir: UP,
      spread: 1.2,
      speed: [0.14, 0.38],
      gravity: calm ? -0.30 : -0.68,
      drag: 1.45,
      size: moteSize,
      sizeOver: moteSizeOver,
      alpha: Math.min(1, 0.55 + 0.32 * lineGlow * 0.6),
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.85 : 0.16,
    });
  }

  // ---- 7. Quiet settling glass-light specks falling gently around the figure's base (real downward gravity).
  if (dustN > 0) {
    const dustSize: readonly [number, number] = soft ? [0.052, 0.088] : [0.050, 0.080];
    const dustSizeOver = pix
      ? keys([0, 0.4], [0.22, 1], [0.72, 0.7], [1, 0])
      : keys([0, 0.45], [0.22, 1], [0.76, 0.68], [1, 0]);
    fx.sprites({
      name: 'settleDust',
      at: Math.max(0.28, lockAt * 0.55),
      sprite: 'spark',
      count: Math.max(2, Math.round(dustN * k)),
      emit: 0.72,
      life: [0.46, 0.84],
      from: { shape: 'line', from: [-0.36 * figW * halfH, 0.42 * halfH], to: [0.36 * figW * halfH, 0.42 * halfH] },
      spread: 1.4,
      speed: [0.12, 0.34],
      gravity: calm ? 0.42 : 0.95,
      drag: 1.4,
      size: dustSize,
      sizeOver: dustSizeOver,
      aspect: [1.1, 1.5],
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      color: ['accent', 'secondary', 'core'],
      glow: soft ? 0.72 : 0.12,
    });
  }

  fx.light({
    name: 'glassBody',
    at: 0.08,
    dur: DUR - 0.22,
    color: 'primary',
    intensity: (u) => (0.38 + 0.42 * Math.min(1.5, lineGlow) * (0.55 + 0.45 * traceProg(u))) * bump(0.55)(u),
    radius: figH * 1.4 + 0.8,
  });

  // Gentle tactile crown-lock settle feel + serene harmonic audio cues.
  fx.feel({ at: lockAt, shake: 0.025, zoom: 0.018 });
  fx.sound('sweep', { at: 0.06, volume: 0.26, pitch: 1.05 });
  fx.sound('sparkle', { at: lockAt, volume: 0.34, pitch: 1.18 });
  fx.sound('whoosh', { at: DUR - 0.52, volume: 0.20, pitch: 0.84 });
}

export default defineEffect({
  id: 'light.body-scan-outline-ripple',
  title: 'Body Scan Outline Ripple',
  category: 'light',
  kind: 'trace',
  objects: ['glassBody'],
  source: 'body-scan-outline-ripple/glass-figure-outline-trace',
  use: 'A thin silver line starts at the crown of an abstract standing glass figure, traces smoothly around its silhouette and softens into a steady outline with a gentle ripple.',
  find: {
    en: ['body scan', 'outline trace', 'glass figure', 'standing silhouette', 'silver line', 'outline ripple', 'contour trace', 'figure glow', 'crown trace'],
    zh: ['轮廓扫描', '玻璃人影', '银线描边', '人影波纹', '全身轮廓光', '立像光环'],
  },
  events: ['ui.select', 'spawn'],
  timing: 'once',
  duration: DUR,
  attack: 0.24,
  extent: 1.65,
  // At figureHeight 2.45 (halfH 1.37), figureWidth 1.32, rippleReach 1.75 (rippleQuadH ~1.97), all layers stay within 2.55 units.
  extentMax: 2.65,
  elemental: true,
  params: {
    strokeWidth: { default: 1.0, min: 0.45, max: 1.85, about: 'Thickness of the silver trace line and steady outline holding the figure.' },
    traceSpeed: { default: 1.0, min: 0.55, max: 1.75, about: 'How briskly the line travels from the crown around the figure back to its start.' },
    lineGlow: { default: 1.0, min: 0.30, max: 1.80, about: 'Luminous intensity and soft halo of the traced outline and crown lock star.' },
    figureHeight: { default: 1.85, min: 1.25, max: 2.45, about: 'Standing height of the abstract glass figure in units.' },
    figureWidth: { default: 1.0, min: 0.72, max: 1.32, about: 'Relative breadth of the standing silhouette shoulders and base.' },
    rippleReach: { default: 1.0, min: 0.35, max: 1.75, about: 'How far the calm outline echo ripple expands once the trace closes at the crown.' },
    moteCount: { default: 14, min: 0, max: 30, about: 'Fine rising light motes drifting upward off the traced edge; 0 for none.' },
    dustCount: { default: 10, min: 0, max: 24, about: 'Quiet settling glass glints falling gently around the base; 0 for none.' },
  },
  variants: {
    submergedTrace: {
      about: 'A thin turquoise outline traces a submerged figure, then fades into a blue ripple as flecks rise.',
      colors: ['#39e7df', '#063960', '#128fcd'],
      speed: 0.74,
      params: { strokeWidth: 0.96, traceSpeed: 1.18, lineGlow: 0.78, rippleReach: 1.45, moteCount: 22, dustCount: 0 },
      parts: { floorGlow: { off: true }, glassBody: { off: true }, traceTip: { size: 0.55 } },
    },
    silverGlass: {
      about: 'Cool frosted silver-ice line tracing a calm slate-blue standing glass silhouette.',
      colors: ['#d8e6f5', '#4b6587', '#7ac7ff'],
      params: { strokeWidth: 0.85, lineGlow: 1.25 },
    },
    amberLantern: {
      about: 'Warm golden-amber contour sweeping briskly around a deep bronze standing form with a wide echo.',
      colors: ['#ffc857', '#8c4a1c', '#ff7b47'],
      params: { traceSpeed: 1.5, strokeWidth: 1.4, rippleReach: 1.45 },
    },
    jadeScan: {
      about: 'Crisp celadon-jade scan outline with a broad concentric ripple and abundant rising light motes.',
      colors: ['#3ef0a8', '#1a6b54', '#82e8ff'],
      params: { rippleReach: 1.65, moteCount: 26, figureHeight: 2.15 },
    },
    inkEtch: {
      about: 'Bold calligraphic indigo contour with restrained glow and clean dust-free stillness.',
      colors: ['#4a63a8', '#253159', '#9ab4e8'],
      params: { strokeWidth: 1.7, lineGlow: 0.45, dustCount: 0 },
    },
    prismTall: {
      about: 'Tall slender violet glass figure traced slowly with radiant rim light and high crown bloom.',
      colors: ['#d66bff', '#5c2685', '#ff6ba9'],
      params: { figureHeight: 2.35, figureWidth: 0.78, traceSpeed: 0.65, lineGlow: 1.65 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
