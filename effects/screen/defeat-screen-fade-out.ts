import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { centreTint, drainTide, drainWash } from '../../shapes/screen-defeat-screen-fade-out.ts';

type Param =
  | 'drainSpeed'
  | 'residualTint'
  | 'edgeHold'
  | 'washDepth'
  | 'soakBleed'
  | 'tideWidth'
  | 'motes';

const DURATION = 1.6;
const EXTENT = 4;
const UNITS = EXTENT * 1.08;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const drainSpeed = fx.p.drainSpeed;
  const residual = fx.p.residualTint;
  const hold = fx.p.edgeHold;
  const depth = fx.p.washDepth;
  const bleed = fx.p.soakBleed;
  const tideW = fx.p.tideWidth;
  const moteCount = fx.p.motes;

  const px = fx.look.theme.pixel;
  const pix = px > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  // Graceful 3-act pacing: unhurried inward soak -> calm settled hold -> soft exhale to 0 before DURATION ends.
  const drainEnd = Math.min(0.58, Math.max(0.24, 0.48 / Math.sqrt(drainSpeed)));
  const holdEnd = Math.min(0.82, drainEnd + hold);

  // ---- 1. Wash: wet-print colour drain soaking inward from the edges, settling across the frame, then exhaling away.
  const whole = fx.recoloured('wash') ? 1 : 0;
  const washProgress = (u: number): number => {
    if (calm) return 1;
    if (u <= drainEnd) return ease.outCubic(u / drainEnd);
    return 1;
  };
  const washAlpha = (u: number): number => {
    if (calm) {
      if (u <= drainEnd) return ease.smooth(u / drainEnd);
      if (u <= holdEnd) return 1;
      return Math.max(0, 1 - ease.in((u - holdEnd) / Math.max(0.08, 0.96 - holdEnd)));
    }
    if (u <= 0.04) return u / 0.04;
    if (u <= holdEnd) return 1;
    return Math.max(0, 1 - ease.in((u - holdEnd) / Math.max(0.08, 0.96 - holdEnd)));
  };

  fx.post(drainWash, {
    name: 'wash',
    anchored: true,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: washAlpha,
    p: {
      progress: washProgress,
      bleed: calm ? bleed * 0.45 : bleed,
      depth: depth * (0.88 + 0.12 * Math.min(1.5, fx.intensity)),
      whole,
      px,
      grain: calm ? 0.04 : 0.09,
    },
  });

  // ---- 2. Tide: the feathery watercolor soak frontier sweeping inward from the frame edges as saturation drains.
  if (!calm) {
    const tideDur = Math.min(DURATION * 0.85, DURATION * (drainEnd + 0.08));
    fx.post(drainTide, {
      name: 'tide',
      anchored: true,
      dur: tideDur,
      color: 'primary',
      color2: own('tide') ? 'secondary' : 'accent',
      color3: 'secondary',
      alpha: keys([0, 0], [0.1, 0.92], [0.76, 0.82], [1, 0]),
      p: {
        progress: (u) => ease.outCubic(u),
        bleed,
        width: 0.054 * tideW * fx.look.chunk,
        units: UNITS,
        px,
      },
    });
  }

  // ---- 3. Hearth: the faint warm tint that lingers in the centre after the grey has settled over the whole frame.
  if (residual > 0) {
    const hearthAt = calm ? 0.14 * DURATION : Math.max(0.1, (drainEnd * 0.68) * DURATION);
    const hearthDur = Math.max(0.4, DURATION * 0.95 - hearthAt);
    const rFactor = 0.58 + 0.42 * residual;
    const hColor: Role = own('hearth') ? 'primary' : 'accent';
    const hCore: Role = own('hearth') ? 'primary' : 'core';

    fx.post(centreTint, {
      name: 'hearth',
      anchored: true,
      at: hearthAt,
      dur: hearthDur,
      color: hColor,
      color2: hCore,
      color3: own('hearth') ? 'secondary' : 'primary',
      alpha: keys([0, 0], [0.22, 1], [0.7, 0.94], [0.96, 0]),
      p: {
        radius: keys([0, 0.52 * rFactor], [0.35, 0.80 * rFactor], [0.78, 0.72 * rFactor], [1, 0.44 * rFactor]),
        strength: Math.min(0.84, 0.52 * (0.45 + 0.55 * residual)),
        units: UNITS,
        px,
      },
    });
  }

  // ---- 4. Motes: quiet pigment dust drifting gently downward across the courtyard as colour fades.
  if (moteCount > 0) {
    const moteColor: readonly Role[] = own('motes') ? ['primary', 'secondary'] : ['core', 'accent', 'secondary'];
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.08,
      emit: Math.min(0.84, DURATION * holdEnd * 0.72),
      count: Math.max(2, Math.round(moteCount * fx.intensity)),
      life: [0.46, 0.70],
      from: { shape: 'box', w: 5.8, h: 4.8 },
      dir: -Math.PI / 2,
      spread: 1.4,
      speed: calm ? [0.15, 0.4] : [0.3, 0.85],
      drag: 1.4,
      gravity: calm ? 0.35 : 0.85,
      wobble: { amp: calm ? 0.04 : 0.14, freq: 1.2 },
      size: [0.08, 0.145],
      sizeOver: pix ? keys([0, 0.4], [0.22, 1], [0.74, 0.78], [1, 0]) : keys([0, 0.3], [0.22, 1], [0.76, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.18, 0.36),
      rot: [0, TAU],
      color: moteColor,
      glow: 0.7,
    });
  }

  // Soft hush sound as colour drains and settles; no camera shake on a calm defeat fade.
  fx.sound('sweep', { at: 0, volume: 0.55, pitch: 0.72 });
  fx.sound('whoosh', { at: DURATION * drainEnd * 0.85, volume: 0.35, pitch: 0.62 });
}

