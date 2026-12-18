import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { teaMugGlazed, teaWindowSheen } from '../../shapes/smoke-herbal-tea-steam-swirl.ts';

type Params =
  | 'curlTightness'
  | 'steamHeight'
  | 'glazeGlint'
  | 'ribbonWidth'
  | 'spiralSpread'
  | 'mugSize'
  | 'wispRate'
  | 'moteRate';

/** 2 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
const RELEASE = 0.55;
const ATTACK = 0.24;
/** Flat themes: solid opening length so standing loops never draw half faded in. */
const OPEN = 0.25;

function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const curl = fx.p.curlTightness;
  const steamH = fx.p.steamHeight;
  const glint = fx.p.glazeGlint;
  const ribW = fx.p.ribbonWidth;
  const spread = fx.p.spiralSpread;
  const M = fx.p.mugSize;

  // Per-play phase & handedness so each seed curls with its own natural draught.
  const hand = fx.rand.sign();
  const basePhase = fx.rand.angle();

  // Shared vertical layout: stoneware mug at the bottom, rising spiral steam climbing toward the ceiling.
  const mugHalfW = 0.94 * M;
  const mugHalfH = 0.61 * M;
  const mugY = -0.68 * M;
  // Mouth center of teaMugGlazed sits at q = (-0.14, +0.50) * mugHalfH.
  const mouthX = -0.14 * mugHalfH;
  const mouthY = mugY + 0.50 * mugHalfH;

  const growOpen = (u: number): number => 0.25 + 0.75 * ease.outBack(u);

  // Clean close envelopes: steam & light clear out first, then the mug shrinks smoothly away.
  // Flat ribbons cut alpha to 0 right after width hits 0 so zero empty vertices remain at end of release.
  const mugClose = flat
    ? { size: keys([0, 1], [0.22, 1.03], [0.62, 0]) }
    : { size: keys([0, 1], [0.68, 0.92]), alpha: keys([0, 1], [0.68, 0]) };
  const beamClose = flat
    ? { size: keys([0, 1], [0.34, 0]), p: { width: keys([0, 1], [0.32, 0]) } }
    : { size: keys([0, 1], [0.56, 0.96]), alpha: keys([0, 1], [0.54, 0]) };
  const ribbonClose = flat
    ? { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 1], [0.33, 0]) }
    : { size: keys([0, 1], [0.50, 0]), alpha: keys([0, 1], [0.50, 0]) };

  // ---- 1. windowLight: warm slanting window light catching the curling steam column and mug.
  const beamHalfW = 1.15 * M + spread * 0.75;
  const beamHalfH = Math.max(1.05, steamH * 0.62);
  const beamPos: Vec2 = [mouthX, mouthY + steamH * 0.42];
  const beamP = {
    width: 0.36 + 0.16 * glint,
    glint,
    sway: (u: number): number => (calm ? 0 : Math.sin(u * TAU) * 0.45),
    bloom: soft ? 0.62 : 0,
  };
  fx.shape(teaWindowSheen, {
    name: 'windowLight',
    at: flat ? OPEN : 0,
    pos: beamPos,
    size: [beamHalfW, beamHalfH],
    color: 'accent',
    color2: 'core',
    alpha: flat ? 1 : 0.72,
    glow: soft ? 0.78 : 0,
    p: beamP,
    close: beamClose,
  });

  fx.light({
    name: 'windowLight',
    pos: [mouthX, mouthY + steamH * 0.35],
    color: 'accent',
    radius: 2.2 + steamH * 0.35,
    intensity: (u) => (0.52 + 0.22 * Math.sin(u * TAU)) * Math.min(1.3, 0.7 + 0.3 * glint),
    close: { alpha: keys([0, 1], [0.54, 0]) },
  });

  // ---- 2. mug: glazed ceramic mug of lemon balm tea with ear handle and glossy window glaze glint.
  if (flat) {
    fx.shape(teaMugGlazed, {
      name: 'mug',
      loop: false,
      dur: OPEN,
      pos: [0, mugY],
      size: [(u) => mugHalfW * growOpen(u), (u) => mugHalfH * growOpen(u)],
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      glow: 0,
      p: { glint, shimmer: 0, bloom: 0 },
      close: mugClose,
    });
  }
  fx.shape(teaMugGlazed, {
    name: 'mug',
    at: flat ? OPEN : 0,
    pos: [0, mugY],
    size: [mugHalfW, mugHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    alpha: 1,
    glow: soft ? 0.25 : 0,
    p: {
      glint,
      shimmer: (u) => (calm ? 0 : u * TAU),
      bloom: soft ? 0.42 : 0,
    },
    close: mugClose,
  });

  // ---- 3. steamRibbons: thin curling steam ribbons climbing from the mug mouth and tightening toward the ceiling.
  // Phase uses `- u * TAU` (exact integer -1 turn per PERIOD), so u = 0 and u = 1 match identically for any curlTightness!
  const makeSpiral = (
    phaseOff: number,
    heightMul: number,
    ampMul: number,
    widthMul: number,
    color: readonly ['core' | 'primary' | 'secondary' | 'accent', 'core' | 'primary' | 'secondary' | 'accent', 'core' | 'primary' | 'secondary' | 'accent'],
    alphaSoft: number,
  ): void => {
    const baseW = (pixel ? 0.105 : flat ? 0.095 : 0.09) * ribW * widthMul * (0.78 + 0.22 * M);
    fx.ribbon({
      name: 'steamRibbons',
      at: flat ? OPEN : 0,
      segments: 56,
      path: (s, u) => {
        const y = mouthY + s * steamH * heightMul;
        // Curl tightens as s increases: angular frequency ramps up (1 + 0.65 * s) while spiral envelope narrows gently near top.
        const climb = calm ? 0.22 * Math.sin(u * TAU) : -u * TAU;
        const theta = hand * (s * curl * (1 + 0.65 * s) * TAU + climb) + basePhase + phaseOff;
        const looseMouth = Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.85);
        const tighten = 1 - 0.38 * s * s;
        const r = spread * ampMul * looseMouth * tighten;
        // Subtle gentle window-draught drift as the ribbon climbs.
        const draught = hand * 0.14 * spread * (s * s);
        return [mouthX + Math.sin(theta) * r + draught, y];
      },
      width: baseW,
      taper: (s) => (Math.sin(s * Math.PI) ** 0.78) * (1 - 0.24 * s),
      color,
      alpha: flat ? 1 : alphaSoft,
      glow: soft ? 0.78 : 0,
      close: ribbonClose,
    });
  };

  // Three staggered climbing ribbons: main sunlit curl, companion warm curl, and subtle deeper inner thread.
  makeSpiral(0, 1.0, 1.0, 1.05, ['core', 'primary', 'accent'], 0.90);
  makeSpiral(TAU / 3, 0.88, 0.78, 0.85, ['secondary', 'primary', 'core'], 0.76);
  if (!calm) {
    makeSpiral((2 * TAU) / 3, 0.76, 0.56, 0.72, ['accent', 'core', 'primary'], 0.72);
  }

  // ---- 4. steamWisps: soft buoyant vapour puffs lifting off the lemon-balm tea under real negative gravity.
  // Max life 1.0 s divides PERIOD 2 s evenly (2x), so the stream repeats seamlessly.
  if (fx.p.wispRate >= 1) {
    const wRate = fx.p.wispRate * fx.intensity * (calm ? 0.5 : 1) * (flat ? 0.75 : 1);
    const wScale = (0.72 + 0.28 * ribW) * (pixel ? 0.48 : flat ? 0.60 : 1);
    fx.sprites({
      name: 'steamWisps',
      sprite: 'puff',
      rate: wRate,
      life: [0.55, 1.0],
      from: { shape: 'line', from: [mouthX - 0.22 * M, mouthY + 0.16 * M], to: [mouthX + 0.22 * M, mouthY + 0.16 * M] },
      dir: Math.PI / 2,
      spread: 0.7,
      speed: [0.52, 1.15 * Math.min(1.32, steamH / 1.6)],
      drag: 1.5,
      gravity: -1.45,
      wobble: calm ? undefined : { amp: 0.22 * (0.6 + 0.4 * curl / 1.6), freq: 2.8 },
      size: [0.105 * wScale, 0.175 * wScale],
      sizeOver: flat ? keys([0, 0.28], [0.22, 1], [0.68, 0.5], [0.69, 0]) : keys([0, 0.35], [0.3, 1], [0.75, 0.85], [1, 0]),
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.62,
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.42),
      glow: soft ? 0.48 : 0,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
  }

  // ---- 5. glints: tiny warm window-light sparkles catching the glazed mug lip and steam crests.
  // Max life 0.5 s divides PERIOD 2 s evenly (4x).
  const gRate = Math.max(2, Math.round(5.5 * glint * fx.intensity * (calm ? 0.5 : 1)));
  const gScale = (0.68 + 0.32 * glint) * (pixel ? 0.72 : 1);
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: gRate,
    life: [0.25, 0.5],
    from: { shape: 'box', w: Math.max(0.55, spread * 1.6), h: Math.max(0.5, steamH * 0.55), at: [mouthX, mouthY + steamH * 0.28] },
    dir: Math.PI / 2,
    spread: 1.6,
    speed: [0.12, 0.42],
    drag: 2.2,
    gravity: -0.65,
    size: [0.085 * gScale, 0.145 * gScale],
    sizeOver: flat ? keys([0, 0.28], [0.28, 1], [0.70, 0.5], [0.71, 0]) : bump(0.34),
    rot: pixel ? 0 : [0, 1.5],
    spin: calm || pixel ? 0 : [-2.2, 2.2],
    color: ['core', 'accent'],
    alphaOver: flat ? fade(0, 0) : fade(0.1, 0.35),
    glow: soft ? 0.94 : 0,
    close: { size: keys([0, 1], [0.34, 0]) },
  });

  // ---- 6. airMotes: warm sunlit dust motes drifting downward through the window light under real gravity.
  // Max life 1.0 s divides PERIOD 2 s evenly (2x).
  if (fx.p.moteRate >= 1) {
    const mRate = fx.p.moteRate * fx.intensity * (calm ? 0.5 : 1);
    fx.sprites({
      name: 'airMotes',
      sprite: 'mote',
      rate: mRate,
      life: [0.5, 1.0],
      from: { shape: 'box', w: Math.max(1.2, 1.45 * M + spread), h: Math.max(1.0, steamH * 0.8), at: [mouthX, mouthY + steamH * 0.42] },
      dir: -Math.PI / 2 + 0.3,
      spread: 1.4,
      speed: [0.12, 0.42],
      drag: 1.4,
      gravity: 1.25,
      wobble: calm ? undefined : { amp: 0.14, freq: 2.4 },
      size: [0.055, 0.088],
      sizeOver: flat ? keys([0, 0.3], [0.22, 1], [0.70, 0.5], [0.71, 0]) : keys([0, 0.3], [0.22, 1], [0.68, 0.85], [1, 0]),
      color: ['accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.12, 0.38),
      glow: soft ? 0.78 : 0,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
  }

  // ---- Sound & gentle feel.
  fx.sound('whoosh', { at: 0, pitch: 1.48, volume: 0.26 });
  fx.sound('heal', { loop: true, pitch: 1.18, volume: 0.22 });
  fx.sound('sparkle', { when: 'stop', pitch: 1.24, volume: 0.32 });

  if (!calm) {
    fx.feel({ at: 0, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'smoke.herbal-tea-steam-swirl',
  title: 'Herbal Tea Steam Swirl',
  category: 'smoke',
  kind: 'vapour',
  objects: ['mug'],
  use: 'Thin ribbons of warm steam rise from a glazed ceramic mug of lemon balm tea, curling tighter as they climb through a shaft of window light.',
  find: {
    en: ['tea steam', 'herbal tea', 'mug steam', 'lemon balm', 'steam swirl', 'rising steam', 'coffee cup', 'cosy', 'spiral vapour', 'warm cup'],
    zh: ['茶烟', '热茶蒸汽', '花草茶', '马克杯', '袅袅热气', '螺旋蒸汽', '柠檬香蜂草', '窗光'],
  },
  events: ['ambient.dust', 'heal', 'buff.regen'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 1.85,
  center: [0, 0.25],
  // At max steamHeight 2.55, mugSize 1.38, spiralSpread 0.72, glazeGlint 1.9.
  extentMax: 2.95,
  elemental: true,
  source: 'herbal-tea-steam-swirl/lemon-balm-mug-rising-curl',
  params: {
    curlTightness: { default: 1.6, min: 0.6, max: 3.0, about: 'How tightly the rising steam ribbons wind into a spiral as they climb toward the ceiling.' },
    steamHeight: { default: 1.75, min: 0.9, max: 2.55, about: 'How high the curling steam ribbons climb above the mouth of the mug, in units.' },
    glazeGlint: { default: 1, min: 0.25, max: 1.9, about: 'Brightness and size of the warm window-light glint on the glazed mug and steam sparkles.' },
    ribbonWidth: { default: 1, min: 0.5, max: 1.85, about: 'Thickness of the rising spiral steam ribbons.' },
    spiralSpread: { default: 0.38, min: 0.14, max: 0.72, about: 'Horizontal width of the loose steam spiral above the mug mouth, in units.' },
    mugSize: { default: 1, min: 0.68, max: 1.38, about: 'Scale of the glazed stoneware tea mug.' },
    wispRate: { default: 8, min: 0, max: 20, about: 'Buoyant puffs of soft steam lifting off the tea surface per second; 0 for none.' },
    moteRate: { default: 6, min: 0, max: 18, about: 'Sunlit window dust motes drifting downward around the mug per second; 0 for none.' },
  },
  variants: {
    lemonBalm: {
      about: 'Warm herbal lemon-balm tea in a honey-cream ceramic mug with sunlit citrus-green accents and gentle curls.',
      colors: ['#e8d59e', '#7a6338', '#c8f078', '#fffef0'],
      params: { curlTightness: 1.8, steamHeight: 1.95, glazeGlint: 1.35, wispRate: 10 },
    },
    hibiscusSteep: {
      about: 'Deep ruby-rose tea steaming in tall, tightly wound crimson-and-pearl spirals with lush vapour wisps.',
      colors: ['#e66c8a', '#6e2038', '#ffb8cf', '#fff5f8'],
      params: { curlTightness: 2.7, steamHeight: 2.35, ribbonWidth: 1.4, wispRate: 16, moteRate: 12 },
    },
    quietStudy: {
      about: 'A compact stoneware cup with a single soft, low curl of steam and no window light beam or dust motes.',
      params: { mugSize: 0.82, steamHeight: 1.15, curlTightness: 1.0, glazeGlint: 0.55, wispRate: 3, moteRate: 0 },
      parts: { windowLight: { off: true } },
      speed: 0.75,
    },
    mintBreeze: {
      about: 'Cool celadon ceramic glaze throwing bright specular glints and wide, breezy seafoam steam spirals.',
      colors: ['#7ad9c0', '#2b6e66', '#d4ff88', '#f5fffe'],
      params: { spiralSpread: 0.64, glazeGlint: 1.75, curlTightness: 2.2, ribbonWidth: 1.25 },
      wind: 1.2,
    },
    growingSteamCore: {
      about: 'A pale core of steam swells as blue-white ribbons spiral upward around it.',
      colors: ['#adcede', '#668ba6', '#88b4ca', '#f2fcff'],
      params: { curlTightness: 1.18, steamHeight: 1.22, ribbonWidth: 1.55, spiralSpread: 0.4, mugSize: 0.72, wispRate: 20, moteRate: 0 },
      parts: {
        mug: { off: true }, windowLight: { off: true }, glints: { off: true },
        steamWisps: { size: 2.65 },
      },
      density: 1.65,
      scale: 1.55,
      speed: 0.85,
      glow: 0.16,
    },
    coldBreeze: {
      about: 'Pale blue-white steam rises in soft wisps and drifts sideways in a cold breeze.',
      colors: ['#bbd5e6', '#7797b5', '#94b8d6', '#f2fbff'],
      params: { curlTightness: 0.85, steamHeight: 2.25, ribbonWidth: 1.5, mugSize: 0.7, wispRate: 20, moteRate: 0 },
      parts: {
        mug: { off: true }, windowLight: { off: true }, glints: { off: true },
        steamRibbons: { off: true }, steamWisps: { size: 1.75 },
      },
      wind: 2.4,
      density: 1.9,
      scale: 1.45,
      speed: 0.82,
      glow: 0.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
