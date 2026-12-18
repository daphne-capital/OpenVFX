import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { blockyHill, mistBank } from '../../shapes/ambient-blocky-hill-mist.ts';

type Params =
  | 'hillHeight'
  | 'hillWidth'
  | 'blockSteps'
  | 'mistLevel'
  | 'mistDensity'
  | 'emergeHeight'
  | 'drift'
  | 'puffCount';

const DURATION = 2.6;

/**
 * Shared builder for full and reduced-motion versions.
 * A stepped blocky voxel hill emerges upward out of billowing valley mist clouds, parting the foreground fog bank
 * as curling mist wisps and buoyant vapor motes lift off its terraced ledges.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const halfW = fx.p.hillWidth * 0.5;
  const halfH = fx.p.hillHeight * 0.5;
  const steps = Math.max(3, Math.min(8, Math.round(fx.p.blockSteps)));
  const mistLvl = fx.p.mistLevel;
  const density = fx.p.mistDensity;
  const emergeMax = fx.p.emergeHeight;
  const drift = calm ? 0 : fx.p.drift;

  // Frame the scene slightly below center so the emerging voxel hill fills the upper-middle frame heroically.
  const sceneY = -0.06;
  // Shapes retreat to zero internally before the quad shrinks cleanly at u = 0.92 (2.39 s).
  const shapeSizeEnv = keys([0, 1], [0.89, 1], [0.92, 0]);
  const shapeAlphaEnv = flat ? keys([0, 1], [0.89, 1], [0.92, 0]) : keys([0, 1], [0.85, 1], [0.92, 0]);

  // Mist swells cleanly after u = 0.025 (spotless 0.01s in pixel!), holds past hill retreat, and clears by u = 0.89.
  const mistRise = keys([0, 0], [0.025, 0], [0.16, 1], [0.77, 1], [0.89, 0], [1, 0]);
  // Foreground mist clouds part outward and dip around the center as the blocky hill punches upward.
  const mistPart = keys([0, 0], [0.16, 0.10], [0.50, 1], [0.76, 0.94], [0.88, 0.12]);

  // Hero blocky hill emerges smoothly out of the mist clouds, stands proud, then sinks back *inside* the mist before the mist clears.
  const hillEmerge = (u: number): number => {
    if (u < 0.08) return 0;
    if (u < 0.48) return ease.outCubic((u - 0.08) / 0.40) * emergeMax;
    if (u < 0.72) return emergeMax;
    if (u < 0.84) return (1 - ease.in((u - 0.72) / 0.12)) * emergeMax;
    return 0;
  };
  const farEmerge = (u: number): number => {
    if (u < 0.06) return 0;
    if (u < 0.43) return ease.outCubic((u - 0.06) / 0.37) * emergeMax * 0.94;
    if (u < 0.71) return emergeMax * 0.94;
    if (u < 0.83) return (1 - ease.in((u - 0.71) / 0.12)) * emergeMax * 0.94;
    return 0;
  };

  // Map mistLevel (0.22..0.80) into quad-local cloud heights (staying well inside the quad borders).
  const backLevel = -0.34 + mistLvl * 0.56;
  const frontLevel = -0.46 + mistLvl * 0.50;

  // ---- 1. Background billowing valley mist curtain (`backMist`)
  const mistHalfW = halfW * 1.18;
  const mistHalfH = halfH * 1.14;
  fx.shape(mistBank, {
    name: 'backMist',
    dur: DURATION,
    pos: [0, sceneY],
    size: [
      (u) => mistHalfW * shapeSizeEnv(u),
      (u) => mistHalfH * shapeSizeEnv(u),
    ],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.1 : 0.42,
    p: {
      level: backLevel,
      part: 0,
      density: density * 0.95,
      drift: drift * 0.65,
      rise: mistRise,
      front: 0,
    },
  });
  fx.light({
    name: 'backMist',
    dur: DURATION,
    pos: [0, sceneY + halfH * 0.35],
    color: 'accent',
    intensity: (u) => 0.48 * keys([0, 0], [0.24, 1], [0.74, 0.85], [0.89, 0])(u) * fx.intensity,
    radius: Math.max(halfW, halfH) * 1.15,
  });

  // ---- 2. Secondary distant blocky terrace knoll (`farBlocks`, object)
  fx.shape(blockyHill, {
    name: 'farBlocks',
    dur: DURATION,
    pos: [halfW * 0.16, sceneY + 0.02],
    size: [
      (u) => halfW * 0.90 * shapeSizeEnv(u),
      (u) => halfH * 0.92 * shapeSizeEnv(u),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.06 : 0.22,
    p: {
      steps: Math.max(3, steps - 1),
      emerge: farEmerge,
      shoulder: 1,
      mistVeil: Math.min(1, mistLvl * 0.82),
    },
  });

  // ---- 3. Hero stepped blocky voxel hill (`blockyHill`, object)
  fx.shape(blockyHill, {
    name: 'blockyHill',
    dur: DURATION,
    pos: [-halfW * 0.08, sceneY],
    size: [
      (u) => halfW * shapeSizeEnv(u),
      (u) => halfH * shapeSizeEnv(u),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.08 : 0.26,
    p: {
      steps,
      emerge: hillEmerge,
      shoulder: 0,
      mistVeil: Math.min(1, mistLvl * 0.62),
    },
  });

  // ---- 4. Foreground parting mist cloud bank (`frontMist`)
  fx.shape(mistBank, {
    name: 'frontMist',
    dur: DURATION,
    pos: [0, sceneY - 0.02],
    size: [
      (u) => mistHalfW * 1.05 * shapeSizeEnv(u),
      (u) => mistHalfH * 0.96 * shapeSizeEnv(u),
    ],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.1 : 0.48,
    p: {
      level: frontLevel,
      part: mistPart,
      density: density * 1.08,
      drift: drift * 1.15,
      rise: mistRise,
      front: 1,
    },
  });

  // ---- 5. Curling mist wisps parting off the stepped terraces (`mistWisps`)
  const wispDir = drift < -0.05 ? -1 : 1;
  const wispSpan = halfW * 0.92;
  const wispYBase = sceneY + (-0.36 + mistLvl * 0.64) * halfH;
  const wispWidthBase = (flat ? 0.18 : 0.26) * (0.68 + 0.32 * density);
  const wispWidthEnv = keys([0, 0.1], [0.20, 1], [0.68, 0.84], [0.86, 0], [1, 0]);
  const wispAlphaEnv = flat ? keys([0, 1], [0.86, 1], [0.92, 0]) : keys([0, 0.15], [0.16, 0.78], [0.74, 0.70], [0.91, 0]);
  const wispHead = keys([0, 0], [0.40, 1], [1, 1]);
  const wispTail = keys([0, 0], [0.32, 0.05], [0.84, 0.96], [1, 1]);

  const makeWisp = (yOff: number, curlSign: number, amp: number) => (s: number, u: number): Vec2 => {
    const travel = (s - 0.5) * 2 * wispSpan * wispDir;
    const sway = calm ? 0 : Math.sin(s * Math.PI * 2 + u * 2.4 * Math.max(0.35, Math.abs(drift))) * amp * curlSign;
    const arch = Math.sin(s * Math.PI) * 0.30 * halfH * Math.min(1.2, emergeMax);
    return [travel, wispYBase + yOff + arch + sway];
  };

  const wispColors1 = fx.recoloured('mistWisps', true) ? (['primary', 'accent'] as const) : (['core', 'accent'] as const);
  fx.ribbon({
    name: 'mistWisps',
    at: 0.20,
    dur: 1.62,
    path: makeWisp(0.16 * halfH, 1, 0.15),
    head: wispHead,
    tail: wispTail,
    width: (u) => wispWidthBase * wispWidthEnv(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: wispColors1,
    alpha: wispAlphaEnv,
    glow: flat ? 0.12 : 0.68,
    segments: 14,
  });
  fx.ribbon({
    name: 'mistWisps',
    at: 0.50,
    dur: 1.48,
    path: makeWisp(-0.08 * halfH, -1, 0.12),
    head: wispHead,
    tail: wispTail,
    width: (u) => wispWidthBase * 0.82 * wispWidthEnv(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['accent', 'primary'],
    alpha: wispAlphaEnv,
    glow: flat ? 0.12 : 0.58,
    segments: 12,
  });

  // ---- 6. Buoyant mist puffs & vapor motes lifting off the emerging hill (`mistMotes`)
  // Real negative gravity so `gravity: 0`, `wind`, and `lift` all act authentically.
  if (fx.p.puffCount > 0) {
    const totalPuffs = Math.max(2, Math.round(fx.p.puffCount * k));
    const puffN = Math.max(1, Math.round(totalPuffs * 0.58));
    const moteN = Math.max(1, totalPuffs - puffN);
    const puffSizeOver = keys([0, 0.35], [0.24, 1], [0.72, 0.85], [1, 0]);
    const puffAlphaOver = pix ? undefined : fade(0.16, 0.40);
    const puffColors = fx.recoloured('mistMotes', true) ? (['primary', 'accent'] as const) : (['accent', 'core'] as const);

    fx.sprites({
      name: 'mistMotes',
      at: 0.18,
      sprite: 'puff',
      count: puffN,
      emit: 1.08,
      life: [0.55, 0.90],
      from: { shape: 'box', w: halfW * 1.50, h: halfH * 0.55, at: [0, wispYBase + 0.16 * halfH] },
      dir: Math.PI * 0.5 - Math.atan2(drift * 0.25, 1),
      spread: 0.68,
      speed: [0.30, 0.68],
      gravity: -0.75,
      drag: 1.45,
      wobble: calm ? undefined : { amp: 0.07, freq: 1.5 },
      size: flat ? [0.14, 0.24] : [0.25, 0.44],
      sizeOver: puffSizeOver,
      alpha: flat ? 1 : 0.72,
      alphaOver: puffAlphaOver,
      color: puffColors,
      glow: flat ? 0.1 : 0.58,
    });

    fx.sprites({
      name: 'mistMotes',
      at: 0.26,
      sprite: 'mote',
      count: moteN,
      emit: 1.04,
      life: [0.52, 0.86],
      from: { shape: 'box', w: halfW * 1.38, h: halfH * 0.72, at: [0, wispYBase + 0.30 * halfH] },
      dir: Math.PI * 0.5 - Math.atan2(drift * 0.32, 1),
      spread: 0.78,
      speed: [0.32, 0.72],
      gravity: -0.88,
      drag: 1.3,
      wobble: calm ? undefined : { amp: 0.06, freq: 2.0 },
      size: [0.07, 0.13],
      sizeOver: keys([0, 0.3], [0.22, 1], [0.74, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.15, 0.38),
      color: ['primary', 'core'],
      glow: flat ? 0.12 : 0.78,
    });
  }

  // ---- Audio
  fx.sound('sweep', { at: 0.04, volume: 0.28, pitch: 0.62 });
  fx.sound('rise', { at: 0.16, volume: 0.36, pitch: 0.78 });
}

export default defineEffect({
  id: 'ambient.blocky-hill-mist',
  title: 'Blocky Hill Emerging from Mist',
  category: 'ambient',
  kind: 'fog',
  objects: ['farBlocks', 'blockyHill'],
  use: 'A stepped blocky voxel hill rising out of billowing valley mist: play it at the base of a landmark reveal, biome entrance or title backdrop.',
  find: {
    en: [
      'blocky hill emerging from mist',
      'blocky hill',
      'voxel hill',
      'stepped hill in mist',
      'terraced hill fog',
      'cubic hill mist',
      'hill rising from fog',
      'block terrain reveal',
      'misty voxel mountain',
      'low poly blocky hill',
    ],
    zh: ['雾中积木山', '方块小山', '体素山丘', '迷雾山丘', '阶梯方块山', '晨雾山坡'],
  },
  events: ['level.start', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  extentMax: 3.6,
  params: {
    hillHeight: {
      default: 3.1,
      min: 1.8,
      max: 4.0,
      about: 'Height of the blocky hill and mist scene in units.',
    },
    hillWidth: {
      default: 4.3,
      min: 2.8,
      max: 5.4,
      about: 'Width of the emerging blocky hill and mist bank in units.',
    },
    blockSteps: {
      default: 6,
      min: 3,
      max: 8,
      about: 'Number of stepped voxel tiers in the hill: 3 for giant chunky blocks, 8 for finer terraces.',
    },
    mistLevel: {
      default: 0.50,
      min: 0.22,
      max: 0.80,
      about: 'How high the mist clouds sit up the flanks of the hill: 0.22 a low floor veil, 0.80 thick high fog.',
    },
    mistDensity: {
      default: 1.0,
      min: 0.4,
      max: 1.65,
      about: 'Billow richness and thickness of the rolling mist clouds and curling wisps.',
    },
    emergeHeight: {
      default: 1.0,
      min: 0.55,
      max: 1.3,
      about: 'How far the stepped hill rises out of the mist floor at its peak.',
    },
    drift: {
      default: 0.8,
      min: -1.5,
      max: 1.5,
      about: 'Speed and direction the mist clouds and wisps drift across the hill; negative drifts left.',
    },
    puffCount: {
      default: 14,
      min: 0,
      max: 28,
      about: 'Number of buoyant mist puffs and vapor motes lifting off the rising terraces; 0 for none.',
    },
  },
  variants: {
    meadowVoxel: {
      about: 'A lush green-capped blocky meadow hill emerging from cool pale morning mist.',
      colors: ['#5b8a47', '#395241', '#95d46c', '#eef7ff'],
      params: { blockSteps: 6, mistLevel: 0.46, mistDensity: 0.9 },
    },
    alpinePeak: {
      about: 'A tall snow-capped blocky crag punching high out of dense rolling mountain fog.',
      colors: ['#6b7e96', '#38485c', '#d8e9fa', '#ffffff'],
      params: { hillHeight: 3.8, blockSteps: 8, emergeHeight: 1.25, mistLevel: 0.62, mistDensity: 1.45, puffCount: 22 },
    },
    basaltMonolith: {
      about: 'A chunky three-tier dark basalt stack rising alone out of drifting amber volcanic haze.',
      colors: ['#5e5469', '#2d2838', '#db8b4f', '#ffe3b0'],
      params: { blockSteps: 3, hillWidth: 3.2, mistLevel: 0.56, drift: -1.1 },
      parts: { farBlocks: { off: true } },
    },
    sunriseMesa: {
      about: 'A wide terraced terracotta mesa emerging slowly through a low golden dawn veil.',
      colors: ['#c96c45', '#7a3e32', '#f2ba5c', '#fff3cf'],
      params: { hillWidth: 5.0, blockSteps: 4, mistLevel: 0.34, mistDensity: 0.75 },
      speed: 0.82,
    },
    phantomShroud: {
      about: 'A compact misty teal knoll barely breaking through thick swirling fog and heavy rising vapor.',
      colors: ['#3c6f78', '#223a4a', '#7fe8d8', '#d9fff9'],
      params: { hillHeight: 2.2, mistLevel: 0.75, mistDensity: 1.55, emergeHeight: 0.72, puffCount: 24 },
      scale: 0.88,
    },
    morningLayers: {
      about: 'Pale apricot mist rises behind a lower bank of blue morning haze.',
      colors: ['#86a8c6', '#b58588', '#ffca92', '#fff8dc'],
      params: { hillWidth: 5, hillHeight: 2.6, mistLevel: 0.63, mistDensity: 1.2, drift: 0.48, puffCount: 19 },
      parts: {
        farBlocks: { off: true },
        blockyHill: { off: true },
        frontMist: { colors: ['#4a79ae', '#455a7d', '#81acd4', '#d0f2ff'], offset: [0, -0.22] },
        mistWisps: { off: true },
      },
      speed: 0.68,
    },
    cliffFog: {
      about: 'Rolling sea fog hides the foot of a steep slate cliff and closes over its ledges.',
      colors: ['#49546b', '#232839', '#95b4bf', '#eefbf9'],
      params: {
        hillWidth: 4.2, hillHeight: 3.8, blockSteps: 7, emergeHeight: 0.84,
        mistLevel: 0.79, mistDensity: 1.6, drift: -1.44, puffCount: 7,
      },
      parts: {
        frontMist: { size: 1.18, offset: [0, 0.18] },
        mistWisps: { size: 0.55 },
      },
      speed: 0.78,
    },
    stoneTowerFog: {
      about: 'Pale fog rises around a pair of stepped stone towers.',
      colors: ['#78797a', '#424148', '#bcbdbf', '#f3f3ee'],
      params: {
        hillWidth: 2.8, hillHeight: 4, blockSteps: 3, emergeHeight: 1.22,
        mistLevel: 0.63, mistDensity: 1.42, drift: 0.45, puffCount: 14,
      },
      parts: {
        blockyHill: { stretch: [0.58, 1], offset: [-0.63, 0] },
        farBlocks: { stretch: [0.62, 0.97], offset: [0.61, 0.07], colors: ['#514e50', '#838589', '#b9bdbf', '#eee7d8'] },
        backMist: { colors: ['#8fa4af', '#647e93', '#9db8c8', '#e5f5ff'], size: 1.35 },
        frontMist: { colors: ['#9db8c5', '#7490a5', '#bad5df', '#edfaff'], size: 1.45, offset: [0, 0.16] },
        mistWisps: { colors: ['#8daab9', '#63809b', '#d6f1ff', '#effaff'] },
        mistMotes: { size: 0.48, colors: ['#99b3bf', '#7c92a1', '#c4d6db', '#e7f5fa'] },
      },
      glow: 0.42,
      speed: 0.72,
    },
    cloudTower: {
      about: 'A stepped glass tower with gilded roof edges rises through a white cloud.',
      colors: ['#4277ab', '#1d2c59', '#ffd070', '#fffbf2'],
      params: {
        hillWidth: 2.8, hillHeight: 4, blockSteps: 4, emergeHeight: 1.18,
        mistLevel: 0.69, mistDensity: 1.38, drift: 0.42, puffCount: 0,
      },
      parts: {
        farBlocks: { off: true },
        mistWisps: { off: true },
        frontMist: { colors: ['#cbd5e4', '#acb2c3', '#f0f4ff', '#ffffff'], size: 1.25, offset: [0, 0.14] },
        backMist: { colors: ['#8591b4', '#6376a3', '#c0e2fa', '#ffffff'] },
      },
    },
    underlitFog: {
      about: 'A low bank of cool fog glows warmly from underneath as golden light rises through its base.',
      colors: ['#ffd275', '#26364a', '#6b849e', '#fff6d6'],
      params: {
        hillWidth: 5.4, hillHeight: 2.65, mistLevel: 0.48, mistDensity: 1.5,
        emergeHeight: 0.55, drift: 0.52, puffCount: 0,
      },
      parts: {
        farBlocks: { off: true },
        blockyHill: { off: true },
        backMist: { colors: ['#4a617a', '#243347', '#6c859e', '#c9b497'], stretch: [1.12, 0.96], offset: [0, -0.14] },
        frontMist: { colors: ['#ffd275', '#c96a22', '#ffa338', '#fff6d6'], stretch: [1.08, 0.76], offset: [0, -0.24] },
        mistWisps: { off: true },
      },
      glow: 1.55,
      speed: 0.72,
    },
    redStoneMist: {
      about: 'Crimson mist and buoyant red vapor rise from stepped grey stone.',
      colors: ['#747780', '#343740', '#a8abb5', '#e6e8ed'],
      params: {
        hillWidth: 4.4, hillHeight: 2.8, blockSteps: 4, emergeHeight: 0.95,
        mistLevel: 0.62, mistDensity: 1.45, drift: 0.35, puffCount: 24,
      },
      parts: {
        backMist: { colors: ['#b8222a', '#590d14', '#e0353b', '#ff8a80'], size: 1.15 },
        frontMist: { colors: ['#cc242b', '#660e16', '#eb3b42', '#ff9994'], size: 1.12, offset: [0, 0.08] },
        mistWisps: { colors: ['#d92b32', '#6e1018', '#ff595e', '#ffb3b0'] },
        mistMotes: { colors: ['#d92930', '#690f17', '#f5494f', '#ffa8a3'] },
      },
      glow: 0.95,
      speed: 0.85,
    },
    seaStoneSteps: {
      about: 'Grey stone steps rise from a low band of turquoise surf.',
      colors: ['#827f78', '#3c4046', '#cac7bb', '#e8f0f2'],
      params: {
        hillWidth: 4.6, hillHeight: 2.8, blockSteps: 6, emergeHeight: 1.12,
        mistLevel: 0.28, mistDensity: 1.6, drift: 1.1, puffCount: 0,
      },
      parts: {
        farBlocks: { off: true },
        backMist: { colors: ['#105b85', '#082e59', '#00749f', '#15c7ce'], stretch: [1.24, 0.36], offset: [0, -0.71] },
        frontMist: { colors: ['#00588b', '#08476d', '#04b9c2', '#c7ffff'], stretch: [1.16, 0.42], offset: [0, -0.66] },
        mistWisps: { colors: ['#a4f8ff', '#2a7da3', '#e4ffff', '#ffffff'], stretch: [1, 0.24], offset: [0, -0.71] },
      },
      glow: 0.35,
      speed: 0.82,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
