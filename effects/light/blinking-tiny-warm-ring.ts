import { clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { warmBlinkRing, warmRingGlints, warmRingHalo } from '../../shapes/blinking-tiny-warm-ring.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'radius'
  | 'thickness'
  | 'blinkRate'
  | 'duty'
  | 'restGlow'
  | 'echoReach'
  | 'glints'
  | 'embers';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps),
// and exact integer cycles for blinkRate 1..4 (0.5 to 2.0 Hz, well below the 3 Hz flash limit).
const PERIOD = 2;
const RELEASE = 0.45;
// Headroom inside quads so soft glows never touch a quad border.
const RING_UV = 0.60;
const GLINT_UV = 0.54;
const ECHO_ROOM = 1.2;

/** Periodic beat phase in [0, 1), repeating `beats` integer times per loop with exact u=0 / u=1 match. */
function beatPhase(u: number, beats: number, offset: number): number {
  const x = u * beats + offset;
  return x - Math.floor(x);
}

/**
 * Incandescent blink envelope over one beat (0..1):
 * crisp warm light-up, soft plateau across `duty`, then smooth thermal decay back to 0.
 * Strictly 0 at pu = 0 and pu = 1 for a seamless loop.
 */
function blinkEnvelope(pu: number, duty: number): number {
  if (pu <= 0 || pu >= 1) return 0;
  const rise = Math.min(0.16, duty * 0.34);
  const holdEnd = Math.min(0.84, Math.max(rise + 0.04, duty));
  const tailEnd = Math.min(0.96, holdEnd + Math.max(0.12, (1 - holdEnd) * 0.72));
  if (pu < rise) return ease.outCubic(pu / rise);
  if (pu <= holdEnd) return 1 - 0.08 * ((pu - rise) / Math.max(1e-4, holdEnd - rise));
  if (pu < tailEnd) {
    const t = (pu - holdEnd) / Math.max(1e-4, tailEnd - holdEnd);
    return 0.92 * (0.5 + 0.5 * Math.cos(t * Math.PI));
  }
  return 0;
}

