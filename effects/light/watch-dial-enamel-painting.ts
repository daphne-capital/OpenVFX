import { bump, clamp01, defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  enamelDialMarks,
  enamelLensField,
  enamelWarmHalo,
  loupeBezelRim,
  loupeLampSheen,
  loupeLensWarp,
} from '../../shapes/light-watch-dial-enamel-painting.ts';

type Params =
  | 'lensSwell'
  | 'lampWarmth'
  | 'dialSize'
  | 'rimWidth'
  | 'indexCount'
  | 'haloLinger'
  | 'dustCount'
  | 'glintCount';

// Quad-to-radius ratios so outer glows and thick bezels never clip on the quad boundary.
const FIELD_R = 0.72;
const MARKS_R = 0.68;
const BEZEL_R = 0.74;
const HALO_ROOM = 1.48;

/**
 * Shared builder for both normal and reduced-motion (`calm`) plays.
 * The jeweller's loupe lowers over the white enamel watch dial, swells the round magnified field,
 * holds bright focus, then flattens back as it lifts away — leaving a faint warm bench-lamp halo.
 */
function buildLoupe(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const baseR = fx.p.dialSize * k;
  const swellRatio = 0.66 + 0.36 * fx.p.lensSwell;
  const peakR = baseR * swellRatio;
  const warmth = fx.p.lampWarmth;
  const linger = fx.p.haloLinger;
  const phase0 = fx.rand.next();

  // Swell envelope over the loupe's 1.12 s active inspection window (u in 0..1):
  // 0.00..0.38: lowers and swells optically into focus;
  // 0.38..0.66: holds crisp magnified field;
  // 0.66..1.00: flattens back toward normal dial view as the loupe lifts away.
  const loupeDur = 1.12;
  const swellCurve = (u: number): number => {
    if (u < 0.38) return ease.inOut(u / 0.38);
    if (u < 0.66) return 1;
    return 1 - ease.inOut((u - 0.66) / 0.34);
  };
  // Visual radius multiplier: opens as a compact watch dial (~0.46x), swells to 1.0x, flattens back and closes.
  const lensScale = (u: number): number => {
    const s = swellCurve(u);
    const minFrac = calm ? 0.66 : 0.46;
    if (u < 0.09) return minFrac * ease.outCubic(u / 0.09);
    if (u > 0.89) return minFrac * (1 - ease.in((u - 0.89) / 0.11));
    return minFrac + (1 - minFrac) * s;
  };

  // ---- 1. Warm bench-lamp halo pooling around and lingering on the enamel dial after the loupe lifts.
  const haloDur = Math.min(1.47, 1.08 + 0.50 * linger);
  const haloSpread = 0.82 + 0.24 * warmth;
  const haloQuad = peakR * HALO_ROOM * haloSpread;
  const haloPeakW = (flat ? 0.125 : 0.14) * Math.sqrt(chunk) * (0.65 + 0.35 * warmth);
  fx.shape(enamelWarmHalo, {
    name: 'warmHalo',
    at: 0.04,
    dur: haloDur - 0.04,
    size: (u) => {
      // Follows the swelling lens, then settles neatly around the flattened enamel dial as the warm afterglow lingers.
      if (u < 0.30) return haloQuad * (0.58 + 0.42 * ease.inOut(u / 0.30));
      if (u < 0.56) return haloQuad;
      const settle = clamp01((u - 0.56) / 0.44);
      return haloQuad * (1 - 0.34 * ease.smooth(settle));
    },
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat
      ? 1
      : (u) => {
          if (u < 0.20) return ease.outCubic(u / 0.20);
          if (u < 0.54) return 0.92;
          const tail = (u - 0.54) / 0.46;
          // Clearly visible warm lingering halo on the enamel after the loupe lifts, fading cleanly to 0 at u = 1.
          const plateau = 0.46 + 0.30 * linger;
          return tail < 0.52
            ? 0.92 - (0.92 - plateau) * ease.smooth(tail / 0.52)
            : plateau * (1 - ease.inOut((tail - 0.52) / 0.48));
        },
    glow: 0.58,
    p: {
      radius: 0.90,
      inner: (u) => {
        const settle = clamp01((u - 0.56) / 0.44);
        return (0.56 - 0.06 * ease.smooth(settle)) / haloSpread;
      },
      width: (u) => {
        if (u < 0.18) return haloPeakW * ease.outCubic(u / 0.18);
        if (u < 0.54) return haloPeakW;
        const tail = (u - 0.54) / 0.46;
        if (flat) {
          // Hold a crisp lingering warm ring after the loupe clears, then thin smoothly to 0 before the end.
          if (tail < 0.42) return haloPeakW * (1 - 0.30 * ease.smooth(tail / 0.42));
          return haloPeakW * 0.70 * (1 - ease.inOut(clamp01((tail - 0.42) / 0.54)));
        }
        return haloPeakW * (1 - 0.32 * ease.smooth(tail));
      },
      warmth: (u) => {
        const tail = clamp01((u - 0.56) / 0.44);
        return (0.68 + 0.42 * warmth) * (1 - 0.24 * tail);
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Scene lens magnification warp for hosts with sceneImage (skipped in reduced motion).
  if (!calm) {
    fx.post(loupeLensWarp, {
      name: 'loupeRim',
      anchored: true,
      at: 0.02,
      dur: loupeDur - 0.04,
      alpha: (u) => swellCurve(u),
      fallback: 'none',
      p: {
        radius: (u) => peakR * Math.max(0.25, lensScale(u)),
        strength: (u) => (0.14 + 0.12 * fx.p.lensSwell) * k * swellCurve(u),
      },
    });
  }

  // ---- 3. Bright round magnified enamel dial field.
  const fieldQuad = peakR / FIELD_R;
  fx.shape(enamelLensField, {
    name: 'enamelField',
    at: 0,
    dur: loupeDur,
    size: (u) => fieldQuad * Math.max(0.001, lensScale(u)),
    color: 'primary',
    color2: fx.recoloured('enamelField', true) ? 'primary' : 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.90], [0.76, 0.88], [0.93, 0.38], [1, 0]),
    glow: 0.28,
    p: {
      radius: FIELD_R,
      swell: (u) => (0.45 + 0.55 * fx.p.lensSwell) * swellCurve(u),
      warmth: (u) => (0.55 + 0.45 * warmth) * (0.65 + 0.35 * swellCurve(u)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Hand-painted watch dial chapter ring, radial hour indices and hands under barrel magnification.
  const marksQuad = peakR / MARKS_R;
  const lineScale = flat ? Math.max(1.25, chunk * 0.95) : 1.15;
  fx.shape(enamelDialMarks, {
    name: 'dialMarks',
    at: 0.02,
    dur: loupeDur - 0.02,
    size: (u) => marksQuad * Math.max(0.001, lensScale(u)),
    color: 'secondary',
    color2: 'accent',
    color3: fx.recoloured('dialMarks', true) ? 'secondary' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.12, 1], [0.78, 1], [0.95, 0.35], [1, 0]),
    glow: 0.14,
    p: {
      radius: MARKS_R,
      magnify: (u) => (calm ? 0.35 : 0.48 + 0.65 * fx.p.lensSwell) * swellCurve(u),
      ticks: Math.round(fx.p.indexCount),
      line: lineScale,
      reveal: (u) => {
        if (u < 0.12) return ease.outCubic(u / 0.12);
        if (u > 0.84) return 1 - ease.in((u - 0.84) / 0.16);
        return 1;
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Jeweller's loupe bevelled bezel rim.
  const bezelQuad = peakR / BEZEL_R;
  const bezelW = 0.096 * Math.sqrt(chunk) * fx.p.rimWidth;
  fx.shape(loupeBezelRim, {
    name: 'loupeRim',
    at: 0.01,
    dur: loupeDur - 0.04,
    size: (u) => {
      // Lowers slightly larger in perspective and locks snugly onto the swollen lens edge, then lifts away.
      const settle = u < 0.32 ? 1.16 - 0.16 * ease.outCubic(u / 0.32) : 1;
      return bezelQuad * Math.max(0.001, lensScale(u)) * settle;
    },
    color: 'secondary',
    color2: 'accent',
    color3: fx.recoloured('loupeRim', true) ? 'secondary' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.12, 1], [0.76, 1], [0.95, 0.25], [1, 0]),
    glow: 0.38,
    p: {
      radius: BEZEL_R,
      width: (u) => {
        if (u < 0.16) return bezelW * ease.outCubic(u / 0.16);
        if (u > 0.78) return bezelW * (1 - ease.inOut((u - 0.78) / 0.22));
        return bezelW;
      },
      phase: calm ? phase0 : (u) => phase0 + 0.32 * ease.inOut(u),
      glint: (u) => (0.55 + 0.45 * warmth) * (0.4 + 0.6 * swellCurve(u)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 6. Bench-lamp convex glass reflection crescent & diagonal specular sweep.
  fx.shape(loupeLampSheen, {
    name: 'lampSheen',
    at: 0.08,
    dur: loupeDur - 0.16,
    size: (u) => fieldQuad * Math.max(0.001, lensScale(0.08 + u * 0.84)),
    color: fx.recoloured('lampSheen', true) ? 'primary' : 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.15, 0.78], [0.76, 0.76], [1, 0]),
    glow: 0.55,
    p: {
      radius: FIELD_R,
      sweep: calm ? -0.15 : ramp(-1.25, 1.35, ease.inOut),
      crescent: (u) => {
        const env = u < 0.18 ? ease.outCubic(u / 0.18) : u > 0.78 ? 1 - ease.in((u - 0.78) / 0.22) : 1;
        return env * (0.62 + 0.34 * warmth);
      },
      band: (u) => {
        const env = bump(0.45)(u);
        return env * (calm ? 0.32 : 0.68) * (0.65 + 0.35 * warmth);
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 7. Fine bench-lamp dust motes drifting softly through the warm light cone around the dial.
  // Uses real gravity so Styling.gravity and Styling.wind act naturally on the falling dust.
  if (fx.p.dustCount >= 1) {
    fx.sprites({
      name: 'dustMotes',
      at: 0.10,
      emit: 0.44,
      sprite: 'mote',
      count: fx.p.dustCount * fx.intensity,
      life: [0.42, 0.70],
      from: { shape: 'ring', r: peakR * 0.92, at: [0, peakR * 0.18] },
      dir: -Math.PI * 0.5,
      spread: 1.6,
      speed: [0.16, 0.44],
      gravity: 1.85,
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.12, freq: 2.1 },
      size: flat ? (pixel ? [0.052, 0.072] : [0.044, 0.064]) : [0.052, 0.092],
      sizeOver: bump(0.35),
      ...(flat ? {} : { alphaOver: bump(0.35) }),
      color: fx.recoloured('dustMotes', true) ? ['primary', 'accent'] : ['core', 'accent', 'primary'],
      glow: 0.75,
    });
  }

  // ---- 8. Crisp optical glints flashing along the curved loupe bezel and enamel edge.
  if (fx.p.glintCount >= 1) {
    fx.sprites({
      name: 'glints',
      at: 0.22,
      emit: 0.54,
      sprite: 'flare',
      count: fx.p.glintCount * fx.intensity,
      life: [0.22, 0.36],
      from: { shape: 'ring', r: peakR * 0.98 },
      speed: calm ? [0.04, 0.12] : [0.12, 0.34],
      drag: 3.5,
      gravity: 0.45,
      size: flat ? [0.065, 0.11] : [0.075, 0.135],
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: bump(0.32) }),
      rot: [0, TAU],
      spin: calm ? 0 : [-2.4, 2.4],
      color: fx.recoloured('glints', true) ? ['primary', 'secondary'] : ['core', 'primary', 'secondary'],
      glow: 0.95,
    });
  }

  // ---- 9. Warm bench-lamp dynamic light, subtle camera zoom feel, and crystalline optical audio.
  fx.light({
    name: 'warmHalo',
    at: 0.03,
    dur: haloDur - 0.03,
    color: 'accent',
    radius: peakR * 2.4,
    intensity: (u) => {
      const peak = (1.1 + 0.7 * warmth) * fx.intensity;
      if (u < 0.28) return peak * ease.outCubic(u / 0.28);
      if (u < 0.60) return peak;
      return peak * (1 - ease.smooth((u - 0.60) / 0.40));
    },
  });

  if (!calm) {
    fx.feel({ at: 0.16, zoom: 0.032 });
  }
  fx.sound('sweep', { at: 0.02, pitch: 1.15, volume: 0.45 });
  fx.sound('sparkle', { at: 0.32, pitch: 1.25, volume: 0.55 });
  fx.sound('whoosh', { at: 0.84, pitch: 1.35, volume: 0.35 });
}

export default defineEffect({
  id: 'light.watch-dial-enamel-painting',
  title: 'Watch Dial Enamel Painting',
  category: 'light',
  kind: 'glow',
  objects: ['loupeRim', 'enamelField', 'dialMarks'],
  use: 'Play when inspecting a watch dial, relic or miniature detail through a jeweller loupe: the view swells into a bright round field and flattens back, leaving a warm halo.',
  find: {
    en: ['watch dial', 'enamel painting', 'jeweller loupe', 'magnifying glass', 'lens swell', 'bench lamp', 'warm halo', 'inspect'],
    zh: ['表盘珐琅', '放大镜', '珠宝镜', '台灯光晕', '微绘检视'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 1.5,
  extent: 1.85,
  // At max dialSize (1.45), lensSwell (1.65) and lampWarmth (1.8), haloQuad reaches ~3.2 units.
  extentMax: 3.3,
  needs: ['scene-image'],
  source: 'watch-dial-enamel-painting/enamel-loupe-lens-swell',
  params: {
    lensSwell: {
      default: 1.0,
      min: 0.55,
      max: 1.65,
      about: 'How wide the magnified round loupe field swells at peak focus, scaling both the optical aperture and barrel magnification.',
    },
    lampWarmth: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Strength and spread of the warm bench-lamp halo and specular glass reflection across the enamel dial.',
    },
    dialSize: {
      default: 0.95,
      min: 0.55,
      max: 1.45,
      about: 'Base radius of the watch dial and enamel face in units before lens magnification.',
    },
    rimWidth: {
      default: 1.0,
      min: 0.45,
      max: 1.9,
      about: 'Thickness of the jeweller loupe bevelled bezel ring framing the magnified field.',
    },
    indexCount: {
      default: 12,
      min: 4,
      max: 24,
      about: 'Number of hand-painted chapter-ring index marks around the watch dial face; rounded to a whole number.',
    },
    haloLinger: {
      default: 0.45,
      min: 0.15,
      max: 0.75,
      about: 'How long the faint warm bench-lamp halo lingers on the enamel after the loupe is lifted away.',
    },
    dustCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'How many fine dust motes drift through the warm bench-lamp cone onto the dial; 0 for none.',
    },
    glintCount: {
      default: 8,
      min: 0,
      max: 20,
      about: 'How many crisp optical glints flash along the curved loupe bezel and enamel edge; 0 for none.',
    },
  },
  variants: {
    amberBench: {
      about: 'A warm antique amber bench lamp with a wider, long-lingering golden halo and abundant drifting dust.',
      colors: ['#ffe6a8', '#c46a1c', '#ffb84d', '#fff8e2'],
      params: { lampWarmth: 1.65, haloLinger: 0.72, dustCount: 24, lensSwell: 1.15 },
      speed: 0.85,
    },
    jewellerMacro: {
      about: 'A deep high-magnification inspection with a broad lens swell, heavy bezel and dense 24-tick chronometer dial.',
      colors: ['#dff4ff', '#2c68b8', '#78c6ff', '#ffffff'],
      params: { lensSwell: 1.55, dialSize: 1.25, rimWidth: 1.65, indexCount: 24, glintCount: 16 },
      pitch: 1.15,
    },
    cobaltKiln: {
      about: 'A cool porcelain-blue enamel glare with crisp optical glints, no bench dust and a brief focus pulse.',
      colors: ['#90d8ff', '#2a44c8', '#ff9452', '#f2fbff'],
      params: { lensSwell: 0.9, lampWarmth: 0.65, haloLinger: 0.22, dustCount: 0, glintCount: 18 },
      speed: 1.25,
      parts: { dustMotes: { off: true } },
    },
    pocketMini: {
      about: 'A compact, understated loupe check with a slim bezel and minimal particles for quick interface inspection.',
      scale: 0.72,
      params: { dialSize: 0.7, lensSwell: 0.75, rimWidth: 0.6, indexCount: 8, dustCount: 6, glintCount: 4 },
      volume: 0.65,
      zoom: 0.4,
    },
    magnifierLight: {
      about: 'A clear magnifying glass opens in a circle of pale light as a reflection sweeps across the lens.',
      colors: ['#d6f6ff', '#23435e', '#9ce3ff', '#ffffff'],
      params: {
        lensSwell: 1.45,
        dialSize: 1.08,
        rimWidth: 1.15,
        lampWarmth: 0.95,
        haloLinger: 0.28,
        dustCount: 0,
        glintCount: 0,
      },
      parts: { enamelField: { off: true }, dialMarks: { off: true } },
      speed: 0.82,
    },
    dimmingClockFace: {
      about: 'A mint clock face with dark hands dims to a soft green afterglow.',
      colors: ['#8cf5c9', '#091e2d', '#2ab38a', '#d5ffed'],
      params: {
        lensSwell: 0.55,
        dialSize: 1.2,
        indexCount: 12,
        lampWarmth: 0.85,
        haloLinger: 0.18,
        dustCount: 0,
        glintCount: 0,
      },
      parts: { loupeRim: { off: true }, lampSheen: { off: true } },
      speed: 0.55,
      glow: 1.05,
      volume: 0,
      zoom: 0,
    },
  },
  build(fx) {
    buildLoupe(fx, false);
  },
  reduced(fx) {
    buildLoupe(fx, true);
  },
});
