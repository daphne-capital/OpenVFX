import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { inkCakeBlock, inkClayDish, inkWashCloud } from '../../shapes/water-ink-cake-wash.ts';

type Params =
  | 'cloudSpread'
  | 'waterClarity'
  | 'dishRadius'
  | 'cakeSize'
  | 'curlTwist'
  | 'washOpacity'
  | 'wispCount'
  | 'glintCount';

const DUR = 2.4;

/** Gently softens ink wisp saturation toward misty wash while keeping game recolours vivid on dark & light. */
function mistyWash(p: Particle, lightBg: boolean): void {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const target = lightBg ? Math.max(0.22, l * 0.74) : Math.min(0.90, l * 0.56 + 0.26);
  const amt = 0.30 * ease.smooth(clamp01(0.15 + p.u * 0.85));
  p.rgb[0] = p.rgb[0] + (target - p.rgb[0]) * amt;
  p.rgb[1] = p.rgb[1] + (target - p.rgb[1]) * amt;
  p.rgb[2] = p.rgb[2] + (target - p.rgb[2]) * amt;
}

/** Smooth open-hold-close envelope over normalised life u in 0..1; reaches 0 cleanly before the final frame. */
function vesselOpen(u: number, flat: boolean): number {
  let s: number;
  if (u < 0.14) {
    s = 0.12 + 0.88 * ease.outCubic(u / 0.14);
  } else if (u < 0.75) {
    s = 1;
  } else if (u < 0.93) {
    const x = (u - 0.75) / 0.18;
    s = 1 - ease.inCubic(x);
  } else {
    s = 0;
  }
  const cut = flat ? 0.30 : 0.08;
  return s < cut ? 0 : s;
}

