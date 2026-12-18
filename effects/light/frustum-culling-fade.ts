import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { frustumWindowEdge, lanternHaloBand, paperLanternRow } from '../../shapes/light-frustum-culling-fade.ts';

type Params =
  | 'edgeSoftness'
  | 'lanternGlow'
  | 'fadeWidth'
  | 'lanternCount'
  | 'cameraSlide'
  | 'rowSpan'
  | 'motes';

/** 2 s period is an exact whole number of drawings in both 12 fps (24) and 15 fps (30) stepped themes. */
const PERIOD = 2;
const RELEASE = 0.6;
const ATTACK = 0.08;

function compose(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light' ? 1 : 0;
  const k = Math.sqrt(fx.intensity);

  const count = Math.max(3, Math.min(7, Math.round(fx.p.lanternCount)));
  const spanHalf = fx.p.rowSpan * k;
  const slotW = (spanHalf * 2) / count;
  const lanternHalfW = Math.max(0.15 * k, Math.min(slotW * 0.37, 0.29 * k));
  const glowAmt = fx.p.lanternGlow;
  const fadeW = fx.p.fadeWidth * k;
  const softness = fx.p.edgeSoftness;
  const slideAmp = fx.p.cameraSlide * k * (calm ? 0.35 : 1);

  // Left frustum window border sits on the left side of the row so lanterns naturally slide into & out of its fade band.
  const edgeX = -spanHalf * 0.84;
  const frameHalfH = 0.98 * k;

  // Camera slide: driven live by handle.set('slide', -1..1) when supplied; otherwise a smooth cosine pan
  // so lanterns visibly glide deep into the left frustum fade band and back out each 2 s cycle.
  const slideAt = (u: number): number => {
    const live = fx.input('slide', -999);
    const base = live > -900 ? Math.max(-1.4, Math.min(1.4, live)) : -0.28 + 0.74 * Math.cos(u * TAU);
    return base * slideAmp * 0.72;
  };

  // Clean shrink-out curves finishing by 0.48 of the 0.6 s release (4.29 s) so flat & pixel themes end spotless.
  const closeSize = (e: number): number => {
    if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
    return 1.04 * Math.max(0, 1 - ease.in(clamp01((e - 0.12) / 0.36)));
  };
  const closeAlpha = keys([0, 1], [0.46, 0]);
  const flatCutAlpha = keys([0, 1], [0.48, 1], [0.50, 0]);
  const closeBand = flat ? { size: closeSize } : { size: closeSize, alpha: closeAlpha };

  // Tight, accurate quad bounds so soft halos never clip borders while keeping reach compact for in-bounds / param-reach.
  const maxRightSlide = 0.48 * slideAmp;
  const rowQuadH = (1.32 + 0.24 * glowAmt) * k;
  const haloQuadW = spanHalf + maxRightSlide + (0.44 + 0.18 * glowAmt) * k;
  const haloQuadH = rowQuadH;

  const edgeFarX = Math.max(Math.abs(edgeX), Math.abs(edgeX + fadeW));
  const edgeQuadW = edgeFarX + (0.45 + 0.10 * softness) * k;
  const edgeQuadH = frameHalfH + (0.38 + 0.10 * softness) * k;

  const lanternQuadW = spanHalf + maxRightSlide + (0.36 + 0.14 * glowAmt) * k;
  const lanternQuadH = rowQuadH;

  // 1. Seamless overlapping lantern glow pools softening to nothing across the left frustum fade band.
  fx.shape(lanternHaloBand, {
    name: 'lanternGlow',
    size: [haloQuadW, haloQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.86,
    close: closeBand,
    p: {
      count,
      slot: slotW / haloQuadH,
      lW: lanternHalfW / haloQuadH,
      spanHalf: spanHalf / haloQuadH,
      edgeX: edgeX / haloQuadH,
      fadeW: fadeW / haloQuadH,
      softness,
      glowAmt,
      slide: (u) => slideAt(u) / haloQuadH,
      phase: (u) => (calm ? 0.15 : u),
    },
  });

  // 2. Graceful catenary suspension cord spanning the row of lanterns.
  const cordW = (flat ? 0.062 : 0.048) * k;
  fx.ribbon({
    name: 'cord',
    segments: 24,
    path: (s, u) => {
      const lx = lerp(-spanHalf, spanHalf, s);
      const nx = lx / Math.max(spanHalf, 1e-4);
      const sag = (0.36 - 0.16 * (1 - nx * nx)) * lanternQuadH;
      const sx = lx + slideAt(u);
      // Clip the cord cleanly at the left frustum edge so it seems to continue behind the window border.
      return [Math.max(edgeX, sx), sag];
    },
    head: 1,
    tail: 0,
    width: cordW,
    taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI),
    color: ['secondary', 'accent', 'secondary'],
    alpha: flat ? 1 : 0.9,
    glow: flat ? 0 : 0.28,
    close: { size: closeSize, alpha: flat ? flatCutAlpha : closeAlpha },
  });

  // 3. Row of ribbed hanging paper lanterns dimming and softening across the left edge band.
  fx.shape(paperLanternRow, {
    name: 'lanterns',
    size: [lanternQuadW, lanternQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.55,
    close: closeBand,
    p: {
      count,
      slot: slotW / lanternQuadH,
      lW: lanternHalfW / lanternQuadH,
      spanHalf: spanHalf / lanternQuadH,
      edgeX: edgeX / lanternQuadH,
      fadeW: fadeW / lanternQuadH,
      softness,
      glowAmt,
      slide: (u) => slideAt(u) / lanternQuadH,
      phase: (u) => (calm ? 0.15 : u),
      sway: calm ? 0 : 1,
      lightBg,
    },
  });

  // 4. Left frustum window border & frosted fade veil sitting over the edge so lanterns slip behind the pane.
  fx.shape(frustumWindowEdge, {
    name: 'frameEdge',
    size: [edgeQuadW, edgeQuadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.45,
    close: closeBand,
    p: {
      edgeX: edgeX / edgeQuadH,
      fadeW: fadeW / edgeQuadH,
      halfH: frameHalfH / edgeQuadH,
      softness,
      glowAmt,
      slide: (u) => slideAt(u) / edgeQuadH,
    },
  });

  // 5. Buoyant warm candle motes rising gently from the lit lanterns inside the view (real negative gravity).
  // Max life 1.0 divides PERIOD (2.0) cleanly so the continuous stream loops seamlessly.
  const moteRate = fx.p.motes * fx.intensity * (calm ? 0.5 : 1);
  if (moteRate > 0) {
    const hot: Role = lightBg > 0.5 ? 'accent' : 'core';
    const moteSize = pixel ? [0.068 * k, 0.10 * k] as const : [0.06 * k, 0.11 * k] as const;
    const emitLeft = Math.min(spanHalf * 0.7, edgeX + fadeW * 0.42);
    const emitRight = spanHalf * 0.92;

    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.5, 1],
      from: { shape: 'line', from: [emitLeft, 0.05 * k], to: [emitRight, 0.05 * k] },
      dir: Math.PI / 2,
      spread: calm ? 0.4 : 0.85,
      speed: calm ? [0.25 * k, 0.55 * k] : [0.35 * k, 0.85 * k],
      gravity: -1.5,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.14, freq: 2.2 },
      size: moteSize,
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.74, 0.55], [0.741, 0]) : bump(0.32),
      color: [hot, 'accent', 'primary'],
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.38),
      glow: flat ? 0.1 : 0.95,
      close: { size: keys([0, 1], [0.30, 0]) },
    });

    // Brief extinguishing wisp when stopped (finishes well before release ends).
    fx.sprites({
      name: 'motes',
      when: 'stop',
      at: 0,
      count: Math.max(4, Math.round(fx.p.motes * 0.45 * fx.intensity)),
      sprite: 'mote',
      life: [0.16, 0.30],
      from: { shape: 'line', from: [emitLeft, 0.05 * k], to: [emitRight, 0.05 * k] },
      dir: Math.PI / 2,
      spread: 1.05,
      speed: [0.6 * k, 1.35 * k],
      gravity: -1.8,
      drag: 2.2,
      size: moteSize,
      sizeOver: flat ? keys([0, 0.5], [0.25, 1], [0.72, 0.5], [0.721, 0]) : bump(0.25),
      color: [hot, 'accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.4),
      glow: flat ? 0.1 : 0.9,
    });
  }

  // Host light tracking the collective lantern glow.
  fx.light({
    name: 'lanternGlow',
    color: 'primary',
    intensity: (u) => (0.75 + 0.55 * glowAmt) * (0.86 + 0.14 * Math.cos(u * TAU)),
    radius: spanHalf * 1.45,
    close: { alpha: closeAlpha },
  });

  // Soft atmospheric hum while active and gentle wind-out puff on stop.
  fx.sound('sparkle', { loop: true, volume: 0.22, pitch: 0.72 });
  fx.sound('whoosh', { when: 'stop', at: 0, volume: 0.38, pitch: 0.85 });
}

