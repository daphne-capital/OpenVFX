import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { drawbarArm, hitchClevis, hitchPin } from '../../shapes/vehicle-baggage-tug-cart-train.ts';

type Param =
  | 'clackForce'
  | 'sparkCount'
  | 'pinBounce'
  | 'hitchScale'
  | 'dropAngle'
  | 'gritCount'
  | 'shockReach'
  | 'settleTime';

const DURATION = 1.05;
const CLACK = 0.14;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const force = fx.p.clackForce * (0.88 + 0.12 * k);
  const sparkCount = fx.p.sparkCount;
  const bounce = fx.p.pinBounce;
  const hScale = fx.p.hitchScale * (0.9 + 0.1 * k);
  const dropAng = fx.p.dropAngle;
  const gritCount = fx.p.gritCount;
  const shockReach = fx.p.shockReach;
  const settleShare = fx.p.settleTime;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const clackU = CLACK / DURATION;
  const seatAt = Math.min(0.76, Math.max(0.44, settleShare * DURATION));
  const seatU = seatAt / DURATION;
  const pinHitAt = CLACK + 0.08;
  const pinBouncePeak = (pinHitAt + seatAt) * 0.5;
  const endBody = DURATION - 0.08;

  // Clean shrink-out tail for flat themes so hardware settles quietly then leaves cleanly as one locked unit.
  const hardwareScale = (u: number): number => {
    const enter = Math.min(1, u / 0.08);
    const out = u > 0.78 ? Math.max(0, 1 - ease.in((u - 0.78) / 0.16)) : 1;
    const v = (0.78 + 0.22 * ease.out(enter)) * out;
    return flat && v < 0.24 ? 0 : v;
  };
  const lockShrink = (u: number): number => (u > 0.78 ? Math.max(0, 1 - ease.in((u - 0.78) / 0.16)) : 1);

  // ---- 1. Hitch: the cart-side steel clevis jaw that recoils slightly on the drawbar clack.
  const clevisSize = 1.12 * hScale;
  fx.shape(hitchClevis, {
    name: 'hitch',
    dur: endBody,
    pos: (u) => [0.18 * hScale * lockShrink(u), 0],
    size: clevisSize,
    color: 'primary',
    color2: hot('hitch'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.55], [0.06, 1], [0.76, 1], [0.94, 0]),
    glow: soft ? 0.38 : 0,
    p: {
      scale: hardwareScale,
      recoil: calm
        ? 0
        : keys(
            [0, 0],
            [clackU, 0],
            [clackU + 0.04, Math.min(1.4, 0.65 * force)],
            [clackU + 0.14, -0.18 * force],
            [clackU + 0.24, 0],
            [1, 0],
          ),
    },
  });

  // ---- 2. Drawbar: the tug-side steel drawbar arm dropping sharply onto the clevis jaw with a clack.
  const armSize = 1.26 * hScale;
  fx.shape(drawbarArm, {
    name: 'drawbar',
    dur: endBody,
    pos: (u) => [-0.24 * hScale * lockShrink(u), 0],
    size: armSize,
    color: 'primary',
    color2: hot('drawbar'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.55], [0.06, 1], [0.76, 1], [0.94, 0]),
    glow: soft ? 0.48 : 0,
    p: {
      scale: hardwareScale,
      angle: (u) => {
        if (calm) return dropAng * 0.3 * (1 - ease.outCubic(Math.min(1, u / 0.2)));
        if (u <= clackU) return dropAng * (1 - ease.in(u / clackU));
        // Tiny steel rebound tremor right after clacking onto the hitch jaw.
        const post = u - clackU;
        if (post < 0.12) return Math.sin((post / 0.12) * Math.PI) * 0.085 * Math.min(1.5, force);
        return 0;
      },
      flash: keys([0, 0], [clackU, 0], [clackU + 0.03, 1], [clackU + 0.18, 0], [1, 0]),
    },
  });

  // ---- 3. Pin: the T-handle locking pin dropping into the eye, bouncing ONCE, and seating quietly!
  const pinSize = 0.84 * hScale;
  const pinColor: Role = own('pin') ? 'primary' : 'accent';
  fx.shape(hitchPin, {
    name: 'pin',
    at: 0.04,
    dur: endBody - 0.04,
    pos: (u) => {
      const t = 0.04 + u * (endBody - 0.04);
      const dropH = (0.66 + 0.18 * bounce) * hScale;
      const bounceH = 0.44 * bounce * hScale;
      let y = 0;
      if (t < pinHitAt) {
        const p = Math.max(0, (t - 0.04) / (pinHitAt - 0.04));
        y = dropH * (1 - ease.in(p));
      } else if (t < seatAt) {
        // Parabolic single bounce clearly lifting out of the eye before landing firmly in its locked seat!
        const p = (t - pinHitAt) / Math.max(0.05, seatAt - pinHitAt);
        const arc = 4 * p * (1 - p);
        y = (calm ? 0.25 : 1) * bounceH * arc;
      } else {
        y = 0;
      }
      const ls = lockShrink(u);
      return [0.02 * hScale * ls, (y + 0.06 * hScale) * ls];
    },
    size: pinSize,
    color: pinColor,
    color2: hot('pin'),
    color3: own('pin') ? 'secondary' : 'primary',
    alpha: flat ? 1 : keys([0, 0.35], [0.08, 1], [0.76, 1], [0.94, 0]),
    glow: soft ? 0.58 : 0,
    p: {
      scale: hardwareScale,
      gleam: keys([0, 0], [seatU - 0.04, 0], [seatU + 0.02, 1], [seatU + 0.18, 0.2], [1, 0]),
    },
  });

  // ---- 4. Shock: sharp metallic clack burst & shock ring at impact + subtle lock-seat gleam ring when pin settles!
  const clackRingSize = shockReach * (0.72 + 0.28 * Math.min(1.6, force));
  const shockColor: Role = own('shock') ? 'primary' : 'accent';
  if (!calm) {
    fx.shape(burst, {
      name: 'shock',
      at: CLACK,
      dur: 0.15,
      pos: [0.02 * hScale, 0],
      size: ramp(0.28 * hScale, 0.68 * hScale * Math.sqrt(force), ease.outExpo),
      rot: fx.rand.angle(),
      color: shockColor,
      color2: hot('shock'),
      alpha: flat ? 1 : fall(0.3),
      glow: 0.9,
      p: { spikes: 7, sharp: 2.1, inner: ramp(0.32, 0.08), jitter: 0.45 },
    });
  }

  if (flat) {
    fx.shape(solidRing, {
      name: 'shock',
      at: CLACK,
      dur: 0.22,
      pos: [0.02 * hScale, 0],
      size: clackRingSize,
      color: shockColor,
      color2: hot('shock'),
      glow: 0,
      p: { radius: ramp(0.2, 0.86, ease.outCubic), width: keys([0, 0.17], [0.35, 0.12], [0.74, 0.085], [0.8, 0]) },
    });
    // Quiet lock-in confirmation ring when the pin settles into its seat.
    fx.shape(solidRing, {
      name: 'shock',
      at: seatAt,
      dur: 0.20,
      pos: [0.02 * hScale, 0.14 * hScale],
      size: 0.76 * hScale,
      color: shockColor,
      color2: hot('shock'),
      glow: 0,
      p: { radius: ramp(0.22, 0.82, ease.outCubic), width: keys([0, 0.15], [0.35, 0.10], [0.74, 0.08], [0.8, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'shock',
      at: CLACK,
      dur: 0.28,
      pos: [0.02 * hScale, 0],
      size: clackRingSize * 1.15,
      color: shockColor,
      color2: hot('shock'),
      alpha: fall(0.22, ease.out),
      glow: 0.88,
      p: { radius: ramp(0.15, 0.72, ease.outCubic), width: ramp(0.13, 0.025, ease.out), bloom: 0.7 },
    });
    fx.shape(glow, {
      name: 'shock',
      at: CLACK,
      dur: 0.18,
      pos: [0.02 * hScale, 0],
      size: 0.85 * hScale * Math.sqrt(force),
      color: shockColor,
      color2: hot('shock'),
      alpha: keys([0, 0.85], [0.3, 0.55], [1, 0]),
      glow: 1,
      p: { power: 1.9 },
    });
    // Quiet lock-in confirmation ring when the pin settles into its seat.
    fx.shape(ring, {
      name: 'shock',
      at: seatAt,
      dur: 0.24,
      pos: [0.02 * hScale, 0.12 * hScale],
      size: 0.72 * hScale,
      color: shockColor,
      color2: hot('shock'),
      alpha: keys([0, 0.8], [0.35, 0.5], [1, 0]),
      glow: 0.85,
      p: { radius: ramp(0.2, 0.72, ease.outCubic), width: ramp(0.11, 0.025, ease.out), bloom: 0.6 },
    });
  }

  fx.light({
    name: 'shock',
    at: CLACK,
    dur: Math.max(0.45, seatAt - CLACK + 0.22),
    pos: [0.02 * hScale, 0.05 * hScale],
    color: shockColor,
    intensity: keys([0, 1.8 * force], [0.35, 0.35], [0.7, 0.9], [1, 0]),
    radius: Math.max(2.2, clackRingSize * 2.2),
  });

  // ---- 5. Sparks: sharp steel-on-steel metallic sparks flying off the clack and arcing down under real gravity.
  if (sparkCount > 0) {
    const spSpeed = (4.1 + 2.7 * force) * (calm ? 0.45 : 1);
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: CLACK,
      emit: 0.04,
      count: Math.max(2, Math.round(sparkCount * fx.intensity)),
      life: [0.28, 0.54],
      from: { shape: 'disc', r: 0.16 * hScale, at: [0.02 * hScale, 0.02 * hScale] },
      dir: Math.PI / 2,
      spread: 2.7,
      speed: [spSpeed * 0.45, spSpeed],
      drag: 2.6,
      gravity: calm ? 3.5 : 8.2,
      size: [0.062, 0.105],
      aspect: pix ? [1.25, 1.85] : [2.7, 5.0],
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.74, 0.78], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.04, 0.34),
      rot: 'velocity',
      color: own('sparks') ? ['primary', 'secondary'] : ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Grit: spray of tarmac grit shards jumping off the steel jaw + small kicked-up dust puffs.
  if (gritCount > 0) {
    const shardN = Math.max(2, Math.round(gritCount * 0.65 * fx.intensity));
    const dustN = Math.max(2, Math.round(gritCount * 0.35 * fx.intensity));
    const gritSpeed = (3.1 + 2.0 * force) * (calm ? 0.45 : 1);
    const gritColor: readonly Role[] = own('grit') ? ['primary', 'secondary'] : ['secondary', 'primary'];

    // Grit flecks jumping off the steel and falling back down to the concrete under heavy gravity.
    fx.sprites({
      name: 'grit',
      sprite: 'shard',
      at: CLACK + 0.01,
      emit: 0.05,
      count: shardN,
      life: [0.32, 0.58],
      from: { shape: 'box', w: 0.58 * hScale, h: 0.22 * hScale, at: [0.04 * hScale, -0.05 * hScale] },
      dir: Math.PI / 2,
      spread: 2.6,
      speed: [gritSpeed * 0.45, gritSpeed],
      drag: 1.7,
      gravity: calm ? 4.2 : 9.6,
      size: [0.068, 0.115],
      aspect: [1.1, 1.6],
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.45], [0.15, 1], [0.75, 0.85], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.06, 0.32),
      rot: [0, TAU],
      spin: [-5, 5],
      color: gritColor,
      glow: 0.25,
    });

    // Small dust puffs kicked off the steel jaw on impact, drifting softly upward.
    const puffS = Math.max(0.11, (0.20 * hScale) / Math.sqrt(chunk));
    fx.sprites({
      name: 'grit',
      sprite: 'puff',
      at: CLACK + 0.02,
      emit: 0.08,
      count: dustN,
      life: [0.34, 0.56],
      from: { shape: 'line', from: [-0.25 * hScale, -0.08 * hScale], to: [0.32 * hScale, -0.08 * hScale] },
      dir: Math.PI / 2,
      spread: 2.1,
      speed: calm ? [0.4, 0.9] : [0.75, 1.75],
      drag: 2.4,
      gravity: -0.65,
      wobble: { amp: calm ? 0.03 : 0.08, freq: 1.8 },
      size: [puffS * 0.75, puffS * 1.25],
      sizeOver: pix ? keys([0, 0.45], [0.24, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.4], [0.25, 1], [0.76, 1.15], [1, 0.12]),
      alpha: flat ? 0.92 : 0.65,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      rot: [0, TAU],
      spin: [-1.2, 1.2],
      color: own('grit') ? ['primary', 'secondary'] : ['secondary', 'accent'],
      glow: 0.15,
    });
  }

  // Sharp metallic clack feel + primary clack, secondary pin bounce tap, and locked-seat click.
  fx.feel(calm ? { hitstop: 25 } : { at: CLACK, shake: Math.min(0.45, 0.22 * force), hitstop: 35, zoom: 0.02 });
  fx.sound('heavy', { at: CLACK, volume: 0.85, pitch: 1.18 });
  fx.sound('hit', { at: pinBouncePeak * 0.85, volume: 0.42, pitch: 1.45 });
  fx.sound('pop', { at: seatAt, volume: 0.6, pitch: 1.25 });
}

