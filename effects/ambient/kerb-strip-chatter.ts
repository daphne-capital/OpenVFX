import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { kerbFloodGlare, kerbPaintedStrip, kerbTrackShadow } from '../../shapes/ambient-kerb-strip-chatter.ts';

type Params =
  | 'glareGain'
  | 'stripeWidth'
  | 'stripLength'
  | 'kerbDepth'
  | 'curveArc'
  | 'sweepRate'
  | 'shadowWidth'
  | 'dust';

// Two seconds: a crisp night-circuit traffic cadence that is a whole number of drawings in stepped themes
// (30 at 15 fps toon, 24 at 12 fps pixel) and evenly divisible by particle max lives (1 s and 0.5 s).
const PERIOD = 2;
const RELEASE = 0.6;
const UP = Math.PI / 2;

/** Matches kerb arch centreline in shapes/ambient-kerb-strip-chatter.ts. */
function kerbArchY(x: number, len: number, curve: number): number {
  const nx = Math.max(-1.2, Math.min(1.2, x / Math.max(len, 0.3)));
  return curve * (0.45 - nx * nx);
}

/** Smooth close curve over release: vanishes cleanly before the end with no lingering speck on flat themes. */
function closeKerb(flat: boolean): (e: number) => number {
  return (e) => {
    const s = 1 - ease.in(clamp01(e / 0.78));
    return flat && s < 0.16 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const glare = fx.p.glareGain;
  const stripe = fx.p.stripeWidth;
  const len = fx.p.stripLength;
  const depth = fx.p.kerbDepth;
  const curve = fx.p.curveArc;
  const sweep = Math.round(fx.p.sweepRate);
  const shadowW = fx.p.shadowWidth;
  const phase = fx.rand.next();
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const shut = closeKerb(flat);
  const ribbonClose = { size: keys([0, 1], [0.22, 0]), alpha: keys([0, 1], [0.22, 1], [0.24, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // Unified quad centred at [0, 0] across all three shapes so close(), scale and stretch stay aligned,
  // with generous margin so floodlight glare never clips a border even at max parameters.
  const quadW = len + 0.58;
  const quadH = depth * 1.55 + Math.abs(curve) + 0.34 * Math.min(glare, 1.9) + 0.56;

  const kerb = {
    hx: quadW,
    hy: quadH,
    len,
    depth,
    stripe,
    curve,
    glare,
    sweep,
    shadowW,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
    phase,
  };

  // ---- 1. Tarmac shoulder apron, trackside boundary stripe, and crossing car shadow.
  fx.shape(kerbTrackShadow, {
    name: 'carShadow',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.12,
    p: { ...kerb, width: 0.08 * Math.sqrt(chunk) },
    close: { size: shut },
  });

  // ---- 2. Alternating painted motorsport kerb rumble-blocks brightening in turn behind the shadow.
  fx.shape(kerbPaintedStrip, {
    name: 'kerbBlocks',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.32,
    p: { ...kerb, width: 0.08 * Math.sqrt(chunk) },
    close: { size: shut },
  });

  // ---- 3. Warm overhead stadium floodlight glare & specular gleam sweeping across the lit blocks.
  fx.shape(kerbFloodGlare, {
    name: 'floodGlare',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: 0.94,
    p: { ...kerb, width: 0.072 * Math.sqrt(chunk) },
    close: { size: shut, p: { width: ramp(1, 0, ease.out) } },
  });

  // ---- 4. Specular highlight ribbon skimming rapidly along the raised front lip of the painted kerb blocks.
  const lipWidth = (0.06 + 0.03 * Math.min(glare, 1.8)) * Math.sqrt(chunk);
  fx.ribbon({
    name: 'lipGlint',
    path: (s, u): Vec2 => {
      const span = len * 2 + 1.8;
      const sweepT = calm ? 0.52 : (u * sweep + phase) % 1;
      const carX = -len - 0.9 + span * sweepT;
      const trailCenter = carX - shadowW * 0.65;
      const segSpan = Math.min(len * 1.1, shadowW * 1.45);
      const x = Math.max(-len * 0.94, Math.min(len * 0.94, trailCenter + (s - 0.5) * segSpan));
      const y = kerbArchY(x, len, curve) + depth * 0.28;
      return [x, y];
    },
    width: (u) => {
      const span = len * 2 + 1.8;
      const sweepT = calm ? 0.52 : (u * sweep + phase) % 1;
      const carX = -len - 0.9 + span * sweepT;
      const trailCenter = carX - shadowW * 0.65;
      const inRow = 1 - clamp01((Math.abs(trailCenter) - len * 0.85) / 0.65);
      return lipWidth * (calm ? 0.75 : inRow);
    },
    taper: (s) => Math.sin(s * Math.PI),
    color: ['accent', 'core', 'primary'],
    alpha: flat ? 1 : (u) => {
      const span = len * 2 + 1.8;
      const sweepT = calm ? 0.52 : (u * sweep + phase) % 1;
      const trailCenter = -len - 0.9 + span * sweepT - shadowW * 0.65;
      const inRow = 1 - clamp01((Math.abs(trailCenter) - len * 0.85) / 0.65);
      return calm ? 0.78 : 0.92 * inRow;
    },
    glow: 0.96,
    segments: 18,
    close: ribbonClose,
  });

  // ---- 5. Chalky track dust rising gently off the painted kerb blocks in the car's wake.
  const dustRate = fx.p.dust * 0.6 * fx.intensity;
  const dustSize = pix ? keys([0, 0.35], [0.16, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.78, 0.85], [1, 0.15]);
  const dustAlpha = pix ? undefined : fade(0.14, 0.32);
  fx.sprites({
    name: 'kerbDust',
    at: 0.16,
    sprite: 'mote',
    rate: dustRate,
    life: [0.55, 1],
    from: { shape: 'line', from: [-len * 0.85, 0], to: [len * 0.85, 0] },
    dir: UP,
    spread: 0.55,
    speed: calm ? [0.06, 0.15] : [0.18, 0.42],
    gravity: calm ? -0.4 : -1.2,
    drag: 1.5,
    wobble: calm ? undefined : { amp: 0.09, freq: 1.4 },
    size: [0.06, 0.11],
    sizeOver: dustSize,
    alphaOver: dustAlpha,
    color: ['core', 'accent', 'primary'],
    glow: 0.8,
    close: shrinkOut,
  });

  // ---- 6. Flaked paint chips & trackside gravel grit tossed by kerb chatter and settling onto the verge.
  const chipRate = fx.p.dust * 0.4 * fx.intensity;
  fx.sprites({
    name: 'paintChips',
    at: 0.16,
    sprite: 'shard',
    rate: chipRate,
    life: [0.3, 0.5],
    from: { shape: 'line', from: [-len * 0.8, 0.05], to: [len * 0.8, 0.05] },
    dir: UP,
    spread: 1.2,
    speed: calm ? [0.14, 0.3] : [0.42, 0.92],
    gravity: calm ? 1.0 : 2.6,
    drag: 1.1,
    size: [0.055, 0.092],
    aspect: [1.15, 1.8],
    sizeOver: pix ? keys([0, 0.4], [0.15, 1], [0.75, 0.75], [1, 0]) : keys([0, 0.3], [0.15, 1], [1, 0.25]),
    alphaOver: pix ? undefined : fade(0.1, 0.32),
    color: ['primary', 'accent', 'secondary'],
    glow: 0.6,
    close: shrinkOut,
  });

  // ---- 7. Warm overhead stadium floodlight pulsing subtly as each shadow sweeps clear.
  fx.light({
    name: 'floodLight',
    pos: [0, 0.25],
    color: 'accent',
    intensity: (u) => {
      const sweepT = calm ? 0.52 : (u * sweep + phase) % 1;
      const peak = Math.exp(-(((sweepT - 0.55) / 0.28) ** 2));
      return (0.55 + 0.55 * peak) * Math.min(1.6, 0.55 + 0.55 * glare);
    },
    radius: len * 2.1 + 1.4,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Stop settle: tiny brief wake puff as the kerb row settles back to quiet matte.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'kerbDust',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.dust * 0.28 * k)),
      emit: 0.1,
      life: [0.16, 0.24],
      from: { shape: 'line', from: [-len * 0.65, 0], to: [len * 0.65, 0] },
      dir: UP,
      spread: 0.5,
      speed: [0.22, 0.48],
      gravity: -1.0,
      drag: 1.5,
      size: [0.055, 0.092],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'accent'],
      glow: 0.8,
    });
  }

  // ---- Subtle passing-car chatter rumble feel & race-night audio.
  fx.feel({ at: 0.35, shake: 0.035, zoom: 0.012 });
  fx.sound('whoosh', { at: 0.25, volume: 0.36, pitch: 0.85 });
  fx.sound('rain', { loop: true, volume: 0.14, pitch: 0.68 });
  fx.sound('whoosh', { when: 'stop', volume: 0.25, pitch: 0.62 });
}

