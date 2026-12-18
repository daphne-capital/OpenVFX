import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  windowCatchlight,
  windowFrame,
  windowPaneFlash,
  windowSheen,
  windowSpill,
} from '../../shapes/window-flash.ts';

type Params =
  | 'windowWidth'
  | 'windowHeight'
  | 'paneCols'
  | 'paneRows'
  | 'sheenWidth'
  | 'sheenAngle'
  | 'glintSize'
  | 'sparkleCount';

const DEG = Math.PI / 180;
const DUR = 0.5;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * A brief, crisp light flash reflected across a divided window: an architectural casement frame (`window`,
 * removable via `objects: false`), a bright pane reflection burst, a diagonal specular sheen with a parallel
 * double-glazing echo sweeping across the glass, a sharp 4-point catchlight star, an outer reflected light
 * spill, and a light scatter of buoyant specular flecks.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const winW = fx.p.windowWidth * k;
  const winH = fx.p.windowHeight * k;
  const cols = Math.round(fx.p.paneCols);
  const rows = Math.round(fx.p.paneRows);
  const sheenW = fx.p.sheenWidth;
  const angleRad = fx.p.sheenAngle * DEG;
  const glintS = fx.p.glintSize * k;

  // Square quad keeping uniform uv scale so mullions, sill and diagonal sheen angles never stretch.
  const maxDim = Math.max(winW, winH);
  const quad = (maxDim * 0.5) / 0.66;
  const hx = (winW * 0.5) / quad;
  const hy = (winH * 0.5) / quad;
  const frameW = Math.max(0.048, Math.min(hx, hy) * 0.125);
  const barW = Math.max(0.026, frameW * 0.56);
  const ix = Math.max(hx - frameW, 0.1);
  const iy = Math.max(hy - frameW, 0.1);

  // Per-play natural variation: which upper pane corner catches the sharpest glint, slight sweep slant & star tilt.
  const hotX = fx.rand.range(-0.56, 0.56);
  const hotY = fx.rand.range(0.06, 0.54);
  const angleJitter = fx.rand.range(-0.14, 0.14);
  const starTilt = fx.rand.range(-0.22, 0.22);

  // Crisp window frame reveal and clean shrink-out right as the brief flash concludes (zero ghosts on toon/pixel).
  const frameDur = 0.42;
  const frameReveal = (u: number): number => {
    if (u < 0.11) return ease.outCubic(u / 0.11);
    if (u <= 0.68) return 1;
    if (u < 0.88) return 1 - ease.in((u - 0.68) / 0.20);
    return 0;
  };

  // Fast-out, smooth-settle glass flash intensity curve.
  const flashCurve = (u: number): number => {
    if (u < 0.15) return ease.outExpo(u / 0.15);
    if (u < 0.30) return 1;
    if (u < 0.86) return 1 - ease.out((u - 0.30) / 0.56);
    return 0;
  };

  // ---- 1. Outer reflected light spill (soft bounce halo on soft themes; crisp graphic corner ticks on flat themes).
  const spillQuad = quad * 1.14;
  const spillStrength = calm
    ? keys([0, 0], [0.18, 0.72], [0.46, 0.62], [0.86, 0], [1, 0])
    : keys([0, 0], [0.14, 1], [0.34, 0.88], [0.84, 0], [1, 0]);
  fx.shape(windowSpill, {
    name: 'spill',
    at: 0.02,
    dur: 0.34,
    size: spillQuad,
    color: own('spill') ? 'primary' : 'accent',
    color2: own('spill') ? 'secondary' : 'primary',
    color3: own('spill') ? 'accent' : 'secondary',
    alpha: flat ? 1 : keys([0, 0], [0.15, 0.92], [0.55, 0.58], [1, 0]),
    glow: soft ? 0.68 : 0,
    p: {
      hx: hx / 1.14,
      hy: hy / 1.14,
      strength: spillStrength,
      reach: 0.27,
    },
  });

  // ---- 2. Architectural window casement frame & mullions (`objects: ['window']` — removable over a game's own window).
  fx.shape(windowFrame, {
    name: 'window',
    at: 0,
    dur: frameDur,
    size: quad,
    color: own('window') ? 'primary' : 'secondary',
    color2: own('window') ? 'secondary' : 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.09, 1], [0.74, 0.96], [0.94, 0], [1, 0]),
    glow: soft ? 0.14 : 0,
    p: {
      hx,
      hy,
      cols,
      rows,
      frameW,
      barW,
      flash: (u) => flashCurve(clamp01((u * frameDur - 0.01) / 0.28)),
      reveal: frameReveal,
    },
  });

  // ---- 3. Brief illuminated reflection flash across the divided glass panes.
  fx.shape(windowPaneFlash, {
    name: 'paneFlash',
    at: 0.01,
    dur: 0.27,
    size: quad,
    color: 'primary',
    color2: hot('paneFlash'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.96], [0.36, 0.84], [0.90, 0], [1, 0]),
    glow: soft ? 0.74 : 0,
    p: {
      hx: ix,
      hy: iy,
      cols,
      rows,
      gap: barW * 1.15,
      flash: flashCurve,
      hotX,
      hotY,
      angle: angleRad + angleJitter,
      bloom: soft ? 0.95 : 0,
    },
  });

  // ---- 4. Diagonal specular reflection sheen + parallel double-glazing echo sweeping across the panes.
  const sheenDur = calm ? 0.27 : 0.31;
  const diagReach = Math.hypot(ix, iy) + sheenW * 0.55 + 0.16;
  const sheenPos = (u: number): number => {
    const t = calm ? ease.smooth(u) : ease.outCubic(u);
    return calm ? lerp(-diagReach * 0.18, diagReach * 0.22, t) : lerp(-diagReach * 0.88, diagReach * 0.92, t);
  };
  const sheenThickness = (u: number): number => {
    const env = calm
      ? keys([0, 0.05], [0.22, 0.76], [0.50, 0.68], [0.84, 0], [1, 0])(u)
      : keys([0, 0.08], [0.16, 1], [0.56, 0.92], [0.84, 0], [1, 0])(u);
    return sheenW * (flat ? (env < 0.15 ? 0 : env) : env);
  };
  fx.shape(windowSheen, {
    name: 'sheen',
    at: 0.03,
    dur: sheenDur,
    size: quad,
    color: own('sheen') ? 'primary' : 'accent',
    color2: hot('sheen'),
    color3: own('sheen') ? 'secondary' : 'primary',
    alpha: flat ? 1 : calm ? keys([0, 0], [0.20, 0.78], [0.56, 0.56], [1, 0]) : keys([0, 0], [0.14, 1], [0.64, 0.86], [1, 0]),
    glow: soft ? 0.82 : 0,
    p: {
      hx: ix,
      hy: iy,
      cols,
      rows,
      gap: barW * 1.15,
      pos: sheenPos,
      width: sheenThickness,
      angle: angleRad + angleJitter,
      split: Math.max(0.11, sheenW * 0.45),
      bloom: soft ? 0.9 : 0,
    },
  });

  // ---- 5. Crisp 4-point specular catchlight star & anamorphic lens glint flaring on the lit pane.
  const catchPos: readonly [number, number] = [hotX * ix * quad, hotY * iy * quad];
  const catchQuad = glintS * 0.76;
  const catchEnv = calm
    ? keys([0, 0.06], [0.24, 0.82], [0.46, 0.74], [0.84, 0], [1, 0])
    : keys([0, 0.08], [0.18, 1], [0.36, 0.96], [0.86, 0], [1, 0]);
  const catchRot = (u: number): number => (calm ? starTilt : starTilt + 0.36 * ease.inOut(u));
  fx.shape(windowCatchlight, {
    name: 'catchlight',
    at: 0.05,
    dur: 0.31,
    pos: catchPos,
    size: (u) => catchQuad * Math.sqrt(catchEnv(u)),
    rot: catchRot,
    color: 'primary',
    color2: hot('catchlight'),
    color3: own('catchlight') ? 'secondary' : 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.16, 1], [0.44, 0.94], [1, 0]),
    glow: soft ? 0.88 : 0,
    p: {
      reach: (u) => 0.90 * Math.sqrt(catchEnv(u)),
      width: (u) => (flat ? 0.145 : 0.132) * (0.45 + 0.55 * catchEnv(u)),
      streak: 1.08,
      hub: (u) => 0.195 * Math.sqrt(catchEnv(u)),
      bloom: soft ? 0.95 : 0,
    },
  });

  // ---- 6. Light scatter of buoyant specular reflection flecks drifting briefly off the glass.
  const moteCount = Math.round(fx.p.sparkleCount * (calm ? 0.5 : 1) * fx.intensity);
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes',
      at: 0.06,
      sprite: 'flare',
      count: moteCount,
      emit: 0.04,
      life: [0.15, 0.25],
      from: { shape: 'box', w: winW * 0.76, h: winH * 0.76 },
      speed: calm ? [0.14, 0.34] : [0.32, 0.82],
      drag: 3.6,
      gravity: -0.75,
      size: [0.065 * Math.sqrt(k), 0.115 * Math.sqrt(k)],
      rot: [0, 1.57],
      spin: calm ? [-0.4, 0.4] : [-2.2, 2.2],
      sizeOver: pix ? keys([0, 0.75], [0.22, 1], [0.70, 0.85], [0.86, 0], [1, 0]) : bump(0.28),
      alphaOver: flat ? undefined : fade(0.12, 0.45),
      color: own('motes') ? ['primary', 'secondary', 'accent'] : ['core', 'accent', 'secondary'],
      glow: soft ? 0.84 : 0,
    });
  }

  // ---- 7. Brief reflected point light, subtle camera zoom feel, and crisp glass-glint sounds.
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 0.34,
    pos: catchPos,
    color: 'primary',
    intensity: bump(0.24),
    radius: quad * 2.4,
  });
  if (!calm) {
    fx.feel({ zoom: 0.014 });
  }
  fx.sound('sweep', { at: 0.02, volume: 0.42, pitch: 1.38 });
  fx.sound('sparkle', { at: 0.06, volume: 0.72, pitch: 1.18 });
}

