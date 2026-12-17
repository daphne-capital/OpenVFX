import { bump, clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  blueprintComponent,
  blueprintFrame,
  calloutReticle,
  explodedGuides,
} from '../../shapes/tech-blueprint-exploded-parts.ts';

type Params =
  | 'partCount'
  | 'separation'
  | 'partScale'
  | 'axisAngle'
  | 'lineWeight'
  | 'dashDensity'
  | 'explodeSpeed'
  | 'draftSparks';

const DURATION = 1.8;

interface PartLayout {
  readonly dir: Vec2;
  readonly distMul: number;
  readonly kind: number;
  readonly size: readonly [number, number];
  readonly accentCore: boolean;
  readonly delay: number;
  readonly spinMul: number;
}

/** Mechanical blueprint sub-parts arranged along the primary, perpendicular and diagonal exploded axes. */
const OUTER_LAYOUTS: readonly PartLayout[] = [
  // Front flanged faceplate (+main axis)
  { dir: [1, 0], distMul: 1.0, kind: 1, size: [0.34, 0.42], accentCore: false, delay: 0.0, spinMul: 0 },
  // Rear ribbed casing cap (-main axis)
  { dir: [-1, 0], distMul: 1.0, kind: 2, size: [0.36, 0.42], accentCore: true, delay: 0.03, spinMul: 0 },
  // Upper notched gear collar (+perp axis)
  { dir: [0, 1], distMul: 0.74, kind: 3, size: [0.32, 0.32], accentCore: false, delay: 0.06, spinMul: 0.75 },
  // Lower manifold bracket (-perp axis)
  { dir: [0, -1], distMul: 0.74, kind: 4, size: [0.36, 0.26], accentCore: true, delay: 0.09, spinMul: 0 },
  // Upper-right auxiliary collar (+diag)
  { dir: [0.82, 0.57], distMul: 0.86, kind: 3, size: [0.23, 0.23], accentCore: true, delay: 0.11, spinMul: -1.0 },
  // Lower-left auxiliary faceplate (-diag)
  { dir: [-0.82, -0.57], distMul: 0.86, kind: 1, size: [0.24, 0.28], accentCore: false, delay: 0.13, spinMul: 0 },
];

function rotateVec(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
}

