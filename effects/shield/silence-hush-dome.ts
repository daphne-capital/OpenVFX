import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { chalkForumRing, silenceHushDome } from '../../shapes/shield-silence-hush-dome.ts';

type Params =
  | 'ringRadius'
  | 'riseSpeed'
  | 'chalkGlow'
  | 'domeHeight'
  | 'refractBands'
  | 'rimThickness'
  | 'chalkDust'
  | 'hushMotes';

/** Total duration of chalk drawing, silence dome ascent, apex seal and clean hush close, in seconds. */
const DURATION = 1.4;
const TAU = Math.PI * 2;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the chalk circle completes gently and the silence dome rises smoothly without
 * sharp closure flashes or camera zoom shifts.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const ringR = fx.p.ringRadius;
  const rSpeed = fx.p.riseSpeed;
  const cGlow = fx.p.chalkGlow;
  const dHeight = fx.p.domeHeight;
  const bands = Math.round(fx.p.refractBands);
  const rimT = fx.p.rimThickness;
  const dustN = fx.p.chalkDust;
  const moteN = fx.p.hushMotes;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hotCore: Role = fx.look.backdrop === 'light' && !fx.recoloured() ? 'gold' : 'core';

  // Layout geometry (world units)
  const baseY = -0.44 * k;
  const ringHalfW = ringR * 1.24 * k;
  const ringHalfH = ringR * 0.54 * k;
  // Dome radius R = 0.76 in UV -> domeQuadW = ringR / 0.76 aligns the curved dome equator cleanly with the chalk ring!
  const domeQuadW = (ringR * 0.88 / 0.76) * k;
  const domeQuadH = domeQuadW * (0.98 * dHeight);
  // Dome equator sits at uv.y = -0.46 inside silenceHushDome -> pos.y = baseY + 0.46 * domeQuadH
  const domePosY = baseY + 0.46 * domeQuadH;

  // Chalk drawing sweep starts clearly underway (0.12 -> 1.0) and finishes by u = 0.28; closure flash peaks at u = 0.28
  const sweepU = (u: number): number => lerp(0.12, 1.0, ease.out(clamp01(u / 0.28)));
  const closeFlash = (u: number): number => {
    if (calm) return 0.35 * Math.exp(-Math.pow((u - 0.28) / 0.14, 2));
    return Math.exp(-Math.pow((u - 0.28) / 0.08, 2)) * (0.65 + 0.45 * cGlow);
  };

  // Dome ascent starts right as the chalk circle nears closure (u = 0.20) and climbs at riseSpeed
  const climbDur = Math.min(0.46, Math.max(0.18, 0.34 / Math.sqrt(rSpeed)));
  const domeRise = (u: number): number => {
    const raw = clamp01((u - 0.20) / climbDur);
    return calm ? ease.smooth(raw) : ease.outCubic(raw);
  };
  const sealU = 0.20 + climbDur;
  const apexSeal = (u: number): number => {
    const dt = u - sealU;
    if (dt < -0.04) return 0;
    return Math.exp(-Math.pow(dt / 0.12, 2)) * (calm ? 0.5 : 1.15);
  };

  // Clean open/close envelopes (flat themes drop alpha cleanly right after open reaches 0)
  const openEnv = keys([0, 0.55], [0.05, 1], [0.75, 1], [0.85, 0]);
  const domeOpenEnv = keys([0, 0], [0.18, 0], [0.24, 1], [0.74, 1], [0.84, 0]);
  const flatCutAlpha = keys([0, 1], [0.83, 1], [0.86, 0]);
  const softAlpha = keys([0, 0.55], [0.05, 0.96], [0.75, 0.92], [0.88, 0]);

  // ---- 1. Pale chalk circle drawn on the forum flagstones (space: 'ground')
  fx.shape(chalkForumRing, {
    name: 'chalkRing',
    space: 'ground',
    dur: DURATION,
    pos: [0, baseY],
    size: [ringHalfW, ringHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: own('chalkRing') ? 'primary' : 'accent',
    glow: soft ? 0.68 : 0.06,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      sweep: sweepU,
      glow: cGlow,
      flash: closeFlash,
      open: openEnv,
    },
  });

  // ---- 2. Live chalk-trace ribbon sweeping around the flagstone ellipse as the circle closes
  const traceRx = ringHalfW * 0.68;
  const traceRy = ringHalfH * 0.68;
  const traceDur = DURATION * 0.42;
  const tracePaint: readonly Role[] = own('chalkTrace')
    ? ['primary', 'secondary']
    : soft
      ? [hotCore, 'primary', 'accent']
      : ['primary', 'accent'];
  fx.ribbon({
    name: 'chalkTrace',
    space: 'ground',
    dur: traceDur,
    segments: 36,
    head: (u) => ease.out(clamp01(u / 0.66)),
    tail: (u) => ease.in(clamp01((u - 0.35) / 0.55)),
    width: (u) => (0.065 + 0.04 * cGlow) * (pix ? 1.2 : 1) * k * keys([0, 0.5], [0.25, 1], [0.78, 0.85], [0.90, 0])(u),
    taper: (s) => 0.4 + 0.6 * Math.sin(Math.PI * s),
    path: (s): Vec2 => {
      const ang = s * TAU - Math.PI;
      return [Math.cos(ang) * traceRx, baseY + Math.sin(ang) * traceRy];
    },
    color: tracePaint,
    alpha: keys([0, 0.96], [0.86, 0.96], [0.92, 0]),
    glow: soft ? 0.92 : 0.1,
  });

  // ---- 3. Rising hemispherical silence dome bending courtyard light as it climbs
  fx.shape(silenceHushDome, {
    name: 'hushDome',
    dur: DURATION,
    pos: [0, domePosY],
    size: [domeQuadW, domeQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('hushDome') ? 'primary' : 'accent',
    glow: soft ? 0.72 : 0.08,
    alpha: flat ? keys([0, 0], [0.19, 0], [0.21, 1], [0.83, 1], [0.86, 0]) : keys([0, 0], [0.19, 0], [0.26, 0.95], [0.74, 0.90], [0.87, 0]),
    p: {
      rise: domeRise,
      bands,
      rim: rimT,
      seal: apexSeal,
      open: domeOpenEnv,
    },
  });

  // ---- 4. Rising horizontal acoustic hush rings hugging the dome's curved contour as it seals
  const ringShape = flat ? solidRing : ring;
  const maxDomeApexH = domeQuadH * 0.76;
  const hushRingSpecs: readonly { at: number; dur: number; peakFrac: number }[] = [
    { at: DURATION * 0.26, dur: DURATION * 0.46, peakFrac: 0.82 },
    { at: DURATION * 0.39, dur: DURATION * 0.42, peakFrac: 0.90 },
  ];
  for (const hr of hushRingSpecs) {
    const ringHorizR = (u: number): number => {
      const yFrac = hr.peakFrac * ease.outCubic(u);
      const horizR = Math.sqrt(Math.max(0.08, 1 - yFrac * yFrac));
      return ringR * 1.02 * horizR * k;
    };
    fx.shape(ringShape, {
      name: 'hushRings',
      space: 'ground',
      at: hr.at,
      dur: hr.dur,
      pos: (u): Vec2 => [0, baseY + maxDomeApexH * hr.peakFrac * ease.outCubic(u)],
      size: [ringHorizR, (u) => ringHorizR(u) * 0.43],
      color: own('hushRings') ? 'primary' : 'accent',
      color2: own('hushRings') ? 'secondary' : hotCore,
      glow: soft ? 0.86 : 0.08,
      alpha: flat ? keys([0, 1], [0.76, 1], [0.84, 0]) : keys([0, 0.9], [0.25, 0.82], [0.88, 0]),
      p: flat
        ? { radius: 0.78, width: (u) => 0.13 * chunk * (0.7 + 0.35 * rimT) * keys([0, 0.8], [0.2, 1], [0.76, 0])(u) }
        : { radius: 0.78, width: (u) => 0.10 * (0.65 + 0.4 * rimT) * (1 - u * 0.65), bloom: 0.72 },
    });
  }

  // Dynamic hush light attached to hushDome
  fx.light({
    name: 'hushDome',
    dur: DURATION,
    pos: [0, baseY + maxDomeApexH * 0.45],
    color: 'accent',
    intensity: (u) => (0.25 + 1.15 * domeRise(u) + 0.65 * closeFlash(u)) * keys([0, 1], [0.75, 1], [0.88, 0])(u),
    radius: ringR * 2.2,
  });

  // ---- 5. Chalk powder lifted along the closing ring and settling to the flagstones (real downward gravity!)
  if (dustN >= 1) {
    const dustPaint: readonly Role[] = own('chalkDust') ? ['primary', 'secondary'] : ['secondary', 'primary'];
    const puffUnit = 1 / Math.pow(chunk, 0.32);
    fx.sprites({
      name: 'chalkDust',
      sprite: 'puff',
      at: 0.04,
      count: Math.max(3, Math.round(dustN * 0.55)) * fx.intensity,
      emit: DURATION * 0.30,
      life: [0.38, 0.58],
      from: { shape: 'ring', r: ringR * 0.84 * k, at: [0, baseY] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: calm ? [0.42, 0.85] : [0.78, 1.55],
      gravity: calm ? 1.8 : 3.2,
      drag: 1.9,
      size: [0.15 * puffUnit, 0.25 * puffUnit],
      sizeOver: flat
        ? keys([0, 0.35], [0.22, 1.05], [0.7, 0.8], [0.94, 0])
        : keys([0, 0.35], [0.25, 1.08], [0.75, 1.12], [1, 0.45]),
      rot: [0, 6.28],
      spin: [-1.4, 1.4],
      alpha: soft ? 0.68 : 1,
      alphaOver: flat ? undefined : fade(0.14, 0.42),
      color: dustPaint,
      glow: soft ? 0.38 : 0.05,
    });

    fx.sprites({
      name: 'chalkDust',
      sprite: 'mote',
      at: DURATION * 0.24,
      count: Math.max(3, Math.round(dustN * 0.45)) * fx.intensity,
      emit: 0.14,
      life: [0.34, 0.54],
      from: { shape: 'ring', r: ringR * 0.86 * k, at: [0, baseY + 0.04] },
      dir: Math.PI / 2,
      spread: 1.05,
      speed: calm ? [0.5, 0.95] : [0.95, 1.85],
      gravity: calm ? 2.2 : 3.8,
      drag: 1.65,
      size: pix ? [0.06, 0.095] : [0.065, 0.115],
      sizeOver: flat ? keys([0, 0.45], [0.2, 1], [0.72, 0.72], [0.94, 0]) : bump(0.24),
      alphaOver: flat ? undefined : fade(0.1, 0.38),
      color: dustPaint,
      glow: soft ? 0.52 : 0.06,
    });
  }

  // ---- 6. Muffled courtyard dust & quiet sparkles suspended inside the rising hush dome
  if (moteN >= 1) {
    const motePaint: readonly Role[] = own('hushMotes')
      ? ['primary', 'secondary']
      : soft
        ? [hotCore, 'accent', 'primary']
        : ['accent', 'primary'];
    fx.sprites({
      name: 'hushMotes',
      sprite: 'flare',
      at: DURATION * 0.22,
      count: Math.max(3, Math.round(moteN)) * fx.intensity,
      emit: DURATION * 0.28,
      life: [0.38, 0.56],
      from: { shape: 'box', w: ringR * 1.15 * k, h: maxDomeApexH * 0.55, at: [0, baseY + maxDomeApexH * 0.32] },
      dir: Math.PI / 2,
      spread: 0.9,
      speed: calm ? [0.18, 0.42] : [0.35, 0.78],
      gravity: calm ? -0.55 : -1.15,
      drag: 1.85,
      size: pix ? [0.065, 0.105] : [0.075, 0.135],
      sizeOver: flat ? keys([0, 0.4], [0.22, 1], [0.72, 0.72], [0.94, 0]) : bump(0.26),
      wobble: { amp: calm ? 0.03 : 0.08, freq: 1.2 },
      alphaOver: flat ? undefined : fade(0.14, 0.38),
      color: motePaint,
      glow: 0.94,
    });
  }

  // ---- Camera feel & hushed arcane audio
  if (!calm) {
    fx.feel({ at: DURATION * 0.28, shake: 0.05, zoom: -0.014 });
  }
  fx.sound('whoosh', { at: 0.04, pitch: 0.85, volume: 0.42 });
  fx.sound('rise', { at: DURATION * 0.24, pitch: 0.78, volume: 0.52 });
  fx.sound('sparkle', { at: DURATION * sealU, pitch: 1.05, volume: 0.44 });
}

export default defineEffect({
  id: 'shield.silence-hush-dome',
  title: 'Silence Hush Dome',
  category: 'shield',
  kind: 'trace',
  objects: [],
  use: 'A pale chalk circle draws across stone flagstones and lifts into a hushed dome that bends light as it climbs and seals.',
  find: {
    en: ['silence dome', 'hush dome', 'chalk ring', 'mute shield', 'quiet ward', 'sound barrier', 'arcane dome', 'silence magic'],
    zh: ['静默穹顶', '沉默护盾', '粉笔法阵', '静音结界', '隔音光罩', '沉寂法罩'],
  },
  events: ['spell.cast', 'shield.hit', 'debuff.clear'],
  timing: 'once',
  duration: DURATION,
  attack: 0.10,
  extent: 2.45,
  center: [0, 0.12],
  // At ringRadius 2.15, domeHeight 1.55 and chalkDust 40 the chalk ring, tall dome and settling dust reach ~3.7 units.
  extentMax: 4.1,
  elemental: true,
  source: 'silence-hush-dome/veyle-chalk-ring-rise',
  params: {
    ringRadius: {
      default: 1.45, min: 0.85, max: 2.15,
      about: 'Radius of the chalk circle drawn on the flagstones and the rising silence dome above it, in units.',
    },
    riseSpeed: {
      default: 1.0, min: 0.45, max: 1.8,
      about: 'How swiftly the hushed silence dome lifts from the closed chalk circle to seal overhead.',
    },
    chalkGlow: {
      default: 1.0, min: 0.3, max: 1.85,
      about: 'Brightness and bloom of the drawn chalk ring, closure flash and carved forum notches.',
    },
    domeHeight: {
      default: 1.0, min: 0.55, max: 1.55,
      about: 'Vertical crown height of the rising silence dome relative to its chalk base radius.',
    },
    refractBands: {
      default: 4, min: 2, max: 7,
      about: 'Number of bent-light meridian ribs curving up the silence dome; rounded to a whole number.',
    },
    rimThickness: {
      default: 1.0, min: 0.45, max: 1.85,
      about: 'Boldness of the dome outer Fresnel shell rim and rising acoustic hush rings.',
    },
    chalkDust: {
      default: 18, min: 0, max: 40,
      about: 'Fine chalk powder grains lifted along the drawing circle and settling back down; 0 for none.',
    },
    hushMotes: {
      default: 14, min: 0, max: 32,
      about: 'Muffled floating dust motes suspended in the still air beneath the rising dome; 0 for none.',
    },
  },
  variants: {
    forumSilence: {
      about: 'Ruined stone forum hush: pale slate dome lifting calmly over luminous ivory chalk and still silver motes.',
      colors: ['#e2e8f0', '#64748b', '#94d2bd', '#ffffff'],
      params: { ringRadius: 1.65, domeHeight: 1.15, chalkGlow: 1.3, refractBands: 5, hushMotes: 22 },
    },
    wardenSeal: {
      about: 'Urgent sanctuary ward: wide, swift indigo-and-gold silence dome with bold refraction ribs and crisp chalk flash.',
      colors: ['#ffd166', '#4361ee', '#4cc9f0', '#ffffff'],
      speed: 1.22,
      params: { ringRadius: 1.9, riseSpeed: 1.65, rimThickness: 1.55, chalkGlow: 1.6, chalkDust: 32 },
    },
    duskCupola: {
      about: 'Slow twilight stone cupola: tall plum-amber hush dome climbing gently with dense light-bending bands.',
      colors: ['#f4a261', '#5a4e7c', '#e9c46a', '#fff3d6'],
      speed: 0.78,
      params: { domeHeight: 1.45, riseSpeed: 0.55, refractBands: 6, chalkDust: 24, hushMotes: 18 },
    },
    canvasBillow: {
      about: 'A sand-colored canopy swells upward from a broad base, pulling its curved seams taut.',
      colors: ['#51281b', '#ffcc88', '#271715', '#553427'],
      glow: 0,
      speed: 0.8,
      params: { ringRadius: 1.9, domeHeight: 0.78, riseSpeed: 0.55, refractBands: 7, rimThickness: 0.45, chalkDust: 0, hushMotes: 0 },
      parts: { chalkRing: { off: true }, chalkTrace: { off: true }, hushRings: { off: true } },
    },
    quietCircle: {
      about: 'Minimal muffled ward: compact low-profile teal-silver hush dome with a crisp rim and no loose dust or motes.',
      scale: 0.85,
      params: { ringRadius: 1.0, domeHeight: 0.7, chalkDust: 0, hushMotes: 0 },
      parts: { chalkTrace: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