export default defineEffect({
  id: 'ambient.kerb-strip-chatter',
  title: 'Kerb Strip Chatter',
  category: 'ambient',
  kind: 'shadow',
  objects: ['kerbBlocks'],
  source: 'kerb-strip-chatter/kerb-strip-red-white-glow',
  use: 'Alternating painted motorsport kerb blocks sit under floodlights, brightening block-by-block in warm sheen as a passing car shadow sweeps across. Place it along a track apex and stop it when clear.',
  find: {
    en: [
      'kerb strip',
      'racing kerb',
      'apex curb',
      'red white kerb',
      'rumble strip',
      'floodlight sheen',
      'car shadow',
      'motorsport curb',
      'kerb chatter',
    ],
    zh: ['路肩条', '赛道红白路肩', '弯心路肩', '泛光灯反光', '赛车阴影', '震动带'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 2.9,
  // At max params (stripLength 3.2, kerbDepth 0.72, curveArc 0.5, glareGain 1.9): quadW reaches 3.78, quadH 2.83.
  extentMax: 4.0,
  elemental: true,
  params: {
    glareGain: {
      default: 1,
      min: 0.3,
      max: 1.9,
      about: 'Intensity and reach of the warm floodlight sheen catching each kerb block as the car shadow passes.',
    },
    stripeWidth: {
      default: 0.42,
      min: 0.22,
      max: 0.72,
      about: 'Width of each alternating painted kerb block along the strip, in units.',
    },
    stripLength: {
      default: 2.25,
      min: 1.3,
      max: 3.2,
      about: 'Half-length of the painted motorsport kerb row in units.',
    },
    kerbDepth: {
      default: 0.48,
      min: 0.32,
      max: 0.72,
      about: 'Half-depth of the raised kerb blocks from track edge to outer verge, in units.',
    },
    curveArc: {
      default: 0.28,
      min: -0.5,
      max: 0.5,
      about: 'Gentle apex curvature of the racing kerb strip; 0 lays a straight pit-lane kerb.',
    },
    sweepRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Car shadow passes crossing the kerb row per 2 s loop; rounded to a whole number so the loop has no jump.',
    },
    shadowWidth: {
      default: 0.75,
      min: 0.35,
      max: 1.25,
      about: 'Width of the passing car shadow band sweeping across the painted kerb blocks, in units.',
    },
    dust: {
      default: 14,
      min: 0,
      max: 36,
      about: 'Chalky kerb dust and flaked paint chips stirred up by the passing wake per second; 0 for none.',
    },
  },
  variants: {
    grandPrixRed: {
      about: 'Classic night-circuit red-and-white apex kerb glowing under warm stadium floodlights.',
      colors: ['#e82a34', '#262b38', '#ffd27a'],
      params: { stripeWidth: 0.44, glareGain: 1.25, curveArc: 0.34 },
    },
    wetNight: {
      about: 'A rain-slicked midnight circuit kerb with bright silver-cyan glare, rapid shadow sweeps, and misty spray.',
      colors: ['#ff4757', '#1a2840', '#7ae8ff'],
      glow: 1.35,
      params: { glareGain: 1.75, sweepRate: 2, dust: 24 },
    },
    enduranceBlue: {
      about: 'A wide blue-and-yellow chicane rumble strip with rapid traffic passes and narrow alternating blocks.',
      colors: ['#2b7fff', '#1b2640', '#ffdc3b'],
      params: { stripeWidth: 0.28, stripLength: 2.9, sweepRate: 3, dust: 26 },
    },
    quietPitLane: {
      about: 'A straight matte pit-entry kerb under dim lamps: low glare, slow shadow drift, and no flaked paint chips.',
      colors: ['#c94a42', '#2c2e33', '#e0c69a'],
      speed: 0.65,
      params: { curveArc: 0, glareGain: 0.45, dust: 6 },
      parts: { paintChips: { off: true } },
    },
    compactChicane: {
      about: 'A tight short apex kerb with broad painted blocks, strong bend, and no loose dust.',
      params: { stripLength: 1.4, stripeWidth: 0.62, curveArc: 0.46, dust: 0 },
    },
    goldBorderGlow: {
      about: 'A long straight warm gold border strip whose blocks brighten in turn under a strong golden sheen.',
      colors: ['#f2b53a', '#3a2a12', '#fff0b0'],
      glow: 1.2,
      params: { curveArc: 0, stripLength: 2.9, stripeWidth: 0.34, glareGain: 1.6, dust: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
