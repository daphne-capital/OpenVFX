import { clamp01, defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { doorFrame, doorInterior, floorSpill } from '../../shapes/light-door.ts';

type Params = 'width' | 'height' | 'spillLength' | 'spillFan' | 'frameWidth' | 'motes' | 'drift' | 'pulse';

// Two seconds: an exact whole number of stepped drawings (30 in toon 15 fps, 24 in pixel 12 fps), so loops never stutter.
const PERIOD = 2;
// Opening duration: vertical line appears and splits sideways into the rectangular doorway in 0.4 s.
const OPEN = 0.4;
// Closing release: doorway narrows back to a vertical line, then winks out cleanly.
const RELEASE = 0.6;
// Quad padding in units around the doorway for soft glow.
const PAD = 0.36;

/** Shared builder for full and reduced-motion versions. `calm` keeps the glowing door and slow drift without strong pulsing. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const H = fx.p.height;
  const halfW = W * 0.5;
  const halfH = H * 0.5;
  const spillLen = fx.p.spillLength;
  const spillFarHalf = halfW * fx.p.spillFan;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const beat = fx.p.pulse * (calm ? 0.25 : 1);

  const doorQuad: readonly [number, number] = [halfW + PAD, halfH + PAD];
  const doorPos: readonly [number, number] = [0, halfH];
  const frameThick = (soft ? 0.072 : 0.07 * Math.sqrt(chunk)) * fx.p.frameWidth;

  // Floor spill lies in ground space directly in front of the doorway sill (y = 0 -> y = -spillLen), inset inside its
  // quad by spillPadY so neither the bright sill nor the far halo touches the quad border.
  const spillPadX = soft ? 0.32 : 0.18;
  const spillPadY = soft ? 0.32 : 0.18;
  const spillQuad: readonly [number, number] = [spillFarHalf + spillPadX, spillLen * 0.5 + spillPadY];
  const spillPos: readonly [number, number] = [0, -spillLen * 0.5];

  // ---- Opening curves (0..OPEN = 0.4 s) ----
  // 0..0.22 of OPEN: thin vertical line shoots open vertically.
  // 0.14..1.0 of OPEN: line splits sideways into the full rectangular doorway while light spills across the floor.
  const introTall = (u: number): number => ease.outCubic(clamp01(u / 0.22));
  const introOpen = (u: number): number => ease.outCubic(clamp01((u - 0.14) / 0.86));
  const introSpillReach = (u: number): number => ease.outCubic(clamp01((u - 0.24) / 0.76));

  // ---- Closing curves over release (0..1 after stop()) ----
  // 0..0.64: doorway narrows smoothly back to a thin vertical line while floor spill retracts into the threshold.
  // 0.64..0.88: vertical line collapses into a pinpoint and winks out; quad stops submitting by 0.90.
  const closeOpen = (e: number): number => 1 - ease.inOut(clamp01(e / 0.64));
  const closeTall = (e: number): number => 1 - ease.in(clamp01((e - 0.62) / 0.26));
  const closeThick = keys([0, 1], [0.64, 1.15], [0.88, 0], [1, 0]);
  const closeDoorQuad = keys([0, 1], [0.89, 1], [0.9, 0], [1, 0]);
  const closeSpillReach = (e: number): number => 1 - ease.in(clamp01(e / 0.68));
  const closeSpillQuad = keys([0, 1], [0.7, 1], [0.72, 0], [1, 0]);
  const closeMotes = { size: keys([0, 1], [0.35, 0]) };

  const breathe = pulse(1);
  const spillAlpha = soft ? 1 : pixel ? 1 : 0.6;

  // ---- 1. Floor spill (ground space): opening + standing seamless loop ----
  fx.shape(floorSpill, {
    name: 'spill', space: 'ground', loop: false, dur: OPEN, pos: spillPos, size: spillQuad,
    color: 'secondary', color2: 'primary', glow: soft ? 0.78 : 0, alpha: spillAlpha,
    p: { base: halfW, fan: spillFarHalf, length: spillLen, pad: spillPadY, open: introOpen, reach: introSpillReach, pulse: 0, flat: flat ? 1 : 0 },
  });
  fx.shape(floorSpill, {
    name: 'spill', space: 'ground', at: OPEN, pos: spillPos, size: spillQuad,
    color: 'secondary', color2: 'primary', glow: soft ? 0.78 : 0, alpha: spillAlpha,
    p: { base: halfW, fan: spillFarHalf, length: spillLen, pad: spillPadY, open: 1, reach: 1, pulse: beat, flat: flat ? 1 : 0 },
    close: { size: closeSpillQuad, p: { open: closeOpen, reach: closeSpillReach } },
  });

  // ---- 2. Soft doorway halo behind the rectangle (soft themes only) ----
  if (soft) {
    fx.shape(glow, {
      name: 'interior', loop: false, dur: OPEN, pos: doorPos,
      size: [halfW * 1.45 + 0.35, halfH * 1.2 + 0.3],
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.24 * introOpen(u), p: { power: 1.9 },
    });
    fx.shape(glow, {
      name: 'interior', at: OPEN, pos: doorPos,
      size: [halfW * 1.45 + 0.35, halfH * 1.2 + 0.3],
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.24 + 0.06 * beat * breathe(u), p: { power: 1.9 },
      close: { size: closeDoorQuad, alpha: keys([0, 1], [0.7, 0.3], [0.88, 0]) },
    });
  }

  // ---- 3. Bright featureless interior rectangle: slightly softer than the hotter frame ----
  // Overlap marginally into the frame thickness so pixel themes never show a sub-pixel seam between interior and rim.
  const inHalfW = halfW + (pixel ? frameThick * 0.25 : 0);
  const inHalfH = halfH + (pixel ? frameThick * 0.25 : 0);
  fx.shape(doorInterior, {
    name: 'interior', loop: false, dur: OPEN, pos: doorPos, size: doorQuad,
    color: 'primary', color2: 'core', glow: soft ? 0.48 : 0, alpha: soft ? 0.88 : 1,
    p: { halfW: inHalfW, halfH: inHalfH, open: introOpen, tall: introTall, pulse: 0, bloom: soft ? 0.8 : 0 },
  });
  fx.shape(doorInterior, {
    name: 'interior', at: OPEN, pos: doorPos, size: doorQuad,
    color: 'primary', color2: 'core', glow: soft ? 0.48 : 0, alpha: soft ? 0.88 : 1,
    p: { halfW: inHalfW, halfH: inHalfH, open: 1, tall: 1, pulse: beat, bloom: soft ? 0.8 : 0 },
    close: { size: closeDoorQuad, p: { open: closeOpen, tall: closeTall } },
  });

  // ---- 4. Brighter rectangular doorway frame: thin vertical line splitting open, narrowing shut on stop ----
  fx.shape(doorFrame, {
    name: 'frame', loop: false, dur: OPEN, pos: doorPos, size: doorQuad,
    color: 'primary', color2: 'core', glow: soft ? 1 : 0, alpha: 1,
    p: {
      halfW, halfH, open: introOpen, tall: introTall,
      thick: (u) => frameThick * (0.72 + 0.28 * ease.out(clamp01(u / 0.25))),
      pulse: 0, bloom: soft ? 1 : 0,
    },
  });
  fx.shape(doorFrame, {
    name: 'frame', at: OPEN, pos: doorPos, size: doorQuad,
    color: 'primary', color2: 'core', glow: soft ? 1 : 0, alpha: 1,
    p: { halfW, halfH, open: 1, tall: 1, thick: frameThick, pulse: beat, bloom: soft ? 1 : 0 },
    close: { size: closeDoorQuad, p: { open: closeOpen, tall: closeTall, thick: closeThick } },
  });

  // Brief closing wink glint where the vertical line pinches shut (soft themes get a gentle pinpoint flash).
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'frame', when: 'stop', at: RELEASE * 0.74, dur: RELEASE * 0.18, pos: doorPos,
      size: [0.42 * k, 0.6 * k], color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.35, 0.9], [1, 0]), p: { power: 2.2 },
    });
  }

  // ---- 5. Luminous motes drifting out through the doorway along +x ----
  // Longest life (1.0 s) divides PERIOD (2.0 s) cleanly so the stream loops seamlessly.
  // Gentle buoyant negative gravity lifts motes softly in the light while respecting game `gravity` and `wind`.
  const moteRate = fx.p.motes * n;
  const drift = fx.p.drift;
  if (moteRate > 0) {
    const moteOrigin = { shape: 'box' as const, w: Math.max(0.22, W * 0.55), h: H * 0.84, at: [halfW * 0.35, halfH] as const };
    const moteSize: readonly [number, number] = soft ? [0.088, 0.148] : [0.055, 0.095];
    const moteSizeOver = keys([0, 0.15], [0.16, 1], [0.76, 0.85], [1, 0]);
    const moteAlpha = fade(0.1, 0.35);

    // Opening drift burst as the door finishes splitting open.
    fx.sprites({
      name: 'motes', loop: false, at: OPEN * 0.45, sprite: 'mote', count: Math.max(4, fx.p.motes * 0.45 * k),
      emit: 0.25, life: [0.6, 0.95], from: moteOrigin,
      dir: 0, spread: 0.42, speed: [1.15 * drift, 2.55 * drift], drag: 0.68, gravity: -0.75,
      size: moteSize, sizeOver: moteSizeOver, alphaOver: moteAlpha,
      wobble: calm ? undefined : { amp: 0.06, freq: 1.4 },
      color: ['core', 'secondary', 'primary'], glow: 1,
    });

    // Standing looping stream drifting out along +x.
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: moteRate, life: [0.65, 1], from: moteOrigin,
      dir: 0, spread: 0.45, speed: [1.0 * drift, 2.45 * drift], drag: 0.65, gravity: -0.8,
      size: moteSize, sizeOver: moteSizeOver, alphaOver: moteAlpha,
      wobble: calm ? { amp: 0.02, freq: 0.8 } : { amp: 0.08, freq: 1.6 },
      color: ['core', 'secondary', 'primary'], glow: 1, close: closeMotes,
    });
  }

  // ---- 6. Breathing doorway light & audio ----
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [0.2, halfH], color: 'primary', radius: (W + H + spillLen) * 1.1,
    intensity: (u) => (calm ? 1.1 : 1.4) * introOpen(u),
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0.2, halfH], color: 'primary', radius: (W + H + spillLen) * 1.1,
    intensity: (u) => (calm ? 1.1 : 1.4) + 0.25 * beat * Math.sin(u * TAU),
    close: { alpha: keys([0, 1], [0.65, 0.5], [0.88, 0]) },
  });

  fx.sound('rise', { loop: false, at: 0, volume: 0.65, pitch: 1.12 });
  fx.sound('portal', { loop: true, volume: 0.5, pitch: 1.2 });
  fx.sound('whoosh', { when: 'stop', volume: 0.58, pitch: 1.25 });
}

export default defineEffect({
  id: 'portal.light-door',
  title: 'Door of light',
  category: 'portal',
  kind: 'glow',
  objects: ['frame'],
  use: 'A tall rectangular doorway of light for a level exit or room passage: splits open from a vertical line, spills light across the floor and drifts motes out along +x.',
  find: {
    en: ['door of light', 'light door', 'exit door', 'level exit', 'doorway', 'glowing door', 'room exit', 'portal door'],
    zh: ['光之门', '光门', '出口门', '关卡出口', '传送门', '发光门'],
  },
  events: ['portal.open'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.35,
  // Door stands from y = 0..2.15, floor spill extends forward along -y, and motes drift out along +x.
  center: [0.55, 0.45],
  // At combined extremes (width 2, height 3.2, spillLength 3.4, spillFan 2.6, drift 1.8).
  extentMax: 4.9,
  elemental: true,
  params: {
    width: { default: 1.05, min: 0.5, max: 2, about: 'Width of the rectangular doorway in units; 1.05 fits a character one unit wide.' },
    height: { default: 2.15, min: 1.2, max: 3.2, about: 'Height of the rectangular doorway in units.' },
    spillLength: { default: 1.65, min: 0.4, max: 3.2, about: 'How far the fan of light spills forward across the floor in front of the doorway, in units.' },
    spillFan: { default: 1.75, min: 0.9, max: 2.5, about: 'How wide the floor light fans out at its far end, as a multiple of the doorway width.' },
    frameWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the bright rectangular doorway frame.' },
    motes: { default: 18, min: 0, max: 38, about: 'Luminous motes drifting out through the doorway per second; 0 leaves pure light.' },
    drift: { default: 1, min: 0.4, max: 1.8, about: 'How briskly and far the motes drift out along +x.' },
    pulse: { default: 1, min: 0, max: 2.2, about: 'How deeply the doorway light and frame shimmer over each 2 s loop; 0 holds steady.' },
  },
  variants: {
    sanctuary: {
      about: 'A warm golden exit into a sacred room: amber-gold light with a long, wide floor spill and abundant floating motes.',
      colors: ['#ffd966', '#ff9922', '#fff9d6'],
      params: { spillLength: 2.6, spillFan: 2.1, motes: 28, pulse: 1.4 },
    },
    narrow: {
      about: 'A tall, slender doorway cracking open into a secret passage: slim width, crisp frame and a tight beam of floor light.',
      params: { width: 0.55, height: 2.7, spillLength: 2.2, spillFan: 1.05, motes: 10 },
    },
    grand: {
      about: 'A towering cathedral gate of light: broad and tall with a thick glowing frame, long wide spill and dense drifting motes.',
      params: { width: 1.75, height: 3, spillLength: 2.8, spillFan: 2.1, frameWidth: 1.6, motes: 32 },
      volume: 1.2,
    },
    astral: {
      about: 'An eerie violet-cyan dimensional door: deep pulsing frame with fast-streaming diamond motes drifting far out.',
      colors: ['#9b6bff', '#3b1e8c', '#7ef9ff'], shapes: { mote: 'diamond' },
      params: { drift: 1.6, pulse: 2, motes: 26 },
    },
    speedBand: {
      about: 'A cyan gate snaps open and sends a straight band of blue light racing along the ground.',
      colors: ['#55fffa', '#169fff', '#e3ffff'], speed: 1.8,
      params: { width: 0.58, height: 1.55, spillLength: 1.82, spillFan: 1, frameWidth: 1.1, motes: 0, pulse: 0.5 },
      parts: { interior: { off: true } },
    },
    minimal: {
      about: 'A stark geometric rectangle of light with no floor spill or drifting motes, for clean abstract level exits.',
      params: { frameWidth: 1.4, pulse: 0.4 },
      parts: { spill: { off: true }, motes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
