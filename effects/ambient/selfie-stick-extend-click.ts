import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { telescopingStick } from '../../shapes/ambient-selfie-stick-extend-click.ts';

type Params =
  | 'reach'
  | 'segmentCount'
  | 'snapSpeed'
  | 'lockGlint'
  | 'shaftWidth'
  | 'clampSize'
  | 'streakWidth'
  | 'sparks';

const DURATION = 1.15;
const ROOM = 1.24;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const reach = fx.p.reach;
  const segments = Math.round(fx.p.segmentCount);
  const snapSpeed = fx.p.snapSpeed;
  const glint = fx.p.lockGlint;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Extension window scales inversely with snapSpeed, leaving a proud locked hold before brisk retract & clean vanish.
  const extEnd = Math.max(0.22, Math.min(0.5, 0.38 / Math.sqrt(snapSpeed)));
  const holdEnd = Math.min(0.66, extEnd + 0.22);
  const vanishAt = 0.84;

  // Bold quad proportions with generous right margin so even clampSize=max never clips the quad edge.
  const quadHalfW = reach * 0.74 + 0.42;
  const quadHalfH = Math.max(0.58, 0.6 * Math.max(fx.p.shaftWidth, fx.p.clampSize));
  const ratio = quadHalfW / quadHalfH;
  const quadCenterX = quadHalfW * 0.84 - 0.18;

  // World-space x of handle end and full telescoping travel (matching shader's -0.54..+0.50 mapping).
  const xHandleEnd = quadCenterX - 0.54 * quadHalfW;
  const travel = 1.04 * quadHalfW;

  /** Overall telescoping progress 0..1 across extension, holding proudly, then retracting briskly back into handle. */
  const extCurve = (u: number): number => {
    if (calm) {
      if (u < extEnd) return ease.smooth(u / extEnd);
      if (u <= holdEnd) return 1;
      return Math.max(0, 1 - ease.smooth((u - holdEnd) / (vanishAt - holdEnd)));
    }
    if (u < extEnd) return ease.outCubic(u / extEnd);
    if (u <= holdEnd) return 1;
    if (u >= vanishAt) return 0;
    return 1 - ease.inCubic((u - holdEnd) / (vanishAt - holdEnd));
  };

  /** Thickness holds bold while retracting and snaps cleanly off by vanishAt so flat themes leave zero hairline scraps. */
  const thickCurve = (u: number): number => {
    if (u < 0.04) return 0.72 + 0.28 * ease.out(u / 0.04);
    if (u <= vanishAt - 0.06) return 1;
    if (u >= vanishAt) return 0;
    const s = 1 - ease.inCubic((u - (vanishAt - 0.06)) / 0.06);
    return flat && s < 0.48 ? 0 : s;
  };

  // ---- Part 1: Stepped telescoping selfie stick with ribbed handle, tubes, locking collars and tip phone clamp.
  fx.shape(telescopingStick, {
    name: 'pole',
    pos: [quadCenterX, 0],
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.45,
    alpha: flat
      ? keys([0, 1], [vanishAt, 1], [vanishAt + 0.02, 0], [1, 0])
      : keys([0, 0.85], [0.06, 1], [holdEnd + 0.06, 1], [vanishAt, 0], [1, 0]),
    p: {
      ext: extCurve,
      segments,
      width: fx.p.shaftWidth,
      clampSize: fx.p.clampSize,
      glint,
      thick: thickCurve,
      ratio,
    },
  });

  // ---- Part 2: Twin sleek snap-out motion ribbons racing along the upper & lower shaft edges.
  if (fx.p.streakWidth > 0) {
    const ribbonW = 0.075 * fx.p.streakWidth * (flat ? 1.25 : 1);
    const yOff = 0.21 * fx.p.shaftWidth;
    for (const sign of [-1, 1] as const) {
      const path = (s: number, u: number): Vec2 => {
        const curTip = xHandleEnd + travel * extCurve(u);
        const x = xHandleEnd + s * (curTip - xHandleEnd);
        const arch = sign * (yOff + 0.06 * Math.sin(s * Math.PI));
        return [x, arch];
      };
      fx.ribbon({
        name: 'motionLines',
        dur: DURATION * (extEnd + 0.24),
        path,
        head: (u) => ease.outCubic(Math.min(1, u * 1.35)),
        tail: (u) => ease.inCubic(Math.max(0, (u - 0.18) / 0.82)),
        width: (u) => ribbonW * keys([0, 0.3], [0.22, 1], [0.78, 0.45], [0.92, 0], [1, 0])(u),
        taper: (s) => Math.sin(s * Math.PI),
        color: ['accent', 'primary', 'core'],
        alpha: keys([0, 1], [0.88, 1], [0.95, 0], [1, 0]),
        glow: 0.85,
        segments: 16,
      });
    }
  }

  // ---- Part 3 & 4 & 5: Sequential joint lock rings, sunlight glint flares, and ratchet spark ticks!
  const sparkSize = pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.25);
  const sparkAlpha = pix ? undefined : fade(0.05, 0.35);
  const glintSize = (pix ? 0.12 : 0.18) * glint * Math.sqrt(fx.p.shaftWidth);

  for (let i = 0; i < segments; i += 1) {
    const frac = (i + 1) / segments;
    // Exact moment this segment snaps locked.
    const lockU = extEnd * Math.pow(frac, 0.72);
    const lockAt = DURATION * lockU;
    const jointX = xHandleEnd + travel * frac;
    const isTip = i === segments - 1;
    const ringR = (isTip ? 0.56 : 0.32) * glint;

    // Crisp lock ring popping at each joint click (bolder full-reach halo at the tip clamp!).
    if (flat) {
      fx.shape(solidRing, {
        name: 'lockRings',
        at: lockAt,
        dur: isTip ? 0.28 : 0.2,
        pos: [jointX, 0],
        size: ringR,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(isTip ? 0.16 : 0.13, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'lockRings',
        at: lockAt,
        dur: isTip ? 0.3 : 0.22,
        pos: [jointX, 0],
        size: ringR * ROOM,
        color: 'accent',
        color2: 'core',
        glow: 0.95,
        alpha: fall(0.18, ease.out),
        p: { radius: ramp(0.18 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.15 / ROOM, 0.03 / ROOM, ease.out) },
      });
    }

    // Brief sharp sunlight glint star flashing right on the locking collar.
    fx.sprites({
      name: 'jointGlints',
      at: lockAt,
      sprite: 'flare',
      count: (isTip ? 3 : 2) * k,
      emit: 0.03,
      life: isTip ? [0.22, 0.34] : [0.16, 0.26],
      from: { shape: 'disc', r: 0.07 * fx.p.shaftWidth, at: [jointX, 0.04 * fx.p.shaftWidth] },
      speed: [0.05, 0.2],
      gravity: -0.25,
      size: [glintSize * (isTip ? 1.15 : 0.75), glintSize * (isTip ? 1.7 : 1.15)],
      sizeOver: pix ? keys([0, 0.5], [0.35, 1], [0.75, 0.65], [1, 0]) : bump(0.32),
      alphaOver: pix ? undefined : bump(0.32),
      spin: calm || pix ? 0 : [-2.2, 2.2],
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });

    // Mechanical ratchet-click spark ticks arcing downward under real gravity.
    if (fx.p.sparks > 0) {
      const perJoint = Math.max(1, (fx.p.sparks / segments) * (isTip ? 1.6 : 0.85)) * k;
      fx.sprites({
        name: 'sparks',
        at: lockAt,
        sprite: 'spark',
        count: perJoint,
        emit: 0.03,
        life: [0.2, 0.36],
        from: { shape: 'ring', r: 0.09 * fx.p.shaftWidth, at: [jointX, 0] },
        speed: [calm ? 0.8 : 1.5, calm ? 1.6 : 3.2],
        gravity: 4.8,
        drag: 3.4,
        size: [0.052, 0.088],
        aspect: pix ? [1.3, 2.0] : [2.2, 3.8],
        sizeOver: sparkSize,
        alphaOver: sparkAlpha,
        color: ['core', 'accent', 'primary'],
        glow: 0.95,
      });
    }

    // Distinct crisp mechanical ratchet click per joint!
    fx.sound('pop', { at: lockAt, volume: isTip ? 0.7 : 0.42, pitch: 1.25 + i * 0.2 });
  }

  // ---- Part 6: Sun-glint tip light as full extension locks.
  const tipX = xHandleEnd + travel;
  fx.light({
    name: 'light',
    at: DURATION * extEnd * 0.75,
    dur: DURATION * 0.42,
    pos: [tipX, 0],
    color: 'accent',
    intensity: bump(0.28),
    radius: reach * 1.8,
  });

  // Opening thumb-flick whoosh + crisp tip-lock chime & tactile feel.
  fx.sound('whoosh', { at: 0, volume: 0.45, pitch: 1.45 });
  fx.sound('sparkle', { at: DURATION * extEnd, volume: 0.45, pitch: 1.35 });
  if (!calm) {
    fx.feel({ at: DURATION * extEnd, shake: 0.05, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'ambient.selfie-stick-extend-click',
  title: 'Selfie Stick Extend Click',
  category: 'ambient',
  kind: 'jolt',
  objects: ['pole'],
  source: 'selfie-stick-extend-click/selfie-stick-segment-snap-out',
  use: 'A folded telescoping selfie stick snaps outward along +x segment by segment, each locking collar catching a bright sun glint and crisp ratchet click.',
  find: {
    en: [
      'selfie stick', 'telescoping pole', 'extend click', 'snap out', 'ratchet joint',
      'metal rod', 'camera pole', 'joint glint', 'folding pole', 'tourist prop',
    ],
    zh: ['自拍杆', '伸缩杆', '弹开卡扣', '金属反光', '节段展开', '卡嗒声', '观光道具'],
  },
  events: ['ui.ready', 'ui.select', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  center: [1.5, 0],
  extentMax: 3.8,
  elemental: true,
  params: {
    reach: {
      default: 2.2, min: 1.2, max: 3.4,
      about: 'Full extended length of the telescoping selfie stick in units; 2.2 reaches comfortably out from a hand.',
    },
    segmentCount: {
      default: 4, min: 2, max: 6,
      about: 'Number of telescoping tube sections that snap outward in sequence; rounded to a whole number.',
    },
    snapSpeed: {
      default: 1, min: 0.45, max: 1.8,
      about: 'How briskly the telescoping segments unlock and snap outward: 0.45 extends deliberately, 1.8 whips out sharply.',
    },
    lockGlint: {
      default: 1, min: 0.3, max: 2,
      about: 'Size and brightness of the sunlight glint flares and locking rings flashing at each joint as it clicks home.',
    },
    shaftWidth: {
      default: 1, min: 0.55, max: 1.75,
      about: 'Thickness of the grip handle, stepped metallic tubes and joint collars: 0.55 is a slender pocket rod, 1.75 bold.',
    },
    clampSize: {
      default: 1, min: 0.5, max: 1.8,
      about: 'Size of the spring-loaded phone cradle clamp riding on the tip of the outermost segment.',
    },
    streakWidth: {
      default: 1, min: 0, max: 2,
      about: 'Width of the twin snap-out motion ribbons racing along the extending shaft; 0 for none.',
    },
    sparks: {
      default: 12, min: 0, max: 28,
      about: 'Crisp metallic ratchet ticks thrown off each joint as it locks into place; 0 for none.',
    },
  },
  variants: {
    sunsetOverlook: {
      about: 'Warm golden-hour sunlight glinting off a long five-segment stick with bold flares and sunset amber trails.',
      colors: ['#ffb347', '#6b2d3e', '#fff0a6'],
      params: { reach: 2.8, segmentCount: 5, lockGlint: 1.65, streakWidth: 1.5, sparks: 18 },
    },
    pocketFlick: {
      about: 'A compact three-segment pocket rod that whips out fast with crisp silver ticks and slim trails.',
      colors: ['#c7d5e8', '#2c3647', '#6ee7ff'],
      params: { reach: 1.35, segmentCount: 3, snapSpeed: 1.75, shaftWidth: 0.7, clampSize: 0.8, sparks: 8 },
      speed: 1.35, pitch: 1.3,
    },
    touristPop: {
      about: 'A bright, chunky cartoon tourist stick in hot coral and turquoise with big clamp jaws and lively ratchet clicks.',
      colors: ['#ff5e7e', '#1c7ed6', '#ffe066'],
      params: { shaftWidth: 1.55, clampSize: 1.6, segmentCount: 4, lockGlint: 1.4, sparks: 24 },
    },
    stealthCarbon: {
      about: 'A sleek six-segment carbon-fibre extension pole with subtle teal glints, no motion streaks and quiet ticks.',
      colors: ['#3a4b5c', '#18212b', '#1fd6a8'],
      params: { reach: 2.6, segmentCount: 6, shaftWidth: 1.05, clampSize: 1.15, lockGlint: 0.75, streakWidth: 0, sparks: 4 },
      parts: { lockRings: { off: true } }, volume: 0.55, shake: 0,
    },
    heavyRig: {
      about: 'An oversized camera boom pole extending slowly to long reach with heavy locking rings and wide golden sparks.',
      colors: ['#ffd166', '#4a3b5c', '#5ce1e6'],
      params: { reach: 3.1, segmentCount: 5, snapSpeed: 0.6, shaftWidth: 1.6, clampSize: 1.5, sparks: 26 },
      speed: 0.8, pitch: 0.8, shake: 1.5,
    },
    frostLock: {
      about: 'Frost chips scatter from the metal collars as a short steel shaft locks into place.',
      colors: ['#7694ad', '#283d55', '#aceaff'],
      params: { reach: 1.2, segmentCount: 2, snapSpeed: 0.75, shaftWidth: 1.65, clampSize: 0.5, lockGlint: 0.65, streakWidth: 0, sparks: 28 },
      parts: { lockRings: { off: true }, sparks: { size: 0.78 }, light: { off: true } },
      speed: 0.72, glow: 0.18, density: 1.8, scale: 1.45,
    },
    rhythmicClicks: {
      about: 'Six sequential steel lock rings, sharp glints and metallic sparks firing along a line in crisp rhythmic clicks without the pole.',
      colors: ['#f0b24a', '#4b5563', '#9fc2e6'],
      params: { reach: 2.65, segmentCount: 6, snapSpeed: 0.45, lockGlint: 1.65, shaftWidth: 1.15, streakWidth: 0, sparks: 28 },
      parts: { pole: { off: true }, sparks: { size: 1.2 } },
      speed: 0.9, pitch: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
