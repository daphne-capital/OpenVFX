import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  eyeglassFrame,
  eyeglassLens,
  eyeglassStreet,
  focusReticle,
} from '../../shapes/light-eyeglass-focus-ring-sharpen.ts';

type Params =
  | 'blurRadius'
  | 'resolveSpeed'
  | 'lensTint'
  | 'lensSize'
  | 'rimWidth'
  | 'blinkDepth'
  | 'signCount'
  | 'glints';

// Radius of the round lens inside its quad; leaves room outside for rim lugs, focus brackets and soft glow.
const LENS_R = 0.7;
const DURATION = 1.2;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.lensSize;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const quad = (R * k) / LENS_R;

  // Map resolveSpeed (0.45..2) to the normalised focus-lock moment lockU (0.72 down to 0.28):
  // slower speed lingers in swimming blur longer, faster speed snaps sharp almost at once.
  const speedT = clamp01((fx.p.resolveSpeed - 0.45) / (2 - 0.45));
  const lockU = 0.72 - 0.44 * speedT;
  const lockTime = lockU * fx.duration;

  // Opening settle (0 -> 0.11) and clean closing shrink (0.86 -> 0.95) so every theme ends completely empty in lockstep.
  const settle = (u: number): number => {
    if (u < 0.11) return 0.65 + 0.35 * ease.outBack(u / 0.11);
    if (u > 0.86) return Math.max(0, 1 - ease.inCubic((u - 0.86) / 0.09));
    return 1;
  };
  const cleanFade = keys([0, 0.55], [0.05, 1], [0.85, 1], [0.95, 0]);

  // Wearer's blink right after the lens is placed (calm in reduced motion).
  const blink = (u: number): number => {
    if (calm || fx.p.blinkDepth <= 0.001) return 0;
    const peak = 0.11;
    const end = 0.25;
    if (u <= 0.02 || u >= end) return 0;
    const kBlink = u < peak ? ease.out((u - 0.02) / (peak - 0.02)) : 1 - ease.inOut((u - peak) / (end - peak));
    return fx.p.blinkDepth * kBlink;
  };

  // Defocus blur starts wide and swimming, holds through the blink, then draws inward and hardens cleanly to 0 at lockU.
  const blurCurve = (u: number): number => {
    const startU = Math.min(0.14, lockU * 0.32);
    if (u <= startU) return fx.p.blurRadius;
    if (u >= lockU) return 0;
    const progress = ease.inOut((u - startU) / Math.max(0.05, lockU - startU));
    return fx.p.blurRadius * (1 - progress);
  };

  const sharpCurve = (u: number): number => clamp01(1 - blurCurve(u) / Math.max(0.25, fx.p.blurRadius));

  // ---- 1. Street scene inside the round lens: shop signs, window frames and streetlights swimming to sharp.
  fx.shape(eyeglassStreet, {
    name: 'streetScene',
    dur: DURATION,
    size: (u) => quad * settle(u),
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: flat ? 1 : cleanFade,
    glow: 0.35,
    p: {
      radius: LENS_R,
      blur: blurCurve,
      blink,
      signs: Math.round(fx.p.signCount),
      swim: calm ? 0 : 1,
      solid: flat ? 1 : 0,
      reveal: (u) => (u >= 0.95 ? 0 : 1),
    },
  });

  // ---- 2. Curved optical glass tint & transient focus-lock specular sweep inside the lens.
  fx.shape(eyeglassLens, {
    name: 'lensGlass',
    dur: DURATION,
    size: (u) => quad * settle(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    alpha: flat ? 1 : cleanFade,
    glow: 0.5,
    p: {
      radius: LENS_R,
      tint: fx.p.lensTint,
      blink,
      sweep: calm ? 0.5 : (u) => clamp01((u - (lockU - 0.1)) / 0.22),
      sweepVis: calm
        ? 0
        : (u) => {
            const x = (u - (lockU - 0.1)) / 0.22;
            return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI);
          },
      sharp: sharpCurve,
      solid: flat ? 1 : 0,
      reveal: (u) => (u >= 0.95 ? 0 : 1),
    },
  });

  // ---- 3. Classic round spectacle frame rim with temple hinge lug, nose-bridge arch and sweeping iris glint.
  const rimBase = 0.036 * chunk * fx.p.rimWidth;
  fx.shape(eyeglassFrame, {
    name: 'lensRim',
    dur: DURATION,
    size: (u) => quad * settle(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    alpha: flat ? 1 : cleanFade,
    glow: 0.65,
    p: {
      radius: LENS_R,
      width: (u) => {
        if (u >= 0.95) return 0;
        const lockBoost = 1 + 0.26 * Math.exp(-(((u - lockU) / 0.08) ** 2));
        return rimBase * lockBoost;
      },
      glint: calm ? 0.34 : ramp(0.06, 0.9, ease.outCubic),
      flare: (u) => 0.45 + 1.05 * Math.exp(-(((u - lockU) / 0.1) ** 2)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Converging optical focus ring: draws inward from wide brackets onto the spectacle rim, locks crisp, then thins away.
  const focusScale = 1.24;
  const focusQuad = quad * focusScale;
  const focusBaseW = 0.024 * chunk * fx.p.rimWidth;
  fx.shape(focusReticle, {
    name: 'focusRing',
    dur: DURATION,
    size: (u) => focusQuad * (u > 0.86 ? Math.max(0, 1 - ease.inCubic((u - 0.86) / 0.1)) : 1),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0.3], [0.07, 0.95], [lockU, 1], [lockU + 0.16, 0.75], [0.92, 0]),
    glow: 0.85,
    p: {
      radius: (u) => {
        // Draws dramatically inward from outside the rim down flush onto the spectacle rim at lockU.
        const tIn = clamp01(u / Math.max(0.08, lockU));
        const extra = (0.18 + 0.1 * fx.p.blurRadius) * (1 - ease.outCubic(tIn));
        const snap = 0.02 * Math.sin(clamp01((u - lockU) / 0.11) * Math.PI) * (u >= lockU && u < lockU + 0.11 ? 1 : 0);
        return (LENS_R / focusScale) * (1 + extra - snap);
      },
      width: (u) => {
        const enter = u < 0.06 ? 0.5 + 0.5 * (u / 0.06) : 1;
        const lockPulse = 1 + 0.45 * Math.exp(-(((u - lockU) / 0.07) ** 2));
        // Cleanly thins away after holding briefly post-lock so the sharp spectacle rim stands clean.
        const postStart = Math.min(0.76, lockU + 0.16);
        const exit = u > postStart ? Math.max(0, 1 - (u - postStart) / 0.16) : 1;
        return focusBaseW * enter * lockPulse * exit;
      },
      turn: calm ? 0 : (u) => 0.52 * (1 - ease.outCubic(clamp01(u / Math.max(0.08, lockU)))),
      lock: (u) => ease.outCubic(clamp01((u - lockU * 0.4) / Math.max(0.08, lockU * 0.6))),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Focus-lock optical glints & motes thrown off the upper rim and signs, falling with real gravity.
  const maxGlintLife = Math.min(0.36, Math.max(0.2, DURATION - lockTime - 0.04));
  const minGlintLife = Math.max(0.15, maxGlintLife * 0.58);
  const scaleSize = R / 1.25;
  if (fx.p.glints >= 1) {
    fx.sprites({
      name: 'glints',
      at: lockTime,
      sprite: 'flare',
      count: Math.round(fx.p.glints * 0.55 * fx.intensity),
      life: [minGlintLife, maxGlintLife],
      from: { shape: 'arc', r: R * 0.94, a0: -0.25, a1: Math.PI + 0.25 },
      dir: Math.PI * 0.5,
      spread: 2.5,
      speed: [0.65 * scaleSize, 1.65 * scaleSize],
      drag: 2.6,
      gravity: 7.2,
      size: [0.095 * scaleSize * (pixel ? 0.85 : 1), 0.165 * scaleSize * (pixel ? 0.9 : 1)],
      sizeOver: bump(0.28),
      ...(flat ? {} : { alphaOver: fall(0.35) }),
      spin: calm || pixel ? 0 : [-4, 4],
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    fx.sprites({
      name: 'glints',
      at: lockTime + 0.02,
      sprite: 'mote',
      count: Math.round(fx.p.glints * 0.55 * fx.intensity),
      life: [minGlintLife, maxGlintLife * 0.95],
      from: { shape: 'disc', r: R * 0.72 },
      dir: Math.PI * 0.5,
      spread: 3.0,
      speed: [0.5 * scaleSize, 1.45 * scaleSize],
      drag: 2.2,
      gravity: 8.0,
      size: [0.065 * scaleSize, 0.11 * scaleSize],
      sizeOver: fall(0.25),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'secondary', 'accent'],
      glow: 0.9,
    });
  }

  // ---- 6. Light, camera focus feel, and audio cues.
  fx.light({
    name: 'focusRing',
    dur: DURATION,
    color: 'accent',
    intensity: (u) => 1.35 * Math.exp(-(((u - lockU) / 0.14) ** 2)) * (u < 0.94 ? 1 : 0),
    radius: R * 2.2,
  });

  if (!calm) {
    fx.feel({ at: lockTime, zoom: 0.024, shake: 0.03 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 1.25, volume: 0.45 });
  fx.sound('sparkle', { at: lockTime, pitch: 1.05 + 0.12 * fx.p.resolveSpeed, volume: 0.75 });
}

export default defineEffect({
  id: 'light.eyeglass-focus-ring-sharpen',
  title: 'Eyeglass Focus Ring Sharpen',
  category: 'light',
  kind: 'shimmer',
  objects: ['streetScene', 'lensGlass', 'lensRim'],
  use: 'A character puts on spectacles or snaps their sight into sharp focus: a blurred street swims behind a blinking round lens, draws inward, and locks razor-sharp with an iris rim glint.',
  find: {
    en: [
      'eyeglass focus',
      'spectacles sharpen',
      'lens blur resolve',
      'focus ring',
      'iris glint',
      'clear vision',
      'glasses snap',
      'optical sharpen',
    ],
    zh: ['眼镜对焦', '镜片清晰', '失焦变清晰', '焦点光环', '视觉恢复', '光圈对焦'],
  },
  events: ['debuff.clear', 'ui.select', 'ui.ready', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  extentMax: 3.15,
  elemental: true,
  params: {
    blurRadius: {
      default: 1,
      min: 0.35,
      max: 2,
      about: 'How wide and swimming the initial out-of-focus street blur is before the lens settles; 0.35 is mildly soft, 2 is thick bokeh.',
    },
    resolveSpeed: {
      default: 1,
      min: 0.45,
      max: 2,
      about: 'How briskly the swimming shapes draw inward and harden into crisp edges; 0.45 resolves slowly, 2 snaps sharp almost at once.',
    },
    lensTint: {
      default: 0.65,
      min: 0.15,
      max: 1.4,
      about: 'Strength of the tinted optical glass wash and curved meniscus sheen inside the round lens.',
    },
    lensSize: {
      default: 1.25,
      min: 0.7,
      max: 1.85,
      about: 'Radius of the round eyeglass lens in effect units.',
    },
    rimWidth: {
      default: 1,
      min: 0.5,
      max: 1.9,
      about: 'Thickness of the round spectacle rim and its converging focus ring.',
    },
    blinkDepth: {
      default: 0.75,
      min: 0,
      max: 1,
      about: 'How far the wearer\'s blink narrows the lens view at the start; 0 for none, keeping the round lens open throughout.',
    },
    signCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'How many street shop signs and window frames resolve inside the lens.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 24,
      about: 'Optical sparkle motes released from the lens rim and sign corners on focus lock; 0 for none.',
    },
  },
  variants: {
    amberReader: {
      about: 'Warm tortoiseshell reading glasses with a thicker classic rim, rich amber glass tint and a slower, unhurried resolve.',
      colors: ['#f5a623', '#7a3e10', '#ffe066', '#fff8dc'],
      params: { lensTint: 1.15, rimWidth: 1.5, resolveSpeed: 0.65, blurRadius: 1.35 },
    },
    telephotoSnap: {
      about: 'A brisk cool-cyan optical lock-on with a slender rim, dense street detail, minimal blink and bright focus sparkles.',
      colors: ['#38d9ff', '#1652c8', '#b8ff57', '#ffffff'],
      params: { resolveSpeed: 1.85, blurRadius: 0.6, rimWidth: 0.65, blinkDepth: 0.15, signCount: 6, glints: 20 },
    },
    heavyMyopia: {
      about: 'Deep twilight defocus with thick swimming bokeh and a full blink before a wide violet-tinted lens draws everything sharp.',
      colors: ['#a855f7', '#3b1d7a', '#ff70c8', '#fff2ff'],
      params: { blurRadius: 1.95, blinkDepth: 1, resolveSpeed: 0.55, lensSize: 1.55, lensTint: 1.05 },
    },
    monocle: {
      about: 'A compact pocket reading lens with a refined rim and quiet lock, suited to subtle clue highlights and close inspection.',
      scale: 0.78,
      params: { lensSize: 0.95, signCount: 3, glints: 6, blinkDepth: 0.3 },
      volume: 0.7,
      shake: 0,
    },
    cleanWire: {
      about: 'Minimalist wire-rimmed spectacles with light glass sheen and no floating sparkle motes, leaving only crisp geometry.',
      params: { lensTint: 0.22, rimWidth: 0.6, blinkDepth: 0, glints: 0 },
      parts: { glints: { off: true } },
    },
    glassRimShimmer: {
      about: 'A luminous shimmering ring and sparkling rim glint circling a clear tinted glass aperture with no inner scene.',
      colors: ['#9ce8ff', '#4aa8d8', '#ffe999', '#ffffff'],
      glow: 1.4,
      params: {
        blurRadius: 0.65,
        resolveSpeed: 0.9,
        lensTint: 0.85,
        rimWidth: 0.62,
        blinkDepth: 0,
        glints: 24,
      },
      parts: { streetScene: { off: true } },
    },
    iceRefractionLens: {
      about: 'An icy crystalline refraction lens with frosted cyan glass sheen and shimmering focus ring magnifying a sharpening view.',
      colors: ['#98f5ff', '#1b68b8', '#48e5ff', '#ffffff'],
      glow: 1.35,
      params: {
        blurRadius: 1.7,
        resolveSpeed: 0.65,
        lensTint: 1.35,
        lensSize: 1.45,
        rimWidth: 0.9,
        blinkDepth: 0,
        signCount: 2,
        glints: 20,
      },
      parts: { lensRim: { off: true } },
    },
  },
  source: 'eyeglass-focus-ring-sharpen/pinhole-lens-swim-resolve',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
