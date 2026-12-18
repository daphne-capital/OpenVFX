import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { barleyFieldSwell, lullabyLightVeil } from '../../shapes/nature-lullaby-sleep-tide.ts';

type Params =
  | 'swellHeight'
  | 'swellPeriod'
  | 'blueDepth'
  | 'fieldWidth'
  | 'stalkDensity'
  | 'ribbonWeight'
  | 'moteRate'
  | 'seedRate';

const PERIOD = 2.0;
const RELEASE = 0.65;
const TAU = Math.PI * 2;
const UP = Math.PI / 2;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const swellH = fx.p.swellHeight;
  const swellPer = fx.p.swellPeriod;
  const blueDepth = fx.p.blueDepth;
  const fieldW = fx.p.fieldWidth;
  const stalks = Math.round(fx.p.stalkDensity);
  const ribbonW = fx.p.ribbonWeight;
  const moteRate = fx.p.moteRate;
  const seedRate = fx.p.seedRate;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Seamless integer cycle count per 2 s loop: slower wavelength -> 1 wave/loop, default -> 2, brisk -> 3.
  const cycles = calm ? 1 : Math.max(1, Math.min(3, Math.round(1.8 / swellPer)));
  const fieldQuadW = fieldW * 1.24;
  const fieldQuadH = fieldW * 1.02;
  const veilQuadW = fieldW * 1.18;
  const veilQuadH = fieldW * 0.74;
  const veilY = 0.34 * (fieldW / 1.7) + 0.08 * swellH;

  // Smooth release closing: shrinks size to 0 before alpha finishes so flat/pixel themes end with zero pop.
  const closeShape = {
    size: (u: number) => (u >= 0.84 ? 0 : 1 - ease.in(u / 0.84)),
    alpha: (u: number) => (u >= 0.9 ? 0 : 1 - ease.in(u / 0.9)),
  };

  // ---- 1. Lifted lullwater light veil rising off each travelling wave crest (`tideLightVeil`)
  fx.shape(lullabyLightVeil, {
    name: 'tideLightVeil',
    dur: PERIOD,
    pos: [0, veilY],
    size: [veilQuadW, veilQuadH],
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.78 : 0.2,
    close: closeShape,
    p: {
      height: calm ? swellH * 0.3 : swellH,
      period: swellPer,
      cycles,
      depth: blueDepth,
    },
  });

  // ---- 2. Rolling barley hillside & individual swaying stalks/ears (`barleyField`)
  fx.shape(barleyFieldSwell, {
    name: 'barleyField',
    dur: PERIOD,
    pos: [0, -0.14],
    size: [fieldQuadW, fieldQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.54 : 0.14,
    close: closeShape,
    p: {
      height: calm ? swellH * 0.35 : swellH,
      period: swellPer,
      cycles,
      depth: blueDepth,
      stalks,
    },
  });

  // ---- 3. Sweeping wind-current ribbons riding the barley swells (`swellRibbons`)
  // Emitted contiguously so all ribbons batch into 1 draw call; mathematically seamless across U in [0, 1].
  const waveK = 4.6 / Math.max(swellPer, 0.45);
  const ribAmp = (calm ? 0.06 : 0.16) * swellH * (fieldW / 1.7);
  const baseRibW = flat ? Math.max(ribbonW, 0.056) : ribbonW;

  for (let r = 0; r < 2; r += 1) {
    const yOff = r === 0 ? 0.24 : -0.02;
    const phaseOff = r === 0 ? 0 : -0.85;
    const spanX = fieldW * (r === 0 ? 0.88 : 0.82);
    const ribColors: readonly ('primary' | 'secondary' | 'accent' | 'core')[] =
      r === 0 ? ['accent', 'core', 'primary'] : ['primary', 'accent', 'secondary'];

    fx.ribbon({
      name: 'swellRibbons',
      dur: PERIOD,
      path: (s, u) => {
        const nx = (s * 2 - 1) * 0.76;
        const x = (s * 2 - 1) * spanX;
        const w = Math.sin(nx * waveK * (r === 0 ? 1 : 1.08) - u * TAU * cycles + phaseOff);
        const y = yOff + ribAmp * w - 0.18 * nx * nx * fieldW * 0.45;
        return [x, y];
      },
      width: baseRibW * (r === 0 ? 1.05 : 0.84),
      taper: (s) => Math.sin(s * Math.PI) ** 0.75,
      color: ribColors,
      alpha: soft ? 0.88 : 1,
      glow: soft ? 0.82 : 0.22,
      segments: 20,
      close: closeShape,
    });
  }

  // ---- 4. Drowsy rising sleep-motes lifting off the sunlit wave crests (`drowsyMotes`)
  // Driven by real buoyant negative gravity so `gravity: 0`, `wind`, and `floor` affect them cleanly.
  if (moteRate > 0) {
    const moteSizeOver = pix
      ? keys([0, 0.4], [0.2, 1], [0.74, 0.8], [1, 0])
      : keys([0, 0.3], [0.22, 1], [0.78, 0.65], [1, 0]);
    const moteAlphaOver = pix ? undefined : fade(0.14, 0.38);

    fx.sprites({
      name: 'drowsyMotes',
      sprite: 'mote',
      rate: Math.max(2, moteRate * k * (calm ? 0.45 : 1)),
      life: [0.42, 0.56],
      from: { shape: 'box', w: fieldW * 1.4, h: 0.45, at: [0, 0.04] },
      dir: UP,
      spread: 0.55,
      speed: [0.18, 0.48],
      gravity: -1.15,
      drag: 1.85,
      wobble: { amp: 0.09, freq: 1.4 },
      size: [0.054, 0.098],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.86 : 0.24,
    });
  }

  // ---- 5. Drifting barley seed-flakes settling gently back into the shaded furrows (`barleyPollen`)
  // Driven by real downward gravity so both rising motes and settling seeds react naturally to game forces.
  if (seedRate > 0) {
    const seedSizeOver = pix
      ? keys([0, 0.4], [0.18, 1], [0.74, 0.8], [1, 0])
      : keys([0, 0.3], [0.2, 1], [0.78, 0.6], [1, 0]);
    const seedAlphaOver = pix ? undefined : fade(0.12, 0.38);

    fx.sprites({
      name: 'barleyPollen',
      sprite: 'petal',
      rate: Math.max(2, seedRate * k * (calm ? 0.45 : 1)),
      life: [0.4, 0.54],
      from: { shape: 'box', w: fieldW * 1.35, h: 0.38, at: [0, 0.28] },
      dir: 0.25,
      spread: 0.65,
      speed: [0.26, 0.62],
      gravity: 0.95,
      drag: 1.6,
      wobble: { amp: 0.08, freq: 1.6 },
      size: [0.056, 0.096],
      sizeOver: seedSizeOver,
      alphaOver: seedAlphaOver,
      color: ['primary', 'accent', 'secondary'],
      glow: soft ? 0.72 : 0.2,
    });
  }

  // ---- 6. Breathing lullaby meadow glow (`light`)
  fx.light({
    name: 'light',
    dur: PERIOD,
    pos: [0, 0.1],
    color: 'primary',
    intensity: (u) => (0.55 + 0.45 * Math.sin(u * TAU * cycles)) * Math.min(1.5, 0.55 + 0.45 * blueDepth),
    radius: fieldW * 2.1 + 1,
    close: { alpha: (u) => 1 - ease.in(u) },
  });

  // ---- Gentle ambient breeze & calm lullaby cadence
  fx.sound('whoosh', { at: 0, volume: 0.26, pitch: 0.62, loop: true });
  fx.sound('sparkle', { when: 'stop', at: 0, volume: 0.3, pitch: 0.86 });
  fx.feel({ at: 0.5, zoom: 0.01 });
}

