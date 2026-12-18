import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  matteCloudBank,
  matteGlassPlate,
  matteRidgeSeam,
} from '../../shapes/weather-matte-painting-reveal.ts';

type Params =
  | 'seamSoftness'
  | 'cloudDensity'
  | 'seamGlow'
  | 'plateWidth'
  | 'ridgeHeight'
  | 'revealSweep'
  | 'cloudWisps'
  | 'glints';

const DURATION = 1.85;
// Landscape aspect ratio (height / width) of the cinematic matte-painting glass plate.
const PLATE_RATIO = 0.66;
// Quad padding so the beveled glass halo and ink outline never clip the quad border.
const ROOM = 1.24;
const BOX_X = 0.82;
const BOX_Y = 0.8;

/** Analytical hillside ridge curve matching mpRidge() in shapes/weather-matte-painting-reveal.ts. */
function ridgeY(xNorm: number, ridgeH: number, phase: number): number {
  const m1 = 0.21 * Math.sin(xNorm * 2.35 + 0.55 + phase * 1.4);
  const m2 = 0.13 * Math.cos(xNorm * 4.1 - 0.8 + phase * 2.1);
  const m3 = 0.06 * Math.sin(xNorm * 6.4 + 1.2 - phase * 1.7);
  return -0.12 + (m1 + m2 + m3) * ridgeH;
}

