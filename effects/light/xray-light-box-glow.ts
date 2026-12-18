import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { xrayBoxFrame, xrayOpalPanel, xrayOuterHalo } from '../../shapes/light-xray-light-box-glow.ts';

type Params =
  | 'wakeSpeed'
  | 'edgeWidth'
  | 'sheetTint'
  | 'panelWidth'
  | 'panelHeight'
  | 'haloSpread'
  | 'moteCount'
  | 'glintCount';

const DURATION = 2.0;

/** Shared builder for full and reduced-motion versions (`calm` removes starter pulse/shake while keeping the calm wake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const pw = fx.p.panelWidth;
  const ph = fx.p.panelHeight;
  const wakeSpd = fx.p.wakeSpeed;
  const edgeW = fx.p.edgeWidth;
  const tint = fx.p.sheetTint;
  const haloSp = fx.p.haloSpread;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Frame and inner opal sheet half-dimensions in world units.
  const boxHalfW = pw * 0.92;
  const boxHalfH = ph * 0.92;
  const bezel = 0.11;
  // Inner opening coordinates matching xrayBoxFrame (`w: 0.78, h: 0.74, bezel: 0.11`).
  const innerW = boxHalfW * (0.78 - bezel);
  const innerH = boxHalfH * (0.74 - bezel);

  // Outer wall-spill halo quad scales with haloSpread.
  const haloMul = 0.98 + 0.30 * haloSp;
  const haloSize: readonly [number, number] = [boxHalfW * haloMul, boxHalfH * haloMul];

  // Clean open/close envelopes ending by 1.74 s (u = 0.87) so 1.81 s and 1.99 s exit completely spotless.
  const panelOpen = keys([0, 0.18], [0.09, 1], [0.76, 1], [0.87, 0]);
  const shapeSizeEnv = keys([0, 1], [0.85, 1], [0.90, 0]);
  const shapeAlphaEnv = keys([0, 1], [0.86, 1], [0.90, 0]);

  // Optical wake curve: smooth S-curve across 0.05..1.38 s so the four-edge seep and inward centre fill
  // read clearly across multiple frames before settling into an even white sheet.
  const wakeCurve = (u: number): number => {
    const t = u * DURATION;
    const raw = Math.min(1, (t / 1.38) * wakeSpd);
    const smooth = ease.smooth(raw);
    if (calm) return smooth;
    const ballast = t > 0.08 && t < 0.24 ? -0.09 * Math.sin(((t - 0.08) / 0.16) * Math.PI * 2) : 0;
    return Math.max(0, Math.min(1, smooth + ballast));
  };

  // ---- 1. Outer diffused wall halo spilling past the four frame edges (`haloSpill`)
  fx.shape(xrayOuterHalo, {
    name: 'haloSpill',
    dur: DURATION,
    size: [
      (u) => haloSize[0] * shapeSizeEnv(u),
      (u) => haloSize[1] * shapeSizeEnv(u),
    ],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.15 : 0.9,
    p: {
      boxW: Math.min(0.74, (0.78 * boxHalfW) / haloSize[0]),
      boxH: Math.min(0.74, (0.74 * boxHalfH) / haloSize[1]),
      wake: wakeCurve,
      open: panelOpen,
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'haloSpill',
    at: 0.04,
    dur: 1.78,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.35 + 0.85 * wakeCurve(u)) * keys([0, 0.2], [0.15, 1], [0.82, 1], [1, 0])(u) * fx.intensity,
    radius: (pw + ph) * 1.15,
  });

  // ---- 2. The opal viewing panel waking from its four edges inward to an even white (`opalSheet`)
  fx.shape(xrayOpalPanel, {
    name: 'opalSheet',
    dur: DURATION,
    size: [
      (u) => boxHalfW * shapeSizeEnv(u),
      (u) => boxHalfH * shapeSizeEnv(u),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.15 : 0.78,
    p: {
      w: 0.78 - bezel + 0.015,
      h: 0.74 - bezel + 0.015,
      wake: wakeCurve,
      edgeW: Math.min(0.58, 0.12 + 0.18 * edgeW),
      tint,
      open: panelOpen,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Four inner-frame glowing light-seep tubes tracing the perimeter first (`edgeSeep`)
  const tubeW = (flat ? 0.075 : 0.105) * edgeW * Math.sqrt((pw + ph) * 0.5);
  const tubeWidthEnv = (u: number): number => {
    const wake = wakeCurve(u);
    const out = keys([0, 0.15], [0.12, 1], [0.74, 1], [0.87, 0], [1, 0])(u);
    return tubeW * (0.45 + 0.65 * Math.min(1, wake * 1.5)) * out;
  };
  const tubeAlphaEnv = keys([0, 1], [0.86, 1], [0.91, 0]);
  const tubeHead = keys([0, 0], [Math.max(0.14, 0.30 / wakeSpd), 1], [1, 1]);

  const insetX = innerW - 0.025;
  const insetY = innerH - 0.025;
  const rails: readonly { a: Vec2; b: Vec2; color: readonly Role[] }[] = [
    { a: [-insetX, insetY], b: [insetX, insetY], color: ['accent', 'core', 'accent'] },
    { a: [insetX, -insetY], b: [-insetX, -insetY], color: ['accent', 'core', 'accent'] },
    { a: [-insetX, -insetY], b: [-insetX, insetY], color: ['secondary', 'core', 'secondary'] },
    { a: [insetX, insetY], b: [insetX, -insetY], color: ['secondary', 'core', 'secondary'] },
  ];
  for (const rail of rails) {
    fx.ribbon({
      name: 'edgeSeep',
      at: 0.03,
      dur: 1.84,
      path: (s) => [rail.a[0] + (rail.b[0] - rail.a[0]) * s, rail.a[1] + (rail.b[1] - rail.a[1]) * s],
      head: tubeHead,
      tail: 0,
      width: tubeWidthEnv,
      taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
      color: rail.color,
      alpha: tubeAlphaEnv,
      glow: flat ? 0.15 : 0.95,
      segments: 10,
    });
  }

  // ---- 4. Bevelled metal light-box frame housing with top spring clips & power dot (`frameHousing`)
  fx.shape(xrayBoxFrame, {
    name: 'frameHousing',
    dur: DURATION,
    size: [
      (u) => boxHalfW * shapeSizeEnv(u),
      (u) => boxHalfH * shapeSizeEnv(u),
    ],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.1 : 0.35,
    p: {
      w: 0.78,
      h: 0.74,
      bezel,
      wake: wakeCurve,
      open: panelOpen,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Quiet floating room dust motes drifting across the front of the lit sheet (`roomMotes`)
  if (fx.p.moteCount > 0) {
    const moteSizeOver = keys([0, 0.25], [0.22, 1], [0.76, 0.85], [1, 0]);
    const moteAlphaOver = pix ? undefined : fade(0.18, 0.32);

    // Buoyant dust motes drifting gently upward in the viewing lamp's warmth (real negative gravity!).
    fx.sprites({
      name: 'roomMotes',
      at: 0.14,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.moteCount * 0.55 * k)),
      emit: 0.45,
      life: [0.65, 1.05],
      from: { shape: 'box', w: innerW * 1.75, h: innerH * 1.65 },
      dir: Math.PI * 0.5,
      spread: 1.4,
      speed: [0.08, 0.24],
      gravity: -0.75,
      drag: 1.2,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.2 },
      size: [0.034, 0.058],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['core', 'primary'],
      glow: flat ? 0.15 : 0.95,
    });
    fx.sprites({
      name: 'roomMotes',
      at: 0.22,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.moteCount * 0.45 * k)),
      emit: 0.45,
      life: [0.60, 0.98],
      from: { shape: 'box', w: innerW * 1.75, h: innerH * 1.65 },
      dir: Math.PI * 0.5,
      spread: 1.4,
      speed: [0.08, 0.22],
      gravity: -0.75,
      drag: 1.2,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.1 },
      size: [0.034, 0.058],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['core', 'accent'],
      glow: flat ? 0.15 : 0.95,
    });
  }

  // ---- 6. Corner & clip specular glints as the four edges brighten (`edgeGlints`)
  if (fx.p.glintCount > 0) {
    // Crisp star glints catching along the upper clip rail & lower rim (real downward settling gravity!).
    fx.sprites({
      name: 'edgeGlints',
      at: 0.14,
      sprite: 'flare',
      count: Math.max(2, Math.round(fx.p.glintCount * 0.6 * k)),
      emit: 0.38,
      life: [0.45, 0.78],
      from: { shape: 'line', from: [-innerW * 0.90, innerH * 0.98], to: [innerW * 0.90, innerH * 0.98] },
      dir: -Math.PI * 0.5,
      spread: 1.4,
      speed: [0.06, 0.20],
      gravity: 0.95,
      drag: 2.0,
      size: [0.075, 0.13],
      sizeOver: bump(0.35),
      alphaOver: pix ? undefined : bump(0.35),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'accent'],
      glow: flat ? 0.15 : 1,
    });
    fx.sprites({
      name: 'edgeGlints',
      at: 0.22,
      sprite: 'flare',
      count: Math.max(2, Math.round(fx.p.glintCount * 0.4 * k)),
      emit: 0.34,
      life: [0.38, 0.68],
      from: { shape: 'line', from: [-innerW * 0.90, -innerH * 0.98], to: [innerW * 0.90, -innerH * 0.98] },
      dir: -Math.PI * 0.5,
      spread: 1.4,
      speed: [0.06, 0.18],
      gravity: 1.05,
      drag: 2.2,
      size: [0.068, 0.12],
      sizeOver: bump(0.35),
      alphaOver: pix ? undefined : bump(0.35),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'primary'],
      glow: flat ? 0.15 : 1,
    });
  }

  // ---- Audio & subtle tactile click feel
  fx.sound('pop', { at: 0.02, pitch: 1.25, volume: 0.4 });
  fx.sound('charge', { at: 0.06, pitch: 1.1, volume: 0.35 });
  fx.sound('sparkle', { at: Math.min(1.1, 0.48 / wakeSpd + 0.18), pitch: 1.3, volume: 0.3 });
  if (!calm) {
    fx.feel({ at: 0.03, shake: 0.02, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'light.xray-light-box-glow',
  title: 'X-Ray Light Box Glow',
  category: 'light',
  kind: 'rim',
  objects: ['frameHousing', 'opalSheet'],
  source: 'xray-light-box-glow/opal-panel-edge-wake',
  use: 'A backlit opal viewing box wakes along its four inner edges before filling smoothly to an even luminous sheet; play when powering on a viewing screen, scanner, or inspection panel.',
  find: {
    en: [
      'xray light box',
      'opal panel',
      'lightbox',
      'backlit sheet',
      'edge glow',
      'viewing panel',
      'lamp wake',
      'clinic viewer',
      'diffuser glow',
    ],
    zh: ['X光灯箱', '乳白灯板', '背光面板', '边缘点亮', '观片灯箱', '柔光唤醒'],
  },
  events: ['ui.ready', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  extentMax: 3.0,
  elemental: true,
  params: {
    wakeSpeed: {
      default: 1.0,
      min: 0.45,
      max: 2.0,
      about: 'How quickly light seeps inward from the four edges to fill the opal centre evenly.',
    },
    edgeWidth: {
      default: 1.0,
      min: 0.4,
      max: 2.0,
      about: 'Width of the luminous edge-seep band running along all four inner sides of the frame.',
    },
    sheetTint: {
      default: 0.55,
      min: 0.05,
      max: 1.0,
      about: 'Opal tint depth of the viewing sheet: low values fill toward crisp pale white, high values carry deeper coloured opal warmth.',
    },
    panelWidth: {
      default: 1.35,
      min: 0.85,
      max: 1.85,
      about: 'Width of the backlit viewing panel in units.',
    },
    panelHeight: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Height of the backlit viewing panel in units.',
    },
    haloSpread: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'How far the diffused wall halo spills past the four edges of the light box.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Quiet dust motes drifting across the front of the lit sheet; 0 for none.',
    },
    glintCount: {
      default: 8,
      min: 0,
      max: 20,
      about: 'Specular glints catching on the clips and corners as the four edges wake; 0 for none.',
    },
  },
  variants: {
    clinicalCold: {
      about: 'A brisk, crisp cool-white clinical viewing box with narrow edge tubes and minimal dust.',
      colors: ['#bfe8ff', '#4b6885', '#68d4ff'],
      params: { wakeSpeed: 1.75, edgeWidth: 0.65, sheetTint: 0.12, haloSpread: 0.75, moteCount: 4 },
      pitch: 1.15,
    },
    warmStudio: {
      about: 'A broad ivory-gold drafting light table with rich warm opal tint, wide edge bloom and studio dust.',
      colors: ['#ffe4a8', '#8c6b4a', '#ffb85c'],
      params: { wakeSpeed: 0.75, edgeWidth: 1.55, sheetTint: 0.92, panelWidth: 1.65, haloSpread: 1.45, moteCount: 22 },
      glow: 1.15,
    },
    darkroomSafe: {
      about: 'A deep amber-crimson darkroom inspection box with wide glowing borders and a slow, unhurried fill.',
      colors: ['#ff5e4d', '#6e2636', '#ffb443'],
      speed: 0.78,
      params: { wakeSpeed: 0.6, edgeWidth: 1.8, sheetTint: 0.95, haloSpread: 1.3, glintCount: 14 },
      pitch: 0.85,
    },
    warmBoxSpill: {
      about: 'A pool of warm amber light spills out from under a dark box.',
      colors: ['#ff941c', '#d0540c', '#ffb52a'],
      params: {
        panelWidth: 1.2, panelHeight: 0.8, wakeSpeed: 1.55, edgeWidth: 0.45,
        haloSpread: 1.85, moteCount: 0, glintCount: 0,
      },
      parts: {
        opalSheet: { colors: ['#421f12', '#291307', '#602e0e'], brightness: 0.36 },
        edgeSeep: { offset: [0, -0.49], stretch: [1.08, 0.06], brightness: 0.65 },
        frameHousing: { brightness: 1.5 },
        haloSpill: { offset: [0, -0.55], stretch: [1.2, 0.36] },
      },
      glow: 1.15,
    },
    concreteEdge: {
      about: 'Warm backlight grazes the top edge of a broad concrete-gray slab.',
      colors: ['#ffe4bb', '#ffd39c', '#fff4de'],
      params: {
        panelWidth: 1.78, panelHeight: 1.15, wakeSpeed: 1.85,
        sheetTint: 1, haloSpread: 1.6, moteCount: 0, glintCount: 0,
      },
      parts: {
        frameHousing: { off: true },
        opalSheet: { colors: ['#707273', '#52565b', '#928e86'], brightness: 0.73 },
        edgeSeep: { off: true },
        haloSpill: { offset: [0, 0.575], stretch: [0.68, 0.14], brightness: 0.8 },
      },
    },
    portraitViewer: {
      about: 'A tall portrait-format viewing box with a crisp bright centre and no floating dust.',
      colors: ['#b8fff0', '#3d5c6e', '#74a8ff'],
      params: { panelWidth: 0.95, panelHeight: 1.38, edgeWidth: 0.85, sheetTint: 0.32, moteCount: 0 },
      parts: { roomMotes: { off: true } },
      volume: 0.65,
      shake: 0,
    },
    widePanorama: {
      about: 'An extra-wide dual-film viewing panel waking quickly with bright corner glints and a broad wall halo.',
      colors: ['#c7d4ff', '#4e4880', '#ff80d5'],
      params: { panelWidth: 1.8, panelHeight: 1.15, wakeSpeed: 1.5, edgeWidth: 1.35, haloSpread: 1.65, glintCount: 18 },
      volume: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
