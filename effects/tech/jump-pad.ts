import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { jumpPadColumn, jumpPadPlate, jumpPadRing } from '../../shapes/jump-pad.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'height' | 'ringCount' | 'padRadius' | 'columnWidth' | 'taper' | 'streaks' | 'motes' | 'ringSpeed';

// 0.1 s rapid upward launch + 0.8 s fade & mote breakup = 0.9 s total.
const DURATION = 0.9;
const ROOM = 1.18;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion versions so parts, colours and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const ringCount = Math.round(fx.p.ringCount);
  const padR = fx.p.padRadius;
  const colW = fx.p.columnWidth;
  const taper = fx.p.taper;
  const streakCount = Math.round(fx.p.streaks * fx.intensity * (calm ? 0.45 : 1));
  const moteCount = Math.round(fx.p.motes * fx.intensity * (calm ? 0.5 : 1));
  const ringSpd = calm ? Math.min(0.8, fx.p.ringSpeed) : fx.p.ringSpeed;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next() * 0.52;

  // ---- 1. Launch pad plate flashing on the floor at (0, 0), space: 'ground'.
  const plateQuad = padR * ROOM;
  fx.shape(jumpPadPlate, {
    name: 'pad',
    space: 'ground',
    pos: [0, 0],
    dur: 0.56,
    size: flat
      ? keys([0, plateQuad * 0.82], [0.14, plateQuad * 1.06], [0.66, plateQuad], [0.86, 0], [1, 0])
      : keys([0, plateQuad * 0.86], [0.16, plateQuad * 1.06], [1, plateQuad * 0.9]),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.9,
    alpha: flat ? 1 : keys([0, 1], [0.55, 0.82], [0.94, 0], [1, 0]),
    p: {
      radius: 0.72,
      width: Math.min(0.22, 0.14 * Math.sqrt(chunk)),
      flash: keys([0, 1], [0.22, 0.85], [0.55, 0], [1, 0]),
      phase,
    },
  });

  // Floor ignition shockwave ring snapping outward around the pad on launch.
  const waveQuad = padR * 1.35 * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pad',
      space: 'ground',
      pos: [0, 0],
      dur: 0.34,
      size: keys([0, waveQuad], [0.86, waveQuad], [0.96, 0], [1, 0]),
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => (0.35 + 0.58 * ease.outCubic(u)) / ROOM,
        width: keys([0, 0.15 / ROOM], [0.7, 0.06 / ROOM], [0.86, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pad',
      space: 'ground',
      pos: [0, 0],
      dur: 0.34,
      size: waveQuad,
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.95], [0.4, 0.65], [0.92, 0], [1, 0]),
      p: {
        radius: (u) => (0.35 + 0.58 * ease.outCubic(u)) / ROOM,
        width: ramp(0.14 / ROOM, 0.04 / ROOM, ease.out),
        bloom: 0.95,
      },
    });
  }

  // ---- 2. Tall narrowing launch column shooting up in 0.1 s and breaking apart upward over 0.8 s.
  const colHalfW = padR * colW * 1.02;
  const colHalfH = H * 0.53;
  const colDur = flat ? 0.68 : 0.8;
  const riseEnd = calm ? 0.24 : 0.13;
  fx.shape(jumpPadColumn, {
    name: 'column',
    pos: [0, H * 0.5],
    dur: colDur,
    size: flat
      ? [
          keys([0, colHalfW], [0.78, colHalfW], [0.92, 0], [1, 0]),
          keys([0, colHalfH], [0.78, colHalfH], [0.92, 0], [1, 0]),
        ]
      : [colHalfW, colHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: flat ? 0 : 0.92,
    alpha: flat ? 1 : keys([0, 0.96], [0.16, 1], [0.68, 0.48], [0.94, 0], [1, 0]),
    p: {
      rise: (u) => ease.outCubic(clamp01(u / riseEnd)),
      cut: (u) => (u <= riseEnd ? 0 : ease.inOut(clamp01((u - riseEnd) / (0.9 - riseEnd)))),
      width: 0.58,
      taper,
      flow: (u) => (calm ? u * 1.2 : u * 3.8),
    },
  });

  // ---- 3. Energy rings travelling up the length of the column, narrowing as they climb.
  if (ringCount > 0) {
    const baseDur = clamp01(0.42 / Math.max(0.5, ringSpd)) * 0.85 + 0.24;
    const ringDur = Math.min(0.6, Math.max(0.28, baseDur));
    const maxStart = Math.max(0.04, 0.74 - ringDur);
    const stagger = ringCount > 1 ? Math.min(0.095, maxStart / (ringCount - 1)) : 0;

    for (let i = 0; i < ringCount; i += 1) {
      const startAt = calm ? 0.04 : 0.02 + i * stagger;
      const dur = Math.min(ringDur, 0.78 - startAt);
      const steadyFrac = (i + 0.6) / (ringCount + 0.35);

      const yAt = (u: number): number => {
        if (calm) return H * (0.1 + 0.76 * steadyFrac + 0.06 * u);
        return H * (0.06 + 0.86 * ease.outCubic(u));
      };
      const radAt = (u: number): number => {
        const climb = calm ? steadyFrac : ease.outCubic(u);
        const narrow = 1 - taper * 0.54 * climb;
        const shrinkEnd = flat ? keys([0, 1], [0.8, 1], [0.94, 0], [1, 0])(u) : 1;
        return padR * colW * (0.96 * narrow + 0.18) * 1.24 * shrinkEnd;
      };

      fx.shape(jumpPadRing, {
        name: 'rings',
        at: startAt,
        dur,
        pos: (u) => [0, yAt(u)],
        size: [(u) => radAt(u), (u) => radAt(u) * (flat ? 0.44 : 0.38)],
        color: 'accent',
        color2: 'core',
        color3: 'secondary',
        glow: flat ? 0 : 0.98,
        alpha: flat ? 1 : keys([0, 0.25], [0.12, 1], [0.65, 0.78], [0.94, 0], [1, 0]),
        p: {
          radius: 0.58,
          width: flat
            ? keys([0, 0.24], [0.65, 0.18], [0.8, 0.05], [0.84, 0], [1, 0])
            : ramp(0.19, 0.08, ease.out),
          bloom: 0.95,
        },
      });
    }
  }

  // ---- 4. Fast vertical streaks racing up inside the launch column (buoyant negative gravity for forces-kept).
  if (streakCount > 0) {
    fx.sprites({
      name: 'streaks',
      sprite: 'spark',
      at: 0.01,
      count: streakCount,
      emit: calm ? 0.24 : 0.16,
      life: [0.22, 0.36],
      from: { shape: 'line', from: [-padR * colW * 0.42, 0.06], to: [padR * colW * 0.42, 0.06] },
      dir: UP,
      spread: 0.08,
      speed: calm ? [H * 1.4, H * 2.1] : [H * 2.3, H * 3.4],
      gravity: -1.2,
      drag: 2.2,
      rot: 'velocity',
      aspect: [3.2, 5.4],
      size: [0.052, 0.078],
      sizeOver: pix
        ? keys([0, 0.5], [0.16, 1], [0.7, 0.85], [1, 0])
        : keys([0, 0.4], [0.15, 1], [0.7, 0.75], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.32),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 5. Drifting motes breaking off the top of the column as it dissipates over 0.8 s.
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.14,
      count: moteCount,
      emit: 0.24,
      life: [0.32, 0.48],
      from: { shape: 'box', w: padR * colW * 1.1, h: H * 0.34, at: [0, H * 0.84] },
      dir: UP,
      spread: 1.7,
      speed: [0.38, 0.92],
      gravity: -0.78,
      drag: 1.75,
      wobble: { amp: 0.13, freq: 1.4 },
      size: [0.072, 0.125],
      sizeOver: pix
        ? keys([0, 0.45], [0.18, 1], [0.74, 0.82], [1, 0])
        : keys([0, 0.3], [0.16, 1], [0.75, 0.74], [1, 0.08]),
      alphaOver: flat ? undefined : fade(0.1, 0.36),
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 6. Dynamic lighting: bright floor ignition + rising column light.
  fx.light({
    name: 'light',
    pos: [0, 0.1],
    dur: 0.55,
    color: 'primary',
    intensity: keys([0, 1.8], [0.18, 1.2], [1, 0]),
    radius: 2.2 + padR * 1.5,
  });
  fx.light({
    name: 'light',
    at: 0.04,
    pos: [0, H * 0.58],
    dur: 0.74,
    color: 'accent',
    intensity: keys([0, 0], [0.14, 1.25], [1, 0]),
    radius: 1.8 + H * 0.65,
  });

  // ---- Audio & launch impulse feel.
  fx.sound('rise', { at: 0, volume: 0.72, pitch: 1.08 });
  fx.sound('whoosh', { at: 0.04, volume: 0.55, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.16, volume: 0.34, pitch: 1.25 });
  fx.feel({ at: 0, shake: 0.14, zoom: 0.035 });
}

export default defineEffect({
  id: 'tech.jump-pad',
  title: 'Jump pad',
  category: 'tech',
  use: 'A launch pad fires a character high into the air: place it on the pad at floor level when triggered.',
  find: {
    en: ['jump pad', 'launch pad', 'boost pad', 'spring pad', 'bounce pad', 'launch beam', 'grav lift', 'catapult'],
    zh: ['跳跃板', '弹射板', '加速台', '起跳光柱', '弹跳台', '科技跳板', '引力柱'],
  },
  events: ['jump'],
  timing: 'once',
  duration: DURATION,
  extent: 2.7,
  center: [0, 1.3],
  // At height 5.2 + motes (~5.6, 4.3 above center 1.3) and padRadius 1.6 * 1.35 * 1.18 = 2.55 (-2.55, 3.85 below center).
  extentMax: 4.8,
  elemental: true,
  source: 'platformers/column-of-launch-light',
  params: {
    height: { default: 3.2, min: 1.6, max: 5.2, about: 'Height the launch light column shoots upward from the pad, in units.' },
    ringCount: {
      default: 3,
      min: 0,
      max: 6,
      about: 'Number of energy rings travelling up the length of the column; 0 for none. Rounded to a whole number.',
    },
    padRadius: { default: 0.9, min: 0.45, max: 1.6, about: 'Radius of the glowing launch pad ring on the floor, in units.' },
    columnWidth: { default: 1, min: 0.5, max: 1.65, about: 'Width of the rising light column relative to the floor pad.' },
    taper: {
      default: 0.65,
      min: 0.25,
      max: 0.9,
      about: 'How sharply the column narrows toward the top: 0.25 stays nearly straight, 0.9 narrows to a fine tip.',
    },
    streaks: { default: 14, min: 0, max: 36, about: 'Fast vertical light streaks racing up inside the column; 0 for none.' },
    motes: { default: 18, min: 0, max: 44, about: 'Drifting motes breaking off the top of the column as it fades; 0 for none.' },
    ringSpeed: { default: 1, min: 0.55, max: 1.6, about: 'How fast the energy rings climb the column, relative to normal speed.' },
  },
  variants: {
    superBoost: {
      about: 'A towering high-energy overdrive launch with five rapid rings, a wide bright pad and dense streaks.',
      colors: ['#00f0ff', '#1e4bff', '#ffe047'],
      params: { height: 4.8, ringCount: 5, padRadius: 1.25, streaks: 28, motes: 32 },
    },
    miniHop: {
      about: 'A compact low bounce pad: short column, tight floor ring, two quick rings and light motes.',
      params: { height: 1.9, ringCount: 2, padRadius: 0.6, columnWidth: 0.75, streaks: 8, motes: 10 },
    },
    plasma: {
      about: 'A broad electric magenta-violet thruster beam with four fast rings and heavy upward streaks.',
      colors: ['#ff2d95', '#6b12b8', '#7cf7ff'],
      params: { columnWidth: 1.45, taper: 0.4, ringCount: 4, ringSpeed: 1.35, streaks: 24 },
    },
    emerald: {
      about: 'A glowing bio-tech launch spring in bright emerald with slow climbing rings and abundant floating motes.',
      colors: ['#32ff7e', '#0a6e42', '#d2ff4d'],
      params: { ringSpeed: 0.7, motes: 38, streaks: 10, taper: 0.75 },
    },
    clean: {
      about: 'A crisp minimalist launch column and floor pad flash with two sharp rings and no streaks or motes.',
      params: { ringCount: 2, streaks: 0, motes: 0, columnWidth: 0.85 },
      parts: { streaks: { off: true }, motes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
