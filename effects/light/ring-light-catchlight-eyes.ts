import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { catchlightRing, eyeIris } from '../../shapes/light-ring-light-catchlight-eyes.ts';

type Param =
  | 'ringDiameter'
  | 'pupilSize'
  | 'ringBrightness'
  | 'eyeRadius'
  | 'dilation'
  | 'wetness'
  | 'glints'
  | 'dustMotes';

// 2 seconds = 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.52;
const ROOM = 1.25;
const UP = Math.PI / 2;

/**
 * Closing curve over the release (0 at stop, 1 at end): contracts smoothly and shuts cleanly before the end
 * so flat themes show no lingering grey ghost or pixel speck.
 */
function closeIn(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.74)));
}

/**
 * Shared builder for normal and reduced-motion plays. `calm` holds the pupil dilation gentle and nearly still,
 * slows floating studio dust, and keeps the crisp catchlight reflection and soft sound intact.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const R = fx.p.eyeRadius * k;
  const basePupil = fx.p.pupilSize;
  const ringDia = fx.p.ringDiameter;
  const bright = fx.p.ringBrightness;
  const dilate = (calm ? 0.3 : 1) * fx.p.dilation;
  const wet = fx.p.wetness;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // Over a light backdrop soft themes turn `core` dark navy, which blends into the dark pupil; use `accent` there.
  const lightSoft = soft && fx.look.backdrop === 'light';
  const catchTop: Role = lightSoft ? 'accent' : 'core';
  const catchMid: Role = lightSoft ? 'primary' : 'core';
  const catchLow: Role = lightSoft ? 'core' : 'accent';

  // One slow dim-room pupil breath per 2 s period (0 at resting focus, 1 at peak dim-light dilation).
  const breathe = pulse(1);
  const irisQuad = R * ROOM;
  const irisRad = 0.84;

  // Catchlight radius relative to iris quad, thinning and sliding toward the iris edge as the pupil widens.
  const catchBaseR = Math.min(0.72, Math.max(0.18, ringDia * 0.46 * irisRad));
  const catchBaseW = pix
    ? 0.095 + 0.05 * bright
    : flat
      ? (0.056 + 0.042 * bright) * Math.sqrt(chunk)
      : 0.028 + 0.042 * bright;
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const flatIrisClose = flat
    ? { size: (e: number) => (closeIn(e) < 0.26 ? 0 : closeIn(e)) }
    : { size: closeIn };
  const flatRingClose = flat
    ? {
        size: (e: number) => (closeIn(e) < 0.3 ? 0 : closeIn(e)),
        p: { width: (e: number) => 1 / Math.max(closeIn(e), 0.3) },
      }
    : { size: closeIn };

  // ---- 1. Soft studio beauty wash behind the eye (`wash`, soft themes).
  if (soft) {
    fx.shape(glow, {
      name: 'wash', at: OPEN, size: (u) => R * (1.55 + 0.16 * breathe(u)),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => (0.14 + 0.09 * (1 - breathe(u))) * bright,
      p: { power: 1.9 },
      close: { size: closeIn, alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // ---- 2. Glossy Eye Iris & Dilating Pupil (`iris`).
  const introSize = (u: number): number => irisQuad * (0.42 + 0.58 * ease.outBack(u));
  fx.shape(eyeIris, {
    name: 'iris', loop: false, dur: OPEN, size: introSize,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.18 : 0,
    alpha: flat ? 1 : (u) => (u < 1 ? fade(0.08, 0)(u) : 0),
    p: { radius: irisRad, pupil: basePupil, fibres: 0.65 },
  });
  fx.shape(eyeIris, {
    name: 'iris', at: OPEN, size: irisQuad,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.18 : 0,
    p: {
      radius: irisRad,
      pupil: (u) => Math.min(0.76, basePupil + dilate * 0.72 * breathe(u)),
      fibres: 0.65,
    },
    close: flatIrisClose,
  });

  // ---- 3. Studio Ring-Light Catchlight (`catchlight`): crisp top edge, wet lower softness, slides & thins on dilation.
  fx.shape(catchlightRing, {
    name: 'catchlight', loop: false, dur: OPEN, size: introSize,
    color: catchTop, color2: catchMid, color3: catchLow, glow: soft ? 1 : 0,
    alpha: flat ? 1 : (u) => (u < 1 ? fade(0.08, 0)(u) : 0),
    p: { radius: catchBaseR, width: catchBaseW, slideX: 0.02, slideY: 0.04, wet, bright },
  });
  fx.shape(catchlightRing, {
    name: 'catchlight', at: OPEN, size: irisQuad,
    color: catchTop, color2: catchMid, color3: catchLow, glow: soft ? 1 : 0,
    alpha: flat ? 1 : (u) => (1 - 0.36 * dilate * breathe(u)),
    p: {
      radius: (u) => catchBaseR * (1 - 0.12 * dilate * breathe(u)),
      width: (u) => catchBaseW * (1 - (flat ? 0.24 : 0.48) * dilate * breathe(u)),
      slideX: (u) => 0.02 + dilate * 0.72 * breathe(u),
      slideY: (u) => 0.04 + dilate * 0.56 * breathe(u),
      wet,
      bright,
    },
    close: flatRingClose,
  });

  // ---- 4. Wet Corneal Glaze Sheen Arcs (`sheen`): glossy curved specular crescents resting on the cornea dome.
  const sheenW = (0.042 + 0.052 * wet) * (flat ? Math.sqrt(chunk) : 1);
  // Upper-right crisp corneal highlight arc.
  fx.ribbon({
    name: 'sheen', at: OPEN,
    path: (s, u) => {
      const b = breathe(u);
      const rad = R * 0.74;
      const a0 = 0.42 + 0.16 * dilate * b;
      const a = a0 + s * (0.9 + 0.24 * wet);
      return [Math.cos(a) * rad, Math.sin(a) * rad];
    },
    width: (u) => sheenW * (0.95 - 0.2 * dilate * breathe(u)),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['accent', 'core', 'primary'],
    alpha: flat ? 1 : (u) => (0.55 + 0.4 * wet) * (0.95 - 0.2 * dilate * breathe(u)),
    glow: soft ? 0.95 : 0,
    segments: 14,
    close: flat
      ? { size: keys([0, 1], [0.42, 0.6], [0.54, 0]), alpha: keys([0, 1], [0.539, 1], [0.54, 0]) }
      : { size: keys([0, 1], [0.5, 0.5], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) },
  });
  // Lower-left soft wet meniscus arc.
  fx.ribbon({
    name: 'sheen', at: OPEN,
    path: (s, u) => {
      const b = breathe(u);
      const rad = R * 0.72;
      const a0 = 3.55 - 0.14 * dilate * b;
      const a = a0 + s * (0.76 + 0.25 * wet);
      return [Math.cos(a) * rad, Math.sin(a) * rad];
    },
    width: (u) => sheenW * 0.8 * (0.9 + 0.18 * breathe(u)),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['secondary', 'accent', 'primary'],
    alpha: flat ? 1 : (u) => (0.4 + 0.42 * wet),
    glow: soft ? 0.76 : 0,
    segments: 12,
    close: flat
      ? { size: keys([0, 1], [0.42, 0.6], [0.54, 0]), alpha: keys([0, 1], [0.539, 1], [0.54, 0]) }
      : { size: keys([0, 1], [0.5, 0.5], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- 5. Specular Ring-Light Glints (`glints`): crisp star pinpoints along the bright top catchlight rim.
  const glintRate = fx.p.glints * n;
  const glintSize = pix ? [0.1, 0.16] as const : [0.11, 0.21] as const;
  const catchWorldR = catchBaseR * irisQuad;
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: glintRate, life: [0.5, 1.0],
      from: { shape: 'arc', r: catchWorldR, a0: 0.15, a1: Math.PI - 0.15, at: [0.02 * irisQuad, 0.04 * irisQuad] },
      speed: [0.05, 0.18], drag: 2.5,
      size: glintSize,
      sizeOver: flat
        ? keys([0, 0.3], [0.22, 1], [0.66, 0.6], [0.7, 0])
        : keys([0, 0.15], [0.22, 1], [0.72, 0.8], [1, 0]),
      rot: pix ? 0 : [0, 1.5],
      spin: calm || pix ? 0 : [-1.2, 1.2],
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    // Crisp lamp power-on glint burst.
    fx.sprites({
      name: 'glints', loop: false, sprite: 'flare', count: Math.max(2, Math.round(fx.p.glints * 0.4)) * n,
      emit: 0.08, life: [0.22, 0.34], from: { shape: 'ring', r: catchWorldR },
      speed: [0.25, 0.7], drag: 3.5,
      size: glintSize,
      sizeOver: flat ? keys([0, 0.35], [0.25, 1], [0.7, 0.6], [0.74, 0]) : keys([0, 0.2], [0.25, 1], [1, 0]),
      rot: pix ? 0 : [0, 1.5],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Backlit Studio Dust Motes (`wash`): buoyant motes drifting through the ring lamp beam.
  const moteRate = fx.p.dustMotes * n;
  if (moteRate > 0) {
    fx.sprites({
      name: 'wash', sprite: 'mote', rate: moteRate, life: [0.65, 1.0],
      from: { shape: 'ring', r: R * 1.1 },
      dir: UP, spread: 1.4,
      speed: calm ? [0.2, 0.45] : [0.35, 0.8],
      drag: 0.8,
      gravity: -(calm ? 0.6 : 1.3),
      wobble: { amp: 0.07, freq: 1.3 },
      size: [0.055, 0.095],
      sizeOver: flat
        ? keys([0, 0.5], [0.2, 1], [0.66, 0.62], [0.7, 0])
        : keys([0, 0.3], [0.2, 1], [0.75, 0.7], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.38),
      color: ['core', 'secondary', 'accent'],
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 7. Studio Ring-Lamp Light & Gentle Sounds.
  fx.light({
    name: 'light', at: OPEN, color: 'primary',
    intensity: (u) => (0.7 + 0.25 * (1 - breathe(u))) * bright,
    radius: R * 3.0,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });
  fx.sound('sparkle', { volume: 0.42, pitch: 1.3 });
  fx.sound('shield', { loop: true, volume: 0.28, pitch: 1.4 });
  fx.sound('pop', { when: 'stop', volume: 0.35, pitch: 0.95 });
}

export default defineEffect({
  id: 'light.ring-light-catchlight-eyes',
  title: 'Ring Light Catchlight Eyes',
  category: 'light',
  kind: 'glints',
  objects: ['iris'],
  source: 'ring-light-catchlight-eyes/ring-light-pupil-circle',
  use: 'A portrait eye catches a glowing studio ring light in its pupil: play centred on the eye and stop when the gaze or lamp turns away.',
  find: {
    en: ['ring light', 'catchlight', 'eye reflection', 'pupil ring', 'studio eye', 'glossy eye', 'corneal ring', 'portrait light', 'eye glint'],
    zh: ['环形灯', '眼神光', '瞳孔光环', '眼眸反光', '补光灯眼神', '高光眼'],
  },
  events: ['ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.3,
  center: [0, 0.15],
  // At max params (eyeRadius 2.0, dustMotes 26) the beauty glow and rising backlit motes reach ~3.7 units.
  extentMax: 4.0,
  elemental: true,
  params: {
    ringDiameter: { default: 0.72, min: 0.35, max: 1.25, about: 'Diameter of the reflected studio ring light inside the eye, relative to the iris.' },
    pupilSize: { default: 0.44, min: 0.22, max: 0.68, about: 'Resting size of the dark pupil as a share of the iris radius.' },
    ringBrightness: { default: 0.92, min: 0.35, max: 1.0, about: 'Luminance and visual weight of the ring-light catchlight on the wet cornea.' },
    eyeRadius: { default: 1.15, min: 0.6, max: 2.0, about: 'Radius of the glossy eye iris in units.' },
    dilation: { default: 0.16, min: 0.02, max: 0.32, about: 'How much the pupil widens and the catchlight slides toward the iris rim over each breath.' },
    wetness: { default: 0.7, min: 0.15, max: 1.0, about: 'Strength of the wet corneal glaze softening the lower ring edge and driving the sheen arcs.' },
    glints: { default: 8, min: 0, max: 22, about: 'Specular star glints twinkling along the upper ring-light rim per second; 0 for none.' },
    dustMotes: { default: 10, min: 0, max: 26, about: 'Backlit studio dust motes drifting upward through the lamp glow per second; 0 for none.' },
  },
  variants: {
    studioWhite: {
      about: 'Crisp portrait-studio daylight: cool ice-blue iris with a razor-bright daylight ring light and fine glints.',
      colors: ['#5aaeff', '#1c407a', '#b8f2ff', '#ffffff'],
      params: { ringDiameter: 0.78, pupilSize: 0.4, ringBrightness: 1, glints: 12, wetness: 0.8 },
    },
    amberGaze: {
      about: 'Warm golden-hour tungsten lamp: honey-amber iris with a wide, dilated pupil and gentle drifting studio dust.',
      colors: ['#f5a638', '#7d3a12', '#ffe694', '#fffaf0'],
      params: { pupilSize: 0.58, dilation: 0.26, ringDiameter: 0.85, dustMotes: 22, glints: 4, wetness: 0.85 },
      speed: 0.75,
    },
    cyberScan: {
      about: 'Neon biometric scanner: vivid magenta-cyan ring light sliding sharply across a tight pupil with dense star glints.',
      colors: ['#ff38a8', '#481b8c', '#4df7ff', '#ffffff'],
      params: { eyeRadius: 1.4, pupilSize: 0.3, ringDiameter: 1.05, dilation: 0.28, glints: 20, dustMotes: 8 },
      speed: 1.25,
    },
    dimRoom: {
      about: 'Quiet dim-room portrait: wide dilated pupil, subtle muted catchlight and no floating dust motes.',
      params: { pupilSize: 0.64, ringBrightness: 0.48, ringDiameter: 0.62, dilation: 0.24, dustMotes: 0, glints: 3 },
      parts: { wash: { off: true } },
      scale: 0.9,
    },
    coldGlint: {
      about: 'A pale blue glint flickers against the dark pupil of a steel-blue eye.',
      colors: ['#789ab2', '#192d45', '#c2ecff', '#f1fbff'],
      params: { ringDiameter: 0.48, pupilSize: 0.48, dilation: 0.07, wetness: 0.28, glints: 3, dustMotes: 0 },
      parts: { wash: { off: true }, catchlight: { off: true }, glints: { size: 1.9, colors: '#d3f3ff' } },
    },
    emeraldCloseUp: {
      about: 'Dramatic emerald macro close-up: huge glossy green iris with a wide ring catchlight and rich corneal sheen.',
      colors: ['#36d98a', '#135c47', '#c8ff6b', '#f5fff8'],
      params: { eyeRadius: 1.75, ringDiameter: 0.95, pupilSize: 0.46, wetness: 1.0, glints: 14, dustMotes: 16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
