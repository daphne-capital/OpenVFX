import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { burinHandle, lozengeShank } from '../../shapes/ambient-burin-curl-engraving.ts';

type Params =
  | 'handleTurn'
  | 'shineStrength'
  | 'burinLength'
  | 'turnSpeed'
  | 'bevelAngle'
  | 'edgeStar'
  | 'benchDust';

const DURATION = 1.8;

/** Shared builder for both normal and reduced-motion plays so both stay aligned. */
function compose(fx: Fx<Params>, calm: boolean): void {
  const { handleTurn, shineStrength, burinLength, turnSpeed, bevelAngle, edgeStar, benchDust } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const k = Math.sqrt(fx.intensity);

  // Proportional burin geometry along its local x-axis: bold mushroom hardwood handle on left, lozenge steel shank on right.
  const lenNorm = clamp01((burinLength - 1.65) / 1.5);
  const handleHalfW = lerp(0.68, 0.90, lenNorm);
  const handleHalfH = lerp(0.47, 0.60, lenNorm);
  const shankHalfW = lerp(0.74, 1.16, lenNorm);
  const shankHalfH = lerp(0.23, 0.30, lenNorm);

  // Join the brass ferrule right onto the steel shank tang so the tool reads as one solid instrument.
  const joinX = -burinLength * 0.06;
  const handleLocalX = joinX - handleHalfW * 0.72;
  const shankLocalX = joinX + shankHalfW * 0.82;
  const tipLocalX = shankLocalX + shankHalfW * 0.83;
  const tipLocalY = -shankHalfH * 0.29;

  // Timing beats driven by turnSpeed: faster roll completes sooner and settles the lamp highlight on the cutting edge earlier.
  const speedNorm = clamp01((turnSpeed - 0.55) / (1.8 - 0.55));
  const turnStart = 0.08;
  const turnEnd = lerp(0.68, 0.42, speedNorm);
  const toolDur = 1.58;
  const settleSec = turnEnd * toolDur;

  // Smooth roll angle (radians) of the hardwood handle and steel lozenge shank around their shared axis.
  const totalRoll = (calm ? 0.55 : 1.55) * handleTurn * Math.PI;
  const rollProgress = (u: number): number => ease.inOut(clamp01((u - turnStart) / Math.max(0.18, turnEnd - turnStart)));
  const rollAngle = (u: number): number => -0.35 + totalRoll * rollProgress(u);

  // Slight craftsman wrist tilt as the tool settles onto the new cutting attitude.
  const startAngle = bevelAngle - (calm ? 0.05 : 0.14 * Math.min(1.4, handleTurn));
  const toolRot = (u: number): number => lerp(startAngle, bevelAngle, rollProgress(u));

  // Helper to map local burin coordinates (lx, ly) into world effect units at normalised tool time u.
  const toWorld = (lx: number, ly: number, u: number): readonly [number, number] => {
    const a = toolRot(u);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return [lx * ca - ly * sa, lx * sa + ly * ca];
  };

  // Synchronised crisp enter/exit curve so handle and shank close in unison with zero flat-theme ghosts.
  const openClose = (u: number): number => {
    if (u < 0.06) return ease.outBack(clamp01(u / 0.06));
    if (u > 0.83) {
      const c = 1 - ease.in(clamp01((u - 0.83) / 0.12));
      return flat && c < 0.16 ? 0 : c;
    }
    return 1;
  };

  // Position along the shank (0 at ferrule .. 0.94 at cutting edge) of the sliding lamp highlight.
  const glintSlide = (u: number): number => {
    const t = clamp01((u - (turnStart + 0.02)) / Math.max(0.18, turnEnd - turnStart + 0.04));
    return lerp(0.06, 0.93, ease.outCubic(t));
  };

  // 1. The turned mushroom hardwood handle with brass ferrule, rolling between finger and palm.
  fx.shape(burinHandle, {
    name: 'handle',
    at: 0,
    dur: toolDur,
    pos: (u) => toWorld(lerp(joinX, handleLocalX, openClose(u)), 0, u),
    size: [handleHalfW, handleHalfH],
    rot: toolRot,
    color: own('handle') ? 'primary' : 'secondary',
    color2: 'accent',
    color3: own('handle') ? 'secondary' : 'primary',
    alpha: flat ? 1 : fade(0.04, 0.15),
    glow: soft ? 0.42 : 0,
    p: {
      roll: rollAngle,
      shine: shineStrength,
      open: openClose,
    },
  });

  // 2. The lozenge-section steel shank and angled cutting bevel rotating with the handle.
  fx.shape(lozengeShank, {
    name: 'shank',
    at: 0,
    dur: toolDur,
    pos: (u) => toWorld(lerp(joinX, shankLocalX, openClose(u)), 0, u),
    size: [shankHalfW, shankHalfH],
    rot: toolRot,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : fade(0.04, 0.15),
    glow: soft ? 0.55 : 0,
    p: {
      roll: rollAngle,
      glintPos: glintSlide,
      shine: shineStrength,
      open: openClose,
    },
  });

  // 3. A curved rotational roll arc wrapping cleanly around the waist of the hardwood grip while turning.
  const arcDur = Math.max(0.45, settleSec + 0.16);
  const arcSpan = clamp01(0.48 + 0.44 * handleTurn) * Math.PI * 0.95;
  const arcW = (pixel ? 0.095 : 0.078) * lerp(0.90, 1.14, lenNorm);
  fx.ribbon({
    name: 'rollArc',
    at: turnStart * toolDur,
    dur: arcDur,
    path: (s, u) => {
      const toolU = clamp01((turnStart * toolDur + u * arcDur) / toolDur);
      const ang = lerp(-arcSpan * 0.62, arcSpan * 0.62, s) + (calm ? 0 : 0.30 * u);
      const rx = handleLocalX + handleHalfW * 0.04 + Math.cos(ang) * handleHalfW * 0.36;
      const ry = Math.sin(ang) * handleHalfH * 1.12;
      return toWorld(rx, ry, toolU);
    },
    head: (u) => ease.outCubic(clamp01(u / 0.56)),
    tail: (u) => ease.inOut(clamp01((u - 0.28) / 0.62)),
    width: keys([0, arcW * 0.5], [0.24, arcW], [0.74, arcW * 0.78], [0.94, 0]),
    taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
    color: own('rollArc') ? ['secondary', 'primary', 'primary'] : ['accent', 'primary', 'accent'],
    alpha: flat ? 1 : fade(0.08, 0.28),
    glow: soft ? 0.72 : 0,
    segments: 32,
  });

  // 4. Thin specular highlight ribbon sliding along the shifting steel shank ridge and settling at the cutting edge.
  const shineAt = 0.05;
  const shineDur = 1.44;
  const shineBaseW = (pixel ? 0.092 : 0.076) * lerp(0.55, 1.60, clamp01((shineStrength - 0.25) / 1.75));
  const shineHead = (u: number): number => {
    const t = clamp01(u / Math.max(0.24, turnEnd * 0.90));
    return ease.outCubic(t);
  };
  const shineTail = (u: number): number => {
    // Trail slides along behind the head, then pulls tight onto the bevelled cutting edge before clearing cleanly.
    const follow = ease.inOut(clamp01((u - 0.14) / Math.max(0.26, turnEnd * 0.85))) * 0.72;
    const clear = ease.in(clamp01((u - 0.80) / 0.14)) * 0.28;
    return clamp01(follow + clear);
  };
  const shineRoles: readonly Role[] = own('shankShine')
    ? ['secondary', 'primary', 'primary']
    : fx.look.backdrop === 'light'
      ? ['accent', 'accent', 'core']
      : ['accent', 'core', 'core'];

  fx.ribbon({
    name: 'shankShine',
    at: shineAt,
    dur: shineDur,
    path: (s, u) => {
      const toolU = clamp01((shineAt + u * shineDur) / toolDur);
      const lx = lerp(joinX + 0.04, tipLocalX, s);
      // Follow the rotating lozenge ridge across the shank, converging neatly onto the cutting bevel at s = 1.
      const ridgeY = Math.sin(rollAngle(toolU)) * shankHalfH * 0.38 * (1 - 0.72 * s) + lerp(0.03, tipLocalY, s);
      return toWorld(lx, ridgeY, toolU);
    },
    head: shineHead,
    tail: shineTail,
    width: keys([0, shineBaseW * 0.55], [0.16, shineBaseW], [0.76, shineBaseW * 1.05], [0.92, 0]),
    taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
    color: shineRoles,
    alpha: flat ? 1 : keys([0, 0.35], [0.15, Math.min(1, 0.68 + 0.30 * shineStrength)], [0.76, 0.96], [0.93, 0]),
    glow: soft ? Math.min(1, 0.70 + 0.28 * shineStrength) : 0,
    segments: 32,
  });

  // 5. Lamp reflection star + crisp sparkle glints settling right where the light catches the cutting edge.
  const starAt = Math.max(0.24, settleSec - 0.14);
  const starDur = Math.min(0.76, toolDur - 0.14 - starAt);
  const starMax = edgeStar * lerp(0.74, 1.18, clamp01((shineStrength - 0.25) / 1.75)) * Math.min(1.18, k);
  const starPos = (u: number): readonly [number, number] => {
    const toolU = clamp01((starAt + u * starDur) / toolDur);
    return toWorld(tipLocalX, tipLocalY, toolU);
  };
  const starSize = (u: number): number => {
    const swell = ease.outBack(clamp01(u / 0.24));
    const close = 1 - ease.in(clamp01((u - 0.60) / 0.30));
    const s = starMax * swell * close;
    return flat && s < 0.08 ? 0 : s;
  };
  fx.shape(burst, {
    name: 'edgeGlint',
    at: starAt,
    dur: starDur,
    pos: starPos,
    size: starSize,
    rot: (u) => bevelAngle + 0.785 + (calm ? 0 : 0.28 * ease.outCubic(u)),
    color: own('edgeGlint') ? 'primary' : 'accent',
    color2: own('edgeGlint') ? 'secondary' : 'core',
    alpha: flat ? 1 : fade(0.12, 0.36),
    glow: soft ? 0.95 : 0,
    p: {
      radius: 0.92,
      spikes: 4,
      sharp: 3.2,
      inner: 0.16,
      jitter: 0.12,
    },
  });

  // Delicate secondary lamp glints lifting gently off the cutting bevel (real buoyant gravity).
  const tipSettled = toWorld(tipLocalX, tipLocalY, 1);
  const glintSize = (0.075 + 0.045 * shineStrength) * (pixel ? 0.72 : 1);
  fx.sprites({
    name: 'edgeGlint',
    sprite: 'flare',
    at: starAt + 0.04,
    emit: 0.22,
    count: Math.max(3, Math.round((3 + 4 * shineStrength) * fx.intensity)),
    life: [0.24, 0.42],
    from: { shape: 'disc', r: 0.10, at: tipSettled },
    dir: Math.PI * 0.5,
    spread: 2.2,
    speed: calm ? [0.15, 0.4] : [0.35, 1.05],
    drag: 2.8,
    gravity: -1.3,
    size: [glintSize * 0.75, glintSize * 1.25],
    sizeOver: flat ? keys([0, 0.3], [0.25, 1], [0.68, 0.52], [0.70, 0]) : keys([0, 0.2], [0.28, 1], [1, 0]),
    rot: pixel ? 0 : [0, 1.5],
    spin: pixel || calm ? 0 : [-2.2, 2.2],
    color: own('edgeGlint') ? ['primary', 'secondary'] : ['core', 'accent'],
    alphaOver: flat ? fade(0, 0) : fade(0.08, 0.35),
    glow: soft ? 0.92 : 0,
  });

  // Focused bench lamp light at the cutting edge (part of 'edgeGlint').
  fx.light({
    name: 'edgeGlint',
    at: starAt,
    dur: starDur,
    pos: [tipSettled[0], tipSettled[1]],
    color: 'accent',
    intensity: keys([0, 0], [0.25, 1.15 * Math.min(1.4, shineStrength)], [0.65, 0.75], [1, 0]),
    radius: 2.4,
  });

  // 6. Fine metal and workshop bench specks disturbed by the rolling handle and falling with real gravity.
  if (benchDust >= 1) {
    const dustTotal = benchDust * fx.intensity;
    const dustSize = flat ? ([0.06, 0.095] as const) : ([0.065, 0.11] as const);
    const dustSizeOver = flat
      ? keys([0, 0.35], [0.18, 1], [0.70, 0.55], [0.72, 0])
      : keys([0, 0.35], [0.20, 1], [0.75, 0.75], [1, 0]);
    const dustAlphaOver = flat ? fade(0, 0) : fade(0.08, 0.32);

    const handleMid = toWorld(handleLocalX, 0, 0.45);
    const shankMid = toWorld(shankLocalX, 0, 0.7);

    fx.sprites({
      name: 'benchDust',
      sprite: 'mote',
      at: 0.08,
      emit: Math.max(0.28, settleSec * 0.75),
      count: dustTotal * 0.55,
      life: [0.40, 0.70],
      from: { shape: 'ring', r: handleHalfH * 0.95, at: handleMid },
      dir: -0.4,
      spread: 2.2,
      speed: calm ? [0.22, 0.55] : [0.45 * turnSpeed, 1.25 * turnSpeed],
      drag: 1.8,
      gravity: 2.9,
      size: dustSize,
      sizeOver: dustSizeOver,
      color: ['secondary', 'primary'],
      alphaOver: dustAlphaOver,
      glow: soft ? 0.58 : 0,
    });

    fx.sprites({
      name: 'benchDust',
      sprite: 'mote',
      at: Math.max(0.18, settleSec - 0.20),
      emit: 0.26,
      count: dustTotal * 0.45,
      life: [0.34, 0.62],
      from: { shape: 'line', from: shankMid, to: tipSettled },
      dir: Math.PI * 0.4,
      spread: 2.0,
      speed: calm ? [0.2, 0.5] : [0.38, 1.1],
      drag: 1.9,
      gravity: 3.1,
      size: dustSize,
      sizeOver: dustSizeOver,
      color: ['accent', 'primary'],
      alphaOver: dustAlphaOver,
      glow: soft ? 0.72 : 0,
    });
  }

  // Tactile workshop audio and subtle settle cue when the lamp catches the cutting edge.
  fx.sound('sweep', { at: 0.08, pitch: 0.88 + 0.20 * turnSpeed, volume: 0.38 });
  fx.sound('sparkle', { at: Math.min(DURATION - 0.32, starAt + 0.06), pitch: 1.22, volume: 0.40 });
  fx.feel({ at: Math.min(DURATION - 0.32, starAt + 0.06), shake: 0.025, zoom: 0.014 });
}