export default defineEffect({
  id: 'screen.defeat-screen-fade-out',
  title: 'Defeat Screen Fade Out',
  category: 'screen',
  kind: 'wash',
  objects: [],
  use: 'A gentle full-screen fade for a failed attempt or defeat: colour soaks inward from the edges like a wet print while a faint warm tint lingers in the centre. Play it centred on the screen or character.',
  find: {
    en: [
      'defeat', 'game over', 'fade out', 'greyscale', 'desaturate', 'vignette', 'drain',
      'screen fade', 'wet print', 'fail screen', 'retry', 'hush',
    ],
    zh: ['失败', '战败', '褪色', '去饱和', '黑屏', '淡出', '暗角', '全屏特效', '游戏结束'],
  },
  events: ['game.over', 'player.death'],
  timing: 'once',
  duration: DURATION,
  extent: EXTENT,
  elemental: true,
  source: 'defeat-screen-fade-out/greyscale-drain-courtyard',
  params: {
    drainSpeed: { default: 1, min: 0.45, max: 2, about: 'How briskly the colour drains inward from the edges toward the centre.' },
    residualTint: { default: 1, min: 0, max: 2, about: 'Warmth and size of the faint tint lingering in the centre after the grey settles; 0 for none.' },
    edgeHold: { default: 0.24, min: 0.08, max: 0.48, about: 'Share of the duration the settled grey veil holds across the frame before softly clearing.' },
    washDepth: { default: 0.82, min: 0.35, max: 1, about: 'How deeply the greyscale wash veils the courtyard frame at its peak.' },
    soakBleed: { default: 1, min: 0.15, max: 2.2, about: 'Organic wet-print irregularity and feathering along the inward-soaking colour edge.' },
    tideWidth: { default: 1, min: 0.4, max: 2.2, about: 'Thickness of the wet-paper soak ring sweeping inward from the frame edges.' },
    motes: { default: 18, min: 0, max: 48, about: 'Quiet pigment dust motes drifting downward as the colour drains; 0 for none.' },
  },
  variants: {
    sepiaPrint: {
      about: 'An aged wet-print photograph: warm sepia-slate wash settling slowly with a broad, lingering amber glow in the centre.',
      colors: ['#5c4f42', '#26201a', '#e8b068', '#fff0d4'],
      speed: 0.8,
      params: { residualTint: 1.75, soakBleed: 1.6, edgeHold: 0.38, motes: 26 },
    },
    coldSlate: {
      about: 'A bleak winter hush: brisk iron-blue drain with crisp tide edges and no lingering centre warmth.',
      colors: ['#4f6278', '#1b2430', '#a6c2db', '#e2eef8'],
      params: { drainSpeed: 1.65, residualTint: 0, soakBleed: 0.35, tideWidth: 1.5, motes: 12 },
    },
    crimsonHush: {
      about: 'A solemn defeat veil: deep charcoal-crimson edges closing tightly around a soft rose-gold centre glow.',
      colors: ['#6e2c3a', '#1f0c12', '#f0786c', '#ffdcd4'],
      params: { washDepth: 0.96, residualTint: 1.35, edgeHold: 0.34, tideWidth: 1.8, motes: 28 },
    },
    quickEbb: {
      about: 'A brisk, subtle fade for rapid retries: fast colour drain with a brief hold and light pigment mist.',
      speed: 1.55,
      params: { drainSpeed: 1.8, edgeHold: 0.12, washDepth: 0.62, residualTint: 0.7, motes: 8 },
    },
    inkWash: {
      about: 'A sumi-ink wash soaking across damp paper: heavy organic bleed, deep violet-charcoal edges and no drifting motes.',
      colors: ['#4b445e', '#171421', '#b8a9d9', '#eee8ff'],
      params: { soakBleed: 2.1, washDepth: 0.95, tideWidth: 1.6, residualTint: 0.85, motes: 0 },
    },
    warmBoardGlow: {
      about: 'A soft pool of golden light spreads over the game board and gently fades away.',
      colors: ['#f99a48', '#ffc472', '#ffca66', '#fff4cc'],
      speed: 0.65,
      intensity: 0.72,
      params: { drainSpeed: 2, residualTint: 2, motes: 0 },
      parts: { wash: { off: true }, tide: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
