import { defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import {
  amberGlassBottle,
  bottleGroundPool,
  bottleLightColumn,
} from '../../shapes/light-amber-bottle-rise.ts';

type Params =
  | 'beamHeight'
  | 'beamWidth'
  | 'bottleSize'
  | 'motes'
  | 'wispCurl'
  | 'glowSpread'
  | 'riseSpeed'
  | 'pulseDepth';

// Two seconds: an exact whole number of steps in both toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const RELEASE = 0.55;
const OPEN = 0.28;
const UP = Math.PI / 2;

/** Closes standing shapes smoothly to zero well before the release ends (no flat-theme ghosts). */
function closeShut(e: number): number {
  if (e > 0.6) return 0;
  return 1 - ease.in(e / 0.6);
}

/** Retracts the rising light rays ahead of the bottle fading out. */
function closeBeam(e: number): number {
  if (e > 0.52) return 0;
  return 1 - ease.in(e / 0.52);
}

/** Snuffs the mouth flare first when stop() is called. */
function closeMouth(e: number): number {
  if (e > 0.44) return 0;
  return 1 - ease.in(e / 0.44);
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const beamH = fx.p.beamHeight;
  const beamW = fx.p.beamWidth;
  const bSize = fx.p.bottleSize;
  const moteRate = fx.p.motes;
  const curl = fx.p.wispCurl;
  const spread = fx.p.glowSpread;
  const speed = fx.p.riseSpeed;
  const depth = calm ? fx.p.pulseDepth * 0.25 : fx.p.pulseDepth;

  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a part is recoloured on its own, replace hot core/accent with gold so single-colour recolours read cleanly.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'gold' : 'core');

  const S = bSize * k;
  // Bottle quad sits on y = 0 (UV y = -0.72 is the flat base, y = +0.74 is the rolled flared lip).
  const bottleQuadW = S * 0.88;
  const bottleQuadH = S * 0.98;
  const bottleCenterY = bottleQuadH * 0.72;
  const neckY = bottleCenterY + bottleQuadH * 0.68;

  // Breathing pulse synced cleanly to the 2 s period so loops are exact.
  const breathe = pulse(1);
  const breathWave = (u: number): number => Math.max(0, Math.min(1, 0.5 + depth * (breathe(u) - 0.5) * 1.9));
  const introScale = (u: number): number => 0.42 + 0.58 * ease.outBack(u);
  const wispSign = fx.rand.sign();
  const bottleTilt = calm ? 0 : fx.rand.range(-0.04, 0.04);

  // ---- 1. Warm refracted amber light pool on the ground beneath the bottle (space: 'ground')
  const poolW = (0.76 + 0.52 * spread) * (0.68 + 0.32 * (bSize / 1.12)) * k;
  const poolH = poolW * 0.42;
  fx.shape(bottleGroundPool, {
    name: 'groundGlow', loop: false, dur: OPEN, space: 'ground', pos: [0, -0.02],
    size: [(u) => poolW * introScale(u), (u) => poolH * introScale(u)],
    color: 'secondary', color2: 'gold', color3: 'accent',
    glow: soft ? 0.55 : 0,
    p: { spread: (u) => spread * (0.35 + 0.65 * ease.outCubic(u)), pulse: 0.5, phase: 0, glow: soft ? 0.85 : 0 },
    close: { size: closeShut },
  });
  fx.shape(bottleGroundPool, {
    name: 'groundGlow', at: OPEN, space: 'ground', pos: [0, -0.02],
    size: [poolW, poolH],
    color: 'secondary', color2: 'gold', color3: 'accent',
    glow: soft ? 0.6 : 0,
    p: { spread, pulse: breathWave, phase: (u) => u, glow: soft ? 0.85 : 0 },
    close: { size: closeShut },
  });

  // ---- 2. Multi-ray rising plume of amber light emerging from the bottle mouth
  const colQuadH = (beamH * 0.62) * (0.86 + 0.14 * k);
  const colQuadW = (beamW * 1.48) * (0.86 + 0.14 * k);
  // UV y = -0.84 aligns directly with neckY so the rays pour out of the open bottle mouth.
  const colCenterY = neckY + colQuadH * 0.84;
  const colFlare = 0.72 + 0.46 * (beamW / 0.85);
  const beamSway = calm ? 0 : 0.48 + 0.2 * speed;
  const beamCoreRole: Role = hot('lightBeam');

  if (soft) {
    fx.shape(glow, {
      name: 'lightBeam', at: OPEN * 0.25, loop: false, dur: OPEN * 0.75,
      pos: [0, neckY + beamH * 0.36],
      size: [colQuadW * 0.82, colQuadH * 0.86],
      color: 'gold', color2: beamCoreRole,
      alpha: keys([0, 0], [1, 0.32]),
      glow: 0.9,
      p: { power: 1.85 },
      close: { size: closeBeam, alpha: closeBeam },
    });
    fx.shape(glow, {
      name: 'lightBeam', at: OPEN,
      pos: [0, neckY + beamH * 0.36],
      size: [colQuadW * 0.82, colQuadH * 0.86],
      color: 'gold', color2: beamCoreRole,
      alpha: (u) => 0.26 + 0.14 * breathWave(u),
      glow: 0.92,
      p: { power: 1.85 },
      close: { size: closeBeam, alpha: closeBeam },
    });
  }

  fx.shape(bottleLightColumn, {
    name: 'lightBeam', loop: false, at: 0.03, dur: OPEN - 0.03,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: 'gold', color2: 'secondary', color3: beamCoreRole,
    alpha: flat ? 1 : keys([0, 0.25], [0.35, 0.94], [1, 0.96]),
    glow: soft ? 0.9 : 0.12,
    p: {
      rise: (u) => ease.outCubic(u),
      width: (u) => 0.38 + 0.62 * ease.outCubic(u),
      flare: colFlare,
      pulse: (u) => 0.4 + 0.4 * ease.out(u),
      scroll: (u) => u * 0.5,
      sway: beamSway,
      glow: soft ? 0.92 : 0,
    },
    close: { size: closeBeam, p: { width: closeBeam } },
  });
  fx.shape(bottleLightColumn, {
    name: 'lightBeam', at: OPEN,
    pos: [0, colCenterY],
    size: [colQuadW, colQuadH],
    color: 'gold', color2: 'secondary', color3: beamCoreRole,
    alpha: flat ? 1 : 0.96,
    glow: soft ? 0.92 : 0.14,
    p: {
      rise: 1,
      width: 1,
      flare: colFlare,
      pulse: breathWave,
      scroll: (u) => u,
      sway: beamSway,
      glow: soft ? 0.95 : 0,
    },
    close: { size: closeBeam, p: { width: closeBeam } },
  });

  // ---- 3. Sculpted glass apothecary bottle (object part — turns off cleanly with objects: false)
  fx.shape(amberGlassBottle, {
    name: 'bottle', loop: false, dur: OPEN,
    pos: (u) => [0, bottleCenterY * introScale(u)],
    size: [(u) => bottleQuadW * introScale(u), (u) => bottleQuadH * introScale(u)],
    rot: bottleTilt,
    color: 'gold', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.62 : 0.06,
    p: { fill: 0.62, pulse: (u) => 0.3 + 0.5 * ease.out(u), glow: soft ? 0.82 : 0, phase: 0 },
    close: { size: closeShut },
  });
  fx.shape(amberGlassBottle, {
    name: 'bottle', at: OPEN,
    pos: [0, bottleCenterY],
    size: [bottleQuadW, bottleQuadH],
    rot: bottleTilt,
    color: 'gold', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.68 : 0.08,
    p: { fill: 0.62, pulse: breathWave, glow: soft ? 0.86 : 0, phase: (u) => u },
    close: { size: closeShut },
  });

  // ---- 4. Radiant uncork halo & breathing starburst right at the open bottle mouth
  const mouthR = (0.32 + 0.24 * spread) * (0.74 + 0.26 * (bSize / 1.12)) * k;
  if (!calm) {
    fx.shape(burst, {
      name: 'neckFlare', loop: false, at: 0.03, dur: 0.28,
      pos: [0, neckY + 0.04],
      size: (u) => mouthR * 1.25 * (u < 0.3 ? 0.35 + 0.65 * ease.outBack(u / 0.3) : 1 - ease.in((u - 0.3) / 0.7)),
      rot: ramp(0.1, 0.72, ease.out),
      color: 'accent', color2: hot('neckFlare'),
      alpha: flat ? 1 : keys([0, 0.5], [0.22, 1], [1, 0]),
      glow: soft ? 1 : 0.25,
      p: { radius: 0.84, spikes: 6, sharp: 2.2, inner: 0.24, jitter: 0.24 },
      close: { size: closeMouth },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'neckFlare', at: OPEN,
      pos: [0, neckY + 0.05],
      size: (u) => mouthR * (1.1 + 0.22 * breathWave(u)),
      color: 'gold', color2: hot('neckFlare'),
      alpha: (u) => 0.58 + 0.24 * breathWave(u),
      glow: 1,
      p: { power: 1.9 },
      close: { size: closeMouth, alpha: closeMouth },
    });
  }
  fx.shape(burst, {
    name: 'neckFlare', at: OPEN,
    pos: [0, neckY + 0.04],
    size: (u) => mouthR * (0.56 + 0.16 * breathWave(u)),
    rot: calm ? 0.38 : (u) => 0.38 + Math.sin(u * TAU) * 0.24,
    color: 'accent', color2: hot('neckFlare'),
    alpha: flat ? 1 : 0.88,
    glow: soft ? 0.95 : 0.2,
    p: { radius: 0.8, spikes: 6, sharp: 2.1, inner: 0.28, jitter: 0.15 },
    close: { size: closeMouth },
  });

  // ---- 5. Graceful curling amber light wisps spiralling visibly outside the rising rays
  // Duration 1.0 s divides PERIOD (2.0 s) exactly so wisps loop seamlessly.
  const wispReach = beamH * (0.72 + 0.18 * Math.min(1.4, speed));
  const wispRadius = (0.34 + 0.42 * curl) * (0.72 + 0.28 * (beamW / 0.85)) * k;
  const wispBaseW = (0.072 + 0.032 * (beamW / 0.85)) * (flat ? Math.min(chunk, 1.3) : 1) * k;
  const wispColor = own('wisps') ? (['gold', 'secondary'] as const) : (['secondary', 'gold', 'accent'] as const);
  const wispClose = { size: closeBeam, alpha: closeBeam };

  for (let i = 0; i < 2; i += 1) {
    const sign = i === 0 ? wispSign : -wispSign;
    const startAt = OPEN + i * 0.5;
    const turns = (0.95 + 0.48 * curl) * (calm ? 0.5 : 1);
    fx.ribbon({
      name: 'wisps', at: startAt, dur: 1, segments: 26,
      path: (s, u): Vec2 => {
        const y = neckY + 0.02 + lerp(s, ease.out(s), 0.38) * wispReach;
        const flareR = (0.14 + 0.86 * Math.sin(s * Math.PI * 0.92)) * wispRadius * (1 - 0.25 * s);
        const angle = s * TAU * turns + (calm ? 0 : u * 0.85) + i * Math.PI;
        const x = sign * Math.sin(angle) * flareR;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.54)),
      tail: (u) => (u < 0.22 ? 0 : ease.inOut((u - 0.22) / 0.78)),
      width: (u) => wispBaseW * (u < 0.16 ? ease.out(u / 0.16) : u > 0.78 ? 1 - ease.in((u - 0.78) / 0.22) : 1),
      taper: (s) => Math.sin(s * Math.PI) ** 0.72,
      color: wispColor,
      alpha: flat ? 1 : 0.9,
      glow: soft ? 0.9 : 0.16,
      close: wispClose,
    });
  }

  // ---- 6. Buoyant amber motes & twinkling star flares drifting visibly around and above the light rays
  const particleClose = { size: keys([0, 1], [0.35, 0]) };
  if (moteRate > 0) {
    const moteColor = own('motes') ? (['gold', 'accent'] as const) : (['core', 'gold', 'accent'] as const);
    const flareColor = own('motes') ? (['gold', 'secondary'] as const) : (['core', 'accent', 'gold'] as const);
    const riseV = (calm ? 0.55 : 0.88) * speed;
    // Real negative gravity lifts the motes upward so gravity: 0 and wind naturally affect them.
    const buoyancy = -(calm ? 0.95 : 1.75) * speed;

    // Warm rising motes drifting outward and upward from the open bottle mouth.
    fx.sprites({
      name: 'motes', sprite: 'mote',
      rate: moteRate * 0.62 * n, life: [0.55, 1],
      from: { shape: 'disc', r: Math.max(0.18, S * 0.24), at: [0, neckY + 0.08] },
      dir: UP, spread: 0.88 + 0.24 * (beamW / 0.85),
      speed: [riseV * 0.72, riseV * 1.5],
      gravity: buoyancy,
      drag: 1.45,
      wobble: calm ? undefined : { amp: 0.18 * curl, freq: 1.85 },
      size: [0.075 * k, 0.13 * k],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.28),
      color: moteColor,
      glow: soft ? 0.95 : 0.22,
      close: particleClose,
    });

    // Crisp twinkling star-flares rising along and above the light plume.
    fx.sprites({
      name: 'motes', sprite: 'flare',
      rate: Math.max(3, moteRate * 0.42) * n, life: [0.45, 0.95],
      from: { shape: 'box', w: beamW * 1.45, h: 0.6, at: [0, neckY + beamH * 0.42] },
      dir: UP, spread: 0.62,
      speed: [riseV * 0.62, riseV * 1.32],
      gravity: buoyancy * 1.15,
      drag: 1.55,
      wobble: calm ? undefined : { amp: 0.15 * curl, freq: 2.15 },
      size: [0.08 * k, 0.135 * k],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.72, 0.82], [1, 0]) : keys([0, 0.2], [0.22, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.14, 0.3),
      rot: [-0.4, 0.4],
      spin: calm ? 0 : [-1.8, 1.8],
      color: flareColor,
      glow: soft ? 1 : 0.28,
      close: particleClose,
    });

    // Final gentle lift of lingering amber motes when stop() is called.
    fx.sprites({
      name: 'motes', when: 'stop', sprite: 'mote',
      count: Math.max(4, Math.round(moteRate * 0.45)) * n, emit: 0.08,
      life: [0.18, 0.3],
      from: { shape: 'disc', r: Math.max(0.18, S * 0.24), at: [0, neckY + 0.08] },
      dir: UP, spread: 0.95,
      speed: [0.9, 1.9],
      gravity: -1.65,
      drag: 1.7,
      size: [0.07 * k, 0.115 * k],
      sizeOver: keys([0, 0.5], [0.22, 1], [0.74, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.3),
      color: moteColor,
      glow: soft ? 0.95 : 0.22,
    });
  }

  // ---- 7. Warm bottle light & soundscape
  fx.light({
    name: 'light', at: 0, pos: [0, neckY + beamH * 0.14],
    color: 'gold',
    intensity: (u) => (0.78 + 0.45 * spread) * (0.84 + 0.24 * breathWave(u)),
    radius: (1.6 + beamH * 0.75 + spread * 0.8) * k,
    close: { alpha: keys([0, 1], [0.64, 0]) },
  });

  fx.sound('pop', { at: 0.02, pitch: 1.15, volume: 0.46 });
  fx.sound('sparkle', { at: 0.06, pitch: 0.94, volume: 0.42 });
  fx.sound('rise', { loop: true, pitch: 0.82, volume: 0.28 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.88, volume: 0.44 });
}

