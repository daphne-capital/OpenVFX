import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { pilotBezel, pilotJewel } from '../../shapes/tech-valve-amplifier-warmup.ts';

type Params =
  | 'standbyDim'
  | 'lampTint'
  | 'lampSize'
  | 'spillRadius'
  | 'breathRate'
  | 'bezelWidth'
  | 'heatShimmer'
  | 'dust';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Opening standby hold + lift: the pilot lamp waits briefly low on standby then lifts warmly into full emission.
const OPEN = 0.65;
// Smooth cooling release after stop().
const RELEASE = 0.55;
// Extra quad padding for soft spill rings so outer halo stays inside quad borders.
const ROOM = 1.32;

const CLOSE_LAMP_SOFT = keys([0, 1], [0.14, 1.05], [0.72, 0]);
const CLOSE_ALPHA_SOFT = keys([0, 1], [0.18, 0.94], [0.7, 0]);
const CLOSE_LAMP_FLAT = keys([0, 1], [0.12, 1.05], [0.46, 0.48], [0.56, 0]);
const CLOSE_BAND_FLAT = keys([0, 1], [0.12, 1.04], [0.44, 0.52], [0.54, 0]);
const CLOSE_PARTICLES = keys([0, 1], [0.32, 0]);

/** Shared builder for full and reduced-motion versions (`calm` holds steady warmth with minimal sway). */
function make(fx: Fx<Params>, calm: boolean): void {
  const standby = fx.p.standbyDim;
  const tint = fx.p.lampTint;
  const R = fx.p.lampSize;
  const spill = fx.p.spillRadius;
  const breaths = Math.max(1, Math.min(3, Math.round(fx.p.breathRate)));
  const bezelW = fx.p.bezelWidth;
  const shimmer = fx.p.heatShimmer;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  const seedPhase = fx.rand.next() * TAU;

  // Breathing wave: 0 at u=0 and u=1, peaking `breaths` times per period so opening hand-off and loop wrap seamlessly.
  const breath = pulse(breaths);
  // Warmth holds low and even on standby (0..0.38 of OPEN), then lifts smoothly into warm-up!
  const openingWarm = (u: number): number => {
    if (u < 0.36) return standby;
    return lerp(standby, 0.72 + 0.28 * standby, ease.smooth((u - 0.36) / 0.64));
  };
  const standingWarm = (u: number): number => {
    const floor = 0.72 + 0.28 * standby;
    return floor + (1 - floor) * (calm ? 0.45 : breath(u));
  };

  // Flat themes keep alpha 1 while shrinking and cut cleanly to 0 where size hits 0 (zero grey/checker ghosts!).
  const closeLamp = flat
    ? { size: CLOSE_LAMP_FLAT, alpha: (e: number): number => (e < 0.56 ? 1 : 0) }
    : { size: CLOSE_LAMP_SOFT, alpha: CLOSE_ALPHA_SOFT };
  const closeBand = flat
    ? { size: CLOSE_BAND_FLAT, alpha: (e: number): number => (e < 0.54 ? 1 : 0) }
    : { size: CLOSE_LAMP_SOFT, alpha: CLOSE_ALPHA_SOFT };

  // Balanced theme-role painting: primary (jewel dome & inner chamfer), secondary (machined brass bezel & outer ring),
  // accent (jewel facets, spill rings, heat shimmer & dust), core (hot tungsten heater filament).
  const own = (part: string): boolean => fx.recoloured(part, true);
  const heatColors0: readonly Role[] = own('heatWaves') ? ['primary', 'secondary'] : ['secondary', 'accent', 'accent'];
  const heatColors1: readonly Role[] = own('heatWaves') ? ['secondary', 'primary'] : ['accent', 'primary', 'accent'];
  const dustColors: readonly Role[] = own('warmMotes')
    ? ['primary', 'secondary']
    : onDark
      ? ['core', 'accent', 'primary']
      : ['accent', 'secondary', 'primary'];

  // Geometry of bezel and jewel inside their quads (padded well inside -1..1 so halos never clip borders).
  const jewelQuad = R * 1.15;
  const bezelQuad = R * 1.48;
  const bezelInner = clamp01(0.45 - 0.04 * (bezelW - 1));
  const bezelOuter = Math.min(0.74, bezelInner + 0.16 * bezelW);

  // ---- 1. Panel spill halo & warm-up rings radiating across the brushed front panel behind the bezel.
  if (soft) {
    fx.shape(glow, {
      name: 'panelSpill',
      loop: false,
      dur: OPEN,
      size: (u) => spill * (0.7 + 0.3 * openingWarm(u)),
      color: 'accent',
      color2: 'secondary',
      glow: 1,
      alpha: (u) => 0.14 + 0.24 * openingWarm(u),
      p: { radius: 0.92, power: 2.1 },
    });
    fx.shape(glow, {
      name: 'panelSpill',
      at: OPEN,
      size: (u) => spill * (0.94 + 0.14 * standingWarm(u)),
      color: 'accent',
      color2: 'secondary',
      glow: 1,
      alpha: (u) => 0.18 + 0.24 * standingWarm(u),
      p: { radius: 0.92, power: 2.0 },
      close: closeLamp,
    });
    const localU = (u: number): number => (u * breaths) % 1;
    fx.shape(ring, {
      name: 'panelSpill',
      at: OPEN,
      size: spill * ROOM,
      color: 'accent',
      color2: 'secondary',
      glow: 0.8,
      alpha: (u) => {
        const lu = localU(u);
        return keys([0, 0], [0.14, 0.72], [0.88, 0])(lu);
      },
      p: {
        radius: (u) => (0.44 + 0.5 * ease.outCubic(localU(u))) / ROOM,
        width: (u) => ramp(0.1 / ROOM, 0.025 / ROOM, ease.out)(localU(u)),
        bloom: 0.65,
      },
      close: closeLamp,
    });
  } else {
    // Flat themes: crisp expanding warm-up rings in accent + secondary (solid, cutting cleanly before turning all-ink!).
    const localU = (u: number): number => (u * breaths) % 1;
    const flatPeakW = Math.max(0.14 * chunk, pix ? 0.24 / spill : 0.15);
    const flatCutW = pix ? 0.15 / spill : 0.095;
    fx.shape(solidRing, {
      name: 'panelSpill',
      loop: false,
      dur: OPEN,
      size: spill,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: 1,
      p: {
        radius: (u) => 0.46 + 0.42 * ease.outCubic(u),
        width: (u) => {
          const raw = u < 0.15 ? flatPeakW * (u / 0.15) : flatPeakW * (1 - (u - 0.15) / 0.7);
          return raw < flatCutW ? 0 : raw;
        },
      },
    });
    fx.shape(solidRing, {
      name: 'panelSpill',
      at: OPEN,
      size: spill,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: 1,
      p: {
        radius: (u) => 0.46 + 0.46 * ease.outCubic(localU(u)),
        width: (u) => {
          const lu = localU(u);
          if (lu > 0.72) return 0;
          const raw = lu < 0.1 ? flatPeakW * (lu / 0.1) : flatPeakW * (1 - (lu - 0.1) / 0.62);
          return raw < flatCutW ? 0 : raw;
        },
      },
      close: closeLamp,
    });
  }

  // ---- 2. Machined brass bezel framing the pilot lamp (seated steadily on standby, lifting warmly into emission).
  const openScale = (u: number): number => 0.78 + 0.22 * ease.outCubic(Math.min(1, u / 0.4));
  fx.shape(pilotBezel, {
    name: 'bezel',
    loop: false,
    dur: OPEN,
    size: (u) => bezelQuad * openScale(u),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.18 : 0,
    alpha: 1,
    p: { outer: bezelOuter, inner: bezelInner, ticks: 12, warm: openingWarm },
  });
  fx.shape(pilotBezel, {
    name: 'bezel',
    at: OPEN,
    size: bezelQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.22 : 0,
    alpha: 1,
    p: { outer: bezelOuter, inner: bezelInner, ticks: 12, warm: standingWarm },
    close: closeLamp,
  });

  // ---- 3. Faceted domed glass pilot-lamp jewel lifting steadily from standby into glowing warmth.
  fx.shape(pilotJewel, {
    name: 'jewelLamp',
    loop: false,
    dur: OPEN,
    size: (u) => jewelQuad * openScale(u),
    color: 'primary',
    color2: 'accent',
    color3: own('jewelLamp') ? 'secondary' : 'core',
    // Moderate glow in neon keeps the 8 jewel facets and inner tungsten filament crisp instead of blowing out white!
    glow: soft ? 0.55 : 0.08,
    alpha: 1,
    p: { radius: 0.54, warm: openingWarm, tint, facets: 8 },
  });
  fx.shape(pilotJewel, {
    name: 'jewelLamp',
    at: OPEN,
    size: (u) => jewelQuad * (0.98 + 0.04 * standingWarm(u)),
    color: 'primary',
    color2: 'accent',
    color3: own('jewelLamp') ? 'secondary' : 'core',
    glow: soft ? 0.62 : 0.1,
    alpha: 1,
    p: { radius: 0.54, warm: standingWarm, tint, facets: 8 },
    close: closeLamp,
  });

  // ---- 4. Three staggered convective heat-shimmer bands floating cleanly ABOVE the warmed bezel (air gap so they
  // read unmistakably as rising thermal convection currents, never like antennae attached to the circle!).
  if (shimmer > 0) {
    const wisps = [
      { xOff: -0.68, yGap: 0.92, hScale: 0.72, phase: 0.2, col: heatColors0 },
      { xOff: 0.04, yGap: 1.02, hScale: 1.0, phase: 2.3, col: heatColors1 },
      { xOff: 0.7, yGap: 0.88, hScale: 0.78, phase: 4.1, col: heatColors0 },
    ] as const;
    const baseH = (0.52 + 0.52 * shimmer) * (0.72 + 0.3 * R);
    const waveW = Math.max(0.075, (0.075 + 0.048 * shimmer) * (pix ? 1.32 : flat ? 1.12 : 1));
    const swayAmp = (calm ? 0.035 : 0.13) * (0.7 + 0.3 * shimmer);

    wisps.forEach((w, idx) => {
      const phaseOff = seedPhase + w.phase;
      fx.ribbon({
        name: 'heatWaves',
        at: OPEN * 0.72,
        path: (s, u) => {
          // Gentle convective rise across the shimmer band while keeping periodic in u
          const liftBob = calm ? 0 : 0.1 * Math.sin(u * TAU * breaths + w.phase);
          const y = R * w.yGap + liftBob + s * baseH * w.hScale;
          const sway = Math.sin(s * TAU * 1.5 - (calm ? 0 : u * TAU * breaths) + phaseOff) * swayAmp;
          return [w.xOff * R + sway, y];
        },
        width: (u) => waveW * (idx === 1 ? 1.12 : 0.9) * (0.85 + 0.22 * standingWarm(u)),
        taper: (q) => Math.sin(Math.PI * q) ** 0.72,
        color: w.col,
        alpha: soft ? 0.62 : 1,
        glow: soft ? 0.85 : 0.08,
        segments: 24,
        close: closeBand,
      });
    });
  }

  // ---- 5. Buoyant warm dust motes and tiny cathode emission sparkles lifting off the warmed bezel.
  const dustRate = fx.p.dust * fx.intensity;
  const particleSizeCurve = pix
    ? keys([0, 0.45], [0.15, 1], [0.76, 0.85], [1, 0])
    : keys([0, 0.25], [0.15, 1], [0.8, 0.85], [1, 0.2]);
  const particleAlphaCurve = pix ? undefined : fade(0.1, 0.3);

  if (dustRate > 0) {
    // Tiny power-switch click spark at start
    fx.sprites({
      name: 'warmMotes',
      loop: false,
      at: 0.04,
      sprite: 'spark',
      count: Math.max(3, Math.round(fx.p.dust * 0.3 * k)),
      emit: 0.08,
      life: [0.22, 0.36],
      from: { shape: 'ring', r: R * 0.6 },
      speed: [0.9, 2.2],
      gravity: -1.4,
      drag: 2.2,
      size: pix ? [0.055, 0.085] : [0.055, 0.09],
      aspect: pix ? 1 : flat ? [1.2, 1.6] : [1.6, 2.6],
      sizeOver: keys([0, 0.5], [0.2, 1], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: dustColors,
      glow: soft ? 0.95 : 0.12,
    });

    // Steady stream of buoyant warm dust motes rising through the heat column (max life 1.0 divides PERIOD = 2 cleanly)
    fx.sprites({
      name: 'warmMotes',
      at: OPEN * 0.5,
      sprite: 'mote',
      rate: dustRate * 0.65,
      life: [0.6, 1.0],
      from: { shape: 'box', w: R * 1.65, h: R * 0.75, at: [0, R * 0.45] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: [0.35, 0.85],
      // Real upward thermal buoyancy: Styling.gravity = 0 stops the thermal lift!
      gravity: -2.1,
      drag: 1.4,
      wobble: { amp: calm ? 0.05 : 0.16, freq: calm ? 0.8 : 1.7 },
      size: [0.055, 0.095],
      sizeOver: particleSizeCurve,
      alphaOver: particleAlphaCurve,
      color: dustColors,
      glow: soft ? 0.92 : 0.1,
      close: { size: CLOSE_PARTICLES },
    });

    // Occasional crisp cathode sparkles
    fx.sprites({
      name: 'warmMotes',
      at: OPEN * 0.6,
      sprite: 'spark',
      rate: dustRate * 0.35,
      life: [0.4, 0.5],
      from: { shape: 'ring', r: R * 0.76, at: [0, R * 0.12] },
      dir: Math.PI / 2,
      spread: 1.35,
      speed: [0.35, 0.95],
      gravity: -1.4,
      drag: 1.8,
      size: [0.048, 0.08],
      aspect: pix ? 1 : flat ? [1.2, 1.6] : [1.8, 2.8],
      sizeOver: particleSizeCurve,
      alphaOver: particleAlphaCurve,
      color: dustColors,
      glow: soft ? 1 : 0.12,
      close: { size: CLOSE_PARTICLES },
    });

    // Closing gentle cooling drift on stop()
    fx.sprites({
      name: 'warmMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.dust * 0.35 * k)),
      emit: 0.08,
      life: [0.16, 0.24],
      from: { shape: 'box', w: R * 1.2, h: R * 0.5, at: [0, R * 0.25] },
      dir: Math.PI / 2,
      spread: 1.1,
      speed: [0.4, 1.1],
      gravity: -1.4,
      drag: 1.8,
      size: [0.055, 0.09],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: dustColors,
      glow: soft ? 0.85 : 0.1,
    });
  }

  // ---- 6. Front-panel warm ambient light lifting smoothly from standby and breathing while warmed.
  fx.light({
    name: 'light',
    loop: false,
    dur: OPEN,
    color: 'primary',
    intensity: (u) => 0.3 + 0.7 * openingWarm(u),
    radius: spill * 2.2 + 1.0,
  });
  fx.light({
    name: 'light',
    at: OPEN,
    color: 'primary',
    intensity: (u) => 0.3 + 0.7 * standingWarm(u),
    radius: spill * 2.2 + 1.0,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Tactile rocker switch click, low warm tube hum, and switch-off pop.
  fx.feel({ zoom: 0.014 });
  fx.feel({ when: 'stop', shake: 0.025 });
  fx.sound('pop', { at: 0.02, volume: 0.42, pitch: 1.35 });
  fx.sound('charge', { loop: true, volume: 0.3, pitch: 0.78 });
  fx.sound('pop', { when: 'stop', volume: 0.36, pitch: 0.85 });
}

export default defineEffect({
  id: 'tech.valve-amplifier-warmup',
  title: 'Valve Amplifier Warm-Up',
  category: 'tech',
  kind: 'glow',
  objects: ['bezel', 'jewelLamp'],
  use: 'A jewelled front-panel pilot lamp waits low on standby inside its machined bezel, then lifts into a steady breathing warm-up glow with rising chassis heat and dust.',
  find: {
    en: ['valve amplifier', 'tube amp', 'pilot lamp', 'warm up', 'standby light', 'retro hi-fi', 'vacuum tube', 'amber glow'],
    zh: ['电子管功放', '胆机预热', '指示灯', '待机灯', '复古音响', '暖光预热'],
  },
  events: ['charge.gather', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.08,
  extent: 2.5,
  center: [0, 0.35],
  // At lampSize 1.75, spillRadius 2.5, heatShimmer 2.0 and dust 36, rising heat ribbons and spill rings reach ~4.3 units.
  extentMax: 4.5,
  elemental: true,
  source: 'valve-amplifier-warmup/pilot-lamp-amber-standby',
  params: {
    standbyDim: {
      default: 0.42, min: 0.15, max: 0.85,
      about: 'Brightness floor of the pilot lamp while waiting on standby and at the low trough of each breath.',
    },
    lampTint: {
      default: 0.48, min: 0, max: 1.0,
      about: 'Faceted jewel lens tint shift from primary lamp light toward deeper accent warmth.',
    },
    lampSize: {
      default: 1.05, min: 0.55, max: 1.75,
      about: 'Radius of the machined brass bezel and jewelled pilot lamp in units.',
    },
    spillRadius: {
      default: 1.55, min: 0.9, max: 2.5,
      about: 'Outer reach of the warm panel spill halo and expanding warm-up rings in units.',
    },
    breathRate: {
      default: 1, min: 1, max: 3,
      about: 'Warm-up breathing cycles per 2 s period; rounded to a whole number so the loop never jumps.',
    },
    bezelWidth: {
      default: 1.0, min: 0.55, max: 1.8,
      about: 'Thickness of the machined circular brass bezel framing the pilot jewel.',
    },
    heatShimmer: {
      default: 1.0, min: 0, max: 2.0,
      about: 'Height and prominence of the warm heat-shimmer ribbons rising above the lamp; 0 for none.',
    },
    dust: {
      default: 14, min: 0, max: 36,
      about: 'Buoyant warm dust motes and cathode sparkles rising through the lamp light per second; 0 for none.',
    },
  },
  variants: {
    amberStandby: {
      about: 'Classic vintage tube hi-fi standby: a deep amber jewel in a broad brass bezel with calm breathing and warm dust.',
      colors: ['#ffb338', '#994c14', '#ffe27a'],
      speed: 0.8,
      params: { standbyDim: 0.25, lampTint: 0.6, bezelWidth: 1.35, heatShimmer: 0.85, dust: 16 },
    },
    rubyValve: {
      about: 'Hot cherry-red power valve warm-up with dense rising heat shimmer and lively cathode sparkles.',
      colors: ['#ff4a4a', '#8c1528', '#ffad52'],
      params: { lampTint: 0.88, standbyDim: 0.55, heatShimmer: 1.85, dust: 28, breathRate: 2 },
    },
    tuningEye: {
      about: 'A phosphor-green tuning-eye glow pulsing rapidly across a wide panel spill with no heat ribbons.',
      colors: ['#47f08e', '#147a52', '#c8ff66'],
      params: { lampTint: 0.35, spillRadius: 2.1, breathRate: 2, heatShimmer: 0, dust: 10 },
    },
    coldPower: {
      about: 'A compact studio-rack ice-blue standby lamp with a slim bezel, high steady floor and sparse dust.',
      colors: ['#54b8ff', '#1c4da8', '#b8f2ff'],
      params: { lampSize: 0.72, bezelWidth: 0.65, standbyDim: 0.8, lampTint: 0.2, dust: 4, heatShimmer: 0.4 },
    },
    spaceshipLights: {
      about: 'A spaceship hull light warms from dim standby to a bright cyan pulse inside a blue steel rim.',
      colors: ['#21d9ff', '#172e53', '#4483ef'],
      speed: 0.62,
      glow: 1.05,
      params: { standbyDim: 0.15, lampTint: 0.22, lampSize: 1.28, spillRadius: 1.78, bezelWidth: 1.45, heatShimmer: 0, dust: 3 },
      parts: { warmMotes: { size: 0.5 } },
    },
    seatGlow: {
      about: 'A pool of warm amber light slowly breathes over an empty seat with a few drifting flecks of gold.',
      colors: ['#ffab55', '#f68b3e', '#ffce83'],
      speed: 0.72,
      glow: 1.4,
      intensity: 1.35,
      params: { standbyDim: 0.15, lampSize: 0.78, spillRadius: 1.8, heatShimmer: 0, dust: 2 },
      parts: { bezel: { off: true }, jewelLamp: { off: true }, warmMotes: { size: 0.6 } },
    },
    consoleGlow: {
      about: 'An oversized golden-and-violet beacon casting a wide breathing halo with no brass bezel.',
      colors: ['#ffd95e', '#7a3cff', '#fff4b8'],
      params: { lampSize: 1.45, spillRadius: 2.2, dust: 24 },
      parts: { bezel: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
