import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { hexGlyphRim, hollowBasin, sulphurPool } from '../../shapes/smoke-sulphur-yellow-haze-hex.ts';

type Params =
  | 'poolDepth'
  | 'tintStrength'
  | 'spillRate'
  | 'hollowWidth'
  | 'hillScale'
  | 'sigilStrength'
  | 'spillPuffs'
  | 'pollenRate';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Two seconds: whole frame count at 12 fps (pixel) and 15 fps (toon), so stepped loops never stutter.
const PERIOD = 2;
// Mist sinks in and fills the hollow over OPEN seconds.
const OPEN = 0.42;
// Close / release duration after stop().
const RELEASE = 0.65;
// Close curve reaches zero cleanly before stepped themes quantize the final frames.
const GONE = 0.78;

/** Clean shrink-and-drain close curve (0 at stop, 1 at end of release) with flat-theme zero cutoff. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14
      ? 1 + 0.06 * ease.out(e / 0.14)
      : 1.06 * (1 - ease.inCubic(clamp01((e - 0.14) / (GONE - 0.14))));
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const depth = fx.p.poolDepth;
  const tint = fx.p.tintStrength;
  const spills = Math.round(fx.p.spillRate);
  const W = fx.p.hollowWidth;
  const hillS = fx.p.hillScale;
  const sigilS = fx.p.sigilStrength;
  const k = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';

  const streamPaint: readonly Role[] = onLight ? ['primary', 'accent', 'secondary'] : ['primary', 'accent', 'core'];
  const puffPaint: readonly Role[] = onLight ? ['primary', 'secondary', 'accent'] : ['primary', 'accent', 'secondary'];
  const pollenPaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent', 'primary'];

  const shut = closeScale(flat);
  const introAlpha = flat ? 1 : fade(0.18, 0);
  const shrinkSprites = { size: keys([0, 1], [0.35, 0]) };

  const basinY = 0.14;
  const poolY = 0.12;
  const rimY = poolY - 0.24 * W * 0.65;

  // Periodic local 0..1 spill surge cycle (integer `spills` cycles per 2 s period so loop wraps seamlessly).
  const spillCycle = (u: number, offset: number): number => {
    const raw = (u * spills + offset) % 1;
    return raw < 0 ? raw + 1 : raw;
  };

  // ---- 1. Twin shadowed flanking hills cradling the sunken hollow ----
  if (hillS > 0) {
    const hSize = W * 1.32;
    fx.shape(hollowBasin, {
      name: 'hollowHills', loop: false, dur: OPEN, pos: [0, basinY],
      size: (u) => hSize * (0.35 + 0.65 * ease.outCubic(u)),
      color: 'secondary', color2: 'primary', color3: 'accent',
      glow: soft ? 0.16 : 0, alpha: introAlpha,
      p: { hills: hillS, tint: (u) => tint * (0.4 + 0.6 * u), bloom: soft ? 0.32 : 0 },
    });
    fx.shape(hollowBasin, {
      name: 'hollowHills', at: OPEN, pos: [0, basinY],
      size: hSize,
      color: 'secondary', color2: 'primary', color3: 'accent',
      glow: soft ? 0.16 : 0,
      p: { hills: hillS, tint, bloom: soft ? 0.32 : 0 },
      close: { size: shut },
    });
  }

  // ---- 2. Hero thick still sulphur curse-mist pool filling the hollow ----
  const pSize = W * 1.24;
  fx.shape(sulphurPool, {
    name: 'hazePool', loop: false, dur: OPEN, pos: [0, poolY],
    size: (u) => pSize * (0.42 + 0.58 * ease.outCubic(u)),
    color: 'primary', color2: 'accent', color3: 'secondary',
    glow: soft ? 0.34 + 0.14 * Math.min(1.5, tint) : 0,
    alpha: introAlpha,
    p: {
      depth: (u) => 0.25 + (depth - 0.25) * ease.outCubic(u),
      tint,
      phase: 0,
      bloom: soft ? 0.8 : 0,
    },
  });
  fx.shape(sulphurPool, {
    name: 'hazePool', at: OPEN, pos: [0, poolY],
    size: pSize,
    color: 'primary', color2: 'accent', color3: 'secondary',
    glow: soft ? 0.34 + 0.14 * Math.min(1.5, tint) : 0,
    p: {
      depth: (u) => depth + (calm ? 0 : 0.055 * Math.sin(u * TAU * spills)),
      tint: (u) => tint * (0.94 + 0.1 * Math.sin(u * TAU * spills)),
      phase: (u) => (calm ? 0 : u * TAU),
      bloom: soft ? 0.8 : 0,
    },
    close: { size: shut },
  });

  // ---- 3. Hovering marsh-hex sigils and mist-tide arc above the flat pool surface ----
  if (sigilS > 0) {
    const sSize = W * 0.94;
    const sPosY = poolY + 0.28 + depth * 0.14;
    fx.shape(hexGlyphRim, {
      name: 'hexRunes', loop: false, dur: OPEN, pos: [0, sPosY],
      size: (u) => sSize * (0.3 + 0.7 * ease.outBack(u)),
      color: 'accent', color2: 'primary', color3: 'secondary',
      glow: soft ? 0.65 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.45, 0.9], [1, 1]),
      p: { strength: sigilS, phase: 0, bloom: soft ? 0.85 : 0 },
    });
    fx.shape(hexGlyphRim, {
      name: 'hexRunes', at: OPEN, pos: [0, sPosY],
      size: sSize,
      color: 'accent', color2: 'primary', color3: 'secondary',
      glow: soft ? 0.65 : 0,
      p: {
        strength: sigilS,
        phase: (u) => (calm ? 0 : u * TAU),
        bloom: soft ? 0.85 : 0,
      },
      close: { size: shut },
    });
  }

  // ---- 4. Three pale sulphur mist streams spilling over the front lip and trickling down the slope ----
  const laneOffsets = [-0.22, 0, 0.22] as const;
  const phaseOffsets = [0, 0.33, 0.66] as const;
  for (let i = 0; i < laneOffsets.length; i++) {
    const laneX = laneOffsets[i]! * W;
    const pOff = phaseOffsets[i]!;
    const dropLen = (1.02 + 0.26 * depth) * (0.82 + 0.18 * W);
    fx.ribbon({
      name: 'spillStreams', at: OPEN,
      path: (s, u) => {
        const cyc = spillCycle(u, pOff);
        const trickle = ease.outCubic(cyc);
        const yTop = rimY + 0.08;
        const y = yTop - s * dropLen * (0.55 + 0.45 * trickle);
        const sway = Math.sin(s * 6.5 - cyc * TAU + i * 2.1) * (calm ? 0.04 : 0.11) * s;
        const fanOut = laneX * (1 + s * 0.72);
        return [fanOut + sway, y];
      },
      head: (u) => ease.outCubic(clamp01(spillCycle(u, pOff) / 0.52)),
      tail: (u) => ease.inCubic(clamp01((spillCycle(u, pOff) - 0.44) / 0.52)),
      width: (u) => {
        const cyc = spillCycle(u, pOff);
        const env = Math.sin(clamp01((cyc - 0.06) / 0.88) * Math.PI);
        return (pix ? 0.18 : 0.15) * (0.72 + 0.2 * depth + 0.08 * spills) * env;
      },
      taper: (s) => Math.sin(s * Math.PI),
      color: streamPaint,
      alpha: 0.9,
      glow: soft ? 0.65 : 0,
      segments: 18,
      close: { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.32, 1], [0.38, 0]) },
    });
  }

  // ---- 5. Heavy spilling sulphur mist puffs cascading downward off the hollow lip ----
  // Uses real downward gravity so a game's gravity/wind/floor options steer the spilling mist streams naturally.
  const spillN = fx.p.spillPuffs * k;
  if (spillN > 0) {
    fx.sprites({
      name: 'spillTrickles', at: OPEN * 0.65, sprite: 'puff', rate: spillN,
      life: [0.55, 0.92],
      from: { shape: 'box', w: W * 0.72, h: 0.14, at: [0, rimY + 0.05] },
      dir: DOWN, spread: 0.65, speed: [0.35 + 0.18 * spills, 0.85 + 0.25 * spills],
      gravity: 2.6, drag: 1.15,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.6 },
      size: [0.11 * W * 0.75, 0.21 * W * 0.75],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.35], [0.25, 1], [0.8, 1.15], [1, 0]),
      alpha: pix ? 1 : 0.82, alphaOver: pix ? undefined : fade(0.08, 0.45),
      color: puffPaint, glow: soft ? 0.52 : 0,
      close: shrinkSprites,
    });
    // Final draining mist puff as the hex clears on stop().
    fx.sprites({
      name: 'spillTrickles', when: 'stop', sprite: 'puff', count: Math.min(18, Math.round(spillN * 0.55 + 4)), emit: 0.08,
      life: [0.22, 0.34],
      from: { shape: 'box', w: W * 0.85, h: 0.2, at: [0, poolY] },
      dir: UP, spread: 1.2, speed: [0.6, 1.25],
      gravity: -0.9, drag: 1.8,
      size: [0.11, 0.19],
      sizeOver: keys([0, 0.5], [0.25, 1], [0.78, 0.7], [1, 0]),
      alpha: pix ? 1 : 0.78, alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: puffPaint, glow: soft ? 0.5 : 0,
    });
  }

  // ---- 6. Fine curse-pollen specks lifting lazily off the brimming sulphur surface ----
  const pollenN = fx.p.pollenRate * k;
  if (pollenN > 0) {
    fx.sprites({
      name: 'pollenSpecks', at: OPEN * 0.5, sprite: 'mote', rate: pollenN,
      life: [0.6, 0.96],
      from: { shape: 'box', w: W * 1.15, h: 0.24, at: [0, poolY + 0.04 + depth * 0.14] },
      dir: UP, spread: 0.55, speed: [0.35, 0.85],
      gravity: -0.75, drag: 0.9,
      wobble: calm ? undefined : { amp: 0.15, freq: 1.7 },
      size: [0.052, 0.095],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.78, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [0.8, 0.82], [1, 0]),
      alpha: pix ? 1 : 0.92, alphaOver: pix ? undefined : fade(0.1, 0.38),
      color: pollenPaint, glow: soft ? 0.85 : 0,
      close: shrinkSprites,
    });
  }

  // ---- 7. Eerie pooling hex light and marsh ambience ----
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [0, poolY + 0.15], color: 'primary',
    intensity: ramp(0, 0.85 * Math.min(1.5, tint), ease.out), radius: W * 2.5 + 0.8,
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, poolY + 0.15], color: 'primary',
    intensity: (u) => (0.75 + 0.28 * Math.sin(u * TAU * spills)) * Math.min(1.5, tint),
    radius: W * 2.5 + 0.8,
    close: { alpha: keys([0, 1], [GONE, 0]) },
  });

  fx.sound('portal', { loop: true, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', volume: 0.48 });
  fx.feel({ shake: 0.03 * Math.min(1.5, tint) });
}

export default defineEffect({
  id: 'smoke.sulphur-yellow-haze-hex',
  title: 'Sulphur Yellow Haze Hex',
  category: 'smoke',
  source: 'sulphur-yellow-haze-hex/hexed-hollow-pool-surface',
  use: 'Thick luminous curse-mist sinks into a hollow between twin shadowed hills, settles flat and brimming, and spills over the lip in slow streams while hex sigils hover above. Sustain for cursed marshes, poison zones or dark swamps.',
  find: {
    en: [
      'sulphur haze', 'yellow fog', 'curse mist', 'hex pool', 'poison swamp', 'marsh fog',
      'cursed hollow', 'miasma', 'brimstone mist', 'toxic fog', 'hexed marsh',
    ],
    zh: ['硫磺毒雾', '诅咒迷雾', '沼泽毒气', '黄色瘴气', '巫术毒雾', '诅咒沼泽', '溢出雾池'],
  },
  events: ['weather.fog', 'debuff.curse', 'debuff.poison'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.35,
  center: [0, -0.15],
  extentMax: 3.9,
  elemental: true,
  params: {
    poolDepth: { default: 1, min: 0.35, max: 1.75, about: 'How high the thick curse-mist fills the hollow basin between the twin hills.' },
    tintStrength: { default: 1, min: 0.3, max: 1.8, about: 'Intensity of the luminous surface meniscus, submerged hex swirls, and marsh glow.' },
    spillRate: { default: 2, min: 1, max: 3, about: 'Surges of mist spilling over the hollow lip per 2 s cycle; rounded to a whole number for a seamless loop.' },
    hollowWidth: { default: 1.45, min: 0.85, max: 2.05, about: 'Horizontal width of the twin shadowed hills and pooling mist hollow, in units.' },
    hillScale: { default: 1, min: 0, max: 1.45, about: 'Height and prominence of the flanking dark hills cradling the pool; 0 for none.' },
    sigilStrength: { default: 1, min: 0, max: 1.65, about: 'Prominence of the hovering marsh-hex sigils and mist-tide arc above the pool; 0 for none.' },
    spillPuffs: { default: 16, min: 0, max: 40, about: 'Heavy mist puffs cascading downward over the hollow lip per second; 0 for none.' },
    pollenRate: { default: 18, min: 0, max: 44, about: 'Fine curse-pollen specks lifting off the brimming surface per second; 0 for none.' },
  },
  variants: {
    sulphurMarsh: {
      about: 'Classic brimstone-yellow curse-mist pooling deep between shadowed marsh hills with glowing pollen.',
      colors: ['#e8d43c', '#2b3324', '#fff699'],
      params: { poolDepth: 1.4, tintStrength: 1.45, pollenRate: 32 },
    },
    witchmereAcid: {
      about: 'Sickly chartreuse-and-teal toxic mire brimming fast with brisk overflowing streams and heavy puffs.',
      colors: ['#8ef03c', '#18423a', '#d8ff70'],
      speed: 1.15,
      params: { spillRate: 3, spillPuffs: 34, poolDepth: 1.55 },
    },
    ashenCrypt: {
      about: 'Pale bone-gold crypt haze resting low in a wide hollow beneath bright hovering ward sigils.',
      colors: ['#d6c58a', '#302b3d', '#ffeba8'],
      speed: 0.72,
      params: { poolDepth: 0.65, hollowWidth: 1.85, sigilStrength: 1.55, spillPuffs: 8 },
    },
    brimstoneVent: {
      about: 'Warm amber volcanic vapour seething brightly over rocky hills with no hex sigils and dense spill.',
      colors: ['#ff9e24', '#4d2112', '#ffe066'],
      glow: 1.25,
      params: { sigilStrength: 0, spillPuffs: 36, tintStrength: 1.6 },
    },
    openPuddle: {
      about: 'A compact cursed pool of brimming mist spilling smoothly with no flanking hills.',
      params: { hillScale: 0, hollowWidth: 1.0, spillRate: 1, pollenRate: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
