import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glassStaircase, hallAcousticFloor, toneRing } from '../../shapes/light-hearing-test-tone-rings.ts';

type Params =
  | 'rungCount'
  | 'riseSpeed'
  | 'glassTint'
  | 'stairHeight'
  | 'stepWidth'
  | 'ringSpread'
  | 'topHold'
  | 'motes';

const DURATION = 2.0;

function make(fx: Fx<Params>, calm: boolean): void {
  const rungs = Math.max(3, Math.min(8, Math.round(fx.p.rungCount)));
  const speed = fx.p.riseSpeed;
  const tint = fx.p.glassTint;
  const height = fx.p.stairHeight;
  const width = fx.p.stepWidth;
  const spread = fx.p.ringSpread;
  const topHold = fx.p.topHold;
  const moteCount = fx.p.motes;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const by = (a: number, b: number, s: number): [number, number] => [a * s, b * s];

  // Time span over which the soft tone climbs from step 0 to the top step (rungs - 1).
  // Faster riseSpeed climbs sooner so the topmost step rings longer before fading out.
  const climbStart = 0.08;
  const climbSpan = Math.max(0.45, Math.min(1.18, 0.92 / speed));
  const climbEnd = climbStart + climbSpan;
  const stepTime = (i: number): number => climbStart + (rungs <= 1 ? 0 : (i / (rungs - 1)) * climbSpan);
  // World y-coordinate of rung i, matching glassStaircase's mix(-0.72, 0.72, frac) inside half-height = height * 0.78.
  const stairHalfH = height * 0.78;
  const stairHalfW = width * 0.92;
  const stepY = (i: number): number => {
    const frac = rungs <= 1 ? 0 : i / (rungs - 1);
    return (-0.72 + 1.44 * frac) * stairHalfH;
  };
  const stepHalfW = (i: number): number => {
    const frac = rungs <= 1 ? 0 : i / (rungs - 1);
    return (0.74 - 0.28 * frac) * stairHalfW;
  };

  // ---- 1. Recessed hall floor trench & inlay rails beneath the glass staircase.
  const floorDur = 1.78;
  const floorScale = (u: number): number => {
    if (u < 0.08) return 0.5 + 0.5 * ease.outCubic(u / 0.08);
    if (u < 0.76) return 1;
    const s = 1 - ease.in(Math.min(1, (u - 0.76) / 0.24));
    return flat && s < 0.22 ? 0 : s;
  };
  fx.shape(hallAcousticFloor, {
    name: 'hallFloor',
    at: 0,
    dur: floorDur,
    size: [(u) => stairHalfW * 1.06 * floorScale(u), (u) => stairHalfH * 1.04 * floorScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.22,
    alpha: flat ? 1 : keys([0, 0.25], [0.08, 0.85], [0.74, 0.78], [0.96, 0]),
    p: {
      climb: (u) => ease.inOut(Math.max(0, Math.min(1, (u * floorDur - climbStart) / climbSpan))),
      tint,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. The staircase of thin glass steps lighting in turn from bottom to top, with a longer top-step ring.
  const stairDur = 1.84;
  const stairFade = (u: number): number => {
    if (u < 0.06) return 0.45 + 0.55 * ease.outBack(u / 0.06);
    if (u < 0.78) return 1;
    const s = 1 - ease.in(Math.min(1, (u - 0.78) / 0.22));
    return flat && s < 0.22 ? 0 : s;
  };
  fx.shape(glassStaircase, {
    name: 'glassStairs',
    at: 0,
    dur: stairDur,
    size: [stairHalfW, stairHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.6,
    alpha: flat ? 1 : keys([0, 0.3], [0.07, 0.96], [0.76, 0.94], [0.96, 0]),
    p: {
      rungs,
      climb: (u) => ease.inOut(Math.max(0, Math.min(1, (u * stairDur - climbStart) / climbSpan))),
      tint,
      topGlow: (u) => {
        const t = u * stairDur;
        if (t < climbEnd - 0.08) return 0;
        const after = (t - (climbEnd - 0.08)) / Math.max(0.25, stairDur - climbEnd + 0.08);
        return keys([0, 0], [0.14, 1], [0.58, 0.85 * Math.min(1.2, topHold)], [0.92, 0])(Math.min(1, after));
      },
      solid: flat ? 1 : 0,
      fadeOut: stairFade,
    },
  });

  // ---- 3. Climbing soft sinusoidal tone ribbon threading up the centre of the staircase.
  const ribDur = Math.min(1.55, climbSpan + 0.45);
  fx.ribbon({
    name: 'toneRibbon',
    at: climbStart,
    dur: ribDur,
    segments: 28,
    path: (s, u): Vec2 => {
      const y0 = stepY(0);
      const y1 = stepY(rungs - 1);
      const y = y0 + (y1 - y0) * s;
      const amp = (calm ? 0.06 : 0.24) * width * (1 - 0.3 * s) * Math.sin(s * Math.PI);
      const x = Math.sin(s * TAU * (rungs * 0.45) - u * TAU * 0.6) * amp;
      return [x, y];
    },
    head: ramp(0.05, 1, ease.outCubic),
    tail: ramp(0, 0.98, ease.inOut),
    width: (u) => (0.05 + 0.03 * tint) * (pix ? 1.25 : 1) * keys([0, 0.7], [0.2, 1], [0.76, 0.45], [0.96, 0])(u),
    taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent', 'core'],
    alpha: flat ? keys([0, 1], [0.95, 1], [0.97, 0]) : keys([0, 0.9], [0.7, 0.92], [0.96, 0]),
    glow: 0.85,
  });

  // ---- 4. Expanding elliptical tone rings blooming off each glass step in turn as the tone climbs.
  for (let i = 0; i < rungs - 1; i += 1) {
    const frac = i / Math.max(1, rungs - 1);
    const atT = stepTime(i);
    const durT = Math.min(0.48, Math.max(0.28, DURATION - 0.18 - atT));
    const mainCol: Role = frac < 0.4 ? 'secondary' : frac < 0.75 ? 'primary' : 'accent';
    const echoCol: Role = frac < 0.5 ? 'primary' : 'accent';
    const rw = stepHalfW(i) * (1.42 + 0.42 * spread);
    const rh = (0.38 + 0.22 * spread) * (height / 1.55);

    fx.shape(toneRing, {
      name: 'toneRings',
      at: atT,
      dur: durT,
      pos: [0, stepY(i)],
      size: [rw, rh],
      color: mainCol,
      color2: 'core',
      color3: echoCol,
      glow: 0.8,
      alpha: flat ? 1 : keys([0, 0.95], [0.35, 0.85], [1, 0]),
      p: {
        radius: ramp(0.22, 0.76, ease.outCubic),
        width: ramp((flat ? 0.145 : 0.12) + 0.03 * tint, 0, ease.out),
        echo: 0,
        solid: flat ? 1 : 0,
      },
    });
  }

  // ---- 5. The topmost step rings longer in pale silver (`core` + `accent`) with twin harmonic halos & hall light.
  const topAt = stepTime(rungs - 1);
  const topDur = Math.max(0.55, Math.min(0.92, DURATION - 0.1 - topAt));
  const topY = stepY(rungs - 1);
  const topW = stepHalfW(rungs - 1) * (1.58 + 0.48 * spread) * (0.8 + 0.2 * topHold);
  const topH = (0.46 + 0.24 * spread) * (height / 1.55) * (0.8 + 0.2 * topHold);

  fx.shape(toneRing, {
    name: 'topCrest',
    at: topAt,
    dur: topDur,
    pos: [0, topY],
    size: [topW, topH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0.95], [0.45, 0.95], [0.82, 0.4], [0.98, 0]),
    p: {
      radius: ramp(0.18, 0.78, ease.outCubic),
      width: keys([0, flat ? 0.155 : 0.135], [0.35, flat ? 0.13 : 0.115], [0.94, 0]),
      echo: Math.min(1, 0.55 + 0.45 * topHold),
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'topCrest',
    at: topAt,
    dur: topDur,
    pos: [0, topY],
    color: 'core',
    radius: topW * 1.8 + 0.6,
    intensity: (u) => (0.9 + 0.4 * topHold) * k * keys([0, 0.3], [0.16, 1], [0.65, 0.75], [1, 0])(u),
  });

  // ---- 6. Buoyant harmonic shimmer motes lifting gently off the lit glass steps (real negative gravity).
  if (moteCount > 0) {
    const moteSize = pix ? keys([0, 0.45], [0.2, 1], [0.75, 0.75], [0.95, 0]) : bump(0.35);
    const moteAlpha = flat ? undefined : fade(0.12, 0.35);
    const neonScale = flat ? 1 : 1.2;

    fx.sprites({
      name: 'chimeMotes',
      at: climbStart + 0.04,
      emit: Math.min(0.95, climbSpan + 0.12),
      sprite: 'mote',
      count: Math.max(2, Math.round(moteCount * 0.6 * fx.intensity)),
      life: [0.38, 0.72],
      from: { shape: 'box', w: stairHalfW * 1.25, h: stairHalfH * 1.4 },
      dir: Math.PI * 0.5,
      spread: 0.9,
      speed: by(calm ? 0.18 : 0.35, calm ? 0.42 : 0.78, 0.8 + 0.2 * speed),
      gravity: -1.35,
      drag: 2.0,
      size: by(0.055, 0.095, neonScale),
      sizeOver: moteSize,
      ...(moteAlpha ? { alphaOver: moteAlpha } : {}),
      color: ['core', 'accent'],
      glow: 0.9,
    });
    fx.sprites({
      name: 'chimeMotes',
      at: topAt,
      emit: 0.22,
      sprite: 'flare',
      count: Math.max(2, Math.round(moteCount * 0.4 * fx.intensity)),
      life: [0.35, Math.min(0.7, DURATION - 0.12 - topAt)],
      from: { shape: 'line', from: [-stepHalfW(rungs - 1) * 0.85, topY], to: [stepHalfW(rungs - 1) * 0.85, topY] },
      dir: Math.PI * 0.5,
      spread: 1.1,
      speed: by(calm ? 0.2 : 0.4, calm ? 0.45 : 0.85, 0.8 + 0.2 * topHold),
      gravity: -1.15,
      drag: 2.2,
      size: by(0.075, 0.125, neonScale),
      spin: calm || pix ? 0 : [-4, 4],
      sizeOver: moteSize,
      ...(moteAlpha ? { alphaOver: moteAlpha } : {}),
      color: ['primary', 'core'],
      glow: 0.95,
    });
  }

  // ---- Ascending chime audio & gentle top-note feel
  fx.sound('sparkle', { at: stepTime(0), volume: 0.4, pitch: 0.72 });
  fx.sound('sparkle', { at: stepTime(Math.floor((rungs - 1) * 0.5)), volume: 0.45, pitch: 1.02 });
  fx.sound('heal', { at: topAt, volume: 0.52, pitch: 1.35 });
  if (!calm) {
    fx.feel({ at: topAt, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'light.hearing-test-tone-rings',
  title: 'Hearing Test Tone Rings',
  category: 'light',
  kind: 'rings',
  objects: ['hallFloor', 'glassStairs'],
  use: 'A soft tone climbs a staircase of thin glass steps set into an empty hall floor, lighting each rung with an expanding tone ring until the topmost step rings longest before fading.',
  find: {
    en: [
      'hearing test',
      'tone rings',
      'glass stairs',
      'pitch ladder',
      'ascending chime',
      'sound rings',
      'acoustic steps',
      'harmonic climb',
    ],
    zh: ['听力测试音环', '玻璃音阶', '音高阶梯', '声波光环', '上升提示音', '清脆共鸣'],
  },
  events: ['ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  extentMax: 3.1,
  center: [0, 0.08],
  source: 'hearing-test-tone-rings/pitch-ladder-glass-stairs',
  params: {
    rungCount: {
      default: 6,
      min: 3,
      max: 8,
      about: 'Number of thin glass steps in the ascending pitch ladder; rounded to a whole number.',
    },
    riseSpeed: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'How briskly the soft tone climbs from the bottom glass step to the top step.',
    },
    glassTint: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Opacity and beveled edge weight of the frosted glass steps.',
    },
    stairHeight: {
      default: 1.55,
      min: 0.9,
      max: 2.3,
      about: 'Vertical reach of the glass staircase in units.',
    },
    stepWidth: {
      default: 1.15,
      min: 0.65,
      max: 1.75,
      about: 'Width of the glass steps at the bottom of the staircase in units.',
    },
    ringSpread: {
      default: 1,
      min: 0.5,
      max: 1.6,
      about: 'Spread of the acoustic tone rings blooming outward off each lit step.',
    },
    topHold: {
      default: 1,
      min: 0.4,
      max: 1.6,
      about: 'Resonance brightness and double-halo echo strength of the topmost glass step.',
    },
    motes: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Buoyant harmonic shimmer motes lifting off the lit glass steps; 0 for none.',
    },
  },
  variants: {
    scoreLadder: {
      about: 'A gold marker climbs a blue score ladder one rung at a time and flashes at the top.',
      colors: ['#179adb', '#154387', '#43dcff'],
      speed: 0.82,
      glow: 1.2,
      params: {
        rungCount: 5, riseSpeed: 0.78, glassTint: 1.35, stairHeight: 2.15, stepWidth: 0.9,
        ringSpread: 0.5, topHold: 1.25, motes: 0,
      },
      parts: {
        hallFloor: { off: true }, toneRibbon: { off: true },
        toneRings: { size: 0.36, colors: ['#ff8500', '#ff9d08', '#ffc12e'] },
        topCrest: { size: 0.4, colors: ['#ff8500', '#ff9d08', '#ffc12e'] },
      },
      volume: 0,
    },
    lowStairLights: {
      about: 'A soft amber glow climbs the edges of five shallow steps in a dim stairwell.',
      colors: ['#ed9140', '#352324', '#ffda94'],
      speed: 0.62,
      glow: 0.92,
      params: {
        rungCount: 5, riseSpeed: 0.8, glassTint: 0.95, stairHeight: 1.2, stepWidth: 1.6, topHold: 0.45, motes: 0,
      },
      parts: { toneRibbon: { off: true }, toneRings: { off: true }, topCrest: { off: true } },
      volume: 0,
    },
    glassRipple: {
      about: 'A single silver-blue ring of light spreads across the top of a stack of glass plates.',
      colors: ['#195776', '#081d33', '#98faff'],
      scale: 1.25,
      params: {
        rungCount: 8, riseSpeed: 1.8, glassTint: 0.85, stairHeight: 1.15, stepWidth: 1.4,
        ringSpread: 1.6, topHold: 1.5, motes: 0,
      },
      parts: { hallFloor: { off: true }, toneRibbon: { off: true }, toneRings: { off: true } },
      volume: 0,
    },
    amberChime: {
      about: 'Warm low-amber steps climbing toward pale silver-ivory rings, evoking a quiet sunlit acoustic hall.',
      colors: ['#ffb84d', '#c46a22', '#e2f4ff'],
      params: { rungCount: 6, glassTint: 1.4, ringSpread: 1.2, topHold: 1.35 },
    },
    highOctave: {
      about: 'Eight slender frosted steps with a brisk climb and bright ice-silver rings for a high-register tone check.',
      colors: ['#74d8ff', '#3862c7', '#f0faff'],
      params: { rungCount: 8, riseSpeed: 1.6, stepWidth: 0.85, stairHeight: 1.9, ringSpread: 1.3, motes: 32 },
      pitch: 1.3,
    },
    quietBooth: {
      about: 'Four calm minimal glass steps with tight soft rings and no floating motes, for an understated booth tone.',
      params: { rungCount: 4, riseSpeed: 0.75, glassTint: 0.65, ringSpread: 0.7, motes: 0 },
      parts: { chimeMotes: { off: true }, hallFloor: { off: true } },
      volume: 0.55,
    },
    grandStair: {
      about: 'A tall, broad architectural glass staircase with expansive harmonic rings and a resonant finish.',
      colors: ['#ff6b9d', '#7a5cff', '#64f5d2'],
      params: { rungCount: 7, stairHeight: 2.1, stepWidth: 1.6, glassTint: 1.5, ringSpread: 1.4, topHold: 1.5, motes: 34 },
      speed: 0.85,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
