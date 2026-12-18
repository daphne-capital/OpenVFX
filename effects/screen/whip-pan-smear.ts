import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { panFrame, whipSmear, whipWarp } from '../../shapes/screen-whip-pan-smear.ts';

type Params =
  | 'kickSpeed'
  | 'barLength'
  | 'dragEase'
  | 'streakCount'
  | 'smearWidth'
  | 'bandHeight'
  | 'skew'
  | 'peelSparks';

/** Duration of the tripod pan-bar whip kick and fluid-head settle, in seconds. */
const DURATION = 0.62;

/** Clamp a number to [lo, hi]. */
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/**
 * Velocity profile of the whip-pan kick: snaps rapidly to peak speed on the pan-bar nudge,
 * then decays smoothly as the fluid head drag takes hold (`dragEase`).
 */
function kickVelocity(kick: number, drag: number): (u: number) => number {
  const peakAt = clamp(0.24 / Math.sqrt(kick), 0.14, 0.34);
  const power = 1.05 + 1.15 / Math.max(0.35, drag);
  return (u) => {
    if (u <= peakAt) return ease.outCubic(clamp01(u / peakAt));
    const tail = clamp01((u - peakAt) / Math.max(0.15, 0.86 - peakAt));
    return Math.pow(1 - tail, power);
  };
}

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the scene warp, camera punch and aggressive streak scroll are replaced by a gentle
 * directional slide cue that stays clear and readable while keeping all sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const kick = fx.p.kickSpeed;
  const barLen = fx.p.barLength;
  const drag = fx.p.dragEase;
  const count = Math.round(fx.p.streakCount);
  const sWidth = fx.p.smearWidth;
  const bHeight = fx.p.bandHeight;
  const skew = calm ? fx.p.skew * 0.35 : fx.p.skew;
  const sparkN = fx.p.peelSparks;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Single-part recolour helper so recolouring any one part paints it in its own primary/secondary hues.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const vel = kickVelocity(kick, drag);

  // Synced opening/closing envelope: smear bands and brackets build together and settle cleanly by u = 0.85.
  const openEnv = (u: number): number => {
    if (u >= 0.86) return 0;
    const rampIn = clamp01(u / 0.09);
    const v = vel(u);
    return clamp01(Math.min(1, rampIn * 1.15) * (0.28 + 0.82 * v));
  };
  const flatCutAlpha = keys([0, 1], [0.83, 1], [0.87, 0]);
  const softAlpha = keys([0, 0.3], [0.09, 0.94], [0.6, 0.78], [0.87, 0]);

  const quadW = sWidth * 1.12 * k;
  const quadH = (1.2 + 0.44 * bHeight) * k;

  // ---- 1. Horizontal chromatic motion-smear bands tearing across the picture.
  const scrollRate = (calm ? 0.35 : 1.95) * kick * (0.7 + 0.3 * barLen);
  fx.shape(whipSmear, {
    name: 'smearBands',
    dur: DURATION,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('smearBands') ? 'primary' : 'accent',
    glow: soft ? 0.84 : 0.1,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      scroll: (u) => ease.outCubic(u) * scrollRate,
      stretch: (u) => (0.58 + 0.84 * vel(u)) * (0.72 + 0.28 * kick),
      count,
      thick: bHeight * (pix ? 1.15 : 1),
      skew,
      open: openEnv,
    },
  });

  // Where the host hands over its scene picture, shear and smear the frame horizontally in sync with the bands.
  if (!calm) {
    fx.post(whipWarp, {
      name: 'smearBands',
      anchored: true,
      dur: DURATION * 0.86,
      alpha: keys([0, 0], [0.15, 1], [0.58, 0.7], [1, 0]),
      fallback: 'none',
      p: {
        strength: (u) => 0.062 * kick * vel(u * 0.86),
        skew,
      },
    });
  }

  // ---- 2. Sliding camera edge brackets & tripod pan-bar kick guide.
  const barSpanUv = clamp(0.48 + 0.17 * barLen, 0.46, 0.76);
  const frameQuadW = sWidth * (0.88 + 0.2 * barLen) * k;
  const frameQuadH = 1.54 * k;
  fx.shape(panFrame, {
    name: 'panBar',
    dur: DURATION,
    size: [frameQuadW, frameQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('panBar') ? 'primary' : 'accent',
    glow: soft ? 0.56 : 0.08,
    alpha: flat ? flatCutAlpha : keys([0, 0.4], [0.09, 0.92], [0.62, 0.76], [0.87, 0]),
    p: {
      shift: (u) => (calm ? 0.08 : 0.18) * barLen * (vel(u) - 0.15),
      span: barSpanUv,
      skew,
      open: keys([0, 0.45], [0.09, 1], [0.58, 0.9], [0.84, 0]),
    },
  });
  fx.light({
    name: 'panBar',
    dur: DURATION * 0.86,
    color: 'primary',
    intensity: (u) => 1.35 * vel(u * 0.86),
    radius: sWidth * 1.9,
  });

  // ---- 3. Thin optical light streaks peeling off the picture edges as the kick speed builds.
  const peelCount = 4;
  const peelY = [-0.92, -0.35, 0.35, 0.92];
  const peelPaint: readonly Role[] = own('edgePeel')
    ? ['primary', 'secondary']
    : soft
      ? ['core', 'accent', 'primary']
      : ['accent', 'primary'];
  for (let i = 0; i < peelCount; i += 1) {
    const py = (peelY[i] ?? 0) * (0.72 + 0.22 * bHeight) * k;
    const delay = i * 0.022;
    const dur = Math.max(0.26, DURATION * (0.78 - i * 0.03) * (0.8 + 0.2 * drag));
    const clampedDur = Math.min(dur, DURATION - delay - 0.04);
    const halfSpan = sWidth * (0.94 + 0.05 * (i % 2)) * k;
    const rW = (0.058 + 0.046 * bHeight) * k;
    fx.ribbon({
      name: 'edgePeel',
      at: delay,
      dur: clampedDur,
      segments: 18,
      head: ramp(0, 1, ease.outExpo),
      tail: keys([0, 0], [0.22, 0], [0.95, 1]),
      width: (u) => rW * keys([0, 0.82], [0.24, 1], [0.76, 0.45], [0.92, 0])(u),
      taper: (s) => Math.sin(Math.PI * s) ** 0.55,
      path: (s, u) => {
        const x = lerp(-halfSpan, halfSpan, s) + py * skew * 0.35;
        const arch = (calm ? 0 : 0.14 * (1 - u)) * Math.sin(Math.PI * s) * (i % 2 === 0 ? 1 : -1);
        return [x, py + arch];
      },
      color: peelPaint,
      alpha: keys([0, 0.95], [0.88, 0.95], [0.94, 0]),
      glow: soft ? 0.95 : 0.15,
    });
  }

  // ---- 4. Thin peeling edge sparks & glints whipping horizontally across, then falling away under real gravity.
  if (sparkN >= 1) {
    const speedMul = (calm ? 0.48 : 1) * kick * (0.78 + 0.22 * barLen);
    const sparkPaint: readonly Role[] = own('peelSparks')
      ? ['primary', 'secondary']
      : soft
        ? ['core', 'accent', 'secondary']
        : ['accent', 'secondary'];
    fx.sprites({
      name: 'peelSparks',
      sprite: 'spark',
      at: 0.02,
      count: Math.round(sparkN * 0.72) * fx.intensity,
      emit: 0.12,
      life: [0.22, 0.38],
      from: { shape: 'line', from: [-sWidth * 0.86 * k, -1.08 * k], to: [-sWidth * 0.86 * k, 1.08 * k] },
      dir: 0,
      spread: 0.22,
      speed: [5.6 * speedMul, 10.2 * speedMul],
      drag: 2.1 + 1.4 * drag,
      gravity: calm ? 1.8 : 4.2,
      size: pix ? [0.055, 0.085] : [0.055, 0.095],
      aspect: pix ? [2.2, 3.4] : soft ? [3.8, 6.8] : [2.4, 4.0],
      sizeOver: flat ? keys([0, 0.7], [0.16, 1], [0.72, 0.7], [0.94, 0]) : fall(0.28),
      alphaOver: flat ? undefined : fall(0.42),
      color: sparkPaint,
      glow: 1,
    });
    fx.sprites({
      name: 'peelSparks',
      sprite: 'flare',
      at: 0.04,
      count: Math.max(2, Math.round(sparkN * 0.28)) * fx.intensity,
      emit: 0.14,
      life: [0.2, 0.36],
      from: { shape: 'box', w: sWidth * 1.2 * k, h: 1.55 * k },
      dir: 0,
      spread: 0.32,
      speed: [2.4 * speedMul, 4.8 * speedMul],
      drag: 2.4 + 1.2 * drag,
      gravity: calm ? 1.5 : 3.5,
      size: pix ? [0.06, 0.095] : [0.075, 0.125],
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.7, 0.7], [0.94, 0]) : bump(0.25),
      alphaOver: flat ? undefined : fade(0.1, 0.4),
      color: own('peelSparks') ? ['primary', 'secondary'] : ['core', 'accent'],
      glow: 0.95,
    });
  }

  // ---- Feel & audio
  if (!calm) {
    fx.feel({ shake: 0.15, zoom: 0.035 });
  }
  fx.sound('whoosh', { at: 0, pitch: 0.95 + 0.25 * kick, volume: 0.85 });
  fx.sound('sweep', { at: 0.05, pitch: 1.15, volume: 0.55 });
  fx.sound('pop', { at: clamp(0.32 / Math.sqrt(kick), 0.18, 0.42) * DURATION, pitch: 0.85, volume: 0.4 });
}

