import { bump, defineEffect, ease, fade, fall, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  hexHairlineCracks,
  hexHarpSoundboard,
} from '../../shapes/debuff-string-snap-harp-hex.ts';

type Params =
  | 'harpSize'
  | 'crackCount'
  | 'crackGlow'
  | 'seepRate'
  | 'crackWidth'
  | 'snappedCurl'
  | 'splinters'
  | 'seepMotes';

// Two seconds: exact whole number of drawings in stepped themes (30 at 15 fps, 24 at 12 fps) for seamless looping.
const PERIOD = 2;
const GROW = 0.28;
const RELEASE = 0.58;
const GONE = 0.88;
const UP = Math.PI / 2;

/** Closing scale curve over the release (0 at stop, 1 at end): shrinks smoothly to 0 by GONE with zero flat-theme ghosts. */
function closeScale(e: number): number {
  if (e >= GONE) return 0;
  return 1 - ease.inCubic(e / GONE);
}

/** Shared builder for full and reduced-motion plays. `calm` quiets whip curl, spin, and camera zoom while keeping the glowing cracks vivid. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.harpSize;
  const k = Math.sqrt(fx.intensity);
  const quad = S * 1.15;
  const scale = Math.sqrt(S / 1.3);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const introAlpha = flat ? 1 : fade(0.16, 0);
  const closeAlpha = flat ? keys([0, 1], [GONE, 1], [0.98, 0], [1, 0]) : keys([0, 1], [GONE, 0], [1, 0]);
  const introSize = (u: number): number => quad * (0.26 + 0.74 * ease.outBack(u));

  // Whole-cycle breath pulse scaled smoothly by seepRate so the standing loop joins seamlessly at u = 0 and u = 1.
  const seepCycles = Math.max(1, Math.round(fx.p.seepRate));
  const seepPulse = (u: number): number => (calm ? 0.55 : 0.35 + 0.65 * pulse(seepCycles)(u));
  const introPhase = (u: number): number => (1 + ((u - 1) * (GROW / PERIOD)) % 1) % 1;
  const standPhase = (u: number): number => u;

  // ---- 1. Carved spruce hex harp frame, diagonal soundboard, sound hole & snapped strings
  const frameParams = { glow: fx.p.crackGlow, solid: flat ? 1 : 0 };
  fx.shape(hexHarpSoundboard, {
    name: 'harpFrame',
    loop: false,
    dur: GROW,
    size: introSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: introAlpha,
    glow: flat ? 0.08 : 0.16,
    p: { ...frameParams, phase: introPhase },
  });
  fx.shape(hexHarpSoundboard, {
    name: 'harpFrame',
    at: GROW,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.08 : 0.16,
    p: { ...frameParams, phase: standPhase },
    close: { size: closeScale, alpha: closeAlpha },
  });

  // ---- 2. Hairline cracks splitting down the spruce face & seeping steady curse-light as the wood dries and curls
  const crackBase = {
    cracks: fx.p.crackCount,
    glow: fx.p.crackGlow,
    width: fx.p.crackWidth,
    solid: flat ? 1 : 0,
  };
  fx.shape(hexHairlineCracks, {
    name: 'soundboardCracks',
    loop: false,
    dur: GROW,
    size: introSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: introAlpha,
    glow: flat ? 0.14 : 0.88,
    p: { ...crackBase, pulse: 0.35, open: (u) => 0.18 + 0.82 * ease.outCubic(u) },
  });
  fx.shape(hexHairlineCracks, {
    name: 'soundboardCracks',
    at: GROW,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: flat ? 0.14 : 0.88,
    p: { ...crackBase, pulse: seepPulse, open: 1 },
    close: { size: closeScale, alpha: closeAlpha },
  });

  // ---- 3. Curled snapped harp-string hex filament whipping and coiling outward off the cracked spruce soundboard
  const curlReach = (calm ? 0.55 : 1) * fx.p.snappedCurl;
  const whipW = (flat ? 0.076 * chunk : 0.088) * scale;
  const whipCloseAlpha = flat ? keys([0, 1], [0.42, 1], [0.46, 0], [1, 0]) : keys([0, 1], [0.45, 0], [1, 0]);
  fx.ribbon({
    name: 'snappedWhip',
    at: GROW * 0.35,
    segments: 24,
    path: (s, u): Vec2 => {
      // Anchored at the cracked spruce face, springing outward to the right in an unmistakable coiled snapped-wire spiral.
      const sway = calm ? 0 : Math.sin(u * TAU * seepCycles - s * 4.2) * 0.06 * curlReach;
      const theta = -0.4 + s * 5.8 * (0.65 + 0.35 * curlReach);
      const rad = (0.035 + 0.13 * s * curlReach) * quad;
      const bx = (0.24 + s * 0.32 * curlReach) * quad + Math.cos(theta) * rad;
      const by = (0.04 + s * 0.2 * curlReach + sway) * quad + Math.sin(theta) * rad * 0.88;
      return [bx, by];
    },
    width: (u) => whipW * (0.85 + 0.26 * seepPulse(u)),
    taper: (s) => Math.sin(Math.min(1, s) * Math.PI * 0.9) * (1 - 0.36 * s) + 0.14,
    color: ['accent', 'primary', 'core'],
    alpha: flat ? 1 : 0.94,
    glow: flat ? 0.18 : 0.96,
    close: {
      size: keys([0, 1], [0.44, 0]),
      alpha: whipCloseAlpha,
    },
  });

  // ---- 4. Luminous curse-light droplets seeping steadily out of the hairline cracks and drifting upward
  const moteRate = fx.p.seepMotes * (0.55 + 0.45 * fx.p.seepRate) * fx.intensity;
  const moteSizeOver = flat ? keys([0, 0.45], [0.22, 1], [0.76, 0.78], [1, 0]) : bump(0.36);
  const moteAlphaOver = flat ? undefined : bump(0.36);
  if (fx.p.seepMotes > 0) {
    fx.sprites({
      name: 'seepMotes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.48, 0.86],
      from: { shape: 'line', from: [-0.08 * quad, -0.44 * quad], to: [0.36 * quad, 0.32 * quad] },
      dir: UP - 0.55,
      spread: 1.0,
      speed: [0.32 * scale, 0.82 * scale * (0.7 + 0.3 * fx.p.seepRate)],
      drag: 1.45,
      gravity: -0.95 * scale,
      wobble: calm ? undefined : { amp: 0.06 * scale, freq: 1.6 },
      size: flat ? [0.042 * scale, 0.072 * scale] : [0.056 * scale, 0.104 * scale],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.18 : 0.96,
      close: { size: keys([0, 1], [0.38, 0]) },
    });
    // Final brief hex-seep puff when the curse releases (finishes cleanly well before RELEASE).
    fx.sprites({
      name: 'seepMotes',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(4, fx.p.seepMotes * 0.4) * k,
      emit: 0.12,
      life: [0.18, 0.32],
      from: { shape: 'line', from: [-0.06 * quad, -0.38 * quad], to: [0.32 * quad, 0.28 * quad] },
      dir: UP - 0.35,
      spread: 1.25,
      speed: [0.38 * scale, 0.92 * scale],
      drag: 2.2,
      gravity: -0.7 * scale,
      size: [0.052 * scale, 0.098 * scale],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'accent'],
      glow: flat ? 0.2 : 1,
    });
  }

  // ---- 5. Dried curled spruce wood splinters & varnish flakes peeling off the cracks under real gravity
  const splintRate = fx.p.splinters * fx.intensity;
  const splintSizeOver = flat ? keys([0, 0.5], [0.18, 1], [0.75, 0.8], [1, 0]) : fall(0.38);
  const splintAlphaOver = flat ? undefined : fade(0.1, 0.4);
  if (fx.p.splinters > 0) {
    fx.sprites({
      name: 'woodSplinters',
      sprite: 'shard',
      rate: splintRate,
      life: [0.42, 0.78],
      from: { shape: 'line', from: [-0.08 * quad, -0.42 * quad], to: [0.34 * quad, 0.3 * quad] },
      dir: -0.35,
      spread: 1.1,
      speed: [0.28 * scale, 0.72 * scale],
      drag: 1.8,
      gravity: 1.95 * scale,
      size: [0.044 * (pix ? 0.85 : 1) * scale, 0.082 * (pix ? 0.85 : 1) * scale],
      aspect: pix ? [1, 1.4] : [1.5, 2.5],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-6, 6],
      sizeOver: splintSizeOver,
      alphaOver: splintAlphaOver,
      color: ['primary', 'secondary', 'accent'],
      glow: flat ? 0.14 : 0.6,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  // ---- 6. Steady eerie curse-light seeping from the cracked spruce soundboard
  fx.light({
    name: 'light',
    pos: [0.14 * quad, -0.06 * quad],
    color: 'accent',
    intensity: (u) => (0.58 + 0.42 * fx.p.crackGlow) * (0.85 + 0.22 * seepPulse(u)),
    radius: S * 2.8,
    close: { alpha: keys([0, 1], [GONE, 0], [1, 0]) },
  });

  // ---- Sound & subtle feel
  fx.sound('zap', { at: 0.02, volume: 0.42, pitch: 1.35 });
  fx.sound('charge', { loop: true, volume: 0.3, pitch: 0.82 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.88 });
  if (!calm) {
    fx.feel({ at: 0.03, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'debuff.string-snap-harp-hex',
  title: 'String Snap Harp Hex',
  category: 'debuff',
  use: 'A fine hairline fracture runs down the spruce face of a cursed harp while steady hex-light seeps out and widens slowly as the drying wood curls and snapped wire coils off the frame.',
  find: {
    en: ['string snap harp hex', 'cursed harp', 'soundboard crack', 'hairline crack', 'harp debuff', 'curse seep', 'broken string'],
    zh: ['断弦竖琴诅咒', '音板裂纹', '竖琴诅咒', '细裂渗光', '诅咒减益'],
  },
  events: ['debuff.curse', 'debuff.silence'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 2.0,
  // At harpSize 1.85 and snappedCurl 1.8 the carved harp, curled filament, rising seep motes and falling splinters stay within 3.15 units.
  extentMax: 3.15,
  elemental: true,
  source: 'string-snap-harp-hex/hex-harp-soundboard-hairline',
  params: {
    harpSize: { default: 1.3, min: 0.75, max: 1.85, about: 'Half-size of the carved spruce hex harp in units.' },
    crackCount: { default: 3, min: 1, max: 5, about: 'Number of hairline fractures splitting down the spruce soundboard.' },
    crackGlow: { default: 1.0, min: 0.3, max: 2.0, about: 'Brightness and spread of the curse-light seeping along each crack.' },
    seepRate: { default: 1.0, min: 0.35, max: 2.0, about: 'Rate at which hex-light motes seep out of the cracks and the seam pulses.' },
    crackWidth: { default: 1.0, min: 0.45, max: 1.85, about: 'How wide the drying spruce hairline cracks open and curl at their edges.' },
    snappedCurl: { default: 1.0, min: 0.25, max: 1.8, about: 'Amplitude and reach of the frayed snapped harp string filament curling off the crack.' },
    splinters: { default: 10, min: 0, max: 26, about: 'Rate of dry curled spruce splinters flaking off the widening cracks; 0 for none.' },
    seepMotes: { default: 16, min: 0, max: 36, about: 'Rate of luminous hex droplets seeping outward from the fractured soundboard; 0 for none.' },
  },
  variants: {
    emeraldHex: {
      about: 'Cursed spruce harp bleeding vivid emerald curse-light from four wide drying hairline fissures.',
      colors: ['#80ed99', '#3d2b1f', '#38b000'],
      params: { crackCount: 4, crackGlow: 1.65, crackWidth: 1.45, seepMotes: 28 },
    },
    crimsonSnap: {
      about: 'High-tension scarlet curse with five jagged fractures, fast pulsing seep and dense falling wood splinters.',
      colors: ['#ff4d6d', '#3c162f', '#ffb703'],
      speed: 1.35,
      params: { crackCount: 5, seepRate: 1.75, splinters: 24, snappedCurl: 1.65 },
    },
    ashenDirge: {
      about: 'Mournful pale silver-violet hex with a single deep slowly breathing fracture and hushed drifting light.',
      colors: ['#c8b6ff', '#495057', '#e0aaff'],
      speed: 0.72,
      params: { crackCount: 1, crackGlow: 1.4, seepRate: 0.5, splinters: 4 },
    },
    quietHairline: {
      about: 'Subtle tight hairline fracture with minimal spruce seepage, no curled broken wire and softened audio.',
      params: { crackCount: 2, crackWidth: 0.55, seepMotes: 8, splinters: 4 },
      parts: { snappedWhip: { off: true } },
      volume: 0.6,
    },
    grandConcertHex: {
      about: 'Towering concert-hall harp splitting open with wide luminous seams, sweeping wire curl and falling flakes.',
      params: { harpSize: 1.7, crackCount: 5, crackWidth: 1.75, crackGlow: 1.8, splinters: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