/** Shared builder for full and reduced-motion versions (`calm` stills cloud drift, sheen sweep and shake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.plateWidth;
  const H = W * PLATE_RATIO;
  const softness = fx.p.seamSoftness;
  const density = fx.p.cloudDensity;
  const glowStr = fx.p.seamGlow;
  const ridgeH = fx.p.ridgeHeight;
  const sweep = fx.p.revealSweep;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;
  const driftFlag = calm ? 0 : 1;
  const phase = fx.rand.next();

  // Quad half-sizes so the beveled glass plate itself spans W x H units.
  const quadX = (W / BOX_X) * (ROOM / 1.2);
  const quadY = (H / BOX_Y) * (ROOM / 1.2);

  // ---- 1. Cinematic beveled glass plate & layered hillside silhouette
  // Opens cleanly, holds steady while the cloud bank thins and the ridge seam gleams, then closes neatly before DURATION.
  const plateDur = 1.66;
  const plateScale = (u: number): number => {
    if (u < 0.14) return 0.24 + 0.76 * ease.outCubic(u / 0.14);
    if (u < 0.84) return 1;
    const s = 1 - ease.inCubic(Math.min(1, (u - 0.84) / 0.16));
    return flat && s < 0.22 ? 0 : s;
  };
  const sheenCurve = (u: number): number => (calm ? 0.45 : ease.inOut(u));

  fx.shape(matteGlassPlate, {
    name: 'glassPlate',
    at: 0,
    dur: plateDur,
    size: [(u) => quadX * plateScale(u), (u) => quadY * plateScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.35 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.09, 1], [0.84, 1], [1, 0]),
    p: {
      boxX: BOX_X,
      boxY: BOX_Y,
      ridge: ridgeH,
      sheen: sheenCurve,
      solid: solidFlag,
      phase,
    },
  });

  // ---- 2. Painted cloud bank on the upper glass pane, thinning and parting along the ridge
  const cloudDur = plateDur;
  fx.shape(matteCloudBank, {
    name: 'cloudBank',
    at: 0,
    dur: cloudDur,
    size: [(u) => quadX * plateScale(u), (u) => quadY * plateScale(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.45 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.09, 1], [0.84, 1], [1, 0]),
    p: {
      boxX: BOX_X,
      boxY: BOX_Y,
      ridge: ridgeH,
      lift: (u) => ease.inOut(Math.min(1, Math.max(0, (u - 0.08) / 0.62))),
      density,
      softness,
      sweep,
      drift: driftFlag,
      solid: solidFlag,
      phase,
    },
  });

  // ---- 3. Luminous ridge-line seam & sweeping ribbon tracing where the paint thins out
  if (glowStr > 0) {
    const seamStart = 0.14;
    const seamDur = 1.38;
    const seamScale = (u: number): number => {
      const t = seamStart + u * seamDur;
      return plateScale(Math.min(1, t / plateDur));
    };
    const revealCurve = keys([0, 0], [0.14, 1], [0.7, 0.95], [0.95, 0], [1, 0]);
    fx.shape(matteRidgeSeam, {
      name: 'ridgeSeam',
      at: seamStart,
      dur: seamDur,
      size: [(u) => quadX * seamScale(u), (u) => quadY * seamScale(u)],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: soft ? 0.92 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.14, 1], [0.76, 1], [1, 0]),
      p: {
        boxX: BOX_X,
        boxY: BOX_Y,
        ridge: ridgeH,
        glowStr,
        softness,
        sweepPos: (u) => ease.outCubic(Math.min(1, u / 0.56)),
        reveal: revealCurve,
        drift: driftFlag,
        solid: solidFlag,
        phase,
      },
    });

    // Sweeping light ribbon gliding directly along the analytical ridge line from left to right.
    const innerW = quadX * BOX_X * 0.93;
    const innerH = quadY * BOX_Y;
    fx.ribbon({
      name: 'ridgeSeam',
      at: 0.18,
      dur: 1.08,
      segments: 24,
      path: (s) => {
        const xNorm = -0.92 + s * 1.84;
        return [xNorm * innerW, ridgeY(xNorm, ridgeH, phase) * innerH];
      },
      head: ramp(0.05, 1, ease.outCubic),
      tail: ramp(0, 0.98, ease.inOut),
      width: (u) =>
        (0.045 + 0.04 * Math.min(1.6, glowStr)) *
        (pix ? 1.25 : 1) *
        keys([0, 0], [0.16, 1], [0.68, 0.8], [0.95, 0], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 1 : keys([0, 0], [0.14, 0.95], [0.75, 0.85], [1, 0]),
      glow: soft ? 0.95 : 0,
    });
  }

  // ---- 4. Drifting painted cloud wisps gliding across the upper sky pane
  // Gentle buoyant negative gravity so wisps lift lightly and respond cleanly to gravity: 0 and wind.
  if (fx.p.cloudWisps > 0) {
    const wispCount = Math.max(1, Math.round(fx.p.cloudWisps * fx.intensity));
    const wispScale = 0.72 + 0.28 * density;
    const wispSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.75, 0.7], [1, 0])
      : keys([0, 0.35], [0.22, 1], [0.82, 0.82], [1, 0.22]);
    fx.sprites({
      name: 'cloudWisps',
      sprite: 'puff',
      at: 0.08,
      emit: 0.45,
      count: wispCount,
      life: [0.55, 0.95],
      from: { shape: 'box', w: W * 1.55, h: H * 0.58, at: [-0.15 * W, H * 0.36] },
      dir: 0,
      spread: 0.38,
      speed: calm ? [0.18, 0.35] : [0.46, 0.96],
      drag: 1.5,
      gravity: -1.4,
      size: [0.15 * wispScale, 0.26 * wispScale],
      sizeOver: wispSizeOver,
      alpha: soft ? 0.55 : 0.9,
      alphaOver: pix ? undefined : fade(0.16, 0.42),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.45 : 0,
    });
  }

  // ---- 5. Luminous studio-lamp dust glints sparkling along the hillside ridge seam
  // Gentle positive downward gravity so glints drift softly downward off the illuminated ridge line.
  if (fx.p.glints > 0) {
    const glintCount = Math.max(1, Math.round(fx.p.glints * fx.intensity));
    const glintSizeOver = pix
      ? keys([0, 0.3], [0.18, 1], [0.76, 0.7], [1, 0])
      : keys([0, 0.25], [0.18, 1], [0.8, 0.72], [1, 0.15]);
    const yL = ridgeY(-0.75, ridgeH, phase) * H;
    const yR = ridgeY(0.75, ridgeH, phase) * H;
    fx.sprites({
      name: 'glints',
      sprite: 'mote',
      at: 0.2,
      emit: 0.62,
      count: glintCount,
      life: [0.42, 0.74],
      from: { shape: 'line', from: [-W * 0.76, yL], to: [W * 0.76, yR] },
      spread: 3.14,
      speed: calm ? [0.12, 0.26] : [0.25, 0.62],
      drag: 1.8,
      gravity: 1.85,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.6 },
      size: [0.065, 0.115],
      sizeOver: glintSizeOver,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Studio lamp light, gentle camera breath and timed sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.58,
    pos: [0, 0],
    color: 'primary',
    intensity: keys([0, 0], [0.22, 1.1 * k], [0.65, 0.85 * k], [1, 0]),
    radius: W * 2.5 + 0.8,
  });

  if (!calm) {
    fx.feel({ at: 0.2, shake: 0.03, zoom: 0.02 });
  }

  fx.sound('sweep', { at: 0.04, volume: 0.5, pitch: 0.96 });
  fx.sound('sparkle', { at: 0.3, volume: 0.52, pitch: 1.12 });
  fx.sound('whoosh', { at: 1.22, volume: 0.36, pitch: 1.06 });
}

export default defineEffect({
  id: 'weather.matte-painting-reveal',
  title: 'Matte Painting Reveal',
  category: 'weather',
  kind: 'fog',
  objects: ['glassPlate'],
  source: 'matte-painting-reveal/glass-plate-cloud-bank-seam',
  use: 'A painted cloud bank on a beveled glass plate thins and lifts over a rolling hillside, illuminating a bright ridge-line seam before receding. Play it for scenic reveals, vista transitions or memory glimpses.',
  find: {
    en: [
      'matte painting',
      'glass plate',
      'cloud bank',
      'ridge seam',
      'hillside reveal',
      'painted sky',
      'horizon glow',
      'backdrop reveal',
    ],
    zh: ['接景画', '玻璃绘景', '云层揭幕', '山脊光缝', '手绘天空', '远景显现'],
  },
  events: ['level.start', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // At plateWidth 2.35 with cloudDensity 1.6 and drifting wisps, everything stays within 3.6 units.
  extentMax: 3.6,
  elemental: true,
  params: {
    seamSoftness: {
      default: 0.9,
      min: 0.2,
      max: 1.8,
      about: 'How softly the painted cloud edge feathers and thins along the hillside ridge: 0.2 crisp cut, 1.8 wide dreamy blend.',
    },
    cloudDensity: {
      default: 1,
      min: 0.35,
      max: 1.6,
      about: 'Fullness and layering of the painted cloud bank across the upper glass pane.',
    },
    seamGlow: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Brightness and light-shaft reach of the glowing hillside ridge seam; 0 for none.',
    },
    plateWidth: {
      default: 1.65,
      min: 0.9,
      max: 2.35,
      about: 'Half-width of the beveled glass matte-painting plate in units.',
    },
    ridgeHeight: {
      default: 1,
      min: 0.4,
      max: 1.7,
      about: 'Vertical relief height of the rolling hillside ridge silhouette inside the glass pane.',
    },
    revealSweep: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'How far the painted cloud bank lifts and parts to expose the hillside beneath.',
    },
    cloudWisps: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Drifting cloud puffs gliding across the painted sky; 0 for none.',
    },
    glints: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Luminous dust motes sparkling along the illuminated ridge seam; 0 for none.',
    },
  },
  variants: {
    goldenHour: {
      about: 'A warm dusk matte shot: amber-gold cloud crests parting over a deep plum hillside with a blazing rose-gold ridge seam.',
      colors: ['#ffbe55', '#54265c', '#ff6e91', '#fff4d4'],
      params: { cloudDensity: 1.3, seamGlow: 1.6, seamSoftness: 1.35, glints: 26 },
    },
    stormFront: {
      about: 'A brooding thunderhead plate: heavy slate-teal clouds pressed low over a steep ridge with a sharp electric seam.',
      colors: ['#5cb8d4', '#1d3652', '#9ef0ff', '#e8fbff'],
      params: { cloudDensity: 1.55, seamSoftness: 0.3, ridgeHeight: 1.55, revealSweep: 0.6, cloudWisps: 20 },
    },
    stageSketch: {
      about: 'A crisp storybook flat: clean-edged clouds on a compact plate with no glowing seam or drifting wisps.',
      speed: 1.2,
      params: { plateWidth: 1.2, seamSoftness: 0.25, seamGlow: 0, cloudWisps: 0, glints: 8 },
    },
    dreamMist: {
      about: 'A wide ethereal horizon reveal: soft mint and violet sky clouds lifting high in slow motion with airy glints.',
      colors: ['#8ee8d8', '#4a3d8a', '#e88cff', '#ffffff'],
      speed: 0.8,
      params: { plateWidth: 2.1, seamSoftness: 1.65, revealSweep: 1.65, seamGlow: 1.2, cloudWisps: 18, glints: 24 },
    },
    amberMistLift: {
      about: 'A soft bank of amber mist lifts away from a thin golden line and fades into the air.',
      colors: ['#f68b0c', '#a53c06', '#ffae32', '#ffbf54'],
      speed: 0.82,
      glow: 0.42,
      params: {
        plateWidth: 2.1, ridgeHeight: 0.4, seamSoftness: 1.5, seamGlow: 0.55,
        cloudDensity: 0.4, revealSweep: 1.7, cloudWisps: 24, glints: 0,
      },
      parts: {
        glassPlate: { off: true },
        cloudBank: { stretch: [1, 0.36] },
        cloudWisps: { size: 2.2, stretch: [1.5, 0.65], colors: ['#b95c0a', '#884308', '#e28920'] },
        ridgeSeam: { stretch: [1, 0.36] },
      },
    },
    fadingSeam: {
      about: 'A flat glowing amber seam line tracing across without landscape or clouds, then fading smoothly out.',
      colors: ['#e04810', '#381208', '#ff6a1a', '#ffd866'],
      glow: 0.8,
      params: { plateWidth: 2.3, ridgeHeight: 0.4, seamGlow: 1.5, seamSoftness: 0.35, cloudWisps: 0, glints: 0 },
      parts: {
        glassPlate: { off: true },
        cloudBank: { off: true },
        ridgeSeam: { stretch: [1.15, 0.34] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
