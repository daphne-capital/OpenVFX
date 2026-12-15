import { clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { bellhopCart, marbleThreshold } from '../../shapes/ambient-bellhop-brass-cart.ts';

type Params =
  | 'bumpHeight'
  | 'dustPuff'
  | 'cartSize'
  | 'rollSpan'
  | 'stepWidth'
  | 'knockSparks'
  | 'sheen'
  | 'settleBounce';

const DURATION = 1.25;
const ROOM = 1.32;
// Normalized time of the front-wheel metallic knock against the marble lip, and the softer rear-wheel settle hop.
const U_KNOCK = 0.3;
const U_SETTLE = 0.54;

/** Shared builder for full and reduced-motion versions (`calm` rolls gently with muted hop and tilt). */
function make(fx: Fx<Params>, calm: boolean): void {
  const bump = fx.p.bumpHeight;
  const dustN = fx.p.dustPuff;
  const cartSz = fx.p.cartSize;
  const span = fx.p.rollSpan;
  const stepW = fx.p.stepWidth;
  const sparkN = fx.p.knockSparks;
  const sheenAmt = fx.p.sheen;
  const settle = fx.p.settleBounce;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  // Subtle per-seed horizontal offset so different seeds feel organic while staying nicely framed.
  const seedNudge = (fx.rand.next() - 0.5) * 0.12;
  const lipX = seedNudge;
  const floorY = -cartSz * 0.52;
  const knockSec = U_KNOCK * DURATION;
  const settleSec = U_SETTLE * DURATION;

  // Cart horizontal roll across the marble doorstep onto the carpet beyond.
  const cartX = (u: number): number => {
    if (calm) return lipX + lerp(-span * 0.18, span * 0.22, ease.smooth(u));
    return lipX + lerp(-span * 0.52, span * 0.52, ease.inOut(clamp01(u / 0.88)));
  };

  // Vertical motion: rolls flat on marble, front wheels lift crisply over the lip at U_KNOCK, secondary hop at U_SETTLE,
  // then settles onto the slightly raised carpet beyond with cushioned spring bounce.
  const cartLift = (u: number): number => {
    const baseStep = smoothStep(0.32, 0.56, u) * Math.min(0.14, bump * 0.32);
    if (calm) return baseStep + bump * 0.25 * Math.sin(clamp01((u - 0.24) / 0.32) * Math.PI);
    const frontHop = u >= U_KNOCK && u <= U_KNOCK + 0.24
      ? bump * Math.sin(((u - U_KNOCK) / 0.24) * Math.PI) ** 0.8
      : 0;
    const rearHop = u >= U_SETTLE && u <= U_SETTLE + 0.18
      ? bump * 0.34 * settle * Math.sin(((u - U_SETTLE) / 0.18) * Math.PI)
      : 0;
    const settleDip = u > U_SETTLE + 0.14 && u < 0.82
      ? -0.04 * settle * Math.sin(((u - U_SETTLE - 0.14) / 0.16) * Math.PI) * Math.max(0, 1 - (u - U_SETTLE - 0.14) / 0.22)
      : 0;
    return baseStep + frontHop + rearHop + settleDip;
  };

  // Pitch tilt: nose pitches up when front wheels lift over the marble lip, dips gently forward as rear wheels follow.
  const cartTilt = (u: number): number => {
    if (calm) return 0;
    const noseUp = u >= U_KNOCK && u <= U_KNOCK + 0.24
      ? Math.min(0.34, bump * 0.45) * Math.sin(((u - U_KNOCK) / 0.24) * Math.PI)
      : 0;
    const noseDown = u >= U_SETTLE && u <= U_SETTLE + 0.2
      ? -Math.min(0.18, bump * 0.22 * settle) * Math.sin(((u - U_SETTLE) / 0.2) * Math.PI)
      : 0;
    return noseUp + noseDown;
  };

  // Clean envelopes: cart and threshold grow and retract together before DURATION so no miniature scrap lingers.
  const mainLife = flat
    ? keys([0, 0.42], [0.09, 1], [0.78, 1], [0.87, 0])
    : keys([0, 0.3], [0.09, 1], [0.76, 1], [0.9, 0]);
  const mainAlpha = flat
    ? (u: number): number => (u < 0.87 ? 1 : 0)
    : keys([0, 0], [0.07, 1], [0.78, 1], [0.9, 0]);
  const knockFlash = (u: number): number => Math.max(0, 1 - Math.abs(u - U_KNOCK) / 0.12);

  // Keep wheels planted on the floor as the cart grows in and shrinks out, lifting only on the threshold bump.
  const cartPos = (u: number): Vec2 => [cartX(u), floorY + cartSz * 0.56 * mainLife(u) + cartLift(u)];

  // Balanced theme-role painting: primary (brass birdcage rails & hubs), secondary (marble threshold & wheel tires),
  // accent (plush upholstered deck, carpet lip, knock ring & hotel dust), core (specular brass glint & spark heads).
  const own = (part: string): boolean => fx.recoloured(part, true);
  const trailColors: readonly Role[] = own('sheenTrail')
    ? ['secondary', 'primary', 'primary']
    : ['secondary', 'primary', 'core'];
  const dustColors: readonly Role[] = own('dustPuff')
    ? ['primary', 'secondary']
    : onDark
      ? ['accent', 'secondary', 'primary']
      : ['accent', 'secondary', 'secondary'];
  const sparkColors: readonly Role[] = own('knockSparks')
    ? ['primary', 'secondary']
    : onDark
      ? ['core', 'primary', 'accent']
      : ['primary', 'accent', 'secondary'];

  // ---- 1. Beveled marble doorstep threshold transitioning to raised carpet strip at x = lipX.
  fx.shape(marbleThreshold, {
    name: 'threshold',
    dur: DURATION,
    pos: [lipX, floorY - 0.08],
    size: [(u) => stepW * 0.76 * mainLife(u), (u) => Math.max(0.32, cartSz * 0.32) * mainLife(u)],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.24 : 0,
    alpha: mainAlpha,
    p: { w: 0.78, h: 0.16, lip: 0.075, flash: knockFlash },
  });

  // ---- 2. Trailing brass sheen arc following the rear brass arch as the cart rolls & hops over the marble lip.
  const trailW = Math.max(0.1, cartSz * (0.1 + 0.08 * sheenAmt)) * (pix ? 1.25 : flat ? 1.12 : 1.05);
  fx.ribbon({
    name: 'sheenTrail',
    dur: DURATION,
    path: (s, u) => {
      const sampleU = clamp01(u - (1 - s) * 0.26);
      const p = cartPos(sampleU);
      return [p[0] - cartSz * 0.32, p[1] + cartSz * 0.16];
    },
    head: keys([0, 0.05], [0.16, 1], [0.82, 1], [0.88, 1]),
    tail: keys([0, 0], [0.64, 0], [0.86, 0.85]),
    width: (u) => trailW * mainLife(u),
    taper: (q) => Math.sin(Math.PI * q) ** 0.55 * (0.28 + 0.72 * q),
    color: trailColors,
    alpha: flat ? mainAlpha : (u) => mainAlpha(u) * Math.min(0.9, 0.48 + 0.25 * sheenAmt),
    glow: soft ? 0.88 : 0.1,
    segments: 28,
  });

  // ---- 3. Iconic grand-hotel brass birdcage luggage cart rolling & bumping over the marble lip.
  if (soft) {
    fx.shape(glow, {
      name: 'brassCart',
      dur: DURATION,
      pos: cartPos,
      size: (u) => cartSz * (1.05 + 0.18 * sheenAmt) * mainLife(u),
      color: 'primary',
      color2: 'accent',
      glow: 1,
      alpha: (u) => mainAlpha(u) * Math.min(0.32, 0.14 + 0.09 * sheenAmt + 0.1 * knockFlash(u)),
      p: { power: 2.0 },
    });
  }
  fx.shape(bellhopCart, {
    name: 'brassCart',
    dur: DURATION,
    pos: cartPos,
    size: (u) => cartSz * (pix ? 1.14 : 1.04) * mainLife(u),
    rot: cartTilt,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    // Keep moderate glow on soft themes so the brass arch, plush deck and caster wheels read crisply without blowing out.
    glow: soft ? 0.32 : 0,
    alpha: mainAlpha,
    p: {
      roll: calm ? 0 : (u) => -u * span * 5.2,
      sheen: (u) => clamp01(u * (0.8 + 0.35 * sheenAmt)),
      bounce: knockFlash,
    },
  });

  // ---- 4. Crisp metallic knock impact ring firing right at the marble doorstep lip when the front wheels strike.
  const ringDur = 0.36;
  const ringSize = (0.45 + 0.36 * cartSz + 0.38 * bump);
  if (flat) {
    const peakW = Math.max(0.145 * chunk, pix ? 0.24 / ringSize : 0.155);
    const cutW = pix ? 0.15 / ringSize : 0.095;
    fx.shape(solidRing, {
      name: 'knockRing',
      at: knockSec,
      dur: ringDur,
      space: 'ground',
      pos: [lipX, floorY + 0.04],
      size: ringSize,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      alpha: (u) => (u < 0.78 ? 1 : 0),
      p: {
        radius: (u) => 0.18 + 0.68 * ease.outCubic(u),
        width: (u) => {
          if (u > 0.76) return 0;
          const raw = u < 0.1 ? peakW * (u / 0.1) : peakW * (1 - (u - 0.1) / 0.66);
          return raw < cutW ? 0 : raw;
        },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'knockRing',
      at: knockSec,
      dur: ringDur,
      space: 'ground',
      pos: [lipX, floorY + 0.04],
      size: ringSize * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: keys([0, 0], [0.12, 0.88], [0.9, 0]),
      p: {
        radius: (u) => (0.18 + 0.68 * ease.outCubic(u)) / ROOM,
        width: ramp(0.12 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.65,
      },
    });
  }

  // ---- 5. Sunlit puff of hotel dust rising from the marble stone on the knock and drifting gently away.
  const totalDust = dustN * k;
  if (totalDust > 0) {
    const puffCount = Math.max(3, Math.round(totalDust * 0.55));
    const moteCount = Math.max(3, Math.round(totalDust * 0.45));
    const dustLifeMax = Math.min(0.62, DURATION - knockSec - 0.14);

    // Soft hotel dust puffs lifting off the stone lip (real upward buoyancy so Styling.gravity = 0 alters their rise)
    fx.sprites({
      name: 'dustPuff',
      at: knockSec,
      emit: 0.14,
      sprite: 'puff',
      count: puffCount,
      life: [dustLifeMax * 0.58, dustLifeMax],
      from: { shape: 'box', w: 0.52 * cartSz, h: 0.16, at: [lipX, floorY + 0.1] },
      dir: Math.PI * 0.68,
      spread: 1.5,
      speed: [0.55, 1.55],
      gravity: -1.6,
      drag: 2.0,
      wobble: { amp: calm ? 0.05 : 0.15, freq: 1.8 },
      size: pix ? [0.12, 0.19] : [0.16, 0.29],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.35], [0.28, 1], [1, 1.28]),
      alpha: soft ? 0.78 : 1,
      alphaOver: pix ? undefined : fade(0.08, 0.45),
      color: dustColors,
      glow: soft ? 0.55 : 0,
    });

    // Fine sunlit dust motes drifting up above the puff
    fx.sprites({
      name: 'dustPuff',
      at: knockSec + 0.04,
      emit: 0.2,
      sprite: 'mote',
      count: moteCount,
      life: [dustLifeMax * 0.52, dustLifeMax * 0.92],
      from: { shape: 'box', w: 0.65 * cartSz, h: 0.2, at: [lipX + 0.08, floorY + 0.14] },
      dir: Math.PI * 0.55,
      spread: 1.6,
      speed: [0.35, 1.15],
      gravity: -1.6,
      drag: 1.7,
      wobble: { amp: calm ? 0.04 : 0.16, freq: 2.1 },
      size: [0.05, 0.088],
      sizeOver: keys([0, 0.45], [0.18, 1], [0.75, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: dustColors,
      glow: soft ? 0.82 : 0.08,
    });
  }

  // ---- 6. Crisp metallic knock sparks snapping off the brass wheel & marble doorstep lip (real downward gravity!).
  const totalSparks = sparkN * k;
  if (totalSparks > 0) {
    fx.sprites({
      name: 'knockSparks',
      at: knockSec,
      emit: 0.03,
      sprite: 'spark',
      count: Math.max(3, Math.round(totalSparks)),
      life: [0.22, 0.38],
      from: { shape: 'point', at: [lipX, floorY + 0.06] },
      dir: Math.PI * 0.62,
      spread: 1.45,
      speed: [1.4, 3.4],
      gravity: 4.8,
      drag: 1.8,
      size: pix ? [0.055, 0.085] : [0.055, 0.09],
      aspect: pix ? 1 : flat ? [1.2, 1.75] : [2.0, 3.4],
      sizeOver: keys([0, 0.6], [0.16, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.04, 0.32),
      color: sparkColors,
      glow: soft ? 0.95 : 0.12,
    });
  }

  // ---- 7. Warm lobby chandelier highlight pulsing briefly at the marble lip on knock.
  fx.light({
    name: 'light',
    dur: DURATION,
    pos: [lipX, floorY + 0.35],
    color: 'primary',
    intensity: (u) => (0.4 + 0.4 * sheenAmt) * keys([0, 0], [0.12, 0.35], [U_KNOCK, 1], [0.85, 0])(u),
    radius: cartSz * 2.5 + 1.2,
  });

  // ---- Tactile metallic knock feel & grand-hotel rolling/knock/chime/settle sounds.
  fx.feel({ at: knockSec, shake: 0.07, zoom: 0.02 });
  fx.sound('whoosh', { at: 0.04, volume: 0.22, pitch: 1.18 });
  fx.sound('hit', { at: knockSec, volume: 0.5, pitch: 1.42 });
  fx.sound('coin', { at: knockSec + 0.02, volume: 0.28, pitch: 1.32 });
  fx.sound('pop', { at: settleSec, volume: 0.28, pitch: 0.95 });
}

/** Smooth 0..1 Hermite step between edge a and b. */
function smoothStep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'ambient.bellhop-brass-cart',
  title: 'Bellhop Brass Cart',
  category: 'ambient',
  use: 'A grand-hotel brass luggage cart rolls over a marble doorstep lip, lifting its front wheels with a crisp metallic knock and kicking up a drifting puff of sunlit hotel dust.',
  find: {
    en: ['bellhop cart', 'brass cart', 'luggage cart', 'hotel doorstep', 'threshold bump', 'dust puff', 'lobby cart', 'marble lip'],
    zh: ['行李车', '黄铜推车', '门童推车', '门槛颠簸', '酒店大堂', '灰尘扬起'],
  },
  events: ['land', 'footstep'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  center: [0, 0.18],
  // At cartSize 1.8, rollSpan 3.2, stepWidth 3.4, bumpHeight 0.72 and knockSparks 30, cart and sparks reach ~3.7 units.
  extentMax: 4.1,
  elemental: true,
  source: 'bellhop-brass-cart/bellhop-brass-cart-threshold-lift',
  params: {
    bumpHeight: {
      default: 0.36, min: 0.12, max: 0.72,
      about: 'How high the front wheels lift and pitch over the marble doorstep lip, in units.',
    },
    dustPuff: {
      default: 18, min: 0, max: 38,
      about: 'Puffs and sunlit motes of hotel dust lifted off the marble threshold on knock; 0 for none.',
    },
    cartSize: {
      default: 1.25, min: 0.7, max: 1.8,
      about: 'Half-size of the brass birdcage luggage cart in units.',
    },
    rollSpan: {
      default: 2.0, min: 1.0, max: 3.2,
      about: 'Horizontal distance the cart rolls across the threshold onto the carpet beyond, in units.',
    },
    stepWidth: {
      default: 2.3, min: 1.2, max: 3.4,
      about: 'Width of the beveled marble doorstep and carpet threshold strip beneath the cart, in units.',
    },
    knockSparks: {
      default: 12, min: 0, max: 30,
      about: 'Tiny metallic knock sparks snapping off the wheel and marble lip on impact; 0 for none.',
    },
    sheen: {
      default: 1.0, min: 0.25, max: 2.0,
      about: 'Strength of the polished brass highlight sweep and trailing rail sheen behind the cart.',
    },
    settleBounce: {
      default: 1.0, min: 0.25, max: 2.0,
      about: 'Springiness of the rear-wheel hop and carpet settle bounce after crossing the lip.',
    },
  },
  variants: {
    grandLobby: {
      about: 'A gleaming gold-and-crimson grand hotel cart bumping over a warm marble step with sunlit golden dust.',
      colors: ['#ffd059', '#9c6326', '#d93b58'],
      params: { bumpHeight: 0.38, dustPuff: 22, sheen: 1.6, settleBounce: 1.3 },
    },
    heavyTrunk: {
      about: 'An overloaded brass cart lurching heavily over a tall lip with a slow roll, deep hop and thick dust.',
      colors: ['#e8a848', '#784824', '#85c4ff'],
      speed: 0.75,
      params: { cartSize: 1.6, bumpHeight: 0.65, dustPuff: 34, knockSparks: 24, settleBounce: 1.7 },
    },
    quickPorter: {
      about: 'A nimble silver-chrome cart zipping lightly over a low carpet seam with crisp sparks and sparse dust.',
      colors: ['#d4ebff', '#53739c', '#5ce6ff'],
      speed: 1.35,
      params: { cartSize: 0.88, bumpHeight: 0.18, rollSpan: 2.6, dustPuff: 6, knockSparks: 16 },
    },
    velvetSuite: {
      about: 'A regal amethyst-and-gold arrival gliding across a wide threshold with soft billowing dust and no sparks.',
      colors: ['#f5c85c', '#5c2ca8', '#ff6eb8'],
      params: { knockSparks: 0, dustPuff: 26, bumpHeight: 0.24, sheen: 1.8 },
    },
    bareKnock: {
      about: 'Only the rolling brass cart, metallic knock ring and crisp impact sparks, with no dust or rail trail.',
      params: { dustPuff: 0, bumpHeight: 0.48, knockSparks: 22 },
      parts: { sheenTrail: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
