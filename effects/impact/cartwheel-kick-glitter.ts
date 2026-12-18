import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glitterFanBurst, heelSpringMat } from '../../shapes/impact-cartwheel-kick-glitter.ts';

type Params =
  | 'glitterBurst'
  | 'springHeight'
  | 'spinSpeed'
  | 'fanSpread'
  | 'scatterReach'
  | 'matRing'
  | 'grainSize';

const UP = Math.PI / 2;
const DUR = 0.9;

/** Shared builder for full and reduced-motion takes so both stay visually aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const burstCount = fx.p.glitterBurst * fx.intensity;
  const H = fx.p.springHeight;
  const spin = calm ? 0 : fx.p.spinSpeed;
  const spinDir = spin === 0 ? 1 : Math.sign(spin);
  const spinMag = Math.abs(spin);
  const spread = fx.p.fanSpread;
  const reach = fx.p.scatterReach;
  const matR = fx.p.matRing;
  const grain = fx.p.grainSize;

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  // Soft themes do not enlarge small marks with chunk; boost grain size slightly there so glitter reads cleanly on light backdrops too.
  const grainScale = grain * (soft ? 1.38 : 1.0);

  // Keep every drawn body in primary/secondary/accent/core so any colour or multi-colour list reaches all parts.
  const fanCore: Role = fx.recoloured('heelFan', true) ? 'primary' : 'core';
  const glintPaint: readonly Role[] = fx.recoloured('glints', true)
    ? ['primary', 'accent', 'secondary']
    : ['core', 'accent', 'secondary'];

  // ---- 1. Mat push-off recoil under the back heel (ground space) ----
  // Quad is sized 1.32x wider than the drawn ripple so halos stay well clear of the UV border.
  const matQuad = matR * 1.48 * k;
  fx.shape(heelSpringMat, {
    name: 'matPush',
    space: 'ground',
    at: 0,
    dur: 0.32,
    size: matQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.8,
    alpha: flat ? 1 : keys([0, 0.96], [0.55, 0.82], [1, 0]),
    p: {
      radius: ramp(0.18, 0.6, ease.outCubic),
      ripple: ramp(0.28, 0.74, ease.outExpo),
      width: flat ? keys([0, 0.2], [0.28, 0.17], [0.78, 0.05], [0.92, 0]) : ramp(0.2, 0.035, ease.out),
      shift: 0.1,
      spin: calm ? 0 : ramp(0, spin * 0.42, ease.outCubic),
    },
  });

  // ---- 2. Upward pleated light fan flicking up from under the heel ----
  const fanH = H * 0.94 * k;
  const fanW = (0.72 + 0.32 * spread) * H * 0.66 * k;
  fx.shape(glitterFanBurst, {
    name: 'heelFan',
    at: 0.01,
    dur: 0.27,
    pos: [0, fanH * 0.62],
    size: [fanW, fanH],
    color: 'accent',
    color2: fanCore,
    color3: 'primary',
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0.95], [0.48, 0.86], [1, 0]),
    p: {
      reach: ramp(0.32, 1.24, ease.outExpo),
      inner: ramp(0.14, 0.56, ease.in),
      spread: Math.min(2.2, spread * 0.94),
      ribs: 9,
      tilt: calm ? 0 : ramp(0, spin * 0.18, ease.outCubic),
      width: keys([0, 0.52], [0.18, 1], [0.76, 0.36], [1, 0]),
    },
  });

  // ---- 3. Sweeping cartwheel takeoff spin arcs (anchored ribbons, unaffected by wind) ----
  const arcWidthMain = (0.21 + 0.06 * grain) * k;
  const arcWidthTwin = (0.16 + 0.05 * grain) * k;
  const curlSweep = calm ? 0.52 : 1.08 + 0.36 * spinMag;

  // Main ankle-spring sweep rising from under the heel and whipping wide into the cartwheel arc.
  fx.ribbon({
    name: 'spinArc',
    at: 0.02,
    dur: 0.44,
    segments: 24,
    path: (s, u) => {
      const grow = 0.68 + 0.32 * ease.outCubic(u);
      const lift = H * (0.04 + 1.08 * Math.sin(s * Math.PI * 0.64)) * grow;
      const sweepAng = (-0.58 + s * (1.3 + 0.45 * curlSweep) + u * spinMag * 0.28) * spinDir;
      const radX = (0.3 + 1.12 * Math.sin(s * Math.PI * 0.84) * reach) * grow;
      return [Math.sin(sweepAng) * radX, lift - 0.14 * s * s * reach];
    },
    head: ramp(0.1, 1, ease.outExpo),
    tail: keys([0, 0], [0.42, 0.1], [1, 1]),
    width: (u) => arcWidthMain * keys([0, 0.42], [0.22, 1], [0.76, 0.58], [1, 0])(u),
    taper: (s) => Math.sin(s * Math.PI) ** 0.82,
    color: ['core', 'primary', 'accent'],
    alpha: flat ? 1 : fall(0.55, ease.out),
    glow: 0.95,
  });

  // Secondary counter-arc framing the opposite flank of the kickoff fan.
  fx.ribbon({
    name: 'spinArc',
    at: 0.05,
    dur: 0.42,
    segments: 22,
    path: (s, u) => {
      const grow = 0.68 + 0.32 * ease.outCubic(u);
      const lift = H * (0.04 + 0.94 * Math.sin(s * Math.PI * 0.62)) * grow;
      const sweepAng = (0.52 - s * (1.1 + 0.36 * curlSweep) - u * spinMag * 0.22) * spinDir;
      const radX = (0.26 + 0.95 * Math.sin(s * Math.PI * 0.84) * reach) * grow;
      return [Math.sin(sweepAng) * radX, lift - 0.12 * s * s * reach];
    },
    head: ramp(0.08, 1, ease.outExpo),
    tail: keys([0, 0], [0.44, 0.12], [1, 1]),
    width: (u) => arcWidthTwin * keys([0, 0.38], [0.24, 1], [0.76, 0.52], [1, 0])(u),
    taper: (s) => Math.sin(s * Math.PI) ** 0.82,
    color: ['core', 'secondary', 'primary'],
    alpha: flat ? 1 : fall(0.55, ease.out),
    glow: 0.9,
  });

  // ---- 4. Upward heel fan of glitter grains that flick up, hang near the apex, then drift down ----
  const fanSpeedLo = H * (calm ? 2.1 : 3.4);
  const fanSpeedHi = H * (calm ? 3.2 : 5.2);
  const fanSizeOver = flat
    ? keys([0, 0.5], [0.14, 1], [0.76, 0.9], [1, 0])
    : keys([0, 0.42], [0.14, 1], [0.74, 0.9], [1, 0.18]);

  fx.sprites({
    name: 'glitterFan',
    at: 0.02,
    emit: 0.08,
    sprite: 'mote',
    count: Math.max(6, Math.round(burstCount * 0.58)),
    life: [0.38, 0.54],
    from: { shape: 'line', from: [-0.3 * matR, 0.08], to: [0.3 * matR, 0.08] },
    dir: UP,
    spread,
    speed: [fanSpeedLo, fanSpeedHi],
    drag: calm ? 3.6 : 4.2,
    gravity: calm ? 1.8 : 2.9,
    orbit: calm ? 0 : [spin * 0.5, spin * 1.05],
    size: [0.078 * grainScale, 0.138 * grainScale],
    sizeOver: fanSizeOver,
    alphaOver: flat ? undefined : fade(0.06, 0.28),
    wobble: { amp: calm ? 0.03 : 0.08, freq: 5.5 },
    color: ['core', 'primary', 'accent'],
    glow: 1,
    each: (p) => {
      // Faceted glitter sparkle peak without altering position or recoloured rgb.
      const shimmer = 0.5 + 0.5 * Math.sin(p.age * (15 + 10 * p.r[0]) + p.r[1] * 6.2831853);
      p.size *= 0.86 + 0.34 * shimmer;
      if (!flat) p.alpha *= 0.84 + 0.16 * shimmer;
    },
  });

  // ---- 5. Hang-and-scatter glitter: bursts wide from the apex hang zone and falls under real gravity ----
  const scatterSpeedLo = (calm ? 1.25 : 2.55) * reach;
  const scatterSpeedHi = (calm ? 2.25 : 4.65) * reach;
  const scatterSizeOver = flat
    ? keys([0, 0.55], [0.16, 1], [0.76, 0.84], [1, 0])
    : keys([0, 0.45], [0.16, 1], [0.76, 0.88], [1, 0.12]);

  fx.sprites({
    name: 'glitterScatter',
    at: 0.18,
    emit: 0.13,
    sprite: 'shard',
    count: Math.max(6, Math.round(burstCount * 0.66)),
    life: [0.36, 0.5],
    from: { shape: 'arc', r: 0.42 * H, a0: 0.2, a1: Math.PI - 0.2, at: [0, 0.52 * H] },
    speed: [scatterSpeedLo, scatterSpeedHi],
    drag: calm ? 2.2 : 1.55,
    gravity: calm ? 2.6 : 5.2,
    orbit: calm ? 0 : [spin * 0.85, spin * 1.65],
    size: [0.072 * grainScale, 0.132 * grainScale],
    aspect: [1.2, 1.9],
    rot: 'velocity',
    spin: calm ? 0 : [-4.5, 4.5],
    sizeOver: scatterSizeOver,
    alphaOver: flat ? undefined : fade(0.08, 0.3),
    color: ['accent', 'secondary', 'primary'],
    glow: 0.95,
    each: (p) => {
      const glint = 0.5 + 0.5 * Math.cos(p.age * (17 + 12 * p.r[2]) + p.r[3] * 6.2831853);
      p.size *= 0.86 + 0.36 * glint;
      if (!flat) p.alpha *= 0.84 + 0.16 * glint;
    },
  });

  // ---- 6. Bright star glints flashing across the hanging fan and scattering cloud ----
  fx.sprites({
    name: 'glints',
    at: 0.1,
    emit: 0.3,
    sprite: 'flare',
    count: Math.max(5, Math.round(burstCount * 0.4)),
    life: [0.22, 0.36],
    from: { shape: 'box', w: 1.05 * H * reach, h: 0.72 * H, at: [0, 0.68 * H] },
    dir: UP,
    spread: Math.min(3.14, spread * 1.15),
    speed: [0.55 * reach, (calm ? 1.1 : 2.15) * reach],
    drag: 2.2,
    gravity: calm ? 1.1 : 2.2,
    size: [0.11 * grainScale, 0.205 * grainScale],
    sizeOver: flat ? keys([0, 0.35], [0.35, 1], [0.76, 0.8], [1, 0]) : bump(0.36),
    rot: [-0.45, 0.45],
    spin: calm ? 0 : [-2.8, 2.8],
    alphaOver: flat ? undefined : fade(0.12, 0.35),
    color: glintPaint,
    glow: 1,
  });

  // ---- 7. Takeoff and hang-peak lights ----
  fx.light({
    name: 'light',
    at: 0,
    dur: 0.4,
    pos: [0, 0.35 * H],
    color: 'primary',
    intensity: keys([0, 1.4 * k], [0.35, 0.95 * k], [1, 0]),
    radius: (2.2 + 0.8 * H) * k,
  });
  fx.light({
    name: 'light',
    at: 0.16,
    dur: 0.44,
    pos: [0, 0.72 * H],
    color: 'accent',
    intensity: keys([0, 0], [0.3, 1.15 * k], [1, 0]),
    radius: (2.0 + 0.8 * reach) * k,
  });

  // ---- Feel & sound ----
  if (!calm) {
    fx.feel({ shake: 0.13, hitstop: 24, zoom: 0.02 });
  }
  fx.sound('whoosh', { at: 0, pitch: 1.15, volume: 0.75 });
  fx.sound('sparkle', { at: 0.11, pitch: 1.08, volume: 0.68 });
  fx.sound('pop', { at: 0.22, pitch: 1.28, volume: 0.38 });
}

export default defineEffect({
  id: 'impact.cartwheel-kick-glitter',
  title: 'Cartwheel Kick Glitter',
  category: 'impact',
  kind: 'spray',
  objects: [],
  source: 'cartwheel-kick-glitter/ankle-spring-takeoff-glitter',
  use: 'An acrobatic performer pushes off the mat into a spinning kick, flicking up a fan of glitter that hangs briefly and scatters outward. Place at the back heel on the floor.',
  find: {
    en: ['cartwheel kick', 'glitter takeoff', 'ankle spring', 'acrobatic jump', 'heel flick', 'glitter burst', 'spin kick', 'gymnastics spark'],
    zh: ['侧手翻踢腿', '起跳闪粉', '脚踝弹跳', '旋风踢闪光', '后跟起跳', '亮片飞散'],
  },
  events: ['jump', 'attack.melee', 'dash'],
  timing: 'once',
  duration: DUR,
  extent: 2.2,
  // At max springHeight (2.5), scatterReach (1.65), matRing (1.6) and grainSize (1.65), ribbons and falling scatter reach ~3.85 from center [0, 0.78].
  extentMax: 4.0,
  center: [0, 0.78],
  elemental: true,
  params: {
    glitterBurst: {
      default: 28,
      min: 8,
      max: 60,
      about: 'How many glitter grains flick up from under the heel and scatter outward.',
    },
    springHeight: {
      default: 1.6,
      min: 0.9,
      max: 2.5,
      about: 'How high in units the takeoff fan, spin arcs and hanging glitter spring above the mat.',
    },
    spinSpeed: {
      default: 1.25,
      min: -2.4,
      max: 2.4,
      about: 'Spin rate of the cartwheel arcs and scatter swirl; negative turns the other way, 0 rises straight up.',
    },
    fanSpread: {
      default: 1.35,
      min: 0.45,
      max: 2.4,
      about: 'Angular width of the upward glitter fan flicked from under the heel, in radians.',
    },
    scatterReach: {
      default: 1.0,
      min: 0.45,
      max: 1.65,
      about: 'How far outward the hanging glitter scatters as the body leaves the floor.',
    },
    matRing: {
      default: 1.0,
      min: 0.45,
      max: 1.6,
      about: 'Radius of the heel push-off recoil crescent and scuff ripple on the mat, in units.',
    },
    grainSize: {
      default: 1.0,
      min: 0.6,
      max: 1.65,
      about: 'Size scale of the glitter grains, star glints and takeoff ribbons.',
    },
  },
  variants: {
    stageGold: {
      about: 'Warm spotlight gold: dense champagne-gold glitter springing high with bold sweeping spin arcs.',
      colors: ['#ffd447', '#ff8c24', '#fff6c2'],
      params: { glitterBurst: 46, springHeight: 2.0, spinSpeed: 1.7, grainSize: 1.25 },
    },
    velvetRose: {
      about: 'A rosy stage flourish: magenta and violet glitter with a broad fan and slower, graceful scatter.',
      colors: ['#ff3b9a', '#8c2eff', '#ffd1f0'],
      speed: 0.82,
      params: { fanSpread: 2.1, scatterReach: 1.35, spinSpeed: -1.35, matRing: 1.35 },
    },
    quickStep: {
      about: 'A crisp low hop: tight upward sparkle flick from under the heel with no mat ring and fast snap.',
      speed: 1.28,
      scale: 0.85,
      params: { glitterBurst: 16, springHeight: 1.15, fanSpread: 0.75, scatterReach: 0.7 },
      parts: { matPush: { off: true } },
    },
    cometKick: {
      about: 'An explosive high-spin vault: electric cyan and indigo arcs whipping wide with oversized star glints.',
      colors: ['#2be8ff', '#4b3dff', '#ffe869'],
      params: { glitterBurst: 52, springHeight: 2.25, spinSpeed: 2.2, scatterReach: 1.45, grainSize: 1.35 },
      shake: 1.8,
    },
    bristleGoldFlick: {
      about: 'Warm gold sparks flicking upward off a narrow bristle edge and drifting down without ribbons or a floor ring.',
      colors: ['#ffd700', '#ffaa1d', '#fff8c7'],
      speed: 1.12,
      glow: 1.25,
      params: {
        glitterBurst: 44,
        springHeight: 1.25,
        spinSpeed: 0.3,
        fanSpread: 1.1,
        scatterReach: 0.88,
        matRing: 1.25,
        grainSize: 0.92,
      },
      parts: {
        matPush: { off: true },
        heelFan: { off: true },
        spinArc: { off: true },
        glints: { size: 0.78 },
      },
    },
    rooftopJumpSparks: {
      about: 'Bright amber-orange sparks kicked up along a rooftop leap arc and falling downward under gravity.',
      colors: ['#ff9d2e', '#ff3d24', '#fff2b0'],
      speed: 0.85,
      glow: 1.15,
      params: {
        glitterBurst: 52,
        springHeight: 1.55,
        spinSpeed: 0.35,
        fanSpread: 1.45,
        scatterReach: 0.62,
        matRing: 0.85,
        grainSize: 0.95,
      },
      parts: {
        matPush: { off: true },
        heelFan: { off: true },
        spinArc: { brightness: 0.72 },
        glitterScatter: { size: 1.25 },
        glints: { size: 0.9 },
      },
    },
    fallingGlitterBurst: {
      about: 'A burst of silver and pale gold sparks spreads out and falls in a glittering shower.',
      colors: ['#ffd36b', '#9fcfff', '#fff2cb'],
      speed: 0.72,
      scale: 1.3,
      glow: 0.82,
      params: {
        glitterBurst: 50,
        springHeight: 1.6,
        spinSpeed: 0.55,
        fanSpread: 2.3,
        scatterReach: 0.45,
        matRing: 0.55,
        grainSize: 0.92,
      },
      parts: {
        matPush: { off: true },
        heelFan: { off: true },
        spinArc: { off: true },
        glitterFan: { size: 0.82 },
        glitterScatter: { size: 0.95, colors: ['#fff1bd', '#ffcd67', '#c6eaff'] },
        glints: { size: 0.85 },
        light: { off: true },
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
