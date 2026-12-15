import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { airCrackWave, dojoMat, snapCrack } from '../../shapes/impact-snap-kick-whip-glow.ts';

const DURATION = 1.05;
const MAT_Y = -0.92;
const SNAP_T = 0.14;

type Params =
  | 'arcLength'
  | 'trailFade'
  | 'glowWidth'
  | 'kickHeight'
  | 'whipCurve'
  | 'snapSize'
  | 'crackSpread'
  | 'sparks';

function buildKick(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  const arcLen = fx.p.arcLength;
  const trailFade = fx.p.trailFade;
  const glowW = fx.p.glowWidth;
  const kickH = fx.p.kickHeight;
  const curveDepth = fx.p.whipCurve;
  const snapSize = fx.p.snapSize;
  const crackSpread = fx.p.crackSpread;

  // Whip-kick geometry:
  // Starts at hip height on the left (hipX, hipY), sweeps out and UP in a taut accelerating whip curve
  // to a crisp snap apex at the upper-right (apexX, apexY).
  const hipX = -arcLen * 0.48;
  const hipY = -0.38;
  const apexX = arcLen * 0.54;
  const apexY = hipY + kickH;

  // Quadratic Bezier control point pulled forward-low so the leg swings up from hip height with whip tension!
  const ctrlX = lerp(hipX, apexX, 0.64) + curveDepth * 0.55;
  const ctrlY = lerp(hipY, apexY, 0.16) - curveDepth * 0.34;

  const whipPoint = (s: number, u: number): [number, number] => {
    const t = clamp01(s);
    const inv = 1 - t;
    // Slight upward air-drift as the hung trail cools and thins.
    const drift = calm ? 0 : u * 0.08 * t;
    const x = inv * inv * hipX + 2 * inv * t * ctrlX + t * t * apexX;
    const y = inv * inv * hipY + 2 * inv * t * ctrlY + t * t * apexY + drift;
    return [x, y];
  };

  // Tangent angle at the top snap apex (s = 1) for aligning the directional snap star and sonic waves!
  const tanDx = apexX - ctrlX;
  const tanDy = apexY - ctrlY;
  const apexAngle = Math.atan2(tanDy, tanDx);

  // Timing of the whip ribbon:
  // 0 .. SNAP_T: whips out from hip (0) to snap apex (1)
  // SNAP_T .. hangEnd: hangs in the air for a beat
  // hangEnd .. whipDur: thins to nothing FROM THE FAR END (1) INWARD toward hip (0)!
  const maxDur = flat ? DURATION - 0.1 : DURATION - 0.05;
  const whipDur = Math.min(maxDur, SNAP_T + 0.18 + trailFade);
  const snapU = clamp01(SNAP_T / whipDur);
  const hangEndU = clamp01((SNAP_T + trailFade * 0.38) / whipDur);
  const peelEndU = flat ? 0.94 : 1.0;

  // 1. Grounded training-mat floor strip beneath the kick, closing in sync with the finishing whip arc!
  const matDur = Math.min(maxDur, whipDur + (flat ? 0.02 : 0.1));
  const matHalfW = Math.max(1.25, arcLen * 0.72);
  const matHw = matHalfW + 0.24;
  const matHh = 0.34;
  const matOpen = flat
    ? keys([0, 0.65], [0.06, 1], [0.78, 1], [0.87, 0.52], [0.875, 0])
    : keys([0, 0.85], [0.06, 1], [0.82, 1], [1, 0.86]);

  fx.shape(dojoMat, {
    name: 'dojoMat',
    at: 0,
    dur: matDur,
    pos: [0.05, MAT_Y],
    size: [matHw, matHh],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : fade(0.03, 0.18),
    glow: soft ? 0.32 : 0.05,
    p: {
      hw: matHw,
      hh: matHh,
      halfW: matHalfW,
      thick: 0.11,
      pivotX: hipX * 0.85,
      glowX: (u) => {
        const t = u * matDur;
        return t < SNAP_T ? lerp(hipX, apexX * 0.6, ease.outCubic(clamp01(t / SNAP_T))) : lerp(apexX * 0.6, hipX * 0.2, clamp01((t - SNAP_T) / Math.max(0.2, matDur - SNAP_T)));
      },
      glowAmt: (u) => {
        const t = u * matDur;
        return keys([0, 0.2], [SNAP_T, 1.15], [SNAP_T + trailFade * 0.6, 0.55], [matDur, 0])(t);
      },
      open: matOpen,
    },
  });

  // 2. Main glowing whip-kick arc: whips rapidly out to the snap apex, hangs, then thins from the far end inward!
  // Mapping s in 0..1 across [whipTail(u), whipHead(u)] keeps BOTH ends razor-pointed during extend AND retract!
  const whipHead = (u: number): number => {
    if (u <= snapU) return ease.outExpo(clamp01(u / Math.max(0.02, snapU)));
    if (u <= hangEndU) return 1;
    const peel = clamp01((u - hangEndU) / Math.max(0.05, peelEndU - hangEndU));
    return Math.max(0, 1 - ease.in(peel));
  };
  const whipTail = (u: number): number => {
    if (u <= hangEndU) return 0;
    const peel = clamp01((u - hangEndU) / Math.max(0.05, peelEndU - hangEndU));
    return lerp(0, 0.06, peel);
  };
  const whipSpan = (s: number, u: number): [number, number] => {
    const a = whipTail(u);
    const b = Math.max(a + 0.002, whipHead(u));
    return whipPoint(lerp(a, b, clamp01(s)), u);
  };
  const whipWidth = (u: number): number => {
    if (u <= snapU) return glowW * lerp(0.55, 1, ease.out(clamp01(u / Math.max(0.02, snapU))));
    if (u <= hangEndU) return glowW * lerp(1, 0.84, clamp01((u - snapU) / Math.max(0.05, hangEndU - snapU)));
    const peel = clamp01((u - hangEndU) / Math.max(0.05, peelEndU - hangEndU));
    return flat ? (peel > 0.88 ? 0 : glowW * lerp(0.84, 0.2, ease.in(peel / 0.88))) : glowW * 0.84 * (1 - ease.in(peel));
  };
  const bodyColor: readonly Role[] = own('whipArc')
    ? ['secondary', 'primary', 'primary']
    : ['secondary', 'primary', 'accent'];

  fx.ribbon({
    name: 'whipArc',
    at: 0,
    dur: whipDur,
    head: 1,
    tail: 0,
    width: whipWidth,
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.85,
    path: whipSpan,
    color: bodyColor,
    alpha: flat ? 1 : keys([0, 0.85], [snapU, 1], [hangEndU, 0.95], [1, 0]),
    glow: soft ? 0.85 : 0.12,
    segments: 28,
  });

  // Razor-bright inner whip core filament riding along the outer edge of the arc (shares `whipArc` part name).
  const coreColor: readonly Role[] = own('whipArc')
    ? ['primary', 'primary']
    : soft
      ? ['primary', 'core', 'core']
      : ['accent', 'core'];
  fx.ribbon({
    name: 'whipArc',
    at: 0,
    dur: whipDur * 0.92,
    head: 1,
    tail: 0,
    width: (u) => whipWidth(u * 0.92) * (flat ? 0.34 : 0.3),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.95,
    path: (s, u) => {
      const [x, y] = whipSpan(s, u * 0.92);
      return [x - 0.02 * glowW, y + 0.13 * glowW * Math.sin(clamp01(s) * Math.PI)];
    },
    color: coreColor,
    alpha: flat ? 1 : keys([0, 0.9], [snapU, 1], [0.75, 0.85], [1, 0]),
    glow: soft ? 1 : 0.14,
    segments: 26,
  });

  // 3. Directional snap flash & tight sonic pop ring at the exact top snap apex!
  const snapDur = flat ? 0.34 : 0.38;
  fx.shape(snapCrack, {
    name: 'snapFlash',
    at: SNAP_T - 0.015,
    dur: snapDur,
    pos: [apexX, apexY],
    size: snapSize * (soft ? 1.25 : 1.16) * (calm ? 0.72 : 1),
    rot: apexAngle,
    color: 'primary',
    color2: own('snapFlash') ? 'primary' : 'core',
    color3: 'accent',
    alpha: flat ? 1 : fade(0.04, 0.32),
    glow: soft ? (calm ? 0.62 : 0.95) : 0.14,
    p: {
      open: flat
        ? keys([0, 0.55], [0.18, 1], [0.68, 0.62], [0.8, 0])
        : keys([0, 0.35], [0.16, 1], [0.65, 0.55], [1, 0]),
      ringR: ramp(0.24, 0.88, ease.outCubic),
      ringW: ramp(0.16, flat ? 0 : 0.022, ease.out),
      glow: calm ? 0.55 : 1.15,
    },
  });

  // Kinetic point light at the snap apex sharing `snapFlash` part name for lit hosts.
  fx.light({
    name: 'snapFlash',
    at: SNAP_T - 0.01,
    dur: 0.42,
    pos: [apexX, apexY],
    color: 'primary',
    radius: snapSize * 3.2,
    intensity: (u) => (calm ? 0.75 : 1.25) * keys([0, 0.4], [0.12, 1], [1, 0])(u),
  });

  // 4. Twin directional air-crack sonic wave arcs radiating forward-upward from the snap apex!
  const crackDur = Math.min(maxDur - SNAP_T, 0.46);
  fx.shape(airCrackWave, {
    name: 'airCrack',
    at: SNAP_T + 0.01,
    dur: crackDur,
    pos: [apexX, apexY],
    size: Math.max(0.75, 0.95 * crackSpread),
    rot: apexAngle,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : fade(0.05, 0.35),
    glow: soft ? 0.82 : 0.12,
    p: {
      radius: ramp(0.26, 0.94, ease.outCubic),
      width: ramp(0.1, flat ? 0 : 0.02, ease.out),
      strength: flat
        ? keys([0, 1], [0.7, 0.72], [0.85, 0])
        : keys([0, 0.4], [0.16, 1], [0.68, 0.52], [1, 0]),
    },
  });

  // 5. Kinetic sparks & air glints bursting off the snap apex and along the rising whip arc (real gravity!).
  const totalSparks = Math.max(4, Math.round(fx.p.sparks * fx.intensity * (pixel ? 0.72 : 1) * (calm ? 0.5 : 1)));
  const apexSparks = Math.max(2, Math.round(totalSparks * 0.6));
  const arcSparks = Math.max(2, totalSparks - apexSparks);
  const sparkSizeOver = flat
    ? keys([0, 0.48], [0.22, 1], [0.7, 0.62], [0.78, 0.46], [0.785, 0])
    : keys([0, 0.4], [0.2, 1], [0.75, 0.7], [1, 0]);
  const sparkAlphaOver = flat ? fade(0, 0) : fade(0.05, 0.35);

  // Forward whip-snap sparks spraying off the top apex under real downward gravity.
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    count: apexSparks,
    at: SNAP_T,
    emit: 0.04,
    life: [0.22, 0.48],
    from: { shape: 'disc', r: 0.08, at: [apexX, apexY] },
    dir: apexAngle,
    spread: calm ? 0.75 : 1.35,
    speed: [1.6 * crackSpread, 3.8 * crackSpread],
    drag: 3.8,
    gravity: calm ? 2.0 : 4.2,
    size: pixel ? [0.052, 0.082] : [0.055, 0.095],
    aspect: pixel ? 1 : soft ? [2.2, 4.0] : [1.3, 2.0],
    sizeOver: sparkSizeOver,
    color: own('sparks') ? ['primary', 'secondary'] : soft ? ['core', 'primary', 'accent'] : ['primary', 'accent'],
    alpha: soft ? 0.96 : 1,
    alphaOver: sparkAlphaOver,
    glow: soft ? 0.95 : 0.14,
  });

  // Air-crack glints and cooling sparks trailing along the arc as it hangs and thins inward.
  const arcRemain = Math.max(0.2, maxDur - (SNAP_T + 0.04) - 0.22);
  fx.sprites({
    name: 'sparks',
    sprite: 'flare',
    count: arcSparks,
    at: SNAP_T + 0.04,
    emit: 0.2,
    life: [Math.min(0.22, arcRemain * 0.65), Math.min(0.42, arcRemain)],
    from: { shape: 'line', from: [lerp(hipX, ctrlX, 0.5), lerp(hipY, ctrlY, 0.5)], to: [apexX, apexY] },
    dir: apexAngle - 0.3,
    spread: 1.4,
    speed: [0.55, 1.45],
    drag: 3.0,
    gravity: calm ? 1.5 : 3.2,
    size: pixel ? [0.052, 0.082] : [0.062, 0.115],
    sizeOver: flat ? keys([0, 0.3], [0.28, 1], [0.7, 0.52], [0.72, 0]) : bump(0.28),
    rot: pixel ? 0 : [0, 1.5],
    spin: pixel || calm ? 0 : [-3.5, 3.5],
    color: own('sparks') ? ['primary', 'secondary'] : ['accent', 'secondary'],
    alpha: soft ? 0.92 : 1,
    alphaOver: sparkAlphaOver,
    glow: soft ? 0.88 : 0.14,
  });

  // Crisp martial snap-kick audio & kinetic feel!
  fx.sound('whoosh', { at: 0.01, pitch: 1.24, volume: 0.52 });
  fx.sound('slash', { at: SNAP_T - 0.01, pitch: 1.35, volume: 0.62 });
  fx.sound('hit', { at: SNAP_T, pitch: 1.22, volume: 0.48 });
  fx.feel({ at: SNAP_T, shake: 0.1, hitstop: 28, zoom: 0.022 });
}

