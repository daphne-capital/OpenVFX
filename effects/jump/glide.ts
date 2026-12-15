import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glideFlutter } from '../../shapes/glide.ts';

type Params = 'length' | 'feathers' | 'span' | 'streamerWidth' | 'sway' | 'drift' | 'flutter' | 'motes';

const DOWN = -Math.PI / 2;
const UP = Math.PI / 2;
// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel) for seamless stepped loops.
const PERIOD = 2;
// Just past `attack` (0.2 s) so standing layers begin at full opacity with no flat-theme fade-in.
const OPEN = 0.24;
// Release after stop(): streamers detach and drift upward while the last feathers float down.
const RELEASE = 0.7;

const closeFlutterOpen = (e: number): number => 1 - ease.in(Math.min(1, e / 0.56));
// Unseen quad collapse after `open` hits 0 at e = 0.56 so the final frame has zero shape weight.
const closeFlutterQuad = (e: number): number => (e < 0.58 ? 1 : 1 - ease.in(Math.min(1, (e - 0.58) / 0.16)));

/**
 * Path of one side air streamer (`side` = -1 left, +1 right), sweeping outward and upward in a graceful
 * aerodynamic S-curve from the outstretched wingtip.
 */
function streamerPath(
  side: number,
  halfSpan: number,
  len: number,
  swayAmp: number,
  phase: number,
  driftY: number,
  calm: boolean,
  cycles: number,
  xShift: number,
  yShift: number,
): (s: number, u: number) => Vec2 {
  const amp = calm ? swayAmp * 0.18 : swayAmp;
  return (s, u) => {
    const wave = Math.sin(s * TAU * 1.15 - u * TAU * cycles + phase);
    // Sweeps smoothly outward from the outstretched side then curves gracefully upward like a wingtip vortex.
    const flare = side * (0.34 * ease.out(s) - 0.1 * s * s);
    const x = side * (halfSpan + xShift) + flare + wave * amp * (0.18 + 0.82 * s);
    const y = yShift + s * len + driftY * u;
    return [x, y];
  };
}

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const len = fx.p.length;
  const span = fx.p.span;
  const halfSpan = span * 0.5;
  const sway = fx.p.sway;
  const drift = fx.p.drift;
  const flutterAmt = fx.p.flutter;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const ribbonGlow = flat ? 0 : 0.92;
  const spriteGlow = flat ? 0 : 0.95;
  const mainW = (flat ? 0.145 * Math.sqrt(chunk) : 0.165) * fx.p.streamerWidth;
  const innerW = mainW * 0.74;
  const swayAmp = 0.18 * sway;
  const ribbonAlpha = flat ? 1 : 0.94;
  const taper = (s: number): number => Math.sin(Math.pow(s, 0.65) * Math.PI) * (0.52 + 0.48 * (1 - s * 0.35));
  const phaseBase = fx.rand.next() * TAU;

  // ---- Opening (0..OPEN): vaulted air-canopy blooms above and the two side streamers unfurl upward.
  const flutterPos: Vec2 = [0, 0.88];
  const flutterSize: readonly [number, number] = [span * 0.86, 0.64];
  const flutterBase = {
    arch: 0.76,
    thick: (flat ? 0.095 * Math.sqrt(chunk) : 0.088) * Math.max(0.45, Math.min(1.6, flutterAmt)),
    flutter: calm ? 0.15 : Math.min(1.5, 0.45 + 0.55 * sway),
    cycles: calm ? 0 : 2,
    solid: flat ? 1 : 0,
  };

  if (flutterAmt > 0.01) {
    fx.shape(glideFlutter, {
      name: 'flutter', loop: false, dur: OPEN, pos: flutterPos, size: flutterSize,
      color: 'accent', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.88,
      p: { ...flutterBase, open: (u) => ease.outCubic(u) * Math.min(1.3, flutterAmt) },
    });
  }

  for (const side of [-1, 1] as const) {
    const ph = phaseBase + (side > 0 ? 1.5 : 0);
    fx.ribbon({
      name: 'streamers', loop: false, dur: OPEN,
      path: streamerPath(side, halfSpan, len, swayAmp, ph, 0, calm, 0, 0, -0.04),
      head: ramp(0.05, 1, ease.outCubic), tail: 0, width: mainW, taper,
      color: ['core', 'primary', 'primary', 'secondary'], alpha: ribbonAlpha, glow: ribbonGlow, segments: 24,
    });
    fx.ribbon({
      name: 'streamers', loop: false, dur: OPEN,
      path: streamerPath(side, halfSpan, len * 0.82, swayAmp * 0.88, ph + 1.25, 0, calm, 0, -0.18, -0.16),
      head: ramp(0.05, 1, ease.outCubic), tail: 0, width: innerW, taper,
      color: ['secondary', 'secondary', 'primary'], alpha: flat ? 1 : 0.82, glow: flat ? 0 : 0.78, segments: 18,
    });
  }

  // ---- Standing (at: OPEN, looping seamlessly every PERIOD = 2 s)
  if (flutterAmt > 0.01) {
    fx.shape(glideFlutter, {
      name: 'flutter', at: OPEN, pos: flutterPos, size: flutterSize,
      color: 'accent', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.88,
      p: { ...flutterBase, open: Math.min(1.3, flutterAmt) },
      close: { size: closeFlutterQuad, p: { open: closeFlutterOpen } },
    });
  }

  // Two wavering air streamers on each outstretched side (primary outer + secondary inner companion).
  // Integer wave cycles (2 per 2 s period) keep every loop boundary exact.
  // Width collapses to 0 at e = 0.02 for instant hand-off to the let-go ribbons; alpha drops to 0 right after (unseen).
  const standClose = { size: keys([0, 1], [0.02, 0]), alpha: keys([0, 1], [0.02, 1], [0.04, 0]) };
  for (const side of [-1, 1] as const) {
    const ph = phaseBase + (side > 0 ? 1.5 : 0);
    fx.ribbon({
      name: 'streamers', at: OPEN,
      path: streamerPath(side, halfSpan, len, swayAmp, ph, 0, calm, calm ? 0 : 2, 0, -0.04),
      width: mainW, taper,
      color: ['core', 'primary', 'primary', 'secondary'], alpha: ribbonAlpha, glow: ribbonGlow, segments: 24,
      close: standClose,
    });
    fx.ribbon({
      name: 'streamers', at: OPEN,
      path: streamerPath(side, halfSpan, len * 0.82, swayAmp * 0.88, ph + 1.25, 0, calm, calm ? 0 : 2, -0.18, -0.16),
      width: innerW, taper,
      color: ['secondary', 'secondary', 'primary'], alpha: flat ? 1 : 0.82, glow: flat ? 0 : 0.78, segments: 18,
      close: standClose,
    });
  }

  // Falling feathers: two layered streams at different speeds (real positive gravity + drag for gentle
  // terminal settling, wide sway wobble + slow rocking spin). Max life 1 s divides PERIOD 2 s.
  const driftSize = flat
    ? keys([0, 0.45], [0.12, 1], [0.8, 0.88], [1, 0])
    : keys([0, 0.25], [0.12, 1], [0.8, 0.84], [1, 0]);
  const particleClose = { size: keys([0, 1], [0.55, 0.72], [0.82, 0]) };
  const driftRate = calm ? drift * 0.55 : drift;

  // Faster-settling feathers peeling from the outstretched sides.
  fx.sprites({
    name: 'feathers', at: OPEN, sprite: 'petal', rate: fx.p.feathers * 0.55 * fx.intensity, life: [0.72, 1],
    from: { shape: 'box', w: span * 1.15, h: 0.3, at: [0, -0.05] },
    dir: DOWN, spread: 0.65, speed: [0.35 * driftRate, 0.65 * driftRate],
    gravity: 3.6 * driftRate, drag: 1.45,
    wobble: calm ? undefined : { amp: 0.25 * sway, freq: 1.4 },
    size: [0.11, 0.165], aspect: [1.85, 2.7], rot: [-0.9, 0.9], spin: calm ? 0 : [-2.2, 2.2],
    sizeOver: driftSize, alphaOver: flat ? undefined : fade(0.1, 0.24),
    color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.95, close: particleClose,
  });

  // Slower, lighter feathers floating lazily beneath the glide (pure accent/core so toon never mixes warm->cool through grey).
  fx.sprites({
    name: 'feathers', at: OPEN, sprite: 'petal', rate: fx.p.feathers * 0.45 * fx.intensity, life: [0.78, 1],
    from: { shape: 'box', w: span * 1.25, h: 0.38, at: [0, 0.1] },
    dir: DOWN, spread: 0.8, speed: [0.14 * driftRate, 0.32 * driftRate],
    gravity: 1.75 * driftRate, drag: 1.65,
    wobble: calm ? undefined : { amp: 0.32 * sway, freq: 1.05 },
    size: [0.1, 0.15], aspect: [1.9, 2.8], rot: [-1.1, 1.1], spin: calm ? 0 : [-1.6, 1.6],
    sizeOver: driftSize, alphaOver: flat ? undefined : fade(0.12, 0.26),
    color: ['core', 'accent'], glow: flat ? 0 : 0.96, close: particleClose,
  });

  // Airy glowing motes peeling off the glide and drifting slowly below, plus subtle wingtip breeze glints.
  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'mote', rate: fx.p.motes * 0.65 * fx.intensity, life: [0.68, 1],
    from: { shape: 'box', w: span * 1.2, h: 0.42, at: [0, 0.08] },
    dir: DOWN, spread: 0.85, speed: [0.18 * driftRate, 0.38 * driftRate],
    gravity: 1.45 * driftRate, drag: 1.6,
    wobble: calm ? undefined : { amp: 0.2 * sway, freq: 1.3 },
    size: [0.075, 0.125], sizeOver: driftSize, alphaOver: flat ? undefined : fade(0.1, 0.28),
    color: ['accent', 'core', 'primary'], glow: spriteGlow, close: particleClose,
  });
  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'flare', rate: fx.p.motes * 0.35 * fx.intensity, life: [0.55, 1],
    from: { shape: 'box', w: span * 1.18, h: 0.34, at: [0, 0.42] },
    dir: UP, spread: 0.35, speed: [0.28, 0.55],
    gravity: -1.15, drag: 1.35,
    wobble: calm ? undefined : { amp: 0.14 * sway, freq: 1.6 },
    size: [0.08, 0.125], spin: calm ? 0 : [-2.5, 2.5],
    sizeOver: driftSize, alphaOver: flat ? undefined : fade(0.12, 0.28),
    color: 'accent', glow: spriteGlow, close: particleClose,
  });

  // Soft overhead glide light.
  fx.light({
    name: 'light', at: OPEN, pos: [0, 0.75], color: 'primary',
    intensity: (u) => 0.7 + (calm ? 0 : 0.15 * Math.sin(u * TAU)), radius: span * 2.2,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Ending (when: 'stop'): streamers let go and float upward into thin air while the last feathers drift down.
  const letGoDur = RELEASE * 0.78;
  for (const side of [-1, 1] as const) {
    const ph = phaseBase + (side > 0 ? 1.5 : 0);
    fx.ribbon({
      name: 'streamers', when: 'stop', dur: letGoDur,
      path: streamerPath(side, halfSpan, len, swayAmp * 1.1, ph, 0.5, calm, calm ? 0 : 1, 0, -0.04),
      head: 1, tail: ramp(0, 1, ease.outCubic), width: ramp(mainW, 0, ease.in), taper,
      color: ['core', 'primary', 'secondary'], alpha: ribbonAlpha, glow: ribbonGlow, segments: 20,
    });
    fx.ribbon({
      name: 'streamers', when: 'stop', dur: letGoDur * 0.88,
      path: streamerPath(side, halfSpan, len * 0.82, swayAmp * 0.9, ph + 1.25, 0.42, calm, calm ? 0 : 1, -0.18, -0.16),
      head: 1, tail: ramp(0, 1, ease.outCubic), width: ramp(innerW, 0, ease.in), taper,
      color: ['secondary', 'primary'], alpha: flat ? 1 : 0.8, glow: flat ? 0 : 0.72, segments: 16,
    });
  }

  // Final feathers peeling off and drifting peacefully down when the glide ends.
  fx.sprites({
    name: 'feathers', when: 'stop', sprite: 'petal', count: Math.round(fx.p.feathers * 0.65) * k, emit: 0.06,
    life: [0.28, 0.42], from: { shape: 'box', w: span * 1.1, h: 0.34, at: [0, 0] },
    dir: DOWN, spread: 0.85, speed: [0.35 * driftRate, 0.65 * driftRate],
    gravity: 3.1 * driftRate, drag: 1.35,
    wobble: calm ? undefined : { amp: 0.24 * sway, freq: 1.3 },
    size: [0.1, 0.155], aspect: [1.85, 2.7], rot: [-1, 1], spin: calm ? 0 : [-2.4, 2.4],
    sizeOver: keys([0, 1], [0.76, 0.88], [1, 0]), alphaOver: flat ? undefined : fade(0.05, 0.3),
    color: ['core', 'primary', 'secondary'], glow: flat ? 0 : 0.9,
  });

  // ---- Sound & camera feel
  fx.sound('whoosh', { volume: 0.55, pitch: 1.25 });
  fx.sound('rain', { at: 0.08, loop: true, volume: soft ? 0.35 : 0.3, pitch: 1.45 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.85 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'jump.glide',
  title: 'Glide',
  category: 'jump',
  use: 'A character glides or hovers slowly downward through the air; play centered on the gliding character and stop when they land or drop out of the glide.',
  find: {
    en: ['glide', 'hover', 'float down', 'feather fall', 'slow fall', 'paraglider', 'air streamers', 'wing glide', 'drift'],
    zh: ['滑翔', '缓降', '漂浮', '羽落', '滑翔翼', '空中滑行', '气流拖尾'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.05,
  center: [0, 0.25],
  extentMax: 4.0,
  elemental: true,
  source: 'platformers/feather-hover-drift',
  params: {
    length: { default: 1.9, min: 0.9, max: 2.9, about: 'Length of the two air streamers trailing upward from the outstretched sides, in units.' },
    feathers: { default: 12, min: 0, max: 30, about: 'Small feathers peeling off and drifting below per second; 0 for none.' },
    span: { default: 1.55, min: 0.8, max: 2.4, about: 'Width between the left and right outstretched streamer roots, in units; 1.55 suits a gliding character.' },
    streamerWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the two wavering air streamers, as a share of the usual width.' },
    sway: { default: 1, min: 0.25, max: 1.8, about: 'How widely the air streamers waver and the falling feathers rock from side to side.' },
    drift: { default: 1, min: 0.5, max: 1.6, about: 'How fast the peeled feathers and motes settle downward; 0.5 is a gentle float, 1.6 a brisker descent.' },
    flutter: { default: 1, min: 0, max: 1.8, about: 'Strength and thickness of the slow shimmering air canopy above; 0 for none.' },
    motes: { default: 14, min: 0, max: 34, about: 'Airy motes and wingtip glints drifting off the glide per second; 0 for none.' },
  },
  variants: {
    angel: {
      about: 'Radiant golden-white wing glide: wide span, generous soft feathers and bright shimmering motes.',
      colors: ['#fff2b2', '#ffb84d', '#ffffff'],
      params: { span: 1.95, feathers: 24, motes: 24, flutter: 1.35 },
    },
    leaf: {
      about: 'Autumn wind-leaf float: warm emerald and amber breeze with wider sway and slow settling leaves.',
      colors: ['#5de88a', '#e88b2e', '#d8ff66'],
      params: { sway: 1.6, drift: 0.65, feathers: 20, length: 2.2 },
    },
    shadow: {
      about: 'Dark phantom cloak glide: deep violet-crimson streamers, faster descent and shadowy plumes.',
      colors: ['#9b4dff', '#3c1078', '#ff4d94'],
      params: { length: 2.4, streamerWidth: 1.4, drift: 1.4, feathers: 16 },
    },
    stealth: {
      about: 'Quiet glider: short slim air trails, light overhead canopy and no falling feathers.',
      params: { length: 1.1, streamerWidth: 0.65, flutter: 0.6, motes: 6 },
      parts: { feathers: { off: true } },
      volume: 0.55,
    },
    gale: {
      about: 'High-altitude wind glide: long bold rippling streamers, wide flutter and brisk swirling plumes.',
      speed: 1.35,
      params: { length: 2.7, span: 2.1, streamerWidth: 1.6, sway: 1.5, flutter: 1.6, motes: 28, feathers: 22 },
      pitch: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
