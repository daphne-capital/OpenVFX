import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ideaBulb, ideaRays } from '../../shapes/ui-lightbulb-idea-ping.ts';

type Params = 'bulbSize' | 'popHeight' | 'squashAmount' | 'settleWobbles' | 'rayCount' | 'ringSpread' | 'sparkles' | 'motes';

/** Total duration in seconds: shoot-up, landing squash + ping, wobble settle, steady lit hold, and clean shrink-out. */
const DURATION = 1.05;
/** Moment (seconds) when the bulb lands from its shoot-up, squashes flat, and switches its glow on. */
const PING_AT = 0.21;
/** Extra margin around soft rings so their outer halo is never clipped by the quad edge. */
const ROOM = 1.24;

/** Shared builder for full and reduced-motion versions (`calm` softens pop height, squash and wobble). */
function make(fx: Fx<Params>, calm: boolean): void {
  const { bulbSize, popHeight, squashAmount, ringSpread } = fx.p;
  const wobbles = Math.round(fx.p.settleWobbles);
  const rayCount = Math.round(fx.p.rayCount);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Resting height above the origin (just above a character's head), and peak height during the initial shoot-up.
  const restY = 0.06 + 0.14 * popHeight;
  const peakY = restY + (calm ? 0.12 : 0.7) * popHeight;
  const sqAmt = squashAmount * (calm ? 0.22 : 1);
  const ringPos: Vec2 = [0, restY + 0.12 * bulbSize];
  const raysPos: Vec2 = [0, restY + 0.14 * bulbSize];

  // ---- 1. Concentric "ping!" glow rings behind the bulb (plus a soft backdrop aura on soft themes).
  const ringR = ringSpread * Math.min(k, 1.25);
  if (flat) {
    fx.shape(solidRing, {
      name: 'pingRing', at: PING_AT, dur: 0.28, pos: ringPos, size: ringR,
      color: own('pingRing') ? 'primary' : 'accent', color2: hot('pingRing'), glow: 0,
      p: { radius: ramp(0.24, 0.92, ease.outCubic), width: keys([0, 0.16], [0.55, 0.09], [0.94, 0]) },
    });
    fx.shape(solidRing, {
      name: 'pingRing', at: PING_AT + 0.09, dur: 0.26, pos: ringPos, size: ringR * 0.84,
      color: 'secondary', color2: hot('pingRing'), glow: 0,
      p: { radius: ramp(0.22, 0.88, ease.outCubic), width: keys([0, 0.12], [0.55, 0.07], [0.94, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'pingRing', at: PING_AT - 0.02, dur: 0.66, pos: ringPos, size: bulbSize * 1.32,
      color: own('pingRing') ? 'primary' : 'secondary', color2: hot('pingRing'),
      alpha: keys([0, 0], [0.12, calm ? 0.5 : 0.68], [0.72, calm ? 0.3 : 0.42], [1, 0]), glow: 1, p: { power: 1.75 },
    });
    fx.shape(ring, {
      name: 'pingRing', at: PING_AT, dur: 0.34, pos: ringPos, size: ringR * ROOM,
      color: own('pingRing') ? 'primary' : 'accent', color2: hot('pingRing'),
      alpha: fall(0.18, ease.out), glow: 0.9,
      p: { radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.024 / ROOM, ease.out), bloom: 0.85 },
    });
    fx.shape(ring, {
      name: 'pingRing', at: PING_AT + 0.09, dur: 0.3, pos: ringPos, size: ringR * 0.86 * ROOM,
      color: 'secondary', color2: hot('pingRing'),
      alpha: keys([0, 0.78], [0.25, 0.72], [1, 0]), glow: 0.85,
      p: { radius: ramp(0.2 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.024 / ROOM, ease.out), bloom: 0.8 },
    });
  }

  // ---- 2. Comic "Aha!" light rays fanning out behind the bulb glass when the glow switches on.
  const raysSize = (bulbSize * 1.06 + ringSpread * 0.2) * (0.94 + 0.06 * Math.min(k, 1.4));
  const raysDur = 0.6;
  fx.shape(ideaRays, {
    name: 'rays', at: PING_AT - 0.01, dur: raysDur, pos: raysPos, size: raysSize,
    color: own('rays') ? 'primary' : 'accent',
    color2: hot('rays'),
    alpha: flat ? 1 : keys([0, 0], [0.1, 1], [0.72, 0.95], [0.96, 0]),
    glow: soft ? 0.85 : 0,
    p: {
      count: rayCount,
      inner: keys([0, 0.44], [0.16, 0.5], [0.7, 0.56], [0.95, 0.68]),
      outer: keys([0, 0.5], [0.18, 0.92], [0.68, 0.88], [0.95, 0.7]),
      thick: keys([0, 0.036], [0.16, 0.072], [0.68, 0.06], [0.92, 0]),
      bloom: soft ? 0.72 : 0,
    },
  });

  // ---- 3. Classic cartoon idea bulb drawn on top of its rings & rays: shoots up, squashes flat, wobbles, holds lit.
  const bulbDur = 0.96;
  const pingU = PING_AT / bulbDur;
  const settleEndU = 0.6;
  const holdEndU = 0.84;

  const bulbPos = (u: number): Vec2 => {
    if (u < 0.14) {
      const t = u / 0.14;
      const y = restY - 0.4 * popHeight + (peakY - (restY - 0.4 * popHeight)) * ease.outCubic(t);
      return [0, y];
    }
    if (u < pingU) {
      const t = (u - 0.14) / (pingU - 0.14);
      return [0, peakY + (restY - peakY) * ease.in(t)];
    }
    if (u < settleEndU) {
      const w = (u - pingU) / (settleEndU - pingU);
      const hop = Math.abs(Math.sin(w * Math.PI * wobbles)) * Math.exp(-3.4 * w) * 0.14 * popHeight * (calm ? 0.15 : 1);
      return [0, restY + hop];
    }
    return [0, restY];
  };

  const bulbSquash = (u: number): number => {
    if (u < 0.14) {
      const t = u / 0.14;
      return -0.26 * sqAmt * Math.sin(t * Math.PI);
    }
    if (u < pingU) {
      const t = (u - 0.14) / (pingU - 0.14);
      return 0.34 * sqAmt * ease.in(t);
    }
    if (u < settleEndU) {
      const w = (u - pingU) / (settleEndU - pingU);
      const decay = (1 - w) * Math.exp(-3.1 * w);
      return 0.34 * sqAmt * decay * Math.cos(w * TAU * wobbles);
    }
    return 0;
  };

  const bulbRot = (u: number): number => {
    if (calm || u < pingU || u >= settleEndU) return 0;
    const w = (u - pingU) / (settleEndU - pingU);
    const decay = (1 - w) * Math.exp(-3.0 * w);
    return 0.18 * sqAmt * decay * Math.sin(w * TAU * wobbles);
  };

  const bulbLit = (u: number): number => {
    if (u < pingU - 0.04) return 0.1 + 0.15 * (u / Math.max(0.01, pingU - 0.04));
    if (u < pingU + 0.04) return 0.25 + 0.75 * ease.out((u - (pingU - 0.04)) / 0.08);
    if (u < holdEndU) return 1;
    return Math.max(0, 1 - (u - holdEndU) / (1 - holdEndU));
  };

  const bulbScale = (u: number): number => {
    const base = bulbSize * (0.94 + 0.06 * Math.min(k, 1.4));
    if (u < 0.07) return base * (0.35 + 0.65 * ease.out(u / 0.07));
    if (u < holdEndU) return base;
    return base * Math.max(0, 1 - ease.inCubic((u - holdEndU) / (1 - holdEndU)));
  };

  fx.shape(ideaBulb, {
    name: 'bulb', dur: bulbDur, pos: bulbPos, rot: bulbRot, size: bulbScale,
    color: 'primary', color2: 'secondary', color3: hot('bulb'),
    alpha: flat ? 1 : keys([0, 0.3], [0.06, 1], [0.88, 1], [1, 0]),
    glow: soft ? 0.55 : 0,
    p: { squash: bulbSquash, lit: bulbLit, bloom: soft ? 0.85 : 0 },
  });

  // ---- 4. Twinkling star sparkles bursting outside the bulb corona so the glowing glass stays crystal-clear.
  if (fx.p.sparkles > 0) {
    const sparkCount = Math.max(1, Math.round(fx.p.sparkles * fx.intensity));
    const spColor: readonly Role[] = own('sparkles')
      ? ['primary', 'primary', 'secondary']
      : onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'];
    const spScale = (soft ? 1.35 : 1) * (0.88 + 0.22 * (bulbSize / 0.96));
    fx.sprites({
      name: 'sparkles', at: PING_AT, emit: 0.08,
      sprite: 'flare',
      count: sparkCount,
      life: [0.3, 0.54],
      from: { shape: 'ring', r: bulbSize * 0.64, at: ringPos },
      spread: 0.45,
      speed: [1.0 * (calm ? 0.5 : 1), 2.5 * (calm ? 0.5 : 1)],
      gravity: -1.6,
      drag: 3.4,
      size: pix ? [0.075 * spScale, 0.115 * spScale] : [0.082 * spScale, 0.138 * spScale],
      sizeOver: keys([0, 0.25], [0.18, 1], [0.68, 0.85], [1, 0]),
      rot: [-0.4, 0.4],
      spin: calm ? 0 : [-2.2, 2.2],
      alphaOver: pix ? undefined : fade(0.06, 0.38),
      color: spColor,
      glow: 1,
    });
  }

  // ---- 5. Warm glowing motes lifting off a ring outside the bulb glass so the filament never gets occluded.
  if (fx.p.motes > 0) {
    const moteCount = Math.max(1, Math.round(fx.p.motes * fx.intensity));
    const moteColor: readonly Role[] = own('motes')
      ? ['primary', 'secondary']
      : onDark ? ['secondary', 'secondary', 'primary'] : ['secondary', 'primary'];
    fx.sprites({
      name: 'motes', at: 0.06, emit: 0.22,
      sprite: 'mote',
      count: moteCount,
      life: [0.34, 0.58],
      from: { shape: 'ring', r: bulbSize * 0.58, at: ringPos },
      spread: 0.8,
      speed: [0.65 * (calm ? 0.5 : 1), 1.65 * (calm ? 0.5 : 1)],
      gravity: -2.2,
      drag: 2.6,
      size: pix ? [0.052, 0.08] : [0.055, 0.09],
      sizeOver: keys([0, 0.3], [0.2, 1], [0.72, 0.8], [1, 0]),
      wobble: calm ? undefined : { amp: 0.11, freq: 2.3 },
      alphaOver: pix ? undefined : fade(0.08, 0.38),
      color: moteColor,
      glow: soft ? 0.85 : 0.15,
    });
  }

  // ---- 6. Warm idea light, cheerful pop feel, and timed pop + chime sounds.
  fx.light({
    name: 'light', at: PING_AT - 0.03, dur: 0.7, pos: ringPos, color: 'primary',
    intensity: keys([0, 0], [0.12, 1.75], [0.72, 1.0], [1, 0]), radius: bulbSize * 4.2,
  });
  fx.feel({ at: PING_AT, shake: 0.08, zoom: 0.025 });
  fx.sound('pop', { at: 0.03, volume: 0.72, pitch: 1.05 });
  fx.sound('sparkle', { at: PING_AT, volume: 0.85, pitch: 1.2 });
  fx.sound('coin', { at: PING_AT + 0.02, volume: 0.42, pitch: 1.45 });
}

export default defineEffect({
  id: 'ui.lightbulb-idea-ping',
  title: 'Lightbulb Idea Ping',
  category: 'ui',
  kind: 'jolt',
  objects: ['bulb'],
  use: 'A character has a sudden bright idea or clue: place it just above their head as a cartoon glass bulb shoots up, squashes flat, wobbles and lights up with a ping.',
  find: {
    en: ['lightbulb', 'idea', 'eureka', 'aha', 'idea ping', 'cartoon bulb', 'hint', 'thought bulb', 'inspiration'],
    zh: ['灵感灯泡', '灯泡', '灵光一闪', '主意', '顿悟', '提示灯泡'],
  },
  events: ['ui.ready', 'ui.confirm', 'enemy.alert'],
  timing: 'once',
  duration: DURATION,
  extent: 1.7,
  center: [0, 0.22],
  // At max bulbSize (1.45), popHeight (1.15), ringSpread (2.25) and buoyant sparkles/motes, stays within 3.5 units of center.
  extentMax: 3.5,
  elemental: true,
  params: {
    bulbSize: { default: 0.96, min: 0.55, max: 1.45, about: 'Size of the glass idea bulb in units.' },
    popHeight: { default: 0.55, min: 0.15, max: 1.15, about: 'How high the bulb shoots above its resting spot before landing.' },
    squashAmount: { default: 1, min: 0.25, max: 1.75, about: 'How strongly the bulb stretches on shoot-up and squashes flat on landing.' },
    settleWobbles: { default: 2, min: 1, max: 4, about: 'How many cartoon wobbles the bulb makes before holding steady; rounded to a whole number.' },
    rayCount: { default: 7, min: 3, max: 11, about: 'Number of comic light rays fanning around the bulb when it switches on; rounded to a whole number.' },
    ringSpread: { default: 1.4, min: 0.8, max: 2.25, about: 'Outer radius of the glowing ping rings that ripple outward when the bulb lights up, in units.' },
    sparkles: { default: 12, min: 0, max: 28, about: 'Twinkling star sparkles bursting around the bulb corona; 0 for none.' },
    motes: { default: 10, min: 0, max: 24, about: 'Warm glowing motes drifting upward off the lit bulb; 0 for none.' },
  },
  variants: {
    eureka: {
      about: 'A big golden eureka flash: larger bulb, tall bouncy pop, eleven bright sunbeams and a shower of sparkles.',
      colors: ['#ffd43b', '#ff922b', '#4dabf7', '#fff9db'],
      params: { bulbSize: 1.25, popHeight: 0.95, squashAmount: 1.45, rayCount: 11, ringSpread: 1.95, sparkles: 24, motes: 18 },
      glow: 1.35,
      shake: 1.5,
    },
    neonHint: {
      about: 'A sleek cyan-and-magenta digital ping: crisp fast pop, five tight rays and glowing sparks with no drifting motes.',
      colors: ['#38f9ff', '#5f3dc4', '#ff4fd8', '#f8f9fa'],
      speed: 1.25,
      params: { squashAmount: 0.65, settleWobbles: 1, rayCount: 5, ringSpread: 1.7, sparkles: 16, motes: 0 },
    },
    gentleThought: {
      about: 'A quiet pastel thought bulb: small soft hop and slow settle with no comic rays or star sparkles.',
      colors: ['#a5d8ff', '#5c7cfa', '#96f2d7', '#ffffff'],
      speed: 0.85,
      params: { bulbSize: 0.75, popHeight: 0.3, squashAmount: 0.5, settleWobbles: 2, sparkles: 0, motes: 16 },
      parts: { rays: { off: true } },
    },
    softIndicator: {
      about: 'A mint status light flashes once with two soft ripples and fades away.',
      colors: ['#33d9af', '#18af96', '#148c7e', '#a2fbe6'],
      scale: 0.9,
      intensity: 0.8,
      glow: 0.65,
      shake: 0,
      params: { bulbSize: 1.4, popHeight: 0.15, ringSpread: 1.4, sparkles: 0, motes: 0 },
      parts: { bulb: { off: true }, rays: { off: true }, pingRing: { speed: 0.65 } },
    },
    alertRipple: {
      about: 'A bright amber flash sends two red and gold warning rings rippling outward.',
      colors: ['#ff4829', '#ffb428', '#ff283b', '#fffbd6'],
      intensity: 1.35,
      glow: 1.55,
      speed: 1.12,
      params: { bulbSize: 1.28, popHeight: 0.15, rayCount: 3, ringSpread: 1.55, sparkles: 3, motes: 0 },
      parts: { bulb: { off: true }, rays: { size: 0.38, speed: 2, colors: ['#ffde76', '#fffde0'] } },
    },
    spicyScheme: {
      about: 'A mischievous crimson-amber scheme: extra-bouncy multi-wobble bulb with hot coral rays and brisk ping rings.',
      colors: ['#ff6b6b', '#c92a2a', '#ffd43b', '#fff5f5'],
      params: { popHeight: 0.8, squashAmount: 1.65, settleWobbles: 4, rayCount: 9, ringSpread: 1.55, sparkles: 20 },
    },
  },
  source: 'lightbulb-idea-ping/bulb-pop-squash-settle',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
