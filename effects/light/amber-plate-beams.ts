import { bump, defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { amberBeams, plateGlints, platePools, plateRow } from '../../shapes/amber-plate-beams.ts';

type Params =
  | 'plates'
  | 'span'
  | 'plateSize'
  | 'beamHeight'
  | 'beamWidth'
  | 'slant'
  | 'sway'
  | 'glints'
  | 'dust';

// Two seconds: 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped loops never stutter.
const PERIOD = 2;
// Brief warm unfurl as the overhead beams come on.
const OPEN = 0.16;
// Smooth narrowing and fade when stopped.
const RELEASE = 0.45;

/** Shared builder; `calm` is reduced motion: steady shafts, slower glints, gentler dust, no camera zoom. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.max(2, Math.min(6, Math.round(fx.p.plates)));
  const span = fx.p.span;
  const radius = fx.p.plateSize;
  const height = fx.p.beamHeight;
  const beamWidth = fx.p.beamWidth;
  const tanSlant = Math.tan((fx.p.slant * Math.PI) / 180);
  const sway = calm ? fx.p.sway * 0.2 : fx.p.sway;
  const glints = fx.p.glints;
  const dustRate = fx.p.dust * fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // Compute exact quad bounds so beams and plates never clip at any slant, span or height.
  const halfSpan = span * 0.5;
  const topShift = -height * tanSlant;
  const basePad = radius * Math.max(1.5, beamWidth * 1.15) + 0.16;
  const beamMinX = Math.min(-halfSpan, -halfSpan + topShift) - basePad;
  const beamMaxX = Math.max(halfSpan, halfSpan + topShift) + basePad;
  const beamCx = (beamMinX + beamMaxX) * 0.5;
  const beamHx = (beamMaxX - beamMinX) * 0.5;
  const beamMinY = -radius * 0.45;
  const beamMaxY = height + 0.18;
  const beamCy = (beamMinY + beamMaxY) * 0.5;
  const beamHy = (beamMaxY - beamMinY) * 0.5;

  const rowHx = halfSpan + radius * 1.65 + 0.14;
  const rowHy = radius * 0.92 + 0.14;
  const poolHy = radius * 0.85 + 0.18;

  const closePool = {
    p: { open: keys([0, 1], [0.76, 0]) },
    alpha: flat ? keys([0, 1], [0.76, 1], [0.8, 0]) : keys([0, 1], [0.64, 0.85], [0.84, 0]),
  };
  const closePlate = {
    p: { scale: keys([0, 1], [0.8, 0]) },
    alpha: flat ? keys([0, 1], [0.8, 1], [0.84, 0]) : keys([0, 1], [0.68, 0.85], [0.88, 0]),
  };
  const closeBeam = {
    p: { narrow: keys([0, 1], [0.8, 0]) },
    alpha: flat ? keys([0, 1], [0.8, 1], [0.84, 0]) : keys([0, 1], [0.68, 0.85], [0.88, 0]),
  };
  const closeGlint = {
    p: { size: keys([0, 1], [0.66, 0]) },
    alpha: flat ? keys([0, 1], [0.66, 1], [0.7, 0]) : keys([0, 1], [0.55, 0.85], [0.75, 0]),
  };

  // ---- 1. Warm light pools cast onto the surface around and beneath each plate.
  fx.shape(platePools, {
    name: 'pools',
    pos: [0, 0],
    size: [rowHx, poolHy],
    color: 'gold',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.5 : 0,
    p: {
      count: n,
      span,
      radius,
      quadW: rowHx,
      quadH: poolHy,
      cx: 0,
      cy: 0,
      sway,
      opening: OPEN,
      open: 1,
    },
    close: closePool,
  });

  // ---- 2. The row of 3/4-perspective plates catching the overhead amber light (object part).
  fx.shape(plateRow, {
    name: 'plates',
    pos: [0, 0],
    size: [rowHx, rowHy],
    color: 'secondary',
    color2: 'gold',
    color3: 'accent',
    glow: 0,
    p: {
      count: n,
      span,
      radius,
      quadW: rowHx,
      quadH: rowHy,
      cx: 0,
      cy: 0,
      tanSlant,
      sway,
      opening: OPEN,
      scale: 1,
    },
    close: closePlate,
  });

  // ---- 3. Slanting volumetric amber light beams falling from overhead onto each plate.
  fx.shape(amberBeams, {
    name: 'beams',
    pos: [beamCx, beamCy],
    size: [beamHx, beamHy],
    color: 'gold',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.65 : 0,
    p: {
      count: n,
      span,
      radius,
      height,
      beamWidth,
      tanSlant,
      quadW: beamHx,
      quadH: beamHy,
      cx: beamCx,
      cy: beamCy,
      opening: OPEN,
      narrow: 1,
      sway,
    },
    close: closeBeam,
  });

  // ---- 4. Crisp 4-point star glints twinkling across the sunlit rims of each plate.
  if (glints > 0.001) {
    const glintHy = radius * 0.72 + 0.3 * glints;
    fx.shape(plateGlints, {
      name: 'glints',
      pos: [0, radius * 0.14],
      size: [rowHx, glintHy],
      color: 'accent',
      color2: 'core',
      color3: 'gold',
      glow: soft ? 0.92 : 0,
      p: {
        count: n,
        span,
        radius,
        quadW: rowHx,
        quadH: glintHy,
        cx: 0,
        cy: radius * 0.14,
        tanSlant,
        opening: OPEN,
        size: glints * (flat ? 0.9 : 1),
        beat: calm ? 1 : 2,
      },
      close: closeGlint,
    });
  }

  // ---- 5. Floating amber dust motes drifting lazily through the shafts (max life 1 s divides PERIOD = 2 s).
  if (dustRate > 0.05) {
    const dustScale = flat ? 0.78 / Math.sqrt(chunk) : 1;
    const dustCx = topShift * 0.42;
    const dustW = Math.min(span + radius * 1.4, beamHx * 1.35);
    const dustH = height * 0.68;
    const driftSpeed = calm ? 0.45 : 1;
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      at: 0.06,
      rate: dustRate,
      life: [0.75, 1],
      from: { shape: 'box', w: dustW, h: dustH, at: [dustCx, height * 0.46] },
      speed: [0.08 * driftSpeed, 0.24 * driftSpeed],
      drag: 1.1,
      gravity: 0.34 * driftSpeed,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.1 },
      size: [0.068 * dustScale, 0.115 * dustScale],
      sizeOver: bump(0.42),
      alphaOver: flat ? undefined : fade(0.16, 0.28),
      color: ['core', 'accent', 'gold', 'secondary'],
      glow: soft ? 0.88 : 0,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 6. Warm dynamic lighting across the plate row and mid-beams.
  fx.light({
    name: 'light',
    pos: [0, 0.15],
    color: 'gold',
    radius: span * 0.85 + 1.4,
    intensity: (u) => 1.05 + (calm ? 0 : 0.1 * Math.sin(u * TAU)),
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });
  fx.light({
    name: 'light',
    pos: [topShift * 0.35, height * 0.45],
    color: 'accent',
    radius: span * 0.7 + 1.1,
    intensity: (u) => 0.75 + (calm ? 0 : 0.08 * Math.cos(u * TAU)),
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  if (!calm) fx.feel({ at: 0.02, zoom: 0.015 });

  // Soft warm chime and lamp shimmer on start, gentle sweep when switched off.
  fx.sound('sparkle', { at: 0.02, pitch: 0.92, volume: 0.45 });
  fx.sound('sweep', { when: 'stop', at: 0.02, pitch: 0.78, volume: 0.42 });
}

export default defineEffect({
  id: 'light.amber-plate-beams',
  title: 'Amber plate beams',
  category: 'light',
  use: 'Warm slanting amber light beams stream down over a row of plates, illuminating their rims with pools, glints and drifting dust; place along a table, kitchen pass or altar and stop when the lights go out.',
  find: {
    en: [
      'amber light beams over plates',
      'amber plate beams',
      'light beams over plates',
      'heat lamp plates',
      'sunlit plates',
      'kitchen pass lights',
      'warm shafts over dishes',
      'banquet light beams',
      'golden beams over plates',
    ],
    zh: ['盘子上方的琥珀光束', '琥珀光柱', '餐盘灯光', '保温灯光束', '金色斜射光', '餐桌光束'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.04,
  extent: 2.6,
  center: [0, 0.92],
  // At span 3.3, plateSize 0.5, beamHeight 3.1, beamWidth 1.4 and slant 28 deg:
  // topShift = 1.65, outer x reaches ~4.15; vertically y reaches 3.28 (2.36 above center).
  extentMax: 4.35,
  kind: 'lightcast',
  objects: ['plates'],
  params: {
    plates: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of plates and matching light beams in the row, rounded to a whole number.',
    },
    span: {
      default: 2.5,
      min: 1.5,
      max: 3.3,
      about: 'Total horizontal distance between the outer plates in the row, in units.',
    },
    plateSize: {
      default: 0.4,
      min: 0.22,
      max: 0.5,
      about: 'Horizontal radius of each circular plate along the row, in units.',
    },
    beamHeight: {
      default: 2.4,
      min: 1.3,
      max: 3.1,
      about: 'Height the slanting light beams reach above the plates, in units.',
    },
    beamWidth: {
      default: 0.96,
      min: 0.45,
      max: 1.4,
      about: 'Width of each amber light beam relative to its plate radius.',
    },
    slant: {
      default: 20,
      min: -28,
      max: 28,
      about: 'Angle of the light shafts from vertical in degrees; positive slants from upper-left to lower-right.',
    },
    sway: {
      default: 0.6,
      min: 0,
      max: 1.4,
      about: 'Strength of the gentle breathing and ray shimmer inside the shafts; 0 holds them steady.',
    },
    glints: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Size and brightness of the four-point star glints twinkling on the plate rims; 0 for none.',
    },
    dust: {
      default: 22,
      min: 0,
      max: 38,
      about: 'Floating amber dust motes drifting lazily through the light beams per second; 0 for none.',
    },
  },
  variants: {
    kitchenPass: {
      about: 'Warm copper heat-lamp shafts dropping nearly straight over five close-set serving plates with lively glints.',
      colors: ['#ff9c2a', '#7c2d12', '#ffe082', '#fff8e1'],
      params: { plates: 5, slant: 5, beamHeight: 1.9, beamWidth: 1.15, glints: 1.5, dust: 24 },
    },
    sunlitBanquet: {
      about: 'Long, steeply slanting late-afternoon golden shafts streaming across a wide table of six plates with rich drifting dust.',
      colors: ['#ffc83d', '#8a4b16', '#fff0a6', '#ffffff'],
      params: { plates: 6, span: 3.1, slant: 26, beamHeight: 2.9, sway: 1.1, dust: 32 },
    },
    moonlitSilver: {
      about: 'Cool pale silver-blue beams slanting from upper-right over two wide ceremonial plates with calm shimmer.',
      colors: ['#8fd4ff', '#27436e', '#d6f2ff', '#ffffff'],
      params: { plates: 2, span: 1.8, plateSize: 0.46, slant: -22, sway: 0.25, dust: 6 },
    },
    arcaneAltar: {
      about: 'Vivid violet-magenta shafts pouring over three large ritual plates with diamond motes and bright rim glints.',
      colors: ['#c45cff', '#481b7a', '#ff85d6', '#fff0ff'],
      shapes: { mote: 'diamond' },
      params: { plates: 3, plateSize: 0.48, beamWidth: 1.25, glints: 1.8, dust: 26 },
    },
    wideningAmber: {
      about: 'Close shafts of warm amber light open slowly into a broad golden beam.',
      colors: ['#ffb339', '#cc601e', '#ffe9a1', '#fff9de'],
      speed: 0.16,
      params: {
        plates: 6, span: 1.5, plateSize: 0.5, beamHeight: 3.1, beamWidth: 1.4,
        slant: 0, sway: 0.1, glints: 0, dust: 0,
      },
      parts: { plates: { off: true }, pools: { off: true } },
    },
    beamsOnly: {
      about: 'Just the slanting amber light beams, pools, glints and dust with no plates drawn, ready to lay over the game\'s own dishes.',
      params: { beamWidth: 1.12, slant: 14, glints: 1.3, dust: 22 },
      parts: { plates: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
