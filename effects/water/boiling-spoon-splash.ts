import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { boilSplashCrown, boilingSpoon } from '../../shapes/water-boiling-spoon-splash.ts';

type Params =
  | 'splashSize'
  | 'splashForce'
  | 'dropletCount'
  | 'boilIntensity'
  | 'steamAmount'
  | 'spraySpread'
  | 'spoonTilt';

const DURATION = 1.20;

/** Shared builder for normal and reduced-motion plays so both stay aligned. */
function compose(fx: Fx<Params>, calm: boolean): void {
  const { splashSize, splashForce, dropletCount, boilIntensity, steamAmount, spraySpread, spoonTilt } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const k = Math.sqrt(fx.intensity);
  const S = splashSize * Math.min(1.18, Math.max(0.86, k));

  // Spatial anchors: bold deep cooking spoon sits in lower-left, launching boiling water upward-right across the frame.
  const spoonX = -0.34 * S;
  const spoonY = -0.44 * S;
  const spoonW = 1.34 * S;
  const spoonH = 0.72 * S;
  const bowlX = spoonX + spoonW * 0.28;
  const bowlY = spoonY + spoonH * 0.06;
  const lipX = spoonX + spoonW * 0.60;
  const lipY = spoonY + spoonH * 0.14;

  // Tilt curve: the spoon dips sharply on boil surge, kicks up to sling boiling water, then settles and exits cleanly.
  const tiltBase = -0.14 - 0.14 * spoonTilt;
  const tiltKick = (calm ? 0.14 : 0.38) * spoonTilt;
  const spoonRot = (u: number): number => {
    const kick = Math.sin(clamp01(u / 0.38) * Math.PI) * (u < 0.38 ? 1 : 0);
    const tremor = calm ? 0 : Math.sin(u * 38) * Math.exp(-u * 6.5) * 0.06 * boilIntensity;
    return tiltBase + tiltKick * kick + tremor;
  };

  // Clean entry and exit for the spoon: already poised at frame 0, holds while splashing, shrinks cleanly to 0 before 0.94 s.
  const spoonDur = 0.96;
  const spoonScale = (u: number): number => {
    if (u > 0.92) return 0;
    const enter = lerp(0.76, 1.0, ease.outCubic(clamp01(u / 0.06)));
    const exit = 1 - ease.inCubic(clamp01((u - 0.72) / 0.20));
    const v = enter * exit;
    return flat && v < 0.22 ? 0 : v;
  };

  // ---- 1. The cooking spoon holding churning boiling water (declared in objects: ['spoon']).
  fx.shape(boilingSpoon, {
    name: 'spoon',
    at: 0,
    dur: spoonDur,
    pos: (u) => {
      const dip = calm ? 0 : -0.11 * S * spoonTilt * Math.sin(clamp01(u / 0.36) * Math.PI) * (u < 0.36 ? 1 : 0);
      return [spoonX, spoonY + dip];
    },
    rot: spoonRot,
    size: [(u) => spoonW * spoonScale(u), (u) => spoonH * spoonScale(u)],
    color: own('spoon') ? 'primary' : 'secondary',
    color2: own('spoon') ? 'secondary' : 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.85], [0.05, 1], [0.74, 1], [0.92, 0]),
    glow: soft ? 0.38 : 0,
    p: {
      boil: (u) => boilIntensity * keys([0, 1.0], [0.18, 1.48], [0.55, 0.80], [0.88, 0.2])(u),
      fill: keys([0, 0.96], [0.14, 1.10], [0.42, 0.62], [0.78, 0.34], [0.92, 0]),
      sheen: 1.25,
    },
  });

  // ---- 2. Erupting boiling-water splash crown rising from the spoon bowl rim, tearing into spray and collapsing cleanly.
  const crownW = 1.12 * S * (0.72 + 0.28 * spraySpread);
  const crownH = 1.18 * S * (0.65 + 0.35 * splashForce) * (calm ? 0.78 : 1);
  fx.shape(boilSplashCrown, {
    name: 'boilCrown',
    at: 0.03,
    dur: 0.66,
    pos: [bowlX + 0.10 * S, bowlY + crownH * 0.44],
    rot: -0.12 - 0.06 * spoonTilt,
    size: [crownW, crownH],
    color: 'primary',
    color2: own('boilCrown') ? 'accent' : 'core',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.30], [0.09, 1], [0.74, 0.92], [0.96, 0]),
    glow: soft ? 0.68 : 0,
    p: {
      rise: keys([0, 0.16], [0.24, 0.98], [0.50, 0.90], [0.82, 0.28], [0.95, 0]),
      spread: keys([0, 0.58], [0.28, 0.95 * Math.min(1.25, spraySpread)], [0.80, 1.08 * Math.min(1.25, spraySpread)], [1, 0.72]),
      boil: boilIntensity * (calm ? 0.55 : 1),
      tear: keys([0, 0], [0.26, 0.14], [0.62, 0.70], [0.95, 1]),
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 3. Curved boiling splash ribbons arcing boldly out over the spoon lip (main forward whip + secondary rear curl).
  const arcReachX = 1.38 * S * splashForce * (0.72 + 0.28 * spraySpread) * (calm ? 0.74 : 1);
  const arcReachY = 1.24 * S * splashForce * (calm ? 0.74 : 1);
  const arcWidth = 0.24 * S * (pixel ? 1.15 : 1);
  fx.ribbon({
    name: 'splashArc',
    at: 0.05,
    dur: 0.62,
    path: (s, u) => {
      const surge = ease.outCubic(u);
      const px = lipX + s * arcReachX * (0.55 + 0.55 * surge);
      const py = lipY + Math.sin(s * Math.PI * 0.86) * arcReachY * (0.65 + 0.45 * surge) - s * s * 0.55 * S * surge;
      const flutter = calm ? 0 : Math.sin(s * 9 + u * 16) * 0.035 * S * boilIntensity * s;
      return [px, py + flutter];
    },
    head: ramp(0.08, 1.0, ease.outCubic),
    tail: keys([0, 0], [0.30, 0.06], [0.78, 0.84], [0.96, 1]),
    width: (u) => {
      const w = arcWidth * keys([0, 0.22], [0.16, 1], [0.68, 0.54], [0.90, 0], [1, 0])(u);
      return flat && w < 0.032 ? 0 : w;
    },
    taper: (s) => Math.sin(s * Math.PI) * 0.85 + 0.15,
    color: own('splashArc') ? ['primary', 'secondary', 'accent'] : ['core', 'primary', 'accent'],
    alpha: flat ? 1 : 0.95,
    glow: soft ? 0.72 : 0,
    segments: 20,
  });

  // Secondary counter-splash ribbon curling up-left off the back rim of the spoon bowl.
  const backReachX = 0.82 * S * splashForce * (0.7 + 0.3 * spraySpread) * (calm ? 0.72 : 1);
  const backReachY = 0.94 * S * splashForce * (calm ? 0.72 : 1);
  fx.ribbon({
    name: 'splashArc',
    at: 0.08,
    dur: 0.52,
    path: (s, u) => {
      const surge = ease.outCubic(u);
      const px = bowlX - 0.16 * S - s * backReachX * (0.5 + 0.55 * surge);
      const py = bowlY + 0.10 * S + Math.sin(s * Math.PI * 0.85) * backReachY * (0.6 + 0.45 * surge) - s * s * 0.34 * S * surge;
      return [px, py];
    },
    head: ramp(0.10, 1.0, ease.outCubic),
    tail: keys([0, 0], [0.34, 0.10], [0.80, 0.86], [0.96, 1]),
    width: (u) => {
      const w = arcWidth * 0.76 * keys([0, 0.22], [0.18, 1], [0.70, 0.48], [0.90, 0], [1, 0])(u);
      return flat && w < 0.030 ? 0 : w;
    },
    taper: (s) => Math.sin(s * Math.PI) * 0.8 + 0.2,
    color: own('splashArc') ? ['secondary', 'primary', 'accent'] : ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.92,
    glow: soft ? 0.64 : 0,
    segments: 16,
  });

  // ---- 4. Flung boiling-water droplets arcing boldly outward under real downward gravity.
  const totalDrops = Math.max(6, Math.round(dropletCount * fx.intensity));
  const primaryDrops = Math.max(4, Math.round(totalDrops * 0.64));
  const fineDrops = Math.max(2, totalDrops - primaryDrops);
  const speedScale = (0.76 + 0.40 * splashForce) * Math.sqrt(S) * (calm ? 0.68 : 1);
  const grav = 11.2 * Math.sqrt(S);
  const dropSizeOver = flat ? keys([0, 0.40], [0.16, 1], [0.74, 0.68], [0.78, 0]) : keys([0, 0.35], [0.15, 1], [0.78, 0.78], [1, 0]);
  const dropAlphaOver = flat ? fade(0, 0) : fade(0.04, 0.18);

  fx.sprites({
    name: 'droplets',
    sprite: 'drop',
    at: 0.04,
    emit: 0.20,
    count: primaryDrops,
    life: [0.38, 0.68],
    from: { shape: 'line', from: [bowlX - 0.30 * S, bowlY + 0.12 * S], to: [lipX + 0.08 * S, lipY + 0.14 * S] },
    dir: 0.98 - 0.12 * spoonTilt,
    spread: Math.min(2.3, 1.30 * spraySpread),
    speed: [2.8 * speedScale, 4.9 * speedScale],
    gravity: grav,
    drag: 0.55,
    rot: 'velocity',
    size: [0.086 * S, 0.155 * S],
    aspect: pixel ? [1, 1.22] : [1.35, 2.25],
    sizeOver: dropSizeOver,
    alphaOver: dropAlphaOver,
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.76 : 0,
  });

  // Smaller hot micro-spatter droplets flicked higher with wider scatter.
  fx.sprites({
    name: 'droplets',
    sprite: 'mote',
    at: 0.10,
    emit: 0.22,
    count: fineDrops,
    life: [0.34, 0.64],
    from: { shape: 'disc', r: 0.30 * S, at: [bowlX + 0.16 * S, bowlY + 0.34 * S] },
    dir: 1.15,
    spread: Math.min(2.4, 1.55 * spraySpread),
    speed: [2.3 * speedScale, 4.3 * speedScale],
    gravity: grav * 0.90,
    drag: 0.72,
    size: [0.068 * S, 0.115 * S],
    sizeOver: dropSizeOver,
    alphaOver: dropAlphaOver,
    color: ['accent', 'primary', 'secondary'],
    glow: soft ? 0.80 : 0,
  });

  // ---- 5. Popping boil bubbles surging upward out of the boiling spoon bowl (buoyant negative gravity).
  const bubbleCount = Math.max(5, Math.round((9 + 11 * boilIntensity) * fx.intensity));
  const bubbleSizeOver = flat ? keys([0, 0.32], [0.42, 1], [0.74, 1.15], [0.78, 0]) : keys([0, 0.28], [0.48, 1], [0.84, 1.18], [1, 0]);
  const bubbleAlphaOver = flat ? fade(0, 0) : fade(0.08, 0.22);
  const bubbleColors: readonly Role[] = own('boilBubbles') ? ['primary', 'accent'] : ['accent', 'core', 'primary'];

  fx.sprites({
    name: 'boilBubbles',
    sprite: 'ring',
    at: 0.02,
    emit: 0.48,
    count: bubbleCount,
    life: [0.26, 0.52],
    from: { shape: 'line', from: [bowlX - 0.32 * S, bowlY + 0.08 * S], to: [lipX + 0.04 * S, lipY + 0.10 * S] },
    dir: Math.PI * 0.5,
    spread: 0.85 * spraySpread,
    speed: calm ? [0.55 * S, 1.15 * S] : [0.95 * S, 2.15 * S],
    gravity: -3.6 * Math.sqrt(S),
    drag: 1.5,
    wobble: calm ? { amp: 0.04, freq: 4 } : { amp: 0.16 * boilIntensity, freq: 8 },
    size: [0.088 * S, 0.175 * S],
    sizeOver: bubbleSizeOver,
    alphaOver: bubbleAlphaOver,
    color: bubbleColors,
    glow: soft ? 0.84 : 0,
  });

  // Crisp sparkle glints right as hot boil bubbles burst above the crest.
  fx.sprites({
    name: 'boilBubbles',
    sprite: 'flare',
    at: 0.10,
    emit: 0.38,
    count: Math.max(3, Math.round(bubbleCount * 0.35)),
    life: [0.16, 0.32],
    from: { shape: 'disc', r: 0.38 * S, at: [bowlX + 0.18 * S, bowlY + 0.44 * S] },
    dir: Math.PI * 0.5,
    spread: 1.25,
    speed: calm ? [0.25, 0.6] : [0.55, 1.25],
    gravity: -2.0,
    drag: 2.2,
    rot: pixel ? 0 : [0, 1.5],
    spin: pixel || calm ? 0 : [-2.0, 2.0],
    size: [0.078 * S, 0.135 * S],
    sizeOver: flat ? keys([0, 0.35], [0.35, 1], [0.70, 0.55], [0.74, 0]) : bump(0.32),
    alphaOver: flat ? fade(0, 0) : fade(0.08, 0.32),
    color: own('boilBubbles') ? ['primary', 'secondary'] : ['core', 'accent'],
    glow: soft ? 0.92 : 0,
  });

  // ---- 6. Rising hot scalding steam curling upward from the boiling water and splash arc (optional when steamAmount = 0).
  if (steamAmount >= 1) {
    const puffCount = Math.max(3, Math.round(steamAmount * fx.intensity));
    const steamSizeOver = flat
      ? keys([0, 0.28], [0.30, 0.98], [0.70, 0.68], [0.76, 0])
      : keys([0, 0.30], [0.36, 1.0], [0.78, 1.18], [1, 0]);
    const steamAlphaOver = flat ? fade(0, 0) : fade(0.14, 0.36);
    const steamColors: readonly Role[] = own('steam') ? ['primary', 'secondary', 'accent'] : ['core', 'accent', 'secondary'];

    fx.sprites({
      name: 'steam',
      sprite: 'puff',
      at: 0.06,
      emit: 0.32,
      count: puffCount,
      life: [0.42, 0.70],
      from: { shape: 'line', from: [bowlX - 0.28 * S, bowlY + 0.22 * S], to: [lipX + 0.34 * S, lipY + 0.32 * S] },
      dir: Math.PI * 0.5 - 0.14,
      spread: 0.62 * spraySpread,
      speed: calm ? [0.48 * S, 1.0 * S] : [0.78 * S, 1.55 * S],
      gravity: -2.8 * Math.sqrt(S),
      drag: 1.45,
      wobble: calm ? { amp: 0.05, freq: 3 } : { amp: 0.18, freq: 5 },
      size: [0.16 * S, 0.31 * S],
      sizeOver: steamSizeOver,
      alphaOver: steamAlphaOver,
      color: steamColors,
      glow: soft ? 0.44 : 0,
    });

    // Subtle warm kitchen sheen light lifting with the boiling steam.
    fx.light({
      name: 'steam',
      at: 0.04,
      dur: 0.92,
      pos: [bowlX + 0.20 * S, bowlY + 0.64 * S],
      color: 'accent',
      intensity: (u) => 0.58 * bump(0.26)(u),
      radius: 2.5 * S,
    });
  }

  // ---- Feel and sound: liquid surge whoosh, popping boil bubbles, sizzling hot spray, and settling spatter.
  if (!calm) {
    fx.feel({ at: 0.03, shake: 0.09, zoom: 0.015 });
  }
  fx.sound('whoosh', { at: 0.02, volume: 0.65, pitch: 1.06 });
  fx.sound('pop', { at: 0.08, volume: 0.48, pitch: 1.15 });
  fx.sound('rain', { at: 0.14, volume: 0.34, pitch: 1.35 });
  fx.sound('pop', { at: 0.36, volume: 0.30, pitch: 1.44 });
}