export default defineEffect({
  id: 'ambient.burin-curl-engraving',
  title: 'Burin Curl Engraving',
  category: 'ambient',
  kind: 'glints',
  objects: ['handle', 'shank'],
  use: 'Play at an engraving bench or craft inspect moment as a hardwood burin handle rolls in hand and lamp light settles onto its steel cutting edge.',
  find: {
    en: ['burin curl engraving', 'lozenge graver', 'hardwood handle turn', 'steel cutting edge', 'engraver bench', 'craft tool glint'],
    zh: ['雕刀卷屑雕刻', '菱形雕刀', '硬木手柄旋转', '钢刃反光'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  extentMax: 2.65,
  source: 'burin-curl-engraving/burin-lozenge-handle-turn',
  params: {
    handleTurn: { default: 1.0, min: 0.35, max: 2.0, about: 'How far the hardwood handle rolls between finger and palm, rotating the steel facets to a new angle.' },
    shineStrength: { default: 1.0, min: 0.25, max: 2.0, about: 'Brightness and width of the thin lamp highlight sliding along the steel shank onto the cutting edge.' },
    burinLength: { default: 2.35, min: 1.65, max: 3.15, about: 'Overall length of the engraving burin from palm handle to bevelled steel point, in units.' },
    turnSpeed: { default: 1.0, min: 0.55, max: 1.8, about: 'How briskly the craftsman rolls the handle and slides the highlight out to the cutting edge.' },
    bevelAngle: { default: 0.14, min: -0.35, max: 0.45, about: 'Settled tilt angle of the burin as the cutting edge catches the lamp, in radians.' },
    edgeStar: { default: 0.46, min: 0.22, max: 0.78, about: 'Size of the crisp lamp reflection star that settles on the bevelled cutting edge, in units.' },
    benchDust: { default: 12, min: 0, max: 28, about: 'How many fine metal and bench dust specks drift down from the turning burin; 0 for none.' },
  },
  variants: {
    chromeSpin: {
      about: 'A polished steel handle spins and catches a white glint on its collar.',
      colors: ['#364666', '#d5e6f5', '#b3ebff', '#ffffff'],
      scale: 1.45,
      params: { handleTurn: 2, turnSpeed: 1.38, burinLength: 1.8, bevelAngle: 0, shineStrength: 1.6, edgeStar: 0.42, benchDust: 0 },
      parts: {
        shank: { off: true },
        shankShine: { offset: [-0.5, 0.065], stretch: [0.77, 0.35], speed: 1.3 },
        handle: { offset: [0.56, 0] },
        rollArc: { offset: [0.56, 0] },
        edgeGlint: { offset: [-0.81, 0.18] },
      },
    },
    brassWorkshop: {
      about: 'Warm walnut hardwood grip, burnished brass ferrule and bright golden-white lamp gleam on the steel cutting point.',
      colors: ['#d4dce8', '#8c522b', '#f5c767', '#ffffff'],
      params: { shineStrength: 1.7, edgeStar: 0.64, benchDust: 18 },
    },
    quickFlip: {
      about: 'A brisk, steep roll of a compact burin angled downward toward the plate with no drifting bench dust.',
      speed: 1.35,
      params: { handleTurn: 1.85, turnSpeed: 1.6, burinLength: 1.8, bevelAngle: -0.28, benchDust: 0 },
      parts: { benchDust: { off: true } },
    },
    silverPoint: {
      about: 'A long, slender silver-blue engraving burin turning slowly under soft lamp light with no roll arc.',
      colors: ['#a8e2ff', '#3a5780', '#e3f7ff'],
      speed: 0.78,
      glow: 1.35,
      params: { burinLength: 2.95, handleTurn: 0.55, shineStrength: 1.55, edgeStar: 0.68 },
      parts: { rollArc: { off: true } },
    },
    copperBit: {
      about: 'Warm burnished copper-steel shank and mahogany grip pitched upward with a bold edge star and heavy bench specks.',
      colors: ['#e88a68', '#662b22', '#ffd399'],
      params: { bevelAngle: 0.36, handleTurn: 1.45, edgeStar: 0.72, benchDust: 24 },
    },
    foldingEdge: {
      about: 'A brushed steel arm pivots upward as a bright specular gleam sweeps along its beveled metal edge and flashes at the corner.',
      colors: ['#9eb4cc', '#364559', '#d8eeff', '#ffffff'],
      speed: 1.18,
      scale: 1.15,
      params: { handleTurn: 2, turnSpeed: 1.5, burinLength: 2.9, bevelAngle: 0.45, shineStrength: 1.95, edgeStar: 0.34, benchDust: 0 },
      parts: {
        handle: { off: true },
        benchDust: { off: true },
        shank: { offset: [-0.66, -0.26] },
        shankShine: { offset: [-0.66, -0.26] },
        edgeGlint: { offset: [-0.66, -0.26] },
        rollArc: { offset: [1.36, 0.44], stretch: [0.66, 0.56], speed: 1.28 },
      },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