export default defineEffect({
  id: 'impact.snap-kick-whip-glow',
  title: 'Snap Kick Whip Glow',
  category: 'impact',
  use: 'A single bright martial-arts whip arc sweeps upward from hip height to a sharp snap at the top of its swing, hangs briefly in mid-air, and thins inward from the far end. Use for snappy kicks, martial combos or agile melee strikes.',
  find: {
    en: [
      'snap kick whip glow', 'whip kick', 'martial arts kick', 'kick arc',
      'leg swing trail', 'air crack kick', 'high kick impact', 'dojo strike',
    ],
    zh: ['鞭腿弧光', '踢击特效', '武术踢技', '凌空弧光', '破空踢击', '道场踢击'],
  },
  events: ['attack.melee', 'hit.light', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  center: [0.1, 0.02],
  // At arcLength 2.65, kickHeight 1.45, snapSize 1.18, crackSpread 1.75, glowWidth 0.64, sparks 44.
  extentMax: 3.4,
  elemental: true,
  source: 'snap-kick-whip-glow/whipline-arc-over-the-mat',
  params: {
    arcLength: {
      default: 1.85,
      min: 1.15,
      max: 2.65,
      about: 'Horizontal reach of the rising snap-kick arc from hip height to the snap apex, in units.',
    },
    trailFade: {
      default: 0.62,
      min: 0.32,
      max: 0.84,
      about: 'How long the whip-arc trail hangs in the air before thinning inward from the far end, in seconds.',
    },
    glowWidth: {
      default: 0.42,
      min: 0.18,
      max: 0.64,
      about: 'Thickness of the glowing whip-arc ribbon at its widest crest, in units.',
    },
    kickHeight: {
      default: 1.06,
      min: 0.48,
      max: 1.48,
      about: 'Vertical rise from hip height to the top snap point, in units.',
    },
    whipCurve: {
      default: 0.46,
      min: 0.16,
      max: 0.82,
      about: 'How deeply the rising leg path bows outward before snapping straight at the top.',
    },
    snapSize: {
      default: 0.72,
      min: 0.38,
      max: 1.18,
      about: 'Size of the directional snap flash and tight sonic ring at the top of the swing, in units.',
    },
    crackSpread: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'How far forward the twin air-crack waves and heel sparks radiate from the snap apex.',
    },
    sparks: {
      default: 18,
      min: 4,
      max: 44,
      about: 'How many kinetic heel sparks and air glints burst off the snap apex and arc.',
    },
  },
  variants: {
    highWhip: {
      about: 'A towering high head-kick whipping steeply upward with a broad luminous trail, huge snap crack and dense sparks.',
      params: { arcLength: 2.35, kickHeight: 1.35, glowWidth: 0.54, snapSize: 1.05, crackSpread: 1.5, sparks: 36 },
    },
    crimsonDojo: {
      about: 'A fierce crimson-and-gold strike whose glowing arc lingers longer over the training mat.',
      colors: ['#ff4a4a', '#8c1d40', '#ffd24a', '#fff8e6'],
      params: { trailFade: 0.82, glowWidth: 0.48, snapSize: 0.92 },
      speed: 0.85,
    },
    razorFlick: {
      about: 'A lightning-quick, needle-thin cyan-white whip snap that clears immediately without outer air-crack waves.',
      colors: ['#5ce6ff', '#2848b8', '#c8f8ff', '#ffffff'],
      speed: 1.35,
      params: { glowWidth: 0.2, trailFade: 0.42, snapSize: 0.55, sparks: 12 },
      parts: { airCrack: { off: true } },
    },
    lowSweep: {
      about: 'A compact, tight low-angle snap kick hugging closer to the mat with quick sparks.',
      scale: 0.84,
      params: { arcLength: 1.45, kickHeight: 0.52, whipCurve: 0.26, crackSpread: 0.7, sparks: 12 },
    },
  },
  build(fx) {
    buildKick(fx, false);
  },
  reduced(fx) {
    buildKick(fx, true);
  },
});