export default defineEffect({
  id: 'vehicle.baggage-tug-cart-train',
  title: 'Baggage Tug Cart Train',
  category: 'vehicle',
  kind: 'jolt',
  objects: ['hitch', 'drawbar', 'pin'],
  use: 'A baggage tug drawbar drops onto a cart hitch with a sharp metallic clack, spraying sparks and tarmac grit as the hitch pin bounces once and locks home. Place it at the coupling point between tug and cart.',
  find: {
    en: [
      'baggage tug', 'drawbar', 'hitch', 'coupling', 'cart train', 'clack', 'hitch pin',
      'tow bar', 'metal latch', 'airport tug', 'industrial spark', 'vehicle couple',
    ],
    zh: ['行李牵引车', '牵引杆', '挂钩', '车厢连接', '金属撞击', '插销', '火花', '碎石'],
  },
  events: ['hit.blocked', 'land', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  center: [0, 0.12],
  // At clackForce 1.9, shockReach 2.1, hitchScale 1.55 and pinBounce 2, shock ring, sparks and grit stay inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  source: 'baggage-tug-cart-train/tug-drawbar-hitch-clack',
  params: {
    clackForce: { default: 1, min: 0.45, max: 1.9, about: 'Strength of the metallic clack: scales shock ring reach, spark speed and steel recoil.' },
    sparkCount: { default: 16, min: 0, max: 42, about: 'Number of hot metallic sparks spraying from the hitch clack; 0 for none.' },
    pinBounce: { default: 1, min: 0.25, max: 2, about: 'How high the hitch pin rebounds in its eye before settling into its locked seat.' },
    hitchScale: { default: 1, min: 0.6, max: 1.55, about: 'Size of the drawbar arm, clevis jaw and locking pin, in units.' },
    dropAngle: { default: 0.45, min: 0.15, max: 0.9, about: 'Starting tilt of the drawbar in radians before it drops onto the hitch jaw.' },
    gritCount: { default: 14, min: 0, max: 36, about: 'Amount of tarmac grit flecks and steel dust kicked up by the clack; 0 for none.' },
    shockReach: { default: 1.25, min: 0.65, max: 2.1, about: 'Radius of the metallic impact shock ring spreading from the hitch eye, in units.' },
    settleTime: { default: 0.56, min: 0.42, max: 0.72, about: 'When the bouncing hitch pin locks into its quiet seat, as a share of the duration.' },
  },
  variants: {
    apronYellow: {
      about: 'Daylight airfield tug: high-visibility safety-amber hitch pin and drawbar slamming home with crisp steel sparks.',
      colors: ['#f5b82e', '#4c5766', '#ff642e', '#fff5d6'],
      params: { clackForce: 1.3, sparkCount: 22, pinBounce: 1.2 },
    },
    heavyCargo: {
      about: 'A heavy loaded baggage train: deep drop angle, massive clack shockwave, high pin rebound and dense grit spray.',
      colors: ['#e07020', '#3d4552', '#ffd24a', '#fff6dc'],
      params: { clackForce: 1.8, hitchScale: 1.35, dropAngle: 0.8, sparkCount: 34, gritCount: 28, pinBounce: 1.7 },
      shake: 1.6,
    },
    nightShift: {
      about: 'Cold midnight tarmac coupling: steel-blue drawbar and glowing cyan lock pin flashing bright sparks with no grit.',
      colors: ['#58a8ff', '#1e2c44', '#40f0ff', '#eef9ff'],
      params: { sparkCount: 28, gritCount: 0, shockReach: 1.75, clackForce: 1.35 },
    },
    rustYard: {
      about: 'A worn cargo yard coupler: oxidised iron jaws kicking up a heavy spray of rust grit and dust with few sparks.',
      colors: ['#c75b39', '#4a352d', '#e6a85c', '#ffe8cc'],
      speed: 0.82,
      params: { sparkCount: 6, gritCount: 34, pinBounce: 0.55, clackForce: 0.85 },
    },
    quickLatch: {
      about: 'A light, snappy hitch latch: compact steel coupling dropping swiftly with a tight single bounce and minimal spray.',
      speed: 1.35,
      params: { hitchScale: 0.72, dropAngle: 0.25, clackForce: 0.65, pinBounce: 0.45, sparkCount: 8, gritCount: 6 },
    },
    latchBang: {
      about: 'A heavy steel latch slamming shut with a sharp impact flash and a bright spray of hot metal sparks.',
      colors: ['#9aa8b8', '#3c4654', '#ff942e', '#fff6dc'],
      speed: 1.25,
      shake: 1.4,
      params: {
        clackForce: 1.7,
        sparkCount: 38,
        gritCount: 0,
        dropAngle: 0.72,
        pinBounce: 0.3,
        shockReach: 1.6,
        settleTime: 0.44,
        hitchScale: 0.95,
      },
      parts: {
        pin: { colors: ['#b4c2d0', '#485464'] },
        sparks: { colors: ['#fff0b8', '#ff6414'] },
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
