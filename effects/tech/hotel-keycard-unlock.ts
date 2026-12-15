import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { keycard, keycardReader } from '../../shapes/tech-hotel-keycard-unlock.ts';

type Params =
  | 'swipeSpeed'
  | 'arcWidth'
  | 'trailFade'
  | 'arcSpan'
  | 'readerSize'
  | 'cardSize'
  | 'sparks'
  | 'motes';

const UP = Math.PI / 2;
const DURATION = 1.15;
const ROOM = 1.25;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const speed = fx.p.swipeSpeed;
  const arcW = fx.p.arcWidth;
  const trailFade = fx.p.trailFade;
  const span = fx.p.arcSpan;
  const readerS = fx.p.readerSize;
  const cardS = fx.p.cardSize;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const softBoost = soft ? 1.4 : 1;
  const seedTilt = (fx.rand.next() - 0.5) * 0.16;

  // Phase timings strictly inside DURATION (1.15 s).
  const swipeStart = 0.03;
  const swipeDur = Math.min(0.56, Math.max(0.24, 0.42 / speed));
  const readAt = swipeStart + swipeDur * 0.48;
  const swipeEnd = swipeStart + swipeDur;
  const arcDur = Math.min(0.96, Math.max(swipeDur + 0.24, swipeDur + 0.4 * trailFade));
  const clearStart = Math.min(0.84, Math.max(readAt + 0.38, swipeEnd + 0.14));
  const clearEnd = 1.04;

  // Reader sits cleanly on the left so the card sweeps a wide, graceful luminous arc past its right-edge slot.
  const readerPos: Vec2 = [-0.52 * readerS, 0];
  const readerQuad = readerS / 0.68;
  const slotX = readerPos[0] + 0.36 * readerS;
  const ledPos: Vec2 = [readerPos[0] - 0.08 * readerS, 0.44 * readerS];

  // Wide sweeping wrist-swipe curve: starts upper-right, hugs the reader slot at s = 0.5, exits lower-right.
  const swipePoint = (s: number): Vec2 => {
    const t = (s - 0.5) * 2; // -1 .. +1
    const x = slotX + 0.08 * span + span * (0.82 * t * t + 0.12 * t) + 0.08 * seedTilt;
    const y = -span * 0.92 * t + 0.12 * span * Math.sin(t * Math.PI * 0.5);
    return [x, y];
  };
  const swipeAngle = (s: number): number => {
    const a = swipePoint(Math.max(0, s - 0.03));
    const b = swipePoint(Math.min(1, s + 0.03));
    return Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI * 0.5;
  };

  // Smooth arrival and exit envelope for the reader housing.
  const readerScale = (t: number): number => {
    if (t < 0.08) return 0.55 + 0.45 * ease.outCubic(t / 0.08);
    if (t <= clearStart) return 1;
    if (t >= clearEnd) return 0;
    const s = 1 - ease.in((t - clearStart) / (clearEnd - clearStart));
    return flat && s < 0.28 ? 0 : s;
  };
  const readerAlpha = (t: number): number => {
    if (flat) return 1;
    if (t <= clearStart) return 1;
    if (t >= clearEnd) return 0;
    return 1 - ease.in((t - clearStart) / (clearEnd - clearStart));
  };

  // ---- 1. Hotel Door Keycard Reader Plate (`reader`): sits steady, flashes LED on card read, exits cleanly.
  fx.shape(keycardReader, {
    name: 'reader',
    dur: DURATION,
    pos: readerPos,
    size: (u) => readerQuad * readerScale(u * DURATION),
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.3 : 0,
    alpha: (u) => readerAlpha(u * DURATION),
    p: {
      halfW: 0.44,
      halfH: 0.68,
      accepted: (u) => {
        const t = u * DURATION;
        if (t < readAt - 0.04) return 0.08;
        if (t < readAt + 0.08) return ease.out((t - (readAt - 0.04)) / 0.12);
        return Math.max(0.25, 1 - 0.6 * ((t - (readAt + 0.08)) / Math.max(0.15, clearStart - readAt)));
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Luminous Blurred Swipe Arc (`swipeArc`): traces the card's wide curved stroke in the air, then thins away.
  // Width drops cleanly to 0 at the end so flat/pixel themes leave zero grey streak or checkerboard.
  const swipeHead = (u: number): number => {
    const t = u * arcDur;
    if (t >= swipeDur) return 1;
    return ease.inOut(t / swipeDur);
  };
  const swipeTail = (u: number): number => {
    const t = u * arcDur;
    const lag = Math.min(arcDur * 0.62, swipeDur * 0.68);
    if (t <= lag) return 0;
    return ease.inOut(Math.min(1, (t - lag) / Math.max(0.08, arcDur - lag)));
  };
  const arcWidthCurve = (u: number): number => {
    if (u >= 0.9) return 0;
    const env = u < 0.14 ? ease.out(u / 0.14) : 1 - ease.in((u - 0.14) / 0.76);
    const w = arcW * (calm ? 0.72 : 1) * env;
    return flat && w < 0.04 ? 0 : w;
  };
  fx.ribbon({
    name: 'swipeArc',
    at: swipeStart,
    dur: arcDur,
    path: (s) => swipePoint(s),
    head: swipeHead,
    tail: swipeTail,
    width: arcWidthCurve,
    taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI) ** 0.65,
    color: ['accent', 'accent', 'core'],
    alpha: flat ? 1 : (u) => (u >= 0.9 ? 0 : fall(0.42, ease.out)(u / 0.9)),
    glow: soft ? 0.95 : 0,
    segments: 28,
  });
  // Secondary soft outer edge echo of the swipe arc on soft themes for authentic motion-blur depth.
  if (soft && !calm) {
    fx.ribbon({
      name: 'swipeArc',
      at: swipeStart + 0.02,
      dur: Math.min(1.02 - (swipeStart + 0.02), arcDur * 0.96),
      path: (s) => {
        const pt = swipePoint(s);
        return [pt[0] + 0.12 * arcW, pt[1]];
      },
      head: swipeHead,
      tail: swipeTail,
      width: (u) => arcWidthCurve(u) * 1.55,
      taper: (s) => 0.2 + 0.8 * Math.sin(s * Math.PI) ** 0.75,
      color: ['accent', 'primary', 'core'],
      alpha: (u) => (u >= 0.9 ? 0 : 0.45 * fall(0.38, ease.out)(u / 0.9)),
      glow: 1,
      segments: 24,
    });
  }

  // ---- 3. Swiping Plastic Keycard (`card`): slides briskly along the swipe arc, catching a specular edge glint.
  const cardQuad = cardS / 0.64;
  fx.shape(keycard, {
    name: 'card',
    at: swipeStart,
    dur: swipeDur + 0.12,
    pos: (u) => {
      const p = Math.min(1, (u * (swipeDur + 0.12)) / swipeDur);
      const s = calm ? 0.25 + 0.5 * ease.inOut(p) : ease.inOut(p);
      return swipePoint(s);
    },
    rot: (u) => {
      const p = Math.min(1, (u * (swipeDur + 0.12)) / swipeDur);
      const s = calm ? 0.25 + 0.5 * ease.inOut(p) : ease.inOut(p);
      return (calm ? 0.18 : 0.42) * (swipeAngle(s) - Math.PI * 0.5) + seedTilt;
    },
    size: (u) => {
      const env = u < 0.14 ? 0.4 + 0.6 * ease.outCubic(u / 0.14) : u > 0.78 ? 1 - ease.in((u - 0.78) / 0.22) : 1;
      const s = cardQuad * env;
      return flat && env < 0.28 ? 0 : s;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.35 : 0,
    alpha: flat ? 1 : (u) => (u > 0.78 ? 1 - ease.in((u - 0.78) / 0.22) : 1),
    p: {
      halfW: 0.64,
      halfH: 0.42,
      glint: ramp(-0.9, 0.9, ease.inOut),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Accepted Reader Unlock Pulse Ring (`unlockRing`): crisp confirmation burst at the LED on readAt.
  const ringDur = Math.min(0.42, Math.max(0.24, clearEnd - readAt - 0.04));
  if (flat) {
    fx.shape(solidRing, {
      name: 'unlockRing',
      at: readAt,
      dur: ringDur,
      pos: ledPos,
      size: readerS * 1.05,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.18, 0.92, ease.outCubic), width: ramp(0.16 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'unlockRing',
      at: readAt,
      dur: ringDur,
      pos: ledPos,
      size: readerS * 1.02 * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.95,
      alpha: keys([0, 0.2], [0.2, 0.95], [1, 0]),
      p: { radius: ramp(0.18 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.15 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(glow, {
      name: 'unlockRing',
      at: readAt,
      dur: Math.min(0.36, ringDur),
      pos: ledPos,
      size: readerS * 0.9,
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: (u) => (calm ? 0.4 : 0.75) * bump(0.22)(u),
      p: { power: 1.5 },
    });
  }

  // ---- 5. Static Slot Sparks & Contact Glint (`sparks`): crisp sparks flicked downward from the card slot (positive gravity).
  if (fx.p.sparks > 0) {
    const spEmit = Math.min(0.18, swipeDur * 0.45);
    const spMaxLife = Math.min(0.36, Math.max(0.18, clearEnd - readAt - spEmit));
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: readAt,
      count: fx.p.sparks * k,
      emit: spEmit,
      life: [spMaxLife * 0.58, spMaxLife],
      from: { shape: 'line', from: [slotX, 0.22 * readerS], to: [slotX, -0.28 * readerS] },
      dir: -0.35,
      spread: 1.4,
      speed: [calm ? 0.45 : 1.0, calm ? 0.9 : 2.2],
      gravity: 2.8,
      drag: 2.0,
      size: [0.058 * softBoost, 0.095 * softBoost],
      aspect: [1.8, 3.2],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.06, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
    fx.sprites({
      name: 'sparks',
      sprite: 'flare',
      at: readAt,
      count: Math.max(3, Math.round(fx.p.sparks * 0.35 * k)),
      emit: 0.1,
      life: [0.16, Math.min(0.28, clearEnd - readAt - 0.12)],
      from: { shape: 'disc', r: 0.18 * readerS, at: ledPos },
      speed: [0.1, 0.35],
      drag: 3,
      size: [0.1 * softBoost, 0.17 * softBoost],
      sizeOver: bump(0.3),
      alphaOver: pix ? undefined : bump(0.3),
      spin: calm ? 0 : [-2.5, 2.5],
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Buoyant Swipe-Wake Motes (`motes`): delicate light specks rising off the fading card arc (negative gravity).
  if (fx.p.motes > 0) {
    const mAt = swipeStart + swipeDur * 0.2;
    const mEmit = Math.min(0.36, swipeDur * 0.85);
    const mMaxLife = Math.min(0.42, Math.max(0.2, clearEnd - mAt - mEmit));
    const liftMult = calm ? 0.5 : 1;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: mAt,
      count: fx.p.motes * n,
      emit: mEmit,
      life: [mMaxLife * 0.6, mMaxLife],
      from: { shape: 'line', from: swipePoint(0.15), to: swipePoint(0.88) },
      dir: UP,
      spread: 0.75,
      speed: [0.3 * liftMult, 0.75 * liftMult],
      gravity: -2.0 * liftMult,
      drag: 0.8,
      size: [0.062 * softBoost, 0.11 * softBoost],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.3], [0.2, 1], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      wobble: calm ? undefined : { amp: 0.08, freq: 2.8 },
      color: ['core', 'accent', 'secondary'],
      glow: 0.95,
    });
  }

  // ---- 7. Reader LED Flash Light (`light`), crisp swipe whoosh + electronic unlock chime + mechanical latch click.
  fx.light({
    name: 'light',
    dur: clearEnd,
    pos: ledPos,
    color: 'accent',
    intensity: (u) => {
      const t = u * clearEnd;
      if (t < readAt) return 0.25 + 0.35 * (t / Math.max(readAt, 0.01));
      if (t < clearStart) return 1.35 * Math.exp(-(t - readAt) * 3.0) + 0.35;
      return 0.45 * (1 - ease.in((t - clearStart) / Math.max(0.04, clearEnd - clearStart)));
    },
    radius: readerS * 3.4,
  });

  fx.sound('whoosh', { at: swipeStart, volume: 0.42, pitch: 1.35 });
  fx.sound('coin', { at: readAt, volume: 0.55, pitch: 1.45 });
  fx.sound('pop', { at: readAt + 0.08, volume: 0.38, pitch: 0.9 });
  if (!calm) {
    fx.feel({ at: readAt, shake: 0.035, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'tech.hotel-keycard-unlock',
  title: 'Hotel Keycard Unlock',
  category: 'tech',
  source: 'hotel-keycard-unlock/keycard-swipe-blur-arc',
  use: 'A plastic hotel keycard slides in one brisk stroke past a door reader, trailing a luminous blurred swipe arc while the reader LED flashes accepted and unlocks.',
  find: {
    en: [
      'hotel keycard unlock',
      'keycard swipe',
      'card reader',
      'door unlock',
      'swipe arc',
      'rfid badge',
      'access granted',
      'magstripe card',
      'electronic lock',
    ],
    zh: ['酒店房卡解锁', '刷卡开门', '门禁读卡器', '磁卡滑过光弧', '刷卡认证通过', '电子门锁'],
  },
  events: ['ui.confirm', 'pickup.key', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  attack: 0.16,
  extent: 2.35,
  center: [0.18, 0.04],
  extentMax: 3.6,
  elemental: true,
  params: {
    swipeSpeed: {
      default: 1,
      min: 0.65,
      max: 1.8,
      about: 'How briskly the plastic keycard sweeps past the reader sensor.',
    },
    arcWidth: {
      default: 0.42,
      min: 0.16,
      max: 0.72,
      about: 'Width of the luminous blurred swipe arc trailing behind the card edge, in units.',
    },
    trailFade: {
      default: 1,
      min: 0.45,
      max: 1.7,
      about: 'How long the blurred swipe arc lingers in the air before thinning away.',
    },
    arcSpan: {
      default: 1.25,
      min: 0.8,
      max: 1.65,
      about: 'Sweep length and curvature span of the keycard swipe path, in units.',
    },
    readerSize: {
      default: 1.02,
      min: 0.62,
      max: 1.38,
      about: 'Scale of the wall-mounted hotel keycard reader plate and status LED.',
    },
    cardSize: {
      default: 0.65,
      min: 0.4,
      max: 0.92,
      about: 'Size of the plastic hotel keycard sliding past the reader slot.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Static glint sparks flicked off the card edge at the reader slot; 0 for none.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Buoyant light motes lifting off the fading swipe arc; 0 for none.',
    },
  },
  variants: {
    acceptedGreen: {
      about: 'Crisp emerald access-granted swipe with a bright reader LED confirmation and clean card arc.',
      colors: ['#e8fff2', '#264653', '#2ef27b'],
      params: { arcWidth: 0.42, trailFade: 1.25, sparks: 22, motes: 18 },
    },
    deniedRed: {
      about: 'Sharp crimson access-denied flick with a rapid swipe, tight harsh spark burst and no lingering motes.',
      colors: ['#ffd6dc', '#4a1c24', '#ff2e4d'],
      params: { swipeSpeed: 1.65, arcWidth: 0.24, trailFade: 0.55, sparks: 28, motes: 0 },
      parts: { motes: { off: true } },
      pitch: 0.78,
    },
    vipGold: {
      about: 'Grand penthouse gold-card sweep with a broad luminous ribbon, generous arc span and rich sparkles.',
      colors: ['#fff0b8', '#4a3519', '#ffbe2e'],
      params: { arcSpan: 1.5, arcWidth: 0.56, cardSize: 0.8, trailFade: 1.5, sparks: 26, motes: 24 },
    },
    quickTap: {
      about: 'Compact, swift contactless tap with a narrow arc, smaller reader plate and soft chime.',
      params: { readerSize: 0.7, cardSize: 0.48, arcSpan: 0.85, arcWidth: 0.18, swipeSpeed: 1.5, sparks: 6 },
      volume: 0.55,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
