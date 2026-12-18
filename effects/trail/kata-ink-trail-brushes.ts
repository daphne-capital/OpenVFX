import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { bowBrushTip, inkMatWash } from '../../shapes/trail-kata-ink-trail-brushes.ts';

type Params =
  | 'ribbonWidth'
  | 'bowDepth'
  | 'inkFade'
  | 'arcSpan'
  | 'bristleSplit'
  | 'matPool'
  | 'inkDrops'
  | 'paperDust';

const UP = Math.PI / 2;
const DURATION = 1.4;

/**
 * Evaluates a point along the ceremonial opening-bow sumi path (s in 0..1):
 * C2-smooth calligraphic S-curve from raised hands high-left down to a tangential floor glide along the mat,
 * with zero knee or crease at the mat landing.
 */
function bowPoint(s: number, span: number, depth: number, sway: number): Vec2 {
  const t = Math.max(0, Math.min(1, s));
  const x = -0.82 * span + 1.66 * span * (0.3 * t + 0.7 * ease.outCubic(t));
  // C2-smooth landing curve: f(0)=0, f'(0)=0, f(1)=1, f'(1)=0, f''(1)=0.
  const inv = 1 - t;
  const drop = 1 - inv * inv * inv * (1 + 3 * t);
  const y = 0.78 * depth - 1.46 * depth * drop + Math.sin(t * Math.PI) * sway;
  return [x, y];
}

/** Unit tangent angle and normal vector of the bow curve at parameter s. */
function bowFrame(s: number, span: number, depth: number, sway: number): { angle: number; nx: number; ny: number } {
  const eps = 0.015;
  const a = bowPoint(Math.max(0, s - eps), span, depth, sway);
  const b = bowPoint(Math.min(1, s + eps), span, depth, sway);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return { angle: Math.atan2(dy, dx), nx: -dy / len, ny: dx / len };
}

