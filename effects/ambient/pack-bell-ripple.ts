import { bump, clamp01, defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { bellChimeRipples, hangingBellRow, leatherGirthStrap } from '../../shapes/ambient-pack-bell-ripple.ts';

type Param =
  | 'shiverRate'
  | 'bellCount'
  | 'strapGlow'
  | 'strapSpan'
  | 'shiverSwing'
  | 'rippleReach'
  | 'fleckRate'
  | 'dustRate';

// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel) — seamless, stutter-free loop.
const PERIOD = 2;
const RELEASE = 0.6;
const GONE = 0.82;

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const closeSize = (e: number): number => (e >= GONE ? 0 : Math.pow(1 - e / GONE, 1.35));

function chime(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const cycles = Math.max(1, Math.round(fx.p.shiverRate));
  const bells = Math.round(fx.p.bellCount);
  const glowAmt = fx.p.strapGlow;
  const span = fx.p.strapSpan;
  const swing = fx.p.shiverSwing;
  const reach = fx.p.rippleReach;
  const pix = fx.look.theme.pixel > 0;
  const motion = calm ? 0 : 1;

  const quad = 2.12 * span * k;
  const strapHalfW = 0.76 * quad;
  const shapeClose = { size: closeSize, alpha: keys([0, 1], [GONE, 0]) };
  const ribbonClose = { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) };

  // 1. Expanding curved acoustic chime ripples pulsing downward beneath the hanging bell row.
  fx.shape(bellChimeRipples, {
    name: 'chimeArcs',
    size: quad * clamp(0.84 + 0.24 * reach, 0.76, 1.3),
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: 1,
    glow: 0.55,
    p: {
      cycles,
      reach: clamp(0.65 + 0.35 * reach, 0.55, 1.15),
      strength: clamp(0.75 + 0.3 * glowAmt, 0.55, 1.45),
      bloom: 0.62,
    },
    close: shapeClose,
  });

  // 2. Curved leather caravan girth strap with stitched trim, brass rivets and dancing step-synced glow.
  fx.shape(leatherGirthStrap, {
    name: 'girthStrap',
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: clamp(0.16 + 0.14 * glowAmt, 0.14, 0.48),
    p: {
      cycles,
      glowAmt,
      motion,
      bloom: 0.45,
    },
    close: shapeClose,
  });

  // 3. Dancing shimmer ribbons tracing the girth strap curve and the shivering bell ripple line.
  fx.ribbon({
    name: 'rippleWaves',
    segments: 20,
    path: (s, u) => {
      const sx = (s * 2 - 1) * 0.74;
      const phase = TAU * cycles * u;
      const bounce = motion * 0.032 * Math.sin(phase);
      const wave = motion * 0.042 * Math.sin(s * Math.PI * bells - phase) * Math.sin(s * Math.PI);
      const y = (0.2 + 0.34 * sx * sx + bounce + wave) * quad;
      return [sx * quad, y];
    },
    head: 1,
    tail: 0,
    width: (u) => 0.088 * clamp(glowAmt, 0.4, 1.8) * k * (0.75 + 0.25 * Math.sin(TAU * cycles * u)),
    taper: (s) => Math.sin(clamp01(s) * Math.PI),
    color: ['accent', 'primary', 'secondary'],
    alpha: 1,
    glow: clamp(0.45 + 0.3 * glowAmt, 0.42, 0.92),
    close: ribbonClose,
  });
  fx.ribbon({
    name: 'rippleWaves',
    segments: 20,
    path: (s, u) => {
      const sx = (s * 2 - 1) * 0.66;
      const phase = TAU * cycles * u;
      const bounce = motion * 0.032 * Math.sin(phase);
      const ripple = motion * 0.075 * swing * Math.sin(s * Math.PI * (bells - 1) - phase) * Math.sin(s * Math.PI);
      const y = (0.2 + 0.34 * sx * sx - 0.4 + bounce + ripple) * quad;
      return [sx * quad, y];
    },
    head: 1,
    tail: 0,
    width: 0.068 * clamp(0.65 + 0.35 * glowAmt, 0.5, 1.45) * k,
    taper: (s) => Math.sin(clamp01(s) * Math.PI),
    color: ['primary', 'accent', 'secondary'],
    alpha: 1,
    glow: 0.55,
    close: ribbonClose,
  });

  // 4. Row of 3..7 sculpted hanging brass bells shivering rhythmically beneath the curved strap.
  fx.shape(hangingBellRow, {
    name: 'packBells',
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: 0.48,
    p: {
      count: bells,
      cycles,
      swing,
      motion,
      bloom: 0.62,
    },
    close: shapeClose,
  });

  // 5. Tiny flecks of light thrown off the shivering bells to dance brightly along the strap.
  // Max life 0.5 s divides PERIOD (2 s) for seamless looping.
  if (fx.p.fleckRate >= 1) {
    fx.sprites({
      name: 'lightFlecks',
      sprite: 'spark',
      rate: fx.p.fleckRate * 0.58 * n,
      life: [0.3, 0.5],
      from: { shape: 'line', from: [-strapHalfW * 0.86, 0.22 * span], to: [strapHalfW * 0.86, 0.22 * span] },
      dir: Math.PI * 0.5,
      spread: 2.3,
      speed: [0.75 * Math.sqrt(swing), 1.8 * Math.sqrt(swing)],
      drag: 2.2,
      gravity: 3.1,
      wobble: calm ? undefined : { amp: 0.14, freq: 4.6 },
      size: [0.062, 0.112],
      aspect: [1.5, 2.7],
      rot: 'velocity',
      sizeOver: bump(0.28),
      color: ['accent', 'primary', 'secondary'],
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      glow: 0.88,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    fx.sprites({
      name: 'lightFlecks',
      sprite: 'mote',
      rate: fx.p.fleckRate * 0.42 * n,
      life: [0.35, 0.5],
      from: { shape: 'line', from: [-strapHalfW * 0.84, 0.36 * span], to: [strapHalfW * 0.84, 0.36 * span] },
      dir: Math.PI * 0.5,
      spread: 1.8,
      speed: [0.35, 1.0],
      drag: 2.4,
      gravity: -1.15,
      wobble: calm ? undefined : { amp: 0.12, freq: 3.8 },
      size: [0.06, 0.108],
      sizeOver: bump(0.3),
      color: ['primary', 'accent', 'secondary'],
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      glow: 0.78,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // 6. Soft dusty caravan road air stirred gently below the bells (max life 1.0 s divides PERIOD = 2 s).
  if (fx.p.dustRate >= 1) {
    const puffScale = 1 / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'caravanDust',
      sprite: 'puff',
      rate: fx.p.dustRate * n,
      life: [0.6, 1.0],
      from: { shape: 'line', from: [-strapHalfW * 0.68, -0.68 * span], to: [strapHalfW * 0.68, -0.68 * span] },
      dir: -Math.PI * 0.5,
      spread: 1.8,
      speed: [0.2, 0.55],
      drag: 2.6,
      gravity: 0.75,
      size: [0.13 * puffScale, 0.23 * puffScale],
      sizeOver: pix ? keys([0, 0.4], [0.24, 1], [0.74, 0.68], [1, 0]) : bump(0.3),
      rot: [0, TAU],
      spin: calm ? [-0.2, 0.2] : [-0.7, 0.7],
      color: ['secondary', 'primary', 'accent'],
      alphaOver: pix ? undefined : fade(0.14, 0.4),
      glow: 0.2,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // 7. Rhythmic dancing light along the strap and looping caravan bell chime sound.
  fx.light({
    name: 'light',
    pos: [0, 0.14],
    color: 'accent',
    radius: 2.6 * span * k,
    intensity: (u) => (0.65 + 0.3 * Math.abs(Math.sin(u * TAU * cycles))) * Math.pow(glowAmt, 0.4),
    close: { alpha: keys([0, 1], [GONE, 0]) },
  });
  fx.sound('sparkle', { loop: true, volume: 0.48, pitch: 0.92 + 0.12 * cycles });
  fx.sound('coin', { when: 'stop', volume: 0.42, pitch: 1.25 });
}

export default defineEffect({
  id: 'ambient.pack-bell-ripple',
  title: 'Pack bell ripple',
  category: 'ambient',
  kind: 'cord',
  objects: ['girthStrap', 'packBells'],
  source: 'pack-bell-ripple/caravan-girth-strap-shiver',
  use: 'A row of small brass bells hangs from a curved caravan leather girth strap, shivering in a steady step rhythm and throwing tiny flecks of light that dance along the strap. Place it on a pack animal, wagon or caravan harness.',
  find: {
    en: ['pack bell', 'caravan bells', 'girth strap', 'bell shiver', 'harness bells', 'brass bells', 'camel bells', 'chime ripple', 'jingle'],
    zh: ['驼铃', '商队铃铛', '皮带铃', '摇铃涟漪', '马具铃声', '铜铃闪烁', '旅队挂铃'],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.3,
  extentMax: 3.9,
  elemental: true,
  params: {
    shiverRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Step-shiver rhythm cycles per 2 s loop (rounded to a whole number for a seamless loop); higher values jingle faster.',
    },
    bellCount: {
      default: 5,
      min: 3,
      max: 7,
      about: 'How many small brass bells hang along the curved leather girth strap (rounded to a whole number).',
    },
    strapGlow: {
      default: 1.0,
      min: 0.3,
      max: 1.9,
      about: 'Brightness and width of the dancing light ripple gliding along the leather girth strap.',
    },
    strapSpan: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Width of the hanging leather girth strap and spacing of its bell row.',
    },
    shiverSwing: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'How strongly each hanging bell swings and shivers on every caravan step.',
    },
    rippleReach: {
      default: 1.0,
      min: 0.4,
      max: 1.7,
      about: 'How far the acoustic bell-chime ripple waves expand outward beneath the strap.',
    },
    fleckRate: {
      default: 22,
      min: 0,
      max: 48,
      about: 'Tiny flecks of light thrown off the shivering bells per second to dance along the strap; 0 for none.',
    },
    dustRate: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Soft dusty caravan road puffs stirred gently beneath the hanging bells per second; 0 for none.',
    },
  },
  variants: {
    brassCaravan: {
      about: 'Warm desert caravan palette: burnished gold brass bells on saddle-brown leather throwing sunlit amber light flecks.',
      colors: ['#f2c14e', '#7d4427', '#fff0a6', '#ffffff'],
      params: { bellCount: 5, shiverRate: 2, strapGlow: 1.3, fleckRate: 28 },
    },
    silkNight: {
      about: 'A moonlit mountain-pass harness: seven silver-cyan bells shivering rapidly on deep indigo leather with bright shimmer ripples.',
      colors: ['#8ef0ff', '#3a3478', '#e6fbff', '#ffffff'],
      params: { bellCount: 7, shiverRate: 3, strapGlow: 1.65, rippleReach: 1.45, fleckRate: 38 },
    },
    heavyTrot: {
      about: 'A brisk, dusty pack-train trot: four copper bells swinging hard with lively dust clouds and fast chime rhythms.',
      colors: ['#ff8c42', '#663829', '#ffe17d', '#fff4d1'],
      params: { bellCount: 4, shiverRate: 4, shiverSwing: 1.7, dustRate: 22, strapSpan: 1.25 },
    },
    quietHalt: {
      about: 'A slow breathing sway at a camp halt: three gentle jade bells on a short strap with soft ripples and no dust or loose flecks.',
      scale: 0.84,
      speed: 0.78,
      params: { bellCount: 3, shiverRate: 1, shiverSwing: 0.5, strapGlow: 0.65, fleckRate: 0, dustRate: 0 },
      parts: { lightFlecks: { off: true }, caravanDust: { off: true } },
    },
    windyStrap: {
      about: 'A taut woven strap fluttering in a crosswind with crisp wind-driven ripples racing along its edges and no hanging bells.',
      colors: ['#c89456', '#664322', '#dff8ff', '#ffffff'],
      speed: 1.35,
      params: { bellCount: 7, shiverRate: 4, shiverSwing: 1.85, strapGlow: 1.55, strapSpan: 1.15, fleckRate: 0, dustRate: 0 },
      parts: {
        packBells: { off: true },
        chimeArcs: { off: true },
        lightFlecks: { off: true },
        caravanDust: { off: true },
        girthStrap: { colors: ['#c89456', '#664322', '#ffe9c2'], stretch: [1.02, 0.52] },
        rippleWaves: { colors: ['#dff8ff', '#72d6ff', '#ffffff'], stretch: [1.02, 0.28], offset: [0, 0.27] },
      },
    },
    stillingChimes: {
      about: 'Five pale silver-blue hanging chimes drifting at a near-still hush with faint fading acoustic rings and no sparks or dust.',
      colors: ['#d4e6f7', '#4a5f78', '#f0f8ff', '#ffffff'],
      speed: 0.32,
      glow: 0.72,
      params: { bellCount: 5, shiverRate: 1, shiverSwing: 0.35, strapGlow: 0.35, strapSpan: 1.12, rippleReach: 0.58, fleckRate: 0, dustRate: 0 },
      parts: {
        rippleWaves: { off: true },
        lightFlecks: { off: true },
        caravanDust: { off: true },
        girthStrap: { colors: ['#526478', '#232d38', '#8aa3bd'], brightness: 0.58 },
        chimeArcs: { colors: ['#b0d4f2', '#5b7fa1', '#2c4257'], brightness: 0.9 },
      },
    },
    strainedHarness: {
      about: 'A taut glowing harness strap humming tightly in hot amber-orange under heavy strain with twin bright edge seams, crackling tension sparks and no bells.',
      colors: ['#ff8820', '#5e2412', '#ffe994', '#fff9de'],
      speed: 1.4,
      glow: 1.5,
      params: { bellCount: 5, shiverRate: 4, shiverSwing: 0.65, strapGlow: 1.9, strapSpan: 1.08, fleckRate: 16, dustRate: 0 },
      parts: {
        packBells: { off: true },
        chimeArcs: { off: true },
        caravanDust: { off: true },
        girthStrap: { colors: ['#ff8a1f', '#6b2914', '#ffe58a'], brightness: 1.35, stretch: [1.0, 0.56] },
        rippleWaves: { colors: ['#fff3b8', '#ff7b1c', '#ff3b00'], stretch: [1.0, 0.26], offset: [0, 0.25] },
        lightFlecks: { colors: ['#fff5bd', '#ff9426', '#ff4800'], stretch: [0.95, 0.65], offset: [0, 0.14] },
      },
    },
    dustyChime: {
      about: 'Weathered bronze bells chiming slowly with glowing acoustic arcs wrapped in a warm sunlit dust haze and drifting dust motes.',
      colors: ['#f0be59', '#8a5828', '#ffefc2', '#fff9e6'],
      speed: 0.65,
      glow: 1.45,
      density: 1.65,
      params: { bellCount: 3, shiverRate: 1, shiverSwing: 0.48, strapGlow: 1.2, strapSpan: 0.94, rippleReach: 1.6, fleckRate: 12, dustRate: 24 },
      parts: {
        rippleWaves: { off: true },
        girthStrap: { colors: ['#6b4a2b', '#332011', '#a67b4b'], brightness: 0.45 },
        packBells: { colors: ['#f5be51', '#995c24', '#fff2bf'], saturation: 1.25, brightness: 1.2 },
        chimeArcs: { colors: ['#fff2ba', '#f0b954', '#c98830'], saturation: 1.2, brightness: 1.32 },
        lightFlecks: { colors: ['#fff2c2', '#e8be6b', '#bd8f40'], stretch: [1.15, 1.3], offset: [0, -0.22], speed: 0.55, brightness: 0.78 },
        caravanDust: { colors: ['#ecd09b', '#bd9459', '#fff3d6'], size: 3.1, stretch: [1.45, 1.45], offset: [0, 0.52], speed: 0.52, brightness: 0.72 },
      },
    },
    warmBellMist: {
      about: 'Soft peach mist drifts around three swinging brass bells as golden chime rings spread beneath them.',
      colors: ['#f8b04f', '#843716', '#fff0b0', '#fff8dc'],
      speed: 0.82,
      glow: 0.85,
      scale: 1.22,
      density: 1.12,
      params: { bellCount: 3, shiverRate: 2, shiverSwing: 1.35, strapGlow: 0.55, strapSpan: 0.85, rippleReach: 0.76, fleckRate: 0, dustRate: 17 },
      parts: {
        rippleWaves: { off: true },
        girthStrap: { colors: ['#975636', '#4c211c', '#ed9952'], brightness: 0.8 },
        packBells: { colors: ['#f9b84e', '#9f431d', '#fff1aa'], brightness: 1.18, saturation: 1.15 },
        chimeArcs: { colors: ['#ffda88', '#f29f4c', '#bf5427'], brightness: 0.88 },
        caravanDust: { colors: ['#ffebd6', '#ffccae', '#fff5e2'], size: 4, stretch: [1.74, 1.5], offset: [0, 0.62], speed: 0.78, saturation: 0.36, brightness: 0.3 },
      },
    },
  },
  build(fx) {
    chime(fx, false);
  },
  reduced(fx) {
    chime(fx, true);
  },
});