/** Shared builder for both full-motion and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const spread = fx.p.cloudSpread;
  const clarity = fx.p.waterClarity;
  const dishR = fx.p.dishRadius;
  const cakeSz = fx.p.cakeSize;
  const twist = calm ? fx.p.curlTwist * 0.28 : fx.p.curlTwist;
  const washOp = fx.p.washOpacity;
  const wispN = Math.round(fx.p.wispCount);
  const glintN = Math.round(fx.p.glintCount);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  // Gentle 3/4 tabletop ellipse for the shallow clay dish (wider horizontally than vertically).
  const dishW = dishR * 1.12;
  const dishH = dishR * 0.94;
  // Keep cake comfortably inside the dish pool at every combination of dishRadius and cakeSize.
  const cakeHalfW = Math.min(cakeSz * 1.24, dishR * 0.58);
  const cakeHalfH = Math.min(cakeSz * 0.78, dishR * 0.40);
  const cakeNorm = Math.min(0.45, cakeHalfW / Math.max(dishW, 0.2));

  // ---- 1. Shallow clay dish of clear water (scales cleanly via layer size so closing tapers to 0 before the last frame).
  fx.shape(inkClayDish, {
    name: 'clayDish',
    dur: DUR,
    size: [(u) => dishW * vesselOpen(u, flat), (u) => dishH * vesselOpen(u, flat)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.18 : 0,
    p: {
      clarity,
      tint: (u) => ease.outCubic(clamp01((u - 0.12) / 0.50)) * washOp * (1 - 0.35 * clamp01((u - 0.65) / 0.25)),
      open: 1,
    },
  });

  // ---- 2. Slow curling ink wash cloud lifting off the cake edges and spreading across the basin water.
  const maxSpreadUv = clamp01(0.32 + 0.44 * spread);
  fx.shape(inkWashCloud, {
    name: 'inkWash',
    at: 0.14,
    dur: 2.02,
    size: [(u) => dishW * vesselOpen(0.06 + u * 0.88, flat), (u) => dishH * vesselOpen(0.06 + u * 0.88, flat)],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.24 : 0.04,
    p: {
      spread: (u) => 0.08 + maxSpreadUv * ease.outCubic(clamp01(u / 0.72)),
      curl: (u) => twist * (0.25 + 0.95 * ease.out(u)),
      fade: (u) => {
        const up = ease.out(clamp01(u / 0.18));
        const down = 1 - ease.in(clamp01((u - 0.52) / 0.42));
        return up * down * washOp;
      },
      cake: cakeNorm,
      open: 1,
    },
  });

  // ---- 3. Graceful curling ink ribbons uncurling organically from opposite edges of the ink cake into the clear water.
  const curlReach = Math.min(dishR * 0.66, (0.48 + 0.45 * spread) * dishR * 0.62);
  const baseAngles = [0.22, Math.PI + 0.22, Math.PI * 0.62];
  const ribW = (0.12 + 0.11 * washOp) * (0.78 + 0.22 * (dishR / 1.55));
  for (let i = 0; i < baseAngles.length; i++) {
    const a0 = baseAngles[i]!;
    const sign = i % 2 === 0 ? 1 : -1;
    const startDelay = 0.20 + i * 0.09;
    const ribDur = 1.68 - i * 0.06;
    fx.ribbon({
      name: 'inkCurls',
      at: startDelay,
      dur: ribDur,
      segments: 22,
      path: (s, u) => {
        const grow = ease.outCubic(clamp01(u / 0.68));
        const wave = calm ? 0 : 0.065 * dishR * Math.sin(s * 5.0 - u * 3.8 + i * 2.1) * s;
        const r = Math.min(dishR * 0.66, (cakeHalfW * 0.66) + (curlReach - cakeHalfW * 0.46) * s * grow + wave);
        const ang = a0 + sign * (0.55 + 1.15 * twist) * (s * 0.85 + u * 0.35);
        return [Math.cos(ang) * r * 1.06, Math.sin(ang) * r * 0.86];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.52)),
      tail: (u) => ease.inCubic(clamp01((u - 0.34) / 0.62)),
      width: (u) => {
        const w = ribW * bump(0.32)(u) * (1 - ease.inCubic(clamp01((u - 0.72) / 0.26)));
        return w < (flat ? 0.03 : 0.008) ? 0 : w;
      },
      taper: (s) => Math.pow(Math.sin(clamp01(s) * Math.PI), 0.78) * (0.55 + 0.45 * (1 - s)),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 0.92 : 0.74,
      glow: soft ? 0.22 : 0,
    });
  }

  // ---- 4. Solid carved dark ink cake resting at the heart of the shallow clay dish (drawn atop wash & curls).
  fx.shape(inkCakeBlock, {
    name: 'inkCake',
    dur: DUR,
    rot: -0.14,
    size: [(u) => cakeHalfW * vesselOpen(u, flat), (u) => cakeHalfH * vesselOpen(u, flat)],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.14 : 0,
    p: {
      dissolve: (u) => ease.outCubic(clamp01((u - 0.10) / 0.62)),
      open: 1,
    },
  });

  // ---- 5. Soft curling ink-cloud puffs lifting from the cake's edges under buoyant negative gravity.
  if (wispN > 0) {
    const wispScale = (soft ? 0.23 : 0.115) * (0.76 + 0.24 * spread) / Math.sqrt(fx.look.chunk);
    const wispSizeOver = pix
      ? keys([0, 0.35], [0.25, 0.95], [0.74, 0.88], [1, 0])
      : keys([0, 0.35], [0.28, 1.05], [0.78, 1.32], [1, 0]);
    fx.sprites({
      name: 'inkWisps',
      at: 0.20,
      sprite: 'puff',
      count: Math.max(3, Math.round(wispN * k)),
      emit: 0.75,
      life: [0.68, 1.08],
      from: { shape: 'ring', r: Math.max(0.22, cakeHalfW * 0.85) },
      spread: 0.85,
      speed: [0.24 * spread, 0.56 * spread],
      gravity: calm ? -0.35 : -0.78,
      drag: 1.55,
      orbit: calm ? [-0.25, 0.25] : [-0.85 * twist, 0.85 * twist],
      size: [wispScale * 0.72, wispScale * 1.24],
      sizeOver: wispSizeOver,
      rot: [0, TAU],
      spin: calm ? 0 : [-0.8, 0.8],
      wobble: calm ? undefined : { amp: 0.10, freq: 1.3 },
      color: ['secondary', 'primary', 'core'],
      alpha: (flat ? 0.68 : 0.62) * (0.65 + 0.35 * washOp),
      alphaOver: pix ? undefined : fade(0.16, 0.42),
      glow: soft ? 0.22 : 0.04,
      each: (p) => mistyWash(p, lightBg),
    });
  }

  // ---- 6. Clear-water specular glints and tiny settling droplets shimmering across the shallow dish.
  if (glintN > 0) {
    const glintSize: readonly [number, number] = soft ? [0.068, 0.112] : [0.055, 0.088];
    const glintSizeOver = pix
      ? keys([0, 0.4], [0.22, 1], [0.72, 0.7], [1, 0])
      : bump(0.30);
    fx.sprites({
      name: 'waterGlints',
      at: 0.16,
      sprite: 'mote',
      count: Math.max(2, Math.round(glintN * k)),
      emit: 0.88,
      life: [0.55, 0.96],
      from: { shape: 'disc', r: dishR * 0.56 },
      spread: TAU,
      speed: [0.12, 0.34],
      gravity: calm ? 0.38 : 0.88,
      drag: 1.45,
      size: glintSize,
      sizeOver: glintSizeOver,
      alpha: 0.48 + 0.50 * clarity,
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      wobble: calm ? undefined : { amp: 0.07, freq: 1.6 },
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.78 : 0.14,
    });
  }

  fx.light({
    name: 'clayDish',
    at: 0.08,
    dur: 2.05,
    color: 'primary',
    intensity: (u) => (0.35 + 0.48 * clarity) * bump(0.35)(u),
    radius: dishR * 1.9 + 0.7,
  });

  // Gentle water-immersion feel & soft wash sounds (automatically softened in reduced motion).
  fx.feel({ at: 0.14, shake: 0.04, zoom: 0.015 });
  fx.sound('pop', { at: 0.12, volume: 0.28, pitch: 0.82 });
  fx.sound('whoosh', { at: 0.24, volume: 0.34, pitch: 0.76 });
}

export default defineEffect({
  id: 'water.ink-cake-wash',
  title: 'Ink Cake Wash',
  category: 'water',
  kind: 'vapour',
  objects: ['clayDish', 'inkCake'],
  source: 'ink-cake-wash/ink-cake-dish-cloud-spread',
  use: 'A dark carved block of ink cake rests in a shallow clay dish of clear water as slow curling ink clouds lift from its edges, spread across the basin and fade to a soft tint. Play on a desk, ritual basin or alchemy table.',
  find: {
    en: ['ink cake', 'ink wash', 'clay dish', 'ink dissolve', 'sumi ink', 'water cloud', 'inkstone', 'scribe dish', 'calligraphy wash'],
    zh: ['墨块化水', '陶碟化墨', '墨云晕染', '清水研墨', '水墨晕开', '砚碟墨韵'],
  },
  events: ['water.splash', 'spell.cast'],
  timing: 'once',
  duration: DUR,
  attack: 0.26,
  extent: 1.95,
  // At dishRadius 2.15 (dishW 2.41), cloudSpread 1.55 and wisps/glints drifting outward, furthest marks stay within 2.65 units.
  extentMax: 2.75,
  elemental: true,
  params: {
    cloudSpread: { default: 1.0, min: 0.45, max: 1.55, about: 'How far the curling ink clouds spread outward from the cake across the dish water.' },
    waterClarity: { default: 0.72, min: 0.15, max: 1.0, about: 'Clarity and luminous surface sheen of the shallow water before the ink tints it.' },
    dishRadius: { default: 1.55, min: 1.05, max: 2.15, about: 'Radius of the shallow circular clay dish in units.' },
    cakeSize: { default: 0.52, min: 0.32, max: 0.80, about: 'Size of the solid carved ink cake resting in the middle of the dish.' },
    curlTwist: { default: 1.0, min: 0.25, max: 2.0, about: 'How tightly the dissolving ink plumes and ribbons swirl as they expand.' },
    washOpacity: { default: 0.82, min: 0.35, max: 1.0, about: 'Richness and thickness of the ink wash lifting off the cake edges.' },
    wispCount: { default: 18, min: 0, max: 36, about: 'Number of soft curling ink-cloud puffs lifting from the cake; 0 for none.' },
    glintCount: { default: 10, min: 0, max: 24, about: 'Number of clear-water specular glints shimmering across the dish; 0 for none.' },
  },
  variants: {
    sumiMist: {
      about: 'Warm parchment clay dish with slate-charcoal ink plumes curling slowly across crystal-clear water.',
      colors: ['#7c8696', '#282d38', '#c88c5a'],
      params: { waterClarity: 0.92, curlTwist: 1.35, cloudSpread: 1.15 },
    },
    indigoDye: {
      about: 'Deep indigo ink block blooming vividly across a pale porcelain bowl with dense drifting wisps.',
      colors: ['#4b7bff', '#1c2a5e', '#d6e4f5'],
      params: { cloudSpread: 1.4, washOpacity: 0.98, wispCount: 28 },
    },
    cinnabarSeal: {
      about: 'Vermilion scribe seal-ink dissolving in tight bright swirls with shimmering surface glints.',
      colors: ['#ff5a45', '#6e1919', '#e8b976'],
      params: { curlTwist: 1.85, cakeSize: 0.65, glintCount: 18 },
    },
    teaBowl: {
      about: 'Compact terracotta dish holding murky steeped moss-ink wash with calm glint-free water.',
      colors: ['#8f9e73', '#36402a', '#b86842'],
      params: { dishRadius: 1.15, waterClarity: 0.25, cloudSpread: 0.72, glintCount: 0 },
    },
    jadePond: {
      about: 'Wide celadon-rimmed basin with a large carved ink cake and sweeping luminous jade curls.',
      colors: ['#49d4a6', '#164d42', '#9ef0d2'],
      params: { dishRadius: 2.0, cakeSize: 0.72, cloudSpread: 1.45, curlTwist: 1.6 },
    },
    paleDrift: {
      about: 'Pale milky clouds drift through blue water and slowly thin into wisps.',
      colors: ['#e4faff', '#9fcfe5', '#327d9e'],
      speed: 0.58,
      glow: 0.24,
      params: { cloudSpread: 0.72, cakeSize: 0.32, curlTwist: 1.32, washOpacity: 0.76, wispCount: 23, glintCount: 7 },
      parts: {
        inkCake: { off: true },
        inkCurls: { off: true },
        clayDish: { off: true },
        inkWash: { colors: ['#9ddfec', '#3984b0', '#c2f3ff'] },
        inkWisps: { size: 2.6 },
      },
    },
    sunlitWash: {
      about: 'A turquoise wash spreads and fades as golden sunlight glints across the water.',
      colors: ['#ffe699', '#0bb5cf', '#ffb329'],
      speed: 0.76,
      glow: 0.85,
      params: { dishRadius: 2.06, cloudSpread: 1.48, waterClarity: 1, cakeSize: 0.32, curlTwist: 0.55, washOpacity: 0.9, wispCount: 0, glintCount: 22 },
      parts: {
        clayDish: { off: true },
        inkCake: { off: true },
        inkCurls: { off: true },
        waterGlints: { colors: ['#ffe698', '#ffab1c', '#fff9ba'], size: 1.8 },
      },
    },
    swirlingSilt: {
      about: 'Fine brown silt spirals through the water in a shallow clay bowl and settles into a cloudy wash.',
      colors: ['#bf874b', '#65432c', '#9ebeb2'],
      speed: 0.72,
      glow: 0.08,
      density: 1.55,
      params: { dishRadius: 1.82, waterClarity: 0.67, cloudSpread: 1.22, cakeSize: 0.32, curlTwist: 1.96, washOpacity: 0.73, wispCount: 33, glintCount: 24 },
      parts: {
        inkCake: { off: true },
        clayDish: { colors: ['#83ada9', '#577f79', '#b67950'] },
        inkCurls: { colors: ['#b27b40', '#714329', '#d4ac75'], size: 1.36 },
        inkWisps: { colors: ['#9a6937', '#59402c', '#c69c61'], size: 0.72 },
        waterGlints: { colors: ['#a76b32', '#452b14', '#edc287'], size: 0.83 },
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
