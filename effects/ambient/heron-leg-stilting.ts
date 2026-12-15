import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { heronStilts } from '../../shapes/ambient-heron-leg-stilting.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'stretchLength'
  | 'jointDelay'
  | 'legTaper'
  | 'stanceWidth'
  | 'rippleReach'
  | 'lockClicks'
  | 'droplets'
  | 'marshMist';

const DURATION = 1.25;
const UP = Math.PI / 2;
const ROOM = 1.2;

/**
 * Shared builder for normal and reduced-motion plays. `calm` softens the joint-lock flare bursts, slows water
 * droplets and mist drift, and keeps the folding-rule stilt unfold and soft click sounds clear.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const H = fx.p.stretchLength * k;
  const delay = fx.p.jointDelay;
  const taper = fx.p.legTaper;
  const stance = fx.p.stanceWidth * k;
  const ripR = fx.p.rippleReach * k;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const puffBase = 1 / Math.sqrt(chunk);
  const lightSoft = soft && fx.look.backdrop === 'light';
  const clickCore: Role = lightSoft ? 'accent' : 'core';

  // Timing: unfold across 0..0.72 s, hold tall briefly 0.72..0.95 s, then settle cleanly out before 1.25 s.
  const unfoldDur = 0.72;
  const stiltDur = DURATION - 0.08;
  const stiltQuadH = H * 0.56;
  const stiltQuadW = Math.max(0.75 * k, stance * 1.45);
  const stiltCenterY = stiltQuadH * 0.88;

  // ---- 1. Shallow Marsh Water Ripples (`ripples`): concentric rings spreading from the wading feet.
  for (let i = 0; i < 2; i += 1) {
    const at = i === 0 ? 0.04 : 0.32;
    const dur = i === 0 ? 0.62 : 0.66;
    const size = ripR * (i === 0 ? 0.82 : 0.96);
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripples', space: 'ground', pos: [0, -0.02], at, dur, size,
        color: 'secondary', color2: 'primary', glow: 0,
        p: {
          radius: ramp(0.24, 0.92, ease.outCubic),
          width: keys([0, 0], [0.12, (pix ? 0.14 : 0.09) * Math.sqrt(chunk)], [0.64, (pix ? 0.1 : 0.06) * Math.sqrt(chunk)], [0.76, 0], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'ripples', space: 'ground', pos: [0, -0.02], at, dur, size: size * ROOM,
        color: 'secondary', color2: 'primary', glow: 0.68,
        alpha: keys([0, 0], [0.16, 0.74], [1, 0]),
        p: { radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.095 / ROOM, 0.022 / ROOM, ease.out), bloom: 0.65 },
      });
    }
  }

  // ---- 2. Articulated Folding-Rule Heron Stilts (`stilts`): unfolds joint by joint from crouch to full height.
  const openCurve = flat
    ? keys([0, 0.9], [0.06, 1], [0.72, 1], [0.88, 0.34], [0.95, 0], [1, 0])
    : keys([0, 0.85], [0.08, 1], [0.84, 1], [1, 0.86]);
  const STILT_MARGIN = 1.35;
  fx.shape(heronStilts, {
    name: 'stilts', pos: [0, stiltCenterY], dur: stiltDur, size: [stiltQuadW * STILT_MARGIN, stiltQuadH * STILT_MARGIN],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.48 : 0,
    alpha: flat ? 1 : keys([0, 0.55], [0.07, 1], [0.76, 1], [1, 0]),
    p: {
      progress: (u) => (u * stiltDur) / unfoldDur,
      delay,
      taper: pix ? Math.max(taper, 1.2) : taper,
      stance: Math.min(0.95, Math.max(0.32, stance / Math.max(stiltQuadW, 0.5))),
      open: openCurve,
    },
  });

  // ---- 3. Luminous Wading Shin Sheaths (`sheath`): twin upward light lines gliding up the unfolding stilts.
  const sheathDur = 0.8;
  const sheathW = (0.056 + 0.034 * taper) * (flat ? Math.sqrt(chunk) : 1);
  const legX = Math.min(0.44, Math.max(0.14, (stance / Math.max(stiltQuadW, 0.5)) * 0.46)) * stiltQuadW;
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'sheath', at: 0.05, dur: sheathDur,
      path: (s, u) => {
        const climb = ease.outCubic(u);
        const y = s * H * (0.28 + 0.68 * climb);
        const bow = Math.sin(s * Math.PI) * (1 - climb) * 0.1 * stiltQuadW;
        return [side * (legX + bow), y];
      },
      head: ramp(0.16, 1, ease.outCubic),
      tail: ramp(0, 1, ease.inCubic),
      width: flat
        ? keys([0, sheathW * 0.45], [0.18, sheathW], [0.76, sheathW * 0.48], [0.9, 0], [1, 0])
        : keys([0, sheathW * 0.3], [0.2, sheathW], [0.76, sheathW * 0.34], [0.92, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'secondary', clickCore],
      alpha: flat ? keys([0, 1], [0.899, 1], [0.9, 0]) : fall(0.5, ease.out),
      glow: soft ? 0.9 : 0,
      segments: 14,
    });
  }

  // ---- 4. Joint-Lock Click Flares (`clicks`): three soft bursts timed to lower, mid and upper hinges locking.
  if (fx.p.lockClicks >= 1) {
    const clickSize = pix ? [0.105, 0.165] as const : [0.115, 0.22] as const;
    const perJoint = Math.max(1, Math.round(fx.p.lockClicks / 3)) * n;
    const st = Math.min(0.85, Math.max(0.08, delay)) * 0.28;
    const lockTimes = [
      unfoldDur * (1 - 2 * st) * 0.85,
      unfoldDur * (st + (1 - 2 * st) * 0.85),
      unfoldDur * (2 * st + (1 - 2 * st) * 0.85),
    ];
    const lockHeights = [H * 0.32, H * 0.64, H * 0.94];
    for (let j = 0; j < 3; j += 1) {
      const tAt = Math.min(DURATION - 0.36, Math.max(0.08, lockTimes[j] ?? 0.3));
      const yAt = lockHeights[j] ?? H * 0.5;
      fx.sprites({
        name: 'clicks', sprite: 'flare', at: tAt, emit: 0.05,
        count: perJoint,
        life: [0.2, 0.3],
        from: { shape: 'line', from: [-legX, yAt], to: [legX, yAt] },
        speed: calm ? [0.15, 0.35] : [0.28, 0.72], drag: 3.5,
        size: clickSize,
        sizeOver: flat
          ? keys([0, 0.4], [0.22, 1], [0.68, 0.6], [0.72, 0])
          : keys([0, 0.2], [0.22, 1], [1, 0]),
        rot: pix ? 0 : [0, 1.5],
        spin: calm || pix ? 0 : [-1.5, 1.5],
        alphaOver: flat ? fade(0, 0) : fade(0.08, 0.42),
        color: [clickCore, 'accent', 'primary'],
        glow: 1,
      });
    }
  }

  // ---- 5. Marsh Water Droplets (`droplets`): wet drops sliding off the rising shins under real gravity.
  if (fx.p.droplets >= 1) {
    fx.sprites({
      name: 'droplets', sprite: 'drop', at: 0.08, emit: 0.5,
      count: fx.p.droplets * n,
      life: [0.28, 0.5],
      from: { shape: 'box', w: Math.max(0.45, legX * 2.2), h: H * 0.65, at: [0, H * 0.48] },
      dir: -UP, spread: 1.15,
      speed: calm ? [0.2, 0.5] : [0.4, 0.95],
      drag: 1.5,
      gravity: calm ? 1.8 : 3.6,
      size: [0.055, 0.092],
      aspect: [1.3, 2.0],
      sizeOver: flat
        ? keys([0, 0.5], [0.18, 1], [0.68, 0.6], [0.72, 0])
        : keys([0, 0.35], [0.18, 1], [0.8, 0.65], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.38),
      color: [clickCore, 'primary', 'secondary'],
      glow: soft ? 0.65 : 0,
    });
  }

  // ---- 6. Low Marsh Reed Mist (`mist`): soft damp puffs lifting off the shallows around the ankles.
  if (fx.p.marshMist >= 1) {
    fx.sprites({
      name: 'mist', sprite: 'puff', at: 0.06, emit: 0.32,
      count: fx.p.marshMist * n,
      life: [0.4, 0.68],
      from: { shape: 'ring', r: Math.max(legX * 1.45, ripR * 0.46), at: [0, 0.04] },
      dir: UP, spread: 1.75,
      speed: calm ? [0.16, 0.36] : [0.28, 0.64],
      drag: 1.8,
      gravity: -(calm ? 0.4 : 0.85),
      wobble: { amp: 0.07, freq: 1.4 },
      size: flat ? [0.13 * puffBase, 0.21 * puffBase] : [0.17 * puffBase, 0.28 * puffBase],
      sizeOver: flat
        ? keys([0, 0.45], [0.2, 1.05], [0.66, 0.6], [0.7, 0])
        : keys([0, 0.35], [0.25, 1.15], [1, 0.3]),
      rot: [0, 6.28],
      spin: [-0.8, 0.8],
      alpha: soft ? 0.58 : 1,
      alphaOver: flat ? fade(0, 0) : fade(0.16, 0.48),
      color: ['secondary', 'primary'],
      glow: soft ? 0.35 : 0,
    });
  }

  // ---- 7. Climbing Marsh Light, Subtle Stance Feel & Joint-Lock Sounds.
  fx.light({
    name: 'light', pos: [0, H * 0.5], dur: DURATION - 0.1, color: 'primary',
    intensity: keys([0, 0], [0.2, 0.8], [0.65, 1.1], [1, 0]),
    radius: H * 1.8,
  });
  if (!calm) {
    fx.feel({ at: 0.64, shake: 0.05, zoom: 0.015 });
  }
  fx.sound('whoosh', { volume: 0.42, pitch: 0.88 });
  fx.sound('pop', { at: 0.24, volume: 0.35, pitch: 1.08 });
  fx.sound('pop', { at: 0.46, volume: 0.38, pitch: 1.24 });
  fx.sound('sparkle', { at: 0.64, volume: 0.42, pitch: 1.38 });
}

export default defineEffect({
  id: 'ambient.heron-leg-stilting',
  title: 'Heron Leg Stilting',
  category: 'ambient',
  source: 'heron-leg-stilting/marsh-stilt-unfold',
  use: 'A wading shapeshifter unfolds its shins upward joint by joint into tall marsh stilts: play at the water edge beneath its feet.',
  find: {
    en: ['heron stilts', 'marsh stilt', 'leg stretch', 'shapeshift', 'wading bird', 'folding stilts', 'marsh ripples', 'joint unfold', 'stilt walk'],
    zh: ['苍鹭长腿', '沼泽高跷', '关节伸展', '变形涉水', '水纹', '伸腿变形'],
  },
  events: ['spawn', 'jump'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  center: [0, 0.72],
  // At max params (stretchLength 2.65, rippleReach 1.8, stanceWidth 0.95) stilts and ripples stay inside 2.85 units.
  extentMax: 2.85,
  elemental: true,
  params: {
    stretchLength: { default: 1.85, min: 1.0, max: 2.65, about: 'Full vertical height the jointed stilts unfold to above the water, in units.' },
    jointDelay: { default: 0.45, min: 0.1, max: 0.85, about: 'Stagger between each segment locking and the next unfolding: 0.1 opens together, 0.85 clicks sharply joint by joint.' },
    legTaper: { default: 1.0, min: 0.45, max: 1.75, about: 'Thickness and taper of the unfolding stilts: 0.45 is reed-thin, 1.75 sturdy carved stilts.' },
    stanceWidth: { default: 0.52, min: 0.28, max: 0.95, about: 'Horizontal spacing between the left and right wading stilts, in units.' },
    rippleReach: { default: 1.15, min: 0.55, max: 1.8, about: 'Radius of the shallow marsh water ripples spreading around the feet, in units.' },
    lockClicks: { default: 9, min: 0, max: 24, about: 'How many soft light flares pop as the stilt joints click into place; 0 for none.' },
    droplets: { default: 14, min: 0, max: 32, about: 'Marsh water droplets sliding off the rising shins under gravity; 0 for none.' },
    marshMist: { default: 8, min: 0, max: 22, about: 'Low marsh mist puffs rising from the water edge around the ankles; 0 for none.' },
  },
  variants: {
    greyHeron: {
      about: 'Classic dawn marsh heron: cool slate-grey stilts unfolding joint by joint with silver water drops and pale mist.',
      colors: ['#9cb4c9', '#3e536b', '#e6f7ff', '#ffffff'],
      params: { stretchLength: 2.1, jointDelay: 0.65, legTaper: 0.85, marshMist: 14, droplets: 18 },
      speed: 0.85,
    },
    reedSpirit: {
      about: 'Tall emerald marsh spirit: long, reed-thin stilts clicking sharply into lock with bright lantern-green joint glints.',
      colors: ['#56d99a', '#1b6652', '#d8ff70', '#f7fff2'],
      params: { stretchLength: 2.55, legTaper: 0.55, jointDelay: 0.78, lockClicks: 20, rippleReach: 1.55 },
    },
    quickStep: {
      about: 'A nimble shallow-water hop: compact stilts unfolding together smoothly with crisp ripples and no marsh mist.',
      scale: 0.82,
      speed: 1.3,
      params: { stretchLength: 1.25, jointDelay: 0.18, marshMist: 0, droplets: 10, lockClicks: 6 },
      parts: { mist: { off: true } },
    },
    sunsetCrane: {
      about: 'Golden dusk crane: tall warm amber-coral stilts rising over wide mirror ripples with shimmering droplets.',
      colors: ['#ff9852', '#6e2e4f', '#ffe875', '#fff9e6'],
      params: { stretchLength: 2.4, stanceWidth: 0.72, rippleReach: 1.75, droplets: 26, lockClicks: 14 },
      speed: 0.9,
    },
    bogGolem: {
      about: 'Heavy peat-marsh strider: thick carved stilts unfolding slowly with heavy mud droplets and thick rising fog.',
      colors: ['#82b86e', '#2f452d', '#c2e89c', '#f0fae8'],
      params: { legTaper: 1.65, stanceWidth: 0.82, marshMist: 20, droplets: 28, jointDelay: 0.55 },
      speed: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
