import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  deskLightRim,
  growingPaperPile,
  pileCastShadow,
  pileGroundShadow,
} from '../../shapes/shadow-growing-paper-pile.ts';

type Params =
  | 'stackHeight'
  | 'stackWidth'
  | 'length'
  | 'lightAngle'
  | 'softness'
  | 'skew'
  | 'sheets'
  | 'dust';

// 3.0 s one-shot: exact whole number of frames in stepped themes (45 at 15 fps toon, 36 at 12 fps pixel).
const DURATION = 3;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const k = fx.intensity;
  const kk = 0.88 + 0.12 * Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const h = p.stackHeight * kk;
  const w = p.stackWidth * kk;
  const len = p.length * kk;
  const ang = (p.lightAngle * Math.PI) / 180;
  const softness = p.softness;
  const skew = p.skew;

  // Seeded variation so different seeds shift the stack's sway and shadow breath.
  const swaySign = fx.rand.sign();
  const swayPhase = fx.rand.range(0, TAU);
  const breathAmp = calm ? 0 : fx.rand.range(0.08, 0.2);

  // Accumulation curve: grows steadily from 0 to 1.0 over 0..0.75 so every frame clearly climbs higher.
  const grow = (u: number): number => {
    if (u <= 0.004 || u >= 0.895) return 0;
    if (u < 0.75) {
      const t = (u - 0.004) / 0.746;
      const steady = Math.pow(t, 0.9);
      const stepPulse = calm ? 0 : Math.sin(t * 8 * TAU) * 0.012 * (1 - t * 0.4);
      return Math.min(1, Math.max(0.015, steady + stepPulse));
    }
    return 1;
  };

  // Clean shrink-out envelope: 1 through peak hold, then retracts smoothly to 0 by 0.895 so flat themes never ghost.
  const exit = (u: number): number => {
    if (u <= 0.004 || u >= 0.895) return 0;
    if (u <= 0.8) return 1;
    return Math.max(0, 1 - ease.in((u - 0.8) / 0.095));
  };

  const active = (u: number): number => grow(u) * exit(u);

  // Gentle shadow sway as the virtual light breathes and upper sheets settle.
  const shadowSway = (u: number): number => {
    if (calm) return 0;
    return Math.sin(u * 2.5 * TAU + swayPhase) * swaySign * (0.28 + breathAmp);
  };

  // Keep flat themes opaque until geometry shrinks away to prevent ghosting or pixel checkerboards.
  const shapeAlpha = flat
    ? keys([0, 0], [0.02, 1], [0.885, 1], [0.898, 0])
    : keys([0, 0], [0.04, 0.95], [0.8, 0.95], [0.895, 0]);

  const own = (part: string): boolean => fx.recoloured(part, true);
  const pileMain: Role = own('paperPile') ? 'primary' : 'core';
  const rimHot: Role = own('lightRim') ? 'primary' : 'core';
  const sheetPlain: Role = own('fallingSheets') ? 'primary' : 'core';

  // ---- 1. Ground-plane contact shadow anchored directly beneath the paper pile base.
  const gsShift = 0.22 * Math.sin(ang);
  fx.shape(pileGroundShadow, {
    name: 'groundShadow',
    space: 'ground',
    pos: [0.16 * w * Math.sin(ang), -0.04],
    size: [
      (u) => (active(u) <= 0.004 ? 0.001 : (0.76 * w + 0.34) * (0.35 + 0.65 * grow(u)) * exit(u)),
      (u) => (active(u) <= 0.004 ? 0.001 : (0.42 * w + 0.18) * (0.35 + 0.65 * grow(u)) * exit(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: shapeAlpha,
    glow: soft ? 0.14 : 0,
    p: { grow: active, softness, shift: gsShift },
  });

  // ---- 2. Cast shadow: eight foreshortened paper-tier silhouettes stretching across the desk as the stack climbs.
  const sAng = Math.sin(ang);
  const cAng = Math.cos(ang);
  const dirRawX = 0.32 + 0.95 * sAng;
  const dirRawY = 0.34 * cAng - 0.24 * sAng;
  const dirMag = Math.hypot(dirRawX, dirRawY) || 1;
  const dirX = dirRawX / dirMag;
  const dirY = dirRawY / dirMag;
  const fullLen = len * (0.68 + 0.32 * (h / 1.45));
  const pad = 0.56 * w + 0.4 * softness + 0.28;
  const minX = Math.min(0, dirX * fullLen) - pad;
  const maxX = Math.max(0, dirX * fullLen) + pad;
  const minY = Math.min(0, dirY * fullLen) - pad;
  const maxY = Math.max(0, dirY * fullLen) + pad;
  const csCx = (minX + maxX) * 0.5;
  const csCy = (minY + maxY) * 0.5;
  const csW = (maxX - minX) * 0.5;
  const csH = (maxY - minY) * 0.5;

  fx.shape(pileCastShadow, {
    name: 'castShadow',
    pos: [csCx, csCy],
    size: [
      (u) => (active(u) <= 0.004 ? 0.001 : csW),
      (u) => (active(u) <= 0.004 ? 0.001 : csH),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: shapeAlpha,
    glow: soft ? 0.18 : 0,
    p: {
      cx: csCx,
      cy: csCy,
      w,
      h,
      len,
      ang,
      grow,
      exit,
      softness,
      skew,
      sway: shadowSway,
    },
  });

  // ---- 3. Directional desk-lamp light beam shining from upper-left onto the growing paper stack.
  const rimAlpha = flat
    ? keys([0, 0], [0.04, 1], [0.875, 1], [0.895, 0])
    : keys([0, 0], [0.1, 0.72], [0.78, 0.68], [0.895, 0]);
  fx.shape(deskLightRim, {
    name: 'lightRim',
    pos: [-0.55 * w - 0.26, 0.7 * h + 0.34],
    size: [
      (u) => (active(u) <= 0.004 ? 0.001 : (0.52 * w + 0.28) * exit(u)),
      (u) => (active(u) <= 0.004 ? 0.001 : (0.52 * h + 0.28) * exit(u)),
    ],
    color: 'accent',
    color2: rimHot,
    color3: 'primary',
    alpha: rimAlpha,
    glow: soft ? 0.6 : 0,
    p: { ang, grow: active, softness },
  });

  // ---- 4. Growing paper pile prop (object): eight stacked sheaves rising from y = 0 with page lines, top cap and tabs.
  const ppW = 0.5 * w * (1 + 0.34 * skew) + 0.34;
  const ppH = 0.5 * h + 0.48;
  const ppCy = ppH - 0.16;
  fx.shape(growingPaperPile, {
    name: 'paperPile',
    pos: [0, ppCy],
    size: [
      (u) => (active(u) <= 0.004 ? 0.001 : ppW),
      (u) => (active(u) <= 0.004 ? 0.001 : ppH),
    ],
    color: pileMain,
    color2: 'primary',
    color3: 'accent',
    alpha: shapeAlpha,
    glow: soft ? 0.16 : 0,
    p: { cx: 0, cy: ppCy, w, h, grow, exit, skew },
  });

  // ---- 5. Falling loose paper sheets fluttering down onto the growing pile under real gravity and wind.
  if (p.sheets >= 1) {
    const totalSheets = p.sheets * k;
    const sheetShrink = keys([0, 0.3], [0.14, 1], [0.76, 0.9], [1, 0]);
    const sheetSize = [0.105 * Math.sqrt(chunk), 0.16 * Math.sqrt(chunk)] as const;
    const emitSheet = (role: Role, share: number): void => {
      fx.sprites({
        name: 'fallingSheets',
        at: 0.04,
        dur: 2.38,
        loop: false,
        sprite: 'square',
        count: totalSheets * share,
        emit: 1.55,
        life: [0.5, 0.74],
        from: { shape: 'box', w: w * 1.1, h: 0.25, at: [0, h + 0.42] },
        dir: -Math.PI / 2,
        spread: calm ? 0.22 : 0.7,
        speed: calm ? [0.08, 0.2] : [0.14, 0.42],
        gravity: 2.35,
        drag: 1.55,
        size: sheetSize,
        aspect: [1.3, 1.55],
        rot: [-0.8, 0.8],
        spin: calm ? 0 : [-3, 3],
        sizeOver: sheetShrink,
        alphaOver: flat ? undefined : keys([0, 0], [0.14, 0.95], [0.82, 0.9], [1, 0]),
        wobble: { amp: calm ? 0 : 0.1, freq: 2.6 },
        color: role,
        glow: soft ? 0.18 : 0,
      });
    };
    emitSheet('primary', 0.45);
    emitSheet('accent', 0.3);
    emitSheet(sheetPlain, 0.25);
  }

  // ---- 6. Paper dust puffs and motes kicked up at the desk base as the stack settles.
  if (p.dust >= 1) {
    const dustCount = p.dust * k;
    const dustShrink = keys([0, 0.35], [0.22, 1], [0.75, 0.72], [1, 0]);
    fx.sprites({
      name: 'dust',
      at: 0.16,
      dur: 2.42,
      loop: false,
      sprite: 'puff',
      count: dustCount * 0.55,
      emit: 1.55,
      life: [0.44, 0.74],
      from: { shape: 'box', w: w * 1.2, h: 0.16, at: [0.24 * sAng, 0.12] },
      dir: 0.45,
      spread: 1.5,
      speed: calm ? [0.1, 0.32] : [0.24, 0.78],
      gravity: -0.35,
      drag: 2.4,
      size: [0.1, 0.18],
      sizeOver: dustShrink,
      alphaOver: flat ? undefined : keys([0, 0], [0.18, 0.56], [1, 0]),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.24 : 0,
    });
    fx.sprites({
      name: 'dust',
      at: 0.22,
      dur: 2.36,
      loop: false,
      sprite: 'mote',
      count: dustCount * 0.45,
      emit: 1.5,
      life: [0.46, 0.78],
      from: { shape: 'box', w: w * 1.15, h: 0.45, at: [-0.15, 0.35 * h] },
      dir: Math.PI / 2,
      spread: 1.8,
      speed: calm ? [0.06, 0.18] : [0.12, 0.36],
      gravity: -0.25,
      drag: 1.8,
      size: [0.065, 0.12],
      sizeOver: dustShrink,
      alphaOver: flat ? undefined : keys([0, 0], [0.22, 0.8], [1, 0]),
      color: ['accent', 'primary'],
      glow: soft ? 0.5 : 0,
    });
  }

  // ---- Audio & subtle feel ----
  if (!calm) {
    fx.feel({ at: 1.65, shake: 0.06 });
  }
  fx.sound('whoosh', { at: 0.1, volume: 0.28, pitch: 1.25 });
  fx.sound('rise', { at: 0.45, volume: 0.24, pitch: 0.88 });
  fx.sound('hit', { at: 1.65, volume: 0.26, pitch: 0.72 });
}

export default defineEffect({
  id: 'shadow.growing-paper-pile',
  title: 'Growing paper pile shadow',
  category: 'shadow',
  kind: 'shadow',
  objects: ['paperPile'],
  use: 'Place at the base of a desk or floor spot where an accumulating stack of papers casts a lengthening shadow across the surface.',
  find: {
    en: [
      'growing paper pile shadow',
      'lengthening paper stack shadow',
      'rising paperwork shadow',
      'accumulating documents cast shadow',
      'office pile shadow',
      'looming paper stack',
    ],
    zh: [
      '增长的纸堆阴影',
      '文件堆拉长影子',
      '纸张堆积投影',
      '办公文件阴影',
      '越堆越高的纸影',
    ],
  },
  events: ['item.drop', 'ui.error'],
  timing: 'once',
  duration: DURATION,
  extent: 2,
  extentMax: 3.6,
  center: [0.48, 0.72],
  elemental: true,
  params: {
    stackHeight: { default: 1.45, min: 0.75, max: 2.15, about: 'Peak height the paper pile grows to, in units.' },
    stackWidth: { default: 0.92, min: 0.55, max: 1.35, about: 'Width of the stacked paper sheets, in units.' },
    length: { default: 1.85, min: 0.85, max: 2.9, about: 'How far the cast shadow stretches across the surface at peak height, in units.' },
    lightAngle: { default: 48, min: 15, max: 75, about: 'Angle of the virtual light in degrees from vertical: low casts steeply behind, high stretches far right.' },
    softness: { default: 0.32, min: 0.08, max: 0.72, about: 'Edge softness and penumbra spread of the cast shadow.' },
    skew: { default: 0.38, min: 0.08, max: 0.85, about: 'How crooked and staggered the stacked paper tiers lean as they pile up.' },
    sheets: { default: 18, min: 0, max: 36, about: 'Loose sheets fluttering down onto the growing pile; 0 for none.' },
    dust: { default: 12, min: 0, max: 26, about: 'Paper dust puffs and motes raised as the stack settles; 0 for none.' },
  },
  variants: {
    fallingObject: {
      about: 'A soft rectangular shadow expands at the landing spot of a falling crate.',
      colors: ['#39394b', '#030309', '#656577', '#77778a'],
      speed: 2.4,
      glow: 0,
      params: { stackWidth: 0.65, stackHeight: 0.75, length: 0.85, skew: 0.08, lightAngle: 56, softness: 0.5, sheets: 0, dust: 0 },
      parts: {
        groundShadow: { size: 2.35 },
        castShadow: { size: 0.15, colors: ['#16151e', '#030309', '#252532'] },
        paperPile: { off: true },
        lightRim: { off: true },
      },
    },
    overtime: {
      about: 'Warm late-night desk lamp casting a very long, crooked shadow from a towering stack of overtime paperwork.',
      colors: ['#ffbe55', '#3d2247', '#ffe299', '#fff7e0'],
      params: { stackHeight: 2, length: 2.75, lightAngle: 70, skew: 0.78, sheets: 28 },
    },
    tidy: {
      about: 'Short, neatly aligned stack under steep overhead light with a compact shadow and no dust.',
      params: { stackHeight: 0.9, stackWidth: 0.78, length: 1.05, lightAngle: 18, skew: 0.1, softness: 0.12, sheets: 8, dust: 0 },
    },
    urgent: {
      about: 'Fast-growing crimson-flagged backlog pile with wide sheets, heavy falling pages and dense dust.',
      colors: ['#ff4d5a', '#4a1228', '#ff9e44', '#fff0e6'],
      speed: 1.45,
      params: { stackHeight: 1.85, stackWidth: 1.2, sheets: 34, dust: 20 },
    },
    blueprint: {
      about: 'Crisp cool-blue architectural plans casting a sharp shadow with no dust or ground contact haze.',
      colors: ['#47b8ff', '#102a5c', '#9be7ff', '#e8f9ff'],
      params: { stackWidth: 1.22, skew: 0.16, softness: 0.14, dust: 0 },
      parts: { groundShadow: { off: true } },
    },
    looming: {
      about: 'Slow-motion towering violet shadow dominating a narrow paper column with wide soft penumbra.',
      colors: ['#8c6bff', '#1c1138', '#d4b8ff', '#f5eeff'],
      speed: 0.65,
      params: { stackHeight: 2.1, stackWidth: 0.72, length: 2.8, lightAngle: 62, softness: 0.58 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