export default defineEffect({
  id: 'nature.lullaby-sleep-tide',
  title: 'Lullaby Sleep Tide',
  category: 'nature',
  kind: 'wave',
  objects: ['barleyField'],
  source: 'lullaby-sleep-tide/lullwater-swell-over-barley',
  use: 'Slow blue-tinted wind swells roll across a swaying barley field toward the far hedge, lifting crest light and drowsy motes before settling back into shaded furrows.',
  find: {
    en: [
      'lullaby tide',
      'sleep wave',
      'barley swell',
      'wind meadow',
      'swaying grain',
      'sleep field',
      'moonlit barley',
      'drowsy wind',
    ],
    zh: ['催眠潮汐', '麦浪微风', '安眠风波', '蓝光麦田', '摇曳禾浪', '梦境草浪'],
  },
  events: ['debuff.sleep', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.65,
  // At max fieldWidth 2.35 and swellHeight 1.8, barleyField reaches x = +/-2.91 and rising motes stay inside +/-3.65.
  extentMax: 3.8,
  elemental: true,
  params: {
    swellHeight: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Vertical rise of the rolling lullaby swells across the swaying barley tops and lifted crest light.',
    },
    swellPeriod: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'Spatial wavelength and breathing cadence of the wind swells rolling across the field.',
    },
    blueDepth: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Shadow depth of the barley furrows and richness of the cool sleep-tide glow.',
    },
    fieldWidth: {
      default: 1.7,
      min: 1.05,
      max: 2.35,
      about: 'Horizontal span of the rolling barley hillside and wind ribbons, in units.',
    },
    stalkDensity: {
      default: 12,
      min: 6,
      max: 18,
      about: 'Density of the swaying barley stalks and glowing grain heads along the field rows; rounded to a whole number.',
    },
    ribbonWeight: {
      default: 0.075,
      min: 0.035,
      max: 0.14,
      about: 'Thickness of the sweeping wind-current ribbons riding above the barley crests, in units.',
    },
    moteRate: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Drowsy glowing motes lifting buoyantly off the rising wave crests per second; 0 for none.',
    },
    seedRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Soft barley pollen flakes drifting and settling back into the furrows per second; 0 for none.',
    },
  },
  variants: {
    moonlitBarley: {
      about: 'A midnight lullaby meadow: deep indigo furrows, silver-blue barley crests, tall slow swells and drifting drowsy motes.',
      colors: ['#5cb4ff', '#1b2859', '#dff4ff'],
      speed: 0.82,
      params: { swellHeight: 1.45, swellPeriod: 1.45, blueDepth: 1.55, moteRate: 24 },
    },
    goldenHarvest: {
      about: 'A warm dusk harvest breeze: amber barley stalks rolling over violet shadows with crisp golden wind ribbons and falling pollen.',
      colors: ['#ffbe55', '#422854', '#fff0a8'],
      params: { swellHeight: 1.2, stalkDensity: 16, ribbonWeight: 0.11, seedRate: 22 },
    },
    emeraldMeadow: {
      about: 'A wide summer pasture lull: broad jade-and-teal waves sweeping gently across a wide field of dense swaying stalks.',
      colors: ['#3ce0a4', '#1b3d4a', '#c9ff94'],
      speed: 0.75,
      params: { fieldWidth: 2.2, swellPeriod: 1.65, stalkDensity: 17, moteRate: 18 },
    },
    hushShallow: {
      about: 'A quiet compact sleep-tide: low tight violet ripples gliding silently with slender ribbons and no drifting motes or seeds.',
      colors: ['#a88cff', '#251e4a', '#ebd9ff'],
      params: { swellHeight: 0.45, swellPeriod: 0.65, fieldWidth: 1.25, ribbonWeight: 0.05 },
      parts: { drowsyMotes: { off: true }, barleyPollen: { off: true } },
    },
    dimGrainDrift: {
      about: 'Fine, dim grains drift to the right through a low haze of dust.',
      colors: ['#bdac8d', '#756653', '#e9d5ad'],
      speed: 0.85,
      scale: 1.35,
      density: 3,
      glow: 0.24,
      params: { swellHeight: 0.3, swellPeriod: 1.8, blueDepth: 0.35, fieldWidth: 1.45, moteRate: 18, seedRate: 24 },
      parts: {
        tideLightVeil: { colors: ['#766854', '#534a3f', '#91826f'] },
        barleyField: { off: true },
        swellRibbons: { off: true },
        light: { off: true },
        drowsyMotes: { colors: ['#b7a58a', '#887962', '#d5c7b0', '#b7a58a'], size: 0.78 },
        barleyPollen: { size: 1.05 },
      },
    },
    silverSeedBreeze: {
      about: 'Silver seeds blow right across a low bed of swaying green grass.',
      colors: ['#dce2e8', '#adb6c1', '#fafcff'],
      speed: 1.2,
      scale: 1.35,
      density: 2.6,
      glow: 0.5,
      params: { swellHeight: 0.7, swellPeriod: 1.1, fieldWidth: 1.65, stalkDensity: 16, moteRate: 0, seedRate: 24 },
      parts: {
        tideLightVeil: { off: true },
        barleyField: { colors: ['#83c753', '#225332', '#72af4b'] },
        swellRibbons: { off: true },
        barleyPollen: { size: 1.85 },
        light: { off: true },
      },
    },
    sunlitSeedDrift: {
      about: 'Sunlit golden seeds blow to the right over swaying green grass.',
      colors: ['#ffbe2b', '#e58b16', '#ffed95'],
      speed: 1.1,
      scale: 1.4,
      density: 1.8,
      glow: 0.95,
      intensity: 1.35,
      params: { swellHeight: 0.75, swellPeriod: 1.3, fieldWidth: 1.65, stalkDensity: 17, moteRate: 0, seedRate: 24 },
      parts: {
        tideLightVeil: { off: true },
        barleyField: { colors: ['#6ca733', '#174b2a', '#9cc249'] },
        swellRibbons: { off: true },
        barleyPollen: { size: 2 },
      },
    },
    stormLull: {
      about: 'A sweeping coastal night squall: steep bright cyan swells surging rapidly across a broad hillside with bold wind ribbons.',
      colors: ['#32e0ff', '#183052', '#ffe07a'],
      speed: 1.35,
      params: { swellHeight: 1.7, swellPeriod: 0.6, fieldWidth: 2.1, ribbonWeight: 0.125, moteRate: 28 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