export default defineEffect<Params>({
  id: 'light.window-flash',
  title: 'Window flash',
  category: 'light',
  use: 'Play over a window or building facade when a brief flash of light reflects off the glass; pass objects: false to project the flash onto your own window art.',
  find: {
    en: [
      'brief light flash on window',
      'window flash',
      'window reflection flash',
      'glass glare flash',
      'window glint',
      'pane sheen',
      'sniper window glint',
      'headlight window reflection',
    ],
    zh: ['窗户闪光', '窗玻璃反光', '短暂窗光', '玻璃掠光', '窗面闪耀'],
  },
  events: ['enemy.alert', 'ui.ready'],
  timing: 'once',
  duration: DUR,
  extent: 1.68,
  extentMax: 2.38,
  elemental: true,
  kind: 'sweep',
  objects: ['window'],
  params: {
    windowWidth: {
      default: 1.5,
      min: 0.85,
      max: 2.2,
      about: 'Width of the window in units.',
    },
    windowHeight: {
      default: 1.85,
      min: 1.0,
      max: 2.5,
      about: 'Height of the window in units.',
    },
    paneCols: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of glass pane columns across the window.',
    },
    paneRows: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of glass pane rows up the window.',
    },
    sheenWidth: {
      default: 0.32,
      min: 0.14,
      max: 0.62,
      about: 'Thickness of the diagonal reflection sheen sweeping across the panes.',
    },
    sheenAngle: {
      default: 35,
      min: -55,
      max: 65,
      about: 'Angle of the reflected light sweep across the glass, in degrees.',
    },
    glintSize: {
      default: 0.96,
      min: 0.38,
      max: 1.35,
      about: 'Size of the specular catchlight star flaring on the glass.',
    },
    sparkleCount: {
      default: 8,
      min: 0,
      max: 18,
      about: 'Number of reflected light flecks drifting off the glass; 0 for none.',
    },
  },
  variants: {
    lightning: {
      about: 'Crisp electric-blue storm lightning flashing brightly across a tall window with extra sparkles.',
      colors: ['#d8f3ff', '#3d72c9', '#7be3ff'],
      params: { sheenWidth: 0.54, sheenAngle: 18, glintSize: 1.1, sparkleCount: 14 },
      speed: 1.25,
      glow: 1.2,
    },
    headlight: {
      about: 'Warm amber headlight reflection sweeping smoothly across a wide horizontal window.',
      colors: ['#ffe699', '#e07a1f', '#fff3c4'],
      params: { windowWidth: 2.0, windowHeight: 1.25, paneCols: 3, paneRows: 1, sheenAngle: -32, sheenWidth: 0.44 },
      speed: 0.85,
    },
    sniper: {
      about: 'Tense crimson-gold lens glint flashing sharply off a narrow dark window with no outer spill.',
      colors: ['#ff5a5f', '#7a1f3d', '#ffd166'],
      params: { windowWidth: 1.05, windowHeight: 1.95, paneCols: 1, paneRows: 2, sheenWidth: 0.18, glintSize: 1.18, sparkleCount: 4 },
      parts: { spill: { off: true } },
    },
    moonlit: {
      about: 'Soft silvery-violet shimmer drifting briefly across a multi-pane casement window.',
      colors: ['#c4d7ff', '#5b4b9e', '#88f2e8'],
      params: { paneCols: 3, paneRows: 3, sheenAngle: 52, sheenWidth: 0.24, glintSize: 0.52, sparkleCount: 10 },
      speed: 0.75,
    },
    flashShadow: {
      about: 'A brief white flash lights up a broad diagonal shadow sliding across it.',
      colors: ['#fffef3', '#dceaff', '#fff4cf'],
      params: { windowWidth: 2.1, windowHeight: 1.65, paneCols: 1, paneRows: 1, sheenWidth: 0.58, sheenAngle: 28, sparkleCount: 0 },
      speed: 1.45,
      glow: 0.55,
      parts: {
        window: { off: true },
        paneFlash: { brightness: 1.35, speed: 0.78, size: 1.13 },
        sheen: { colors: ['#03040c', '#090c1b', '#020410'], speed: 0.78, size: 1.13 },
        catchlight: { off: true },
      },
    },
    rollingSheen: {
      about: 'Slow, broad rolling light sheen gliding across a single clear glass pane without a window frame or outer spill.',
      colors: ['#d6f2ff', '#3884a6', '#ffdf85'],
      params: { windowWidth: 1.95, windowHeight: 1.4, paneCols: 1, paneRows: 1, sheenWidth: 0.42, sheenAngle: 26, glintSize: 0.46, sparkleCount: 4 },
      speed: 0.52,
      parts: {
        window: { off: true },
        spill: { off: true },
        paneFlash: { brightness: 0.72, speed: 0.58 },
        sheen: { brightness: 1.15, speed: 0.72 },
        catchlight: { delay: 0.05, speed: 0.85 },
      },
    },
    paneGust: {
      about: 'A gust sends twin streaks of pale aqua light racing across four glass panes.',
      colors: ['#74b3bf', '#24516b', '#c6ffef'],
      params: { windowWidth: 2.2, windowHeight: 1.1, paneCols: 4, paneRows: 1, sheenWidth: 0.16, sheenAngle: 56, sparkleCount: 0 },
      parts: {
        spill: { off: true },
        catchlight: { off: true },
        window: { speed: 1.18 },
        paneFlash: { brightness: 0.32 },
        sheen: { colors: ['#b1f8f4', '#72eadd', '#beefff'], speed: 0.82 },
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
