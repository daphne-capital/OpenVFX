import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { barrierPanel, barrierScan, floorSeam } from '../../shapes/barrier-wall.ts';

type Params = 'width' | 'height' | 'gridDensity' | 'gridStrength' | 'scanSpeed' | 'edgeWeight' | 'motes' | 'glints';

// Two seconds: an exact whole number of drawings in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
// Brief: panel rises from the floor line to full height in 0.3 s.
const OPEN = 0.3;
// Release on stop(): panel drains down into the floor line, then the floor line fades/shrinks cleanly.
const RELEASE = 0.55;
// Inner panel bounds inside barrierPanel's quad (leaves room for rail glow without clipping the quad edge).
const SPAN_X = 0.86;
const SPAN_Y = 0.84;
const SEAM_SPAN = 0.84;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const W = fx.p.width;
  const H = fx.p.height;
  const flat = fx.look.solid > 0;
  const coarse = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;

  // Quad sizes wrapping the panel and the floor emitter seam with clean halo margins.
  const panelQuadW = (W * 0.5) / SPAN_X;
  const panelQuadH = (H * 0.5) / SPAN_Y;
  const panelAspect = panelQuadW / Math.max(0.1, panelQuadH);

  // Grid cell counts scale naturally with wall size and gridDensity; pixel themes use wider cells so interior space stays airy.
  const cellDiv = coarse ? 1.55 : 1 + 0.25 * Math.max(0, chunk - 1);
  const cellScale = fx.p.gridDensity / cellDiv;
  const cellsX = Math.max(2, Math.round(W * 2.4 * cellScale));
  const cellsY = Math.max(2, Math.round(H * 2.2 * cellScale));
  const edgeW = Math.min(0.14, (0.048 + 0.015 * Math.max(0, chunk - 1)) * fx.p.edgeWeight);
  const scans = calm ? 0 : Math.round(fx.p.scanSpeed);

  // Live hit position and flash strength when the game strikes the wall (via handle.aim(x, y) or handle.set('hit', 0..1)).
  const hitXCurve = (): number => {
    const raw = fx.target ? fx.target[0] : fx.input('hitX', 0);
    return Math.max(-1, Math.min(1, raw / Math.max(0.2, W * 0.5)));
  };
  const hitYCurve = (): number => {
    const raw = fx.target ? fx.target[1] : fx.input('hitY', H * 0.55);
    return clamp01(raw / Math.max(0.2, H));
  };
  const hitGlowCurve = (): number => {
    const inp = fx.input('hit', 0);
    return fx.target ? Math.max(0.9, inp) : inp;
  };

  const panelBase = {
    aspect: panelAspect,
    cellsX,
    cellsY,
    grid: fx.p.gridStrength,
    scans,
    edgeW,
    solid: flat ? 1 : 0,
    hitX: hitXCurve,
    hitY: hitYCurve,
    hitGlow: hitGlowCurve,
  };

  const scanBase = {
    aspect: panelAspect,
    cellsX,
    grid: fx.p.gridStrength,
    scans,
    edgeW,
    solid: flat ? 1 : 0,
    hitX: hitXCurve,
    hitY: hitYCurve,
    hitGlow: hitGlowCurve,
  };

  // Floor emitter seam dimensions (lies on the floor in ground space).
  const seamQuadW = (W * 0.5) / SEAM_SPAN;
  const seamQuadH = Math.max(0.22, Math.min(0.42, 0.24 * fx.p.edgeWeight));
  const seamAspect = seamQuadW / seamQuadH;
  const seamThick = Math.min(0.32, (0.14 + 0.04 * Math.max(0, chunk - 1)) * fx.p.edgeWeight);

  // Release close curves:
  //   0.00..0.56: panel drains smoothly back down into the floor line
  //   0.48..0.80: floor seam narrows and contracts cleanly well before the last stepped pixel frame
  const panelClose = {
    p: { rise: keys([0, 1], [0.56, 0]) },
    alpha: keys([0, 1], [0.54, 1], [0.6, 0]),
  };
  const seamClose = {
    p: {
      thick: keys([0, 1], [0.48, 1], [0.78, 0]),
      span: keys([0, 1], [0.52, 1], [0.8, 0]),
    },
    alpha: keys([0, 1], [0.74, 1], [0.82, 0]),
  };
  const partClose = { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.44, 0]) };
  const glintClose = { size: keys([0, 1], [0.07, 0]), alpha: keys([0, 1], [0.08, 0]) };

  // ---- 1. Opening (0.00..0.30 s): floor seam zips across the width, then the translucent panel rises to full height.
  fx.shape(floorSeam, {
    name: 'seam', loop: false, space: 'ground', dur: OPEN, pos: [0, 0],
    size: [seamQuadW, seamQuadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.95 : 0.2,
    p: {
      span: keys([0, 0.22], [0.22, SEAM_SPAN], [1, SEAM_SPAN]),
      thick: keys([0, seamThick * 0.85], [0.24, seamThick * 1.25], [1, seamThick]),
      aspect: seamAspect,
      solid: flat ? 1 : 0,
      pulse: 0,
    },
    close: seamClose,
  });

  // No separate scan sweep during the 0.25 s rise so the rising top edge carries the opening cleanly into the standing loop.
  fx.shape(barrierPanel, {
    name: 'panel', loop: false, at: 0.05, dur: OPEN - 0.05, pos: [0, H * 0.5],
    size: [panelQuadW, panelQuadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.75 : 0.15,
    p: { ...panelBase, scans: 0, rise: ramp(0.02, 1, ease.outCubic) },
    close: panelClose,
  });

  fx.shape(barrierScan, {
    name: 'scan', loop: false, at: 0.05, dur: OPEN - 0.05, pos: [0, H * 0.5],
    size: [panelQuadW, panelQuadH], color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.78 : 0.15,
    p: { ...scanBase, scans: 0, rise: ramp(0.02, 1, ease.outCubic) },
    close: panelClose,
  });

  // Opening ignition sparks lifting cleanly off the floor line as the wall rises.
  fx.sprites({
    name: 'sparks', loop: false, at: 0.04, emit: 0.14, sprite: 'spark',
    count: Math.max(4, Math.round(10 * (W / 3.2) * k)), life: [0.16, 0.3],
    from: { shape: 'line', from: [-W * 0.48, 0.04], to: [W * 0.48, 0.04] },
    dir: Math.PI * 0.5, spread: 0.45, speed: [1.6, 3.6], drag: 3.8, gravity: 2.5,
    size: [0.04, 0.07], aspect: [2.4, 4.2], sizeOver: fall(0.35),
    color: ['core', 'accent', 'primary'], glow: 1,
  });

  // ---- 2. Standing wall (starts seamlessly at OPEN = 0.30 s, holds until stop()).
  fx.shape(floorSeam, {
    name: 'seam', at: OPEN, space: 'ground', pos: [0, 0],
    size: [seamQuadW, seamQuadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.95 : 0.2,
    p: {
      span: SEAM_SPAN,
      thick: seamThick,
      aspect: seamAspect,
      solid: flat ? 1 : 0,
      pulse: calm ? 0 : 1,
    },
    close: seamClose,
  });

  fx.shape(barrierPanel, {
    name: 'panel', at: OPEN, pos: [0, H * 0.5],
    size: [panelQuadW, panelQuadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.75 : 0.15,
    p: { ...panelBase, rise: 1 },
    close: panelClose,
  });

  fx.shape(barrierScan, {
    name: 'scan', at: OPEN, pos: [0, H * 0.5],
    size: [panelQuadW, panelQuadH], color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.78 : 0.15,
    p: { ...scanBase, rise: 1 },
    close: panelClose,
  });

  // Rising energy motes drifting up the face of the wall on buoyant negative gravity (respects game gravity/wind).
  const moteRate = fx.p.motes * fx.intensity;
  if (moteRate > 0) {
    const risePace = H / 2.0;
    const moteBoost = soft ? 1.2 : 1;
    fx.sprites({
      name: 'motes', at: OPEN * 0.6, sprite: 'mote', rate: moteRate, life: [0.85, 1.0],
      from: { shape: 'box', w: W * 0.9, h: H * 0.48, at: [0, H * 0.32] },
      dir: Math.PI * 0.5, spread: 0.22, speed: [0.35 * risePace, 0.65 * risePace],
      drag: 1.0, gravity: -1.2 * risePace,
      size: [0.05 * moteBoost, 0.088 * moteBoost], sizeOver: keys([0, 0.25], [0.2, 1], [0.75, 0.85], [1, 0]),
      alphaOver: fade(0.15, 0.3), wobble: { amp: calm ? 0.02 : 0.07, freq: 1.2 },
      color: ['core', 'accent', 'secondary'], glow: 0.95, close: partClose,
    });
  }

  // Crisp glints sparkling along the bright top edge of the wall while it holds.
  const glintRate = fx.p.glints * fx.intensity;
  if (glintRate > 0) {
    fx.sprites({
      name: 'edgeGlints', at: OPEN, sprite: 'flare', rate: glintRate, life: [0.45, 0.6667],
      from: { shape: 'line', from: [-W * 0.47, H], to: [W * 0.47, H] },
      speed: 0, size: [0.085, 0.145], sizeOver: bump(0.35), alphaOver: bump(0.35),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'accent'], glow: 1, close: glintClose,
    });
  }

  // ---- 3. On stop(): subtle downward sparks as the panel drains back into the floor seam.
  fx.sprites({
    name: 'sparks', when: 'stop', at: 0.02, emit: 0.14, sprite: 'mote',
    count: Math.max(4, Math.round(9 * (W / 3.2) * k)), life: [0.14, 0.22],
    from: { shape: 'line', from: [-W * 0.46, H * 0.16], to: [W * 0.46, H * 0.16] },
    dir: -Math.PI * 0.5, spread: 0.35, speed: [0.8, 2.0], drag: 2.5, gravity: 3.5,
    size: [0.04, 0.07], sizeOver: keys([0, 0.8], [0.3, 1], [1, 0]),
    color: ['core', 'accent'], glow: 0.95,
  });

  // ---- 4. Wall illumination, feel and sound.
  fx.light({
    name: 'light', pos: [0, H * 0.5], color: 'primary',
    intensity: (u) => (calm ? 0.85 : 0.8 + 0.15 * Math.cos(u * Math.PI * 2)),
    radius: Math.max(2.6, W * 0.9 + H * 0.5),
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });
  fx.feel({ shake: 0.06, zoom: 0.012 });
  fx.sound('shield', { volume: 0.85, pitch: 1.05 });
  fx.sound('whoosh', { when: 'stop', volume: 0.55, pitch: 0.85 });
}

export default defineEffect({
  id: 'shield.barrier-wall',
  title: 'Barrier wall',
  category: 'shield',
  use: 'A flat energy wall blocks a lane or doorway: place it on the floor at the doorway centre (running along x), optionally aim at hit positions, and stop it to drain it back into the floor.',
  find: {
    en: ['barrier wall', 'energy wall', 'force field wall', 'shield wall', 'laser gate', 'doorway shield', 'lane barrier', 'energy gate'],
    zh: ['能量墙', '光墙', '屏障墙', '力场墙', '能量门', '护盾墙', '激光屏障'],
  },
  events: ['shield.on'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.08,
  center: [0, 1.0],
  extent: 2.2,
  // At width 6.4 and height 3.6, the wall spans +/-3.72 horizontally and 0..4.0 vertically (max ~3.75 from center [0, 1]).
  extentMax: 4.1,
  elemental: true,
  params: {
    width: { default: 3.2, min: 1.4, max: 6.4, about: 'Width of the barrier wall across the lane or doorway, in units.' },
    height: { default: 2.0, min: 1.0, max: 3.6, about: 'Full height the energy panel rises to above the floor line, in units.' },
    gridDensity: { default: 1.0, min: 0.4, max: 1.8, about: 'Density of the energy grid cells across the wall: 0.4 coarse cells, 1.8 fine mesh.' },
    gridStrength: { default: 1.0, min: 0, max: 2.0, about: 'Brightness and weight of the grid lines; 0 leaves a smooth scan-lined light sheet.' },
    scanSpeed: { default: 2, min: 0, max: 5, about: 'Upward scan-line cycles every 2 s; 0 holds them still. Rounded to a whole number.' },
    edgeWeight: { default: 1.0, min: 0.45, max: 2.2, about: 'Thickness of the bright top edge, side posts and floor emitter seam.' },
    motes: { default: 8, min: 0, max: 24, about: 'Rising energy motes drifting up the face of the barrier per second; 0 for none.' },
    glints: { default: 4, min: 0, max: 14, about: 'Bright glints sparkling along the top edge of the wall per second; 0 for none.' },
  },
  variants: {
    doorway: {
      about: 'A narrow sci-fi doorway seal: compact tall cyan-blue energy gate with a fine grid and crisp top edge.',
      colors: ['#38d9ff', '#1b66ff', '#e8fbff'],
      params: { width: 1.8, height: 2.4, gridDensity: 1.6, edgeWeight: 1.2 },
    },
    laserFence: {
      about: 'A crimson security barrier: wide red containment wall with fast upward scan lines, bold seam and no floating motes.',
      colors: ['#ff334b', '#9c0d24', '#ffd6dc'],
      params: { width: 4.8, height: 2.2, gridStrength: 0.4, scanSpeed: 4, edgeWeight: 1.5, motes: 0 },
      parts: { motes: { off: true } },
    },
    holyGate: {
      about: 'A golden ward across a corridor: smooth radiant light sheet with bold top-edge glints and no grid mesh.',
      colors: ['#ffd24a', '#e88b1a', '#fff8d6'],
      params: { width: 3.4, height: 2.8, gridStrength: 0, scanSpeed: 1, glints: 12, motes: 16 },
    },
    fortress: {
      about: 'A towering lane blockade: wide, heavy emerald energy wall with coarse grid cells and bold top and floor rails.',
      colors: ['#42f58d', '#118a4e', '#d6ffea'],
      params: { width: 5.8, height: 3.2, gridDensity: 0.55, gridStrength: 1.8, edgeWeight: 1.9, motes: 18 },
    },
    lowCover: {
      about: 'A waist-high tactical riot barrier: wide, low violet cover shield with quiet scan lines and no edge glints.',
      colors: ['#a86bff', '#5824cc', '#f0e6ff'],
      params: { width: 3.6, height: 1.15, gridDensity: 1.3, scanSpeed: 1, glints: 0 },
      parts: { edgeGlints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
