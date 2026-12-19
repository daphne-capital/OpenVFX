import { clamp01, defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { moodDialCard, moodDialFace, moodDialPointer } from '../../shapes/ui-mood-weather-dial.ts';

type Params =
  | 'detentCount'
  | 'clickGlow'
  | 'dialStiffness'
  | 'dialSize'
  | 'cardMargin'
  | 'bezelWidth'
  | 'arcWidth'
  | 'sparkCount';

const TOP = Math.PI * 0.5;
const CLICK_AT = 0.5;
const RING_ROOM = 1.65;

/**
 * Progress of one detent step (0 at current stop -> 1 at next stop, with overshoot past 1 when stiffness is low).
 * Click arrival happens right at f = CLICK_AT (0.5) so sound, click ring, sparks and pointer snap stay locked together.
 */
function detentStep(f: number, stiffness: number, calm: boolean): number {
  const t = clamp01((stiffness - 0.3) / (2.4 - 0.3));
  const dragStart = calm ? 0.30 : lerp(0.05, 0.36, t);
  if (f <= dragStart) return 0;
  if (f < CLICK_AT) {
    const s = (f - dragStart) / Math.max(1e-4, CLICK_AT - dragStart);
    // Taut stiffness resists early then snaps sharply into the notch; low stiffness drags wide and smooth.
    const curved = lerp(ease.inOut(s), s * s * (2 - s * 0.5) * 0.65 + ease.inCubic(s) * 0.35, t);
    return clamp01(curved);
  }
  if (calm) return 1;
  // Post-click damped detent settle: soft spring overshoots noticeably, stiff spring locks almost dead-on.
  const after = (f - CLICK_AT) / (1 - CLICK_AT);
  const amp = lerp(0.24, 0.015, t);
  const decay = lerp(3.4, 9.0, t);
  const freq = lerp(2.2, 3.6, t) * Math.PI;
  return 1 + amp * Math.exp(-decay * after) * Math.sin(freq * after);
}

/** Smooth click flash pulse (1 at detent arrival f = CLICK_AT, decaying cleanly to 0 before the next drag). */
function clickPulse(f: number): number {
  if (f < CLICK_AT) return 0;
  const dt = (f - CLICK_AT) / 0.30;
  return dt >= 1 ? 0 : (1 - ease.out(dt)) ** 1.3;
}

/** Shared builder for full and reduced-motion versions so the two stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { clickGlow, dialStiffness, dialSize, cardMargin, bezelWidth, arcWidth, sparkCount } = fx.p;
  const N = Math.max(2, Math.min(6, Math.round(fx.p.detentCount)));
  const stepAng = TAU / N;
  const stepDur = fx.duration / N;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const soft = !flat;
  const k = Math.sqrt(fx.intensity);
  const sizeRatio = dialSize / 1.15;

  // In the theme's own palette the dial body uses warm brass (`gold`), while a recolour or element paints it with
  // `primary` so every colour option and element reaches the whole dial cleanly.
  const own = fx.recoloured() || fx.look.element !== null;
  const brass: Role = own ? 'primary' : 'gold';

  // Live pointer angle: respects handle.set('stop', i) or handle.set('dial', 0..1), otherwise sweeps across every stop.
  const pointerAngle = (u: number): number => {
    const liveStop = fx.input('stop', -1);
    if (liveStop >= 0) {
      const snapped = ((Math.round(liveStop) % N) + N) % N;
      return TOP - snapped * stepAng;
    }
    const liveDial = fx.input('dial', -1);
    if (liveDial >= 0) {
      const turn = ((liveDial % 1) + 1) % 1;
      const seg = turn * N;
      const idx = Math.floor(seg);
      const frac = seg - idx;
      const pull = clamp01((dialStiffness - 0.3) / 2.1);
      // Magnetic pull toward the nearest detent notch scales with dialStiffness.
      const magnetic = lerp(frac, frac < 0.5 ? 0.5 * (2 * frac) ** (1 + 2 * pull) : 1 - 0.5 * (2 * (1 - frac)) ** (1 + 2 * pull), 0.75);
      return TOP - (idx + magnetic) * stepAng;
    }
    const seg = u * N;
    const idx = Math.min(N - 1, Math.floor(seg));
    const f = seg - idx;
    const prog = detentStep(f, dialStiffness, calm);
    return TOP - (idx + prog) * stepAng;
  };

  const pulseAt = (u: number): number => {
    const liveStop = fx.input('stop', -1);
    const liveDial = fx.input('dial', -1);
    if (liveStop >= 0 || liveDial >= 0) return 0.35;
    const seg = u * N;
    const f = seg - Math.floor(seg);
    return clickPulse(f) * (calm ? 0.65 : 1);
  };

  // Clean pop-and-shrink ending over release: hits 0 well before release ends so flat/pixel themes leave zero ghosts.
  const cardClose = { size: keys([0, 1], [0.16, 1.03], [0.58, 0]) };
  const dialClose = { size: keys([0, 1], [0.14, 1.05], [0.54, 0]) };
  const pointerClose = { size: keys([0, 1], [0.12, 1.06], [0.48, 0]) };
  const ringClose = { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 0]) };

  // 1. Backing card: soft rounded UI card framing the dial in `secondary` (with recessed collar in `accent`, pins in `core`).
  const cardHalf = dialSize * cardMargin;
  const cardQuad = cardHalf / 0.86;
  const wellUv = (dialSize * 1.05) / cardQuad;
  fx.shape(moodDialCard, {
    name: 'card',
    size: cardQuad,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0,
    p: { radius: 0.86, corner: 0.2, well: wellUv, solid: flat ? 1 : 0 },
    close: cardClose,
  });

  // 2. Round brass dial: knurled bezel, brushed face, equal-turn detent sockets and weather icon stops (sun, cloud, rain).
  const dialQuad = dialSize / 0.84;
  fx.shape(moodDialFace, {
    name: 'dial',
    size: dialQuad,
    color: brass,
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.14 : 0,
    p: {
      radius: 0.84,
      bezel: bezelWidth,
      detents: N,
      angle: pointerAngle,
      pulse: pulseAt,
      glow: clickGlow,
      solid: flat ? 1 : 0,
    },
    close: dialClose,
  });

  // 3. Touch drag arc: luminous curved ribbon along the outer rim trailing behind the sweeping pointer.
  const arcR = dialSize * (1 - bezelWidth * 0.42);
  const tStiff = clamp01((dialStiffness - 0.3) / (2.4 - 0.3));
  const dragStart = calm ? 0.30 : lerp(0.05, 0.36, tStiff);
  fx.ribbon({
    name: 'dragArc',
    path: (s, u) => {
      const seg = u * N;
      const idx = Math.min(N - 1, Math.floor(seg));
      const f = seg - idx;
      const a0 = TOP - idx * stepAng;
      const aNow = pointerAngle(u);
      // During sweep, tail anchors at the stop being left; right after click, tail catches up cleanly into the new stop.
      const catchUp = f <= CLICK_AT ? 0 : ease.outCubic(clamp01((f - CLICK_AT) / 0.28));
      const aTail = lerp(a0, aNow, catchUp);
      const a = lerp(aTail, aNow, s);
      return [Math.cos(a) * arcR, Math.sin(a) * arcR];
    },
    width: (u) => {
      const seg = u * N;
      const f = seg - Math.floor(seg);
      if (f <= dragStart + 0.01 || f >= CLICK_AT + 0.28) return 0;
      const up = clamp01((f - dragStart) / 0.08);
      const down = f <= CLICK_AT ? 1 : 1 - ease.out((f - CLICK_AT) / 0.28);
      return arcWidth * 1.15 * sizeRatio * up * down * (calm ? 0.7 : 1);
    },
    taper: (s) => Math.sin(s * Math.PI * 0.85) ** 0.7,
    color: ['secondary', 'accent', 'core'],
    alpha: soft ? 0.96 : 1,
    glow: soft ? 0.32 : 0,
    segments: 20,
    close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
  });

  // 4. Faceted pointer needle: pivots cleanly around the dial hub from stop to stop.
  // Keep the entire needle inside the medallions, including the pulse at the widest bezel.
  const faceQuad = dialQuad * (1 - bezelWidth);
  fx.shape(moodDialPointer, {
    name: 'pointer',
    size: faceQuad * 0.54,
    rot: pointerAngle,
    color: 'accent',
    color2: 'core',
    color3: brass,
    glow: soft ? 0.22 : 0,
    p: { len: 0.48, pulse: pulseAt, solid: flat ? 1 : 0 },
    close: pointerClose,
  });

  // 5. Brief ring of light on every detent click (one repeating layer per step interval + subtle point light).
  const ringQuad = dialSize * RING_ROOM;
  const ringStartUv = (dialSize * 0.96) / ringQuad;
  const ringReachUv = (dialSize * (1.16 + 0.20 * clickGlow)) / ringQuad;
  const ringDurFrac = calm ? 0.54 : 0.62;
  const baseBand = (0.068 + 0.044 * clickGlow) / RING_ROOM;
  if (soft) {
    fx.shape(ring, {
      name: 'clickRing',
      at: stepDur * CLICK_AT,
      dur: stepDur,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.92,
      alpha: (u) => {
        if (u >= ringDurFrac) return 0;
        const w = u / ringDurFrac;
        return clamp01(0.62 + 0.35 * clickGlow) * (1 - ease.outCubic(w)) * (calm ? 0.65 : 1);
      },
      p: {
        radius: (u) => lerp(ringStartUv, ringReachUv, ease.outCubic(clamp01(u / ringDurFrac))),
        width: (u) => (u >= ringDurFrac ? 0 : baseBand * (1 - 0.68 * ease.out(u / ringDurFrac))),
        bloom: 0.55 + 0.45 * clickGlow,
      },
      close: ringClose,
    });
  } else {
    fx.shape(solidRing, {
      name: 'clickRing',
      at: stepDur * CLICK_AT,
      dur: stepDur,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => lerp(ringStartUv, ringReachUv, ease.outCubic(clamp01(u / ringDurFrac))),
        width: (u) => {
          if (u >= ringDurFrac) return 0;
          const w = u / ringDurFrac;
          return baseBand * fx.look.chunk * (1 - ease.out(w));
        },
      },
      close: ringClose,
    });
  }
  fx.light({
    name: 'clickRing',
    at: stepDur * CLICK_AT,
    dur: stepDur,
    color: 'accent',
    radius: dialSize * (1.8 + 0.6 * clickGlow),
    intensity: (u) => {
      if (u >= ringDurFrac) return 0;
      return (0.55 + 0.55 * clickGlow) * (1 - ease.out(u / ringDurFrac)) * (calm ? 0.5 : 1);
    },
    close: { alpha: keys([0, 1], [0.3, 0]) },
  });

  // 6. Click sparks: delicate metallic & light glints popped right from each detent notch as the pointer lands,
  // curving softly downward under real gravity so game gravity, wind and floor bounce all reach them naturally.
  const sparkTotal = Math.round(sparkCount * k);
  for (let i = 0; i < N; i += 1) {
    const tClick = (i + CLICK_AT) * stepDur;
    const stopIndex = (i + 1) % N;
    const aStop = TOP - stopIndex * stepAng;
    const sx = Math.cos(aStop) * dialSize * 0.94;
    const sy = Math.sin(aStop) * dialSize * 0.94;

    // Accent/core click sparks from the active detent notch.
    const countAccent = sparkTotal > 0 ? Math.max(1, Math.ceil(sparkTotal * 0.55)) : 0;
    const countBrass = sparkTotal > 0 ? Math.max(0, sparkTotal - countAccent) : 0;
    fx.sprites({
      name: 'sparks',
      at: tClick,
      dur: fx.duration,
      sprite: 'spark',
      count: countAccent,
      life: [0.24, 0.38],
      from: { shape: 'disc', r: dialSize * 0.08, at: [sx, sy] },
      dir: aStop,
      spread: 1.5,
      speed: [0.9 * sizeRatio, 2.0 * sizeRatio],
      drag: 2.4,
      gravity: 4.5,
      size: [0.055 * (pixel ? 0.8 : 1) * sizeRatio, 0.095 * (pixel ? 0.85 : 1) * sizeRatio],
      aspect: pixel ? [1, 1.3] : [1.8, 3.0],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'accent'],
      glow: soft ? 0.85 : 0,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
    if (countBrass > 0) {
      fx.sprites({
        name: 'sparks',
        at: tClick,
        dur: fx.duration,
        sprite: 'mote',
        count: countBrass,
        life: [0.26, 0.42],
        from: { shape: 'disc', r: dialSize * 0.08, at: [sx, sy] },
        dir: aStop,
        spread: 1.9,
        speed: [0.6 * sizeRatio, 1.5 * sizeRatio],
        drag: 2.0,
        gravity: 4.8,
        size: [0.05 * sizeRatio, 0.085 * sizeRatio],
        sizeOver: fall(0.3),
        ...(flat ? {} : { alphaOver: fall(0.4) }),
        color: ['core', brass],
        glow: soft ? 0.75 : 0,
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    }

    // Crisp metallic click sound + brief chime + gentle tactile detent feel at each stop arrival.
    fx.sound('coin', { at: tClick, pitch: 1.15 + 0.1 * (stopIndex % 3), volume: 0.48 });
    fx.sound('sparkle', { at: tClick + 0.03, pitch: 1.05 + 0.08 * (stopIndex % 3), volume: 0.22 });
    if (!calm) {
      fx.feel({ at: tClick, shake: 0.035, zoom: 0.01 });
    }
  }

  // Closing settle ring and soft click-shut sound when stopped.
  if (soft) {
    fx.shape(ring, {
      name: 'clickRing',
      when: 'stop',
      dur: 0.24,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: keys([0, 0.75], [0.3, 0.55], [1, 0]),
      p: { radius: ramp(ringStartUv, ringStartUv * 1.16, ease.outCubic), width: ramp(baseBand * 0.9, 0.008, ease.out) },
    });
  } else {
    fx.shape(solidRing, {
      name: 'clickRing',
      when: 'stop',
      dur: 0.22,
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(ringStartUv, ringStartUv * 1.14, ease.outCubic), width: ramp(baseBand * fx.look.chunk, 0, ease.out) },
    });
  }
  fx.sound('pop', { when: 'stop', volume: 0.55, pitch: 1.1 });
  if (!calm) fx.feel({ when: 'stop', shake: 0.03 });
}

export default defineEffect({
  id: 'ui.mood-weather-dial',
  title: 'Mood Weather Dial',
  category: 'ui',
  kind: 'hud',
  objects: ['card', 'dial'],
  use: 'A tactile brass weather dial on a soft rounded card whose pointer swings between sun, cloud and rain stops with a crisp click and a brief ring of light.',
  find: {
    en: ['mood dial', 'weather dial', 'brass dial', 'detent click', 'ui selector', 'rotary dial', 'sun cloud rain', 'barometer dial'],
    zh: ['天气转盘', '心情旋钮', '黄铜表盘', '刻度点击', '界面选择器'],
  },
  events: ['ui.target'],
  timing: 'reactive',
  duration: 2,
  release: 0.45,
  attack: 0,
  extent: 2.1,
  extentMax: 3.4,
  elemental: true,
  params: {
    detentCount: { default: 3, min: 2, max: 6, about: 'Number of equal-turn weather icon stops around the brass dial, rounded from 2 to 6.' },
    clickGlow: { default: 1, min: 0.2, max: 2, about: 'Brightness and bloom reach of the ring of light and active icon highlight on each detent click.' },
    dialStiffness: { default: 1, min: 0.3, max: 2.4, about: 'Detent spring stiffness: low drags wide with a gentle overshoot, high snaps tautly from stop to stop.' },
    dialSize: { default: 1.15, min: 0.65, max: 1.75, about: 'Radius of the round brass dial in units; the card, rings and sparks scale with it.' },
    cardMargin: { default: 1.32, min: 1.12, max: 1.55, about: 'Size of the rounded backing card relative to the dial radius; 1.12 hugs the rim, 1.55 gives a wide mat.' },
    bezelWidth: { default: 0.16, min: 0.08, max: 0.28, about: 'Thickness of the knurled brass bezel around the dial face, as a share of the dial radius.' },
    arcWidth: { default: 0.11, min: 0.04, max: 0.22, about: 'Width of the luminous drag arc ribbon sweeping behind the pointer, in units.' },
    sparkCount: { default: 8, min: 0, max: 16, about: 'Click sparks popped from the active detent notch on each stop arrival; 0 for none.' },
  },
  variants: {
    barometer: {
      about: 'A heavy antique brass barometer dial with six fine stops, a thick bezel and taut high-stiffness clicks.',
      colors: ['#e3b24c', '#5b6673', '#ff8c42'],
      params: { detentCount: 6, bezelWidth: 0.25, dialStiffness: 2.1, cardMargin: 1.48, sparkCount: 12 },
      pitch: 0.85,
    },
    pastel: {
      about: 'A sunlit pastel dial on a soft lavender card with springy slow turns and wide soft click rings.',
      colors: ['#ffd66b', '#8d86b8', '#6ee7d8'],
      params: { dialStiffness: 0.45, clickGlow: 1.65, arcWidth: 0.16, sparkCount: 5 },
      speed: 0.75,
      volume: 0.7,
    },
    stormy: {
      about: 'A moody rain-cloud dial in cool slate and cyan with four stops, brisk clicks and bright rim sparks.',
      colors: ['#68a8d8', '#3c4d66', '#8cf4ff'],
      params: { detentCount: 4, clickGlow: 1.8, sparkCount: 14, bezelWidth: 0.12 },
      speed: 1.25,
      pitch: 1.15,
    },
    mini: {
      about: 'A compact pocket dial hugging its card tightly with gentle clicks, for a corner HUD widget.',
      params: { dialSize: 0.72, cardMargin: 1.14, bezelWidth: 0.13, sparkCount: 4, arcWidth: 0.06 },
      volume: 0.65,
      shake: 0.4,
    },
    compassNeedle: {
      about: 'A red compass needle swings clockwise between four bearings on a round steel dial.',
      colors: ['#63849c', '#243848', '#ff3026'],
      params: { detentCount: 4, dialStiffness: 0.3, bezelWidth: 0.14, clickGlow: 0.2, dialSize: 1.35 },
      parts: {
        dial: { colors: ['#88a5b9', '#455b68', '#394a57'] },
        card: { off: true }, dragArc: { off: true }, clickRing: { off: true }, sparks: { off: true },
      },
      speed: 0.7,
      volume: 0,
      shake: 0,
    },
    minimal: {
      about: 'A bare floating brass dial with the backing card and click sparks switched off.',
      parts: { card: { off: true }, sparks: { off: true } },
      params: { bezelWidth: 0.11, clickGlow: 0.85 },
    },
  },
  source: 'mood-weather-dial/sunstop-brass-dial-click',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
