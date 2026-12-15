import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  exposureFrame,
  pineProfileWindow,
} from '../../shapes/ambient-double-exposure-overlay.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'profileEdgeSoftness'
  | 'pineDensity'
  | 'blendStrength'
  | 'portraitSize'
  | 'canopySway'
  | 'mistAmount'
  | 'pineNeedles'
  | 'moteRate';

// Two seconds: exact whole frames at both 15 fps (toon: 30) and 12 fps (pixel: 24).
const PERIOD = 2;
const OPEN = 0.35;
const RELEASE = 0.7;
const UP = Math.PI / 2;

/**
 * Portrait close curve: holds the face visible while the pine exposure dims back to plain silhouette (0..0.38),
 * then contracts cleanly to zero before the release ends, staying solid in flat themes.
 */
function closePortrait(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.35) return 1 - 0.04 * (e / 0.35);
    const s = 0.96 * (1 - ease.in(Math.min(1, (e - 0.35) / 0.46)));
    const cutoff = flat ? 0.24 : 0.05;
    return s < cutoff ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.portraitSize;
  const edgeSoft = fx.p.profileEdgeSoftness;
  const pines = Math.round(fx.p.pineDensity);
  const blend = fx.p.blendStrength;
  const sway = calm ? 0.15 : fx.p.canopySway;
  const mist = fx.p.mistAmount;
  const k = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  const hot: Role = onDark ? 'core' : 'accent';
  const closeFace = {
    size: closePortrait(flat),
    // Dim the second pine-grove layer first so the face returns to plain silhouette before closing.
    p: { blend: keys([0, 1], [0.42, 0.06], [1, 0]) },
  };
  const closeFrame = { size: closePortrait(flat) };
  const closeParticles = { size: keys([0, 1], [0.36, 0]) };
  // Thin ribbons cleanly to zero width first (solid in flat themes), then zero alpha once width is gone.
  const closeRibbons = { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.42, 0]) };

  // 1. Backlit atmospheric rim halo behind the sitter's head + breathing backlight.
  if (flat) {
    fx.shape(solidRing, {
      name: 'backlitHalo',
      at: OPEN,
      pos: [0, 0.08 * S],
      size: S * (0.98 + 0.12 * edgeSoft),
      color: 'accent',
      color2: 'primary',
      glow: 0,
      p: {
        radius: (u) => 0.74 + 0.05 * pulse(1)(u),
        width: (u) => (0.058 + 0.042 * edgeSoft) * chunk * (0.85 + 0.22 * pulse(1)(u)),
      },
      close: closeFrame,
    });
  } else {
    fx.shape(ring, {
      name: 'backlitHalo',
      at: OPEN,
      pos: [0, 0.08 * S],
      size: S * (1.1 + 0.14 * edgeSoft),
      color: 'accent',
      color2: hot,
      glow: 0.7,
      alpha: (u) => Math.min(0.85, 0.34 + 0.3 * edgeSoft) * (0.78 + 0.22 * pulse(1)(u)),
      p: {
        radius: (u) => 0.64 + 0.05 * pulse(1)(u),
        width: 0.05 + 0.055 * edgeSoft,
        bloom: 0.8,
      },
      close: closeFrame,
    });
  }

  fx.light({
    name: 'backlitHalo',
    at: OPEN,
    pos: [0.15 * S, 0.15 * S],
    color: 'accent',
    intensity: (u) => (0.45 + 0.35 * edgeSoft) * (0.82 + 0.18 * pulse(1)(u)),
    radius: S * 3.0,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // 2. Two drifting forest mist ribbons gliding behind the portrait's crown and across its lower base,
  //    keeping the sitter's profile and swaying pine grove unobstructed in every theme.
  const mistSpan = S * (0.92 + 0.28 * mist);
  const mistWidth = (0.12 + 0.07 * mist) * (0.78 + 0.22 * S);
  const mistWave = calm ? 0.025 : 0.095 * Math.min(1.4, 0.55 + sway * 0.45);
  const mistTaper = (s: number): number => Math.sin(Math.PI * Math.min(1, s));

  fx.ribbon({
    name: 'mistDrift',
    at: OPEN,
    width: mistWidth,
    taper: mistTaper,
    color: onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : Math.min(0.68, 0.34 + 0.16 * mist),
    glow: 0.48,
    segments: 20,
    path: (s, u) => {
      const x = -mistSpan + 2 * mistSpan * s;
      const y = -0.52 * S + Math.sin(TAU * (s * 1.2 - u)) * mistWave;
      return [x, y];
    },
    close: closeRibbons,
  });

  fx.ribbon({
    name: 'mistDrift',
    at: OPEN,
    width: mistWidth * 0.82,
    taper: mistTaper,
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : Math.min(0.6, 0.28 + 0.14 * mist),
    glow: 0.42,
    segments: 20,
    path: (s, u) => {
      const x = -mistSpan * 0.9 + 1.8 * mistSpan * s;
      const y = 0.44 * S + Math.sin(TAU * (s * 1.4 + u + 0.35)) * mistWave * 0.9;
      return [x, y];
    },
    close: closeRibbons,
  });

  // 3. Backlit side-profile window with the double-exposed swaying pine grove fading in across forehead and jaw.
  fx.shape(pineProfileWindow, {
    name: 'profile',
    loop: false,
    dur: OPEN,
    size: (u) => S * 1.15 * (0.3 + 0.7 * ease.outCubic(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.3,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { edgeSoft, pines, blend: (u) => blend * ease.outCubic(u), sway, bloom: 0.65 },
  });

  fx.shape(pineProfileWindow, {
    name: 'profile',
    at: OPEN,
    size: S * 1.15,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.3,
    p: { edgeSoft, pines, blend, sway, bloom: 0.65 },
    close: closeFace,
  });

  // 4. Open analog photographic viewfinder corner L-brackets framing the double exposure.
  fx.shape(exposureFrame, {
    name: 'filmFrame',
    loop: false,
    dur: OPEN,
    size: (u) => S * 1.24 * (0.35 + 0.65 * ease.outCubic(u)),
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.45,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { width: 0.72, height: 0.8, thickness: 0.044 * Math.min(1.3, 0.8 + 0.25 * chunk), offset: 0.06, bloom: 0.55 },
  });

  fx.shape(exposureFrame, {
    name: 'filmFrame',
    at: OPEN,
    size: S * 1.24,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: 0.45,
    p: { width: 0.72, height: 0.8, thickness: 0.044 * Math.min(1.3, 0.8 + 0.25 * chunk), offset: 0.06, bloom: 0.55 },
    close: closeFrame,
  });

  // 5. Pine needles and darkroom flecks drifting gently downward past the jaw under real gravity.
  const needleRate = fx.p.pineNeedles * k;
  if (needleRate > 0) {
    fx.sprites({
      name: 'pineNeedles',
      sprite: 'shard',
      rate: needleRate,
      life: [0.65, 1],
      from: { shape: 'box', w: S * 1.35, h: S * 0.45, at: [0, 0.1 * S] },
      dir: -0.35,
      spread: 0.85,
      speed: [0.4, 0.9],
      gravity: 2.05,
      drag: 1.1,
      size: [0.068, 0.115],
      aspect: [1.6, 2.5],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.45], [0.18, 1], [1, 0.25]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.8, 0.8] : [-3.0, 3.0],
      wobble: { amp: calm ? 0.03 : 0.15 * Math.min(1.5, sway), freq: 1.5 },
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['secondary', 'accent', 'primary'],
      glow: 0.35,
      close: closeParticles,
    });
  }

  // 6. Sunlit backlit dust & forest pollen motes lifting gently around the profile crown.
  const moteRate = fx.p.moteRate * k;
  if (moteRate > 0) {
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.65, 1],
      from: { shape: 'ring', r: S * 0.78, at: [0, 0.05 * S] },
      dir: UP,
      spread: 1.0,
      speed: [0.25, 0.65],
      gravity: -1.15,
      drag: 1.05,
      size: [0.062, 0.105],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [1, 0.2]),
      wobble: { amp: calm ? 0.025 : 0.11, freq: 1.3 },
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      color: onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
      glow: 0.85,
      close: closeParticles,
    });
  }

  // ---- Stop / dim release: gentle final drift of backlit motes as the second exposure fades out.
  if (moteRate > 0) {
    fx.sprites({
      name: 'dustMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.moteRate * 0.35 * k)),
      emit: 0.1,
      life: [0.24, 0.34],
      from: { shape: 'ring', r: S * 0.65, at: [0, 0.05 * S] },
      dir: UP,
      spread: 1.2,
      speed: [0.45, 1.05],
      gravity: -1.15,
      drag: 1.5,
      size: [0.058, 0.1],
      sizeOver: keys([0, 0.5], [0.22, 1], [0.75, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: onDark ? ['core', 'accent'] : ['accent', 'primary'],
      glow: 0.85,
    });
  }

  // ---- Audio and subtle camera feel.
  fx.sound('sweep', { at: 0.04, volume: 0.35, pitch: 0.86 });
  fx.sound('whoosh', { loop: true, volume: 0.22, pitch: 0.58 });
  fx.sound('whoosh', { when: 'stop', volume: 0.3, pitch: 0.72 });
  fx.feel({ at: 0.05, zoom: 0.015 });
}

export default defineEffect({
  id: 'ambient.double-exposure-overlay',
  title: 'Double Exposure Overlay',
  category: 'ambient',
  source: 'double-exposure-overlay/pine-profile-window',
  use: 'A backlit human side profile reveals a swaying grove of pines layered inside the forehead and jaw; place over a character or portrait cue and stop to dim the forest back into plain silhouette.',
  find: {
    en: ['double exposure', 'profile', 'silhouette', 'pine grove', 'overlay', 'portrait', 'darkroom', 'forest silhouette', 'backlit profile'],
    zh: ['双重曝光', '侧影', '剪影', '松林', '暗房叠影', '逆光轮廓'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.6,
  center: [0, 0],
  // At portraitSize 2.1, profileEdgeSoftness 1.2, mistAmount 2.0, canopySway 2.2.
  extentMax: 4.2,
  elemental: true,
  params: {
    profileEdgeSoftness: {
      default: 0.55, min: 0.1, max: 1.2,
      about: 'Width and softness of the glowing backlit rim and halo framing the sitter profile.',
    },
    pineDensity: {
      default: 6, min: 3, max: 8,
      about: 'Number of swaying pine trees layered across the inside of the forehead and jaw; rounded to a whole number.',
    },
    blendStrength: {
      default: 0.85, min: 0.25, max: 1.0,
      about: 'How strongly the second pine-grove exposure shows through the silhouetted face.',
    },
    portraitSize: {
      default: 1.45, min: 0.85, max: 2.1,
      about: 'Half-size of the backlit profile portrait and photographic frame in units.',
    },
    canopySway: {
      default: 1, min: 0.2, max: 2.2,
      about: 'How widely the pine tree tops sway in the breeze inside the profile.',
    },
    mistAmount: {
      default: 1, min: 0.3, max: 2,
      about: 'Width and reach of the drifting forest mist bands crossing the profile.',
    },
    pineNeedles: {
      default: 14, min: 0, max: 36,
      about: 'Drifting pine needles and exposure flecks falling gently past the jaw per second; 0 for none.',
    },
    moteRate: {
      default: 16, min: 0, max: 40,
      about: 'Backlit darkroom dust and forest pollen motes lifting around the silhouette per second; 0 for none.',
    },
  },
  variants: {
    sepiaDarkroom: {
      about: 'Warm vintage darkroom print in sepia amber highlight and deep walnut pine silhouettes.',
      colors: ['#c88d4b', '#5c3a21', '#f0c97d'],
      params: { blendStrength: 0.95, pineDensity: 7, profileEdgeSoftness: 0.8, mistAmount: 1.3 },
    },
    cyanotypePrint: {
      about: 'Prussian-blue cyanotype blueprint exposure with crisp hard edges, dense pines and no drifting needles.',
      colors: ['#2978c9', '#143866', '#8cd4ff'],
      params: { profileEdgeSoftness: 0.2, pineDensity: 8, blendStrength: 1.0, pineNeedles: 0 },
    },
    twilightGrove: {
      about: 'Deep dusk violet and coral rim light over a gently swaying five-tree pine silhouette.',
      colors: ['#8f4fd9', '#3b2466', '#ff7b54'],
      glow: 1.25,
      params: { pineDensity: 5, canopySway: 1.6, moteRate: 28, mistAmount: 1.5 },
    },
    minimalPortrait: {
      about: 'A quiet, compact exposure: clean backlit profile with faint pines, no frame brackets and light mist.',
      speed: 0.75,
      params: { portraitSize: 1.05, blendStrength: 0.35, pineDensity: 4, moteRate: 6 },
      parts: { filmFrame: { off: true } },
    },
    emeraldCanopy: {
      about: 'Lush forest-green double exposure with wide mist ribbons, breezy treetop sway and falling pine needles.',
      colors: ['#2eab6e', '#164d36', '#c9e854'],
      params: { pineDensity: 8, canopySway: 1.9, mistAmount: 1.7, pineNeedles: 30, portraitSize: 1.75 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
