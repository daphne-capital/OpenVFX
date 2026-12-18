import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { towelFold, towelSheen } from '../../shapes/ambient-pool-towel-stack-fold.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'towelSize' | 'foldDepth' | 'cornerCount' | 'clothSheen' | 'stackLayers' | 'pullSpeed' | 'lint' | 'glints';

const DURATION = 1.15;
const ROOM = 1.22;
const UP = Math.PI / 2;

/** Clean entry and plush settle exit envelope (0.2 -> 1 -> 0 by u = 0.94 so flat themes end with zero ghost). */
function towelEnvelope(u: number, calm: boolean): number {
  if (u < 0.1) {
    const t = u / 0.1;
    return 0.22 + 0.78 * (calm ? ease.outCubic(t) : ease.outBack(t));
  }
  if (u < 0.74) return 1;
  if (u < 0.94) {
    return 1 - ease.in(clamp01((u - 0.74) / 0.2));
  }
  return 0;
}

/** Both full and reduced-motion versions share one builder; `calm` steadies the landing squash and camera punch while keeping the corner tuck clear. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.towelSize;
  const depth = fx.p.foldDepth;
  const corners = Math.round(fx.p.cornerCount);
  const sheen = fx.p.clothSheen;
  const layers = Math.round(fx.p.stackLayers);
  const speed = fx.p.pullSpeed;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = soft && fx.look.backdrop === 'light' ? 1 : 0;

  // Corner tuck timing: starts briskly at u = 0.10, lands cleanly at tuckU (0.28..0.56).
  const tuckStartU = 0.1;
  const tuckU = Math.min(0.56, Math.max(0.28, tuckStartU + 0.3 / speed));
  const tuckT = tuckU * DURATION;

  const foldProgress = (u: number): number => {
    if (u <= tuckStartU) return 0;
    if (u >= tuckU) return 1;
    return ease.inOut((u - tuckStartU) / Math.max(0.01, tuckU - tuckStartU));
  };

  // Faint fold shadow peaks as the corner tucks under and fades softly as the cloth settles flat on the desk.
  const foldShadow = (u: number): number => {
    if (u <= tuckStartU) return 0;
    if (u < tuckU) return ease.out((u - tuckStartU) / Math.max(0.01, tuckU - tuckStartU));
    const settle = clamp01((u - tuckU) / Math.max(0.05, 0.78 - tuckU));
    return 1 - 0.8 * ease.out(settle);
  };

  // Plush terry cushion landing squash right as the tucked corner settles flat.
  const cushionSquash = (u: number): number => {
    if (calm || u < tuckU || u > tuckU + 0.18) return 0;
    const t = (u - tuckU) / 0.18;
    return Math.sin(t * Math.PI) * 0.08;
  };

  const quad = S * 1.12;
  const sizeW = (u: number): number => quad * (1 + cushionSquash(u));
  const sizeH = (u: number): number => quad * (1 - cushionSquash(u) * 1.15);

  // ---- 1. Soft Desk Settle Ripple expanding underneath the towel stack as it lands flat
  const ringDur = Math.min(0.36, DURATION * 0.94 - tuckT);
  const ringQuad = S * 1.32 * (flat ? 1 : ROOM);
  const ringScale = flat ? 1 : 1 / ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'settleRing',
      at: tuckT,
      dur: ringDur,
      space: 'ground',
      pos: [0, -0.18 * quad],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: ramp(0.56, 0.96, ease.outCubic), width: ramp(0.08 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'settleRing',
      at: tuckT,
      dur: ringDur,
      space: 'ground',
      pos: [0, -0.18 * quad],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.45,
      alpha: fall(0.22, ease.out),
      p: {
        radius: ramp(0.56 * ringScale, 0.96 * ringScale, ease.outCubic),
        width: ramp(0.10 * ringScale, 0.022 * ringScale, ease.out),
      },
    });
  }

  // ---- 2. Stacked Striped Cabana Terry Towel with True Reflected Corner Tuck
  fx.shape(towelFold, {
    name: 'towel',
    size: [sizeW, sizeH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.44 : 0.1,
    alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0.35], [0.06, 1], [0.88, 1], [0.95, 0]),
    p: {
      fold: foldProgress,
      depth,
      corners,
      layers,
      shadow: foldShadow,
      scale: (u) => towelEnvelope(u, calm),
      solid: flat ? 1 : 0,
      onLight,
    },
  });

  // Warm poolside sunlight attached to the towel part.
  fx.light({
    name: 'towel',
    color: 'primary',
    intensity: keys([0, 0.2], [0.22, 0.65], [0.74, 0.45], [0.94, 0]),
    radius: S * 2.8,
  });

  // ---- 3. Sunlit Cloth Sheen Sweep, Woven Accent Hem & Diagonal Fold-Crease Highlight
  const sweepPos = (u: number): number => {
    const t = clamp01((u - tuckStartU * 0.8) / 0.72);
    return -1.15 + 2.3 * ease.inOut(t) + (phase - 0.5) * 0.18;
  };

  fx.shape(towelSheen, {
    name: 'sheen',
    size: [sizeW, sizeH],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.85 : 0.2,
    alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0.25], [0.08, 1], [0.86, 1], [0.95, 0]),
    p: {
      fold: foldProgress,
      depth,
      corners,
      layers,
      sweep: sweepPos,
      sheen,
      scale: (u) => towelEnvelope(u, calm),
      solid: flat ? 1 : 0,
      onLight,
    },
  });

  // ---- 4. Quick Attendant Corner-Pull Air Swish Ribbon(s) arcing along the tucking corner
  const swishDur = Math.max(0.22, tuckT - 0.04);
  const swishW = (0.065 + 0.032 * depth) * (flat ? 1.15 : 1) * (S / 1.35);
  const sides = corners >= 2 ? [1, -1] : [1];
  for (const side of sides) {
    fx.ribbon({
      name: 'pullSwish',
      at: 0.06,
      dur: swishDur,
      path: (s, u): Vec2 => {
        const arch = Math.sin(s * Math.PI) * 0.22 * quad;
        const x = side * quad * (0.76 - (0.34 + 0.22 * depth) * s);
        const y = quad * (0.52 - (0.28 + 0.18 * depth) * s) + arch * (1 - 0.4 * u);
        return [x, y];
      },
      head: ramp(0.08, 1, ease.outCubic),
      tail: keys([0, 0], [0.45, 0], [0.96, 1]),
      width: (u) => (u > 0.96 ? 0 : swishW * (1 - 0.55 * ease.in(u))),
      taper: (s) => 0.15 + 0.85 * Math.sin(s * Math.PI),
      color: ['core', 'accent', 'primary'],
      alpha: flat ? (u) => (u < 0.96 ? 1 : 0) : keys([0, 0.3], [0.18, 0.92], [0.78, 0.78], [0.96, 0]),
      glow: soft ? 0.88 : 0.2,
      segments: 20,
    });
  }

  // ---- 5. Soft Buoyant Cotton Lint Puffs & Motes lifting along the outer towel edges as it settles
  const lintStart = tuckT * 0.88;
  const lintAvail = Math.max(0.24, DURATION * 0.94 - lintStart);
  if (fx.p.lint > 0) {
    const lintCount = fx.p.lint * k;
    const lintEmit = Math.min(0.14, lintAvail * 0.32);
    const lintLife = Math.max(0.16, lintAvail - lintEmit);
    const lintSizeOver = pix ? keys([0, 0.35], [0.22, 1], [0.74, 0.8], [1, 0]) : bump(0.32);
    const lintAlphaOver = pix ? undefined : fade(0.12, 0.44);
    fx.sprites({
      name: 'lint',
      at: lintStart,
      sprite: 'puff',
      count: lintCount * 0.55,
      emit: lintEmit,
      life: [lintLife * 0.58, lintLife],
      from: { shape: 'line', from: [-0.72 * quad, -0.44 * quad], to: [0.72 * quad, -0.44 * quad] },
      dir: UP,
      spread: 1.2,
      speed: [0.28 * S, 0.72 * S],
      gravity: -1.25 * S,
      drag: 2.3,
      size: [0.075 * S, 0.125 * S],
      sizeOver: lintSizeOver,
      alpha: soft ? 0.52 : 1,
      alphaOver: lintAlphaOver,
      wobble: calm ? { amp: 0.015, freq: 0.6 } : { amp: 0.08, freq: 1.2 },
      color: ['core', 'secondary', 'primary'],
      glow: soft ? 0.45 : 0.05,
    });
    fx.sprites({
      name: 'lint',
      at: lintStart + 0.02,
      sprite: 'mote',
      count: lintCount * 0.45,
      emit: lintEmit,
      life: [lintLife * 0.55, lintLife * 0.95],
      from: { shape: 'line', from: [-0.68 * quad, 0.44 * quad], to: [0.68 * quad, 0.44 * quad] },
      dir: UP,
      spread: 1.0,
      speed: [0.22 * S, 0.58 * S],
      gravity: -1.4 * S,
      drag: 2.0,
      size: [0.05 * S, 0.085 * S],
      sizeOver: lintSizeOver,
      alphaOver: lintAlphaOver,
      wobble: calm ? { amp: 0.015, freq: 0.6 } : { amp: 0.07, freq: 1.1 },
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.78 : 0.16,
    });
  }

  // ---- 6. Poolside Sun Glints sparkling cleanly along the pressed fold crease
  const glintStart = tuckT;
  const glintAvail = Math.max(0.22, DURATION * 0.94 - glintStart);
  if (fx.p.glints > 0) {
    const glintCount = fx.p.glints * k;
    const glintEmit = Math.min(0.1, glintAvail * 0.28);
    const glintLife = Math.max(0.16, glintAvail - glintEmit);
    const glintAlphaOver = pix ? undefined : fade(0.06, 0.4);
    fx.sprites({
      name: 'glints',
      at: glintStart,
      sprite: 'flare',
      count: glintCount * 0.65,
      emit: glintEmit,
      life: [glintLife * 0.55, glintLife],
      from: { shape: 'line', from: [0.12 * quad, 0.36 * quad], to: [0.64 * quad, -0.08 * quad] },
      dir: UP,
      spread: 1.5,
      speed: [0.55 * S, 1.35 * S],
      gravity: 2.2 * S,
      drag: 3.4,
      size: [0.1 * S, 0.165 * S],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.75, 0.8], [1, 0]) : bump(0.32),
      alphaOver: glintAlphaOver,
      spin: calm ? 0 : [-2.6, 2.6],
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.95 : 0.2,
    });
    fx.sprites({
      name: 'glints',
      at: glintStart + 0.02,
      sprite: 'spark',
      count: glintCount * 0.35,
      emit: glintEmit,
      life: [glintLife * 0.5, glintLife * 0.88],
      from: { shape: 'box', w: quad * 0.95, h: quad * 0.45, at: [0.15 * quad, 0.14 * quad] },
      dir: UP,
      spread: 1.8,
      speed: [0.9 * S, 1.8 * S],
      gravity: 2.8 * S,
      drag: 4.0,
      size: [0.048 * S, 0.075 * S],
      aspect: [1.8, 2.8],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.8], [1, 0]) : fall(0.35),
      alphaOver: glintAlphaOver,
      color: ['accent', 'core'],
      glow: soft ? 1 : 0.2,
    });
  }

  // ---- Audio and soft tactile feel
  fx.sound('whoosh', { at: 0.08, volume: 0.46, pitch: 1.08 });
  fx.sound('pop', { at: tuckT, volume: 0.4, pitch: 0.88 });
  fx.sound('sparkle', { at: tuckT + 0.06, volume: 0.34, pitch: 1.16 });
  if (!calm) {
    fx.feel({ at: tuckT, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'ambient.pool-towel-stack-fold',
  title: 'Pool Towel Stack Fold',
  category: 'ambient',
  kind: 'peel',
  objects: ['towel'],
  use: 'A thick striped cabana terry towel tucks its corner cleanly under with a soft crease, fading fold shadow, sweeping sun sheen and gentle cotton lint as it settles flat.',
  find: {
    en: ['pool towel', 'towel fold', 'cabana towel', 'terry cloth', 'corner tuck', 'folded stack', 'linen fold', 'poolside'],
    zh: ['泳池毛巾', '叠毛巾', '毛巾折角', '浴巾堆叠', '织物折叠'],
  },
  events: ['land', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  extentMax: 3.1,
  elemental: true,
  source: 'pool-towel-stack-fold/cabana-terry-corner-tuck',
  params: {
    towelSize: { default: 1.35, min: 0.8, max: 1.95, about: 'Overall width and scale of the folded poolside towel stack, in units.' },
    foldDepth: { default: 1, min: 0.35, max: 1.75, about: 'How deeply the terry towel corner pulls and tucks across the cloth.' },
    cornerCount: { default: 1, min: 1, max: 2, about: 'Number of towel corners tucked in: 1 folds the top-right corner, 2 tucks both top corners symmetrically.' },
    clothSheen: { default: 1, min: 0.3, max: 2, about: 'Brightness and breadth of the sunlit cloth sheen and crease glow gliding across the terry.' },
    stackLayers: { default: 3, min: 1, max: 5, about: 'Number of thick folded towel layers stacked along the lower edge; rounded to a whole number.' },
    pullSpeed: { default: 1, min: 0.55, max: 1.75, about: 'How briskly the pool attendant pulls and tucks the towel corner flat.' },
    lint: { default: 10, min: 0, max: 26, about: 'Soft cotton lint puffs and motes lifting off the terry cloth as it lands; 0 for none.' },
    glints: { default: 10, min: 0, max: 26, about: 'Poolside sun glints sparkling along the pressed fold crease; 0 for none.' },
  },
  variants: {
    cabanaStripe: {
      about: 'Classic azure-and-coral resort cabana towel: deep double-corner tuck with bright poolside sheen and lush glints.',
      colors: ['#38c4ff', '#1c5d99', '#ff7b54'],
      params: { cornerCount: 2, foldDepth: 1.4, clothSheen: 1.6, stackLayers: 4, glints: 20 },
    },
    spaStack: {
      about: 'A tall sage-and-cream spa towel tower: five plush layers folding slowly with soft drifting lint and no settle ring.',
      colors: ['#74d9a6', '#2c6e58', '#ffe999'],
      speed: 0.78,
      params: { stackLayers: 5, towelSize: 1.6, pullSpeed: 0.7, lint: 22, glints: 6 },
      parts: { settleRing: { off: true } },
    },
    sunWarm: {
      about: 'A golden-terracotta sun-warmed bath sheet: brisk single-corner tuck, radiant sheen sweep and sparkling crease.',
      colors: ['#ffbd4a', '#b84c28', '#fff29c'],
      speed: 1.2,
      params: { pullSpeed: 1.5, clothSheen: 1.8, foldDepth: 1.25, glints: 22 },
    },
    handTowel: {
      about: 'A neat compact lavender hand towel: thin two-layer fold with gentle crisp tuck and no airborne lint.',
      colors: ['#b89eff', '#553c9a', '#7cf0d8'],
      volume: 0.65,
      params: { towelSize: 0.9, stackLayers: 2, foldDepth: 0.7, lint: 0, glints: 8 },
      parts: { lint: { off: true } },
    },
    stripedClothFold: {
      about: 'Bold crimson-and-navy striped cloth making crisp double corner folds with sweeping sheen and air ripples.',
      colors: ['#e06055', '#243a6b', '#cfe6ff'],
      speed: 1.2,
      glow: 0.45,
      params: { towelSize: 1.48, stackLayers: 1, cornerCount: 2, foldDepth: 0.92, clothSheen: 1.05, pullSpeed: 1.4, lint: 0, glints: 0 },
      parts: {
        lint: { off: true },
        glints: { off: true },
        pullSwish: { size: 1.2, colors: ['#e8f4ff', '#6aa6e8', '#ffffff'] },
        settleRing: { colors: ['#9ec8f5', '#3c6299', '#e8f4ff'] },
      },
    },
    wetClothFold: {
      about: 'A heavy waterlogged slate-blue cloth folding slowly with distinct diagonal creases, glossy wet sheen, and cool water glints.',
      colors: ['#2d647d', '#1c4459', '#99ecff'],
      speed: 0.78,
      glow: 0.45,
      params: { towelSize: 1.32, stackLayers: 1, cornerCount: 2, foldDepth: 1, clothSheen: 1.1, pullSpeed: 0.68, lint: 0, glints: 12 },
      parts: { lint: { off: true }, settleRing: { colors: ['#5cb8e6', '#2a6c94', '#a8f0ff'] } },
    },
    rubyPlumSheen: {
      about: 'A plush ruby-and-plum fabric swatch with a broad luminous ruby-rose sheen shifting smoothly across the cloth.',
      colors: ['#a8143c', '#42124c', '#e64d80'],
      speed: 0.74,
      glow: 0.55,
      params: { towelSize: 1.7, stackLayers: 1, cornerCount: 1, foldDepth: 0.35, clothSheen: 2, pullSpeed: 0.55, lint: 0, glints: 0 },
      parts: { settleRing: { off: true }, pullSwish: { off: true }, lint: { off: true }, glints: { off: true } },
    },
    silverSheetFold: {
      about: 'A shiny metallic silver sheet folding flat with a bright sweeping chrome sheen and crisp specular glints.',
      colors: ['#c4cedb', '#525f70', '#eef5ff'],
      speed: 1.15,
      glow: 0.65,
      params: { towelSize: 1.45, stackLayers: 1, cornerCount: 2, foldDepth: 1.15, clothSheen: 1.7, pullSpeed: 1.25, lint: 0, glints: 18 },
      parts: {
        lint: { off: true },
        pullSwish: { colors: ['#ffffff', '#dce6f2', '#9fb0c4'] },
        settleRing: { colors: ['#e4edf7', '#7b8a9c', '#ffffff'] },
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
