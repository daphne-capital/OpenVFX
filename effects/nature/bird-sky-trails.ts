import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { skyBird } from '../../shapes/bird-sky-trails.ts';

type Param =
  | 'birds'
  | 'birdSize'
  | 'trailLength'
  | 'trailWidth'
  | 'span'
  | 'arc'
  | 'flapRate'
  | 'wisps'
  | 'feathers';

/** Full duration of the flock crossing and its sky trails dissolving into clear air, in seconds. */
const DURATION = 2.0;

/**
 * Shared builder for both normal and reduced-motion plays.
 * A flock of flapping birds sweeps across the sky in wide echelon formation, each leaving a long fading sky ribbon,
 * a luminous leading wingtip wake, buoyant sky wisps, drifting feathers and sunlit glints.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;

  const count = Math.round(fx.p.birds);
  const birdScale = fx.p.birdSize * (soft ? 1 : 1 + 0.08 * (fx.look.chunk - 1));
  const trailLen = fx.p.trailLength;
  const baseWidth = fx.p.trailWidth * (flat ? 1 + 0.15 * (fx.look.chunk - 1) : 1);
  const spanX = fx.p.span;
  const arcY = fx.p.arc * (calm ? 0.55 : 1);
  const flaps = fx.p.flapRate * (calm ? 0.45 : 1);

  const halfSpan = spanX * 0.5;
  const flockTilt = fx.rand.range(-0.08, 0.08);

  interface BirdPlan {
    delay: number;
    flightDur: number;
    layerDur: number;
    sizeMul: number;
    x0: number;
    x1: number;
    yOff: number;
    bobPhase: number;
    flapPhase: number;
    curveBias: number;
    windDrift: number;
  }

  // Build deterministic wide echelon formation: index 0 is always the largest lead bird (for clean picture swaps).
  const plans: BirdPlan[] = [];
  for (let i = 0; i < count; i += 1) {
    const rank = i === 0 ? 0 : Math.ceil(i / 2);
    const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
    const jx = fx.rand.range(-0.09, 0.09);
    const jy = fx.rand.range(-0.06, 0.06);
    const delay = i === 0 ? 0 : Math.min(0.28, rank * 0.075 + (side < 0 ? 0.03 : 0));
    const flightDur = 1.2 + fx.rand.range(-0.04, 0.04);
    const maxDur = DURATION - 0.05 - delay;
    const layerDur = Math.min(maxDur, flightDur + 0.62);
    const sizeMul = Math.max(0.72, 1.06 - rank * 0.08 + (side > 0 ? 0.03 : -0.02));
    // Generous vertical and staggered horizontal separation so every flapping bird has open sky around its wings.
    const yOff = i === 0 ? 0 : side * (0.52 + (rank - 1) * 0.34) + jy;
    const xLead = -rank * 0.24 + jx;

    plans.push({
      delay,
      flightDur,
      layerDur,
      sizeMul,
      x0: -halfSpan * 0.92 + xLead * 0.32,
      x1: halfSpan * 0.95 + xLead * 0.14,
      yOff,
      bobPhase: fx.rand.range(0, TAU),
      flapPhase: i * 1.25 + fx.rand.range(0, 0.8),
      curveBias: 1 + side * 0.22 + flockTilt,
      windDrift: (side === 0 ? 0.1 : side * 0.14) * (calm ? 0.4 : 1),
    });
  }

  /** Analytical sky path position for bird `plan` at normalised arc progress `s` in 0..1. */
  const posAt = (plan: BirdPlan, s: number): Vec2 => {
    const x = lerp(plan.x0, plan.x1, s);
    // Sweeping ascent (or dive when arc < 0) with a billowing mid-sky arch and graceful perspective convergence.
    const climb = lerp(-arcY * 0.46, arcY * 0.52, s);
    const arch = arcY * 0.36 * Math.sin(Math.PI * s) * plan.curveBias;
    const glideBob = (calm ? 0.02 : 0.055) * Math.sin(s * Math.PI * 3 + plan.bobPhase);
    const lane = plan.yOff * lerp(1.0, 0.68, s);
    return [x, climb + arch + lane + glideBob];
  };

  /** Flight heading angle for bird `plan` at progress `s`. */
  const headingAt = (plan: BirdPlan, s: number): number => {
    const a = posAt(plan, Math.max(0, s - 0.012));
    const b = posAt(plan, Math.min(1, s + 0.012));
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };

  /** Progress along the sky curve for bird `plan` at local time `t` seconds. */
  const headAt = (plan: BirdPlan, t: number): number => {
    const f = clamp01(t / plan.flightDur);
    return f * 0.66 + ease.out(f) * 0.34;
  };

  /** Trailing dissolved tail progress behind bird `plan` at local time `t` seconds. */
  const tailAt = (plan: BirdPlan, t: number, len: number): number => {
    const h = headAt(plan, t);
    if (t <= plan.flightDur) {
      return Math.max(0, h - len);
    }
    const lingerU = clamp01((t - plan.flightDur) / Math.max(0.01, plan.layerDur - plan.flightDur));
    const startTail = Math.max(0, 1 - len);
    return lerp(startTail, 1, ease.inOut(lingerU));
  };

  const smoothTaper = (s: number): number => {
    const c = clamp01(s);
    return Math.pow(c, 1.18) * Math.min(1, (1 - c) * 9 + 0.22);
  };

  // ---- 1. Main fading sky trails (`skyTrails`): graceful tapering sky ribbons streaming behind each bird.
  for (let i = 0; i < plans.length; i += 1) {
    const plan = plans[i]!;
    const flightEndU = plan.flightDur / plan.layerDur;
    const widthCurve = (u: number): number => {
      const enter = ease.out(clamp01(u / 0.07));
      const exitU = clamp01((u - flightEndU * 0.86) / Math.max(0.05, 0.96 - flightEndU * 0.86));
      const dissolve = 1 - ease.in(exitU);
      return u >= 0.96 ? 0 : baseWidth * plan.sizeMul * enter * dissolve;
    };

    // Soft atmospheric outer sky-glow veil behind the flock in soft themes.
    if (soft && i < 5) {
      fx.ribbon({
        name: 'skyTrails',
        at: plan.delay,
        dur: plan.layerDur,
        segments: 20,
        path: (s, u) => {
          const t = u * plan.layerDur;
          const hp = Math.max(0, headAt(plan, t) - 0.056);
          const tp = Math.min(hp, tailAt(plan, t, Math.min(0.95, trailLen * 1.14)));
          const p = posAt(plan, lerp(tp, hp, s));
          const ageCurl = (1 - s) * (1 - s);
          return [p[0], p[1] + plan.windDrift * ageCurl];
        },
        width: (u) => widthCurve(u) * 2.1,
        taper: (s) => Math.pow(clamp01(s), 1.25),
        color: ['secondary', 'secondary', 'primary'],
        alpha: keys([0, 0], [0.07, 0.48], [flightEndU, 0.4], [0.95, 0], [1, 0]),
        glow: 0.9,
      });
    }

    // Core sweeping sky ribbon for every bird in the flock.
    fx.ribbon({
      name: 'skyTrails',
      at: plan.delay,
      dur: plan.layerDur,
      segments: 22,
      path: (s, u) => {
        const t = u * plan.layerDur;
        const hp = Math.max(0, headAt(plan, t) - 0.056);
        const tp = Math.min(hp, tailAt(plan, t, trailLen));
        const p = posAt(plan, lerp(tp, hp, s));
        const ageCurl = (1 - s) * (1 - s);
        return [p[0], p[1] + plan.windDrift * ageCurl];
      },
      width: widthCurve,
      taper: smoothTaper,
      color: ['secondary', 'secondary', 'primary', 'accent'],
      alpha: flat
        ? keys([0, 1], [0.95, 1], [0.96, 0], [1, 0])
        : keys([0, 0], [0.06, 0.86], [flightEndU, 0.78], [0.96, 0], [1, 0]),
      glow: soft ? 0.68 : 0.08,
    });
  }

  // ---- 2. Bright leading wingtip slipstream streaks (`wakeStreams`) tucked closely behind each bird.
  for (let i = 0; i < plans.length; i += 1) {
    const plan = plans[i]!;
    const wakeDur = Math.min(plan.layerDur, plan.flightDur + 0.38);
    const wakeLen = trailLen * 0.44;
    const flightEndU = plan.flightDur / wakeDur;

    fx.ribbon({
      name: 'wakeStreams',
      at: plan.delay,
      dur: wakeDur,
      segments: 14,
      path: (s, u) => {
        const t = u * wakeDur;
        const hp = Math.max(0, headAt(plan, t) - 0.048);
        const tp = Math.min(
          hp,
          t <= plan.flightDur
            ? Math.max(0, hp - wakeLen)
            : lerp(Math.max(0, 1 - wakeLen), 1, ease.inOut(clamp01((t - plan.flightDur) / Math.max(0.01, wakeDur - plan.flightDur)))),
        );
        return posAt(plan, lerp(tp, hp, s));
      },
      width: (u) => {
        const enter = ease.out(clamp01(u / 0.07));
        const exitU = clamp01((u - flightEndU * 0.82) / Math.max(0.05, 0.95 - flightEndU * 0.82));
        const dissolve = 1 - ease.in(exitU);
        return u >= 0.95 ? 0 : baseWidth * 0.42 * plan.sizeMul * enter * dissolve;
      },
      taper: smoothTaper,
      color: ['primary', 'accent', 'core'],
      alpha: flat
        ? keys([0, 1], [0.94, 1], [0.95, 0], [1, 0])
        : keys([0, 0], [0.06, 0.92], [flightEndU * 0.95, 0.8], [0.95, 0], [1, 0]),
      glow: soft ? 0.92 : 0.22,
    });
  }

  // Three chronological wake zones spread across the flock's upper, central and lower flight lanes behind the birds.
  const lead = plans[0]!;
  const upper = plans[Math.min(1, plans.length - 1)]!;
  const lower = plans[Math.min(2, plans.length - 1)]!;
  const wakeZones: readonly { at: number; emit: number; s0: number; s1: number; share: number; lane: BirdPlan }[] = [
    { at: 0.24, emit: 0.26, s0: 0.08, s1: 0.34, share: 0.32, lane: upper },
    { at: 0.56, emit: 0.28, s0: 0.34, s1: 0.64, share: 0.38, lane: lead },
    { at: 0.88, emit: 0.26, s0: 0.64, s1: 0.88, share: 0.3, lane: lower },
  ];

  // ---- 3. Buoyant atmospheric sky wisps (`skyWisps`) peeling gently off the fading tails of the trails.
  const totalWisps = Math.round(fx.p.wisps * n);
  if (totalWisps > 0) {
    const puffScale = (flat ? 0.62 : 1) * Math.sqrt(baseWidth / 0.14) / Math.sqrt(fx.look.chunk);
    for (let z = 0; z < wakeZones.length; z += 1) {
      const zone = wakeZones[z]!;
      const c = Math.max(1, Math.round(totalWisps * zone.share));
      const p0 = posAt(zone.lane, zone.s0);
      const p1 = posAt(zone.lane, zone.s1);
      fx.sprites({
        name: 'skyWisps',
        sprite: 'puff',
        at: zone.at,
        count: c,
        emit: zone.emit,
        life: [0.38, 0.66],
        from: { shape: 'line', from: p0, to: p1 },
        dir: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + Math.PI,
        spread: 2.2,
        speed: calm ? [0.1, 0.26] : [0.18, 0.48],
        gravity: -0.78,
        drag: 2.2,
        wobble: { amp: calm ? 0.025 : 0.075, freq: 1.9 },
        size: [0.08 * puffScale, 0.145 * puffScale],
        sizeOver: flat
          ? keys([0, 0.35], [0.22, 1], [0.68, 0.66], [0.84, 0])
          : keys([0, 0.4], [0.32, 1.1], [0.84, 1.32], [1, 0.72]),
        rot: [0, TAU],
        spin: [-0.5, 0.5],
        color: ['secondary', 'secondary', 'primary'],
        alpha: flat ? 1 : 0.54,
        alphaOver: flat ? 1 : fade(0.16, 0.48),
        glow: soft ? 0.48 : 0,
      });
    }
  }

  // ---- 4. Loose feathers (`feathers`) drifting downward from the passing flock under real gravity and wind.
  const totalFeathers = Math.round(fx.p.feathers * n);
  if (totalFeathers > 0) {
    const fScale = pixel ? 0.74 : 1;
    for (let z = 0; z < wakeZones.length; z += 1) {
      const zone = wakeZones[z]!;
      const c = Math.max(1, Math.round(totalFeathers * zone.share));
      const p0 = posAt(zone.lane, zone.s0);
      const p1 = posAt(zone.lane, zone.s1);
      fx.sprites({
        name: 'feathers',
        sprite: 'shard',
        at: zone.at - 0.04,
        count: c,
        emit: zone.emit,
        life: [0.46, 0.76],
        from: { shape: 'line', from: p0, to: p1 },
        dir: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + Math.PI * 0.85,
        spread: 1.7,
        speed: calm ? [0.16, 0.36] : [0.26, 0.64],
        gravity: 1.65,
        drag: 2.5,
        wobble: { amp: calm ? 0.07 : 0.2, freq: 3.1 },
        size: [0.052 * fScale, 0.084 * fScale],
        aspect: [1.8, 2.6],
        sizeOver: flat
          ? keys([0, 0.3], [0.16, 1], [0.74, 0.66], [0.86, 0])
          : keys([0, 0.35], [0.18, 1], [0.84, 0.78], [1, 0]),
        rot: [0, TAU],
        spin: calm ? [-0.9, 0.9] : [-2.4, 2.4],
        color: ['accent', 'primary', 'secondary'],
        alpha: flat ? 1 : 0.9,
        alphaOver: flat ? 1 : fade(0.1, 0.38),
        glow: soft ? 0.32 : 0,
      });
    }
  }

  // ---- 5. Sunlit sky glints (`glints`) catching the light along the fresh bird trails.
  const totalGlints = Math.max(6, Math.round((8 + count * 1.4) * n));
  const zGlint = pixel ? 0.7 : 1;
  for (let z = 0; z < wakeZones.length; z += 1) {
    const zone = wakeZones[z]!;
    const c = Math.max(2, Math.round(totalGlints * zone.share));
    const p0 = posAt(zone.lane, zone.s0);
    const p1 = posAt(zone.lane, zone.s1);
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      at: zone.at - 0.05,
      count: c,
      emit: zone.emit,
      life: [0.28, 0.5],
      from: { shape: 'line', from: p0, to: p1 },
      spread: TAU,
      speed: calm ? [0.08, 0.22] : [0.14, 0.4],
      gravity: 0.45,
      drag: 2.7,
      size: [0.065 * zGlint, 0.125 * zGlint],
      sizeOver: flat ? keys([0, 0.25], [0.28, 1], [0.7, 0.46], [0.74, 0]) : keys([0, 0], [0.28, 1], [1, 0]),
      rot: pixel ? 0 : [0, Math.PI * 0.5],
      spin: calm || pixel ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? 1 : fade(0.1, 0.42),
      glow: soft ? 0.9 : 0,
    });
  }

  // ---- 6. Flapping birds (`birds`, object part) soaring in formation at the head of each sky trail.
  for (let i = 0; i < plans.length; i += 1) {
    const plan = plans[i]!;
    const halfSize = 0.58 * birdScale * plan.sizeMul;

    fx.shape(skyBird, {
      name: 'birds',
      at: plan.delay,
      dur: plan.flightDur,
      pos: (u) => posAt(plan, headAt(plan, u * plan.flightDur)),
      rot: (u) => headingAt(plan, headAt(plan, u * plan.flightDur)),
      size: (u) => {
        const enter = flat
          ? keys([0, 0.58], [0.09, 1], [0.8, 1], [0.95, 0], [1, 0])(u)
          : keys([0, 0.62], [0.08, 1], [0.82, 0.96], [0.97, 0], [1, 0])(u);
        return halfSize * enter;
      },
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: flat
        ? keys([0, 1], [0.94, 1], [0.95, 0], [1, 0])
        : keys([0, 0.25], [0.07, 1], [0.84, 0.96], [0.97, 0], [1, 0]),
      glow: soft ? 0.46 : 0,
      p: {
        flap: (u) => {
          const amp = calm ? 0.46 : 0.98;
          return amp * Math.sin(u * TAU * flaps + plan.flapPhase);
        },
        flapLag: (u) => {
          const amp = calm ? 0.42 : 1.0;
          return amp * Math.sin(u * TAU * flaps + plan.flapPhase - 0.62);
        },
        bank: (u) => 0.86 + 0.14 * Math.sin(u * Math.PI),
      },
    });
  }

  // ---- 7. Atmospheric sky light glowing softly across the flock's mid-sky arc (`skyTrails`).
  fx.light({
    name: 'skyTrails',
    at: 0.04,
    dur: Math.min(1.78, lead.layerDur),
    pos: posAt(lead, 0.54),
    color: 'accent',
    intensity: keys([0, 0.25], [0.28, 1.15 * Math.sqrt(n)], [0.72, 0.85 * Math.sqrt(n)], [1, 0]),
    radius: 3.0 + spanX * 0.35,
  });

  // ---- Sound: brisk flock launch flutter, airy sky sweep, second wingbeat pass, and soft trail shimmer.
  fx.sound('whoosh', { at: 0.04, volume: 0.32, pitch: 1.32 });
  fx.sound('sweep', { at: 0.18, volume: 0.36, pitch: 1.05 });
  fx.sound('whoosh', { at: 0.42, volume: 0.24, pitch: 1.48 });
  fx.sound('sparkle', { at: 0.62, volume: 0.24, pitch: 1.35 });
}

