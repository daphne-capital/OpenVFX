import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  bounceReboundEcho,
  bouncingBrackets,
  bracketCastShadow,
  groundContactShadow,
} from '../../shapes/ui-bouncing-bracket-shadow.ts';

type Params =
  | 'boxSize'
  | 'aspect'
  | 'bounceHeight'
  | 'bounces'
  | 'shadowOffset'
  | 'armLength'
  | 'thickness'
  | 'sparks';

// 2.0 s: exact whole number of drawings in every stepped theme (30 at 15 fps toon, 24 at 12 fps pixel)
// and cleanly divisible by 1, 2, 3 or 4 bounce cycles per loop as well as particle lives (0.5 s / 1.0 s).
const DURATION = 2;
const RELEASE = 0.45;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const own = (part: string): boolean => fx.recoloured(part, true);

  const ax = Math.sqrt(fx.p.aspect);
  const halfW = fx.p.boxSize * ax * (0.88 + 0.12 * k);
  const halfH = (fx.p.boxSize / ax) * (0.88 + 0.12 * k);
  const cycles = Math.max(1, Math.min(4, Math.round(fx.p.bounces)));
  const hopH = fx.p.bounceHeight * (0.9 + 0.1 * k);
  const shOff = fx.p.shadowOffset * (0.9 + 0.1 * k);

  // Per-play seeded variation on shadow cast angle and shear so different seeds feel naturally varied while looping cleanly.
  const shadowAngle = -Math.PI * 0.4 + fx.rand.range(-0.42, 0.42);
  const castDirX = Math.cos(shadowAngle);
  const castDirY = Math.sin(shadowAngle);
  const rawSkew = (castDirX >= 0 ? 1 : -1) * fx.rand.range(0.08, 0.2);
  const shadowSkew = pixel ? rawSkew * 0.35 : rawSkew;

  // Quad sizes with generous margin for squash-and-stretch, shear, and soft halos without clipping.
  const margin = Math.max(0.36, Math.min(halfW, halfH) * 0.34);
  const quadW = halfW + margin;
  const quadH = halfH + margin;
  const quadAspect = quadW / Math.max(0.1, quadH);
  const boxWuv = halfW / quadW;
  const boxHuv = halfH / quadH;

  // Bold, tactile stroke weight in uv.y units so toon and pixel brackets show rich coloured fill inside crisp ink outlines.
  const strokeBoost = flat ? 0.056 * Math.max(0.6, chunk - 0.4) : 0;
  const baseThick = Math.min(
    0.2,
    ((0.092 + strokeBoost) * fx.p.thickness) / Math.max(0.75, Math.sqrt(quadH)),
  );
  const shadowThick = Math.min(0.18, baseThick * 0.94);

  // Parabolic bounce helpers over loop phase u in 0..1.
  const subPhase = (u: number): number => {
    const t = u * cycles;
    return t - Math.floor(t);
  };
  const normHeight = (u: number): number => {
    if (calm) return 0.24 + 0.08 * Math.sin(u * TAU);
    const phi = subPhase(u);
    return Math.pow(Math.max(0, 4 * phi * (1 - phi)), 0.85);
  };
  const impactAt = (u: number): number => {
    if (calm) return 0.18;
    const phi = subPhase(u);
    const dist = Math.min(phi, 1 - phi);
    return Math.exp(-dist * 15);
  };

  // Vertical baseline rests slightly below origin so the full bounce + shadow balances symmetrically in frame.
  const baseY = -hopH * 0.22;
  const squashAmt = calm ? 0.02 : Math.min(0.16, 0.07 + hopH * 0.09);

  // Clean release curves: vanish cleanly by 0.32 of release (zero flat-theme checkerboard or grey ghost).
  const shapeClose = {
    size: keys([0, 1], [0.32, 0]),
    p: { thick: keys([0, 1], [0.28, 0]) },
    alpha: flat ? keys([0, 1], [0.3, 1], [0.32, 0]) : keys([0, 1], [0.36, 0]),
  };
  const partClose = { size: keys([0, 1], [0.26, 0]) };

  // ---- 1. Ground-space contact shadow bar & feet anchored directly beneath the bottom bracket edge.
  const groundPosY = baseY - halfH - shOff * 0.42;
  const groundQuadH = Math.max(0.45, halfH * 0.48);
  const groundAspect = (quadW * 1.08) / groundQuadH;
  fx.shape(groundContactShadow, {
    name: 'groundShadow',
    space: 'ground',
    pos: [castDirX * shOff * 0.42, groundPosY],
    size: [quadW * 1.08, groundQuadH],
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    alpha: flat ? 1 : 0.86,
    glow: soft ? 0.26 : 0,
    close: shapeClose,
    p: {
      boxW: halfW / (quadW * 1.08),
      boxH: boxHuv,
      height: normHeight,
      thick: Math.min(0.24, baseThick * 1.35),
      aspect: groundAspect,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Cast bracket shadow: shifts down-and-across in opposition to the bounce height, shearing & softening at apex.
  // Extra quad margin around the cast shadow keeps sheared corners and soft penumbra halos well inside the UV border.
  const shQuadW = quadW * 1.32;
  const shQuadH = quadH * 1.32;
  const shAspect = shQuadW / Math.max(0.1, shQuadH);
  fx.shape(bracketCastShadow, {
    name: 'bracketShadow',
    pos: (u) => {
      const h = normHeight(u);
      const sep = shOff * (0.46 + 0.72 * h);
      return [castDirX * sep, baseY + castDirY * sep];
    },
    size: [shQuadW, shQuadH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : 0.82,
    glow: soft ? 0.1 : 0,
    close: shapeClose,
    p: {
      boxW: halfW / shQuadW,
      boxH: halfH / shQuadH,
      arm: fx.p.armLength,
      thick: shadowThick * (quadH / shQuadH),
      height: normHeight,
      skew: shadowSkew,
      aspect: shAspect,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Rebound impact echo: expanding corner chevrons pulsing outward on every bounce touchdown.
  const echoW = quadW * 1.24;
  const echoH = quadH * 1.24;
  const echoAspect = echoW / Math.max(0.1, echoH);
  const echoThickBase = Math.min(0.11, baseThick * 0.82);
  fx.shape(bounceReboundEcho, {
    name: 'reboundEcho',
    space: 'ground',
    pos: [castDirX * shOff * 0.22, baseY - shOff * 0.28],
    size: [echoW, echoH],
    color: 'accent',
    color2: 'primary',
    color3: own('reboundEcho') ? 'accent' : 'core',
    alpha: flat ? 1 : 0.92,
    glow: soft ? 0.78 : 0.08,
    close: shapeClose,
    p: {
      boxW: halfW / echoW,
      boxH: halfH / echoH,
      arm: fx.p.armLength,
      expand: (u) => {
        if (calm) return 0.05 + 0.03 * Math.sin(u * TAU);
        const phi = subPhase(u);
        const p = Math.min(1, phi / 0.36);
        return ease.outCubic(p) * 0.19;
      },
      thick: (u) => {
        if (calm) return echoThickBase * 0.6;
        const phi = subPhase(u);
        if (phi > 0.36) return 0;
        const w = echoThickBase * (1 - ease.in(phi / 0.36));
        return flat && w < 0.022 ? 0 : Math.max(0, w);
      },
      aspect: echoAspect,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Hero bouncing corner brackets with elastic squash-and-stretch and inner accent corner trim.
  fx.shape(bouncingBrackets, {
    name: 'brackets',
    pos: (u) => [0, baseY + normHeight(u) * hopH],
    size: [quadW, quadH],
    color: 'primary',
    color2: own('brackets') ? 'primary' : 'core',
    color3: 'accent',
    alpha: 1,
    glow: soft ? 0.85 : 0.12,
    close: shapeClose,
    p: {
      boxW: boxWuv,
      boxH: boxHuv,
      arm: fx.p.armLength,
      thick: baseThick,
      sx: (u) => 1 + squashAmt * impactAt(u) - 0.32 * squashAmt * normHeight(u),
      sy: (u) => 1 - 0.7 * squashAmt * impactAt(u) + 0.34 * squashAmt * normHeight(u),
      impact: impactAt,
      aspect: quadAspect,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Rebound sparks (under real gravity) and buoyant hover motes (negative gravity).
  if (fx.p.sparks >= 0.5) {
    const sparkPerBounce = Math.max(2, Math.round((fx.p.sparks * fx.intensity) / cycles));
    const sparkColor: Role[] = own('reboundSparks')
      ? ['primary', 'accent']
      : ['primary', 'accent', 'secondary'];
    const sparkSizeOver = flat
      ? keys([0, 0.5], [0.18, 1], [0.68, 0.65], [0.74, 0])
      : fall(0.3);
    const sparkAlphaOver = flat ? keys([0, 1], [1, 1]) : fall(0.45);
    const sparkMaxLife = cycles >= 4 ? 0.34 : 0.42;

    for (let i = 0; i < cycles; i += 1) {
      const hitAt = (i / cycles) * DURATION + 0.02;
      fx.sprites({
        name: 'reboundSparks',
        sprite: 'spark',
        at: hitAt,
        emit: 0.04,
        count: calm ? Math.max(1, Math.round(sparkPerBounce * 0.5)) : sparkPerBounce,
        life: [0.18, sparkMaxLife],
        from: { shape: 'box', w: halfW * 1.9, h: halfH * 1.6, at: [0, baseY] },
        dir: Math.PI * 0.5,
        spread: 2.1,
        speed: calm ? [0.4, 0.9] : [1.1 * k, 2.5 * k],
        drag: 3.4,
        gravity: 5.5,
        size: pixel ? [0.06, 0.095] : [0.06, 0.1],
        aspect: pixel ? [1, 1.2] : [2.0, 3.6],
        sizeOver: sparkSizeOver,
        alphaOver: sparkAlphaOver,
        color: sparkColor,
        glow: soft ? 0.95 : 0.15,
        close: partClose,
      });
    }

    const moteColor: Role[] = own('hoverMotes')
      ? ['primary', 'accent']
      : soft ? ['core', 'accent', 'primary'] : ['accent', 'primary'];
    const moteSizeOver = flat
      ? keys([0, 0.45], [0.22, 1], [0.7, 0.55], [0.74, 0])
      : keys([0, 0.35], [0.25, 1], [0.8, 0.65], [1, 0]);
    const moteAlphaOver = flat ? keys([0, 1], [1, 1]) : keys([0, 0], [0.18, 0.85], [0.75, 0.55], [1, 0]);

    fx.sprites({
      name: 'hoverMotes',
      sprite: 'mote',
      rate: Math.max(1, fx.p.sparks * 0.65 * fx.intensity),
      life: [0.5, 1.0],
      from: { shape: 'box', w: halfW * 1.85, h: halfH * 1.75, at: [0, baseY + hopH * 0.4] },
      dir: Math.PI * 0.5,
      spread: 0.65,
      speed: [0.16, 0.38],
      drag: 1.8,
      gravity: -1.4,
      wobble: { amp: calm ? 0.015 : 0.055, freq: 1.4 },
      size: pixel ? [0.065, 0.1] : [0.055, 0.095],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: moteColor,
      glow: soft ? 0.88 : 0.1,
      close: partClose,
    });
  }

  // ---- 6. Soft bounce light, gentle rebound feel, and crisp UI bounce / release audio.
  fx.light({
    name: 'light',
    color: 'primary',
    pos: [0, baseY + hopH * 0.25],
    intensity: (u) => (calm ? 0.62 : 0.52 + 0.42 * impactAt(u)) * k,
    radius: Math.max(2.2, Math.max(halfW, halfH) * 2.1),
    close: { alpha: fall(0) },
  });

  if (!calm) {
    fx.feel({ at: 0, zoom: 0.016 });
  }
  for (let i = 0; i < cycles; i += 1) {
    fx.sound('pop', {
      at: (i / cycles) * DURATION + 0.01,
      volume: 0.55,
      pitch: 1.2 + (i % 2) * 0.14,
    });
  }
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 1.25 });
}

export default defineEffect({
  id: 'ui.bouncing-bracket-shadow',
  title: 'Bouncing bracket shadow',
  category: 'ui',
  kind: 'hud',
  objects: [],
  use: 'Marks an active hover target, selectable prop or menu card with four lively corner brackets bouncing above a shifting cast shadow; place at the target centre and stop when deselected.',
  find: {
    en: [
      'bouncing bracket shadow', 'bouncing brackets', 'bracket drop shadow', 'hover bracket shadow',
      'floating corner brackets', 'target bracket bounce', 'ui selection shadow', 'elastic frame shadow',
    ],
    zh: ['弹跳括号阴影', '弹跳边框投影', '四角框投影', '跳动选中框', '浮动角标阴影', '界面框投影'],
  },
  events: ['ui.target', 'objective'],
  timing: 'loop',
  duration: DURATION,
  release: RELEASE,
  attack: 0.06,
  extent: 2.75,
  extentMax: 5.1,
  elemental: true,
  params: {
    boxSize: {
      default: 1.25, min: 0.7, max: 1.95,
      about: 'Half-size of the bouncing corner bracket frame in units.',
    },
    aspect: {
      default: 1.15, min: 0.7, max: 1.6,
      about: 'Width-to-height ratio of the bracket frame: 1 is square, 1.6 wide, 0.7 tall.',
    },
    bounceHeight: {
      default: 0.68, min: 0.2, max: 1.1,
      about: 'Peak vertical distance the brackets lift above their cast shadow on each bounce, in units.',
    },
    bounces: {
      default: 2, min: 1, max: 4,
      about: 'Number of elastic bounces completed during each two-second loop.',
    },
    shadowOffset: {
      default: 0.52, min: 0.18, max: 0.9,
      about: 'How far across and below the cast bracket shadow separates from the bouncing frame.',
    },
    armLength: {
      default: 0.36, min: 0.18, max: 0.54,
      about: 'Length of each L-shaped corner bracket arm as a share of the shorter frame side.',
    },
    thickness: {
      default: 1.0, min: 0.55, max: 1.65,
      about: 'Stroke weight of the bouncing corner brackets and their cast shadow arms.',
    },
    sparks: {
      default: 10, min: 0, max: 24,
      about: 'Rebound sparks and buoyant hover motes emitted around each bounce; 0 for none.',
    },
  },
  variants: {
    arcadeHover: {
      about: 'A punchy electric cyan-lime hover marker with high springy hops, crisp rebound echoes and lively sparks.',
      colors: ['#2ef2ff', '#1b4a8c', '#b4ff3b'],
      params: { bounceHeight: 0.88, bounces: 3, shadowOffset: 0.65, sparks: 18 },
    },
    heavyDrop: {
      about: 'A bold amber-crimson target frame making one weighty, high-contrast bounce per loop over a deep shadow.',
      colors: ['#ff9e2c', '#7a1c38', '#ffe066'],
      speed: 0.78,
      params: { bounces: 1, thickness: 1.5, shadowOffset: 0.78, bounceHeight: 0.72 },
    },
    stealthShadow: {
      about: 'A sleek indigo-violet low-profile bracket hovering softly above a long cast shadow with no sparks or motes.',
      colors: ['#9b7dff', '#2c1e66', '#d8c4ff'],
      params: { bounceHeight: 0.28, shadowOffset: 0.72, thickness: 0.7, sparks: 0 },
      parts: { reboundSparks: { off: true }, hoverMotes: { off: true } },
    },
    wideBanner: {
      about: 'A wide golden-coral selection frame for horizontal cards, bouncing briskly with ground shadow pads switched off.',
      colors: ['#ffd24a', '#99334d', '#ff7066'],
      params: { aspect: 1.55, boxSize: 1.55, bounces: 3, armLength: 0.28 },
      parts: { groundShadow: { off: true } },
    },
    miniTarget: {
      about: 'A compact emerald-mint square reticle with rapid playful hops and snug arms for small inventory items.',
      colors: ['#3ef58d', '#146648', '#d4ffea'],
      scale: 0.74,
      params: { aspect: 1.0, armLength: 0.48, bounces: 4, shadowOffset: 0.32 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
