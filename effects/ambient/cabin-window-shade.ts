import { clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cabinRails, cabinShadePanel, cabinWindow } from '../../shapes/ambient-cabin-window-shade.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'slideLength' | 'railFriction' | 'notches' | 'windowScale' | 'slitGlow' | 'glintSize' | 'motes' | 'panelRibs';

const DURATION = 1.5;

/**
 * Stepped rail glide from top of window down to `slideLength`: low `friction` glides smoothly,
 * high `friction` clicks cleanly from notch to notch in even steps with brief pauses at each detent.
 */
function steppedDrop(slideLength: number, notches: number, friction: number): (u: number) => number {
  const startDrop = 0.08;
  return (u) => {
    const t = clamp01((u - 0.1) / 0.6);
    const smooth = ease.inOut(t);
    const scaled = t * notches;
    const whole = Math.min(notches - 1, Math.floor(scaled));
    const frac = scaled - whole;
    const crisp = (whole + ease.inOut(clamp01((frac - 0.18) / 0.64))) / notches;
    const progress = t >= 1 ? 1 : lerp(smooth, crisp, clamp01(friction));
    return lerp(startDrop, slideLength, progress);
  };
}

/** Smooth open-hold-exit scale envelope so flat themes never leave grey ghosts or pixel checkerboards. */
function frameEnvelope(flat: boolean): (u: number) => number {
  return (u) => {
    if (u <= 0 || u >= 0.94) return 0;
    if (u < 0.1) return 0.35 + 0.65 * ease.outBack(u / 0.1);
    if (u <= 0.8) return 1;
    const v = 1 - ease.in(clamp01((u - 0.8) / 0.14));
    return flat && v < 0.24 ? 0 : v;
  };
}

