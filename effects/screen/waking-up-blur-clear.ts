import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { eyelidCurtain, eyelidRim, wakingVeil } from '../../shapes/screen-waking-up-blur-clear.ts';

type Param =
  | 'lidSpeed'
  | 'lashSoftness'
  | 'rimDarkness'
  | 'crescentArch'
  | 'rimWidth'
  | 'blurHaze'
  | 'blinkFlutter';

/** Duration of the waking-up eyelid lift in seconds. */
const DURATION = 1.12;
/** Reference extent for screen-space rim scaling (matches transition.iris framing convention). */
const EXTENT = 4;
const UNITS = EXTENT * 1.08;

/**
 * Eyelid aperture over normalised time u in 0..1:
 * 1.0 is fully clear; 0.0 is shut tight. Starts clear at u = 0, closes smoothly from top and bottom,
 * briefly rests in a sleepy blink, optionally hesitates in a drowsy flutter, then lifts open in a slow crescent
 * and finishes 100% clear before u = 1.
 */
function makeAperture(lidSpeed: number, flutter: number, calm: boolean): (u: number) => number {
  const closeEnd = Math.max(0.13, Math.min(0.24, 0.18 / Math.sqrt(lidSpeed)));
  const holdEnd = closeEnd + Math.max(0.04, Math.min(0.09, 0.06 / Math.sqrt(lidSpeed)));
  const clearAt = Math.min(0.96, holdEnd + Math.max(0.54, Math.min(0.72, 0.7 / Math.pow(lidSpeed, 0.18))));

  return (u: number): number => {
    if (u <= 0) return 1;
    if (u < closeEnd) {
      return 1 - ease.inOut(u / closeEnd);
    }
    if (u < holdEnd) {
      return 0;
    }
    if (u >= clearAt) {
      return 1;
    }
    const x = (u - holdEnd) / (clearAt - holdEnd);
    // Slow, velvety waking crescent lift with optional sleepy half-blink dip partway up.
    let base = ease.inOut(x);
    if (!calm && flutter > 0.01) {
      const dip = Math.sin(Math.min(1, Math.max(0, (x - 0.14) / 0.44)) * Math.PI);
      base = Math.max(0.05, base - flutter * 0.32 * dip * dip * (1 - x));
    }
    return Math.min(1, base);
  };
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Param>, calm: boolean): void {
  const { lidSpeed, lashSoftness, rimDarkness, crescentArch, rimWidth, blurHaze, blinkFlutter } = fx.p;
  const px = fx.look.theme.pixel;
  const open = makeAperture(lidSpeed, blinkFlutter, calm);
  const whole = fx.recoloured('eyelids') ? 1 : 0;
  // Natural per-play gaze tilt and sunlit dawn glint angle along the upper crescent rim.
  const tilt = fx.rand.range(-0.11, 0.11);
  const glintX = fx.rand.range(-0.48, 0.48);

  if (calm) {
    // Reduced motion: gentle drowsiness dim and soft morning veil clearing without sweeping lid movement or flutter.
    const dimCurve = keys([0, 0], [0.22, 0.88], [0.34, 0.88], [0.92, 0], [1, 0]);
    fx.post(eyelidCurtain, {
      name: 'eyelids',
      anchored: true,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: dimCurve,
      p: {
        open: 0,
        arch: crescentArch,
        soft: lashSoftness,
        darkness: rimDarkness,
        tilt: 0,
        px,
        whole,
      },
    });
    if (blurHaze > 0.001) {
      fx.post(wakingVeil, {
        name: 'sleepVeil',
        anchored: true,
        color: 'primary',
        color2: 'secondary',
        color3: 'accent',
        alpha: keys([0, 0], [0.3, 0.85], [0.9, 0], [1, 0]),
        p: {
          open: 0.46,
          arch: crescentArch,
          haze: blurHaze,
          clear: keys([0, 0], [0.32, 0.08], [0.92, 1], [1, 1]),
          tilt: 0,
          glintX,
          units: UNITS,
          px,
          own: fx.recoloured('sleepVeil', true) ? 1 : 0,
        },
      });
    }
  } else {
    // 1. Sleepy upper & lower eyelid curtains closing from top and bottom, then lifting in a slow crescent.
    const postEnv = keys([0, 0], [0.06, 1], [0.88, 1], [0.96, 0], [1, 0]);
    fx.post(eyelidCurtain, {
      name: 'eyelids',
      anchored: true,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: postEnv,
      p: {
        open,
        arch: crescentArch,
        soft: lashSoftness,
        darkness: rimDarkness,
        tilt,
        px,
        whole,
      },
    });

    // 2. Luminous dawn crescent rim tracing the parting eyelid curves.
    fx.post(eyelidRim, {
      name: 'crescentRim',
      anchored: true,
      flash: true,
      color: 'primary',
      color2: 'accent',
      color3: 'core',
      alpha: postEnv,
      p: {
        open,
        arch: crescentArch,
        rim: rimWidth * fx.look.chunk * Math.sqrt(fx.intensity),
        tilt,
        glintX,
        units: UNITS,
        px,
        own: fx.recoloured('crescentRim', true) ? 1 : 0,
        hi: fx.recoloured() ? 1 : 0,
      },
    });

    // 3. Dreamy waking-up morning blur haze clearing from the centre outward as the eye focuses.
    if (blurHaze > 0.001) {
      fx.post(wakingVeil, {
        name: 'sleepVeil',
        anchored: true,
        color: 'primary',
        color2: 'secondary',
        color3: 'accent',
        alpha: postEnv,
        p: {
          open,
          arch: crescentArch,
          haze: blurHaze,
          clear: keys([0, 0.2], [0.26, 0], [0.72, 0.45], [0.95, 1], [1, 1]),
          tilt,
          glintX,
          units: UNITS,
          px,
          own: fx.recoloured('sleepVeil', true) ? 1 : 0,
        },
      });
    }
  }

  fx.feel({ at: 0, zoom: -0.02 });
  fx.sound('sweep', { volume: 0.55, pitch: 0.72 });
  fx.sound('rise', { at: DURATION * 0.34, volume: 0.5, pitch: 0.96 });
}

