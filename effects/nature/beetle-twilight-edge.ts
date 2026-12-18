import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { beetleCarapace, beetleTwilightRim } from '../../shapes/beetle-twilight-edge.ts';

type Params =
  | 'shellSize'
  | 'shellWidth'
  | 'thickness'
  | 'rimSpan'
  | 'lightAngle'
  | 'traceSpeed'
  | 'glints'
  | 'motes';

const DURATION = 1.6;

/** Matches `beetleBodySdf` in shapes/beetle-twilight-edge.ts so the sweeping ribbon hugs the carapace contour exactly. */
function beetleSminTs(a: number, b: number, k: number): number {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / Math.max(k, 1e-4)));
  return b + (a - b) * h - k * h * (1 - h);
}

function beetleBodySdfTs(x: number, y: number, wid: number): number {
  const sx = Math.abs(x);
  const elyY = y + 0.14;
  const rear = Math.max(0, Math.min(1, -elyY / 0.62));
  const ew = wid * (1 - 0.18 * rear * rear);
  const dElytra = (Math.hypot(sx / Math.max(ew, 0.08), elyY / 0.62) - 1) * Math.min(ew, 0.62);

  const proY = y - 0.43;
  const proTaper = Math.max(0, Math.min(1, proY / 0.22));
  const pw = wid * (0.82 - 0.18 * proTaper);
  const dPronotum = (Math.hypot(sx / Math.max(pw, 0.08), proY / 0.22) - 1) * Math.min(pw, 0.22);

  const hw = wid * 0.4;
  const dHead = (Math.hypot(sx / Math.max(hw, 0.06), (y - 0.64) / 0.13) - 1) * Math.min(hw, 0.13);

  const body = beetleSminTs(dElytra, dPronotum, 0.095);
  return beetleSminTs(body, dHead, 0.075);
}

