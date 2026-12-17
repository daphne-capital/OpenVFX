import { bump, clamp01, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { boothPane, lampReflection } from '../../shapes/ambient-immigration-glass-booth.ts';

type Param =
  | 'paneTilt'
  | 'ghostOffset'
  | 'glareStrength'
  | 'paneSize'
  | 'lampSize'
  | 'swayDepth'
  | 'dustRate'
  | 'glintRate';

const UP = Math.PI / 2;
// Two seconds: exact whole number of steps at 15 fps (toon: 30) and 12 fps (pixel: 24), so loops close cleanly.
const PERIOD = 2;
const OPEN = 0.32;
const RELEASE = 0.55;

/** Clean closing scale curve over release (0 at stop -> 1 at end): shrinks solid and snaps off before pixel specks. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14 ? 1 + 0.05 * ease.out(e / 0.14) : 1.05 * (1 - ease.in(clamp01((e - 0.14) / 0.64)));
    return flat && s < 0.44 ? 0 : Math.max(0, s);
  };
}

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function buildBooth(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  const tilt = fx.p.paneTilt;
  const gOff = fx.p.ghostOffset * k;
  const glare = fx.p.glareStrength;
  const paneR = fx.p.paneSize * k;
  const lampR = fx.p.lampSize * k;
  const sway = (calm ? 0 : fx.p.swayDepth) * k;
  const shut = closeScale(flat);

  // Subtle breathing tilt & reflection drift that matches cleanly at u = 0 and u = 1.
  const tiltCurve = (u: number): number => tilt + (calm ? 0 : 0.055 * Math.sin(u * TAU));
  const sweepCurve = (u: number): number => 0.5 + (calm ? 0 : 0.42 * Math.sin(u * TAU));
  const lampPos: readonly [number, number] = [-0.36 * paneR, 0.20 * paneR];
  const ghostPos = (u: number): readonly [number, number] => {
    const slide = Math.sin(u * TAU);
    const dx = Math.cos(tilt) * (gOff + sway * slide);
    const dy = Math.sin(tilt) * (gOff + sway * slide) - 0.22 * gOff;
    return [lampPos[0] + dx, lampPos[1] + dy];
  };

  // ---- 1. Soft warm ambient desk pool behind the booth glass (soft themes only).
  if (soft) {
    fx.shape(glow, {
      name: 'glassPane',
      loop: false,
      dur: OPEN,
      size: [paneR * 1.18, paneR * 1.05],
      color: 'secondary',
      color2: 'primary',
      glow: 0.55,
      alpha: ramp(0, 0.34, ease.out),
      p: { radius: 0.86, power: 1.9 },
    });
    fx.shape(glow, {
      name: 'glassPane',
      at: OPEN,
      size: [paneR * 1.18, paneR * 1.05],
      color: 'secondary',
      color2: 'primary',
      glow: 0.55,
      alpha: (u) => (0.30 + 0.08 * pulse(1)(u)) * Math.min(1.25, 0.7 + 0.3 * glare),
      p: { radius: 0.86, power: 1.9 },
      close: { size: shut, alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // ---- 2. Framed arrivals-booth glass partition with pass-through slot & diagonal glare bars.
  const openPaneSize = (u: number): number => paneR * (0.28 + 0.72 * ease.outBack(u));
  fx.shape(boothPane, {
    name: 'glassPane',
    loop: false,
    dur: OPEN,
    size: openPaneSize,
    rot: tilt,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.52 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.35 + 0.6 * ease.out(u) : 0),
    p: { width: 0.76, height: 0.68, glare, sweep: 0.5 },
  });
  fx.shape(boothPane, {
    name: 'glassPane',
    at: OPEN,
    size: paneR,
    rot: tiltCurve,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.52 : 0,
    alpha: flat ? 1 : 0.95,
    p: { width: 0.76, height: 0.68, glare, sweep: sweepCurve },
    close: { size: shut },
  });

  // ---- 3. Primary desk lamp inside the booth.
  const openLampSize = (u: number): number => lampR * (0.35 + 0.65 * ease.outBack(u));
  fx.shape(lampReflection, {
    name: 'deskLamp',
    loop: false,
    dur: OPEN,
    pos: lampPos,
    size: openLampSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.78 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? ease.out(u) : 0),
    p: { scale: 0.74, ghost: 0, glare },
  });
  fx.shape(lampReflection, {
    name: 'deskLamp',
    at: OPEN,
    pos: lampPos,
    size: lampR,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.78 : 0,
    alpha: 1,
    p: { scale: 0.74, ghost: 0, glare: (u) => glare * (0.9 + 0.16 * pulse(1)(u)) },
    close: { size: shut },
  });

  // ---- 4. Sliding double-image lamp reflection floating across the tilted glass pane.
  const ghostStartPos = ghostPos(0);
  fx.shape(lampReflection, {
    name: 'lampGhost',
    loop: false,
    dur: OPEN,
    pos: (u) => [
      lampPos[0] + (ghostStartPos[0] - lampPos[0]) * ease.outCubic(u),
      lampPos[1] + (ghostStartPos[1] - lampPos[1]) * ease.outCubic(u),
    ],
    size: (u) => lampR * 0.92 * (0.35 + 0.65 * ease.out(u)),
    rot: tilt * 0.5,
    color: 'accent',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.85 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.72 * ease.out(u) : 0),
    p: { scale: 0.74, ghost: 1, glare },
  });
  fx.shape(lampReflection, {
    name: 'lampGhost',
    at: OPEN,
    pos: ghostPos,
    size: lampR * 0.92,
    rot: (u) => tiltCurve(u) * 0.5,
    color: 'accent',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.85 : 0,
    alpha: flat ? 1 : (u) => 0.62 + 0.24 * pulse(1)(u),
    p: { scale: 0.74, ghost: 1, glare: (u) => glare * (0.85 + 0.25 * pulse(1)(u)) },
    close: { size: shut },
  });

  // ---- 5. Gliding diagonal glare streak ribbon linking the desk lamp and its sliding reflection.
  const glareW = (0.055 + 0.03 * glare) * k * (flat ? Math.min(1.2, Math.sqrt(fx.look.chunk)) : 1);
  fx.ribbon({
    name: 'glareSweep',
    at: OPEN,
    segments: 12,
    path: (s, u) => {
      const [gx, gy] = ghostPos(u);
      const midX = (lampPos[0] + gx) * 0.5;
      const midY = (lampPos[1] + gy) * 0.5 + 0.14 * paneR * Math.sin(s * Math.PI);
      const omt = 1 - s;
      return [
        omt * omt * lampPos[0] + 2 * omt * s * midX + s * s * gx,
        omt * omt * lampPos[1] + 2 * omt * s * midY + s * s * gy,
      ];
    },
    head: 1,
    tail: 0,
    width: (u) => glareW * (0.72 + 0.28 * pulse(1)(u)),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent', 'core'],
    alpha: flat ? 1 : (u) => 0.42 + 0.28 * pulse(1)(u),
    glow: soft ? 0.85 : 0,
    close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.40, 0]) },
  });

  // ---- 6. Warm airborne dust motes drifting upward in the booth lamp beam (life divides PERIOD = 2).
  const dustStream = fx.p.dustRate * n;
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  if (dustStream >= 0.5) {
    const moteSizeOver = flat
      ? keys([0, 0.45], [0.18, 1], [0.68, 0.75], [0.80, 0.46], [0.82, 0])
      : bump(0.28);
    const moteAlphaOver = flat ? fade(0, 0) : fade(0.12, 0.36);

    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: dustStream,
      life: [0.6, 1.0],
      from: { shape: 'box', w: paneR * 1.25, h: paneR * 0.85, at: [0, -0.1 * paneR] },
      dir: UP,
      spread: 0.9,
      speed: [0.16 * k, 0.46 * k],
      gravity: -1.1 * k,
      drag: 0.8,
      wobble: { amp: calm ? 0.04 : 0.14, freq: 1.4 },
      size: [0.055 * k, 0.095 * k],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['accent', 'primary', 'secondary'],
      glow: 0.85,
      close: shrinkOut,
    });
  }

  // ---- 7. Bevel prism glints twinkling along the tilted partition edge (life divides PERIOD = 2).
  const glintStream = fx.p.glintRate * n;
  if (glintStream >= 0.5) {
    const glintSizeOver = flat ? keys([0, 0.45], [0.22, 1], [0.68, 0.54], [0.72, 0]) : bump(0.3);
    const glintAlphaOver = flat ? fade(0, 0) : fade(0.1, 0.4);

    fx.sprites({
      name: 'bevelGlints',
      sprite: 'flare',
      rate: glintStream,
      life: [0.5, 1.0],
      from: { shape: 'ring', r: paneR * 0.72 },
      speed: [0.12 * k, 0.36 * k],
      gravity: 0.9 * k,
      drag: 1.8,
      size: [0.08 * k, 0.14 * k],
      rot: pix ? 0 : [0, 1.5],
      spin: pix ? 0 : [-1.4, 1.4],
      sizeOver: glintSizeOver,
      alphaOver: glintAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
      close: shrinkOut,
    });
  }

  // ---- 8. Warm desk light and quiet booth sounds (looping hum + opening click + closing hush).
  fx.light({
    name: 'light',
    at: OPEN,
    pos: lampPos,
    color: 'primary',
    radius: (2.2 + paneR) * k,
    intensity: (u) => (0.85 + 0.2 * pulse(1)(u)) * Math.min(1.4, 0.65 + 0.35 * glare),
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // Closing shift puff of a few settling motes when stopped, timed to finish before the pane shuts cleanly.
  if (dustStream >= 0.5) {
    fx.sprites({
      name: 'dustMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, dustStream * 0.4),
      emit: 0.06,
      life: [0.16, 0.24],
      from: { shape: 'box', w: paneR * 0.9, h: paneR * 0.5 },
      dir: UP,
      spread: 0.8,
      speed: [0.45 * k, 0.95 * k],
      gravity: -1.0 * k,
      drag: 1.6,
      size: [0.055 * k, 0.09 * k],
      sizeOver: keys([0, 1], [0.65, 0.82], [0.85, flat ? 0 : 0.3], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.05, 0.35),
      color: ['accent', 'primary'],
      glow: 0.8,
    });
  }

  fx.sound('pop', { at: 0, volume: 0.38, pitch: 1.25 });
  fx.sound('portal', { loop: true, volume: 0.22, pitch: 0.72 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.88 });
}

export default defineEffect({
  id: 'ambient.immigration-glass-booth',
  title: 'Immigration Glass Booth',
  category: 'ambient',
  kind: 'echo',
  objects: ['glassPane', 'deskLamp'],
  use: 'A tilted arrivals-booth glass partition holds a warm desk lamp and its sliding double-image reflection with sweeping glass glare and floating dust motes.',
  find: {
    en: ['glass booth', 'immigration booth', 'glass reflection', 'double image', 'desk lamp', 'partition window', 'booth glare', 'arrivals desk', 'counter window'],
    zh: ['玻璃窗口', '海关亭', '玻璃重影', '台灯倒影', '柜台玻璃', '玻璃反光'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.2,
  extentMax: 3.6,
  elemental: true,
  source: 'immigration-glass-booth/vaneth-pane-double-image',
  params: {
    paneTilt: { default: 0.14, min: -0.35, max: 0.35, about: 'Tilt angle of the glass booth partition in radians; negative tilts the other way.' },
    ghostOffset: { default: 0.68, min: 0.25, max: 1.15, about: 'Distance in units that the double-image lamp reflection slides across the tilted pane.' },
    glareStrength: { default: 1, min: 0.35, max: 1.8, about: 'Width and brightness of the diagonal glass glare stripes and bevel highlights.' },
    paneSize: { default: 1.38, min: 0.85, max: 2.0, about: 'Half-size of the framed immigration booth glass partition, in units.' },
    lampSize: { default: 0.62, min: 0.36, max: 0.9, about: 'Size of the desk lamp silhouette and its double-image glass reflection, in units.' },
    swayDepth: { default: 0.34, min: 0.05, max: 0.55, about: 'How far the ghost reflection drifts across the glass on each breathing cycle.' },
    dustRate: { default: 12, min: 0, max: 30, about: 'Warm airborne dust motes drifting through the booth lamp light per second; 0 for none.' },
    glintRate: { default: 6, min: 0, max: 18, about: 'Prism glints twinkling along the beveled glass edges per second; 0 for none.' },
  },
  variants: {
    nightShift: {
      about: 'A warm amber desk lamp on a deep indigo booth pane with wide double-image separation and rich floating dust.',
      colors: ['#ffb84d', '#2c3d78', '#fff2a6'],
      speed: 0.75,
      params: { ghostOffset: 0.9, glareStrength: 1.45, dustRate: 22 },
    },
    coldFluorescent: {
      about: 'A crisp terminal-blue glass counter tilted the opposite way with sharp glare, twinkling bevel glints and no dust.',
      colors: ['#6ee0ff', '#28527a', '#ebfcff'],
      params: { paneTilt: -0.25, glareStrength: 1.6, dustRate: 0, glintRate: 14 },
    },
    customsJade: {
      about: 'A classic emerald banker lamp casting a wide teal-gold double reflection across a tall customs partition.',
      colors: ['#38d88a', '#155246', '#ffea7a'],
      params: { paneSize: 1.7, lampSize: 0.78, ghostOffset: 0.85, swayDepth: 0.45 },
    },
    closingDusk: {
      about: 'A quiet rose-amber evening counter with a compact glass pane, soft glare, slow drift and no bevel glints.',
      colors: ['#f07860', '#4f2a52', '#ffd6a8'],
      speed: 0.65,
      params: { paneSize: 1.0, glareStrength: 0.55, glintRate: 0, dustRate: 16 },
    },
    glitchLampFlash: {
      about: 'A fast, harsh magenta-cyan lamp with the double reflection thrown far off to the side, flashing glare and rapid glints.',
      colors: ['#ff4fd8', '#1f3a7a', '#7af6ff'],
      speed: 2,
      intensity: 1.3,
      params: { ghostOffset: 1.15, swayDepth: 0.55, glareStrength: 1.8, glintRate: 18, dustRate: 0 },
    },
  },
  build(fx) {
    buildBooth(fx, false);
  },
  reduced(fx) {
    buildBooth(fx, true);
  },
});
