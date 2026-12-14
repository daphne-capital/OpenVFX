import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { holoCone, holoEmitter, holoImage } from '../../shapes/hologram.ts';

type Params =
  | 'height'
  | 'flicker'
  | 'tint'
  | 'emitterSize'
  | 'coneSpread'
  | 'imageSize'
  | 'scanLines'
  | 'motes';

const UP = Math.PI / 2;
// Two seconds: exact whole number of drawings at 15 fps (toon) and 12 fps (pixel) so the loop never stutters.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.5;

// Power-down close curves: finish cleanly before the last 12 fps pixel frame so nothing ghosts or pops.
const CLOSE_IMAGE = keys([0, 1], [0.54, 0]);
const CUT_IMAGE = keys([0, 1], [0.54, 1], [0.58, 0]);
const CLOSE_CONE = keys([0, 1], [0.6, 0]);
const CUT_CONE = keys([0, 1], [0.6, 1], [0.64, 0]);
const CLOSE_EMITTER = keys([0, 1], [0.56, 0]);
const SHRINK_MOTES = { size: keys([0, 1], [0.3, 0]) };

/** Shared builder for normal and reduced-motion versions so timing, parts and palette stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const emitterR = fx.p.emitterSize;
  const coneW = fx.p.coneSpread;
  const imgR = fx.p.imageSize;
  const flicker = calm ? 0 : fx.p.flicker;
  const tint = fx.p.tint;
  const scanLines = Math.round(fx.p.scanLines);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const hScale = H / 2.0;

  const coneHalfW = Math.max(emitterR * 1.1, coneW) * 1.15 * k;
  const coneHalfH = H * 0.58 * k;
  const baseW = Math.min(0.75, Math.max(0.2, (emitterR * 0.72) / Math.max(0.4, coneHalfW / k)));
  const topW = Math.min(0.86, Math.max(baseW + 0.14, (coneW * 0.92) / Math.max(0.4, coneHalfW / k)));
  const coneLines = Math.max(6, Math.round(scanLines * 0.85));
  const imgY = H * 0.88 * k;

  // ---- Opening (0..OPEN): geometric power-on so flat themes unfold cleanly without alpha-fade ghosts.
  // Motion is 0 during OPEN so every ring/scanline arrives at U = 0 right as the standing loop takes over at OPEN.
  fx.shape(holoEmitter, {
    name: 'emitter',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: (u) => emitterR * 1.25 * k * (0.2 + 0.8 * ease.out(u)),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.85 : 0.35,
    alpha: soft ? fade(0.25, 0) : 1,
    p: { radius: 0.78, tint, flicker: 0, motion: 0 },
  });
  fx.shape(holoCone, {
    name: 'cone',
    loop: false,
    dur: OPEN,
    pos: [0, coneHalfH * 0.88],
    size: [coneHalfW, coneHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.72 : 0.25,
    alpha: soft ? (u) => 0.86 * ease.out(u) : 1,
    p: { baseW, topW, tint, flicker: 0, lines: coneLines, open: (u) => ease.out(u), motion: 0 },
  });
  fx.shape(holoImage, {
    name: 'image',
    loop: false,
    dur: OPEN,
    pos: [0, imgY],
    size: imgR * 1.25 * k,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.9 : 0.35,
    alpha: soft ? fade(0.25, 0) : 1,
    p: { radius: 0.72, tint, flicker: 0, lines: scanLines, open: (u) => ease.out(u), motion: 0 },
  });

  // ---- 1. Floor emitter disc: concentric segmented sci-fi projector pad on the ground.
  fx.shape(holoEmitter, {
    name: 'emitter',
    at: OPEN,
    space: 'ground',
    size: emitterR * 1.25 * k,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.85 : 0.35,
    alpha: 1,
    p: {
      radius: 0.78,
      tint,
      flicker,
      motion: calm ? 0 : 1,
    },
    close: soft
      ? { size: CLOSE_EMITTER, alpha: keys([0, 1], [0.64, 0]) }
      : { size: CLOSE_EMITTER },
  });

  // ---- 2. Upward-fanning pale light cone rising from the floor emitter up to the hovering projection.
  fx.shape(holoCone, {
    name: 'cone',
    at: OPEN,
    pos: [0, coneHalfH * 0.88],
    size: [coneHalfW, coneHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.72 : 0.25,
    alpha: soft ? 0.86 : 1,
    p: {
      baseW,
      topW,
      tint,
      flicker,
      lines: coneLines,
      open: 1,
      motion: calm ? 0 : 1,
    },
    close: soft
      ? { p: { open: CLOSE_CONE }, size: CUT_CONE, alpha: keys([0, 1], [0.68, 0]) }
      : { p: { open: CLOSE_CONE }, size: CUT_CONE },
  });

  // ---- 3. Hovering translucent holographic projection built of upward-crawling scan lines.
  fx.shape(holoImage, {
    name: 'image',
    at: OPEN,
    pos: [0, imgY],
    size: imgR * 1.25 * k,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.9 : 0.35,
    alpha: 1,
    p: {
      radius: 0.72,
      tint,
      flicker,
      lines: scanLines,
      open: 1,
      motion: calm ? 0 : 1,
    },
    close: soft
      ? { p: { open: CLOSE_IMAGE }, size: CUT_IMAGE, alpha: keys([0, 1], [0.58, 0]) }
      : { p: { open: CLOSE_IMAGE }, size: CUT_IMAGE },
  });

  // ---- 4. Hovering centre emblem sprite: lets a game swap in its own sprite/Picture via `parts.emblem.sprite`!
  // Longest life (1.0 s) divides PERIOD (2.0 s) evenly so the hovering sprite loops seamlessly.
  fx.sprites({
    name: 'emblem',
    at: OPEN,
    sprite: 'flare',
    rate: 1,
    life: 1,
    from: { shape: 'point', at: [0, imgY] },
    speed: 0,
    size: imgR * 0.25 * k,
    sizeOver: keys([0, 0.88], [0.5, 1], [1, 0.88]),
    alpha: soft ? 0.82 : 1,
    alphaOver: 1,
    color: tint > 0.5 ? ['accent', 'core'] : ['accent', 'core', 'primary'],
    glow: soft ? 0.95 : 0.35,
    wobble: calm ? undefined : { amp: 0.03, freq: 1 },
    close: { size: CLOSE_IMAGE },
  });

  // ---- 5. Data motes rising inside the projection cone on real buoyant gravity (responds to Styling.gravity & wind).
  if (fx.p.motes >= 1) {
    const moteRate = fx.p.motes * (calm ? 0.55 : 1) * fx.intensity;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.65, 1],
      from: { shape: 'box', w: emitterR * 1.25, h: 0.25, at: [0, 0.12] },
      dir: UP,
      spread: Math.min(0.65, 0.2 + (coneW / Math.max(0.8, H)) * 0.26),
      speed: calm ? [0.45 * hScale, 0.85 * hScale] : [0.85 * hScale, 1.45 * hScale],
      // Negative gravity makes motes rise buoyantly while letting a game's gravity: 0 or wind act on them.
      gravity: -1.15 * hScale,
      drag: 0.25,
      size: [0.042, 0.082],
      sizeOver: keys([0, 0.25], [0.16, 1], [0.76, 0.75], [0.98, 0]),
      // Flat themes pop motes in and out by size rather than fading to ghosts.
      alphaOver: soft ? fade(0.1, 0.32) : 1,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.5 },
      color: tint > 0.5 ? ['accent', 'core', 'secondary'] : ['accent', 'secondary', 'primary', 'core'],
      glow: soft ? 0.95 : 0.35,
      close: SHRINK_MOTES,
    });
  }

  // ---- 6. Light: subtle steady holographic glow illuminating nearby surfaces.
  fx.light({
    name: 'light',
    pos: [0, imgY * 0.75],
    color: tint > 0.5 ? 'accent' : 'primary',
    intensity: (u) => 0.85 * (1 - flicker * 0.14 * (0.5 + 0.5 * Math.sin(u * TAU * 4))),
    radius: Math.max(coneW, emitterR) * 2.6 + 0.8,
    close: { alpha: keys([0, 1], [0.68, 0]) },
  });

  // Soft sci-fi projector hum while active; crisp shut-off chirp on stop.
  fx.sound('charge', { loop: true, volume: 0.28, pitch: 1.35 });
  fx.sound('pop', { when: 'stop', volume: 0.36, pitch: 0.85 });
}

export default defineEffect({
  id: 'tech.hologram',
  title: 'Hologram',
  category: 'tech',
  use: 'A steady sci-fi holographic projection: a pale light cone rises from a floor emitter to a hovering scan-lined image with rising motes. Place on the floor emitter pad; swap parts.emblem.sprite to project a custom icon.',
  find: {
    en: ['hologram', 'projection', 'holo', 'sci-fi display', 'scanlines', 'emitter', 'holomap', 'holographic'],
    zh: ['全息投影', '全息图', '科幻投影', '扫描线投影', '全息影像'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  center: [0, 1.05],
  extent: 2.35,
  // At max height (3.4), imageSize (1.35), coneSpread (1.85) and motes (36), everything stays inside 4.7 units of center.
  extentMax: 4.7,
  elemental: true,
  params: {
    height: { default: 2.0, min: 1.0, max: 3.4, about: 'Height of the projection cone from the floor emitter to the hovering hologram, in units.' },
    flicker: { default: 0.45, min: 0, max: 1, about: 'Strength of the holographic flicker and brief horizontal scan-line slip; 0 holds steady.' },
    tint: { default: 0.25, min: 0, max: 1, about: 'Colour shift between the primary hologram tone (0) and the accent warning tone (1).' },
    emitterSize: { default: 0.72, min: 0.4, max: 1.3, about: 'Radius of the projector emitter disc on the floor, in units.' },
    coneSpread: { default: 1.15, min: 0.65, max: 1.85, about: 'Half-width of the pale light cone where it meets the hovering hologram, in units.' },
    imageSize: { default: 0.82, min: 0.42, max: 1.35, about: 'Radius of the hovering scan-lined holographic projection, in units.' },
    scanLines: { default: 14, min: 6, max: 24, about: 'Density of upward-crawling horizontal scan lines across the projected image.' },
    motes: { default: 14, min: 0, max: 36, about: 'Glowing data motes rising inside the projection cone per second; 0 leaves none.' },
  },
  variants: {
    amberAlert: {
      about: 'An urgent amber warning projection: warm gold-orange hologram flickering briskly with dense scan lines.',
      colors: ['#ffb833', '#ff4d1a', '#ffe699', '#fff8e0'],
      params: { flicker: 0.9, tint: 0.65, scanLines: 20, motes: 22 },
    },
    tacticalMap: {
      about: 'A wide emerald tactical table map: low broad projection cone, wide emitter pad and calm steady scan lines.',
      colors: ['#38ff9c', '#0e8f68', '#c4ffe4', '#f0fff8'],
      params: { height: 1.35, emitterSize: 1.15, coneSpread: 1.7, imageSize: 1.15, flicker: 0.1, scanLines: 18 },
    },
    corrupted: {
      about: 'A damaged crimson transmission: glitchy red-magenta hologram slipping hard with sparse motes and no centre emblem.',
      colors: ['#ff3b6b', '#8f0f3d', '#ff99c2', '#ffe6f0'],
      params: { flicker: 1, tint: 0.9, scanLines: 10, motes: 6 },
      parts: { emblem: { off: true } },
    },
    tower: {
      about: 'A tall royal-blue command projection: towering slender beam lifting a crisp sapphire hologram high above the pad.',
      colors: ['#54b8ff', '#1c4ed8', '#ccebff', '#f5fbff'],
      params: { height: 3.1, emitterSize: 0.6, coneSpread: 0.95, imageSize: 0.95, motes: 28 },
    },
    clean: {
      about: 'A pristine steady showcase projection: zero flicker, crisp scan lines and no floating motes.',
      params: { flicker: 0, scanLines: 16, motes: 0 },
      parts: { motes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
