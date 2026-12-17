import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { plumbBenchGlint, plumbBenchMark, plumbBobBody } from '../../shapes/ambient-plumb-bob-alignment.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'bobWeight'
  | 'swingDamping'
  | 'swingArc'
  | 'cordLength'
  | 'glintWidth'
  | 'knurlDepth'
  | 'dustCount'
  | 'tapSpark';

const DURATION = 2.2;

/** Clean smooth exit envelope: 1 until start, then smoothly down to 0 by end. */
function closeScale(u: number, start = 0.78, end = 0.91): number {
  if (u <= start) return 1;
  if (u >= end) return 0;
  return 1 - ease.in((u - start) / (end - start));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const bobWeight = fx.p.bobWeight;
  const swingDamping = fx.p.swingDamping;
  const swingArc = calm ? fx.p.swingArc * 0.14 : fx.p.swingArc;
  const cordLen = fx.p.cordLength;
  const glintW = fx.p.glintWidth;
  const knurl = fx.p.knurlDepth;
  const tapScale = fx.p.tapSpark;

  // Per-play subtle variation so every seed feels tapped by hand.
  const side = fx.rand.sign();
  const freqJitter = fx.rand.range(0.95, 1.05);
  const glintBias = fx.rand.range(-0.07, 0.07);

  // Geometry anchored vertically around the hanging plumb bob and workbench datum below it.
  const bobScale = (0.72 + 0.28 * bobWeight) * Math.min(1.25, 0.78 + 0.22 * k);
  const bobHalfW = 0.36 * bobScale;
  const bobHalfH = 0.54 * bobScale;
  const pivotY = cordLen * 0.50 + 0.34;
  const restBobY = pivotY - cordLen;
  const benchY = restBobY - bobHalfH - 0.12;

  // Physical damped pendulum response to a single-finger tap from rest at t = 0:
  // theta(t) = side * swingArc * (exp(-d * t) * sin(w * t)) / firstPeak.
  const damping = calm ? swingDamping * 1.5 : swingDamping;
  const omega = (11.4 / Math.sqrt(Math.max(0.5, cordLen))) * (1.14 - 0.26 * (bobWeight - 0.6) / 0.9) * freqJitter;
  const tFirstPeak = Math.atan2(omega, damping) / Math.max(0.5, omega);
  const normPeak = Math.max(0.15, Math.exp(-damping * tFirstPeak) * Math.sin(omega * tFirstPeak));

  const thetaAt = (u: number): number => {
    const t = u * DURATION;
    // Gently arrest residual micro-sway so the bob hangs visibly dead still before the ending.
    const settle = 1 - ease.smooth(clamp01((u - 0.68) / 0.13));
    const raw = (Math.exp(-damping * t) * Math.sin(omega * t)) / normPeak;
    return side * swingArc * raw * settle;
  };

  // Angular velocity proxy (0..1) peaking as the bob sweeps through vertical (theta ≈ 0).
  const speedProxyAt = (u: number): number => {
    const t = u * DURATION;
    const env = Math.exp(-damping * t * 0.85) / normPeak;
    const settle = 1 - ease.smooth(clamp01((u - 0.68) / 0.13));
    const cosPass = Math.abs(Math.cos(omega * t));
    return clamp01(env * (0.28 + 0.72 * cosPass) * settle * 1.15);
  };

  const bobPosAt = (u: number): Vec2 => {
    const th = thetaAt(u);
    return [cordLen * Math.sin(th), pivotY - cordLen * Math.cos(th)];
  };

  const tipPosAt = (u: number): Vec2 => {
    const th = thetaAt(u);
    const tipDist = cordLen + bobHalfH * 0.86;
    return [tipDist * Math.sin(th), pivotY - tipDist * Math.cos(th)];
  };

  // Alignment lock curve: rises smoothly as the bob settles into vertical and pulses on plumb lock.
  const lockAt = (u: number): number => ease.outCubic(clamp01((u - 0.58) / 0.18));
  const lockPulseAt = (u: number): number => {
    const t = clamp01((u - 0.62) / 0.20);
    return t <= 0 || t >= 1 ? 0 : bump(0.35)(t);
  };

  // Entry & exit envelopes (flat themes stay alpha 1 and scale to 0 cleanly; soft themes fade + settle).
  const bodyOpen = (u: number): number => 0.84 + 0.16 * ease.outBack(clamp01(u / 0.08));
  const activeDur = DURATION * 0.92;

  // ---- 1. plumbMark: workbench datum ticks and nail-head alignment ring beneath the vertical line.
  const markW = Math.max(0.78, glintW * 0.76);
  const markH = 0.30;
  fx.shape(plumbBenchMark, {
    name: 'plumbMark',
    dur: activeDur,
    pos: [0, benchY],
    size: [
      (u) => markW * (0.78 + 0.22 * ease.outCubic(clamp01(u / 0.09))) * (flat ? closeScale(u, 0.78, 0.92) : 1),
      (u) => markH * (0.78 + 0.22 * ease.outCubic(clamp01(u / 0.09))) * (flat ? closeScale(u, 0.78, 0.92) : 1),
    ],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0], [0.06, 0.92], [0.78, 0.92], [0.95, 0]),
    glow: soft ? 0.55 : 0,
    p: {
      lock: (u) => lockAt((u * activeDur) / DURATION),
      radius: 0.32,
      pulse: (u) => lockPulseAt((u * activeDur) / DURATION),
      bloom: soft ? 0.75 : 0,
    },
  });

  // ---- 2. swingArc: curved surveyor's arc tracing the shrinking path of the bob's pointed tip.
  const arcTipR = cordLen + bobHalfH * 0.86;
  const arcDur = DURATION * 0.82;
  fx.ribbon({
    name: 'swingArc',
    at: 0.02,
    dur: arcDur,
    segments: 22,
    path: (s, u) => {
      const uGlobal = (0.02 + u * arcDur) / DURATION;
      const lag = 0.14 * (1 - 0.5 * u);
      const uSample = Math.max(0, uGlobal - (1 - s) * lag);
      const th = thetaAt(uSample);
      return [arcTipR * Math.sin(th), pivotY - arcTipR * Math.cos(th)];
    },
    width: (u) => {
      const uGlobal = (0.02 + u * arcDur) / DURATION;
      const env = Math.exp(-damping * uGlobal * DURATION * 0.45);
      const enter = ease.outCubic(clamp01(u / 0.08));
      const leave = closeScale(u, 0.70, 0.93);
      const base = (pixel ? 0.09 : flat ? 0.082 : 0.072) * (0.75 + 0.35 * bobWeight);
      return base * enter * leave * (0.38 + 0.62 * env) * (calm ? 0.6 : 1);
    },
    taper: (s) => Math.sin(s * Math.PI * 0.85) ** 0.7,
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0], [0.06, 0.88], [0.72, 0.68], [0.95, 0]),
    glow: soft ? 0.68 : 0,
  });

  // ---- 3. cord: cotton cord hanging from the top knot down to the bob's eyelet, with subtle tap whip.
  fx.ribbon({
    name: 'cord',
    dur: activeDur,
    segments: 14,
    path: (s, u) => {
      const uGlobal = (u * activeDur) / DURATION;
      const th = thetaAt(uGlobal);
      const eyeletDist = Math.max(0.25, cordLen - bobHalfH * 0.76);
      const ex = eyeletDist * Math.sin(th);
      const ey = pivotY - eyeletDist * Math.cos(th);
      // Slight lateral bow in the cotton cord right after the finger tap.
      const whip = calm ? 0 : side * Math.sin(s * Math.PI) * 0.09 * Math.exp(-uGlobal * 16) * Math.sin(uGlobal * 50);
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      return [ex * s + nx * whip, pivotY + (ey - pivotY) * s + ny * whip];
    },
    width: (u) => {
      const base = pixel ? 0.08 : flat ? 0.072 : 0.052;
      return base * closeScale(u, 0.80, 0.93);
    },
    taper: (s) => 0.85 + 0.15 * Math.sin(s * Math.PI),
    color: ['accent', 'accent', 'core'],
    alpha: flat ? 1 : keys([0, 1], [0.80, 1], [0.96, 0]),
    glow: soft ? 0.35 : 0,
  });

  // Top cord anchor knot / eyelet pin at the pivot.
  const knotR = pixel ? 0.11 : flat ? 0.105 : 0.092;
  fx.shape(disc, {
    name: 'cord',
    dur: activeDur,
    pos: [0, pivotY],
    size: (u) => knotR * closeScale(u, 0.80, 0.93),
    color: 'accent',
    color2: 'core',
    alpha: flat ? 1 : keys([0, 1], [0.80, 1], [0.96, 0]),
    glow: soft ? 0.45 : 0,
    p: { radius: 0.78, hole: 0.24, bloom: soft ? 0.5 : 0 },
  });

  // ---- 4. bob: the machined, knurled brass plumb bob rocking on the cord.
  fx.shape(plumbBobBody, {
    name: 'bob',
    dur: activeDur,
    pos: (u) => bobPosAt((u * activeDur) / DURATION),
    rot: (u) => thetaAt((u * activeDur) / DURATION),
    size: [
      (u) => bobHalfW * bodyOpen(u) * (flat ? closeScale(u, 0.78, 0.92) : 1 - 0.14 * ease.in(clamp01((u - 0.80) / 0.16))),
      (u) => bobHalfH * bodyOpen(u) * (flat ? closeScale(u, 0.78, 0.92) : 1 - 0.14 * ease.in(clamp01((u - 0.80) / 0.16))),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    alpha: flat ? 1 : keys([0, 1], [0.78, 1], [0.96, 0]),
    glow: soft ? 0.42 : 0,
    p: {
      knurl,
      sheen: (u) => {
        const uGlobal = (u * activeDur) / DURATION;
        const th = thetaAt(uGlobal);
        return clamp01((th / Math.max(0.2, swingArc)) * 0.44 + 0.52 + glintBias) * 1.4 - 0.7;
      },
      flash: (u) => {
        const uGlobal = (u * activeDur) / DURATION;
        return clamp01(speedProxyAt(uGlobal) * 0.9 + lockPulseAt(uGlobal) * 1.0);
      },
      bloom: soft ? 0.65 : 0,
    },
  });

  // ---- 5. glint: specular glint thrown across the workbench on each pass until it hangs still.
  const glintHalfW = glintW * 1.15;
  const glintHalfH = 0.42 * (0.85 + 0.15 * k);
  fx.shape(plumbBenchGlint, {
    name: 'glint',
    dur: activeDur,
    pos: [0, benchY],
    size: [
      (u) => glintHalfW * (flat ? closeScale(u, 0.78, 0.91) : 1),
      (u) => glintHalfH * (flat ? closeScale(u, 0.78, 0.91) : 1),
    ],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0], [0.05, 1], [0.78, 0.95], [0.95, 0]),
    glow: soft ? 0.94 : 0,
    p: {
      // Sweeps across the workbench opposite the bob's tilt, narrowing onto the plumb mark as it settles.
      gx: (u) => {
        const uGlobal = (u * activeDur) / DURATION;
        const th = thetaAt(uGlobal);
        const sweep = -(th / Math.max(0.22, swingArc)) * 0.52 + glintBias * 0.7 * (1 - lockAt(uGlobal));
        return Math.max(-0.54, Math.min(0.54, sweep));
      },
      span: (u) => {
        const uGlobal = (u * activeDur) / DURATION;
        const damped = Math.exp(-damping * uGlobal * DURATION * 0.40);
        return 0.22 + 0.20 * damped;
      },
      flash: (u) => {
        const uGlobal = (u * activeDur) / DURATION;
        const pass = speedProxyAt(uGlobal);
        const lock = lockPulseAt(uGlobal);
        const base = calm ? 0.55 + 0.55 * lock : 0.42 + 0.75 * pass + 0.85 * lock;
        return base * closeScale(u, 0.78, 0.91);
      },
      bloom: soft ? 0.95 : 0,
    },
  });

  // Subtle pulsing bench light following the glint passes.
  fx.light({
    name: 'glint',
    dur: activeDur,
    pos: [0, benchY],
    color: 'accent',
    radius: 2.3,
    intensity: (u) => (0.28 + 0.78 * speedProxyAt((u * activeDur) / DURATION) + 0.7 * lockPulseAt((u * activeDur) / DURATION)) * closeScale(u, 0.76, 0.94),
  });

  // ---- 6. tap: the mason's single-finger tap on the side of the bob at t = 0.
  const tapX = -side * (bobHalfW * 0.78);
  const tapY = restBobY + bobHalfH * 0.06;
  const tapRingSize = (0.40 + 0.22 * tapScale) * Math.min(1.25, k);
  if (flat) {
    fx.shape(solidRing, {
      name: 'tap',
      dur: 0.28,
      pos: [tapX, tapY],
      size: tapRingSize,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.16, 0.86, ease.outCubic), width: ramp(0.24, 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'tap',
      dur: 0.30,
      pos: [tapX, tapY],
      size: tapRingSize,
      color: 'primary',
      color2: 'core',
      alpha: fall(0.25, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.20, 0.02, ease.out), bloom: 0.9 },
    });
  }

  // Tiny glint sparks kicked off by the finger tap; arc under real gravity so gravity/wind/floor reach them.
  const tapDir = side > 0 ? -0.15 : Math.PI + 0.15;
  const sparkCount = Math.max(2, Math.round((4 + 5 * tapScale) * fx.intensity * (calm ? 0.5 : 1)));
  fx.sprites({
    name: 'tap',
    sprite: 'spark',
    count: sparkCount,
    emit: 0.04,
    life: [0.22, 0.42],
    from: { shape: 'point', at: [tapX, tapY] },
    dir: tapDir,
    spread: 1.15,
    speed: [1.1 * tapScale, 2.5 * tapScale],
    drag: 3.4,
    gravity: 3.4,
    size: [0.055 * (0.75 + 0.25 * tapScale), 0.09 * (0.75 + 0.25 * tapScale)],
    aspect: pixel ? 1 : [1.8, 3.2],
    sizeOver: flat ? keys([0, 0.3], [0.2, 1], [0.72, 0.5], [0.73, 0]) : bump(0.22),
    color: ['core', 'primary', 'secondary'],
    alphaOver: flat ? fade(0, 0) : fade(0.05, 0.35),
    glow: soft ? 0.95 : 0,
  });

  // ---- 7. dust: fine workshop chalk and brass-shop dust shaken loose by the tap and passes.
  if (fx.p.dustCount >= 1) {
    const nDust = Math.max(1, Math.round(fx.p.dustCount * fx.intensity * (calm ? 0.5 : 1)));
    const tipInit = tipPosAt(0.06);
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      count: nDust,
      at: 0.03,
      emit: 0.65,
      life: [0.55, 1.05],
      from: { shape: 'box', w: Math.max(0.5, swingArc * cordLen * 1.4), h: cordLen * 0.75, at: [tipInit[0] * 0.25, restBobY + cordLen * 0.2] },
      dir: side > 0 ? -0.35 : Math.PI + 0.35,
      spread: 2.2,
      speed: [0.25, 0.95],
      drag: 1.6,
      gravity: 1.8,
      wobble: calm ? undefined : { amp: 0.14, freq: 3.2 },
      size: [0.055, 0.095],
      sizeOver: flat ? keys([0, 0.35], [0.18, 1], [0.72, 0.5], [0.73, 0]) : keys([0, 0.3], [0.18, 1], [0.68, 0.8], [1, 0]),
      color: ['accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.35),
      glow: soft ? 0.75 : 0,
    });
  }

  // ---- Sound & camera feel.
  const basePitch = Math.max(0.65, Math.min(1.6, 1.28 - 0.32 * (bobWeight - 1)));
  fx.sound('coin', { at: 0, pitch: basePitch, volume: 0.55 });
  const pass1 = Math.min(DURATION * 0.5, Math.PI / Math.max(1, omega));
  fx.sound('sparkle', { at: pass1, pitch: basePitch * 1.12, volume: 0.30 });
  fx.sound('sparkle', { at: DURATION * 0.66, pitch: basePitch * 0.96, volume: 0.42 });

  if (!calm) {
    fx.feel({ at: 0, shake: 0.05, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'ambient.plumb-bob-alignment',
  title: 'Plumb Bob Alignment',
  category: 'ambient',
  kind: 'jolt',
  objects: ['plumbMark', 'bob', 'cord'],
  use: 'A mason taps a hanging knurled brass plumb bob so it rocks in a shrinking arc, throwing a glint across the workbench on each pass until it settles dead plumb.',
  find: {
    en: ['plumb bob', 'alignment', 'pendulum', 'mason', 'brass bob', 'surveyor', 'glint', 'settle', 'level', 'workbench'],
    zh: ['铅锤', '垂准', '摆动', '黄铜铅锤', '校准', '石匠', '反光', '静止'],
  },
  events: ['checkpoint', 'ui.ready', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [0, -0.05],
  // At max cordLength 1.85, swingArc 0.88, bobWeight 1.5, glintWidth 2.0, tapSpark 1.8.
  extentMax: 2.75,
  elemental: true,
  source: 'plumb-bob-alignment/knurled-brass-bob-tap',
  params: {
    bobWeight: { default: 1, min: 0.6, max: 1.5, about: 'Weight and bulk of the brass bob: light bobs are slim and swing fast, heavy bobs are broad and rock slowly.' },
    swingDamping: { default: 1.45, min: 0.55, max: 3.4, about: 'How rapidly the swinging arc damps toward stillness: low swings longer, high settles quickly.' },
    swingArc: { default: 0.62, min: 0.24, max: 0.88, about: 'Initial swing angle in radians after the finger tap, from a gentle nudge to a wide arc.' },
    cordLength: { default: 1.42, min: 0.85, max: 1.85, about: 'Length of the cotton cord from the top anchor knot down to the bob, in units.' },
    glintWidth: { default: 1.30, min: 0.55, max: 2.0, about: 'Half-width of the reflected glint sweep across the workbench on each pass, in units.' },
    knurlDepth: { default: 0.75, min: 0.2, max: 1.2, about: 'Prominence of the machined diamond knurling band and bevelled collar on the brass bob.' },
    dustCount: { default: 10, min: 0, max: 24, about: 'Chalk and workshop dust motes shaken loose by the tap and passes; 0 for none.' },
    tapSpark: { default: 1, min: 0.4, max: 1.8, about: 'Size and reach of the initial finger-tap impulse ring and glint sparks.' },
  },
  variants: {
    heavyBrass: {
      about: 'A heavy surveyor bob in burnished brass that rocks slowly in a wide, bold-knurled arc.',
      colors: ['#e8b84b', '#8c5a18', '#fff0a8', '#fffbe6'],
      params: { bobWeight: 1.45, swingDamping: 0.75, swingArc: 0.80, knurlDepth: 1.15, glintWidth: 1.75 },
      pitch: 0.78,
    },
    quickCheck: {
      about: 'A light, nimble mason bob tapped gently so it settles to plumb in a hurry with no dust.',
      params: { bobWeight: 0.65, swingDamping: 3.1, swingArc: 0.30, cordLength: 1.0, dustCount: 0, tapSpark: 0.6 },
      speed: 1.3,
      pitch: 1.3,
    },
    silverWire: {
      about: 'A cool steel-silver bob throwing wide icy glints across the bench with no swing arc trail.',
      colors: ['#c8dcff', '#4b6fa8', '#66e3ff', '#ffffff'],
      params: { glintWidth: 1.9, knurlDepth: 0.4, tapSpark: 1.4, dustCount: 16 },
      parts: { swingArc: { off: true } },
    },
    chalkLine: {
      about: 'A dusty workshop check in copper and chalk blue, kicking up a rich cloud of falling chalk motes.',
      colors: ['#e07a45', '#6e3420', '#63c5ff', '#fff3d6'],
      params: { dustCount: 22, swingArc: 0.68, cordLength: 1.62, tapSpark: 1.35 },
      particleSize: 1.25,
    },
    necklaceGlint: {
      about: 'A delicate gold pendant necklace swaying gently on a fine chain, catching a bright star glint as it moves.',
      colors: ['#ffd859', '#bd7618', '#fff2b2', '#ffffff'],
      params: {
        bobWeight: 0.60,
        swingDamping: 0.60,
        swingArc: 0.42,
        cordLength: 1.12,
        glintWidth: 0.80,
        knurlDepth: 0.20,
        dustCount: 14,
        tapSpark: 0.4,
      },
      parts: {
        plumbMark: { off: true },
        swingArc: { off: true },
        tap: { off: true },
        cord: { size: 0.6 },
        bob: { brightness: 1.15 },
        glint: { offset: [0, -1.37], rotation: 3.14159, stretch: [1.05, 1.38], brightness: 1.3 },
      },
      glow: 1.45,
      pitch: 1.4,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