/** Shared builder for normal and calm (reduced-motion) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const span = fx.p.arcSpan * k;
  const depth = fx.p.bowDepth * k;
  const ribW = fx.p.ribbonWidth * k;
  const split = fx.p.bristleSplit;
  const poolScale = fx.p.matPool * k;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Total ribbon + drying time responds directly to inkFade while leaving a clean empty margin before DURATION.
  const ribbonDur = 0.62 + 0.66 * fx.p.inkFade;
  // Shared unroll window: the bow unrolls from hands to floor across unrollDur so the brush nib stays locked
  // directly onto the ribbon's leading tip at every instant.
  const unrollDur = Math.min(0.56, ribbonDur * 0.52);
  const unrollFrac = unrollDur / ribbonDur;
  const matAt = unrollDur * 0.52;
  const matDur = Math.max(0.42, ribbonDur - matAt);

  // Subtle seeded gesture flourish in the bow arc.
  const swayAmp = calm ? 0 : (0.04 + 0.06 * fx.rand.next()) * depth;

  // Shared unroll progress curve (0 -> 1 over unrollDur seconds).
  const headAtRibbonU = (u: number): number => {
    const p = Math.min(1, u / Math.max(unrollFrac, 0.05));
    return calm ? 0.1 + 0.9 * ease.outCubic(p) : 0.06 + 0.94 * ease.outCubic(p);
  };

  // ---- 1. Main sumi ink ribbon unrolling from the lowering hands onto the mat, thinning as it lands and drying cleanly.
  const mainBaseW = ribW * (flat ? Math.sqrt(chunk) : 1);
  const dryWidth = (u: number): number => {
    const enter = u < 0.12 ? ease.out(u / 0.12) : 1;
    const dry = u < 0.54 ? 1 : 1 - ease.in((u - 0.54) / 0.46);
    return mainBaseW * enter * Math.max(0, dry);
  };
  fx.ribbon({
    name: 'bowRibbon',
    dur: ribbonDur,
    segments: 30,
    head: headAtRibbonU,
    tail: keys([0, 0], [0.48, 0.04], [0.86, 0.54], [1, 0.99]),
    width: dryWidth,
    // Broad near the poised hands, tapering smoothly into a fine drying calligraphy hairline along the mat.
    taper: (s) => (0.3 + 0.82 * Math.sin(Math.min(1, s * 1.1) * Math.PI * 0.84)) * (1 - 0.66 * s * s),
    color: ['core', 'primary', 'secondary'],
    alpha: flat ? 1 : keys([0, 0.94], [0.6, 0.86], [1, 0]),
    glow: 0.74,
    path: (s, u) => {
      const settle = calm ? 0 : Math.sin(s * Math.PI * 2.4 - u * 5.2) * 0.03 * depth * (1 - u);
      return bowPoint(s, span, depth, swayAmp + settle);
    },
  });

  // ---- 2. Secondary split-bristle ink strands flanking the main bow stroke for expressive calligraphy & accent presence.
  const strandW = ribW * (0.32 + 0.3 * split) * (flat ? Math.sqrt(chunk) : 1);
  const strandGap = ribW * (0.42 + 0.6 * split);
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'bristleStrands',
      at: 0.015,
      dur: ribbonDur * 0.94,
      segments: 26,
      head: (u) => {
        const p = Math.min(1, u / Math.max(unrollFrac / 0.94, 0.05));
        return Math.min(0.98, 0.04 + 0.94 * ease.outCubic(p));
      },
      tail: keys([0, 0], [0.44, 0.08], [0.85, 0.58], [1, 0.98]),
      width: (u) => {
        const enter = u < 0.14 ? ease.out(u / 0.14) : 1;
        const dry = u < 0.5 ? 1 : 1 - ease.in((u - 0.5) / 0.5);
        return strandW * enter * Math.max(0, dry);
      },
      taper: (s) => Math.sin(s * Math.PI) * (1 - 0.42 * s),
      color: side > 0 ? ['accent', 'secondary', 'primary'] : ['core', 'accent', 'secondary'],
      alpha: flat ? 1 : keys([0, 0.88], [0.56, 0.8], [1, 0]),
      glow: 0.82,
      path: (s, u) => {
        const pt = bowPoint(s, span, depth, swayAmp);
        const fr = bowFrame(s, span, depth, swayAmp);
        const spread = strandGap * (0.38 + 0.62 * Math.sin(s * Math.PI)) * (1 - 0.3 * u);
        return [pt[0] + fr.nx * side * spread, pt[1] + fr.ny * side * spread];
      },
    });
  }

  // ---- 3. Calligraphic brush-tip nib locked onto the exact leading head of the unrolling bow ribbon.
  const brushDur = unrollDur * 1.22;
  const brushSize = (0.28 + 0.72 * ribW) * (flat ? Math.sqrt(chunk) : 1);
  const brushS = (u: number): number => {
    const t = u * brushDur;
    const p = Math.min(1, t / Math.max(unrollDur, 0.05));
    return calm ? 0.1 + 0.9 * ease.outCubic(p) : 0.06 + 0.94 * ease.outCubic(p);
  };
  fx.shape(bowBrushTip, {
    name: 'handBrush',
    dur: brushDur,
    pos: (u) => bowPoint(brushS(u), span, depth, swayAmp),
    rot: (u) => bowFrame(brushS(u), span, depth, swayAmp).angle,
    size: brushSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.9,
    alpha: flat ? 1 : keys([0, 0.88], [0.12, 1], [0.76, 0.88], [1, 0]),
    p: {
      scale: flat
        ? keys([0, 0.56], [0.16, 0.76], [0.72, 0.58], [0.92, 0.18], [1, 0])
        : keys([0, 0.56], [0.16, 0.76], [0.76, 0.54], [1, 0.1]),
      splay: keys([0, 0.38], [0.35, 0.54], [0.85, 0.3], [1, 0.14]),
      glow: 0.92,
    },
  });

  // ---- 4. Drying sumi wash and touch-down ink ring laid flat across the dojo mat where the ribbon unrolls.
  const matCenter = bowPoint(0.76, span, depth, 0);
  fx.shape(inkMatWash, {
    name: 'matWash',
    at: matAt,
    dur: matDur,
    space: 'ground',
    pos: [matCenter[0] * 0.72, matCenter[1] - 0.02],
    size: [1.18 * poolScale, 0.54 * poolScale],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.68,
    alpha: flat ? 1 : keys([0, 0.35], [0.16, 0.95], [0.62, 0.86], [1, 0]),
    p: {
      spread: flat
        ? keys([0, 0.18], [0.26, 0.68], [0.68, 0.64], [0.92, 0.18], [1, 0])
        : (u) => 0.18 + 0.5 * ease.outCubic(Math.min(1, u / 0.36)),
      thick: flat
        ? keys([0, 0.14], [0.24, 0.36], [0.66, 0.28], [0.92, 0.08], [1, 0])
        : keys([0, 0.18], [0.24, 0.36], [0.68, 0.26], [1, 0.1]),
      dry: flat ? keys([0, 1], [0.95, 1], [1, 0]) : keys([0, 0.42], [0.18, 1], [0.58, 0.86], [1, 0]),
      ring: flat
        ? keys([0, 0.12], [0.34, 0.48], [0.68, 0.52], [0.88, 0.22], [0.94, 0], [1, 0])
        : ramp(0.1, 0.6, ease.outCubic),
    },
  });

  // ---- 5. Sumi ink droplets flicked off the sweeping brush ribbon, arcing downward under real gravity.
  const dropStart = bowPoint(0.18, span, depth, 0);
  const dropEnd = bowPoint(0.76, span, depth, 0);
  const dropSpeed = calm ? ([0.45, 0.95] as const) : ([1.1, 2.6] as const);
  fx.sprites({
    name: 'inkDrops',
    at: 0.04,
    sprite: 'spark',
    count: fx.p.inkDrops * fx.intensity,
    emit: Math.min(0.34, unrollDur * 0.75),
    life: [0.28, 0.52],
    from: { shape: 'line', from: dropStart, to: dropEnd },
    dir: -0.35,
    spread: 1.55,
    speed: dropSpeed,
    drag: 2.0,
    gravity: 9.8,
    size: [0.065, 0.105],
    aspect: [1.5, 2.5],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.75], [0.18, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.65], [0.18, 1], [0.76, 0.72], [1, 0]),
    alphaOver: pix ? undefined : fade(0.06, 0.3),
    color: ['core', 'primary', 'secondary'],
    glow: 0.8,
  });

  // ---- 6. Fine xuan-paper dust motes lifted where the ribbon meets the mat, drifting gently upward (negative gravity).
  // Kept shorter than matDur so no stray dust pixels linger alone after the drying line vanishes.
  const dustMaxLife = Math.min(0.66, Math.max(0.32, matDur - 0.18));
  const dustMinLife = Math.min(0.32, dustMaxLife * 0.55);
  fx.sprites({
    name: 'paperDust',
    at: matAt + 0.02,
    sprite: 'mote',
    count: fx.p.paperDust * fx.intensity,
    emit: 0.14,
    life: [dustMinLife, dustMaxLife],
    from: { shape: 'box', w: 1.55 * poolScale, h: 0.34, at: [matCenter[0] * 0.72, matCenter[1]] },
    dir: UP,
    spread: 2.2,
    speed: calm ? [0.2, 0.48] : [0.48, 1.15],
    drag: 1.5,
    gravity: -1.45,
    size: [0.07, 0.115],
    sizeOver: pix ? keys([0, 0.55], [0.18, 1], [0.74, 0.75], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.72], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.4),
    wobble: calm ? undefined : { amp: 0.14, freq: 1.3 },
    color: ['accent', 'secondary', 'core'],
    glow: 0.88,
  });

  // ---- 7. Subtle ceremonial light, quiet focus feel and soft brush-sweep audio.
  fx.light({
    name: 'light',
    dur: ribbonDur,
    pos: [matCenter[0] * 0.4, matCenter[1] * 0.3],
    color: 'primary',
    intensity: (u) => 0.88 * (u < 0.16 ? ease.out(u / 0.16) : 1 - ease.out((u - 0.16) / 0.84)),
    radius: (span + depth) * 1.15,
  });

  fx.feel({ zoom: 0.018 });
  fx.sound('whoosh', { volume: 0.46, pitch: 0.84 });
  fx.sound('sweep', { at: matAt, volume: 0.42, pitch: 1.06 });
}

export default defineEffect({
  id: 'trail.kata-ink-trail-brushes',
  title: 'Kata Ink Trail Brushes',
  category: 'trail',
  kind: 'trace',
  objects: ['handBrush', 'bristleStrands'],
  source: 'kata-ink-trail-brushes/sumi-trail-opening-bow',
  use: 'A performer lowers into an opening kata bow and unrolls a calligraphic ribbon of ink from the hands down onto the mat, where it thins and dries. Place it centred on the bowing figure.',
  find: {
    en: ['kata bow', 'ink trail', 'sumi brush', 'calligraphy ribbon', 'martial bow', 'ink brushstroke', 'dojo opening', 'brush trail'],
    zh: ['型礼墨迹', '水墨飘带', '行礼笔迹', '武道墨痕', '毛笔拖尾', '开场行礼'],
  },
  events: ['level.start', 'attack.melee', 'ui.ready', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  extentMax: 3.35,
  elemental: true,
  params: {
    ribbonWidth: { default: 0.25, min: 0.11, max: 0.44, about: 'Peak width in units of the main calligraphic ink ribbon as it unrolls from the hands.' },
    bowDepth: { default: 1.15, min: 0.72, max: 1.65, about: 'Vertical drop in units from the raised hands down to the dojo mat during the bow.' },
    inkFade: { default: 0.72, min: 0.35, max: 1.0, about: 'How long the dried ink line lingers in the air and on the mat before fading away.' },
    arcSpan: { default: 1.25, min: 0.78, max: 1.85, about: 'Horizontal reach in units as the ink ribbon sweeps forward across the floor.' },
    bristleSplit: { default: 0.68, min: 0.18, max: 1.35, about: 'Separation and fullness of the secondary split-bristle ink strands flanking the main ribbon.' },
    matPool: { default: 1.0, min: 0.55, max: 1.65, about: 'Scale of the calligraphic ink wash and touch-down ripple spreading across the dojo mat.' },
    inkDrops: { default: 16, min: 0, max: 36, about: 'Ink droplets flicked off the sweeping bow ribbon toward the floor; 0 for none.' },
    paperDust: { default: 14, min: 0, max: 32, about: 'Fine rice-paper dust motes lifted where the ribbon meets the mat; 0 for none.' },
  },
  variants: {
    vermilionSeal: {
      about: 'A ceremonial vermilion-and-gold bow: broad sweeping brush ribbons with a generous mat wash and falling ink droplets.',
      colors: ['#e6392e', '#8c1414', '#ffd166', '#fff2d6'],
      params: { ribbonWidth: 0.35, arcSpan: 1.6, matPool: 1.4, inkDrops: 28, paperDust: 22 },
    },
    hairlineCalligraphy: {
      about: 'A minimalist fine-brush bow: a crisp slender silver-indigo stroke that dries quickly with tight bristles and no ink droplets.',
      colors: ['#68a4ff', '#2b4780', '#d4e8ff'],
      params: { ribbonWidth: 0.12, bowDepth: 0.9, inkFade: 0.42, bristleSplit: 0.25, inkDrops: 0, paperDust: 10 },
      parts: { inkDrops: { off: true } },
      speed: 1.2,
    },
    jadeScroll: {
      about: 'A slow, deep ceremonial bow in celadon jade and warm gold with wide split bristles and a lingering mat wash.',
      colors: ['#3fd6a4', '#166b5c', '#f2e07c', '#ebfff8'],
      params: { bowDepth: 1.55, inkFade: 1.0, bristleSplit: 1.25, matPool: 1.5, paperDust: 28 },
      speed: 0.8,
    },
    goldBrushDust: {
      about: 'A golden brush trail tapers into fine strands as flecks of gold dust lift from the stroke.',
      colors: ['#f4b323', '#b5690b', '#ffdc59', '#fff1aa'],
      params: { ribbonWidth: 0.36, bowDepth: 0.92, arcSpan: 1.6, bristleSplit: 0.34, inkFade: 0.9, matPool: 1.35, inkDrops: 18, paperDust: 32 },
      parts: { matWash: { off: true }, inkDrops: { size: 0.48 }, paperDust: { size: 0.76 } },
      density: 1.5,
      glow: 0.55,
    },
    sumiWash: {
      about: 'A bold deep-indigo ink wash bow: wide calligraphic ribbons and a broad mat stroke with no floating paper dust.',
      colors: ['#5f6be8', '#232459', '#b8c4ff', '#eef2ff'],
      params: { ribbonWidth: 0.4, bowDepth: 1.4, arcSpan: 1.6, matPool: 1.35, inkDrops: 24, paperDust: 0 },
      parts: { paperDust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