/** Shared builder for normal and reduced-motion versions (`calm` reduces overshoot, gear spin and spark burst). */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.partCount);
  const sep = fx.p.separation;
  const pScale = fx.p.partScale;
  const tilt = fx.p.axisAngle;
  const weight = fx.p.lineWeight;
  const dashes = fx.p.dashDensity;
  const spd = fx.p.explodeSpeed;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Timeline windows inside [0, 1] of activeDur; everything cleanly closes to 0 before u = 0.86 (clean even in 12fps pixel).
  const activeDur = DURATION;
  const expandEnd = clamp01(0.46 / Math.pow(spd, 0.45));
  const closeStart = 0.70;
  const closeEnd = 0.84;

  // Seeded subtle variation in axis tilt and part spacing
  const seedTilt = fx.rand.range(-0.045, 0.045);
  const seedSpread = fx.rand.range(0.96, 1.04);
  const axis = tilt + seedTilt;

  const closeScale = (u: number): number => {
    if (u < closeStart) return 1;
    if (u < closeEnd) return 1 - ease.inCubic((u - closeStart) / (closeEnd - closeStart));
    return 0;
  };

  const openOnly = (u: number): number => (u < 0.06 ? ease.outCubic(u / 0.06) : 1);

  const flatAlpha = keys([0, 1], [closeEnd, 1], [closeEnd + 0.01, 0], [1, 0]);
  const softAlpha = (peak: number) => keys([0, peak], [closeStart, peak], [closeEnd, 0], [1, 0]);

  const explodeCurve = (u: number, delay: number): number => {
    const t0 = 0.06 + delay * (0.65 / Math.sqrt(spd));
    const t1 = Math.min(0.64, t0 + expandEnd);
    if (u <= t0) return 0;
    if (u < t1) {
      const n = (u - t0) / Math.max(0.06, t1 - t0);
      return calm ? ease.outCubic(n) : ease.outBack(n) * 0.94 + ease.outCubic(n) * 0.06;
    }
    if (u < closeStart) return 1;
    if (u < closeEnd) {
      const c = (u - closeStart) / (closeEnd - closeStart);
      return 1 - 0.55 * ease.inCubic(c);
    }
    return 0;
  };

  // ---- 1. Technical blueprint drafting frame & grid (`blueprintFrame`)
  // Sized so all separating parts and their callout markers remain comfortably inside the blueprint border.
  const frameHalfW = Math.min(3.15, Math.max(1.75, sep * 1.38 + 0.58 * pScale));
  const frameHalfH = Math.min(2.95, Math.max(1.52, sep * 1.18 + 0.52 * pScale));

  fx.shape(blueprintFrame, {
    name: 'blueprintFrame',
    at: 0,
    dur: activeDur,
    pos: [0, 0],
    size: [(u) => frameHalfW * closeScale(u), (u) => frameHalfH * closeScale(u)],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.38 : 0,
    alpha: flat ? flatAlpha : softAlpha(0.92),
    p: {
      open: openOnly,
      weight,
      grid: dashes,
    },
  });

  // ---- 2. Dashed exploded-view projection axis, parallel rails & dimension arrows (`explodedLines`)
  const guideHalf = Math.min(3.15, sep * 1.38 + 0.38 * pScale);
  const pairs = count >= 5 ? 3 : count >= 3 ? 2 : 1;

  fx.shape(explodedGuides, {
    name: 'explodedLines',
    at: 0.02,
    dur: activeDur - 0.02,
    pos: [0, 0],
    size: [(u) => guideHalf * closeScale(u), (u) => guideHalf * closeScale(u)],
    rot: axis,
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.78 : 0,
    alpha: flat ? flatAlpha : softAlpha(0.95),
    p: {
      reach: (u) => {
        const ex = explodeCurve(u, 0.0);
        return clamp01(ex * 0.76);
      },
      railY: clamp01(0.16 + 0.07 * pScale),
      subReach: (u) => {
        const ex = explodeCurve(u, 0.05);
        return clamp01(ex * 0.60);
      },
      weight,
      dashes,
      pairs,
      open: openOnly,
    },
  });

  // ---- 3. Central mechanical housing core (`coreHousing`) + soft centre light
  // Quad padded by 1.36x to match the shader's margin so rotated silhouettes and halos never clip.
  const coreHalf = 0.42 * 1.36 * pScale;

  fx.shape(blueprintComponent, {
    name: 'coreHousing',
    at: 0.01,
    dur: activeDur - 0.01,
    pos: [0, 0],
    size: [(u) => coreHalf * closeScale(u), (u) => coreHalf * closeScale(u)],
    rot: axis,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.65 : 0,
    alpha: flat ? flatAlpha : softAlpha(0.96),
    p: {
      kind: 0,
      open: openOnly,
      weight,
      spin: calm ? 0 : (u) => 0.14 * Math.sin(u * Math.PI * 1.5),
    },
  });

  fx.light({
    name: 'coreHousing',
    at: 0.02,
    dur: activeDur - 0.14,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => 0.75 * openOnly(u) * closeScale(u),
    radius: guideHalf * 1.15 + 0.8,
  });

  // ---- 4. Separating mechanical blueprint components (`outerParts`)
  const activeLayouts = OUTER_LAYOUTS.slice(0, count);
  for (let i = 0; i < activeLayouts.length; i += 1) {
    const part = activeLayouts[i];
    if (part) {
      const target = rotateVec([part.dir[0] * sep * part.distMul * seedSpread, part.dir[1] * sep * part.distMul * seedSpread], axis);
      const halfW = part.size[0] * 1.36 * pScale;
      const halfH = part.size[1] * 1.36 * pScale;

      fx.shape(blueprintComponent, {
        name: 'outerParts',
        at: 0.02,
        dur: activeDur - 0.02,
        pos: (u): Vec2 => {
          const ex = explodeCurve(u, part.delay);
          return [target[0] * ex, target[1] * ex];
        },
        size: [(u) => halfW * closeScale(u), (u) => halfH * closeScale(u)],
        rot: axis,
        color: 'primary',
        color2: 'secondary',
        color3: part.accentCore ? 'accent' : 'core',
        glow: soft ? 0.68 : 0,
        alpha: flat ? flatAlpha : softAlpha(0.96),
        p: {
          kind: part.kind,
          open: (u) => ease.outCubic(clamp01((u - 0.02) / 0.08)),
          weight,
          spin: calm || part.spinMul === 0
            ? 0
            : (u) => part.spinMul * 0.95 * ease.outCubic(clamp01(u / (expandEnd + 0.25))),
        },
      });
    }
  }

  // ---- 5. Elbowed technical callout leader ribbons (`calloutLines`) & callout reticles (`calloutMarkers`)
  // Two opposing corner callouts keep the draw budget <= 15 even at max partCount (6).
  const calloutIndices = [0, 1];
  const ribbonW = Math.min(0.11, 0.054 * weight * (flat ? Math.min(chunk, 1.3) : 1));
  const calloutStart = Math.min(0.56, 0.16 + 0.24 / Math.sqrt(spd));
  const calloutEndAbs = activeDur * closeEnd;
  const calloutDur = Math.max(0.52, calloutEndAbs - calloutStart);

  // Explicit clean blueprint corner destinations so every leader bends strictly outward at a crisp 45-degree elbow
  const innerW = frameHalfW * 0.78;
  const innerH = frameHalfH * 0.70;
  const calloutTargets: readonly { side: number; anchorOff: Vec2; corner: Vec2 }[] = [
    { side: 1, anchorOff: [-0.04, 0.26], corner: [innerW * 0.70, innerH * 0.86] },
    { side: -1, anchorOff: [0.04, -0.26], corner: [-innerW * 0.70, -innerH * 0.82] },
  ];

  for (let c = 0; c < calloutIndices.length; c += 1) {
    const idx = calloutIndices[c] ?? 0;
    const part = activeLayouts[idx];
    const dest = calloutTargets[c];
    if (part && dest) {
      const base = rotateVec([part.dir[0] * sep * part.distMul * seedSpread, part.dir[1] * sep * part.distMul * seedSpread], axis);
      const side = dest.side;

      const p0: Vec2 = [base[0] + dest.anchorOff[0] * pScale, base[1] + dest.anchorOff[1] * pScale];
      const pEnd: Vec2 = dest.corner;
      const shelfLen = Math.max(0.24, Math.min(0.46, Math.abs(pEnd[0] - p0[0]) * 0.45));
      const elbow: Vec2 = [pEnd[0] - side * shelfLen, pEnd[1]];

      const cAt = calloutStart + c * 0.05;
      const cDur = Math.max(0.45, calloutDur - c * 0.05);

      fx.ribbon({
        name: 'calloutLines',
        at: cAt,
        dur: cDur,
        segments: 16,
        path: (s): Vec2 => {
          if (s < 0.5) {
            const t = s * 2;
            return [p0[0] + (elbow[0] - p0[0]) * t, p0[1] + (elbow[1] - p0[1]) * t];
          }
          const t = (s - 0.5) * 2;
          return [elbow[0] + (pEnd[0] - elbow[0]) * t, elbow[1] + (pEnd[1] - elbow[1]) * t];
        },
        head: ramp(0.06, 1, ease.outCubic),
        tail: keys([0, 0], [0.76, 0], [0.95, 1], [1, 1]),
        width: keys([0, 0], [0.1, ribbonW], [0.78, ribbonW], [0.95, 0], [1, 0]),
        taper: () => 1,
        color: ['core', 'accent', 'primary'],
        alpha: flat ? 1 : keys([0, 0.96], [0.78, 0.96], [0.96, 0], [1, 0]),
        glow: soft ? 0.92 : 0,
      });

      // Callout target reticle with integrated expanding lock-on ring and miniature spec bars
      const retAt = cAt + 0.10;
      const retDur = Math.max(0.38, cDur - 0.10);
      const retSize = (0.29 + 0.05 * pScale) * 1.24 * (flat ? Math.min(chunk, 1.12) : 1);
      const retClose = (u: number): number => (u < 0.74 ? 1 : u < 0.93 ? 1 - ease.inCubic((u - 0.74) / 0.19) : 0);

      fx.shape(calloutReticle, {
        name: 'calloutMarkers',
        at: retAt,
        dur: retDur,
        pos: [pEnd[0] + side * retSize * 0.28, pEnd[1]],
        size: [(u) => retSize * 1.25 * retClose(u), (u) => retSize * 0.95 * retClose(u)],
        color: 'accent',
        color2: 'core',
        color3: 'primary',
        glow: soft ? 0.92 : 0,
        alpha: flat ? keys([0, 1], [0.93, 1], [0.95, 0], [1, 0]) : keys([0, 0.96], [0.74, 0.96], [0.93, 0], [1, 0]),
        p: {
          open: (u) => ease.outCubic(clamp01(u / 0.14)),
          pulse: calm ? 0 : (u) => clamp01(u / 0.42),
          weight,
          side,
        },
      });
    }
  }

  // ---- 6. Blueprint drafting sparks/glints lifting from the separating joints (`draftSparks`)
  const rawSparks = Math.round(fx.p.draftSparks * fx.intensity);
  const sparkCount = calm && rawSparks > 0 ? Math.max(2, Math.round(rawSparks * 0.4)) : rawSparks;
  if (sparkCount >= 1) {
    fx.sprites({
      name: 'draftSparks',
      at: 0.12,
      sprite: 'spark',
      count: sparkCount,
      emit: 0.36,
      life: [0.35, 0.72],
      from: { shape: 'ring', r: Math.max(0.22, sep * 0.35) },
      speed: calm ? [0.45, 0.95] : [0.85, 2.05],
      gravity: -2.4,
      drag: 1.8,
      rot: 'velocity',
      size: [0.055, 0.095],
      aspect: [1.6, 3.0],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.7, 0.8], [1, 0]) : bump(0.22),
      alphaOver: flat ? undefined : fade(0.08, 0.36),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.95 : 0,
    });
  }

  // ---- 7. Subtle precision camera feel and mechanical/drafting sounds
  if (!calm) {
    fx.feel({ at: 0.14, shake: Math.min(0.1, 0.04 * k), zoom: 0.01 });
  }
  fx.sound('sweep', { at: 0.04, pitch: 1.12, volume: 0.44 });
  fx.sound('pop', { at: Math.min(0.65, 0.14 + expandEnd * 0.65), pitch: 1.32, volume: 0.38 });
  fx.sound('sparkle', { at: calloutStart + 0.1, pitch: 1.18, volume: 0.32 });
}

