import { clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { puffyVinylSticker, waxyBackingSheet } from '../../shapes/ambient-puffy-sticker-peel.ts';

type Param =
  | 'liftHeight'
  | 'waxSheen'
  | 'curlTightness'
  | 'stickerScale'
  | 'peelSpeed'
  | 'puffyDome'
  | 'hangTilt'
  | 'sparkleCount';

function buildStickerPeel(fx: Fx<Param>, calm: boolean): void {
  const { liftHeight, waxSheen, curlTightness, stickerScale, peelSpeed, puffyDome, hangTilt, sparkleCount } = fx.p;
  const soft = fx.look.edge > 0.2;
  const lightBg = fx.look.backdrop === 'light';
  const own = (part: string): boolean => fx.recoloured(part, true);

  const TOTAL_DUR = 1.44;
  const CATCH_U = 0.1;
  const SLIDE_START = 0.26;
  const SLIDE_SPAN = 0.42 / Math.max(0.5, peelSpeed);
  const RELEASE_U = Math.min(0.74, SLIDE_START + SLIDE_SPAN);
  const CATCH_TIME = CATCH_U * TOTAL_DUR;
  const RELEASE_TIME = RELEASE_U * TOTAL_DUR;

  // Backing paper slide progress (0 = intact under sticker, 1 = slid completely away in one smooth strip).
  const slideAt = (u: number): number => {
    const t = clamp01((u - SLIDE_START) / Math.max(0.16, SLIDE_SPAN));
    return ease.inOut(t);
  };

  // Sticker corner curl: lifts sharply at CATCH_U, peaks as the waxy paper slides out, then uncurls cleanly once free.
  const curlAt = (u: number): number => {
    const up = ease.outCubic(clamp01((u - CATCH_U) / 0.18));
    const uncurl = 1 - ease.out(clamp01((u - (RELEASE_U - 0.12)) / 0.24));
    return curlTightness * (calm ? 0.6 : 1) * up * (0.18 + 0.82 * uncurl);
  };

  // Sticker vertical lift: rises a few millimetres at corner catch, then lifts free and hangs loose from the edge.
  const liftAt = (u: number): number => {
    const catchLift = ease.out(clamp01((u - CATCH_U) / 0.18)) * 0.28;
    const freeLift = ease.outCubic(clamp01((u - SLIDE_START) / Math.max(0.18, SLIDE_SPAN * 0.85))) * 0.72;
    const sway = calm || u < RELEASE_U ? 0 : Math.sin((u - RELEASE_U) * 14.0) * 0.06 * Math.exp(-(u - RELEASE_U) * 4.5);
    return (catchLift + freeLift + sway) * liftHeight;
  };

  // Clean geometric enter/exit so toon and pixel leave zero ghost and zero end dots.
  const stickerOpen = (u: number): number => {
    const enter = ease.out(clamp01(u / 0.06));
    const exit = 1 - ease.inCubic(clamp01((u - 0.8) / 0.14));
    return enter * exit;
  };

  const backingOpen = (u: number): number => {
    const enter = ease.out(clamp01(u / 0.05));
    const gone = 1 - ease.inCubic(clamp01((u - (RELEASE_U - 0.08)) / 0.14));
    return enter * gone;
  };

  const quad = 1.38 * stickerScale;

  // 1. Waxy backing sheet beneath the sticker, sliding smoothly away to the left in one clean strip.
  const backDur = Math.min(TOTAL_DUR, RELEASE_TIME + 0.22);
  fx.shape(waxyBackingSheet, {
    name: 'waxBacking',
    at: 0,
    dur: backDur,
    pos: (u) => {
      const fullU = (u * backDur) / TOTAL_DUR;
      const sl = slideAt(fullU);
      return [-sl * 1.25 * stickerScale, -0.05 * stickerScale - sl * 0.14 * stickerScale];
    },
    size: [quad * 1.18, quad * 1.06],
    rot: (u) => {
      const fullU = (u * backDur) / TOTAL_DUR;
      return -slideAt(fullU) * 0.14;
    },
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: keys([0, 0.2], [0.05, 1], [0.82, 1], [0.96, 0]),
    glow: soft && !lightBg ? clamp01(0.14 + waxSheen * 0.14) : 0,
    p: {
      scale: (u) => {
        const fullU = (u * backDur) / TOTAL_DUR;
        return backingOpen(fullU);
      },
      sheen: waxSheen,
      slide: (u) => {
        const fullU = (u * backDur) / TOTAL_DUR;
        return slideAt(fullU);
      },
      curl: (u) => {
        const fullU = (u * backDur) / TOTAL_DUR;
        return curlAt(fullU);
      },
    },
  });

  // 2. Glossy puffy vinyl sticker: corner catches and curls inward, then lifts free and hangs loose from the edge.
  fx.shape(puffyVinylSticker, {
    name: 'puffySticker',
    at: 0,
    dur: TOTAL_DUR,
    pos: (u) => {
      const l = liftAt(u);
      const driftX = ease.outCubic(clamp01((u - SLIDE_START) / Math.max(0.18, SLIDE_SPAN))) * 0.3 * stickerScale;
      return [driftX, l];
    },
    size: [quad, quad],
    rot: (u) => {
      const baseTilt = ease.outCubic(clamp01((u - CATCH_U) / Math.max(0.24, RELEASE_U - CATCH_U))) * hangTilt;
      const pend = calm || u < RELEASE_U ? 0 : Math.sin((u - RELEASE_U) * 16.0) * hangTilt * 0.3 * Math.exp(-(u - RELEASE_U) * 3.8);
      return baseTilt + pend;
    },
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: keys([0, 0.2], [0.05, 1], [0.85, 1], [0.96, 0]),
    glow: soft && !lightBg ? clamp01(0.16 + puffyDome * 0.15) : 0,
    p: {
      scale: stickerOpen,
      curl: curlAt,
      dome: puffyDome,
      lift: (u) => clamp01(liftAt(u) / Math.max(0.2, liftHeight)),
    },
  });

  // 3. Luminous peel-seam crease ribbon tracking the diagonal release fold as the waxy backing slides free.
  const seamDur = Math.max(0.28, (RELEASE_U - CATCH_U) * TOTAL_DUR + 0.04);
  const seamW = (0.075 + 0.048 * Math.min(1.4, waxSheen)) * stickerScale * (soft ? 1.0 : 1.15);
  fx.ribbon({
    name: 'peelCrease',
    at: CATCH_TIME,
    dur: seamDur,
    path: (s, u) => {
      // Sweeps along -peelN (-0.707, +0.707) from bottom-right corner toward top-left as the backing pulls away.
      const alongN = lerp(0.36, -0.32, ease.inOut(u)) * stickerScale;
      const diagT = (s - 0.5) * 0.86 * stickerScale;
      const liftY = liftAt(CATCH_U + u * (RELEASE_U - CATCH_U)) * 0.55;
      return [alongN * 0.7071 + diagT * 0.7071, -alongN * 0.7071 + diagT * 0.7071 + liftY];
    },
    head: (u) => ease.out(clamp01(u / 0.38)),
    tail: (u) => ease.inOut(clamp01((u - 0.56) / 0.4)),
    width: keys([0, seamW * 0.45], [0.24, seamW], [0.76, seamW * 0.75], [0.96, 0]),
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
    color: ['accent', 'primary', 'secondary', 'accent'],
    alpha: fall(0.82),
    glow: soft && !lightBg ? 0.68 : 0,
    segments: 20,
  });

  // 4. Tactile corner-catch ring when the fingernail catches the corner + crisp vinyl release shimmer ring.
  const catchPos: [number, number] = [0.4 * stickerScale, -0.38 * stickerScale];
  fx.shape(ring, {
    name: 'peelSheen',
    at: CATCH_TIME,
    dur: 0.25,
    pos: catchPos,
    size: (0.44 + 0.18 * curlTightness) * stickerScale,
    color: 'accent',
    color2: 'primary',
    alpha: fall(0.38),
    glow: soft && !lightBg ? 0.7 : 0,
    p: {
      radius: (u) => lerp(0.18, 0.84, ease.outCubic(u)),
      width: (u) => lerp(0.2, 0.02, ease.out(u)),
      bloom: soft ? 0.55 : 0,
    },
  });

  fx.shape(ring, {
    name: 'peelSheen',
    at: Math.max(CATCH_TIME + 0.14, RELEASE_TIME - 0.14),
    dur: calm ? 0.26 : 0.22,
    pos: [0.18 * stickerScale, liftHeight * 0.75],
    size: (0.96 + 0.24 * waxSheen) * stickerScale,
    color: 'accent',
    color2: 'secondary',
    alpha: fall(0.36),
    glow: soft && !lightBg ? 0.62 : 0,
    p: {
      radius: (u) => lerp(0.34, 0.88, ease.outCubic(u)),
      width: (u) => lerp(0.14, 0.02, ease.out(u)),
      bloom: soft ? 0.5 : 0,
    },
  });

  fx.light({
    name: 'peelSheen',
    at: CATCH_TIME,
    dur: 0.78,
    pos: [0.12 * stickerScale, liftHeight * 0.5],
    color: 'accent',
    radius: 2.1 * stickerScale,
    intensity: keys([0, 0.45 * fx.intensity], [0.45, (0.75 + 0.35 * waxSheen) * fx.intensity], [1, 0]),
  });

  // 5. Fine waxy paper dust specks & static-cling vinyl sparkles lifting along the peel seam, settling with real gravity.
  if (sparkleCount >= 1) {
    const total = Math.max(4, Math.round(sparkleCount * (calm ? 0.45 : 1) * fx.intensity));
    const catchN = Math.max(2, Math.round(total * 0.5));
    const freeN = Math.max(2, total - catchN);
    const sz = (0.095 + 0.035 * stickerScale) * (soft ? 1.25 : 1.08);

    fx.sprites({
      name: 'staticGlints',
      sprite: 'flare',
      at: CATCH_TIME + 0.03,
      emit: 0.16,
      count: catchN,
      life: [0.34, 0.54],
      from: { shape: 'line', from: [0.48 * stickerScale, -0.4 * stickerScale], to: [-0.22 * stickerScale, 0.22 * stickerScale] },
      dir: Math.PI * 0.35,
      spread: 1.45,
      speed: calm ? [0.4, 0.85] : [0.85, 1.9],
      gravity: calm ? 2.0 : 4.2,
      drag: 1.75,
      size: [sz * 0.82, sz * 1.45],
      sizeOver: keys([0, 0.3], [0.22, 1], [0.72, 0.78], [1, 0]),
      rot: [0, 6.28],
      spin: [-3, 3],
      color: own('staticGlints') ? ['primary', 'accent'] : ['accent', 'primary', 'secondary'],
      alpha: 0.98,
      alphaOver: fade(0.1, 0.42),
      glow: soft && !lightBg ? 0.68 : 0,
    });

    const maxLife = Math.min(0.46, Math.max(0.22, TOTAL_DUR - RELEASE_TIME - 0.14));
    fx.sprites({
      name: 'staticGlints',
      sprite: 'mote',
      at: RELEASE_TIME,
      emit: 0.06,
      count: freeN,
      life: [maxLife * 0.55, maxLife],
      from: { shape: 'ring', r: 0.52 * stickerScale, at: [0.22 * stickerScale, liftHeight * 0.8] },
      dir: Math.PI * 0.5,
      spread: Math.PI * 1.5,
      speed: calm ? [0.35, 0.8] : [0.75, 1.7],
      gravity: calm ? 2.0 : 4.2,
      drag: 1.7,
      size: [sz * 0.78, sz * 1.32],
      sizeOver: fall(0.5),
      color: own('staticGlints') ? ['secondary', 'primary'] : ['secondary', 'accent', 'primary'],
      alpha: 0.96,
      alphaOver: fall(0.5),
      glow: soft && !lightBg ? 0.48 : 0,
    });
  }

  fx.sound('pop', { at: CATCH_TIME, pitch: 1.5, volume: 0.32 });
  fx.sound('sweep', { at: CATCH_TIME + 0.06, pitch: 1.35, volume: 0.36 });
  fx.sound('sparkle', { at: RELEASE_TIME, pitch: 1.2, volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.puffy-sticker-peel',
  title: 'Puffy sticker peel',
  category: 'ambient',
  kind: 'peel',
  objects: ['waxBacking', 'puffySticker'],
  use: 'A puffy vinyl sticker catches at its corner on a glossy waxy backing sheet, then the paper slides away in one smooth strip leaving the vinyl hanging loose.',
  find: {
    en: ['puffy sticker', 'sticker peel', 'waxy backing', 'corner lift', 'vinyl decal', 'retro sticker', 'peel off'],
    zh: ['立体贴纸揭起', '蜡纸背衬滑离', '贴纸卷角', '复古贴纸'],
  },
  events: ['pickup.item', 'ui.select'],
  timing: 'once',
  duration: 1.55,
  extent: 2.55,
  extentMax: 4.15,
  elemental: false,
  params: {
    liftHeight: {
      default: 0.48,
      min: 0.15,
      max: 1.05,
      about: 'How high the puffy vinyl sticker lifts free above the waxy backing sheet once peeled.',
    },
    waxSheen: {
      default: 1.0,
      min: 0.2,
      max: 1.85,
      about: 'Strength and brilliance of the diagonal lamp sheen sweeping across the glossy waxy backing paper.',
    },
    curlTightness: {
      default: 0.75,
      min: 0.2,
      max: 1.4,
      about: 'How tightly the caught corner of the sticker curls back before the backing strip slides free.',
    },
    stickerScale: {
      default: 1.0,
      min: 0.65,
      max: 1.42,
      about: 'Overall size of the puffy vinyl star sticker and its waxy release backing sheet.',
    },
    peelSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'How briskly the waxy backing sheet slides away in one smooth strip from under the vinyl.',
    },
    puffyDome: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'Plumpness and glossy bevel shine of the raised puffy vinyl dome.',
    },
    hangTilt: {
      default: 0.22,
      min: 0.04,
      max: 0.48,
      about: 'How far the freed puffy vinyl sticker tilts and sways while hanging loose from the edge, in radians.',
    },
    sparkleCount: {
      default: 16,
      min: 0,
      max: 34,
      about: 'Number of fine waxy dust specks and static-cling glints released along the peel seam; 0 for none.',
    },
  },
  variants: {
    bubblegumPop: {
      about: 'A plump 1980s bubblegum-pink puffy star sticker lifting off cream wax paper with lively glints.',
      colors: ['#ff7eb6', '#6b2259', '#fff07c'],
      params: { puffyDome: 1.5, curlTightness: 1.15, sparkleCount: 28, liftHeight: 0.78 },
    },
    foilStar: {
      about: 'A shiny holographic cyan-and-gold sticker with bright waxy sheen and brisk backing release.',
      colors: ['#4ce0ff', '#1f3b73', '#ffe66d'],
      speed: 1.2,
      params: { waxSheen: 1.75, puffyDome: 1.4, peelSpeed: 1.45, sparkleCount: 26 },
    },
    matteAlbum: {
      about: 'A calm sage-and-cream album sticker peeling slowly with gentle curl and no static glints.',
      colors: ['#9cd6a4', '#385c45', '#f5f0c4'],
      speed: 0.78,
      params: { waxSheen: 0.35, curlTightness: 0.35, peelSpeed: 0.68 },
      parts: { staticGlints: { off: true } },
    },
    retroCoral: {
      about: 'An oversized coral-orange vinyl badge peeling free with a jaunty loose tilt and no seam ribbon.',
      colors: ['#ff7854', '#69251c', '#63f2d6'],
      params: { stickerScale: 1.25, hangTilt: 0.4, liftHeight: 0.85 },
      parts: { peelCrease: { off: true } },
    },
    cornerFlatten: {
      about: 'A matte cream paper sticker with a red star whose corner curls upward and then flattens back down without a backing sheet.',
      colors: ['#f6eed8', '#a8845c', '#d94a38'],
      glow: 0,
      params: {
        liftHeight: 0.15,
        hangTilt: 0.04,
        puffyDome: 0.35,
        curlTightness: 1.1,
        peelSpeed: 1.75,
        waxSheen: 0.2,
        stickerScale: 1.12,
        sparkleCount: 0,
      },
      parts: {
        waxBacking: { off: true },
        peelCrease: { off: true },
        peelSheen: { off: true },
        staticGlints: { off: true },
      },
    },
    cornerLightLeak: {
      about: 'A parchment paper sheet whose corner lifts and curls back as a warm golden light leak and fine amber motes spill from the crease.',
      colors: ['#f2e4c6', '#e6a345', '#ffcf5c'],
      intensity: 1.4,
      glow: 2.0,
      speed: 0.85,
      params: {
        liftHeight: 0.15,
        hangTilt: 0.04,
        puffyDome: 0.35,
        curlTightness: 1.4,
        peelSpeed: 0.55,
        waxSheen: 1.85,
        stickerScale: 1.2,
        sparkleCount: 10,
      },
      parts: {
        waxBacking: { off: true },
        puffySticker: { colors: ['#f2e4c8', '#e6a648', '#f0e2c5'] },
        peelCrease: { colors: ['#ffa62b', '#ff6e14', '#ffefaa'], blend: 'add', size: 1.45, brightness: 1.25 },
        peelSheen: { off: true },
        staticGlints: { colors: ['#ffbe3d', '#ff7b14', '#ffefab'], blend: 'add', size: 0.72 },
      },
    },
    paperTagWarp: {
      about: 'A matte kraft paper tag peeling upward with strong corner curl and warped edge lift.',
      colors: ['#e6d2ad', '#856643', '#c7a474'],
      glow: 0,
      speed: 0.85,
      params: {
        liftHeight: 0.52,
        hangTilt: 0.34,
        puffyDome: 0.35,
        curlTightness: 1.4,
        peelSpeed: 0.72,
        waxSheen: 0.2,
        stickerScale: 1.05,
        sparkleCount: 0,
      },
      parts: {
        waxBacking: { off: true },
        peelCrease: { off: true },
        peelSheen: { off: true },
        staticGlints: { off: true },
      },
    },
  },
  source: 'puffy-sticker-peel/waxy-backing-corner-lift',
  build(fx) {
    buildStickerPeel(fx, false);
  },
  reduced(fx) {
    buildStickerPeel(fx, true);
  },
});
