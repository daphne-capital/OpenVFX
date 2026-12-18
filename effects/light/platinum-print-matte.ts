import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  matteToothSheet,
  printPlateFrame,
  rakingLamp,
} from '../../shapes/light-platinum-print-matte.ts';

type Params =
  | 'sheetSize'
  | 'rakingAngle'
  | 'grainDepth'
  | 'toothContrast'
  | 'beamWidth'
  | 'deckle'
  | 'sparkles'
  | 'lintDust';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Opening reveal before the sustained raking sweep hands over at OPEN.
const OPEN = 0.35;
// Gentle settle & withdrawal after stop().
const RELEASE = 0.65;
const GONE = 0.82;

/** Standing sheet close curve: settles briefly, then contracts smoothly to 0 before GONE. */
function closeSheet(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.18) return 1 + 0.03 * ease.out(e / 0.18);
    const x = Math.min(1, (e - 0.18) / (GONE - 0.18));
    const v = 1.03 * (1 - ease.in(x));
    return v < (flat ? 0.18 : 0.025) ? 0 : v;
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.sheetSize;
  const angle = fx.p.rakingAngle;
  const depth = fx.p.grainDepth;
  const contrast = fx.p.toothContrast;
  const beam = fx.p.beamWidth;
  const deckle = fx.p.deckle;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Fine-art print sheet half-dimensions in world units.
  const halfW = S * 1.15;
  const halfH = S * 0.94;
  const waveCycles = calm ? 0 : 1;

  const breathe = pulse(1);
  const introAlpha = (u: number): number => (u < 1 ? (flat ? 1 : fade(0.15, 0)(u)) : 0);
  const shut = closeSheet(flat);

  // Close curves for thin lines & ribbons: thin smoothly to 0 with zero grey ghosts or pixel checkerboards.
  const sealThin = keys([0, 1], [0.16, 1.2], [0.48, 0]);
  const sealRibbon = keys([0, 1], [0.15, 1.15], [0.46, 0]);
  const sealRibbonAlpha = keys([0, 1], [0.46, 1], [0.48, 0]);
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  const frameW = Math.max(0.014 * (flat ? 1.25 : 1), pix ? 0.038 / Math.max(S, 0.85) : 0);
  const lampBeamUv = (0.14 + 0.16 * beam) * (flat ? 0.72 : 1);

  // ---- 1. Deckle-edged matte paper sheet with directional paper-tooth relief (`printSheet`) ----
  const introW = (u: number): number => halfW * (0.2 + 0.8 * ease.outCubic(u));
  const introH = (u: number): number => halfH * (0.2 + 0.8 * ease.outCubic(u));
  const sheetBase = { angle, depth, contrast, beam, deckle, phase };

  fx.shape(matteToothSheet, {
    name: 'printSheet',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.18 : 0,
    alpha: introAlpha,
    p: { ...sheetBase, wave: 0, open: 1 },
  });
  fx.shape(matteToothSheet, {
    name: 'printSheet',
    at: OPEN,
    size: [halfW, halfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.18 : 0,
    p: { ...sheetBase, wave: waveCycles, open: 1 },
    close: { size: shut },
  });

  // ---- 2. Embossed plate-mark border & registration ticks (`plateMark`) ----
  fx.shape(printPlateFrame, {
    name: 'plateMark',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.65 : 0.15,
    alpha: introAlpha,
    p: { angle, width: ramp(0.004, frameW, ease.outCubic), wave: 0, open: 1 },
  });
  fx.shape(printPlateFrame, {
    name: 'plateMark',
    at: OPEN,
    size: [halfW, halfH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.65 : 0.15,
    p: { angle, width: frameW, wave: waveCycles, open: 1 },
    close: { size: shut, p: { width: sealThin } },
  });

  // ---- 3. Sweeping low-angle raking lamp band & ambient light (`rakingBeam`) ----
  fx.shape(rakingLamp, {
    name: 'rakingBeam',
    loop: false,
    dur: OPEN,
    size: [introW, introH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.65 : 0.18,
    alpha: flat ? introAlpha : (u) => (u < 1 ? 0.46 * ease.outCubic(u) : 0),
    p: { angle, beam: ramp(0.02, lampBeamUv, ease.outCubic), wave: 0, open: 1 },
  });
  fx.shape(rakingLamp, {
    name: 'rakingBeam',
    at: OPEN,
    size: [halfW, halfH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.65 : 0.18,
    alpha: flat ? 1 : (u) => 0.42 + 0.16 * breathe(u),
    p: { angle, beam: lampBeamUv, wave: waveCycles, open: 1 },
    close: { size: shut, p: { beam: sealThin } },
  });
  fx.light({
    name: 'rakingBeam',
    at: OPEN,
    color: 'accent',
    intensity: (u) => 0.65 + 0.35 * breathe(u),
    radius: S * 2.6,
    close: { alpha: keys([0, 1], [0.2, 1.3], [0.64, 0]) },
  });

  // ---- 4. Sweeping low-lamp grazing sheen ribbons parallel to the raking band (`sheenRibbons`) ----
  // Aligned cleanly along perpDir right with the sweeping raking beam, clipped analytically to the sheet rectangle
  // so both ends taper smoothly inside the deckle border with zero kinks or edge pokes.
  const ribbonW = (0.042 + 0.03 * beam) * (0.75 + 0.25 * S) * (flat ? 1.05 : 1);
  const sheenPath = (rayIdx: number, s: number, t: number): Vec2 => {
    const sweep = Math.sin(t * TAU * waveCycles);
    const liveAngle = angle + 0.62 * sweep * waveCycles;
    const lx = Math.cos(liveAngle);
    const ly = Math.sin(liveAngle);
    const px = -ly;
    const py = lx;
    const shift = 0.44 * sweep * waveCycles + (rayIdx === 0 ? -0.05 : 0.14 * beam);
    // Exact ray-box intersection along perpDir inside [-0.64, 0.64] x [-0.50, 0.50] so the ribbon never bends or pokes out.
    const cx = lx * shift;
    const cy = ly * shift;
    let tMin = -0.62;
    let tMax = 0.62;
    if (Math.abs(px) > 1e-4) {
      const a = (-0.64 - cx) / px;
      const b = (0.64 - cx) / px;
      tMin = Math.max(tMin, Math.min(a, b));
      tMax = Math.min(tMax, Math.max(a, b));
    }
    if (Math.abs(py) > 1e-4) {
      const a = (-0.5 - cy) / py;
      const b = (0.5 - cy) / py;
      tMin = Math.max(tMin, Math.min(a, b));
      tMax = Math.min(tMax, Math.max(a, b));
    }
    if (tMax <= tMin) {
      return [Math.max(-0.6, Math.min(0.6, cx)) * halfW, Math.max(-0.46, Math.min(0.46, cy)) * halfH];
    }
    const along = tMin + (tMax - tMin) * (0.08 + 0.84 * s);
    return [(cx + px * along) * halfW, (cy + py * along) * halfH];
  };
  const introReach = (u: number): number => 0.25 + 0.75 * ease.outCubic(u);

  for (let idx = 0; idx < 2; idx += 1) {
    const ribbonColor: readonly ('secondary' | 'primary' | 'accent' | 'core')[] =
      idx === 0 ? ['core', 'accent', 'primary'] : ['core', 'primary', 'secondary'];
    const wScale = idx === 0 ? 1 : 0.68;
    fx.ribbon({
      name: 'sheenRibbons',
      loop: false,
      dur: OPEN,
      path: (s, u) => {
        const pt = sheenPath(idx, s, 0);
        const sc = introReach(u);
        return [pt[0] * sc, pt[1] * sc];
      },
      width: (u) => (u < 1 ? ribbonW * wScale * ease.outCubic(u) : 0),
      taper: (s) => Math.sin(s * Math.PI) ** 0.75,
      color: ribbonColor,
      alpha: 1,
      glow: soft ? 0.85 : 0.2,
      segments: 20,
    });
    fx.ribbon({
      name: 'sheenRibbons',
      at: OPEN,
      path: (s, u) => sheenPath(idx, s, u),
      width: ribbonW * wScale,
      taper: (s) => Math.sin(s * Math.PI) ** 0.75,
      color: ribbonColor,
      alpha: 1,
      glow: soft ? 0.85 : 0.2,
      segments: 20,
      close: { size: sealRibbon, alpha: sealRibbonAlpha },
    });
  }

  // ---- 5. Sparkling platinum-grain mineral glints (`grainSparkles`) ----
  // Buoyant negative gravity lifts tiny bright glints softly off the tooth as the raking beam passes.
  const sparkRate = fx.p.sparkles * fx.intensity;
  const sparkSizeOver = pix
    ? keys([0, 0.4], [0.2, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.2], [0.22, 1], [0.75, 0.7], [1, 0.1]);
  const sparkAlphaOver = pix ? undefined : fade(0.14, 0.35);

  if (sparkRate > 0) {
    // Opening glint across the fresh sheet.
    fx.sprites({
      name: 'grainSparkles',
      loop: false,
      sprite: 'flare',
      count: Math.max(4, 0.35 * sparkRate),
      emit: 0.2,
      life: [0.26, 0.44],
      from: { shape: 'box', w: halfW * 1.1, h: halfH * 0.88 },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.18, 0.55],
      gravity: -0.95,
      drag: 1.6,
      size: [0.055 * Math.sqrt(chunk), 0.092 * Math.sqrt(chunk)],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    // Standing stream: max life 0.5 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'grainSparkles',
      sprite: 'flare',
      rate: sparkRate,
      life: [0.3, 0.5],
      from: { shape: 'box', w: halfW * 1.25, h: halfH * 1.0 },
      dir: Math.PI / 2,
      spread: 2.0,
      speed: [0.22, 0.65],
      gravity: -1.1,
      drag: 1.45,
      size: [0.068 * Math.sqrt(chunk), 0.112 * Math.sqrt(chunk)],
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    // Final soft mineral shimmer as the raking lamp withdraws on stop().
    fx.sprites({
      name: 'grainSparkles',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(5, 0.45 * sparkRate),
      emit: 0.12,
      life: [0.2, 0.3],
      from: { shape: 'box', w: halfW * 1.0, h: halfH * 0.8 },
      dir: Math.PI / 2,
      spread: 2.4,
      speed: [0.3, 0.85],
      gravity: -1.1,
      drag: 1.6,
      size: [0.055 * Math.sqrt(chunk), 0.095 * Math.sqrt(chunk)],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Settling cotton-rag lint specks & darkroom dust (`lintDust`) ----
  // Real downward gravity so the game's gravity & wind steer how lint settles across the matte sheet.
  const dustRate = fx.p.lintDust * fx.intensity;
  const dustSizeOver = pix
    ? keys([0, 0.35], [0.18, 1], [0.74, 0.85], [1, 0])
    : keys([0, 0.25], [0.18, 1], [0.78, 0.8], [1, 0.12]);
  const dustAlphaOver = pix ? undefined : fade(0.14, 0.32);

  if (dustRate > 0) {
    fx.sprites({
      name: 'lintDust',
      loop: false,
      sprite: 'mote',
      count: Math.max(3, 0.35 * dustRate),
      emit: 0.2,
      life: [0.45, 0.75],
      from: { shape: 'box', w: halfW * 1.25, h: halfH * 0.95 },
      dir: -Math.PI / 2,
      spread: 2.1,
      speed: [0.2, 0.65],
      gravity: 0.72,
      drag: 1.25,
      size: [0.055 * Math.sqrt(chunk), 0.095 * Math.sqrt(chunk)],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.1, freq: 1.1 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.5 : 0.1,
    });
    // Standing stream: max life 1.0 s divides PERIOD (2 s) cleanly.
    fx.sprites({
      name: 'lintDust',
      sprite: 'mote',
      rate: dustRate * 0.7,
      life: [0.6, 1.0],
      from: { shape: 'box', w: halfW * 1.55, h: halfH * 1.32 },
      dir: -Math.PI / 2,
      spread: 2.0,
      speed: [0.24, 0.72],
      gravity: 0.85,
      drag: 1.1,
      size: [0.058 * Math.sqrt(chunk), 0.098 * Math.sqrt(chunk)],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.11, freq: 1.1 },
      color: ['primary', 'secondary', 'secondary'],
      glow: soft ? 0.45 : 0.1,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'lintDust',
      sprite: 'puff',
      rate: dustRate * 0.3,
      life: [0.55, 1.0],
      from: { shape: 'box', w: halfW * 1.2, h: halfH * 0.9 },
      dir: -Math.PI / 2,
      spread: 2.2,
      speed: [0.18, 0.55],
      gravity: 0.62,
      drag: 1.25,
      size: [0.075, 0.125],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      wobble: { amp: calm ? 0.03 : 0.09, freq: 0.9 },
      color: ['secondary', 'primary', 'secondary'],
      glow: soft ? 0.25 : 0,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'lintDust',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, 0.4 * dustRate),
      emit: 0.12,
      life: [0.22, 0.34],
      from: { shape: 'box', w: halfW * 1.1, h: halfH * 0.85 },
      dir: -Math.PI / 2,
      spread: 2.2,
      speed: [0.25, 0.75],
      gravity: 0.85,
      drag: 1.3,
      size: [0.052 * Math.sqrt(chunk), 0.088 * Math.sqrt(chunk)],
      sizeOver: keys([0, 0.8], [0.2, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0),
      color: ['primary', 'secondary'],
      glow: soft ? 0.45 : 0.1,
    });
  }

  // ---- Sound & camera feel ----
  fx.feel({ shake: 0.03, zoom: 0.008 });
  fx.sound('sweep', { volume: 0.42 });
  fx.sound('sparkle', { loop: true, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38 });
}

export default defineEffect({
  id: 'light.platinum-print-matte',
  title: 'Platinum Print Matte',
  category: 'light',
  kind: 'sweep',
  objects: ['printSheet'],
  source: 'platinum-print-matte/dove-grey-tooth-raking',
  use: 'A low raking lamp sweeps across a deckle-edged sheet of fine matte paper, casting tiny directional shadows in its tooth hollows and sparkling mineral grain glints until settled on stop.',
  find: {
    en: [
      'platinum print matte',
      'paper tooth',
      'raking light',
      'matte sheen',
      'fine art paper',
      'dove grey grain',
      'deckle sheet',
      'specular grain',
    ],
    zh: ['铂金印相哑光', '纸纹扫光', '侧光纸肌理', '哑光微闪', '银盐质感', '毛边宣纸', '颗粒反光'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.2,
  extentMax: 3.9,
  elemental: true,
  params: {
    sheetSize: {
      default: 1.55,
      min: 0.85,
      max: 2.5,
      about: 'Half-size of the deckle-edged matte print sheet in units; 1.55 frames a fine-art plate.',
    },
    rakingAngle: {
      default: 0.45,
      min: -1.4,
      max: 1.4,
      about: 'Base angle of the low raking lamp in radians; tilts the sweep direction and cast tooth shadows.',
    },
    grainDepth: {
      default: 0.8,
      min: 0.2,
      max: 1.6,
      about: 'Relief depth and coarseness of the cotton-rag paper tooth hollows catching the light.',
    },
    toothContrast: {
      default: 0.85,
      min: 0.2,
      max: 1.7,
      about: 'Contrast between the tiny grey shadows inside each paper hollow and the lit grain crests.',
    },
    beamWidth: {
      default: 0.9,
      min: 0.35,
      max: 1.7,
      about: 'Breadth of the sweeping low-angle lamp band and grazing sheen across the matte surface.',
    },
    deckle: {
      default: 0.65,
      min: 0.1,
      max: 1.4,
      about: 'Roughness of the hand-torn deckle border around the sheet: 0.1 crisp cut, 1.4 feathered rag.',
    },
    sparkles: {
      default: 16,
      min: 0,
      max: 40,
      about: 'Mineral platinum-grain glints sparkling across the lit paper tooth per second; 0 for none.',
    },
    lintDust: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Cotton-rag lint specks and dust motes drifting down through the raking light per second; 0 for none.',
    },
  },
  variants: {
    platinumSilver: {
      about: 'Authentic archival platinum print: cool dove-grey tones, crisp tooth relief and delicate silver grain glints.',
      colors: ['#c6cdd8', '#4f5968', '#eef3fa'],
      params: { grainDepth: 1.05, toothContrast: 1.15, beamWidth: 0.85, sparkles: 22, lintDust: 14 },
    },
    sepiaRag: {
      about: 'Warm hand-moulded cotton rag: rich sepia-parchment tones, heavy deckled edges and slow sweeping lamplight.',
      colors: ['#d9b48a', '#6b472d', '#fff0d0'],
      speed: 0.72,
      params: { rakingAngle: -0.65, grainDepth: 1.35, deckle: 1.25, beamWidth: 1.25, sparkles: 10, lintDust: 20 },
    },
    cyanotype: {
      about: 'Sun-printed Prussian blue plate: bold indigo-cyan raking sheen, tight crisp edges and dense mineral sparkles.',
      colors: ['#4ca8ff', '#1b3e73', '#c8f0ff'],
      params: { sheetSize: 1.9, rakingAngle: 0.85, toothContrast: 1.4, deckle: 0.2, beamWidth: 0.65, sparkles: 32, lintDust: 6 },
    },
    rakedFelt: {
      about: 'A low light sweeps across a swatch of deep teal felt, picking out the raised nap.',
      colors: ['#39736e', '#153541', '#bee4ce'],
      speed: 0.62,
      glow: 0.08,
      params: {
        sheetSize: 2.1, rakingAngle: -0.38, grainDepth: 0.62, toothContrast: 1.02,
        beamWidth: 0.8, deckle: 0.48, sparkles: 0, lintDust: 0,
      },
      parts: { plateMark: { off: true }, sheenRibbons: { off: true } },
    },
    darkroomAmber: {
      about: 'Compact safelight inspection: warm amber grazing beam over a smooth fine-grain proof with no lint dust.',
      colors: ['#ffaa44', '#6e2c14', '#ffe89c'],
      params: { sheetSize: 1.05, grainDepth: 0.35, toothContrast: 0.55, beamWidth: 1.45, sparkles: 18, lintDust: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