export default defineEffect({
  id: 'nature.bird-sky-trails',
  title: 'Birds leaving fading sky trails',
  category: 'nature',
  kind: 'trail',
  objects: ['birds'],
  use: 'A flock of birds sweeps across the sky leaving fading vapour trails and drifting feathers; play it for scenic sky moments or openings, or set objects: false for trails alone.',
  find: {
    en: [
      'birds leaving fading sky trails',
      'bird sky trails',
      'birds flying with trails',
      'flock sky trails',
      'fading bird trails',
      'bird flight ribbons',
      'skyward flock',
      'migrating birds trail',
      'birds trailing wisps',
      'winged sky streaks',
    ],
    zh: ['飞鸟天空拖尾', '鸟群拖尾', '飞鸟渐隐尾迹', '天空飞鸟轨迹', '鸟群飞过天空', '渐隐天空尾迹'],
  },
  events: ['level.start', 'level.complete', 'checkpoint', 'victory'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  extentMax: 4.15,
  elemental: true,
  params: {
    birds: { default: 5, min: 2, max: 8, about: 'Number of birds flying together in formation across the sky.' },
    birdSize: { default: 1.0, min: 0.65, max: 1.35, about: 'Size of the flying birds relative to the default wingspan.' },
    trailLength: { default: 0.64, min: 0.24, max: 0.88, about: 'Length of the fading sky trails left behind each bird, as a share of the flight arc.' },
    trailWidth: { default: 0.14, min: 0.08, max: 0.26, about: 'Thickness of the fading sky trails right behind each bird, in units.' },
    span: { default: 3.7, min: 2.4, max: 4.8, about: 'Horizontal distance the flock flies across the sky, in units.' },
    arc: { default: 1.0, min: -0.75, max: 1.4, about: 'Upward sweep and curve of the flight path across the sky, in units; negative swoops downward.' },
    flapRate: { default: 5, min: 2, max: 9, about: 'Wingbeats each bird makes while crossing the sky.' },
    wisps: { default: 15, min: 0, max: 36, about: 'Atmospheric vapour wisps peeling off the fading sky trails; 0 for none.' },
    feathers: { default: 10, min: 0, max: 24, about: 'Loose feathers drifting downward from the passing flock; 0 for none.' },
  },
  variants: {
    faintSkyHalo: {
      about: 'A faint blue halo surrounds two slender white contrails as they drift across the sky.',
      colors: ['#5088ba', '#355984', '#87b9db', '#faffff'],
      speed: 0.82,
      glow: 0.95,
      params: { birds: 2, trailLength: 0.88, trailWidth: 0.2, span: 4.35, arc: 0.48, feathers: 0, wisps: 0 },
      parts: {
        birds: { off: true },
        glints: { off: true },
        wakeStreams: { colors: ['#b4ddfc', '#c7e9ff', '#ecf9ff', '#ffffff'], size: 0.52 },
      },
    },
    dawnSwallows: {
      about: 'A brisk sunrise flock of seven agile swallows sweeping high with long rose-gold sky ribbons.',
      colors: ['#ff8a5b', '#6b4c9a', '#ffe07d', '#fff7e6'],
      speed: 1.22,
      params: { birds: 7, birdSize: 0.84, trailLength: 0.76, trailWidth: 0.12, arc: 1.3, flapRate: 8, wisps: 22 },
    },
    twilightCranes: {
      about: 'Three large graceful cranes gliding slowly at dusk with wide misty trails and slow wingbeats.',
      colors: ['#5ec4ff', '#2c3d8f', '#b8f0ff', '#eef8ff'],
      speed: 0.78,
      params: { birds: 3, birdSize: 1.3, trailLength: 0.78, trailWidth: 0.23, arc: 0.55, flapRate: 3, wisps: 28, feathers: 15 },
    },
    phoenixDive: {
      about: 'A blazing flock swooping downward in a fiery arc with glowing trails and heavy drifting feathers.',
      colors: ['#ff6a1a', '#a81c38', '#ffe45e', '#fff9d6'],
      glow: 1.25,
      params: { birds: 6, birdSize: 1.08, trailLength: 0.68, trailWidth: 0.19, arc: -0.65, feathers: 22, wisps: 24 },
    },
    ghostGlide: {
      about: 'Ethereal teal-and-violet birds leaving long silent trails with no shed feathers or sparkles.',
      colors: ['#75ffe2', '#5236b8', '#d4b8ff', '#f2fffc'],
      params: { birds: 4, birdSize: 0.92, trailLength: 0.84, trailWidth: 0.17, arc: 1.05, feathers: 0, wisps: 14 },
      parts: { glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
