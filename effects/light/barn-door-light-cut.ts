import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { barnDoorBeam, cStandArm, floorWedge } from '../../shapes/light-barn-door-light-cut.ts';

type Params =
  | 'armReach'
  | 'swingSpeed'
  | 'boomWeight'
  | 'beamWidth'
  | 'cutAngle'
  | 'edgeSharp'
  | 'floorSpan'
  | 'dustMotes';

/** Total duration of the swing, shiver settle and barn-door close, in seconds. */
const DURATION = 1.05;

/** Clamp a number to [lo, hi]. */
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/**
 * Motion curve of the C-stand boom swing and damped mechanical shiver, in [-1..+1.18].
 * Swings smoothly across the lamp over `settleAt`, then shivers around its final stop according to `weight`.
 */
function swingCurve(speed: number, weight: number, calm: boolean): (u: number) => number {
  const settleAt = clamp(0.44 / speed, 0.22, 0.58);
  return (u) => {
    if (u <= settleAt) {
      return -1 + 2 * ease.outCubic(clamp01(u / settleAt));
    }
    if (calm) return 1;
    const t = clamp01((u - settleAt) / Math.max(0.14, 0.78 - settleAt));
    const freq = 2.4 / Math.sqrt(Math.max(0.25, weight));
    const amp = 0.18 * weight;
    return 1 + amp * Math.exp(-4.4 * t) * Math.sin(t * TAU * freq);
  };
}

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the boom arm and light wedge glide smoothly to their stop with no mechanical shiver or aperture flash.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const reach = fx.p.armReach;
  const speed = fx.p.swingSpeed;
  const weight = fx.p.boomWeight;
  const bWidth = fx.p.beamWidth;
  const tilt = fx.p.cutAngle;
  const sharp = fx.p.edgeSharp;
  const fSpan = fx.p.floorSpan;
  const moteN = fx.p.dustMotes;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Single-part recolour helper: when a game recolours just one part, paint it in primary/secondary so it shows
  // cleanly as the requested colour rather than near-white core or a hue-shifted accent.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hotCore: Role = fx.look.backdrop === 'light' && !fx.recoloured() ? 'primary' : 'core';

  const slide = swingCurve(speed, weight, calm);
  // Barn doors snap open at the start, hold through the swing and shiver, then shut cleanly by u = 0.87 so even
  // 12 fps pixel themes end cleanly with zero lingering sliver or pop.
  const doorOpen = keys([0, 0.25], [0.09, 1], [0.7, 1], [0.87, 0]);
  const armFade = keys([0, 0.4], [0.08, 1], [0.72, 1], [0.87, 0]);
  // Flat themes stay solid while thinning to zero, then cut alpha right after open/fade hits 0 so no empty quad lingers.
  const flatCutAlpha = keys([0, 1], [0.85, 1], [0.89, 0]);

  // Exact shared world geometry between beamWedge, floorPool, cutEdge, standArm and lampFlash.
  const beamQuadW = (1.62 + 0.58 * reach) * k;
  const beamQuadH = 1.72 * k;
  const beamCenterY = 0.04;
  const worldTopY = beamCenterY + 0.64 * beamQuadH;
  const worldBotY = beamCenterY - 0.62 * beamQuadH;
  const wBotUv = clamp(0.26 * bWidth, 0.16, 0.44);

  // The studio lamp head pivots near the top-left while the floor wedge sweeps boldly across the stage!
  const xTopUv = (u: number): number => clamp(-0.32 + 0.14 * slide(u) - 0.22 * tilt, -0.54, 0.42);
  const xBotUv = (u: number): number => clamp(-0.04 + 0.34 * slide(u) + 0.38 * tilt, -0.46, 0.46);
  const worldTopX = (u: number): number => xTopUv(u) * beamQuadW;
  const worldBotX = (u: number): number => xBotUv(u) * beamQuadW;

  // ---- 1. Sliding floor light wedge (space: 'ground'): wide bright wedge sliding across the stage boards.
  const floorQuadW = (0.95 + 0.58 * fSpan * (0.65 + 0.35 * bWidth)) * k;
  const floorQuadH = (0.58 + 0.32 * fSpan) * k;
  const floorWUv = clamp(0.5 + 0.12 * bWidth, 0.38, 0.66);
  fx.shape(floorWedge, {
    name: 'floorPool',
    space: 'ground',
    dur: DURATION,
    pos: (u) => [worldBotX(u), worldBotY + 0.02],
    size: [floorQuadW, floorQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('floorPool') ? 'primary' : 'accent',
    glow: soft ? 0.68 : 0.05,
    alpha: flat ? flatCutAlpha : keys([0, 0.45], [0.1, 0.94], [0.7, 0.9], [0.89, 0]),
    p: {
      width: floorWUv,
      open: doorOpen,
      sharp,
    },
  });

  // ---- 2. Hard barn-door studio beam shaft: diagonal trapezoidal wedge with crisp shadow stop edge.
  fx.shape(barnDoorBeam, {
    name: 'beamWedge',
    dur: DURATION,
    pos: [0, beamCenterY],
    size: [beamQuadW, beamQuadH],
    color: 'primary',
    color2: own('beamWedge') ? 'primary' : hotCore,
    color3: own('beamWedge') ? 'secondary' : 'accent',
    glow: soft ? 0.72 : 0.08,
    alpha: flat ? flatCutAlpha : keys([0, 0.4], [0.09, 0.92], [0.7, 0.9], [0.89, 0]),
    p: {
      xTop: xTopUv,
      xBot: xBotUv,
      width: wBotUv,
      sharp,
      open: doorOpen,
    },
  });

  // ---- 3. Razor-sharp hard cut optical rim ribbon: rides the exact leading edge from lamp to floor.
  const rimWidth = (0.062 + 0.045 * sharp) * k;
  const cutPaint: readonly Role[] = own('cutEdge')
    ? ['primary', 'secondary']
    : soft
      ? ['core', 'accent', 'accent']
      : ['accent', 'accent', 'primary'];
  fx.ribbon({
    name: 'cutEdge',
    dur: DURATION,
    segments: 16,
    width: (u) => rimWidth * doorOpen(u),
    taper: (s) => 0.55 + 0.45 * Math.sin(Math.PI * s),
    path: (s, u) => {
      const op = doorOpen(u);
      const topX = worldTopX(u) + 0.068 * op * beamQuadW;
      const botX = worldBotX(u) + wBotUv * op * beamQuadW;
      return [lerp(topX, botX, s), lerp(worldTopY, worldBotY, s)];
    },
    color: cutPaint,
    alpha: keys([0, 0.45], [0.09, 0.96], [0.81, 0.96], [0.85, 0]),
    glow: soft ? 0.95 : 0.12,
  });

  // ---- 4. Swinging C-stand boom arm & metal cutter flag: pivots boldly over the lamp and shivers to a stop.
  const armQuadW = (0.98 + 0.52 * reach) * k;
  const armQuadH = (0.82 + 0.26 * reach) * k;
  fx.shape(cStandArm, {
    name: 'standArm',
    dur: DURATION,
    pos: [worldTopX(0.35) - 0.1 * reach, worldTopY - 0.14],
    size: [armQuadW, armQuadH],
    color: own('standArm') ? 'primary' : 'secondary',
    color2: own('standArm') ? 'secondary' : 'accent',
    color3: own('standArm') ? 'primary' : hotCore,
    glow: soft ? 0.45 : 0.05,
    alpha: flat ? flatCutAlpha : keys([0, 0.45], [0.08, 0.95], [0.72, 0.95], [0.89, 0]),
    p: {
      swing: slide,
      reach: clamp(0.4 + 0.18 * reach, 0.36, 0.66),
      fade: armFade,
    },
  });

  // ---- 5. Studio lamp head aperture flare & stage floor light.
  const flareSize = (0.38 + 0.18 * bWidth) * k;
  fx.shape(burst, {
    name: 'lampFlash',
    dur: 0.86,
    pos: (u) => [worldTopX(u * 0.82), worldTopY],
    size: (u) => flareSize * keys([0, 0.45], [0.1, 1.05], [0.6, 0.8], [0.92, 0])(u),
    rot: (u) => 0.28 * slide(u * 0.82),
    color: 'primary',
    color2: own('lampFlash') ? 'secondary' : hotCore,
    alpha: flat ? 1 : keys([0, 0.45], [0.1, 0.9], [0.68, 0.65], [0.95, 0]),
    glow: 0.95,
    p: { spikes: 6, sharp: 2.3, inner: 0.22, jitter: 0.25 },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'lampFlash',
      dur: 0.84,
      pos: (u) => [worldTopX(u * 0.8), worldTopY],
      size: flareSize * 1.9,
      color: 'primary',
      color2: own('lampFlash') ? 'secondary' : hotCore,
      alpha: keys([0, 0.2], [0.12, 0.6 * fx.look.edge], [0.7, 0.42 * fx.look.edge], [0.96, 0]),
      glow: 1,
      p: { power: 1.9 },
    });
  }
  fx.light({
    name: 'lampFlash',
    dur: DURATION,
    pos: [worldBotX(0.5), worldBotY + 0.45],
    color: 'primary',
    intensity: keys([0, 0.4], [0.12, 1.5], [0.7, 1.3], [0.9, 0]),
    radius: (2.2 + 1.1 * fSpan) * k,
  });

  // ---- 6. Studio dust motes illuminated inside the cut light shaft: buoyant convection lift under real gravity.
  if (moteN >= 1) {
    const motePaint: readonly Role[] = own('dustMotes')
      ? ['primary', 'secondary']
      : soft
        ? ['core', 'accent', 'secondary']
        : ['accent', 'secondary'];
    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      at: 0.04,
      count: Math.round(moteN * 0.65) * fx.intensity,
      emit: 0.22,
      life: [0.38, 0.6],
      from: { shape: 'box', w: (1.2 + 0.6 * reach) * k, h: 1.65 * k, at: [0.1 * tilt, -0.04] },
      dir: Math.PI / 2,
      spread: 1.25,
      speed: calm ? [0.22, 0.55] : [0.4, 0.92],
      gravity: calm ? -1.2 : -2.4,
      drag: 1.45,
      size: pix ? [0.055, 0.085] : [0.06, 0.105],
      sizeOver: flat ? keys([0, 0.35], [0.18, 1], [0.72, 0.75], [0.94, 0]) : bump(0.28),
      alphaOver: flat ? undefined : fade(0.14, 0.38),
      wobble: { amp: calm ? 0.04 : 0.09, freq: 1.4 },
      color: motePaint,
      glow: 0.85,
    });
    fx.sprites({
      name: 'dustMotes',
      sprite: 'flare',
      at: 0.07,
      count: Math.max(2, Math.round(moteN * 0.35)) * fx.intensity,
      emit: 0.24,
      life: [0.34, 0.56],
      from: { shape: 'box', w: (1.1 + 0.55 * reach) * k, h: 1.45 * k, at: [0.12 * tilt, 0.06] },
      dir: Math.PI / 2,
      spread: 1.0,
      speed: calm ? [0.28, 0.6] : [0.48, 1.0],
      gravity: calm ? -1.3 : -2.6,
      drag: 1.4,
      size: pix ? [0.06, 0.095] : [0.075, 0.125],
      sizeOver: flat ? keys([0, 0.35], [0.2, 1], [0.7, 0.72], [0.94, 0]) : bump(0.25),
      alphaOver: flat ? undefined : fade(0.12, 0.36),
      color: own('dustMotes') ? ['primary', 'secondary'] : ['core', 'accent'],
      glow: 0.95,
    });
  }

  // ---- Feel & audio
  if (!calm) {
    fx.feel({ shake: 0.07 });
  }
  fx.sound('whoosh', { at: 0.02, pitch: 0.88, volume: 0.7 });
  fx.sound('sweep', { at: 0.06, pitch: 1.1, volume: 0.45 });
  fx.sound('hit', { at: clamp(0.44 / speed, 0.22, 0.58) * DURATION, pitch: 1.45, volume: 0.5 });
}