/** Shared builder for normal and reduced-motion plays. `calm` glides smoothly without sharp step jolts or camera feel. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.windowScale;
  const slideLen = fx.p.slideLength;
  const friction = calm ? fx.p.railFriction * 0.2 : fx.p.railFriction;
  const notches = Math.round(fx.p.notches);
  const slitGlow = fx.p.slitGlow;
  const glint = fx.p.glintSize;
  const ribs = Math.round(fx.p.panelRibs);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const quadW = S * 1.15;
  const quadH = S * 1.38;
  const env = frameEnvelope(flat);
  const dropCurve = steppedDrop(slideLen, notches, friction);
  const fadeAlpha = flat ? 1 : keys([0, 0], [0.08, 1], [0.8, 1], [0.94, 0]);

  // ---- 1. Rounded airliner cabin window showing high-altitude sky, sunrise horizon band, and glass sheen.
  fx.shape(cabinWindow, {
    name: 'windowSky',
    at: 0,
    dur: DURATION * 0.96,
    size: [(u) => quadW * env(u), (u) => quadH * env(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.55 : 0.05,
    alpha: fadeAlpha,
    p: { slitGlow, solid: flat ? 1 : 0 },
  });
  fx.light({
    name: 'windowSky',
    at: 0,
    dur: DURATION * 0.92,
    color: 'accent',
    intensity: (u) => {
      const openShare = 1 - 0.72 * dropCurve(u);
      const envA = u < 0.08 ? u / 0.08 : u > 0.8 ? clamp01((0.94 - u) / 0.14) : 1;
      return (0.45 + 0.55 * slitGlow) * openShare * envA * k;
    },
    radius: S * 3.0,
  });

  // ---- 2. Ribbed plastic window shade panel gliding down the window in stepped clicks.
  fx.shape(cabinShadePanel, {
    name: 'shade',
    at: 0,
    dur: DURATION * 0.96,
    size: [(u) => quadW * env(u), (u) => quadH * env(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.35 : 0.05,
    alpha: fadeAlpha,
    p: { drop: dropCurve, ribs, slitGlow, solid: flat ? 1 : 0 },
  });

  // ---- 3. Grooved left and right slider rails with detent notches catching the light as the shade passes.
  const movingEnv = keys([0, 0], [0.09, 1], [0.68, 1], [0.74, 0]);
  fx.shape(cabinRails, {
    name: 'rails',
    at: 0,
    dur: DURATION * 0.96,
    size: [(u) => quadW * env(u), (u) => quadH * env(u)],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.85 : 0.1,
    alpha: fadeAlpha,
    p: { drop: dropCurve, notches, glint, moving: movingEnv, solid: flat ? 1 : 0 },
  });

  // ---- 4. Tiny detent click rings popping off the grooved rails at three passing notches.
  for (let i = 0; i < 3; i += 1) {
    const frac = (i + 0.5) / 3;
    const hitU = 0.12 + 0.56 * frac;
    const dropAtHit = dropCurve(hitU);
    const yWorld = lerp(0.54, -0.62, dropAtHit) * quadH;
    const side = i % 2 === 0 ? 1 : -1;
    const xWorld = side * 0.525 * quadW;
    const ringR = (0.18 + 0.14 * glint) * Math.sqrt(S);
    if (flat) {
      fx.shape(solidRing, {
        name: 'notchClicks',
        at: hitU * DURATION * 0.96,
        dur: 0.24,
        pos: [xWorld, yWorld],
        size: ringR,
        color: 'accent',
        color2: 'core',
        color3: 'primary',
        glow: 0,
        p: { radius: ramp(0.2, 0.86, ease.outCubic), width: ramp(0.18 * Math.sqrt(chunk), 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'notchClicks',
        at: hitU * DURATION * 0.96,
        dur: 0.28,
        pos: [xWorld, yWorld],
        size: ringR * 1.18,
        color: 'accent',
        color2: 'core',
        color3: 'primary',
        glow: 0.95,
        alpha: keys([0, 0], [0.18, 0.92], [1, 0]),
        p: { radius: ramp(0.18, 0.8, ease.outCubic), width: ramp(0.18, 0.03, ease.out), bloom: 0.88 },
      });
    }
  }

  // ---- 5. Cabin sunbeam dust motes drifting softly downward under real gravity inside the window light.
  const moteCount = fx.p.motes * k;
  const pScale = Math.sqrt(S / 1.25) * (pix ? 0.78 : 1);
  const moteSizeOver = pix ? keys([0, 0.45], [0.18, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.76, 0.8], [1, 0]);
  const moteAlphaOver = pix ? undefined : fade(0.12, 0.32);

  fx.sprites({
    name: 'motes',
    at: 0.04,
    emit: 0.48,
    sprite: 'mote',
    count: moteCount * 0.65,
    life: [0.42, 0.72],
    from: { shape: 'box', w: 0.72 * S, h: 0.92 * S, at: [0, -0.1 * S] },
    speed: [0.1 * S, 0.3 * S],
    gravity: 1.45,
    drag: 1.1,
    wobble: calm ? undefined : { amp: 0.06, freq: 1.3 },
    size: [0.055 * pScale, 0.1 * pScale],
    sizeOver: moteSizeOver,
    alphaOver: moteAlphaOver,
    color: ['core', 'accent', 'primary'],
    glow: 0.95,
  });

  fx.sprites({
    name: 'motes',
    at: 0.12,
    emit: 0.45,
    sprite: 'flare',
    count: moteCount * 0.35,
    life: [0.32, 0.56],
    from: { shape: 'box', w: 0.92 * S, h: 0.85 * S, at: [0, -0.05 * S] },
    speed: [0.08 * S, 0.22 * S],
    gravity: 1.1,
    drag: 1.4,
    spin: calm ? 0 : [-2.2, 2.2],
    size: [0.08 * pScale, 0.135 * pScale],
    sizeOver: moteSizeOver,
    alphaOver: moteAlphaOver,
    color: ['core', 'primary', 'secondary'],
    glow: 1,
  });

  // ---- Audio & subtle tactile rail click feel
  fx.sound('whoosh', { at: 0.12, pitch: 0.95, volume: 0.38 });
  fx.sound('pop', { at: 0.28, pitch: 1.55, volume: 0.35 });
  fx.sound('pop', { at: 0.52, pitch: 1.62, volume: 0.35 });
  fx.sound('pop', { at: 0.78, pitch: 1.38, volume: 0.45 });
  if (!calm) {
    fx.feel({ at: 0.78, shake: 0.02, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ambient.cabin-window-shade',
  title: 'Cabin Window Shade',
  category: 'ambient',
  kind: 'sweep',
  objects: ['shade', 'rails'],
  source: 'cabin-window-shade/shade-slider-rail-glide',
  use: 'A ribbed plastic airliner window shade glides down its grooved side rails in even stepped clicks, flashing each passing notch as the outside sky narrows; place at a window or cabin porthole.',
  find: {
    en: ['cabin window shade', 'airplane window', 'airliner shade', 'window slider', 'rail glide', 'sunrise slit', 'porthole shade', 'detent notch'],
    zh: ['机舱遮光板', '飞机舷窗', '窗帘滑轨', '舷窗光隙', '机舱窗户', '卡扣滑动'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  attack: 0.1,
  extent: 2.0,
  // At windowScale 1.9, glintSize 2: quad reaches 1.9 * 1.38 = 2.62 and settling dust motes reach ~3.0.
  extentMax: 3.3,
  elemental: true,
  params: {
    slideLength: { default: 0.9, min: 0.35, max: 1, about: 'How far down the window the plastic shade glides: 0.35 leaves a wide sunlit opening, 1 pulls it shut.' },
    railFriction: { default: 0.65, min: 0.05, max: 1, about: 'Step resistance along the grooved rail: 0.05 glides smoothly, 1 clicks crisply from notch to notch.' },
    notches: { default: 5, min: 3, max: 8, about: 'Number of grooved detent notches along the side rails that catch the light; rounded to a whole number.' },
    windowScale: { default: 1.25, min: 0.75, max: 1.9, about: 'Overall scale of the rounded airliner window and shade frame, in units.' },
    slitGlow: { default: 1, min: 0.25, max: 2, about: 'Brightness of the outside horizon sky and the warm backlit edge under the shade lip.' },
    glintSize: { default: 1, min: 0.35, max: 2, about: 'Brightness and spread of each passing rail-notch glint and detent click ring.' },
    motes: { default: 16, min: 0, max: 40, about: 'Cabin dust motes drifting downward in the window light; 0 for none.' },
    panelRibs: { default: 4, min: 2, max: 8, about: 'Number of moulded horizontal plastic ribs across the descending shade panel; rounded to a whole number.' },
  },
  variants: {
    sunriseSlit: {
      about: 'A warm golden-rose dawn window with the shade pulled halfway down to leave a glowing sunrise horizon slit.',
      colors: ['#fb923c', '#64748b', '#fde047', '#fffbeb'],
      params: { slideLength: 0.62, slitGlow: 1.75, motes: 28, railFriction: 0.5 },
    },
    nightBlackout: {
      about: 'A deep cobalt-indigo night cabin shade drawn all the way shut in crisp, heavy detent clicks with minimal dust.',
      colors: ['#3b82f6', '#1e293b', '#93c5fd', '#eff6ff'],
      params: { slideLength: 1, railFriction: 0.95, notches: 7, slitGlow: 0.45, motes: 6 },
    },
    smoothGlide: {
      about: 'A freshly oiled teal-glass shade gliding down smoothly with almost no friction, bright rail glints and rapid timing.',
      colors: ['#14b8a6', '#334155', '#5eead4', '#f0fdfa'],
      speed: 1.3,
      params: { railFriction: 0.08, glintSize: 1.65, slideLength: 0.85 },
    },
    compactPorthole: {
      about: 'A smaller cabin window frame with few bold ribs, three wide notches and quiet muted clicks.',
      params: { windowScale: 0.82, notches: 3, panelRibs: 2, motes: 8 },
      volume: 0.5,
    },
    stormGlimpse: {
      about: 'An electric violet-and-silver cloudbank behind a fast-closing shade with fierce bright notch glints.',
      colors: ['#8b5cf6', '#312e81', '#e879f9', '#faf5ff'],
      speed: 1.25,
      params: { slideLength: 0.95, notches: 8, glintSize: 1.85, slitGlow: 1.6, motes: 32 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
