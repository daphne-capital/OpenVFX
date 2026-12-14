import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { selectionBrackets, selectionGlow, selectionRing } from '../../shapes/selection.ts';

type Params =
  | 'boxSize'
  | 'aspect'
  | 'breathing'
  | 'armLength'
  | 'thickness'
  | 'glowStrength'
  | 'ringScale'
  | 'shimmer';

// 1.333 s (4/3 s): exact whole number of drawings in every stepped theme (20 at 15 fps toon, 16 at 12 fps pixel).
const PERIOD = 4 / 3;
// Crisp entrance: brackets snap in from outside over 0.24 s with a UI tick.
const OPEN = 0.24;
// On stop: corners spring outward and shrink/fade cleanly well before the last stepped frame.
const RELEASE = 0.36;
// Inner margin inside the shape quads so breathing, snap-in and soft halos never clip the quad edge.
const QUAD_MARGIN = 1.65;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const W = fx.p.boxSize;
  const H = W * fx.p.aspect;
  const halfW = W * 0.5;
  const halfH = H * 0.5;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;

  // Quad dimensions wrapping the box + proportional calm breathing + opening snap-in with safe halo margins.
  const breathAmt = calm ? 0 : fx.p.breathing * Math.min(halfW, halfH) * 1.35;
  const snapExtra = calm ? 0.1 : 0.24;
  const pad = Math.max(0.32, breathAmt + snapExtra + 0.16);
  const quadW = Math.max(halfW + pad, halfW * QUAD_MARGIN * 0.82);
  const quadH = Math.max(halfH + pad, halfH * QUAD_MARGIN * 0.82);
  const quadAspect = quadW / Math.max(0.1, quadH);

  // Box half-extents in shader uv space (uv.x in -1..1 maps to +/-quadW; uv.y in -1..1 maps to +/-quadH).
  const boxWuv = halfW / quadW;
  const boxHuv = halfH / quadH;
  const breathUv = breathAmt / quadH;
  const snapUv = snapExtra / quadH;

  // Stroke weight in uv.y units, keeping flat-theme brackets chunky enough to read at 96 px.
  const bracketThick = Math.min(0.14, (0.048 + 0.014 * Math.max(0, chunk - 1)) * fx.p.thickness / Math.max(0.75, Math.sqrt(quadH)));

  // Release curves: corners spring outward cleanly. Flat themes close by shrinking thickness to 0 with solid alpha
  // (no mid-alpha checkerboard dither in pixel or grey ghost in toon); soft themes also fade smoothly.
  const bracketClose = {
    size: keys([0, 1], [0.72, calm ? 1.08 : 1.2]),
    p: { thick: keys([0, 1], [0.22, 0.85], [0.68, 0]) },
    alpha: flat ? keys([0, 1], [0.68, 1], [0.72, 0]) : keys([0, 1], [0.45, 0.8], [0.76, 0]),
  };
  const glowClose = {
    size: keys([0, 1], [0.7, calm ? 1.06 : 1.16]),
    p: { strength: keys([0, 1], [0.62, 0]) },
    alpha: flat ? keys([0, 1], [0.62, 1], [0.66, 0]) : keys([0, 1], [0.7, 0]),
  };
  const ringClose = {
    size: keys([0, 1], [0.72, calm ? 1.05 : 1.16]),
    p: { thick: keys([0, 1], [0.2, 0.85], [0.66, 0]) },
    alpha: flat ? keys([0, 1], [0.66, 1], [0.7, 0]) : keys([0, 1], [0.45, 0.8], [0.74, 0]),
  };
  const partClose = { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.4, 0]) };

  // ---- 1. Ground-space turning ellipse ring cleanly encircling the selected box (squashes into a floor ellipse in world views).
  const cornerR = Math.hypot(halfW, halfH);
  const ringWorldR = cornerR * 1.06 * fx.p.ringScale;
  const ringQuadR = ringWorldR * 1.24;
  const ringThick = Math.min(0.13, (0.044 + 0.012 * Math.max(0, chunk - 1)) * fx.p.thickness / Math.max(0.85, Math.sqrt(ringWorldR)));

  // Opening ring expands crisply into place as the corners snap in.
  fx.shape(selectionRing, {
    name: 'floorRing', loop: false, at: 0, dur: OPEN, space: 'ground',
    size: ringQuadR, color: 'accent', color2: 'core', color3: 'secondary', glow: soft ? 0.8 : 0.15,
    p: {
      radius: ramp(0.62, 0.8, ease.outCubic),
      thick: keys([0, ringThick * 0.4], [0.5, ringThick], [1, ringThick]),
      spin: 0,
      solid: flat ? 1 : 0,
    },
    close: ringClose,
  });

  // Steady slowly turning floor ring (1/4 turn per 1.33 s period, 4-fold seamless loop).
  fx.shape(selectionRing, {
    name: 'floorRing', at: OPEN, space: 'ground',
    size: ringQuadR, color: 'accent', color2: 'core', color3: 'secondary', glow: soft ? 0.8 : 0.15,
    p: {
      radius: 0.8,
      thick: ringThick,
      spin: calm ? 0 : 1,
      solid: flat ? 1 : 0,
    },
    close: ringClose,
  });

  // ---- 2. Soft glow behind the selected box (soft themes) / crisp hairline inner guide (flat themes).
  if (fx.p.glowStrength > 0) {
    fx.shape(selectionGlow, {
      name: 'glow', loop: false, at: 0, dur: OPEN,
      size: [quadW, quadH], color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.7 : 0.1,
      p: {
        boxW: boxWuv,
        boxH: boxHuv,
        inset: ramp(snapUv, 0, ease.outCubic),
        breath: 0,
        strength: ramp(0.25 * fx.p.glowStrength, fx.p.glowStrength, ease.outCubic),
        aspect: quadAspect,
        solid: flat ? 1 : 0,
      },
      close: glowClose,
    });

    fx.shape(selectionGlow, {
      name: 'glow', at: OPEN,
      size: [quadW, quadH], color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.7 : 0.1,
      p: {
        boxW: boxWuv,
        boxH: boxHuv,
        inset: 0,
        breath: breathUv,
        strength: fx.p.glowStrength,
        aspect: quadAspect,
        solid: flat ? 1 : 0,
      },
      close: glowClose,
    });
  }

  // ---- 3. Four upright corner brackets: snap in from outside on start, breathe gently every 1.33 s, spring out on stop.
  fx.shape(selectionBrackets, {
    name: 'brackets', loop: false, at: 0, dur: OPEN,
    size: [quadW, quadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.85 : 0.15,
    p: {
      boxW: boxWuv,
      boxH: boxHuv,
      arm: fx.p.armLength,
      thick: keys([0, bracketThick * 0.5], [0.45, bracketThick * 1.1], [1, bracketThick]),
      inset: ramp(snapUv, 0, ease.outCubic),
      breath: 0,
      aspect: quadAspect,
      solid: flat ? 1 : 0,
    },
    close: bracketClose,
  });

  fx.shape(selectionBrackets, {
    name: 'brackets', at: OPEN,
    size: [quadW, quadH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.85 : 0.15,
    p: {
      boxW: boxWuv,
      boxH: boxHuv,
      arm: fx.p.armLength,
      thick: bracketThick,
      inset: 0,
      breath: breathUv,
      aspect: quadAspect,
      solid: flat ? 1 : 0,
    },
    close: bracketClose,
  });

  // ---- 4. Calm UI snap-in glints on start and gentle spring-out release glints on stop.
  fx.sprites({
    name: 'ticks', loop: false, at: 0, emit: 0.05, sprite: 'flare',
    count: Math.max(4, Math.round(6 * k)), life: [0.15, 0.22],
    from: { shape: 'ring', r: cornerR * 1.04 },
    speed: [0.18, 0.36], drag: 5.5,
    size: [0.065, 0.1], sizeOver: bump(0.3), alphaOver: bump(0.3),
    spin: calm ? 0 : [-1.2, 1.2],
    color: ['core', 'accent', 'primary'], glow: 1,
  });

  fx.sprites({
    name: 'ticks', when: 'stop', at: 0, emit: 0.03, sprite: 'flare',
    count: Math.max(4, Math.round(6 * k)), life: [0.11, 0.15],
    from: { shape: 'ring', r: cornerR * 0.98 },
    speed: [0.32, 0.55], drag: 4.5,
    size: [0.06, 0.095], sizeOver: fall(0.25), alphaOver: fall(0.25),
    spin: calm ? 0 : [-1.2, 1.2],
    color: ['core', 'accent'], glow: 1,
  });

  // ---- 5. Calm floating shimmer motes drifting gently upward around the selection box (buoyant gravity respects game gravity/wind).
  const shimmerRate = fx.p.shimmer * fx.intensity;
  if (shimmerRate > 0) {
    const moteBoost = soft ? 1.15 : 1;
    fx.sprites({
      name: 'shimmer', at: OPEN * 0.5, sprite: 'mote', rate: shimmerRate, life: [PERIOD * 0.35, PERIOD * 0.5],
      from: { shape: 'box', w: W * 1.05, h: H * 1.05 },
      dir: Math.PI * 0.5, spread: 0.45, speed: [0.12, 0.28], drag: 1.4, gravity: -1.1,
      size: [0.05 * moteBoost, 0.082 * moteBoost], sizeOver: bump(0.38), alphaOver: fade(0.2, 0.35),
      wobble: { amp: calm ? 0.015 : 0.05, freq: 1.1 },
      color: ['core', 'accent', 'secondary'], glow: 0.95, close: partClose,
    });
  }

  // ---- 6. Calm selection light, gentle focus feel, and crisp UI tick / release sounds.
  fx.light({
    name: 'light', color: 'primary',
    intensity: (u) => (calm ? 0.55 : 0.5 + 0.1 * Math.sin(u * Math.PI * 2)),
    radius: Math.max(1.8, Math.max(W, H) * 1.4),
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });
  fx.feel({ zoom: 0.014 });
  fx.sound('pop', { volume: 0.65, pitch: 1.35 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 1.25 });
}

export default defineEffect({
  id: 'ui.selection',
  title: 'Selection highlight',
  category: 'ui',
  use: 'Marks a selected unit, menu card or inventory slot: place at the item centre, adjust boxSize and aspect to fit, and stop when deselected.',
  find: {
    en: ['selection highlight', 'selection box', 'selected unit', 'corner brackets', 'ui selection', 'inventory highlight', 'card focus', 'unit ring'],
    zh: ['选中高亮', '选择框', '选中单位', '四角括号', '选中提示', '格子高亮', '卡牌选中'],
  },
  events: ['ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.06,
  extent: 1.55,
  // At boxSize 2.2, aspect 1.4, breathing 0.24 and ringScale 1.2, stop-spring reaches ~2.95 units from origin.
  extentMax: 3.1,
  elemental: true,
  params: {
    boxSize: { default: 1.35, min: 0.7, max: 2.2, about: 'Width of the selection box around the chosen unit, card or slot, in units.' },
    aspect: { default: 1.0, min: 0.6, max: 1.4, about: 'Height-to-width ratio of the selection box: 1 is square, 0.6 a wide banner, 1.4 a tall card.' },
    breathing: { default: 0.1, min: 0, max: 0.2, about: 'How far the four corner brackets breathe in and out each 1.33 s cycle; 0 holds them still.' },
    armLength: { default: 0.34, min: 0.18, max: 0.46, about: 'Length of each corner bracket arm as a share of the shorter box side.' },
    thickness: { default: 1.0, min: 0.5, max: 1.8, about: 'Stroke weight of the four corner brackets and the turning floor ring.' },
    glowStrength: { default: 1.0, min: 0, max: 2.0, about: 'Brightness of the soft glow behind the selection box; 0 for none.' },
    ringScale: { default: 1.0, min: 0.78, max: 1.2, about: 'Radius of the slowly turning ground-space ellipse ring around the selection box.' },
    shimmer: { default: 6, min: 0, max: 18, about: 'Calm floating corner shimmer motes per second; 0 for none.' },
  },
  variants: {
    inventorySlot: {
      about: 'A compact golden inventory tile highlight: tight square corner brackets, soft glow and no floor ring.',
      colors: ['#ffd24a', '#ff8c24', '#fff5cc'],
      params: { boxSize: 0.95, aspect: 1.0, armLength: 0.4, shimmer: 3 },
      parts: { floorRing: { off: true } },
    },
    menuCard: {
      about: 'A tall cyan-blue frame for a vertical card or dialogue choice: vivid backplate glow and no floor ring.',
      colors: ['#38d9ff', '#2b5cff', '#b8f3ff'],
      params: { boxSize: 1.3, aspect: 1.38, breathing: 0.08, glowStrength: 1.6 },
      parts: { floorRing: { off: true } },
    },
    unitRing: {
      about: 'A tactical emerald unit selection marker: bold turning floor ellipse ring encircling sturdy square brackets.',
      colors: ['#42f58d', '#149e58', '#d4ffea'],
      params: { boxSize: 1.65, aspect: 1.0, thickness: 1.4, ringScale: 1.12, shimmer: 10 },
    },
    wideBanner: {
      about: 'A sleek magenta-violet highlight for a wide horizontal button or party row: broad box, lively breathing and no shimmer.',
      colors: ['#ff4fd8', '#7a3cff', '#ffd6f7'],
      params: { boxSize: 2.0, aspect: 0.62, armLength: 0.24, breathing: 0.17, shimmer: 0 },
      parts: { floorRing: { off: true } },
    },
    minimal: {
      about: 'A clean, motionless white-blue HUD selection mark: slender corner brackets with no glow, ring or shimmer.',
      colors: ['#e8f6ff', '#6aa9d6', '#ffffff'],
      params: { boxSize: 1.25, breathing: 0, thickness: 0.65, glowStrength: 0, shimmer: 0 },
      parts: { glow: { off: true }, floorRing: { off: true }, shimmer: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
