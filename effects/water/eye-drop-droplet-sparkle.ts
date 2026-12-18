import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { beadLensWarp, glassThimbleRim, lensBead, lensCaustic } from '../../shapes/water-eye-drop-droplet-sparkle.ts';

type Param =
  | 'beadSize'
  | 'fallSpeed'
  | 'tintCool'
  | 'lensStrength'
  | 'shrink'
  | 'sparkles'
  | 'rimWidth'
  | 'rippleSize';

/**
 * Eye drop droplet sparkle: a single clear bead slips from a curved glass thimble rim, bends light behind it
 * into a small lens as it accelerates through still air, shrinks slightly with speed, and finishes in a crisp
 * sparkle ring. `calm` is the reduced-motion version: no scene warp or camera zoom, gentler descent and soft glints.
 */
function eyeDrop(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const beadR = fx.p.beadSize * k;
  const speed = fx.p.fallSpeed;
  const tint = fx.p.tintCool;
  const lens = fx.p.lensStrength;
  const shrinkAmt = fx.p.shrink;
  const rimW = fx.p.rimWidth * k;
  const ripR = fx.p.rippleSize * k;

  // Vertical path: rim sits near +topY, bead falls smoothly through (0, 0) to botY.
  const dropSpan = 1.98 * (0.68 + 0.32 * speed);
  const topY = dropSpan * 0.52;
  const botY = -dropSpan * 0.48;

  // Timeline: form & swell on rim -> slip off at releaseAt -> accelerate down over fallDur -> finish at landAt.
  const releaseAt = Math.min(0.22, Math.max(0.11, 0.15 / Math.pow(speed, 0.35)));
  const fallDur = Math.min(0.54, Math.max(0.32, 0.45 / Math.pow(speed, 0.45)));
  const landAt = releaseAt + fallDur;
  const beadDur = landAt + 0.045;

  // Seeded organic variation so each seed has its own glint angles and slight rim shimmer offset.
  const raySpin = fx.rand.range(-0.35, 0.35);
  const burstRot = fx.rand.angle();
  const gleamShift = fx.rand.range(-0.08, 0.08);

  // Bead vertical position over its full lifetime (0..beadDur):
  // hangs and swells slightly below rim until releaseAt, then accelerates downward cleanly.
  const beadPosAt = (tSec: number): number => {
    if (tSec <= releaseAt) {
      const formU = clamp01(tSec / Math.max(releaseAt, 0.01));
      return topY - 0.16 - 0.18 * ease.in(formU);
    }
    const fallU = clamp01((tSec - releaseAt) / Math.max(fallDur, 0.01));
    // Gravity-accelerated descent: calm uses a smoother ease, full accelerates noticeably with speed.
    const dropK = calm ? ease.inOut(fallU) : 0.12 * fallU + 0.88 * fallU * fallU;
    return lerp(topY - 0.34, botY, dropK);
  };

  // Shrink curve as the bead gains speed, plus clean taper-out at the very end so flat themes never pop.
  const beadScaleAt = (tSec: number): number => {
    if (tSec <= releaseAt) {
      const formU = clamp01(tSec / Math.max(releaseAt, 0.01));
      return lerp(0.56, 1.0, ease.outCubic(formU));
    }
    const fallU = clamp01((tSec - releaseAt) / Math.max(fallDur, 0.01));
    const afterU = clamp01((tSec - landAt) / 0.045);
    const speedShrink = 1 - shrinkAmt * ease.in(fallU);
    const closeOut = 1 - ease.in(afterU);
    return Math.max(0, speedShrink * closeOut);
  };

  // 1. Glass thimble rim at the top: holds the pendant meniscus, snaps back as the bead slips free, then leaves cleanly.
  const rimDur = releaseAt + 0.3;
  const pinchU = releaseAt / rimDur;
  fx.shape(glassThimbleRim, {
    name: 'thimbleRim',
    dur: rimDur,
    pos: [gleamShift, topY + 0.14],
    size: [
      (u) => rimW * (flat ? keys([0, 0.7], [0.12, 1], [0.72, 1], [0.94, 0.22], [1, 0])(u) : keys([0, 0.78], [0.12, 1], [0.78, 1], [1, 0.88])(u)),
      (u) => (0.46 * k + 0.18 * beadR) * (flat ? keys([0, 0.7], [0.12, 1], [0.72, 1], [0.94, 0.22], [1, 0])(u) : 1),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? keys([0, 1], [0.92, 1], [1, 0]) : keys([0, 0], [0.1, 0.96], [0.64, 0.9], [1, 0]),
    glow: soft ? 0.55 : 0,
    p: {
      bend: 0.34,
      meniscus: (u) => {
        if (u <= pinchU) return lerp(0.3, 0.98, ease.in(u / Math.max(pinchU, 0.01)));
        const snap = clamp01((u - pinchU) / Math.max(0.2, 1 - pinchU));
        return Math.max(0, 0.98 * (1 - ease.outExpo(snap)));
      },
      tint,
      thick: 0.145,
      gleam: keys([0, 0.5], [pinchU, 1], [Math.min(1, pinchU + 0.22), 0.52], [1, 0.2]),
    },
  });

  // 2. Delicate slip-thread wake ribbon: stretches from the rim meniscus as the bead slips free, then snaps and tapers to 0.
  const wakeStart = releaseAt * 0.74;
  const wakeDur = fallDur * 0.74;
  fx.ribbon({
    name: 'wake',
    at: wakeStart,
    dur: wakeDur,
    segments: 12,
    path: (s, u) => {
      const tNow = wakeStart + u * wakeDur;
      const headY = beadPosAt(tNow) + beadR * 0.26;
      const tailAnchor = lerp(topY - 0.16, headY + beadR * 0.9, ease.outCubic(clamp01((u - 0.18) / 0.82)));
      return [0, lerp(tailAnchor, headY, s)];
    },
    head: keys([0, 0.2], [0.22, 1], [1, 1]),
    tail: keys([0, 0], [0.24, 0.06], [0.84, 0.86], [1, 1]),
    width: (u) => beadR * 0.34 * keys([0, 0.35], [0.2, 1], [0.72, 0.4], [1, 0])(u),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0.85], [0.68, 0.75], [1, 0]),
    glow: soft ? 0.65 : 0,
  });

  // 3. The hero clear glass/water bead: swells on the rim, elongates on detach, bends light, shrinks with speed.
  fx.shape(lensBead, {
    name: 'bead',
    dur: beadDur,
    pos: (u) => [0, beadPosAt(u * beadDur)],
    size: (u) => {
      const s = beadR * 1.18 * beadScaleAt(u * beadDur);
      return flat && s < 0.06 ? 0 : s;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.08, 1], [0.9, 1], [1, 0]),
    glow: soft ? 0.45 : 0,
    p: {
      stretch: (u) => {
        const tSec = u * beadDur;
        if (tSec <= releaseAt) return lerp(0.12, 0.56, ease.in(tSec / Math.max(releaseAt, 0.01)));
        const fallU = clamp01((tSec - releaseAt) / Math.max(fallDur, 0.01));
        // Elongated right after pinch-off, then tightens into a taut round bead as it accelerates and shrinks.
        return lerp(0.56, 0.14, ease.outCubic(fallU));
      },
      tint,
      lens,
      gleam: keys([0, 0.65], [0.35, 1], [0.7, 0.95], [1, 0.5]),
      scale: 0.84,
    },
  });

  // 4. Optical lens caustic & scene warp riding on top of/around the falling bead so its specular star-glints sparkle crisply!
  const lensAt = releaseAt * 0.9;
  const lensDur = landAt - lensAt + 0.05;
  const lensBox = beadR * (1.2 + 0.55 * lens);
  fx.shape(lensCaustic, {
    name: 'lens',
    at: lensAt,
    dur: lensDur,
    pos: (u) => [0, beadPosAt(lensAt + u * lensDur)],
    size: (u) => {
      const tSec = lensAt + u * lensDur;
      const pulseIn = keys([0, 0.35], [0.22, 1], [0.76, 0.92], [0.95, 0.2], [1, 0])(u);
      return lensBox * Math.max(0, beadScaleAt(tSec) * 0.35 + 0.65) * pulseIn;
    },
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    alpha: flat ? keys([0, 1], [0.9, 1], [1, 0]) : keys([0, 0], [0.16, 0.94], [0.74, 0.88], [1, 0]),
    glow: soft ? 0.9 : 0,
    p: {
      radius: ramp(0.62, 0.78, ease.outCubic),
      ringW: flat ? keys([0, 0.09], [0.55, 0.09], [0.92, 0.04], [1, 0]) : ramp(0.095, 0.055),
      rays: (u) => (0.34 + 0.62 * clamp01(lens / 1.4)) * keys([0, 0.24], [0.42, 1], [0.82, 0.62], [1, 0])(u),
      tint,
      spin: ramp(raySpin, raySpin + (calm ? 0.14 : 0.48), ease.out),
    },
  });

  // Real convex glass-lens refraction warp on hosts that hand over the scene image (omitted in reduced motion).
  if (!calm) {
    fx.post(beadLensWarp, {
      name: 'lens',
      anchored: true,
      at: lensAt,
      dur: lensDur,
      alpha: keys([0, 0], [0.16, 1], [0.8, 0.95], [1, 0]),
      fallback: 'none',
      p: {
        offsetY: (u) => beadPosAt(lensAt + u * lensDur),
        radius: (u) => beadR * (1.1 + 0.45 * lens) * Math.max(0.35, beadScaleAt(lensAt + u * lensDur)),
        strength: 0.15 * lens,
      },
    });
  }

  // 5. Cool highlight sparkles & micro-droplets: real gravity so forces (gravity: 0, wind, floor) reach them naturally.
  const nSpark = fx.p.sparkles * fx.intensity;
  if (nSpark >= 1) {
    const moteSize = flat
      ? keys([0, 0.35], [0.22, 1], [0.7, 0.52], [0.701, 0])
      : keys([0, 0.3], [0.2, 1], [0.75, 0.55], [1, 0]);
    const sparkSize = flat
      ? keys([0, 0.25], [0.28, 1], [0.7, 0.5], [0.701, 0])
      : bump(0.3);

    // Fine falling micro-droplets shed as the bead slips from the rim and accelerates through the air.
    const dropCount = Math.max(1, nSpark * 0.55);
    fx.sprites({
      name: 'sparkles',
      sprite: 'mote',
      at: releaseAt * 0.85,
      count: dropCount,
      emit: fallDur * 0.62,
      life: [0.26, 0.42],
      from: { shape: 'line', from: [0, topY - 0.3], to: [0, lerp(topY - 0.32, botY, 0.58)] },
      dir: -Math.PI / 2,
      spread: 1.8,
      speed: calm ? [0.3, 0.75] : [0.6, 1.55],
      drag: 2.4,
      gravity: 4.8 * speed,
      size: pixel ? [0.06, 0.085] : [0.06, 0.1],
      sizeOver: moteSize,
      color: ['primary', 'secondary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? 1 : fade(0.08, 0.38),
      glow: soft ? 0.78 : 0,
    });

    // Crisp cool star-glints catching the refracted light around the bead and its finish.
    const glintCount = Math.max(1, nSpark * 0.6);
    const z = pixel ? 0.65 : 1;
    fx.sprites({
      name: 'sparkles',
      sprite: 'flare',
      at: releaseAt * 0.95,
      count: glintCount,
      emit: fallDur * 0.76,
      life: [0.22, 0.36],
      from: { shape: 'line', from: [0, topY - 0.25], to: [0, botY + 0.1] },
      spread: 6.28,
      speed: calm ? [0.35, 0.85] : [0.75, 1.75],
      drag: 3.4,
      gravity: 2.2 * speed,
      size: [0.13 * z, 0.23 * z],
      sizeOver: sparkSize,
      rot: pixel ? 0 : [0, 1.57],
      spin: pixel ? 0 : [-2.4, 2.4],
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.96,
      alphaOver: flat ? 1 : fade(0.06, 0.4),
      glow: soft ? 0.95 : 0,
    });
  }

  // 6. Finish ripple & crisp pinpoint sparkle where the bead completes its fall (finishes cleanly before 0.85 s).
  const ripDur = Math.max(0.16, Math.min(0.24, 0.88 - landAt));
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripple',
      space: 'ground',
      at: landAt,
      dur: ripDur,
      pos: [0, botY],
      size: ripR * 0.68,
      color: 'accent',
      color2: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.14, 0.9, ease.outCubic),
        width: keys([0, 0.24], [0.52, 0.15], [0.8, 0.08], [0.86, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple',
      space: 'ground',
      at: landAt,
      dur: ripDur,
      pos: [0, botY],
      size: ripR * 0.68,
      color: 'accent',
      color2: 'primary',
      alpha: keys([0, 0.95], [0.25, 0.9], [0.85, 0], [1, 0]),
      glow: 0.82,
      p: { radius: ramp(0.14, 0.92, ease.outCubic), width: ramp(0.18, 0.025, ease.out) },
    });
  }

  // Crisp 4-point pinpoint sparkle flash right as the falling bead finishes.
  const popDur = Math.min(0.14, ripDur * 0.62);
  fx.shape(burst, {
    name: 'ripple',
    at: landAt,
    dur: popDur,
    pos: [0, botY],
    size: flat
      ? (u) => ripR * 0.44 * keys([0, 0.38], [0.28, 1], [0.76, 0.38], [0.88, 0], [1, 0])(u)
      : ramp(ripR * 0.18, ripR * 0.46, ease.outExpo),
    rot: burstRot,
    color: 'accent',
    color2: 'core',
    alpha: flat ? 1 : keys([0, 0.95], [0.25, 1], [0.84, 0], [1, 0]),
    glow: soft ? 0.92 : 0,
    p: { spikes: 4, sharp: 2.5, inner: ramp(0.28, 0.08), jitter: 0.15 },
  });

  // Soft travelling light that peaks at pinch-off and mid-fall lens focus, then fades out cleanly.
  fx.light({
    name: 'lens',
    dur: Math.min(0.86, landAt + 0.16),
    pos: [0, 0],
    color: 'accent',
    intensity: keys([0, 0.25], [releaseAt / 0.86, 1.15], [(releaseAt + fallDur * 0.5) / 0.86, 1.38], [1, 0]),
    radius: 2.6 * k,
  });

  // Delicate timed sounds & subtle tactile focus feel.
  fx.sound('pop', { at: releaseAt, pitch: 1.55, volume: 0.45 });
  fx.sound('sparkle', { at: releaseAt + fallDur * 0.46, pitch: 1.25, volume: 0.55 });
  fx.sound('pop', { at: landAt, pitch: 1.9, volume: 0.35 });
  if (!calm) {
    fx.feel({ at: landAt, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'water.eye-drop-droplet-sparkle',
  title: 'Eye Drop Droplet Sparkle',
  category: 'water',
  kind: 'drops',
  objects: ['thimbleRim'],
  source: 'eye-drop-droplet-sparkle/thimble-glass-bead-fall',
  use: 'A single clear droplet slips from a glass rim, bends light into a small lens as it drops, and finishes with a crisp sparkle; ideal for water drops, soothing heals, or clean cooldown refresh feedback.',
  find: {
    en: ['eye drop', 'droplet', 'water bead', 'glass bead', 'dewdrop', 'droplet sparkle', 'lens drop', 'refresh drop', 'water drip'],
    zh: ['滴眼液', '水滴', '清澈水珠', '露珠闪光', '折射水滴', '冷却刷新'],
  },
  events: ['water.splash', 'ui.ready', 'debuff.clear', 'pickup.health'],
  timing: 'once',
  duration: 0.95,
  extent: 2.0,
  extentMax: 3.1,
  elemental: true,
  needs: ['scene-image'],
  params: {
    beadSize: { default: 0.5, min: 0.24, max: 0.74, about: 'Radius of the clear glass bead in units as it slips from the thimble rim.' },
    fallSpeed: { default: 1, min: 0.55, max: 1.65, about: 'How briskly the bead falls and how far it drops; higher values drop faster and further.' },
    tintCool: { default: 0.55, min: 0, max: 1, about: 'Balance of cool secondary glass shading across the bead and rim: 0 leans bright main tint, 1 deepens cool glass.' },
    lensStrength: { default: 0.75, min: 0.25, max: 1.4, about: 'Strength and span of the optical lens caustic arcs, star glints and background refraction around the falling bead.' },
    shrink: { default: 0.32, min: 0.08, max: 0.55, about: 'How much the bead tightens and shrinks as it gains speed during the fall.' },
    sparkles: { default: 10, min: 0, max: 22, about: 'How many cool highlight sparkles and micro-droplets glint along the fall; 0 for none.' },
    rimWidth: { default: 0.88, min: 0.5, max: 1.55, about: 'Half-width of the curved glass thimble rim at the top, in units.' },
    rippleSize: { default: 1.15, min: 0.5, max: 1.9, about: 'Scale of the refractive sparkle ring where the falling bead finishes.' },
  },
  variants: {
    dew: {
      about: 'A cool morning dewdrop in crisp aqua-white with a fuller bead, unhurried fall and extra sparkling glints.',
      colors: ['#63e6ff', '#1b72b8', '#d8faff', '#ffffff'],
      speed: 0.82,
      params: { beadSize: 0.62, fallSpeed: 0.72, tintCool: 0.85, sparkles: 16, lensStrength: 1.05 },
    },
    mercury: {
      about: 'A heavy silver-violet quicksilver bead that drops briskly, shrinks little and lands in a tight crisp ring.',
      colors: ['#cfd9ee', '#607094', '#a4b8ff', '#ffffff'],
      glow: 1.35,
      params: { beadSize: 0.54, fallSpeed: 1.5, shrink: 0.1, tintCool: 0.9, sparkles: 5, rippleSize: 0.75 },
    },
    elixir: {
      about: 'A warm golden potion drop with a bright lens caustic and wide sparkle ripple, for soothing heals and pickups.',
      colors: ['#ffcf4a', '#d96b14', '#7dffb3', '#fff8d6'],
      scale: 1.12,
      params: { beadSize: 0.58, lensStrength: 1.22, sparkles: 18, rippleSize: 1.55, tintCool: 0.25 },
    },
    minimal: {
      about: 'A quiet, clean single bead with no trailing sparkles or landing ripple, for subtle UI refresh cues.',
      colors: ['#8ce8ff', '#3588cc', '#e0f7ff'],
      params: { beadSize: 0.38, fallSpeed: 1.15, sparkles: 0, rimWidth: 0.7, lensStrength: 0.55 },
      parts: { ripple: { off: true } },
    },
    tinySplash: {
      about: 'A fast, tiny water drop bursting into a crisp splash ring with short scattering droplets and brief white sparkles.',
      colors: ['#2ea8f0', '#0e4c8a', '#63d4ff', '#e8f9ff'],
      scale: 0.8,
      speed: 1.55,
      density: 1.35,
      glow: 0.75,
      params: { beadSize: 0.34, fallSpeed: 1.6, tintCool: 0.65, lensStrength: 0.3, shrink: 0.45, sparkles: 22, rippleSize: 1.5 },
      parts: { thimbleRim: { off: true }, wake: { off: true }, lens: { off: true }, bead: { size: 0.85 }, ripple: { size: 1.15 } },
    },
    icicleDrip: {
      about: 'A crystal-clear icy melt drop stretching loose without a glass rim, glinting with frosty blue-white sparkles as it drips into a small ring.',
      colors: ['#dff8ff', '#5bb8ed', '#b8eeff', '#ffffff'],
      speed: 0.88,
      glow: 1.2,
      params: { beadSize: 0.44, fallSpeed: 0.82, tintCool: 0.98, lensStrength: 0.95, shrink: 0.24, sparkles: 12, rippleSize: 0.9 },
      parts: { thimbleRim: { off: true }, bead: { stretch: [0.8, 1.24] }, wake: { size: 1.25 } },
    },
    mossDrip: {
      about: 'A slow, softly tinted mossy-green water drop sliding off a damp thread with gentle droplets and a quiet puddle ripple.',
      colors: ['#9fe3b4', '#2d6e46', '#d4f7df', '#f0fff4'],
      scale: 0.88,
      speed: 0.74,
      glow: 0.45,
      params: { beadSize: 0.46, fallSpeed: 0.62, tintCool: 0.72, lensStrength: 0.4, shrink: 0.16, sparkles: 6, rippleSize: 0.95 },
      parts: { thimbleRim: { off: true }, lens: { off: true }, wake: { colors: ['#529e69', '#255c3a', '#a8e6bc'] } },
    },
    leafDrop: {
      about: 'A clear water drop swelling on a curved green leaf edge, sliding free with crisp sunlit glints and landing in a clean water ripple.',
      colors: ['#56e0eb', '#187c8c', '#d2fbff', '#ffffff'],
      scale: 1.0,
      speed: 0.9,
      glow: 0.8,
      params: { beadSize: 0.48, fallSpeed: 0.92, tintCool: 0.45, lensStrength: 0.48, shrink: 0.24, sparkles: 9, rimWidth: 1.05, rippleSize: 1.15 },
      parts: {
        thimbleRim: { colors: ['#48bf56', '#1e7532', '#a8f593'], offset: [-0.13, 0.11], rotation: -0.18, size: 1.08 },
        bead: { size: 0.96, stretch: [0.84, 1.22] },
        lens: { size: 0.85 },
        wake: { colors: ['#62d482', '#26874a', '#d2ffde'], size: 1.25 },
      },
    },
    rainbowGlow: {
      about: 'A luminous iridescent droplet falling inside a soft rainbow prism glow, shedding bright multicolored sparkles and finishing in a vivid burst.',
      colors: ['#ff55d8', '#3ee4ff', '#ffe44d', '#ffffff'],
      speed: 0.88,
      density: 1.75,
      intensity: 1.05,
      glow: 1.45,
      params: { beadSize: 0.46, fallSpeed: 0.85, tintCool: 0.52, lensStrength: 1.35, shrink: 0.2, sparkles: 22, rippleSize: 1.3 },
      parts: {
        thimbleRim: { off: true },
        wake: { colors: ['#ffe44d', '#ff55d8', '#3ee4ff'], size: 1.15 },
        lens: { colors: ['#ffe866', '#4cebff', '#ff5cc8'], size: 1.25 },
        sparkles: { colors: ['#ff4d88', '#48ffa8', '#8c6bff', '#fff6a8'], size: 1.35 },
        ripple: { colors: ['#52ffaa', '#ff66d9', '#fff4a8'] },
      },
    },
    sunlitIcicle: {
      about: 'A crystal-clear melting ice drop catching warm golden light as it stretches and drips with bright sunlit glints and a luminous halo.',
      colors: ['#d8f6ff', '#4aaee8', '#ffe48f', '#fffdf2'],
      speed: 0.82,
      density: 1.4,
      glow: 1.55,
      params: { beadSize: 0.46, fallSpeed: 0.76, tintCool: 0.78, lensStrength: 1.38, shrink: 0.2, sparkles: 19, rippleSize: 1.05 },
      parts: {
        thimbleRim: { off: true },
        bead: { stretch: [0.76, 1.3] },
        wake: { colors: ['#c8f2ff', '#6ac8f5', '#fff3c4'], size: 1.3 },
        lens: { colors: ['#ffe691', '#9be6ff', '#fff9db'], size: 1.26 },
        sparkles: { colors: ['#ffe382', '#94e6ff', '#ffbe55', '#ffffff'], size: 1.22 },
        ripple: { colors: ['#ffe89e', '#7ad4ff', '#ffffff'] },
      },
    },
    crystalBeads: {
      about: 'Luminous water drops swelling and crystallizing into clear diamond-aqua beads with prismatic glints and trailing crystal droplets.',
      colors: ['#c2f0ff', '#5478f0', '#dfbfff', '#ffffff'],
      speed: 0.78,
      density: 2.0,
      glow: 1.35,
      params: { beadSize: 0.62, fallSpeed: 0.68, tintCool: 0.85, lensStrength: 1.15, shrink: 0.08, sparkles: 22, rippleSize: 1.08 },
      parts: {
        thimbleRim: { off: true },
        bead: { size: 1.06, stretch: [0.98, 1.0] },
        wake: { colors: ['#d8f6ff', '#7ca6ff', '#f0e4ff'], size: 0.85 },
        lens: { colors: ['#eeddff', '#8cdfff', '#ffffff'], size: 1.04 },
        sparkles: { colors: ['#d4f4ff', '#82acff', '#e4c2ff', '#ffffff'], size: 1.02 },
        ripple: { colors: ['#c8ecff', '#a88cff', '#ffffff'] },
      },
    },
    tinyDrips: {
      about: 'Tiny blue water beads slip off a wet edge and fall in a loose trail without a splash.',
      colors: ['#38bce5', '#b4f7ff', '#155d91', '#256a97'],
      scale: 1.22,
      speed: 0.86,
      density: 1.45,
      glow: 0.65,
      params: { beadSize: 0.24, fallSpeed: 1.05, shrink: 0.18, sparkles: 20, rimWidth: 1.05 },
      parts: {
        thimbleRim: { colors: ['#3598ca', '#176398', '#9deaff'], stretch: [1, 0.72] },
        bead: { colors: ['#75daff', '#2389c7', '#b3efff'], size: 0.52 },
        wake: { size: 0.55 },
        lens: { off: true },
        sparkles: { size: 1.12, stretch: [0.85, 1.35] },
        ripple: { off: true },
      },
    },
  },
  build(fx) {
    eyeDrop(fx, false);
  },
  reduced(fx) {
    eyeDrop(fx, true);
  },
});
