import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { linenHemBand, linenSheet, woodenPegRow } from '../../shapes/ambient-clean-linen-line-flutter.ts';

type Params =
  | 'lineSag'
  | 'pegGrip'
  | 'clothWeight'
  | 'sheetWidth'
  | 'sheetDrop'
  | 'breezeStrength'
  | 'dripRate'
  | 'mistRate';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
/** 2 s period is an exact integer frame count in both 12 fps pixel (24) and 15 fps toon (30). */
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.55;

function snapClose(curve: (e: number) => number, flat: boolean, cut = 0.24): (e: number) => number {
  return (e: number): number => {
    const v = curve(e);
    return flat && v < cut ? 0 : v;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const sag = fx.p.lineSag;
  const grip = fx.p.pegGrip;
  const weight = fx.p.clothWeight;
  const sheetW = fx.p.sheetWidth;
  const sheetDrop = fx.p.sheetDrop;
  const breeze = fx.p.breezeStrength;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();
  const breathe = pulse(1);

  // Unified clothesline geometry in effect units so the cotton cord, full hanging sheet, and three wooden pegs stay locked.
  const lineY = 0.74;
  const lineSpan = sheetW + 0.54;
  // Sheet quad leaves clean halo room around its [-0.74, 0.74] x [-0.64, 0.62] SDF body.
  const sheetQuadW = sheetW / 0.74;
  const sheetQuadH = sheetDrop / 1.24;
  const sheetCenterY = lineY - 0.62 * sheetQuadH;

  // Peg row quad shares the exact same width as sheetQuadW so pegs at x = ±0.55 sit right at sheet xn = ±0.74!
  const pegQuadW = sheetQuadW;
  const pegQuadH = 0.46 + 0.15 * grip;
  const pegCenterY = lineY - 0.18 * pegQuadH;

  // Sag in world units at the centre of the sheet (ratio of sheetW / lineSpan squared maps full cord sag to sheet sag).
  const widthRatio = sheetW / lineSpan;
  const sagRatio = widthRatio * widthRatio;
  // As the sun warms the line over the opening and each breath, the line visibly draws tighter and holds the cloth flat.
  const openSag = (u: number): number => sag * (1.45 - 0.35 * ease.outCubic(u));
  const holdSag = (u: number): number => sag * (calm ? 0.78 : 0.44 + 0.66 * (1 - breathe(u)));
  const sheetSagFromCord = (cordSag: number): number => (cordSag * sagRatio) / Math.max(sheetQuadH, 0.2);
  const pegSagFromCord = (cordSag: number): number => (cordSag * sagRatio) / Math.max(pegQuadH, 0.2);

  // Sequenced solid closings: pegs & cord clear cleanly before the sheet finishes shrinking so nothing floats or dots!
  const closeSheet = {
    size: snapClose(keys([0, 1], [0.12, 1.02], [0.54, 0]), flat, 0.26),
  };
  const closePegs = {
    size: snapClose(keys([0, 1], [0.06, 1.02], [0.28, 0]), flat, 0.3),
  };
  const closeLine = {
    size: snapClose(keys([0, 1], [0.34, 0]), flat, 0.45),
    alpha: keys([0, 1], [0.32, 1], [0.38, 0]),
  };
  const closeBreeze = {
    size: keys([0, 1], [0.32, 0]),
    alpha: keys([0, 1], [0.28, 1], [0.36, 0]),
  };
  const shrinkParticle = { size: keys([0, 1], [0.3, 0]) };
  const growOpen = (u: number): number => 0.45 + 0.55 * ease.outBack(u);
  const handoffAlpha = (u: number): number => (u < 1 ? 1 : 0);

  // ---- 1. Taut braided cotton clothesline drawing tighter as the sun warms it
  const linePoint = (s: number, cordSag: number, scaleX: number): Vec2 => {
    const x = (-lineSpan + 2 * lineSpan * s) * scaleX;
    const dip = cordSag * 4 * s * (1 - s);
    return [x, lineY - dip];
  };
  const cordWidth = flat ? 0.088 : 0.072;
  fx.ribbon({
    name: 'cottonLine',
    loop: false,
    dur: OPEN,
    path: (s, u) => linePoint(s, openSag(u), growOpen(u)),
    width: (u) => cordWidth * growOpen(u),
    taper: () => 1,
    color: ['accent', 'secondary', 'accent'],
    alpha: handoffAlpha,
    glow: 0.4,
    segments: 32,
    close: closeLine,
  });
  fx.ribbon({
    name: 'cottonLine',
    at: OPEN,
    path: (s, u) => linePoint(s, holdSag(u), 1),
    width: cordWidth,
    taper: () => 1,
    color: ['accent', 'secondary', 'accent'],
    alpha: 1,
    glow: 0.4,
    segments: 32,
    close: closeLine,
  });

  // ---- 2. Hanging damp linen sheet pinned flat along the taut cotton line
  fx.shape(linenSheet, {
    name: 'linenSheet',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, lineY - 0.62 * sheetQuadH * growOpen(u)],
    size: [(u) => sheetQuadW * growOpen(u), (u) => sheetQuadH * growOpen(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.35,
    alpha: handoffAlpha,
    p: {
      sag: (u) => sheetSagFromCord(openSag(u)),
      grip,
      weight,
      breeze: ramp(breeze * 0.4, breeze, ease.outCubic),
      sun: ramp(0.2, 0.35, ease.outCubic),
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeSheet,
  });
  fx.shape(linenSheet, {
    name: 'linenSheet',
    at: OPEN,
    pos: [0, sheetCenterY],
    size: [sheetQuadW, sheetQuadH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.35,
    p: {
      sag: (u) => sheetSagFromCord(holdSag(u)),
      grip,
      weight,
      breeze,
      sun: (u) => (calm ? 0.65 : 0.35 + 0.65 * breathe(u)),
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeSheet,
  });
  // Woven decorative linen hem ticking stripes sharing the sheet's part, timing, and flutter.
  fx.shape(linenHemBand, {
    name: 'linenSheet',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, lineY - 0.62 * sheetQuadH * growOpen(u)],
    size: [(u) => sheetQuadW * growOpen(u), (u) => sheetQuadH * growOpen(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.35,
    alpha: handoffAlpha,
    p: {
      sag: (u) => sheetSagFromCord(openSag(u)),
      grip,
      weight,
      breeze: ramp(breeze * 0.4, breeze, ease.outCubic),
      sun: ramp(0.2, 0.35, ease.outCubic),
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeSheet,
  });
  fx.shape(linenHemBand, {
    name: 'linenSheet',
    at: OPEN,
    pos: [0, sheetCenterY],
    size: [sheetQuadW, sheetQuadH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.35,
    p: {
      sag: (u) => sheetSagFromCord(holdSag(u)),
      grip,
      weight,
      breeze,
      sun: (u) => (calm ? 0.65 : 0.35 + 0.65 * breathe(u)),
      phase,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: closeSheet,
  });

  // ---- 3. Three wooden pegs holding the damp sheet evenly in a taut row
  fx.shape(woodenPegRow, {
    name: 'woodenPegs',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, lineY - 0.18 * pegQuadH * growOpen(u)],
    size: [(u) => pegQuadW * growOpen(u), (u) => pegQuadH * growOpen(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.45,
    alpha: handoffAlpha,
    p: {
      sag: (u) => pegSagFromCord(openSag(u)),
      grip,
      solid: flat ? 1 : 0,
    },
    close: closePegs,
  });
  fx.shape(woodenPegRow, {
    name: 'woodenPegs',
    at: OPEN,
    pos: [0, pegCenterY],
    size: [pegQuadW, pegQuadH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.45,
    p: {
      sag: (u) => pegSagFromCord(holdSag(u)),
      grip,
      solid: flat ? 1 : 0,
    },
    close: closePegs,
  });

  // ---- 4. Sunlit breeze ribbons gliding gently across the drying linen + warm sunlight
  const breezeW = (0.048 + 0.04 * breeze) * (flat ? 1.15 : 1);
  for (let i = 0; i < 2; i += 1) {
    const yOff = lineY - sheetDrop * (0.34 + 0.36 * i);
    const delayU = i * 0.48;
    const sweepHead = (u: number): number => {
      const t = (u + delayU) % 1;
      return ease.out(Math.min(1, t / 0.72));
    };
    const sweepTail = (u: number): number => {
      const t = (u + delayU) % 1;
      return t < 0.18 ? 0 : ease.in(Math.min(1, (t - 0.18) / 0.72));
    };
    const sweepW = (u: number): number => {
      const t = (u + delayU) % 1;
      const w = breezeW * keys([0, 0], [0.16, 1], [0.7, 0.85], [0.9, 0])(t);
      return flat && w < 0.038 ? 0 : w;
    };
    fx.ribbon({
      name: 'sunBreeze',
      at: OPEN,
      path: (s, u): Vec2 => {
        const x = -sheetW * 1.05 + 2.1 * sheetW * s;
        const amp = calm ? 0.03 : 0.075 * breeze;
        const y = yOff + amp * Math.sin(s * Math.PI * 2.5 - (calm ? 0 : u * Math.PI * 2) + i * 1.4 + phase * 6.28);
        return [x, y];
      },
      head: sweepHead,
      tail: sweepTail,
      width: sweepW,
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'core', 'accent'],
      alpha: flat ? 0.92 : 0.72,
      glow: 0.8,
      segments: 28,
      close: closeBreeze,
    });
  }
  fx.light({
    name: 'sunBreeze',
    at: 0,
    pos: [0, lineY - sheetDrop * 0.35],
    color: 'primary',
    intensity: (u) => (0.45 + 0.25 * breeze) * (calm ? 1 : 0.86 + 0.24 * breathe(u)),
    radius: sheetW * 2.1 + 1.2,
    close: { alpha: keys([0, 1], [0.46, 0]) },
  });

  // ---- 5. Damp water droplets falling under real downward gravity from the lower hem of the sheet
  const hemY = lineY - sheetDrop - sag * sagRatio * 0.45;
  fx.sprites({
    name: 'waterDrops',
    sprite: 'spark',
    rate: fx.p.dripRate * k,
    life: [0.3, 0.5],
    from: { shape: 'line', from: [-sheetW * 0.88, hemY + 0.05], to: [sheetW * 0.88, hemY + 0.05] },
    dir: DOWN,
    spread: 0.22,
    speed: [0.15, 0.4],
    gravity: 3.2 * (0.7 + 0.3 * weight),
    drag: 0.4,
    size: [0.042, 0.068],
    aspect: [1.6, 2.5],
    sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.5], [0.18, 1], [0.8, 0.85], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.1, 0.3),
    color: ['core', 'secondary', 'primary'],
    glow: 0.75,
    close: shrinkParticle,
  });

  // ---- 6. Warm sunlit drying mist motes lifting buoyantly off the warming linen sheet
  fx.sprites({
    name: 'sunMotes',
    sprite: 'mote',
    rate: fx.p.mistRate * k,
    life: [0.5, 1],
    from: { shape: 'box', w: sheetW * 1.75, h: sheetDrop * 0.72, at: [0, lineY - sheetDrop * 0.45] },
    dir: UP,
    spread: 0.65,
    speed: [0.12, 0.3],
    gravity: -(0.85 + 0.45 * breeze),
    drag: 1.25,
    size: [0.05, 0.088],
    sizeOver: pix ? keys([0, 0.3], [0.22, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.3], [0.22, 1], [0.76, 0.8], [1, 0.18]),
    alphaOver: pix ? undefined : fade(0.16, 0.36),
    wobble: calm ? undefined : { amp: 0.08, freq: 1.3 },
    color: ['core', 'accent', 'primary'],
    glow: 0.95,
    close: shrinkParticle,
  });

  // ---- Sound and gentle breeze feel
  fx.sound('whoosh', { volume: 0.38, pitch: 1.05 });
  fx.sound('rain', { at: 0.15, loop: true, volume: 0.18, pitch: 1.25 });
  fx.sound('sweep', { when: 'stop', volume: 0.32, pitch: 0.9 });
  if (!calm) {
    fx.feel({ shake: 0.02, zoom: 0.008 });
    fx.feel({ when: 'stop', shake: 0.015 });
  }
}

export default defineEffect({
  id: 'ambient.clean-linen-line-flutter',
  title: 'Clean Linen Line Flutter',
  category: 'ambient',
  kind: 'strips',
  objects: ['cottonLine', 'linenSheet', 'woodenPegs'],
  source: 'clean-linen-line-flutter/linen-line-peg-tension',
  use: 'A damp linen sheet hangs from a cotton clothesline on three wooden pegs, drawing taut in the warm sun while gentle breezes ripple the cloth.',
  find: {
    en: ['linen line', 'clothesline', 'laundry sheet', 'wooden pegs', 'washing line', 'fluttering sheet', 'drying cloth', 'sunlit linen'],
    zh: ['晾衣绳', '亚麻床单', '木衣夹', '微风晾晒', '白布飘动'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.2,
  extentMax: 3.35,
  center: [0, 0.02],
  elemental: true,
  params: {
    lineSag: {
      default: 0.26,
      min: 0.04,
      max: 0.55,
      about: 'How deeply the cotton clothesline sags under the damp sheet before drawing taut.',
    },
    pegGrip: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Size and clamping pinch depth of the three wooden pegs holding the linen flat.',
    },
    clothWeight: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'Heaviness of the damp linen sheet: 0.4 flutters high and airy, 1.8 hangs heavy and still.',
    },
    sheetWidth: {
      default: 1.35,
      min: 0.85,
      max: 1.95,
      about: 'Half-width of the hanging linen sheet along the cotton line, in units.',
    },
    sheetDrop: {
      default: 1.4,
      min: 0.85,
      max: 1.9,
      about: 'How far down the damp sheet hangs beneath the clothesline, in units.',
    },
    breezeStrength: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Strength of the warm breeze rippling the cloth and sweeping sunlit air ribbons across it.',
    },
    dripRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Damp water droplets falling per second from the lower hem of the sheet; 0 for none.',
    },
    mistRate: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Warm sunlit drying motes lifting per second off the linen as the sun warms it; 0 for none.',
    },
  },
  variants: {
    drippingRope: {
      about: 'Bright beads of water fall from a rain-soaked rope that bows under their weight.',
      colors: ['#409dc4', '#7ecde3', '#cc9156', '#e7fcff'],
      params: { sheetDrop: 0.85, lineSag: 0.1, clothWeight: 1.65, dripRate: 21, mistRate: 0 },
      parts: {
        cottonLine: { offset: [0, -0.73], size: 1.8, colors: ['#a3764c', '#905f43', '#dcab70'] },
        waterDrops: { size: 1.4, offset: [0, 0.025] },
        woodenPegs: { off: true },
        linenSheet: { off: true },
        sunBreeze: { off: true },
        sunMotes: { off: true },
      },
    },
    gustingRope: {
      about: 'A taut flax rope shivers as quick streaks of wind pass over it.',
      colors: ['#7db9cf', '#b5723c', '#d59951', '#e8faff'],
      speed: 1.4,
      params: { lineSag: 0.19, sheetDrop: 1.15, sheetWidth: 1.55, breezeStrength: 1.65, mistRate: 0, dripRate: 0 },
      parts: {
        cottonLine: { offset: [0, -0.64], speed: 3, size: 1.3 },
        sunBreeze: { offset: [0, -0.15], speed: 1.35, colors: ['#4788a3', '#82cae4', '#82cae4', '#edffff'] },
        woodenPegs: { off: true },
        linenSheet: { off: true },
        waterDrops: { off: true },
        sunMotes: { off: true },
      },
    },
    morningSun: {
      about: 'Crisp sunlit ivory linen drying taut on a warm hemp cord with honey-oak pegs and sparkling mist.',
      colors: ['#f5efe0', '#8fa8bd', '#c97d3b', '#ffffff'],
      params: { lineSag: 0.14, clothWeight: 0.75, breezeStrength: 1.25, mistRate: 20, dripRate: 6 },
    },
    heavyWash: {
      about: 'A freshly wrung, rain-heavy blue sheet pulling the line into a deep sag with steady hem drips.',
      colors: ['#7db4e0', '#385d82', '#d9984a', '#e8f6ff'],
      params: { lineSag: 0.48, clothWeight: 1.65, pegGrip: 1.35, dripRate: 22, mistRate: 4 },
      intensity: 1.15,
    },
    gardenGust: {
      about: 'A wide terracotta-tinted cloth whipping lively in a brisk garden breeze with bright air ribbons.',
      colors: ['#e88b6b', '#8c4438', '#42b883', '#fff2d6'],
      params: { sheetWidth: 1.7, clothWeight: 0.5, breezeStrength: 1.75, mistRate: 22 },
      pitch: 1.15,
    },
    dryCalm: {
      about: 'A compact, already-dry sheet pinned flat and taut with no falling water drips or rising mist.',
      params: { lineSag: 0.08, sheetWidth: 1, sheetDrop: 1.05, dripRate: 0, mistRate: 0, breezeStrength: 0.45 },
      parts: { waterDrops: { off: true }, sunMotes: { off: true } },
      volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