export default defineEffect({
  id: 'light.amber-bottle-rise',
  title: 'Amber Bottle Light',
  category: 'light',
  use: 'Warm amber light rises continuously from an open glass bottle in flaring rays with curling wisps and buoyant motes. Place it at the bottle base and call stop() when the light fades.',
  find: {
    en: [
      'amber light rising from bottle',
      'amber bottle light',
      'glowing bottle',
      'light rising from bottle',
      'bottled sunlight',
      'potion bottle glow',
      'amber elixir light',
      'magic bottle beam',
      'glass bottle lantern',
    ],
    zh: ['瓶中琥珀光', '琥珀光柱', '发光玻璃瓶', '瓶口升光', '药瓶光芒', '魔法瓶光束'],
  },
  events: ['ambient.fireflies', 'buff.regen'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  center: [0, 1.7],
  extent: 2.45,
  // Holds with beamHeight 3.0, beamWidth 1.3, bottleSize 1.55, wispCurl 1.35, glowSpread 1.3 and riseSpeed 1.75 together.
  extentMax: 4.35,
  kind: 'lightcast',
  objects: ['bottle'],
  params: {
    beamHeight: {
      default: 2.05, min: 1.1, max: 3.0,
      about: 'Height of the rising amber light rays above the bottle neck, in units.',
    },
    beamWidth: {
      default: 0.85, min: 0.45, max: 1.3,
      about: 'Half-width of the fanning amber light plume, in units.',
    },
    bottleSize: {
      default: 1.12, min: 0.72, max: 1.55,
      about: 'Scale of the glowing glass bottle standing at the base, in units.',
    },
    motes: {
      default: 18, min: 0, max: 32,
      about: 'Rate of buoyant amber motes and flares rising from the bottle neck per second; 0 for none.',
    },
    wispCurl: {
      default: 0.78, min: 0.25, max: 1.35,
      about: 'How wide the spiralling light ribbons coil around the rising rays.',
    },
    glowSpread: {
      default: 0.82, min: 0.4, max: 1.3,
      about: 'Reach of the warm refracted ground pool and mouth glow around the bottle.',
    },
    riseSpeed: {
      default: 1.0, min: 0.5, max: 1.75,
      about: 'How quickly the rising wisps and buoyant motes ascend out of the bottle.',
    },
    pulseDepth: {
      default: 0.45, min: 0.1, max: 0.9,
      about: 'Strength of the warm breathing shimmer pulsing through the bottle and light rays.',
    },
  },
  variants: {
    sunfire: {
      about: 'Blazing tall golden sunbeams surging from a large bottle with dense fast-rising motes.',
      colors: ['#ffaa18', '#b83c00', '#fff07c'],
      params: { beamHeight: 2.75, beamWidth: 1.1, bottleSize: 1.3, motes: 28, riseSpeed: 1.45 },
    },
    elixir: {
      about: 'Luminous emerald alchemical glow rising in a narrow pulsing stream with tight curling wisps.',
      colors: ['#26e8a0', '#0c5c6e', '#b8fff0'],
      params: { beamWidth: 0.58, wispCurl: 1.18, pulseDepth: 0.78, motes: 22 },
    },
    spirit: {
      about: 'Slow ethereal violet light drifting gently upward from a slender bottle with a subdued floor pool.',
      colors: ['#8c6bff', '#2c1f78', '#e2d4ff'],
      speed: 0.75,
      params: { beamHeight: 2.55, wispCurl: 1.25, glowSpread: 0.55 },
      parts: { groundGlow: { opacity: 0.55 } },
    },
    sunlightStar: {
      about: 'A six-point star of sunlight blooms at the lip of a blue glass bottle.',
      colors: ['#ffcc45', '#ed9f21', '#ffe474'],
      speed: 0.76,
      params: { bottleSize: 1.26, motes: 0, glowSpread: 1.12, pulseDepth: 0.85 },
      parts: {
        bottle: { colors: ['#71d6ed', '#235989', '#e1ffff'] },
        neckFlare: { size: 1.9 },
        lightBeam: { off: true },
        wisps: { off: true },
        groundGlow: { colors: ['#78d1eb', '#206999', '#fff0af'], opacity: 0.36 },
      },
    },
    lantern: {
      about: 'Compact warm bedside bottle casting a broad low halo with no stray wisps or motes.',
      scale: 0.88,
      params: { beamHeight: 1.25, beamWidth: 1.05, bottleSize: 1.32, motes: 0, glowSpread: 1.18, pulseDepth: 0.65 },
      parts: { wisps: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