export default defineEffect({
  id: 'screen.whip-pan-smear',
  title: 'Whip Pan Smear',
  category: 'screen',
  kind: 'transition',
  objects: [],
  use: 'A hard horizontal camera whip pan: play it across the view on a fast dash, snap cut or sudden turn.',
  find: {
    en: ['whip pan', 'camera smear', 'speed lines', 'motion blur', 'pan bar', 'tripod kick', 'horizontal streak', 'screen whip'],
    zh: ['甩镜模糊', '横向拖影', '速度线', '镜头甩动', '云台甩镜', '动态涂抹'],
  },
  events: ['dash', 'teleport.out', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  attack: 0.07,
  extent: 2.65,
  // At smearWidth 3.3, barLength 1.75, kickSpeed 1.8 and bandHeight 1.8 the frame brackets and sparks reach ~4.8 units.
  extentMax: 5.1,
  elemental: true,
  needs: ['scene-image'],
  source: 'whip-pan-smear/tripod-pan-bar-kick',
  params: {
    kickSpeed: {
      default: 1.0, min: 0.45, max: 1.8,
      about: 'How violently the tripod pan bar is kicked, scaling smear stretch, streak speed and warp punch.',
    },
    barLength: {
      default: 1.0, min: 0.5, max: 1.75,
      about: 'Effective lever length of the tripod pan bar, scaling the sliding frame throw and bracket span.',
    },
    dragEase: {
      default: 1.0, min: 0.35, max: 1.85,
      about: 'Fluid-head drag damping: 0.35 snaps to a crisp stop, 1.85 glides into a long silky settle.',
    },
    streakCount: {
      default: 8, min: 4, max: 14,
      about: 'Number of horizontal light-smear bands tearing across the picture; rounded to a whole number.',
    },
    smearWidth: {
      default: 2.3, min: 1.35, max: 3.3,
      about: 'Horizontal half-span of the whip-pan smear field in units.',
    },
    bandHeight: {
      default: 1.0, min: 0.45, max: 1.8,
      about: 'Thickness of the smeared light bands and peeling optical ribbons.',
    },
    skew: {
      default: 0.14, min: -0.35, max: 0.35,
      about: 'Rolling-shutter slant angle in radians leaning the smear edges during the whip.',
    },
    peelSparks: {
      default: 18, min: 0, max: 40,
      about: 'Thin light streaks and lens glints peeling off the picture edge as the kick builds; 0 for none.',
    },
  },
  variants: {
    snapCut: {
      about: 'An ultra-fast whip-cut between scenes: blinding white-cyan horizontal streaks, sharp drag stop and heavy camera punch.',
      colors: ['#e8fbff', '#2e86de', '#00f5d4', '#ffffff'],
      speed: 1.35,
      params: { kickSpeed: 1.7, dragEase: 0.4, streakCount: 12, bandHeight: 1.4, peelSparks: 28 },
      zoom: 1.5,
    },
    neonCity: {
      about: 'A night-street neon whip pan: vivid magenta, violet and gold shop-sign light bands dragging across a wide frame.',
      colors: ['#ff3cac', '#5f27cd', '#ffd32a', '#fff6e0'],
      params: { smearWidth: 2.9, streakCount: 11, bandHeight: 1.35, dragEase: 1.45, peelSparks: 32 },
    },
    fluidGlide: {
      about: 'A silky fluid-head studio pan: slow, graceful emerald-and-silver smear ribbons with gentle drag and no edge brackets.',
      colors: ['#55efc4', '#0984e3', '#a29bfe', '#ffffff'],
      speed: 0.72,
      params: { kickSpeed: 0.65, dragEase: 1.8, bandHeight: 0.8, peelSparks: 10 },
      parts: { panBar: { off: true } },
    },
    monoStripWipe: {
      about: 'Broad horizontal strips of gray, silver and white sweep across the screen in a monochrome wipe.',
      colors: ['#ffffff', '#646464', '#bcbcbc', '#ffffff'],
      speed: 0.85,
      scale: 1.85,
      intensity: 1.15,
      glow: 0,
      params: { kickSpeed: 1.55, barLength: 0.5, dragEase: 1.8, streakCount: 7, smearWidth: 2.2, bandHeight: 1.8, skew: 0, peelSparks: 0 },
      parts: { panBar: { off: true }, edgePeel: { off: true } },
    },
    shrinkingLight: {
      about: 'Horizontal blurs of pale blue light stretch out briefly, then shrink and fade.',
      colors: ['#d5f6ff', '#68bcff', '#f4ffff', '#ffffff'],
      speed: 0.72,
      intensity: 0.94,
      glow: 1.85,
      params: { kickSpeed: 0.9, barLength: 0.5, dragEase: 1.85, streakCount: 4, smearWidth: 2.4, bandHeight: 0.61, skew: 0, peelSparks: 0 },
      parts: { panBar: { off: true }, edgePeel: { off: true } },
    },
    retroAction: {
      about: 'A punchy action-film snap pan: fiery amber-red slanted smear bands with strong rolling-shutter skew.',
      colors: ['#ff9f1a', '#c23616', '#fff200', '#fffbe6'],
      params: { kickSpeed: 1.45, skew: 0.32, barLength: 1.35, streakCount: 7, bandHeight: 1.55 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
