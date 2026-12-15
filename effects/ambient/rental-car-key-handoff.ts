import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { stripedCounter, deskKeyfob } from '../../shapes/ambient-rental-car-key-handoff.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'stripeWidth'
  | 'glowStrength'
  | 'counterWidth'
  | 'counterHeight'
  | 'stripeSlant'
  | 'breathDepth'
  | 'fobScale'
  | 'motes';

const UP = Math.PI / 2;
// Two seconds: exact whole frames in stepped themes (30 at 15 fps toon, 24 at 12 fps pixel) so the loop never stutters.
const PERIOD = 2;
const OPEN = 0.30;
const RELEASE = 0.55;
const ROOM = 1.22;

/** Closing size multiplier for the counter: subtle swell then crisp shrink to zero before release ends. */
function closeIn(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(clamp01((e - 0.12) / 0.70)));
}

/** Faster close for top-ledge accessories (keyfob, under-lip strip) so they fold away before the counter shrinks. */
function closeTop(e: number): number {
  return 1 - ease.in(clamp01(e / 0.34));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const stripeW = fx.p.stripeWidth;
  const glowStr = fx.p.glowStrength;
  const cw = fx.p.counterWidth;
  const ch = fx.p.counterHeight;
  const slant = fx.p.stripeSlant;
  const breathDepth = fx.p.breathDepth * (calm ? 0.25 : 1);
  const fobR = fx.p.fobScale;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const shut = flat ? (e: number): number => (closeIn(e) < 0.24 ? 0 : closeIn(e)) : closeIn;
  const shutTop = flat ? (e: number): number => (closeTop(e) < 0.24 ? 0 : closeTop(e)) : closeTop;
  const shutTopAlpha = (e: number): number => (shutTop(e) > 0.005 ? 1 : 0);
  const shrinkMotes = { size: keys([0, 1], [0.35, 0]) };
  const breathe = pulse(1);

  // Pad counter quad by 1.32 so outer warm glow never clips at the quad border.
  const quadW = cw * 1.32 * k;
  const quadH = ch * 1.32 * k;
  const lipY = quadH * 0.365;
  const topY = quadH * 0.62;
  const fobPos: Vec2 = [cw * 0.34 * k, topY + fobR * 0.24 * k];

  // ---- 1. Diagonal-striped travel service counter fascia (`counter`).
  const counterParams = {
    stripe: stripeW,
    slant,
    glow: glowStr,
    breath: breathDepth,
    solid: flat ? 1 : 0,
  };
  fx.shape(stripedCounter, {
    name: 'counter',
    loop: false,
    dur: OPEN,
    size: [(u) => quadW * (0.3 + 0.7 * ease.outBack(u)), (u) => quadH * (0.3 + 0.7 * ease.outBack(u))],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.58,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...counterParams, live: 0 },
  });
  fx.shape(stripedCounter, {
    name: 'counter',
    at: OPEN,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.58,
    alpha: 1,
    p: { ...counterParams, live: 1 },
    close: { size: shut },
  });

  // ---- 2. Breathing warm light strip & soft spill tucked directly beneath the counter overhang (`underGlow`).
  const stripHalfW = quadW * 0.66;
  const stripW = Math.max((0.048 + 0.032 * glowStr) * k * (flat ? Math.max(1.15, chunk * 0.8) : 1), pix ? 0.10 : 0);
  if (soft) {
    fx.shape(glow, {
      name: 'underGlow',
      loop: false,
      dur: OPEN,
      pos: [0, lipY - quadH * 0.08],
      size: [(u) => quadW * 0.96 * (0.4 + 0.6 * ease.out(u)), (u) => quadH * (0.45 + 0.25 * glowStr) * ease.out(u)],
      color: 'accent',
      color2: 'primary',
      glow: 0.9,
      alpha: (u) => (u < 1 ? (0.28 + 0.18 * glowStr) * ease.out(u) : 0),
      p: { power: 1.65 },
    });
    fx.shape(glow, {
      name: 'underGlow',
      at: OPEN,
      pos: [0, lipY - quadH * 0.08],
      size: [quadW * 0.96, quadH * (0.45 + 0.28 * glowStr)],
      color: 'accent',
      color2: 'primary',
      glow: 0.9,
      alpha: (u) => (0.14 + 0.14 * glowStr) + (0.28 + 0.22 * glowStr) * breathDepth * breathe(u),
      p: { power: 1.65 },
      close: { size: closeTop, alpha: fall(0.05) },
    });
  }
  fx.ribbon({
    name: 'underGlow',
    loop: false,
    dur: OPEN,
    path: (s, u) => {
      const grow = 0.3 + 0.7 * ease.outBack(u);
      return [(-stripHalfW + 2 * stripHalfW * s) * grow, lipY * grow];
    },
    width: (u) => (u < 1 ? stripW * 0.55 * (0.3 + 0.7 * ease.out(u)) : 0),
    taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: (u) => (u < 1 ? 1 : 0),
    glow: 0.95,
    segments: 14,
  });
  fx.ribbon({
    name: 'underGlow',
    at: OPEN,
    path: (s) => [-stripHalfW + 2 * stripHalfW * s, lipY],
    width: (u) => stripW * (0.55 + 0.65 * breathDepth * breathe(u)),
    taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: 1,
    glow: 0.95,
    segments: 14,
    close: { size: shutTop, alpha: shutTopAlpha },
  });

  // ---- 3. Resting rental key fob with double-blinking indicator LED on the counter ledge (`keyfob`).
  const fobQuad = fobR * 1.35 * k;
  fx.shape(deskKeyfob, {
    name: 'keyfob',
    loop: false,
    at: OPEN * 0.45,
    dur: OPEN * 0.55,
    pos: fobPos,
    size: (u) => fobQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.72,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { glow: glowStr, live: 0, solid: flat ? 1 : 0 },
  });
  fx.shape(deskKeyfob, {
    name: 'keyfob',
    at: OPEN,
    pos: fobPos,
    size: fobQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.72,
    alpha: 1,
    p: { glow: glowStr, live: 1, solid: flat ? 1 : 0 },
    close: { size: shutTop },
  });

  // ---- 4. Radio confirm ring pulsing cleanly out from the blinking key fob once per period (`signal`).
  const sigPeak = (fobR * 1.75 + 0.25 * glowStr) * k;
  const sigPos: Vec2 = [fobPos[0] - fobQuad * 0.16, fobPos[1]];
  if (flat) {
    fx.shape(solidRing, {
      name: 'signal',
      at: OPEN,
      pos: sigPos,
      size: sigPeak,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.24 + 0.70 * ease.out(clamp01((u - 0.28) / 0.48)),
        width: keys([0, 0], [0.28, 0], [0.34, 0.085 * chunk], [0.76, 0]),
      },
      close: { size: shutTop },
    });
  } else {
    fx.shape(ring, {
      name: 'signal',
      at: OPEN,
      pos: sigPos,
      size: sigPeak * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0], [0.28, 0], [0.38, 0.82], [0.78, 0]),
      p: {
        radius: (u) => (0.24 + 0.70 * ease.out(clamp01((u - 0.28) / 0.48))) / ROOM,
        width: ramp(0.10 / ROOM, 0.025 / ROOM),
        bloom: 0.85,
      },
      close: { size: closeTop, alpha: fall(0.08) },
    });
  }

  // ---- 5. Warm doorway dust motes drifting upward through the counter glow (max life 1.0 divides PERIOD = 2).
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.55, 1.0],
      from: { shape: 'box', w: stripHalfW * 1.8, h: quadH * 0.85, at: [0, 0] },
      dir: UP,
      spread: 0.85,
      speed: [0.18, 0.52],
      gravity: -0.95,
      drag: 1.7,
      size: [0.055, 0.095],
      sizeOver: pix
        ? keys([0, 0.35], [0.18, 1], [0.74, 0.72], [1, 0])
        : keys([0, 0.25], [0.18, 1], [0.76, 0.7], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      wobble: calm ? undefined : { amp: 0.1, freq: 1.2 },
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
      close: shrinkMotes,
    });
  }

  // ---- 6. Overhead tube specular glints drifting gently down across the polished desk & key ring (real downward gravity).
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    rate: (4 + 3.5 * glowStr) * fx.intensity,
    life: [0.5, 1.0],
    from: { shape: 'line', from: [-stripHalfW * 0.85, topY + 0.1], to: [stripHalfW * 0.85, topY + 0.1] },
    dir: -UP,
    spread: 0.65,
    speed: [0.25, 0.72],
    gravity: 1.15,
    drag: 2.0,
    size: [0.05, 0.08],
    aspect: [1.8, 2.8],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.28),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: 1,
    close: shrinkMotes,
  });

  // Gentle closing glint on stop(), finishing cleanly before RELEASE ends.
  fx.sprites({
    name: 'sparks',
    when: 'stop',
    sprite: 'spark',
    count: (5 + 2.5 * glowStr) * fx.intensity,
    emit: 0.12,
    life: [0.16, 0.24],
    from: { shape: 'line', from: [-stripHalfW * 0.6, lipY], to: [stripHalfW * 0.6, lipY] },
    dir: UP,
    spread: 0.8,
    speed: [0.8, 1.6],
    gravity: -0.9,
    drag: 2.2,
    size: [0.05, 0.08],
    aspect: [1.8, 2.8],
    sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 7. Breathing under-desk ambient light (`light`).
  fx.light({
    name: 'light',
    loop: false,
    dur: OPEN,
    pos: [0, lipY],
    color: 'primary',
    intensity: (u) => (0.5 + 0.45 * glowStr) * ease.out(u),
    radius: cw * 2.2 + 1,
  });
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, lipY],
    color: 'primary',
    intensity: (u) => (0.45 + 0.45 * glowStr) * (0.65 + 0.45 * breathDepth * breathe(u)),
    radius: cw * 2.2 + 1,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  fx.feel({ at: 0.05, zoom: 0.015 });
  fx.sound('charge', { loop: true, volume: 0.22, pitch: 0.85 });
  fx.sound('pop', { when: 'stop', volume: 0.34, pitch: 1.1 });
}

