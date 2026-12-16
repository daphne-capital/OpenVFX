import { defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { sleepBubble, sleepZ } from '../../shapes/sleep.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'riseHeight' | 'rate' | 'zSize' | 'sway' | 'tilt' | 'bubbleSize' | 'sparkles';

// Two seconds: matches the 2 s sleep breath and divides cleanly into 30 frames (toon 15 fps) and 24 frames (pixel 12 fps).
// At rate = 3, Z marks spawn every 2/3 = 0.667 s, closing the loop seamlessly.
const PERIOD = 2;
// Seconds the stop pop takes after stop().
const RELEASE = 0.4;
// Margin factor for expanding pop ring quads so soft glow never clips to a square.
const RING_ROOM = 1.24;

/** Swell briefly on stop (0..0.06 s), then snap cleanly to 0 by 0.088 s right as the pop ring opens. */
function popClose(e: number): number {
  if (e < 0.14) return 1 + 0.24 * ease.out(e / 0.14);
  if (e < 0.22) return 1.24 * (1 - ease.in((e - 0.14) / 0.08));
  return 0;
}

/** Shared builder for normal and reduced-motion (`calm`) sleep status effects. */
function make(fx: Fx<Params>, calm: boolean): void {
  const riseH = calm ? fx.p.riseHeight * 0.85 : fx.p.riseHeight;
  const count = Math.max(1, Math.round(fx.p.rate));
  const zSize = fx.p.zSize;
  const sway = calm ? 0 : fx.p.sway;
  const tilt = calm ? 0 : fx.p.tilt;
  const bubbleR = fx.p.bubbleSize;
  const sparkRate = fx.p.sparkles * fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const baseSeed = fx.rand.next();
  const driftDir = fx.rand.sign();
  const driftX = (calm ? 0.28 : 0.5) * driftDir;
  const startX = 0.08 * driftDir;
  const startY = 0.1;
  const bubbleX = -0.4 * driftDir;
  const bubbleY = 0.08;

  // ---- 1. Soft breathing sleep bubble beside the head: swells and shrinks on a 2 s breath.
  // Painted with `secondary` body and `core` specular highlight so multi-colour lists visibly colour every part.
  if (bubbleR > 0.02) {
    const breath = pulse(1);
    const breathMin = calm ? 0.68 : 0.42;
    const bubbleQuad = bubbleR / 0.62;
    fx.shape(sleepBubble, {
      name: 'bubble',
      dur: PERIOD,
      pos: (u) => {
        const b = breath(u);
        return [bubbleX - driftDir * 0.06 * b, bubbleY + 0.04 * b];
      },
      size: (u) => bubbleQuad * (breathMin + (1 - breathMin) * ease.smooth(breath(u))),
      color: 'secondary',
      color2: 'core',
      color3: 'primary',
      glow: soft ? 0.65 : 0,
      p: {
        radius: 0.62,
        rim: (pixel ? 0.11 : 0.09) * Math.sqrt(chunk),
        fill: pixel ? 0 : soft ? 0.24 : 0.22,
        bloom: soft ? 0.9 : 0,
      },
      close: { size: popClose },
    });
  }

  // ---- 2. Rising, zigzagging, tilting letter-like Z marks: `count` evenly staggered per 2 s loop (0.66 s at 3).
  // Nearly steady buoyant climb keeps consecutive Zs clearly separated instead of bunching at the top.
  const zQuad = zSize / 0.56;
  const zThick = 0.105;
  const zGrow = keys([0, 0.28], [0.15, 0.52], [0.6, 0.94], [0.78, 1.02], [0.92, 0.6], [1, 0]);
  const zAlpha = flat ? 1 : keys([0, 0], [0.1, 0.96], [0.68, 0.92], [0.94, 0], [1, 0]);

  for (let i = 0; i < count; i += 1) {
    const offset = i / count;
    const zigSign = i % 2 === 0 ? 1 : -1;
    const phase = baseSeed * TAU + i * 1.1;

    fx.shape(sleepZ, {
      name: 'zs',
      dur: PERIOD,
      pos: (rawU) => {
        const u = (rawU + offset) % 1;
        const climb = 0.25 * ease.out(u) + 0.75 * u;
        const y = startY + riseH * climb;
        const zig = sway * zigSign * Math.sin(u * TAU * 1.25 + phase * 0.25) * Math.sin(u * Math.PI);
        const x = startX + driftX * u + zig;
        return [x, y];
      },
      size: (rawU) => {
        const u = (rawU + offset) % 1;
        return zQuad * zGrow(u);
      },
      rot: (rawU) => {
        const u = (rawU + offset) % 1;
        return tilt * zigSign * Math.sin(u * TAU * 2 + phase * 0.3);
      },
      color: 'primary',
      color2: 'core',
      color3: 'secondary',
      alpha: (rawU) => {
        const u = (rawU + offset) % 1;
        return typeof zAlpha === 'number' ? zAlpha : zAlpha(u);
      },
      glow: soft ? 0.78 : 0,
      p: { thick: zThick, bloom: soft ? 0.9 : 0 },
      close: { size: popClose },
    });
  }

  // ---- 3. Gentle dreamy sleepy sparkles drifting softly upward alongside the Zs (buoyant negative gravity).
  // Max life 1 s divides PERIOD = 2 s cleanly so the stream repeats seamlessly.
  if (sparkRate > 0) {
    fx.sprites({
      name: 'sparkles',
      sprite: 'mote',
      rate: sparkRate,
      life: [0.6, 1],
      from: { shape: 'box', w: 0.7 + sway, h: 0.35, at: [startX + driftX * 0.4, startY + 0.15] },
      dir: Math.PI / 2,
      spread: 0.55,
      speed: [0.22 * (riseH / 1.3), 0.5 * (riseH / 1.3)],
      gravity: -0.65 * (riseH / 1.3),
      drag: 0.35,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
      size: [0.042, 0.072],
      sizeOver: keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0]),
      alphaOver: fade(0.15, 0.3),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.95 : 0,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // ---- 4. Soft breathing dream light synced to the 2 s sleep breath.
  fx.light({
    name: 'light',
    dur: PERIOD,
    pos: [0, startY + riseH * 0.4],
    color: 'primary',
    intensity: (u) => 0.45 + 0.35 * pulse(1)(u),
    radius: 1.8 + riseH * 0.9,
    close: { alpha: keys([0, 1], [0.2, 1.4], [0.55, 0]) },
  });

  // ---- 5. Stop ending: the last Z pops (alongside the bubble) in a crisp little burst of rings, flare and droplets.
  const popPos: readonly [number, number] = [startX + driftX * 0.62, startY + riseH * 0.62];
  const popRingQuad = Math.max(0.42, zSize * 1.8) * RING_ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pop',
      when: 'stop',
      at: 0.08,
      dur: 0.19,
      pos: popPos,
      size: popRingQuad,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.24 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic),
        width: keys([0, (pixel ? 0.14 : 0.1) * chunk], [0.65, (pixel ? 0.08 : 0.045) * chunk], [0.9, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pop',
      when: 'stop',
      at: 0.08,
      dur: 0.21,
      pos: popPos,
      size: popRingQuad,
      color: 'primary',
      color2: 'core',
      alpha: fall(0.2, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.22 / RING_ROOM, 0.9 / RING_ROOM, ease.outCubic), width: ramp(0.13, 0.024, ease.out) },
    });
  }

  // Crisp flash star right as the last Z pops.
  fx.sprites({
    name: 'pop',
    when: 'stop',
    at: 0.08,
    sprite: 'flare',
    count: 1,
    life: 0.14,
    from: { shape: 'point', at: popPos },
    speed: 0,
    size: zSize * (soft ? 1.1 : 0.78),
    sizeOver: keys([0, 0.45], [0.3, 1], [0.85, 0], [1, 0]),
    rot: baseSeed * TAU,
    alphaOver: flat ? 1 : fall(0.35),
    color: ['core', 'primary'],
    glow: soft ? 1 : 0,
  });

  // Crisp little pop sparks where the last Z breaks open; finished well before RELEASE = 0.4 s.
  fx.sprites({
    name: 'pop',
    when: 'stop',
    at: 0.08,
    sprite: 'spark',
    count: Math.max(4, Math.round(7 * k)),
    emit: 0.015,
    life: [0.11, 0.19],
    from: { shape: 'ring', r: zSize * 0.45, at: popPos },
    speed: calm ? [0.9, 1.8] : [1.8, 3.6],
    drag: 5.5,
    gravity: 2.2,
    size: [0.042, 0.068],
    aspect: [1.8, 3.2],
    sizeOver: keys([0, 1], [0.55, 0.8], [0.9, 0], [1, 0]),
    alphaOver: fall(0.4),
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.95 : 0,
  });

  // Small bubble-pop droplets beside the head when the bubble is enabled.
  if (bubbleR > 0.02) {
    fx.sprites({
      name: 'pop',
      when: 'stop',
      at: 0.08,
      sprite: 'mote',
      count: Math.max(3, Math.round(5 * k)),
      emit: 0.015,
      life: [0.11, 0.18],
      from: { shape: 'ring', r: bubbleR * 0.75, at: [bubbleX, bubbleY] },
      speed: calm ? [0.6, 1.3] : [1.2, 2.4],
      drag: 4.5,
      gravity: 2.8,
      size: [0.042, 0.066],
      sizeOver: keys([0, 1], [0.6, 0.8], [0.9, 0], [1, 0]),
      alphaOver: fall(0.4),
      color: ['core', 'secondary'],
      glow: soft ? 0.85 : 0,
    });
  }

  // Gentle dreamy chime as sleep sets in and a crisp wake-up pop on stop.
  fx.sound('sparkle', { at: 0.08, pitch: 0.72, volume: 0.42 });
  fx.sound('pop', { when: 'stop', at: 0.08, pitch: 1.25, volume: 0.58 });
}