export default defineEffect({
  id: 'light.barn-door-light-cut',
  title: 'Barn Door Light Cut',
  category: 'light',
  kind: 'lightcast',
  objects: ['standArm'],
  use: 'A grip swings a C-stand cutter flag over a hard studio lamp, sliding a razor-edged wedge of light across the floor.',
  find: {
    en: ['barn door', 'light cut', 'c-stand', 'studio lamp', 'spotlight', 'cutter flag', 'noir light', 'stage beam', 'shadow edge'],
    zh: ['遮光板光束', '灯光切割', '片场聚光灯', '硬光光楔', '魔术腿旗板', '舞台光束'],
  },
  events: ['level.start', 'spawn', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  attack: 0.1,
  extent: 2.75,
  center: [0.05, 0.05],
  // At armReach 1.7, beamWidth 1.75, floorSpan 1.75 and cutAngle 0.75 the sliding floor pool and arm reach ~4.6 units.
  extentMax: 4.8,
  elemental: true,
  source: 'barn-door-light-cut/c-stand-arm-swing',
  params: {
    armReach: {
      default: 1.0, min: 0.55, max: 1.7,
      about: 'Reach of the C-stand boom arm and how far the cut light wedge slides across the floor.',
    },
    swingSpeed: {
      default: 1.0, min: 0.45, max: 1.8,
      about: 'How briskly the grip swings the boom arm across the lamp before it settles.',
    },
    boomWeight: {
      default: 1.0, min: 0.25, max: 2.0,
      about: 'Heaviness of the boom arm and flag: 0.25 settles crisply, 2.0 swings with a deep damped shiver.',
    },
    beamWidth: {
      default: 1.0, min: 0.45, max: 1.75,
      about: 'Opening width of the barn-door light wedge, from a tight slit to a broad studio flood.',
    },
    cutAngle: {
      default: 0.32, min: -0.45, max: 0.75,
      about: 'Base diagonal tilt of the studio lamp shaft in radians; negative leans left, positive leans right.',
    },
    edgeSharp: {
      default: 1.0, min: 0.3, max: 1.8,
      about: 'Hardness and contrast of the barn-door shadow cut edge and optical rim line.',
    },
    floorSpan: {
      default: 1.0, min: 0.5, max: 1.75,
      about: 'Size of the bright light wedge sliding across the stage floor.',
    },
    dustMotes: {
      default: 18, min: 0, max: 44,
      about: 'Studio dust motes illuminated inside the cut light shaft; 0 for none.',
    },
  },
  variants: {
    noir: {
      about: 'Classic film-noir hard cut: a razor-sharp cold silver-blue slit swinging crisply with sparse drifting dust.',
      colors: ['#cfe8ff', '#4b6584', '#74b9ff', '#ffffff'],
      params: { beamWidth: 0.55, edgeSharp: 1.7, boomWeight: 0.45, swingSpeed: 1.4, dustMotes: 10 },
    },
    amberGel: {
      about: 'A warm tungsten amber gel flood: a wide golden beam sliding slowly with a heavy boom shiver and dense floating studio dust.',
      colors: ['#ffb833', '#b85a1c', '#ffe27a', '#fff6d6'],
      speed: 0.78,
      params: { beamWidth: 1.55, boomWeight: 1.85, floorSpan: 1.45, dustMotes: 36, armReach: 1.25 },
    },
    stageCue: {
      about: 'A bold theatrical magenta-and-cyan gel snap: quick spotlight swing with a wide floor pool and no C-stand arm visible.',
      colors: ['#ff4fd8', '#5f27cd', '#38e8ff', '#ffffff'],
      speed: 1.25,
      params: { swingSpeed: 1.65, floorSpan: 1.5, beamWidth: 1.25, cutAngle: -0.25 },
      parts: { standArm: { off: true } },
    },
    tightSlit: {
      about: 'A compact doorway-slit light cut: narrow reach, crisp high-contrast beam wedge and minimal floor spill.',
      scale: 0.88,
      params: { armReach: 0.72, beamWidth: 0.5, floorSpan: 0.75, dustMotes: 12, edgeSharp: 1.5 },
    },
    overheadShadow: {
      about: 'A cool dark shadow cast from an overhead lamp sliding smoothly across the floor without studio rigging.',
      colors: ['#323c52', '#171d2b', '#63738f', '#e8e0cc'],
      glow: 0.12,
      speed: 0.85,
      params: { armReach: 1.3, swingSpeed: 0.45, boomWeight: 0.25, beamWidth: 1.15, cutAngle: 0.0, edgeSharp: 0.55, floorSpan: 1.2, dustMotes: 0 },
      parts: {
        standArm: { off: true },
        cutEdge: { brightness: 0.55 },
        lampFlash: { colors: ['#f5e6be', '#8f7d58'], size: 0.52, brightness: 0.7 },
      },
    },
    lampDarkening: {
      about: 'A long low-angle dusk shadow stretching wide across the floor as a warm lamp fades and darkens.',
      colors: ['#332420', '#170f0d', '#8c552b', '#f2aa52'],
      glow: 0.18,
      speed: 0.68,
      params: { armReach: 1.55, swingSpeed: 0.45, boomWeight: 0.25, beamWidth: 1.5, cutAngle: 0.42, edgeSharp: 0.45, floorSpan: 1.6, dustMotes: 5 },
      parts: {
        standArm: { off: true },
        cutEdge: { colors: ['#9c5f2e', '#3d2212'], brightness: 0.55 },
        lampFlash: { colors: ['#ffad47', '#662b0b'], speed: 1.45, size: 0.8 },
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