/** Exact point on the outer beetle contour along ray `angle` from the carapace centre, offset slightly onto the rim. */
function beetleContourUv(angle: number, wid: number, offset = 0.02): Vec2 {
  const cx = 0;
  const cy = -0.06;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  let r = wid * 0.92;
  for (let i = 0; i < 7; i += 1) {
    const d = beetleBodySdfTs(cx + ca * r, cy + sa * r, wid) - offset;
    r -= d * 0.8;
  }
  return [cx + ca * r, cy + sa * r];
}

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: the carapace holds steady without subtle tilt sway and glints/motes drift
 * more gently, while keeping the full twilight rim catch, carapace shading, specular sweep and audio intact.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.shellSize;
  const W = fx.p.shellWidth;
  const thick = fx.p.thickness;
  const span = fx.p.rimSpan;
  const lightAng = fx.p.lightAngle;
  const traceSpd = fx.p.traceSpeed;

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a single part is recoloured on its own, paint its hot crest with 'primary' so the chosen colour reads clearly.
  const hot = (part: string): Role => (fx.recoloured(part, true) ? 'primary' : 'core');

  const quadW = S * 1.14;
  const quadH = S * 1.22;
  const rimPad = 1.34;
  const rimQuadW = quadW * rimPad;
  const rimQuadH = quadH * rimPad;

  // Deterministic gentle resting orientation per play so seeds vary organically.
  const baseRot = fx.rand.range(-0.18, 0.18);
  const bodyRot = (u: number): number => (calm ? baseRot : baseRot + 0.055 * Math.sin(u * Math.PI));

  // Clean scale-in, firm twilight hold, and steady shrink-to-zero before 0.88 (zero ghosts or end pop in flat themes).
  const closeStart = 0.72;
  const closeEnd = 0.90;
  const bodyScale = (u: number): number => {
    if (u >= closeEnd) return 0;
    if (u < 0.12) return 0.18 + 0.82 * ease.outCubic(u / 0.12);
    if (u > closeStart) {
      const t = (u - closeStart) / (closeEnd - closeStart);
      const c = Math.pow(1 - t, 1.35);
      return flat && c < 0.08 ? 0 : c;
    }
    return 1;
  };

  // Travelling twilight sweep progress (0..1) controlled by traceSpeed.
  const sweepStart = 0.10;
  const sweepLen = Math.max(0.32, Math.min(0.72, 0.56 / traceSpd));
  const sweepCurve = (u: number): number => {
    if (u <= sweepStart) return 0;
    return ease.inOut(Math.min(1, (u - sweepStart) / sweepLen));
  };

  // Rim crescent rises sharply as the beetle catches the twilight, peaks mid-sweep, then thins to 0 before closeEnd.
  const rimThicknessCurve = (u: number): number => {
    if (u >= closeEnd) return 0;
    const rise = u < 0.16 ? ease.outCubic(u / 0.16) : 1;
    const fallFrac = u > 0.62 ? 1 - ease.in(Math.min(1, (u - 0.62) / (closeEnd - 0.62))) : 1;
    const pulseBoost = 0.86 + 0.24 * Math.sin(Math.min(1, u / closeEnd) * Math.PI);
    const val = thick * rise * fallFrac * pulseBoost;
    return flat && val < 0.018 ? 0 : val;
  };

  const shapeAlpha = flat
    ? (u: number): number => (u < closeEnd ? 1 : 0)
    : keys([0, 0], [0.06, 1], [0.72, 0.96], [closeEnd, 0]);

  const rimAlpha = flat
    ? (u: number): number => (u > 0.03 && u < closeEnd ? 1 : 0)
    : keys([0, 0], [0.10, 1], [0.68, 0.92], [closeEnd, 0]);

  const lCos = Math.cos(lightAng + baseRot);
  const lSin = Math.sin(lightAng + baseRot);

  // ---- 1. Domed Beetle Carapace (`carapace`, object part — switches off cleanly with `objects: false`).
  fx.shape(beetleCarapace, {
    name: 'carapace',
    at: 0,
    dur: DURATION,
    rot: bodyRot,
    size: [(u) => quadW * bodyScale(u), (u) => quadH * bodyScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.34 : 0,
    alpha: shapeAlpha,
    p: {
      wid: W,
      angle: lightAng,
      sweep: sweepCurve,
      sheen: (u) => 0.35 + 0.65 * Math.sin(Math.min(1, u / closeEnd) * Math.PI),
    },
  });

  // ---- 2. Grazing Twilight Rim Crescent (`twilightRim`) + soft twilight edge wash & local light.
  if (soft) {
    fx.shape(glow, {
      name: 'twilightRim',
      at: 0.04,
      dur: DURATION * 0.86,
      pos: [lCos * S * 0.48, lSin * S * 0.48],
      size: [S * (0.95 + thick * 1.4), S * (1.05 + thick * 1.4)],
      color: 'primary',
      color2: 'accent',
      glow: 0.86,
      alpha: keys([0, 0], [0.22, 0.34], [0.64, 0.26], [0.94, 0]),
      p: { power: 1.85 },
    });
  }

  fx.shape(beetleTwilightRim, {
    name: 'twilightRim',
    at: 0,
    dur: DURATION,
    rot: bodyRot,
    size: [(u) => rimQuadW * bodyScale(u), (u) => rimQuadH * bodyScale(u)],
    color: 'primary',
    color2: 'accent',
    color3: hot('twilightRim'),
    glow: soft ? 0.92 : 0.12,
    alpha: rimAlpha,
    p: {
      wid: W,
      angle: lightAng,
      span,
      thickness: rimThicknessCurve,
      sweep: sweepCurve,
      bloom: soft ? 1 : 0,
      pad: rimPad,
    },
  });

  fx.light({
    name: 'twilightRim',
    at: 0.05,
    dur: DURATION * 0.85,
    pos: [lCos * S * 0.55, lSin * S * 0.55],
    color: 'accent',
    intensity: keys([0, 0], [0.22, 0.85 * k], [0.65, 0.62 * k], [0.94, 0]),
    radius: S * 1.9 + 1.0,
  });

  // ---- 3. Sweeping Iridescent Edge Ribbon (`edgeArc`): hugs the exact carapace contour as the twilight catch slides along.
  const arcAt = 0.11;
  const arcDur = Math.max(0.56, Math.min(1.18, 0.98 / Math.pow(traceSpd, 0.55)));
  const spanRad = span * Math.PI * 0.94;
  const arcBaseW = (0.042 + thick * 0.42) * Math.sqrt(S) * (flat ? Math.min(chunk, 1.3) : 1.0);

  fx.ribbon({
    name: 'edgeArc',
    at: arcAt,
    dur: arcDur,
    segments: 24,
    path: (s, u) => {
      const globalU = Math.min(1, (arcAt + u * arcDur) / DURATION);
      const sc = bodyScale(globalU);
      const rot = bodyRot(globalU);
      const ang = lightAng + (0.5 - s) * spanRad;
      const [ux, uy] = beetleContourUv(ang, W, thick * 0.14);
      const lx = ux * quadW * sc;
      const ly = uy * quadH * sc;
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      return [lx * c - ly * sn, lx * sn + ly * c];
    },
    head: (u) => ease.outCubic(Math.min(1, u / 0.58)),
    tail: (u) => ease.in(Math.max(0, (u - 0.28) / 0.64)),
    width: (u) => {
      const w = arcBaseW * keys([0, 0.25], [0.22, 1], [0.72, 0.78], [0.94, 0], [1, 0])(u);
      return flat && w < arcBaseW * 0.24 ? 0 : w;
    },
    taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
    color: ['secondary', 'primary', 'accent', hot('edgeArc')],
    alpha: flat ? keys([0, 1], [0.88, 1], [0.94, 0]) : keys([0, 0], [0.14, 0.96], [0.74, 0.84], [0.95, 0]),
    glow: soft ? 0.95 : 0.14,
  });

  // ---- 4. Twilight Specular Glints (`glints`): crisp jewel-like sparks snapping off the sunlit carapace margin.
  const glintCount = Math.round(fx.p.glints * fx.intensity);
  if (glintCount > 0) {
    const arcRadius = S * (0.62 + W * 0.56);
    const arcCenter = lightAng + baseRot;
    const halfArc = span * Math.PI * 0.48;
    fx.sprites({
      name: 'glints',
      sprite: 'spark',
      at: 0.15,
      emit: Math.max(0.32, Math.min(0.64, 0.50 / Math.sqrt(traceSpd))),
      count: glintCount,
      life: [0.28, 0.50],
      from: { shape: 'arc', r: arcRadius, a0: arcCenter - halfArc, a1: arcCenter + halfArc },
      dir: arcCenter,
      spread: Math.PI * 0.65,
      speed: calm ? [0.35, 0.78] : [0.72, 1.55],
      gravity: -2.2,
      drag: 2.3,
      size: flat ? [0.055, 0.084] : [0.062, 0.098],
      aspect: [1.4, 2.2],
      sizeOver: pix
        ? keys([0, 0.45], [0.22, 1], [0.72, 0.82], [1, 0])
        : keys([0, 0.25], [0.22, 1], [0.74, 0.74], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.34),
      color: [hot('glints'), 'accent', 'primary'],
      glow: 0.96,
    });
  }

  // ---- 5. Dusk Air Motes (`duskMotes`): soft evening dust drifting through the grazing twilight beam.
  const moteCount = Math.round(fx.p.motes * fx.intensity);
  if (moteCount > 0) {
    const moteCenter = lightAng + baseRot;
    const moteSpan = span * Math.PI * 0.72;
    fx.sprites({
      name: 'duskMotes',
      sprite: 'mote',
      at: 0.08,
      emit: 0.54,
      count: moteCount,
      life: [0.38, 0.66],
      from: { shape: 'arc', r: S * (0.74 + W * 0.52), a0: moteCenter - moteSpan * 0.5, a1: moteCenter + moteSpan * 0.5 },
      dir: moteCenter + 0.15,
      spread: Math.PI * 0.88,
      speed: calm ? [0.25, 0.55] : [0.48, 1.05],
      gravity: 2.4,
      drag: 1.85,
      wobble: calm ? undefined : { amp: 0.08 * S, freq: 2.6 },
      size: flat ? [0.056, 0.084] : [0.062, 0.098],
      sizeOver: pix
        ? keys([0, 0.45], [0.2, 1], [0.74, 0.78], [1, 0])
        : keys([0, 0.24], [0.22, 1], [0.74, 0.74], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.82 : 0.14,
    });
  }

  // Subtle crystalline twilight catch chime and quiet sweep.
  fx.sound('sweep', { at: 0.08, volume: 0.28, pitch: 1.18 });
  fx.sound('sparkle', { at: 0.24, volume: 0.42, pitch: 1.32 });
  if (!calm) {
    fx.feel({ at: 0.22, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'nature.beetle-twilight-edge',
  title: 'Beetle Twilight Edge',
  category: 'nature',
  kind: 'rim',
  objects: ['carapace'],
  use: 'A beetle carapace edge catches a grazing crescent of twilight light with an iridescent sweep, specular glints and dusk motes; set objects false to overlay the rim gleam onto your own beetle.',
  find: {
    en: [
      'beetle edge catches twilight',
      'beetle twilight edge',
      'beetle carapace rim',
      'carapace edge glint',
      'iridescent beetle shell',
      'scarab rim light',
      'twilight rim gleam',
      'dusk beetle sheen',
      'chitin highlight',
    ],
    zh: ['甲虫边缘暮光', '甲壳边缘反光', '暮色甲虫轮廓光', '圣甲虫光泽', '虫壳边缘高光', '黄昏甲壳'],
  },
  events: ['spawn', 'enemy.alert', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  // At shellSize 1.65, shellWidth 0.68, thickness 0.22, glints 36, motes 32: carapace, rim and drifting motes stay inside 3.0 units.
  extentMax: 3.0,
  elemental: true,
  params: {
    shellSize: {
      default: 1.15,
      min: 0.7,
      max: 1.65,
      about: 'Overall size of the beetle carapace and its grazing twilight rim, in units.',
    },
    shellWidth: {
      default: 0.54,
      min: 0.38,
      max: 0.68,
      about: 'Carapace breadth from slender ground beetle to broad jewel scarab.',
    },
    thickness: {
      default: 0.11,
      min: 0.05,
      max: 0.22,
      about: 'Thickness of the grazing twilight crescent and sweeping highlight arc along the carapace edge.',
    },
    rimSpan: {
      default: 0.58,
      min: 0.3,
      max: 0.88,
      about: 'Fraction of the beetle carapace perimeter lit by the grazing twilight rim.',
    },
    lightAngle: {
      default: 0.55,
      min: -1.1,
      max: 1.4,
      about: 'Direction the low twilight light grazes the beetle carapace from, in radians.',
    },
    traceSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'How quickly the twilight highlight sweeps along the curved carapace rim.',
    },
    glints: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Specular twilight glints flashing along the lit carapace edge; 0 for none.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Drifting dusk air motes catching the twilight beside the shell; 0 for none.',
    },
  },
  variants: {
    amberDusk: {
      about: 'Warm sunset-amber and deep plum twilight catching a broad scarab shell with a wide rim and rich evening motes.',
      colors: ['#ff8a3d', '#3d1c47', '#ffe27a', '#fff8de'],
      params: { shellWidth: 0.64, thickness: 0.17, rimSpan: 0.72, lightAngle: 0.25, glints: 24, motes: 24 },
    },
    indigoJewel: {
      about: 'Deep twilight-indigo glancing sharply off a sleek beetle edge with a swift cyan-white glint sweep.',
      colors: ['#5c6eff', '#1c184d', '#6ef7ff', '#edffff'],
      speed: 1.2,
      params: { shellWidth: 0.42, thickness: 0.08, rimSpan: 0.45, lightAngle: 0.95, traceSpeed: 1.55, glints: 30, motes: 8 },
    },
    emeraldScarab: {
      about: 'Iridescent emerald-and-gold twilight wrapping widely around a large jewel scarab with a slow, stately sweep.',
      colors: ['#26c485', '#123d3b', '#ffd859', '#fffbe0'],
      speed: 0.82,
      params: { shellSize: 1.4, shellWidth: 0.66, rimSpan: 0.82, thickness: 0.15, traceSpeed: 0.65, glints: 20, motes: 18 },
    },
    capEdgeShimmer: {
      about: 'A warm gold shimmer travels along the curved brim of a cap placed beneath it.',
      objects: false,
      colors: ['#d98226', '#693622', '#ffcf73', '#fffbea'],
      stretch: [1.28, 0.62],
      params: { shellSize: 1.36, shellWidth: 0.68, thickness: 0.16, rimSpan: 0.48, lightAngle: -1.1, traceSpeed: 0.92, glints: 0, motes: 0 },
    },
    whiteWingSnap: {
      about: 'A brief white flash sweeps along the curved edge of a wing placed beneath it.',
      objects: false,
      colors: ['#e1e9f3', '#34476b', '#7186a3', '#ffffff'],
      speed: 4,
      stretch: [1.42, 0.71],
      params: { shellSize: 1.38, shellWidth: 0.58, thickness: 0.18, rimSpan: 0.36, lightAngle: -1.1, traceSpeed: 1.75, glints: 0, motes: 0 },
    },
    paneEdgeGlint: {
      about: 'A cool white highlight slides down the vertical edge of a glass pane placed beneath it.',
      objects: false,
      colors: ['#297dbe', '#12396e', '#64c8ff', '#f8ffff'],
      stretch: [0.39, 1.05],
      params: { shellSize: 1.55, shellWidth: 0.38, thickness: 0.19, rimSpan: 0.34, lightAngle: -0.1, traceSpeed: 0.95, glints: 0, motes: 0 },
    },
    quietSilhouette: {
      about: 'A hushed dusk silhouette with a slim violet-rose rim catch and no floating glints or motes.',
      colors: ['#c46bff', '#2a1d3d', '#ffb3d9', '#fff0f7'],
      params: { thickness: 0.07, rimSpan: 0.48, lightAngle: -0.45, glints: 0, motes: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