export default defineEffect({
  id: 'status.sleep',
  title: 'Sleeping',
  category: 'status',
  kind: 'bubbles',
  objects: [],
  use: 'A character is asleep: play it just above their head and stop it when they wake up.',
  find: {
    en: ['sleep', 'sleeping', 'zzz', 'asleep', 'nap', 'drowsy', 'slumber', 'sleep debuff', 'snore'],
    zh: ['睡眠', '沉睡', '打瞌睡', '催眠', '睡着', '睡眠状态'],
  },
  events: ['debuff.sleep'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  // Frame centred partway up the rising Z path so both the breathing bubble and rising Zs read boldly.
  center: [0.08, 0.78],
  extent: 1.45,
  // At riseHeight 2.4, zSize 0.46, sway 0.65 and bubbleSize 0.54, highest Zs and buoyant sparkles reach ~3.0 from center.
  extentMax: 3.1,
  params: {
    riseHeight: { default: 1.3, min: 0.65, max: 2.4, about: 'How high above the head the Z marks drift before fading out, in units.' },
    rate: {
      default: 3, min: 1, max: 6,
      about: 'Z marks rising per 2 s breath; 3 is one every 0.66 s. Rounded to a whole number.',
    },
    zSize: { default: 0.25, min: 0.15, max: 0.46, about: 'Peak half-size of each rising Z mark in units.' },
    sway: { default: 0.24, min: 0, max: 0.65, about: 'Width of the gentle sideways zigzag as each Z drifts upward, in units; 0 rises straight.' },
    tilt: { default: 0.34, min: 0, max: 0.85, about: 'How far each Z rocks back and forth in radians while drifting up; 0 stays upright.' },
    bubbleSize: { default: 0.28, min: 0, max: 0.54, about: 'Peak radius of the breathing sleep bubble beside the head in units; 0 hides the bubble.' },
    sparkles: { default: 4, min: 0, max: 14, about: 'Tiny sleepy motes drifting gently upward per second; 0 leaves only the Z marks and bubble.' },
  },
  variants: {
    deepSleep: {
      about: 'A heavy, deep slumber: slow pace, large bold indigo Z marks drifting high with a big breathing bubble.',
      colors: ['#7d8cff', '#3a2c8a', '#dce3ff'],
      speed: 0.72,
      params: { riseHeight: 2, rate: 2, zSize: 0.42, bubbleSize: 0.44, sway: 0.36 },
    },
    nap: {
      about: 'A light catnap: gentle sage-teal Z marks drifting low with no sleep bubble and a few soft sleepy motes.',
      colors: ['#34b890', '#186258', '#a6edd5'],
      params: { riseHeight: 1.1, rate: 3, zSize: 0.23, sway: 0.16, tilt: 0.18, bubbleSize: 0, sparkles: 6 },
      parts: { bubble: { off: true } },
    },
    drowsy: {
      about: 'Dizzy, drowsy nodding off: rapid swaying lavender Z marks tilting widely through dreamy stardust.',
      colors: ['#d88cff', '#6b38b5', '#fff0ff'],
      params: { rate: 5, sway: 0.55, tilt: 0.7, sparkles: 11, bubbleSize: 0.2 },
    },
    snore: {
      about: 'Comic loud snoring: an oversized swelling golden bubble beside the head with chunky rocking Z marks.',
      colors: ['#ffd45c', '#c96f1e', '#fff8d6'],
      params: { rate: 4, zSize: 0.36, bubbleSize: 0.5, tilt: 0.55, sparkles: 0 },
      parts: { sparkles: { off: true } },
    },
    trance: {
      about: 'A calm magical sleep spell: icy cyan Z marks drifting straight up through shimmering dream motes.',
      colors: ['#5ee8ff', '#2466c4', '#e8fcff'],
      params: { riseHeight: 2.1, rate: 4, sway: 0, tilt: 0.08, bubbleSize: 0.18, sparkles: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