export default defineEffect({
  id: 'screen.waking-up-blur-clear',
  title: 'Waking Up Blur Clear',
  category: 'screen',
  kind: 'transition',
  objects: [],
  use: 'A character wakes up, comes round from a stun or opens their eyes at dawn: sleepy eyelid vignettes close from top and bottom, then lift in a slow crescent as a hazy morning veil clears.',
  find: {
    en: [
      'waking up',
      'eyelid vignette',
      'blink open',
      'blur clear',
      'dawn wake',
      'sleepy eyes',
      'screen vignette',
      'eye open',
    ],
    zh: ['醒来睁眼', '眼睑暗角', '视线清晰', '晨醒睁眼', '模糊消散', '屏幕睁眼'],
  },
  events: ['respawn', 'level.start', 'debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: EXTENT,
  elemental: true,
  source: 'waking-up-blur-clear/eyelid-curtain-lift-dawn',
  params: {
    lidSpeed: {
      default: 1,
      min: 0.55,
      max: 1.7,
      about: 'How briskly the sleepy eyelids close and lift open; lower values linger in a slower, drowsier wake-up.',
    },
    lashSoftness: {
      default: 1.2,
      min: 0,
      max: 3,
      about: 'Feathering and dreamy lash-fringe softness along the eyelid edges in soft themes; 0 gives a crisp graphic cut.',
    },
    rimDarkness: {
      default: 0.78,
      min: 0.25,
      max: 1,
      about: 'Depth and heaviness of the dark eyelid vignette and its outer rim: 0.25 a light drowsy shade, 1 deep twilight darkness.',
    },
    crescentArch: {
      default: 0.55,
      min: 0.1,
      max: 1,
      about: 'Curvature of the upper and lower eyelid arches: 0.1 nearly horizontal curtains, 1 a steep curved crescent opening.',
    },
    rimWidth: {
      default: 0.032,
      min: 0.01,
      max: 0.08,
      about: 'Thickness of the luminous dawn rim tracing the parting eyelid crescent.',
    },
    blurHaze: {
      default: 0.65,
      min: 0,
      max: 1,
      about: 'Strength of the dreamy waking-up blur haze and morning light veil inside the eye slit; 0 for none.',
    },
    blinkFlutter: {
      default: 0.35,
      min: 0,
      max: 0.9,
      about: 'How strongly the eyelid hesitates in a drowsy half-blink flutter before lifting fully open; 0 lifts smoothly in one sweep.',
    },
  },
  variants: {
    dawn: {
      about: 'A warm golden sunrise wake-up: soft amber-peach crescent rim, dreamy morning blur haze and a gentle drowsy blink flutter.',
      colors: ['#2b1a2e', '#120816', '#ffc966'],
      speed: 0.85,
      params: { lashSoftness: 2.2, blurHaze: 0.9, rimWidth: 0.05, blinkFlutter: 0.6 },
    },
    groggy: {
      about: 'A heavy, reluctant wake-up in deep indigo: slow lids with a pronounced double-blink hesitation, deep rim darkness and thick hazy fog.',
      colors: ['#161c36', '#070a18', '#7aa2ff'],
      speed: 0.72,
      params: { lidSpeed: 0.65, rimDarkness: 1, blinkFlutter: 0.85, blurHaze: 0.95, crescentArch: 0.8 },
    },
    startled: {
      about: 'Waking with a sudden jolt: crisp eyelids snap shut and fly wide open in one swift crescent with no drowsy flutter or haze.',
      colors: ['#2a1026', '#0d0410', '#5ef2ff'],
      speed: 1.55,
      params: { lidSpeed: 1.6, lashSoftness: 0.25, blinkFlutter: 0, blurHaze: 0, rimWidth: 0.024 },
      parts: { sleepVeil: { off: true } },
    },
    dreamMist: {
      about: 'A pale, luminous dream clearing: soft violet-rose curtains and glowing lavender veil lifting smoothly with no dawn rim.',
      colors: ['#7a56a8', '#3c2166', '#ffd6f5'],
      params: { rimDarkness: 0.35, lashSoftness: 2.6, blurHaze: 0.85, crescentArch: 0.45 },
      parts: { crescentRim: { off: true } },
    },
    helmetSlitHaze: {
      about: 'Thick glowing orange haze trapped inside a crisp dark horizontal helmet visor slit before slowly clearing.',
      colors: ['#ff8800', '#16181d', '#ffd066'],
      speed: 0.8,
      intensity: 1.2,
      glow: 1.2,
      params: {
        lidSpeed: 0.72,
        lashSoftness: 0,
        rimDarkness: 1,
        crescentArch: 0.1,
        rimWidth: 0.016,
        blurHaze: 1,
        blinkFlutter: 0.45,
      },
      parts: {
        eyelids: { colors: ['#1b1e24', '#060709', '#2b1e16'] },
        crescentRim: { colors: ['#ff7b00', '#ffaa22', '#ffe099'] },
        sleepVeil: { colors: ['#ff8800', '#d94800', '#ffd066'] },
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