export default defineEffect({
  id: 'ambient.rental-car-key-handoff',
  title: 'Rental Car Key Handoff',
  category: 'ambient',
  source: 'rental-car-key-handoff/counter-stripe-glow-under-desk',
  use: 'A diagonal-striped travel service counter breathes softly with a warm under-lip light band while a resting key fob double-blinks its indicator on the ledge until stopped. Play it on a desk or lobby counter.',
  find: {
    en: [
      'rental counter',
      'key handoff',
      'striped counter',
      'service desk',
      'under desk glow',
      'key fob blink',
      'travel desk',
      'diagonal stripes',
      'lobby counter',
    ],
    zh: ['租车柜台', '钥匙交接', '斜纹柜台', '台底微光', '车钥匙闪烁', '服务台'],
  },
  events: ['ambient.dust', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.6,
  center: [0, 0.25],
  // At max params (counterWidth 2.5, counterHeight 1.4, fobScale 0.72, glowStrength 1.5), the 1.32x padded counter
  // reaches 3.3 horizontally and the fob + radio signal ring reach ~3.1 above origin.
  extentMax: 4.1,
  elemental: true,
  params: {
    stripeWidth: {
      default: 0.22,
      min: 0.1,
      max: 0.45,
      about: 'Width of each diagonal stripe running along the front of the service counter.',
    },
    glowStrength: {
      default: 0.85,
      min: 0.2,
      max: 1.5,
      about: 'Brightness and downward spill of the warm light band tucked beneath the counter edge.',
    },
    counterWidth: {
      default: 1.75,
      min: 1.0,
      max: 2.5,
      about: 'Half-width of the striped service counter in units.',
    },
    counterHeight: {
      default: 0.92,
      min: 0.55,
      max: 1.4,
      about: 'Half-height of the striped service counter fascia in units.',
    },
    stripeSlant: {
      default: 0.55,
      min: -0.9,
      max: 0.9,
      about: 'Diagonal slant of the counter stripes; negative slants left, 0 draws vertical stripes.',
    },
    breathDepth: {
      default: 0.8,
      min: 0.15,
      max: 1.5,
      about: 'How deeply the under-counter glow band and light wash breathe each 2 s cycle.',
    },
    fobScale: {
      default: 0.54,
      min: 0.32,
      max: 0.8,
      about: 'Size of the blinking rental key fob resting atop the counter ledge, in units.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Warm doorway dust motes drifting across the counter glow per second; 0 for none.',
    },
  },
  variants: {
    airportYellow: {
      about: 'Classic yellow-and-slate rental counter with broad stripes, warm amber under-glow and active doorway motes.',
      colors: ['#f5c83b', '#4d5460', '#ffe999'],
      params: { stripeWidth: 0.26, glowStrength: 1.15, motes: 18 },
    },
    lateShift: {
      about: 'A quiet midnight teal-and-violet travel desk: slower breathing rhythm, deep pulse, fine stripes and wide counter.',
      colors: ['#4be8d8', '#2a2452', '#ff75c3'],
      speed: 0.72,
      params: { counterWidth: 2.2, stripeWidth: 0.14, breathDepth: 1.35, glowStrength: 1.2 },
    },
    expressDesk: {
      about: 'A brisk coral-red quick-pickup counter with reversed stripe slant, larger blinking key fob and no floating motes.',
      colors: ['#ff6347', '#3d2c36', '#ffd266'],
      speed: 1.3,
      params: { stripeSlant: -0.65, fobScale: 0.62, motes: 0, glowStrength: 1.0 },
    },
    counterOnly: {
      about: 'An emerald-lime striped service counter and breathing under-lip glow with the key fob and signal switched off.',
      colors: ['#5cf28c', '#26423d', '#d8ff6e'],
      params: { stripeWidth: 0.3, glowStrength: 1.3, counterWidth: 2.0 },
      parts: { keyfob: { off: true }, signal: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