export default defineEffect({
  id: 'water.boiling-spoon-splash',
  title: 'Boiling Spoon Splash',
  category: 'water',
  kind: 'liquid',
  objects: ['spoon'],
  use: 'Play over a cooking pot, cauldron or kitchen scene when boiling water surges and splashes out of a tilted spoon with popping boil bubbles, arcing hot droplets and rising steam.',
  find: {
    en: [
      'boiling water splashing from spoon',
      'boiling spoon splash',
      'hot water splash spoon',
      'ladle splash',
      'boiling broth splash',
      'scalding water spray',
      'cooking pot splash',
      'boiling liquid spoon',
    ],
    zh: ['勺子溅出沸水', '滚水泼溅', '热汤飞溅', '沸水勺溅', '煮沸水花'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0.06, 0.14],
  extentMax: 4.5,
  elemental: true,
  params: {
    splashSize: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Overall scale of the cooking spoon, boiling splash crown and spray reach in units.',
    },
    splashForce: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Upward and outward launch force of the arcing splash sheets and flung boiling droplets.',
    },
    dropletCount: {
      default: 26,
      min: 8,
      max: 54,
      about: 'Number of hot boiling water droplets flung out from the spoon rim under gravity.',
    },
    boilIntensity: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'How vigorously the water churns, foams and pops with rising boil bubbles inside and above the spoon.',
    },
    steamAmount: {
      default: 14,
      min: 0,
      max: 30,
      about: 'Amount of rising hot steam puffs curling upward from the boiling splash; 0 for none.',
    },
    spraySpread: {
      default: 1.0,
      min: 0.45,
      max: 1.55,
      about: 'Angular fan width of the splash sheets and flung water droplets leaving the spoon.',
    },
    spoonTilt: {
      default: 1.0,
      min: 0.3,
      max: 1.7,
      about: 'How steeply the spoon tilts and jolts as the boiling water surges over its rim.',
    },
  },
  variants: {
    rollingBoil: {
      about: 'A violent rolling boil erupting from the spoon with a tall frothy crown, dense spray, heavy steam and extra camera jolt.',
      colors: ['#58d8ff', '#2b5f8f', '#e8faff', '#ffffff'],
      params: { splashSize: 1.26, splashForce: 1.38, dropletCount: 46, boilIntensity: 1.7, steamAmount: 26 },
      shake: 1.8,
    },
    simmerBroth: {
      about: 'Warm golden simmering broth splashing gently from a tilted ladle with rich amber droplets and thick curling steam.',
      colors: ['#f5a623', '#8c5319', '#ffe89e'],
      speed: 0.82,
      params: { splashForce: 0.72, boilIntensity: 0.75, steamAmount: 24, spoonTilt: 0.65 },
    },
    soupSpray: {
      about: 'Bubbles in simmering tomato soup burst into a fine spray of orange droplets above the ladle.',
      colors: ['#f06b26', '#b25c39', '#ffca70', '#fff0bc'],
      speed: 0.9,
      shake: 0.2,
      params: { splashSize: 1.24, splashForce: 0.65, dropletCount: 52, boilIntensity: 0.78, steamAmount: 6, spraySpread: 1.32, spoonTilt: 0.32 },
      parts: {
        splashArc: { off: true },
        boilCrown: { off: true },
        droplets: { size: 0.48 },
        boilBubbles: { size: 0.56 },
      },
    },
    alchemistBrew: {
      about: 'Sizzling emerald potion boiling over a spoon with frantic popping bubbles, wide wild spray and glowing vapour.',
      colors: ['#4dff6b', '#1b6633', '#d9ff70'],
      speed: 1.15,
      params: { boilIntensity: 1.75, spraySpread: 1.45, dropletCount: 42, steamAmount: 22 },
    },
    coldSplash: {
      about: 'Crisp cold water flicked sharply off a spoon with fast arcing droplets and zero rising steam.',
      colors: ['#38b6ff', '#1b4965', '#caf0f8'],
      speed: 1.22,
      params: { splashForce: 1.3, boilIntensity: 0.45, steamAmount: 0, spoonTilt: 1.5 },
      parts: { steam: { off: true } },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