/** Shared builder for full and reduced-motion versions so parts, colours and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.radius * (0.88 + 0.12 * k);
  const thick = fx.p.thickness;
  const beats = calm ? 1 : Math.max(1, Math.min(4, Math.round(fx.p.blinkRate)));
  const duty = fx.p.duty;
  const rest = fx.p.restGlow;
  const echoR = R * fx.p.echoReach;
  const glintCount = Math.round(fx.p.glints);
  const emberRate = fx.p.embers * fx.intensity * (calm ? 0.45 : 1);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Deterministic per-play variation in glint layout, filament highlight angle and blink starting beat.
  const glintPhase = fx.rand.next() * TAU;
  const shimmerPhase = fx.rand.next() * TAU;
  // Offset centres the first blink right near t=0 so previews and instant cues show a lively warm ring immediately,
  // while remaining strictly periodic across u=0 and u=1.
  const beatOffset = 0.14 + (fx.rand.next() - 0.5) * 0.1;

  const blinkAt = (u: number): number => {
    const pu = beatPhase(u, beats, beatOffset);
    const raw = blinkEnvelope(pu, duty);
    // Reduced motion replaces distinct blinking with a calm, shallow warm breath.
    return calm ? 0.42 + 0.24 * Math.sin(u * TAU) : raw;
  };

  // Use 'gold' for the warm main colour (warm amber-gold in every theme, and still follows 1-colour or list recolours);
  // when a part is individually recoloured, let its hot core follow that colour rather than turning white.
  const hot = (part: string): Role => (fx.recoloured(part, true) ? 'gold' : 'core');

  // Clean close curves on stop(): flat themes shrink solid shapes cleanly to 0 before release ends (no ghosts);
  // soft themes contract and dim cleanly before 0.74 of release.
  const shrinkShut = keys([0, 1], [0.08, 1.05], [0.58, 0], [1, 0]);
  const shrinkFast = keys([0, 1], [0.32, 0], [1, 0]);
  const fadeDim = keys([0, 1], [0.72, 0], [1, 0]);

  // ---- 1. Warm radial halo cushion behind the ring (plus host point light sharing the 'halo' part).
  const haloQuad = R * 2.0;
  const haloSpread = 0.82 + 0.38 * (thick / 0.19);
  fx.shape(warmRingHalo, {
    name: 'halo',
    size: haloQuad,
    color: 'secondary',
    color2: 'gold',
    color3: 'accent',
    glow: flat ? 0 : 0.48,
    p: {
      radius: 1 / 2.0,
      spread: Math.min(1.4, Math.max(0.65, haloSpread)),
      blink: blinkAt,
      rest,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.48, ease.in), alpha: fadeDim },
  });
  fx.light({
    name: 'halo',
    color: 'gold',
    radius: R * 3.4,
    intensity: (u) => (0.35 + 0.85 * lerp(rest, 1, blinkAt(u))) * (0.85 + 0.15 * k),
    close: { alpha: fadeDim },
  });

  // ---- 2. Echo ripple ring emitted on each blink beat (or gentle breathing outer hairline in reduced motion).
  if (calm) {
    const calmQuad = echoR * 0.88 * ECHO_ROOM;
    const calmW = Math.max(0.06, Math.min(0.14, thick * 0.42)) * (pix ? 1.18 : 1);
    if (flat) {
      fx.shape(solidRing, {
        name: 'echo',
        size: calmQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0,
        p: {
          radius: (u) => (0.76 + 0.04 * blinkAt(u)) / ECHO_ROOM,
          width: (u) => (calmW + 0.015 * blinkAt(u)) / ECHO_ROOM,
        },
        close: { size: keys([0, 1], [0.46, 1], [0.56, 0], [1, 0]), p: { width: keys([0, 1], [0.46, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'echo',
        size: calmQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0.58,
        alpha: (u) => 0.36 + 0.24 * blinkAt(u),
        p: {
          radius: (u) => (0.76 + 0.04 * blinkAt(u)) / ECHO_ROOM,
          width: calmW / ECHO_ROOM,
          bloom: 0.72,
        },
        close: { alpha: fadeDim },
      });
    }
  } else {
    const echoQuad = echoR * ECHO_ROOM;
    const startFrac = Math.min(0.76, (R * 1.06) / echoR);
    // Active window within each beat: launches right as the blink lights up and clears cleanly before the next beat.
    const echoU = (u: number): number => {
      const pu = beatPhase(u, beats, beatOffset);
      if (pu < 0.06 || pu > 0.86) return -1;
      return (pu - 0.06) / 0.80;
    };
    const baseW = Math.min(0.18, Math.max(0.088, thick * 0.5)) * (pix ? 1.18 : 0.85 + 0.15 * chunk);
    if (flat) {
      const cutW = pix ? 0.072 : 0.046;
      fx.shape(solidRing, {
        name: 'echo',
        size: echoQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0,
        p: {
          radius: (u) => {
            const w = echoU(u);
            if (w < 0) return startFrac / ECHO_ROOM;
            return lerp(startFrac, 0.94, ease.outCubic(w)) / ECHO_ROOM;
          },
          width: (u) => {
            const w = echoU(u);
            if (w < 0 || w > 0.88) return 0;
            const val = (baseW * (1 - 0.68 * ease.in(w))) / ECHO_ROOM;
            return val < cutW / ECHO_ROOM ? 0 : val;
          },
        },
        close: { size: keys([0, 1], [0.46, 1], [0.56, 0], [1, 0]), p: { width: keys([0, 1], [0.46, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'echo',
        size: echoQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0.72,
        alpha: (u) => {
          const w = echoU(u);
          if (w < 0) return 0;
          return keys([0, 0], [0.12, 0.9], [0.64, 0.5], [1, 0])(w);
        },
        p: {
          radius: (u) => {
            const w = echoU(u);
            if (w < 0) return startFrac / ECHO_ROOM;
            return lerp(startFrac, 0.94, ease.outCubic(w)) / ECHO_ROOM;
          },
          width: (u) => {
            const w = echoU(u);
            if (w < 0) return 0.01;
            return lerp(baseW, baseW * 0.28, ease.out(w)) / ECHO_ROOM;
          },
          bloom: 0.75,
        },
        close: { alpha: fadeDim },
      });
    }
  }

  // ---- 3. Hero blinking tiny warm ring (gold body, secondary outer ember bevel, hot core inner filament).
  const ringQuad = R / RING_UV;
  // Width in UV units; keep pixel themes slightly fuller so diagonal segments stay continuous at small sizes.
  const uvWidth = RING_UV * thick * (pix ? 1.2 : 0.92 + 0.08 * chunk);
  fx.shape(warmBlinkRing, {
    name: 'ring',
    size: ringQuad,
    color: 'gold',
    color2: 'secondary',
    color3: hot('ring'),
    glow: flat ? 0 : 0.72,
    p: {
      radius: RING_UV,
      width: Math.min(0.28, Math.max(0.06, uvWidth)),
      blink: blinkAt,
      rest,
      phase: shimmerPhase,
      solid: flat ? 1 : 0,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.32, ease.in), alpha: fadeDim },
  });

  // ---- 4. Crisp 4-point star glints twinkling on the ring rim at each blink peak.
  if (glintCount > 0) {
    const glintQuad = R / GLINT_UV;
    const glintSize = Math.min(0.15, Math.max(0.082, 0.085 + 0.14 * thick)) * (pix ? 1.15 : 1);
    fx.shape(warmRingGlints, {
      name: 'glints',
      size: glintQuad,
      color: 'accent',
      color2: hot('glints'),
      color3: 'gold',
      glow: flat ? 0 : 0.76,
      p: {
        radius: GLINT_UV,
        count: glintCount,
        blink: blinkAt,
        size: glintSize,
        phase: glintPhase,
        solid: flat ? 1 : 0,
      },
      close: flat ? { size: shrinkShut } : { size: ramp(1, 0.25, ease.in), alpha: fadeDim },
    });
  }

  // ---- 5. Tiny buoyant warm embers drifting softly upward off the ring.
  // Longest life (0.5 s) divides PERIOD (2 s) cleanly so the looping stream closes with zero seam.
  if (emberRate > 0) {
    const moteScale = flat ? 0.66 : 1;
    const minSize = Math.max(0.052, R * 0.14) * moteScale;
    const maxSize = Math.max(0.078, R * 0.21) * moteScale;
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      rate: emberRate,
      life: [0.25, 0.5],
      from: { shape: 'ring', r: R * 1.08 },
      speed: calm ? [0.1, 0.22] : [0.18, 0.38],
      gravity: -1.15,
      drag: 2.8,
      size: [minSize, maxSize],
      sizeOver: flat ? keys([0, 0.45], [0.2, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.3], [0.22, 1], [0.74, 0.68], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.36),
      color: ['accent', 'gold', 'secondary'],
      glow: 0.72,
      close: { size: shrinkFast },
    });
  }

  // Soft warm chime on blink onset (kept in reduced motion) and gentle pop on stop().
  fx.sound('sparkle', { at: 0, volume: 0.32, pitch: 1.25 });
  fx.sound('pop', { when: 'stop', volume: 0.42, pitch: 1.15 });
}

export default defineEffect({
  id: 'light.blinking-tiny-warm-ring',
  title: 'Blinking tiny warm ring',
  category: 'light',
  use: 'A compact warm glowing ring that blinks steadily with a soft halo, delicate echo ripple and rim glints; place on an interactable spot, hearth marker, standby indicator or tiny warm point of interest and stop when cleared.',
  find: {
    en: [
      'blinking tiny warm ring',
      'tiny warm ring',
      'blinking warm ring',
      'small blinking ring',
      'warm indicator ring',
      'blinking ember ring',
      'tiny glowing ring',
      'warm standby ring',
      'warm ping ring',
      'mini gold ring pulse',
    ],
    zh: ['闪烁暖色小环', '暖光闪烁圆环', '微小暖色光环', '闪烁提示环', '金色指示小环', '暖光呼吸环'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 0.85,
  extentMax: 1.7,
  elemental: false,
  kind: 'rings',
  objects: [],
  params: {
    radius: {
      default: 0.36,
      min: 0.2,
      max: 0.62,
      about: 'Radius of the tiny warm ring in units; 0.36 reads as a delicate compact indicator ring.',
    },
    thickness: {
      default: 0.19,
      min: 0.11,
      max: 0.36,
      about: 'Thickness of the glowing ring band as a share of its radius.',
    },
    blinkRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of warm blinks per 2 s loop (0.5 to 2 Hz); rounded to a whole number for a seamless cycle.',
    },
    duty: {
      default: 0.44,
      min: 0.24,
      max: 0.76,
      about: 'Share of each blink beat spent warmly lit before settling back to its resting ember glow.',
    },
    restGlow: {
      default: 0.16,
      min: 0.06,
      max: 0.5,
      about: 'Warm ember glow kept on the ring between blinks.',
    },
    echoReach: {
      default: 1.62,
      min: 1.2,
      max: 2.15,
      about: 'How far each blink echo ring expands outward, as a multiple of the ring radius.',
    },
    glints: {
      default: 4,
      min: 0,
      max: 8,
      about: 'Number of 4-point star glints twinkling on the ring rim at each blink peak; 0 for none. Rounded to a whole number.',
    },
    embers: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Tiny warm motes drifting upward off the ring per second; 0 for none.',
    },
  },
  variants: {
    cornerFlash: {
      about: 'A single white light flashes in the upper right corner once a second.',
      colors: ['#ffffff', '#8993a3', '#ffffff', '#ffffff'],
      params: { radius: 0.23, thickness: 0.36, blinkRate: 2, duty: 0.24, restGlow: 0.06, glints: 8, embers: 0 },
      parts: {
        halo: { offset: [0.56, 0.56], size: 0.88 },
        echo: { off: true },
        ring: { offset: [0.56, 0.56], size: 0.48 },
        glints: { offset: [0.56, 0.56], size: 0.24 },
      },
      intensity: 1.6,
      glow: 2,
      volume: 0,
    },
    orangeDots: {
      about: 'Eight orange dots blink together in a circle around an empty center.',
      colors: ['#ff6b00', '#8a3200', '#351000', '#ff7200'],
      params: { radius: 0.46, thickness: 0.13, blinkRate: 2, duty: 0.4, restGlow: 0.06, glints: 8, embers: 0 },
      parts: {
        halo: { off: true },
        echo: { off: true },
        ring: { colors: ['#391d13', '#200f08', '#361707', '#502309'] },
      },
      glow: 0.2,
      volume: 0,
    },
    cellFade: {
      about: 'A tiny green cell light fades between slow pulses.',
      colors: ['#51ff9d', '#00745a', '#14cc86', '#effff8'],
      params: { radius: 0.21, thickness: 0.36, blinkRate: 1, duty: 0.24, restGlow: 0.06, glints: 0, embers: 0 },
      parts: { echo: { off: true }, ring: { size: 0.45 } },
      glow: 1.4,
      volume: 0,
    },
    whitePops: {
      about: 'Tiny white rings pop in quick succession with an expanding outer ripple.',
      colors: ['#ffffff', '#cad6e4', '#ffffff', '#ffffff'],
      params: {
        radius: 0.22,
        thickness: 0.2,
        blinkRate: 4,
        duty: 0.24,
        restGlow: 0.06,
        echoReach: 2.15,
        glints: 0,
        embers: 0,
      },
      parts: { halo: { off: true } },
      glow: 0.45,
    },
    candlelit: {
      about: 'Slow, cozy one-beat honey-amber ring with a plush band, soft rest glow and abundant rising motes.',
      colors: ['#ffbe42', '#b84a14', '#ffe58a', '#fff6d6'],
      params: { blinkRate: 1, duty: 0.68, restGlow: 0.42, thickness: 0.3, embers: 18 },
    },
    urgentPing: {
      about: 'Brisk four-beat coral-gold alert ring with sharp blinks, wide echo ripples and six bright rim glints.',
      colors: ['#ff5e3a', '#99221a', '#ffd24a', '#fff2cc'],
      params: { blinkRate: 4, duty: 0.3, restGlow: 0.1, echoReach: 2.05, glints: 6 },
    },
    pinpoint: {
      about: 'Ultra-compact minimalist standby indicator ring with fine wire width, no rim glints and no drifting embers.',
      colors: ['#ffd966', '#cc7a19', '#ff9f43', '#fffbe6'],
      params: { radius: 0.24, thickness: 0.13, glints: 0, embers: 0, echoReach: 1.32 },
      parts: { glints: { off: true }, embers: { off: true } },
      volume: 0.5,
    },
    hearthJewel: {
      about: 'Luminous rose-copper ring with eight crisp rim glints, lush warm halo and generous floating embers.',
      colors: ['#ff9a62', '#8f2d45', '#ffe07d', '#fff4e0'],
      params: { radius: 0.5, thickness: 0.28, glints: 8, restGlow: 0.34, embers: 16 },
      glow: 1.2,
    },
    frostSignet: {
      about: 'Cool ice-cyan and sapphire blinking indicator ring for chilly UI markers or crystal switches.',
      colors: ['#5ce1ff', '#2458a8', '#b8f3ff', '#f2fdff'],
      params: { blinkRate: 2, thickness: 0.18, echoReach: 1.9, glints: 4, embers: 12 },
    },
    emberCircle: {
      about: 'Pulsing fiery embers rising and glowing inside a warm light circle.',
      colors: ['#ffe699', '#c94312', '#ff6a14', '#fff7db'],
      params: {
        radius: 0.21,
        thickness: 0.13,
        blinkRate: 3,
        duty: 0.4,
        restGlow: 0.24,
        echoReach: 1.2,
        glints: 0,
        embers: 24,
      },
      parts: {
        echo: { off: true },
        glints: { off: true },
        ring: { size: 2.55, colors: ['#ffebb3', '#e8962e', '#fff4cc', '#ffffff'] },
        halo: { size: 1.85, colors: ['#ff4e0a', '#b82500', '#ff9d26', '#ffe680'] },
        embers: { size: 1.65, offset: [0, 0.1], colors: ['#ff5e0e', '#ff2a00', '#ffbe33', '#fff2b3'] },
      },
      density: 2.6,
      glow: 1.3,
    },
    towerBeacon: {
      about: 'A red obstruction light blinks every two seconds to mark a tower for passing aircraft.',
      colors: ['#ff2518', '#bf0008', '#ff3016', '#ffe6d4'],
      params: { radius: 0.26, thickness: 0.36, blinkRate: 1, duty: 0.28, restGlow: 0.06, glints: 8, embers: 0 },
      parts: { echo: { off: true }, ring: { size: 0.48 }, halo: { size: 0.72 }, glints: { size: 0.24 } },
      intensity: 1.5,
      glow: 2,
      volume: 0,
    },
    brassHoleGlint: {
      about: 'A tiny polished brass hole rim catching crisp golden glints of light.',
      colors: ['#cfa03c', '#45290b', '#ffe699', '#fffbe6'],
      scale: 0.72,
      params: {
        radius: 0.21,
        thickness: 0.36,
        blinkRate: 1,
        duty: 0.28,
        restGlow: 0.5,
        echoReach: 1.2,
        glints: 2,
        embers: 0,
      },
      parts: {
        halo: { off: true },
        echo: { off: true },
        embers: { off: true },
        glints: { rotation: 0.48 },
      },
      glow: 0.2,
      volume: 0.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
