import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { oilLampBurner, trimmedLampFlame, wickTrimShears } from '../../shapes/light-lamp-wick-trim-flicker.ts';

type Param =
  | 'snipSpark'
  | 'charSize'
  | 'flameJump'
  | 'wickScale'
  | 'shearsAngle'
  | 'flameWidth'
  | 'smokePuffs'
  | 'haloGlow';

function buildWickTrim(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const s = fx.p.wickScale * k;
  const ch = fx.p.charSize;
  const jump = fx.p.flameJump * (calm ? 0.72 : 1);
  const shearAng = fx.p.shearsAngle;
  const flameW = fx.p.flameWidth;
  const glow = fx.p.haloGlow;

  // Shared wick cut coordinates so burner, shears, flame, gleam, crumbs and sparks all meet at one point.
  const cutY = -0.26 * s;
  const burnerY = -0.7 * s;
  const burnerSize = 1.12 * s;

  // 1. Brass oil-lamp burner collar & braided cotton wick; its blackened char tip drops cleanly off at u = 0.21 (t = 0.36 s).
  fx.shape(oilLampBurner, {
    name: 'lampBurner',
    at: 0,
    dur: 1.72,
    pos: [0, burnerY],
    size: [burnerSize, burnerSize],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: solid ? 1 : keys([0, 0.2], [0.06, 0.98], [0.82, 0.96], [0.94, 0], [1, 0]),
    glow: soft ? 0.22 : 0,
    p: {
      charTip: (u) => (u < 0.21 ? ch : 0),
      lit: keys([0, 0.45], [0.19, 0.5], [0.26, 1], [0.46, 0.78], [0.82, 0.74], [0.94, 0]),
      open: keys([0, 0.25], [0.07, 1], [0.8, 1], [0.93, 0], [1, 0]),
      bloom: soft ? 0.78 : 0,
    },
  });

  // 2. Teardrop oil-lamp flame seated on the wick: ragged before the cut, leaps high at t = 0.36..0.58 s,
  // then settles into a steady, narrower point before closing cleanly.
  const flameQuadH = 1.32 * s * (0.72 + 0.34 * jump);
  const flameQuadW = 1.08 * s * flameW;
  const flameCenterY = cutY + flameQuadH * 0.6;
  fx.shape(trimmedLampFlame, {
    name: 'lampFlame',
    at: 0,
    dur: 1.74,
    pos: [0, flameCenterY],
    size: [flameQuadW, flameQuadH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: solid ? 1 : keys([0, 0.25], [0.07, 0.96], [0.82, 0.94], [0.94, 0], [1, 0]),
    glow: soft ? 0.88 : 0,
    p: {
      height: keys([0, 0.5], [0.18, 0.52], [0.27, 1], [0.44, 0.68], [0.8, 0.66], [0.93, 0]),
      slim: keys([0, 0.15], [0.18, 0.15], [0.28, 0.35], [0.46, 0.88], [1, 0.92]),
      flutter: calm ? 0.12 : keys([0, 0.95], [0.2, 0.9], [0.36, 0.35], [0.55, 0.12], [1, 0.1]),
      glow,
      open: keys([0, 0.25], [0.07, 1], [0.8, 1], [0.93, 0], [1, 0]),
      bloom: soft ? 0.92 : 0,
    },
  });

  // 3. Pair of small articulated tin wick shears sliding in from the right, snapping shut at t = 0.36 s, then withdrawing.
  const shearsW = 1.32 * s;
  const shearsH = 1.06 * s;
  fx.shape(wickTrimShears, {
    name: 'tinShears',
    at: 0,
    dur: 0.92,
    pos: (u) => {
      const slideIn = 1 - ease.outCubic(clamp01(u / 0.22));
      const slideOut = u > 0.62 ? ease.in(clamp01((u - 0.62) / 0.38)) : 0;
      const x = 0.76 * s + (slideIn * 0.45 + slideOut * 0.55) * s;
      return [x, cutY];
    },
    size: [shearsW, shearsH],
    rot: (u) => (u < 0.38 ? 0.08 * (1 - u / 0.38) : -0.06 * clamp01((u - 0.55) / 0.45)),
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    alpha: solid ? 1 : keys([0, 0], [0.1, 0.98], [0.76, 0.94], [0.93, 0], [1, 0]),
    glow: soft ? 0.54 : 0,
    p: {
      gap: (u) => {
        const wide = 0.44 * shearAng;
        if (u < 0.24) return wide * (0.65 + 0.35 * ease.out(u / 0.24));
        if (u < 0.39) return wide * (1 - ease.inCubic((u - 0.24) / 0.15));
        if (u < 0.58) return 0;
        return wide * 0.32 * ease.out((u - 0.58) / 0.42);
      },
      gleam: keys([0, 0.35], [0.34, 0.6], [0.4, 1.4], [0.58, 0.5], [1, 0.2]),
      open: keys([0, 0.2], [0.1, 1], [0.74, 1], [0.92, 0], [1, 0]),
      bloom: soft ? 0.76 : 0,
    },
  });

  // 4. Crisp metallic scissor-snip glint streaking across the cut right as the blades snap shut (t = 0.33..0.58 s).
  const gleamW = 0.11 * s * (0.72 + 0.28 * Math.min(glow, 1.8)) * (solid ? Math.min(1.22, chunk * 0.8) : 1);
  for (const tilt of [-0.28, 0.28] as const) {
    fx.ribbon({
      name: 'snipGleam',
      at: 0.33,
      dur: 0.26,
      segments: 14,
      path: (t) => {
        const span = 0.72 * s;
        const x = (t - 0.5) * 2 * span;
        const y = cutY + x * tilt + Math.sin(t * Math.PI) * 0.06 * s;
        return [x, y];
      },
      head: (u) => ease.outExpo(Math.min(1, u / 0.45)),
      tail: (u) => (u < 0.22 ? 0 : ease.inOut(Math.min(1, (u - 0.22) / 0.72))),
      width: (u) => gleamW * keys([0, 0.3], [0.18, 1], [0.65, 0.65], [0.92, 0], [1, 0])(u),
      taper: (t) => Math.sin(t * Math.PI),
      color: ['accent', 'core', 'primary'],
      alpha: solid ? 1 : keys([0, 0], [0.15, 0.96], [0.68, 0.72], [0.92, 0], [1, 0]),
      glow: soft ? 0.95 : 0,
    });
  }

  // 5. Snipped blackened charred wick crumb and dark flecks tumbling downward under real gravity.
  fx.sprites({
    name: 'charCrumbs',
    sprite: 'shard',
    at: 0.35,
    emit: 0.04,
    count: Math.max(4, Math.round((4 + 5 * ch) * n)),
    life: [0.46, 0.84],
    from: { shape: 'disc', r: 0.08 * s, at: [-0.04 * s, cutY] },
    dir: Math.PI * 0.82,
    spread: 0.85,
    speed: calm ? [0.6 * s, 1.3 * s] : [1.1 * s, 2.4 * s],
    drag: 1.4,
    gravity: 5.2 * s,
    size: [0.072 * ch * s, 0.135 * ch * s],
    aspect: [1.1, 1.65],
    rot: [0, 6.283],
    spin: calm ? [-2, 2] : [-7, 7],
    sizeOver: keys([0, 0.8], [0.1, 1], [0.76, 0.92], [1, 0]),
    alphaOver: solid ? 1 : keys([0, 1], [0.75, 0.92], [1, 0]),
    color: ['secondary', 'accent', 'primary'],
    glow: soft ? 0.22 : 0,
  });

  // 6. Hot metallic & ember snip sparks flicking upward-outward at the cut, arcing down under gravity; 0 for none.
  if (fx.p.snipSpark >= 1) {
    fx.sprites({
      name: 'snipSparks',
      sprite: 'spark',
      at: 0.34,
      emit: 0.06,
      count: Math.round(fx.p.snipSpark * n),
      life: [0.24, 0.54],
      from: { shape: 'point', at: [0, cutY] },
      dir: Math.PI * 0.58,
      spread: 2.35,
      speed: calm ? [1.2 * s, 2.4 * s] : [2.4 * s, 4.8 * s],
      drag: 3.4,
      gravity: 4.2 * s,
      size: [0.055 * k, 0.095 * k],
      aspect: [1.8, 3.2],
      rot: 'velocity',
      sizeOver: fall(0.32),
      alphaOver: solid ? 1 : fall(0.45),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.96 : 0,
    });
  }

  // 7. Delicate warm soot smoke wisps curling upward after the trim (buoyant negative gravity); 0 for none.
  if (fx.p.smokePuffs >= 1) {
    const puffScale = (solid ? 0.62 : 0.92) * s / Math.sqrt(chunk);
    fx.sprites({
      name: 'wickSmoke',
      sprite: 'puff',
      at: 0.36,
      emit: 0.3,
      count: Math.round(fx.p.smokePuffs * n),
      life: [0.46, 0.84],
      from: { shape: 'disc', r: 0.1 * s, at: [0, cutY + 0.14 * s] },
      dir: Math.PI * 0.5,
      spread: 0.65,
      speed: [0.4 * s, 1.05 * s],
      drag: 1.6,
      gravity: -1.35 * s,
      size: [0.16 * puffScale, 0.28 * puffScale],
      sizeOver: ramp(0.42, 1.28, ease.outCubic),
      rot: [0, 6.283],
      spin: calm ? [-0.3, 0.3] : [-0.9, 0.9],
      color: ['secondary', 'primary', 'accent'],
      alpha: solid ? 0.85 : 0.52,
      alphaOver: bump(0.28),
      glow: soft ? 0.18 : 0,
      wobble: calm ? undefined : { amp: 0.06, freq: 2.4 },
    });
  }

  // 8. Warm pulsing oil-lamp light jumping bright at the snip and settling steady.
  fx.light({
    name: 'lampLight',
    at: 0,
    dur: 1.68,
    pos: [0, cutY + 0.35 * s],
    color: 'accent',
    radius: 4.4 * s,
    intensity: (u) =>
      (calm ? 0.85 : 1.35)
      * Math.min(glow, 1.8)
      * keys([0, 0.35], [0.18, 0.55], [0.26, 1.35], [0.46, 0.88], [0.8, 0.8], [0.95, 0], [1, 0])(u),
  });

  if (!calm) fx.feel({ at: 0.35, shake: 0.05 });
  fx.sound('slash', { at: 0.34, pitch: 1.45, volume: 0.55 });
  fx.sound('sparkle', { at: 0.36, pitch: 1.15, volume: 0.45 });
  fx.sound('whoosh', { at: 0.38, pitch: 1.25, volume: 0.38 });
}

export default defineEffect({
  id: 'light.lamp-wick-trim-flicker',
  title: 'Oil Lamp Wick Trimming',
  category: 'light',
  use: 'Small tin shears close across the blackened tip of an oil-lamp cotton wick, dropping a charred crumb and sparks while the flame leaps upward and settles into a clean narrow point. Place it on a lantern or candle wick.',
  find: {
    en: [
      'oil lamp wick trimming',
      'wick trim',
      'wick shears',
      'lamp flicker',
      'flame jump',
      'candle trim',
      'lantern wick',
      'charred wick',
      'tin shears',
      'oil lamp',
    ],
    zh: ['剪灯芯', '油灯剪芯', '灯花修剪', '灯焰跳动', '烛剪', '油灯火焰'],
  },
  events: ['ui.confirm', 'charge.release', 'item.drop'],
  timing: 'once',
  duration: 1.8,
  extent: 2.3,
  extentMax: 3.9,
  elemental: true,
  source: 'lamp-wick-trim-flicker/wick-shears-snip-tip',
  params: {
    snipSpark: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Hot metallic and ember sparks flicked off the cotton wick at the moment the shears close; 0 for none.',
    },
    charSize: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Size of the blackened charred wick crust and the tumbling crumbs clipped off under gravity.',
    },
    flameJump: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'How high and bright the oil-lamp flame leaps upward at the snip before settling into a steady point.',
    },
    wickScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Size of the brass oil-lamp burner collar, braided cotton wick and tin trimming shears.',
    },
    shearsAngle: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'How wide the articulated tin wick-trimming shears open before snapping shut across the tip.',
    },
    flameWidth: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'Width of the warm teardrop oil-lamp flame before it steadies into its clean trimmed point.',
    },
    smokePuffs: {
      default: 8,
      min: 0,
      max: 22,
      about: 'Curling wisps of warm soot smoke rising from the freshly cut wick; 0 for none.',
    },
    haloGlow: {
      default: 1.15,
      min: 0.35,
      max: 2,
      about: 'Brightness of the lamplight halo, flame aura and metallic blade glint at the snip.',
    },
  },
  variants: {
    brassLantern: {
      about: 'Warm antique brass oil lamp with golden amber flame jump, bright snip sparks and gentle curling smoke.',
      colors: ['#ff9d2e', '#784824', '#ffe169', '#fffbe6'],
      params: { flameJump: 1.45, snipSpark: 28, haloGlow: 1.55 },
    },
    spiritBlue: {
      about: 'Clean blue-violet alcohol lamp flame snapping into a tall razor-sharp point with crisp silver shears.',
      colors: ['#48b8ff', '#2c3d8f', '#b8f2ff', '#ffffff'],
      params: { flameWidth: 0.7, flameJump: 1.6, smokePuffs: 2, snipSpark: 24 },
    },
    sootyTrim: {
      about: 'Heavy blackened char crumb clipped from a wide smoky wick, throwing thick curling soot puffs.',
      colors: ['#ff6a2b', '#523447', '#ffb74d', '#fff0d6'],
      params: { charSize: 1.75, flameWidth: 1.45, smokePuffs: 20, shearsAngle: 1.5 },
    },
    quietSnip: {
      about: 'Gentle, tidy trim on a small lamp with a modest flame settle and no flying sparks or smoke.',
      scale: 0.8,
      params: { wickScale: 0.85, flameJump: 0.65, snipSpark: 0, smokePuffs: 0 },
    },
  },
  build(fx) {
    buildWickTrim(fx, false);
  },
  reduced(fx) {
    buildWickTrim(fx, true);
  },
});
