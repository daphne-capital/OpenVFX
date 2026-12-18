import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { barkHollow, hollowBrim, streamPool } from '../../shapes/bark-hollow-overflow.ts';

type Params =
  | 'dropHeight'
  | 'streamWidth'
  | 'flowRate'
  | 'hollowSize'
  | 'poolSpread'
  | 'rippleWave'
  | 'droplets'
  | 'splash';

// Two seconds: exact whole number of stepped drawings in toon (30 @ 15 fps) and pixel (24 @ 12 fps).
const PERIOD = 2;
const OPEN = 0.25;
const RELEASE = 0.6;
const UP = Math.PI / 2;

// Spill lip position inside the barkHollow / hollowBrim quad UV space (-1..1).
const LIP_UV_X = 0.68;
const LIP_UV_Y = -0.14;

/** Shared builder for normal and reduced-motion versions; `calm` steadies the shimmer and softens spray. */
function make(fx: Fx<Params>, calm: boolean): void {
  const dropH = fx.p.dropHeight;
  const sWidth = fx.p.streamWidth;
  const flow = fx.p.flowRate;
  const hSize = fx.p.hollowSize;
  const pSpread = fx.p.poolSpread;
  const wave = fx.p.rippleWave;
  const n = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Small seeded organic variation so repeated hollows in a forest never read as identical clones.
  const tilt = fx.rand.range(-0.045, 0.045);
  const wavePhase = fx.rand.next() * TAU;

  // Align the carved bark hollow lip notch exactly with world origin (0, 0) at every hollowSize.
  const hollowHalfW = 0.80 * hSize;
  const hollowHalfH = 0.56 * hSize;
  const hollowPos: readonly [number, number] = [-LIP_UV_X * hollowHalfW, -LIP_UV_Y * hollowHalfH];

  // Landing spot of the thin overflowing stream at the catch pool below.
  const landX = 0.52 + 0.34 * flow;
  const landY = -dropH;
  const poolHalfW = 0.78 * pSpread;
  const poolHalfH = 0.34 * pSpread;
  const impactY = landY + 0.06 * poolHalfH;

  // Clean shrink-out close curves so flat and pixel themes never leave alpha ghosts or checkerboards.
  const hollowClose = { size: keys([0, 1], [0.14, 1.03], [0.60, 0]) };
  const brimClose = { size: keys([0, 1], [0.12, 1.02], [0.54, 0]) };
  const poolClose = { size: keys([0, 1], [0.14, 1.02], [0.58, 0]) };
  const streamClose = flat
    ? { size: keys([0, 1], [0.18, 0.62], [0.26, 0]), alpha: keys([0, 1], [0.25, 1], [0.26, 0]) }
    : { size: keys([0, 1], [0.24, 0.42], [0.40, 0]), alpha: keys([0, 1], [0.38, 1], [0.40, 0]) };
  const particleClose = { size: keys([0, 1], [0.34, 0]) };

  // ---- 1. barkHollow (objects prop): gnarled carved tree-bark cradle with grain ridges and spill notch.
  // Anchor the spill lip at (0, 0) throughout the opening scale so there is never a gap at the stream join.
  const barkParams = { lipX: LIP_UV_X, lipY: LIP_UV_Y, grain: 1, calm: calm ? 1 : 0 };
  const hollowOpenScale = (u: number): number => 0.45 + 0.55 * ease.outCubic(u);
  fx.shape(barkHollow, {
    name: 'barkHollow',
    loop: false,
    dur: OPEN,
    pos: (u) => {
      const sc = hollowOpenScale(u);
      return [-LIP_UV_X * hollowHalfW * sc, -LIP_UV_Y * hollowHalfH * sc];
    },
    size: [(u) => hollowHalfW * hollowOpenScale(u), (u) => hollowHalfH * hollowOpenScale(u)],
    rot: tilt,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0,
    p: barkParams,
  });
  fx.shape(barkHollow, {
    name: 'barkHollow',
    at: OPEN,
    pos: hollowPos,
    size: [hollowHalfW, hollowHalfH],
    rot: tilt,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0,
    p: barkParams,
    close: hollowClose,
  });

  // ---- 2. brim: brimming convex liquid meniscus pooling in the hollow and curving over the spill lip.
  const brimParams = { lipX: LIP_UV_X, lipY: LIP_UV_Y, wave, calm: calm ? 1 : 0 };
  const brimOpenScale = (u: number): number => 0.42 + 0.58 * ease.outCubic(u);
  fx.shape(hollowBrim, {
    name: 'brim',
    loop: false,
    dur: OPEN,
    pos: (u) => {
      const sc = brimOpenScale(u);
      return [-LIP_UV_X * hollowHalfW * sc, -LIP_UV_Y * hollowHalfH * sc];
    },
    size: [(u) => hollowHalfW * brimOpenScale(u), (u) => hollowHalfH * brimOpenScale(u)],
    rot: tilt,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat || calm ? 0 : 0.45,
    p: brimParams,
  });
  fx.shape(hollowBrim, {
    name: 'brim',
    at: OPEN,
    pos: hollowPos,
    size: [hollowHalfW, hollowHalfH],
    rot: tilt,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat || calm ? 0 : 0.45,
    p: brimParams,
    close: brimClose,
  });

  // ---- 3. pool: elliptical catch pool with two staggered expanding ripples right where the thin stream lands.
  const rippleW = Math.min(0.095, 0.072 * Math.max(1, chunk * 0.85));
  const poolParams = { radius: 0.78, rippleWidth: rippleW, wave, calm: calm ? 1 : 0 };
  fx.shape(streamPool, {
    name: 'pool',
    loop: false,
    dur: OPEN,
    pos: [landX, landY],
    size: [(u) => poolHalfW * (0.25 + 0.75 * ease.outCubic(u)), (u) => poolHalfH * (0.25 + 0.75 * ease.outCubic(u))],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat || calm ? 0 : 0.35,
    p: poolParams,
  });
  fx.shape(streamPool, {
    name: 'pool',
    at: OPEN,
    pos: [landX, landY],
    size: [poolHalfW, poolHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat || calm ? 0 : 0.35,
    p: poolParams,
    close: poolClose,
  });

  // ---- 4. stream: thin continuous overflowing liquid thread + glossy inner sheen filament curving from lip to pool.
  const startX = -0.07 * hSize;
  const startY = 0.025 * hSize;
  const baseW = 0.088 * sWidth * Math.max(1, chunk * 0.82);
  const shimmerAmp = calm ? 0 : 0.028 * wave * Math.min(1.25, dropH / 1.85);
  const streamPath = (s: number, u: number, moving: boolean, offset: number): readonly [number, number] => {
    const ripple = moving ? Math.sin((s * 3.0 - u * 4.0) * TAU + wavePhase) * shimmerAmp * s * (1 - s) : 0;
    const x = startX + (landX - startX) * (1 - (1 - s) ** 1.65) + ripple + offset;
    const y = startY + (impactY - startY) * (s ** 1.85) + offset * 0.35;
    return [x, y];
  };
  // Rounds cleanly into the brimming lip, tapers into a slender accelerating thread, and flares slightly at pool entry.
  const streamTaper = (s: number): number => {
    const join = s < 0.06 ? 0.62 + 0.38 * ease.out(s / 0.06) : 1;
    const lip = 1.08 - 0.30 * ease.out(Math.min(1, s / 0.30));
    const entry = s > 0.84 ? 1 + 0.22 * ((s - 0.84) / 0.16) : 1;
    return join * lip * entry;
  };
  const introW = (u: number): number => baseW * (0.55 + 0.45 * ease.out(u));
  const loopW = (u: number): number => baseW * (1 + (calm ? 0 : 0.07 * Math.sin(u * 2 * TAU + wavePhase)));

  fx.ribbon({
    name: 'stream',
    loop: false,
    dur: OPEN,
    path: (s, u) => streamPath(s, u, false, 0),
    head: ramp(0.06, 1, ease.outCubic),
    tail: 0,
    width: introW,
    taper: streamTaper,
    color: ['core', 'primary', 'secondary'],
    alpha: 1,
    glow: flat || calm ? 0 : 0.72,
    segments: 22,
  });
  fx.ribbon({
    name: 'stream',
    at: OPEN,
    path: (s, u) => streamPath(s, u, true, 0),
    head: 1,
    tail: 0,
    width: loopW,
    taper: streamTaper,
    color: ['core', 'primary', 'secondary'],
    alpha: 1,
    glow: flat || calm ? 0 : 0.72,
    segments: 22,
    close: streamClose,
  });

  // Slender shimmering highlight filament hugging the front edge of the thin stream.
  const sheenOffset = baseW * 0.15;
  fx.ribbon({
    name: 'stream',
    loop: false,
    dur: OPEN,
    path: (s, u) => streamPath(s, u, false, sheenOffset),
    head: ramp(0.06, 1, ease.outCubic),
    tail: 0,
    width: (u) => introW(u) * 0.42,
    taper: streamTaper,
    color: ['core', 'accent', 'core'],
    alpha: 1,
    glow: flat || calm ? 0 : 0.92,
    segments: 18,
  });
  fx.ribbon({
    name: 'stream',
    at: OPEN,
    path: (s, u) => streamPath(s, u, true, sheenOffset),
    head: 1,
    tail: 0,
    width: (u) => loopW(u) * 0.42,
    taper: streamTaper,
    color: ['core', 'accent', 'core'],
    alpha: 1,
    glow: flat || calm ? 0 : 0.92,
    segments: 18,
    close: streamClose,
  });

  // ---- 5. droplets: fine liquid beads detaching from the lip and stream arc under real gravity (respects gravity/wind).
  // Longest life (0.5 s) divides PERIOD (2 s) cleanly for seamless loops.
  if (fx.p.droplets > 0) {
    const dropG = 5.5 + 3.2 * (dropH / 1.85);
    const dropSizeOver = pix
      ? keys([0, 0.45], [0.18, 1], [0.76, 0.78], [1, 0])
      : keys([0, 0.35], [0.16, 1], [0.78, 0.76], [1, 0]);
    fx.sprites({
      name: 'droplets',
      at: OPEN,
      sprite: 'drop',
      rate: fx.p.droplets * (calm ? 0.5 : 1) * n,
      life: [0.25, 0.5],
      from: { shape: 'line', from: [0.08, -0.03], to: [landX * 0.56, landY * 0.25] },
      dir: -0.78,
      spread: 0.34,
      speed: [0.45 * flow, 1.05 * flow],
      gravity: dropG,
      drag: 0.4,
      rot: 'velocity',
      size: [0.054, 0.084],
      aspect: [1.4, 2.05],
      sizeOver: dropSizeOver,
      alphaOver: flat ? undefined : fade(0.08, 0.25),
      color: ['core', 'primary', 'accent'],
      glow: flat || calm ? 0 : 0.78,
      close: particleClose,
    });
  }

  // ---- 6. splash: crisp micro-splash droplets hopping off the catch pool impact and falling back under gravity.
  // Longest life (0.5 s) divides PERIOD (2 s).
  if (fx.p.splash > 0) {
    fx.sprites({
      name: 'splash',
      at: OPEN,
      sprite: 'mote',
      rate: fx.p.splash * (calm ? 0.45 : 1) * n,
      life: [0.24, 0.5],
      from: { shape: 'line', from: [landX - 0.14 * pSpread, impactY + 0.03], to: [landX + 0.14 * pSpread, impactY + 0.03] },
      dir: UP,
      spread: 1.35,
      speed: [1.35, 2.45],
      gravity: 11.4,
      drag: 0.65,
      size: flat ? [0.05, 0.068] : [0.058, 0.09],
      sizeOver: keys([0, 0.42], [0.18, 1], [0.75, 0.72], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: flat || calm ? 0 : 0.88,
      close: particleClose,
    });
  }

  // ---- light & sound: soft liquid sheen light and steady delicate woodland trickle.
  fx.light({
    name: 'pool',
    at: OPEN,
    pos: [landX * 0.65, landY * 0.55],
    color: 'primary',
    intensity: (u) => (calm ? 0.45 : 0.72 + 0.1 * Math.cos(u * 2 * TAU)),
    radius: dropH * 1.05 + 1.15,
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });
  fx.sound('rain', { loop: true, volume: 0.36, pitch: 1.48 });
  fx.sound('pop', { at: OPEN + 0.35, volume: 0.28, pitch: 1.68 });
  fx.sound('whoosh', { when: 'stop', volume: 0.22, pitch: 0.9 });
}

export default defineEffect({
  id: 'liquid.bark-hollow-overflow',
  title: 'Bark hollow overflowing thin stream',
  category: 'liquid',
  use: 'A brimming tree-bark hollow overflowing in a thin, steady liquid stream into a rippling catch pool below: place the origin at the bark spill lip.',
  find: {
    en: [
      'bark hollow overflowing thin stream',
      'bark hollow overflow',
      'tree hollow stream',
      'thin water stream',
      'overflowing bark',
      'woodland trickle',
      'sap overflow',
      'forest water trickle',
    ],
    zh: ['树皮凹槽溢流细水流', '树洞溢水', '细水流', '树皮水流', '林间细流', '树液溢出'],
  },
  events: ['weather.rain'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  // Default spans x [-1.34, +1.64], y [-2.19, +0.64]; centered at [0.18, -0.78] with half-size 1.68.
  extent: 1.68,
  center: [0.18, -0.78],
  // Combined max (hollowSize 1.55, dropHeight 3.1, flowRate 1.8, poolSpread 1.75) spans x [-2.08, +2.50], y [-3.70, +0.99].
  extentMax: 3.35,
  elemental: true,
  kind: 'liquid',
  objects: ['barkHollow'],
  params: {
    dropHeight: { default: 1.85, min: 1.0, max: 3.1, about: 'Vertical distance in units from the bark hollow lip down to the catch pool.' },
    streamWidth: { default: 1.0, min: 0.5, max: 1.9, about: 'Thickness multiplier of the overflowing thin stream: 0.5 delicate thread, 1.9 fuller pour.' },
    flowRate: { default: 1.0, min: 0.45, max: 1.8, about: 'Speed and horizontal arc reach of the overflowing stream as it spills over the bark lip.' },
    hollowSize: { default: 1.0, min: 0.65, max: 1.55, about: 'Size multiplier of the tree-bark hollow cradle and its brimming meniscus.' },
    poolSpread: { default: 1.0, min: 0.55, max: 1.75, about: 'Width of the rippling catch pool formed where the stream lands.' },
    rippleWave: { default: 1.0, min: 0.3, max: 2.0, about: 'Strength of the downward shimmer undulations along the stream and surface ripples in the pool.' },
    droplets: { default: 14, min: 0, max: 34, about: 'Loose falling beads detaching along the stream per second; 0 for none.' },
    splash: { default: 18, min: 0, max: 42, about: 'Fine splash droplets hopping off the catch pool impact per second; 0 for none.' },
  },
  variants: {
    amberSap: {
      about: 'Thick golden tree resin oozing slowly from the hollow in a wider, glassy amber thread with minimal splash.',
      colors: ['#ffb732', '#6e3b14', '#fff0a6'],
      speed: 0.7,
      params: { streamWidth: 1.45, flowRate: 0.65, rippleWave: 0.5, droplets: 6, splash: 4 },
    },
    rainRunoff: {
      about: 'Brisk storm rainwater gushing over the bark notch into a wide, lively puddle with dense droplets and splash.',
      colors: ['#56d0ff', '#2c4a5c', '#ccf4ff'],
      speed: 1.2,
      params: { streamWidth: 1.25, flowRate: 1.55, poolSpread: 1.45, rippleWave: 1.65, droplets: 28, splash: 36 },
    },
    springTrickle: {
      about: 'A quiet woodland trickle: a hairline stream falling gently into a small, calm pool with sparse beads.',
      colors: ['#7be8c6', '#3d5c3b', '#e2fff5'],
      speed: 0.85,
      params: { dropHeight: 1.4, streamWidth: 0.6, flowRate: 0.6, poolSpread: 0.72, droplets: 5, splash: 6 },
    },
    moonDew: {
      about: 'Luminous enchanted dew overflowing an ancient hollow with a tall, shimmering violet-cyan stream.',
      colors: ['#8f7bff', '#3b2459', '#6ef7ff'],
      glow: 1.35,
      params: { dropHeight: 2.55, streamWidth: 0.85, flowRate: 1.2, rippleWave: 1.5, droplets: 22, splash: 26 },
    },
    whiteLiquidFold: {
      about: 'A broad ribbon of white liquid folds downward as it spills into a rippling puddle.',
      colors: ['#e6ebf4', '#8896ae', '#fffef9'],
      glow: 0,
      speed: 0.82,
      params: { dropHeight: 1, streamWidth: 1.9, flowRate: 0.55, poolSpread: 1.3, rippleWave: 0.75, droplets: 3, splash: 9 },
      parts: { barkHollow: { off: true }, brim: { off: true }, stream: { size: 4 } },
    },
    bareStream: {
      about: 'Only the brimming overflow, thin stream and catch pool with the bark hollow prop hidden for custom tree art.',
      params: { streamWidth: 1.1, flowRate: 1.15, poolSpread: 1.2 },
      parts: { barkHollow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
