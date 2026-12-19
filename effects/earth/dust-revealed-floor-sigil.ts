import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { powderSigilFilm, timberFloorPlanks } from '../../shapes/earth-dust-revealed-floor-sigil.ts';

type Params =
  | 'dustFineness'
  | 'settleSpeed'
  | 'driftAngle'
  | 'floorRadius'
  | 'sigilGlow'
  | 'rakeSweep'
  | 'dustCount'
  | 'hazeCount';

const DURATION = 2.0;
const DOWN = -Math.PI / 2;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const fineness = fx.p.dustFineness;
  const settleSpeed = fx.p.settleSpeed;
  const driftAngle = fx.p.driftAngle;
  const R = fx.p.floorRadius;
  const sigilGlow = fx.p.sigilGlow;
  const rakeSweep = fx.p.rakeSweep;
  const dustCount = fx.p.dustCount;
  const hazeCount = fx.p.hazeCount;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Floorboard medallion dimensions in ground space.
  const floorQuadW = R / 0.76;
  const floorQuadH = (R * 0.92) / 0.72;

  // Timeline:
  // 0 .. 0.14            : bare aged timber floorboards appear
  // 0.06 .. settleEnd    : pewter dust sifts downward through the air and settles into the seams, uncovering the floor sigil
  // rakeStart .. rakeEnd : low raking lamp beam skims diagonally across the dusted grain, igniting the revealed sigil
  // holdEnd .. vanishAt  : contracts cleanly to 0 before the last frame (zero pop at 12 fps pixel)
  const vanishAt = DURATION - 0.14;
  const holdEnd = vanishAt - 0.22;
  const dustStart = 0.06;
  const settleDur = Math.min(1.16, Math.max(0.42, 0.96 / settleSpeed));
  const settleEnd = Math.min(holdEnd - 0.18, dustStart + settleDur);
  const rakeStart = dustStart + settleDur * 0.36;
  const rakeEnd = Math.min(holdEnd, settleEnd + 0.42);

  const bodyScale = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.14) return ease.outCubic(t / 0.14);
    if (t <= holdEnd) return 1;
    if (t >= vanishAt) return 0;
    return 1 - ease.in((t - holdEnd) / Math.max(0.06, vanishAt - holdEnd));
  };

  const settleCurve = (u: number): number => {
    const t = u * DURATION;
    if (t <= dustStart + 0.08) return 0;
    const p = clamp01((t - (dustStart + 0.08)) / Math.max(0.12, settleEnd - dustStart));
    return calm ? ease.smooth(p) : ease.outCubic(p);
  };

  // ---- 1. Bare worn timber floorboards (`floorBoards`)
  fx.shape(timberFloorPlanks, {
    name: 'floorBoards',
    space: 'ground',
    dur: DURATION,
    size: [
      (u) => (bodyScale(u) <= 0.01 ? 0 : floorQuadW),
      (u) => (bodyScale(u) <= 0.01 ? 0 : floorQuadH),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.22 : 0.08,
    p: {
      scale: bodyScale,
      grain: 0.7 + 0.55 * sigilGlow,
    },
  });

  // ---- 2. Settling pewter powder film & revealed geometric floor sigil (`dustFilm`)
  fx.shape(powderSigilFilm, {
    name: 'dustFilm',
    space: 'ground',
    dur: DURATION,
    size: [
      (u) => (bodyScale(u) <= 0.01 ? 0 : floorQuadW),
      (u) => (bodyScale(u) <= 0.01 ? 0 : floorQuadH),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    // Powder covers the wood even in luminous styles; additive film washes out the cuts.
    glow: soft ? 0.1 : 0.2,
    p: {
      settle: settleCurve,
      fineness,
      sigilGlow,
      rake: (u) => {
        if (calm) return 0.1;
        const t = u * DURATION;
        const p = clamp01((t - rakeStart) / Math.max(0.16, rakeEnd - rakeStart));
        return -1.15 + 2.3 * ease.inOut(p);
      },
      rakeStrength: (u) => {
        if (rakeSweep <= 0.01) return 0;
        const t = u * DURATION;
        if (t < rakeStart || t >= vanishAt) return 0;
        if (calm) return rakeSweep * 0.35 * Math.sin(clamp01((t - rakeStart) / Math.max(0.16, holdEnd - rakeStart)) * Math.PI);
        const fIn = clamp01((t - rakeStart) / 0.14);
        const fOut = clamp01((rakeEnd - t) / 0.18);
        return rakeSweep * fIn * fOut;
      },
      scale: bodyScale,
    },
  });

  // ---- 3. Unspooling sigil-ring dust trace arcs (`sigilArcs`): emitted contiguously so they batch into 1 draw item.
  const arcW = (flat ? 0.082 : 0.072) * (0.72 + 0.28 * Math.min(sigilGlow, 1.5));
  const arcStart = dustStart + 0.16;
  const arcDur = Math.max(0.36, holdEnd - arcStart + 0.12);
  for (let side = 0; side < 2; side += 1) {
    const baseAngle = side * Math.PI + driftAngle * 0.5;
    fx.ribbon({
      name: 'sigilArcs',
      space: 'ground',
      at: arcStart,
      dur: arcDur,
      path: (s, u) => {
        const t = arcStart + u * arcDur;
        const sc = bodyScale(t / DURATION);
        const rx = floorQuadW * 0.56 * sc;
        const ry = floorQuadH * 0.56 * sc;
        const a = baseAngle + (s - 0.5) * 1.95 + (calm ? 0 : u * 0.55);
        return [Math.cos(a) * rx, Math.sin(a) * ry];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.28)),
      tail: (u) => ease.in(clamp01((u - 0.72) / 0.26)),
      width: keys([0, 0], [0.14, arcW], [0.74, arcW * 0.88], [0.9, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI) ** 0.65,
      color: ['accent', 'core', 'primary'],
      alpha: keys([0, 1], [0.8, 1], [0.94, 0], [1, 0]),
      glow: soft ? 0.86 : 0.24,
      segments: 16,
    });
  }

  // ---- 4. Falling sifted pewter powder grains (`siftedDust`)
  // Real downward gravity + sideways driftAngle so `gravity: 0`, `wind`, and `floor` affect them naturally.
  const fallDir = DOWN + driftAngle;
  const grainScale = 1.28 - 0.42 * clamp01((fineness - 0.35) / 1.45);
  const shiftX = -Math.sin(driftAngle) * R * 0.55;

  if (dustCount > 0) {
    const dustSizeOver = pix
      ? keys([0, 0.4], [0.18, 1], [0.76, 0.8], [1, 0])
      : keys([0, 0.35], [0.2, 1], [0.78, 0.65], [1, 0]);
    const dustAlphaOver = pix ? undefined : fade(0.1, 0.32);

    fx.sprites({
      name: 'siftedDust',
      at: dustStart,
      sprite: 'mote',
      count: Math.max(4, Math.round(dustCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.28, settleDur * 0.72),
      life: [0.42, 0.66],
      from: { shape: 'box', w: R * 1.45, h: 0.38, at: [shiftX, R * 0.84] },
      dir: fallDir,
      spread: 0.42,
      speed: [0.35, 0.82],
      gravity: 1.85,
      drag: 1.35,
      wobble: { amp: 0.06, freq: 1.5 },
      size: [0.054 * grainScale, 0.098 * grainScale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.84 : 0.24,
    });
  }

  // ---- 5. Drifting slow powder haze cloud (`dustHaze`)
  if (hazeCount > 0) {
    const hazeSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.74, 0.76], [1, 0])
      : keys([0, 0.3], [0.24, 1], [0.78, 0.68], [1, 0]);
    const hazeAlphaOver = pix ? undefined : fade(0.14, 0.36);

    fx.sprites({
      name: 'dustHaze',
      at: dustStart + 0.02,
      sprite: 'smoke',
      count: Math.max(4, Math.round(hazeCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.26, settleDur * 0.65),
      life: [0.44, 0.68],
      from: { shape: 'box', w: R * 1.35, h: 0.4, at: [shiftX * 0.8, R * 0.56] },
      dir: fallDir,
      spread: 0.55,
      speed: [0.22, 0.54],
      gravity: 0.95,
      drag: 1.8,
      wobble: { amp: 0.08, freq: 1.2 },
      size: [0.16 * grainScale, 0.28 * grainScale],
      sizeOver: hazeSizeOver,
      alphaOver: hazeAlphaOver,
      color: ['primary', 'secondary', 'accent'],
      glow: soft ? 0.44 : 0.12,
    });
  }

  // ---- 6. Raking lamp & revealed sigil glow (`light`)
  fx.light({
    name: 'light',
    dur: DURATION,
    color: 'accent',
    intensity: (u) => bodyScale(u) * (0.28 + 0.72 * settleCurve(u)) * Math.min(1.5, 0.5 + 0.5 * sigilGlow),
    radius: R * 2.2 + 1,
  });

  // ---- Audio & camera feel: soft sifting hush + crystalline sigil-reveal chime
  fx.sound('whoosh', { at: dustStart, volume: 0.3, pitch: 0.72 });
  fx.sound('sparkle', { at: settleEnd, volume: 0.42, pitch: 1.15 });
  fx.feel({ at: settleEnd, shake: 0.02, zoom: 0.014 });
}

export default defineEffect({
  id: 'earth.dust-revealed-floor-sigil',
  title: 'Dust Revealed Floor Sigil',
  category: 'earth',
  kind: 'creep',
  objects: ['floorBoards'],
  source: 'dust-revealed-floor-sigil/pewter-dust-sifted-floor',
  use: 'Fine powder sifts down over worn timber floorboards and settles into an even pale film, catching every plank seam as a raking lamp beam reveals a hidden geometric floor sigil.',
  find: {
    en: [
      'floor sigil',
      'dust reveal',
      'pewter powder',
      'hidden rune',
      'floorboards',
      'sifted dust',
      'curse reveal',
      'lamp rake',
    ],
    zh: ['尘显地纹', '粉尘显形', '地板符印', '隐秘法阵', '筛粉显咒', '木板符文'],
  },
  events: ['spell.cast', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  // At max floorRadius 2.3 and driftAngle +/-0.75, floorboard quad spans +/-3.03 horizontally and sifted dust stays inside +/-3.85.
  extentMax: 3.95,
  elemental: true,
  params: {
    dustFineness: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Fineness of the sifted powder: lower scatters coarse speckled grit, higher settles a silky pale film.',
    },
    settleSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How quickly the shaken dust falls through the air and settles into the floorboards to uncover the sigil.',
    },
    driftAngle: {
      default: 0.28,
      min: -0.75,
      max: 0.75,
      about: 'Sideways draught angle tilting the falling powder stream across the boards, in radians.',
    },
    floorRadius: {
      default: 1.6,
      min: 1.0,
      max: 2.3,
      about: 'Half-width of the dusted timber floorboard patch and revealed geometric sigil, in units.',
    },
    sigilGlow: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Luminance and clarity of the hidden floor sigil grooves and seam lines lit up in the settled dust.',
    },
    rakeSweep: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Brightness of the low raking lamp beam skimming diagonally across the dusted boards; 0 for none.',
    },
    dustCount: {
      default: 26,
      min: 0,
      max: 54,
      about: 'Falling powder grains shaken from above onto the bare floorboards; 0 for none.',
    },
    hazeCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Soft lingering powder haze puffs drifting downward over the planks; 0 for none.',
    },
  },
  variants: {
    pewterSift: {
      about: 'A quiet attic inspection: silky silver-pewter dust sifting slowly onto dark walnut planks, uncovering a pale icy sigil.',
      colors: ['#b8d4e8', '#33292a', '#e8f7ff'],
      speed: 0.82,
      params: { dustFineness: 1.65, settleSpeed: 0.72, sigilGlow: 1.25, dustCount: 38 },
    },
    ochreLantern: {
      about: 'A warm oak hall lamp rake: golden ochre powder drifting wide through bold amber light across wide timber planks.',
      colors: ['#f2c26b', '#4d3024', '#fff0a6'],
      params: { floorRadius: 2.1, driftAngle: 0.58, rakeSweep: 1.65, hazeCount: 24 },
    },
    curseWake: {
      about: 'A sudden hidden-curse flare: fast fine ash settling over wide boards to ignite blazing magenta-and-gold sigil grooves.',
      colors: ['#ff5ca8', '#291c3d', '#ffe078'],
      speed: 1.28,
      params: { settleSpeed: 1.65, sigilGlow: 1.75, rakeSweep: 1.5, floorRadius: 2.0 },
    },
    chalkTrace: {
      about: 'A crisp chalk-on-slate reveal: coarse bright grit falling straight down onto compact boards with no lingering dust haze.',
      colors: ['#dfe8f5', '#2a3242', '#7de2ff'],
      params: { dustFineness: 0.42, driftAngle: 0, floorRadius: 1.25, dustCount: 40 },
      parts: { dustHaze: { off: true } },
    },
    cellarDraft: {
      about: 'A slanted cold cellar draught: steep sideways-blowing frost dust revealing an eerie jade-tinted floor sigil.',
      colors: ['#4be8b8', '#1b2f3d', '#caff8a'],
      params: { driftAngle: -0.68, floorRadius: 1.85, sigilGlow: 1.4, dustCount: 36, hazeCount: 22 },
    },
    goldFloorHaze: {
      about: 'A low haze of gold dust drifts across dark wooden floorboards as bright grains settle.',
      colors: ['#ffd653', '#e2a335', '#fff094'],
      speed: 0.78,
      density: 1.55,
      glow: 0.7,
      params: { dustFineness: 0.7, settleSpeed: 0.75, driftAngle: 0.12, floorRadius: 1.8, dustCount: 50, hazeCount: 32 },
      parts: {
        floorBoards: { colors: ['#926138', '#302024', '#d3a057'] },
        dustFilm: { off: true },
        sigilArcs: { off: true },
        dustHaze: { size: 2.65, stretch: [1.12, 1.06], offset: [0, -0.88], speed: 0.68, brightness: 0.72 },
        siftedDust: { size: 1.05, offset: [0, -1.2], speed: 0.8 },
      },
    },
    charcoalRune: {
      about: 'A dark rune appears in a smudge of charcoal rubbed across warm wooden floorboards.',
      colors: ['#34251e', '#614436', '#120e10'],
      glow: 0,
      params: { dustFineness: 0.55, settleSpeed: 1.55, floorRadius: 2, sigilGlow: 1.25, rakeSweep: 0, dustCount: 18, hazeCount: 16 },
      parts: {
        floorBoards: { colors: ['#ffc17c', '#e7a261', '#ffd494'], brightness: 1.08 },
        dustFilm: { brightness: 0.08 },
        dustHaze: { size: 1.9, stretch: [1.45, 0.8], offset: [0, -0.95] },
        siftedDust: { size: 0.75, offset: [0, -1.45], brightness: 0.25 },
        sigilArcs: { off: true },
        light: { off: true },
      },
    },
    sweetPowderHaze: {
      about: 'A drifting veil of sweet powdered sugar: soft pastel cream-and-rose powder haze and fine sparkling grains falling gently through the air.',
      colors: ['#ffe0ec', '#f8cfb4', '#fff4d6'],
      speed: 0.88,
      intensity: 1.45,
      density: 1.55,
      glow: 0.68,
      params: {
        dustFineness: 0.42,
        settleSpeed: 0.56,
        driftAngle: 0.14,
        floorRadius: 1.9,
        sigilGlow: 0.5,
        rakeSweep: 0,
        dustCount: 54,
        hazeCount: 32,
      },
      parts: {
        floorBoards: { off: true },
        dustFilm: { off: true },
        sigilArcs: { off: true },
        dustHaze: { size: 2.1, stretch: [1.15, 1.35], offset: [0, -0.48], speed: 0.82, brightness: 0.8 },
        siftedDust: { size: 0.95, stretch: [1.0, 1.25], offset: [0, -0.45], speed: 0.84 },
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