export default defineEffect({
  id: 'light.frustum-culling-fade',
  title: 'Frustum culling fade',
  category: 'light',
  kind: 'lamprow',
  objects: ['lanterns', 'cord'],
  use: 'A hanging row of paper lanterns dims and softens across a left frame-edge fade band as the camera slides. Play for viewport culling feedback, window-edge lighting or atmospheric border fades; drive pan live with handle.set("slide", n).',
  find: {
    en: ['frustum culling', 'edge fade', 'paper lanterns', 'frame border', 'viewport fade', 'window glow', 'camera slide', 'lantern row'],
    zh: ['视锥剔除', '边缘淡出', '纸灯笼', '画框边界', '窗口光晕', '镜头滑动'],
  },
  events: ['ambient.fireflies', 'weather.fog'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.8,
  extentMax: 4.1,
  elemental: true,
  source: 'frustum-culling-fade/frustum-lantern-edge-fade',
  params: {
    edgeSoftness: { default: 1, min: 0.2, max: 2.2, about: 'How gently lantern light softens across the frame border: 0.2 a crisp cutoff, 2.2 a broad misty veil.' },
    lanternGlow: { default: 1, min: 0.25, max: 2.2, about: 'Brightness and reach of the warm glow radiating from each paper lantern.' },
    fadeWidth: { default: 1.3, min: 0.45, max: 2.4, about: 'Width of the left-edge frustum fade band in units where lanterns dim to nothing.' },
    lanternCount: { default: 5, min: 3, max: 7, about: 'How many paper lanterns hang along the cord. Rounded to a whole number.' },
    cameraSlide: { default: 0.8, min: 0.2, max: 1.4, about: 'How far the camera slides the lantern row into the left fade band each cycle; drive live with handle.set("slide", n).' },
    rowSpan: { default: 1.85, min: 1.2, max: 2.4, about: 'Half-width of the hanging lantern row in units.' },
    motes: { default: 14, min: 0, max: 32, about: 'Warm candle motes drifting up from the lit lanterns per second; 0 for none.' },
  },
  variants: {
    festivalWarm: {
      about: 'Golden-crimson night market lanterns with a lush wide glow and abundant rising embers.',
      colors: ['#ff9e2c', '#9e1c40', '#ffe885'],
      params: { lanternGlow: 1.75, lanternCount: 6, motes: 26, edgeSoftness: 1.4 },
    },
    frostWindow: {
      about: 'Pale icy blue lanterns dimming steeply behind a sharp frosted window edge.',
      colors: ['#7ce8ff', '#2554a8', '#e6fbff'],
      params: { edgeSoftness: 0.35, fadeWidth: 0.9, lanternGlow: 0.85, motes: 8 },
    },
    deepMist: {
      about: 'A broad dreamy violet-mint frustum veil swallowing wide-sliding lanterns across a soft mist band.',
      colors: ['#5ef2c8', '#5b3cc4', '#ff7ae5'],
      params: { fadeWidth: 2.2, edgeSoftness: 2, cameraSlide: 1.3, lanternGlow: 1.45 },
    },
    morningFog: {
      about: 'Warm paper lanterns hang from a sagging cord and soften into pale blue morning fog.',
      colors: ['#ffcd97', '#91afbe', '#fff2db'],
      speed: 0.45,
      params: { edgeSoftness: 2.2, fadeWidth: 2.4, lanternGlow: 1.25, cameraSlide: 0.32, rowSpan: 1.65, motes: 0 },
      parts: {
        frameEdge: { off: true },
        lanternGlow: { size: 1.08, colors: ['#a1c8da', '#7896ac', '#dcecf1'] },
        cord: { colors: ['#6d8998', '#718995', '#8ba1ae'] },
      },
    },
    minimalEdge: {
      about: 'Three quiet lanterns sliding calmly past a clean edge with no drifting motes.',
      scale: 0.85,
      params: { lanternCount: 3, rowSpan: 1.35, motes: 0, cameraSlide: 0.55 },
      parts: { motes: { off: true } },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