export default defineEffect({
  id: 'tech.blueprint-exploded-parts',
  title: 'Blueprint exploded parts',
  category: 'tech',
  use: 'An engineering blueprint assembly separates into floating mechanical parts linked by dashed exploded-view projection lines and callout markers. Play it centred on an item, machine or crafting panel when inspecting or upgrading.',
  find: {
    en: [
      'blueprint parts separating with lines',
      'exploded view',
      'blueprint',
      'exploded diagram',
      'schematic',
      'technical drawing',
      'cad assembly',
      'parts separating',
      'projection lines',
      'mechanical blueprint',
      'callout lines',
      'engineering diagram',
    ],
    zh: ['蓝图零件分解', '爆炸图', '工程蓝图', '零件分离', '虚线引导', '机械分解图', '图纸标注', '结构拆解'],
  },
  events: ['ui.select', 'ui.confirm', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  extentMax: 3.6,
  elemental: true,
  kind: 'hud',
  objects: [],
  params: {
    partCount: { default: 4, min: 2, max: 6, about: 'Number of outer mechanical parts separating from the central housing, rounded to a whole number.' },
    separation: { default: 1.25, min: 0.55, max: 1.95, about: 'How far the blueprint parts pull outward along the exploded-view projection lines, in units.' },
    partScale: { default: 1.0, min: 0.6, max: 1.4, about: 'Scale multiplier for the central housing and each separating mechanical part.' },
    axisAngle: { default: 0.36, min: -0.65, max: 0.65, about: 'Tilt angle of the main exploded-view assembly axis in radians.' },
    lineWeight: { default: 1.0, min: 0.55, max: 1.75, about: 'Thickness of the dashed exploded-view lines, blueprint frame and callout leaders.' },
    dashDensity: { default: 6, min: 2, max: 12, about: 'Dash count along the exploded-view projection lines and blueprint grid subdivisions.' },
    explodeSpeed: { default: 1.0, min: 0.55, max: 1.75, about: 'How briskly the blueprint parts separate into exploded view before holding.' },
    draftSparks: { default: 14, min: 0, max: 32, about: 'Drafting glint sparks lifting off the separating joints; 0 for none.' },
  },
  variants: {
    cyanotype: {
      about: 'Classic architectural cyanotype in deep cobalt and crisp white drafting lines with fine dense dashes.',
      colors: ['#2e82ff', '#163b8a', '#74eeff', '#f2faff'],
      params: { partCount: 5, separation: 1.45, lineWeight: 0.85, dashDensity: 10 },
    },
    amberCad: {
      about: 'Warm retro amber CAD schematic with bold heavy lines, chunky parts and a brisk downward-tilted expansion.',
      colors: ['#ff9c2a', '#6e3210', '#ffe36e', '#fff8d6'],
      speed: 1.2,
      params: { lineWeight: 1.48, partScale: 1.2, explodeSpeed: 1.48, axisAngle: -0.38 },
    },
    compactInspect: {
      about: 'Tight horizontal two-part inspection cutaway in emerald and magenta with crisp callouts and no sparks.',
      colors: ['#32e0a1', '#145247', '#ff6b9d', '#ebfff8'],
      scale: 0.88,
      params: { partCount: 2, separation: 0.85, axisAngle: 0, draftSparks: 0 },
      parts: { draftSparks: { off: true } },
    },
    wideAssembly: {
      about: 'Full six-part wide mechanical breakdown with long exploded-view projection rails and lively drafting glints.',
      colors: ['#7c5cff', '#2d1c6e', '#47f0ff', '#f5f0ff'],
      params: { partCount: 6, separation: 1.72, partScale: 0.9, dashDensity: 8, draftSparks: 26 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
