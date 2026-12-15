import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  beepPulse,
  lcdBacklight,
  sevenSegDisplay,
  thermometerCase,
} from '../../shapes/light-digital-thermometer-beep-glow.ts';

type Params =
  | 'segmentSpeed'
  | 'fillHue'
  | 'afterglow'
  | 'backlightGlow'
  | 'unitSize'
  | 'beepReach'
  | 'segmentThick'
  | 'moteCount';

const ASPECT = 1.92;

function make(fx: Fx<Params>, calm: boolean): void {
  const U = fx.p.unitSize;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const segSpeed = fx.p.segmentSpeed;
  const fillHue = fx.p.fillHue;
  const afterglow = fx.p.afterglow;
  const blGlow = fx.p.backlightGlow;
  const beepReach = fx.p.beepReach;
  const segThick = fx.p.segmentThick;
  const big = U / 1.25;

  const halfH = 0.88 * U * k;
  const halfW = halfH * ASPECT;

  // World coordinates matching the thermometer shape's internal layout.
  const lcdX = 0.14 * halfH;
  const spkX = 1.32 * halfH;
  const spkY = -0.02 * halfH;

  // Time (seconds) when the final 7-segment bar ignites and the readout locks with a beep.
  const lockAt = Math.min(1.06, Math.max(0.36, 0.74 / segSpeed));
  const durMain = 1.74;
  const lockU = lockAt / durMain;

  // Sequential segment fill progress 0..1.12 as bars light one by one from left to right.
  const progAt = (u: number): number => clamp01((u - 0.06) / Math.max(0.16, lockU - 0.06)) * 1.12;
  // Afterglow settles softly once all segments have lit.
  const settleAt = (u: number): number => ease.inOut(clamp01((u - lockU) / 0.34));
  // Short lock flash on the bezel & speaker button right when the reading settles.
  const lockFlashAt = (u: number): number => {
    const dt = (u - lockU) * durMain;
    if (dt < 0 || dt > 0.32) return 0;
    return bump(0.25)(dt / 0.32);
  };
  const scanXAt = (u: number): number => -0.45 + 1.15 * ease.out(clamp01((u - 0.06) / Math.max(0.16, lockU - 0.06)));

  const flatScale = (u: number): number => keys([0, 0.15], [0.09, 1], [0.8, 1], [0.92, 0])(u);
  const softScale = (u: number): number =>
    0.92 + 0.08 * ease.outCubic(clamp01(u / 0.14)) - 0.04 * ease.in(clamp01((u - 0.82) / 0.18));

  // 1. Soft rectangular LCD backlight halo radiating past the bezel (plus host light).
  const blScale = 1 + 0.1 * (blGlow - 1);
  const blPad = 1.42;
  fx.shape(lcdBacklight, {
    name: 'backlight',
    dur: durMain,
    size: flat
      ? [(u) => halfW * blScale * flatScale(u), (u) => halfH * blPad * blScale * flatScale(u)]
      : [(u) => halfW * blScale * softScale(u), (u) => halfH * blPad * blScale * softScale(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: flat
      ? keys([0, 1], [0.91, 1], [0.93, 0])
      : keys([0, 0], [0.1, 0.9], [0.78, 0.85], [0.94, 0]),
    glow: flat ? 0.2 : 0.85,
    p: {
      strength: (u) => blGlow * (0.48 + 0.52 * ease.out(clamp01(u / Math.max(0.22, lockU))) + 0.32 * lockFlashAt(u)),
      fillHue,
      scanX: calm ? 0.14 : scanXAt,
      solid: flat ? 1 : 0,
      chunk,
      pad: blPad,
    },
  });
  fx.light({
    name: 'backlight',
    dur: durMain,
    pos: [lcdX, 0],
    color: 'primary',
    intensity: (u) => (0.45 + 0.9 * blGlow) * keys([0, 0], [0.16, 1], [0.76, 0.85], [0.95, 0])(u),
    radius: U * 2.2 * blScale,
  });

  // 2. Handheld digital thermometer casing with tapered left probe, recessed LCD window, button & speaker grille.
  fx.shape(thermometerCase, {
    name: 'housing',
    dur: durMain,
    size: flat
      ? [(u) => halfW * flatScale(u), (u) => halfH * flatScale(u)]
      : [(u) => halfW * softScale(u), (u) => halfH * softScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: flat
      ? keys([0, 1], [0.91, 1], [0.93, 0])
      : keys([0, 0], [0.09, 1], [0.78, 1], [0.94, 0]),
    glow: flat ? 0.12 : 0.32,
    p: {
      backlight: (u) => blGlow * (0.6 + 0.4 * ease.out(clamp01(u / Math.max(0.2, lockU)))),
      fillHue,
      solid: flat ? 1 : 0,
      chunk,
      lockFlash: calm ? 0 : lockFlashAt,
    },
  });

  // 3. Seven-segment LCD readout ("36.8°") lighting up one by one from left to right with trailing afterglow.
  fx.shape(sevenSegDisplay, {
    name: 'segments',
    dur: durMain,
    size: flat
      ? [(u) => halfW * flatScale(u), (u) => halfH * flatScale(u)]
      : [(u) => halfW * softScale(u), (u) => halfH * softScale(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: flat
      ? keys([0, 1], [0.91, 1], [0.93, 0])
      : keys([0, 0], [0.08, 1], [0.78, 1], [0.94, 0]),
    glow: flat ? 0.25 : 0.92,
    p: {
      progress: progAt,
      afterglow,
      fillHue,
      thick: segThick,
      settle: settleAt,
      solid: flat ? 1 : 0,
      chunk,
    },
  });

  // 4. Confirmation beep ring pulsing outward from the speaker grille right as the display settles.
  const pulseDur = Math.min(0.62, 1.72 - lockAt);
  const pulseSize = (0.34 + 0.32 * beepReach) * U * k;
  fx.shape(beepPulse, {
    name: 'beepGlow',
    at: lockAt,
    dur: Math.max(0.36, pulseDur),
    pos: [spkX, spkY],
    size: pulseSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat
      ? keys([0, 1], [0.88, 1], [0.92, 0])
      : keys([0, 0], [0.14, 0.95], [0.68, 0.78], [0.94, 0]),
    glow: flat ? 0.22 : 0.92,
    p: {
      radius: ramp(0.16, 0.9, ease.outCubic),
      width: (u) => (flat ? 0.14 : 0.11) * keys([0, 0.35], [0.22, 1], [0.74, 0.45], [0.9, 0])(u),
      solid: flat ? 1 : 0,
    },
  });

  // 5. Three curved sound-wave beep arcs radiating rightward from the speaker grille in sync with the double beep.
  const arcBaseW = (flat ? 0.118 : 0.088) * Math.sqrt(big) * (0.74 + 0.26 * beepReach) * k;
  const maxArcR = (0.28 + 0.34 * beepReach) * U * k;
  for (let i = 0; i < 3; i += 1) {
    const startAt = Math.min(1.24, lockAt + i * 0.1);
    const arcDur = Math.max(0.32, Math.min(0.48, 1.72 - startAt));
    const spreadAng = (calm ? 0.58 : 0.78 + i * 0.14);
    fx.ribbon({
      name: 'beepArcs',
      at: startAt,
      dur: arcDur,
      segments: 16,
      path: (s, u) => {
        const r = (0.14 * U * k) + maxArcR * (0.28 + 0.72 * ease.outCubic(u)) * (0.72 + i * 0.16);
        const a = (s - 0.5) * spreadAng * 2.0;
        return [spkX + Math.cos(a) * r, spkY + Math.sin(a) * r];
      },
      head: keys([0, 0.2], [0.2, 1], [0.85, 1], [0.95, 1]),
      tail: keys([0, 0], [0.65, 0.05], [0.94, 1], [1, 1]),
      width: (u) => arcBaseW * (1 - i * 0.14) * keys([0, 0.2], [0.22, 1], [0.74, 0.6], [0.92, 0])(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: i === 1 ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0], [0.16, 0.94], [0.72, 0.8], [0.94, 0]),
      glow: flat ? 0.25 : 0.92,
    });
  }

  // 6. Buoyant backlit dust motes rising above the LCD (negative gravity) + crisp beep glints (downward gravity).
  if (fx.p.moteCount >= 1) {
    const count = fx.p.moteCount * fx.intensity;
    fx.sprites({
      name: 'glowMotes',
      at: 0.12,
      emit: 0.82,
      sprite: 'mote',
      count: count * 0.55,
      life: [0.34, 0.62],
      from: { shape: 'line', from: [lcdX - 0.55 * halfH, 0.18 * halfH], to: [lcdX + 0.55 * halfH, 0.18 * halfH] },
      dir: Math.PI * 0.5,
      spread: 0.8,
      speed: [0.22 * big, 0.58 * big],
      gravity: -2.0 * (0.7 + 0.3 * blGlow),
      drag: 1.6,
      wobble: calm ? undefined : { amp: 0.08 * big, freq: 4.0 },
      size: [0.06 * big * (0.8 + 0.2 * blGlow), 0.115 * big * (0.8 + 0.2 * blGlow)],
      sizeOver: bump(0.35),
      alphaOver: flat ? undefined : bump(0.35),
      color: ['accent', 'primary', 'core'],
      glow: flat ? 0.3 : 0.92,
    });
    // Tiny chime glints popping from the speaker grille on lock under real downward gravity (floor-responsive!).
    fx.sprites({
      name: 'glowMotes',
      at: lockAt,
      emit: 0.24,
      sprite: 'spark',
      count: count * 0.45,
      life: [0.24, 0.46],
      from: { shape: 'point', at: [spkX, spkY] },
      dir: 0.1,
      spread: 1.4,
      speed: [0.65 * big * (0.65 + 0.35 * beepReach), 1.65 * big * (0.65 + 0.35 * beepReach)],
      gravity: 4.8,
      drag: 2.6,
      size: [0.055 * big, 0.095 * big],
      aspect: pixel ? [1.2, 1.7] : [1.8, 3.0],
      sizeOver: fall(0.28),
      alphaOver: flat ? undefined : fall(0.4),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.35 : 0.95,
    });
  }

  // Crisp segment tick & classic double-beep audio + subtle lock feel.
  fx.sound('pop', { at: 0.14, pitch: 1.35, volume: 0.26 });
  fx.sound('sparkle', { at: lockAt, pitch: 1.52, volume: 0.48 });
  fx.sound('sparkle', { at: Math.min(1.5, lockAt + 0.14), pitch: 1.58, volume: 0.42 });
  if (!calm) {
    fx.feel({ at: lockAt, shake: 0.03, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'light.digital-thermometer-beep-glow',
  title: 'Digital Thermometer Beep Glow',
  category: 'light',
  use: 'Seven-segment bars of a backlit digital thermometer readout ignite one by one from left to right with trailing afterglow before locking with a crisp beep glow.',
  find: {
    en: [
      'digital thermometer beep glow',
      'seven segment display',
      'lcd readout',
      'thermometer beep',
      'segment fill',
      'digital afterglow',
      'backlight glow',
      'medical readout',
    ],
    zh: ['电子体温计', '七段数码管', '液晶读数', '蜂鸣提示光', '背光余晖', '数字温度计'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 1.85,
  extent: 2.5,
  // At max unitSize (1.75), beepReach (1.85), backlightGlow (2), casing, beep arcs and motes stay inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  source: 'digital-thermometer-beep-glow/dgt-lcd-digit-segment-fill',
  params: {
    segmentSpeed: {
      default: 1,
      min: 0.45,
      max: 2.2,
      about: 'How fast the seven-segment LCD bars light up one by one from left to right.',
    },
    fillHue: {
      default: 0.5,
      min: 0,
      max: 1,
      about: 'Shifts the lit segment and afterglow colour balance between the main and accent roles.',
    },
    afterglow: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Strength and persistence of the luminous afterglow trailing each newly lit segment.',
    },
    backlightGlow: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Brightness and spread of the LCD backlight halo around the thermometer bezel.',
    },
    unitSize: {
      default: 1.25,
      min: 0.72,
      max: 1.75,
      about: 'Scale of the digital thermometer casing and seven-segment readout in units.',
    },
    beepReach: {
      default: 1,
      min: 0.4,
      max: 1.85,
      about: 'Reach and prominence of the confirmation beep arcs radiating from the speaker.',
    },
    segmentThick: {
      default: 1,
      min: 0.6,
      max: 1.55,
      about: 'Thickness of the chamfered seven-segment LCD bars.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Backlit dust motes and speaker chime glints around the thermometer; 0 for none.',
    },
  },
  variants: {
    bedsideGreen: {
      about: 'Classic home thermometer with a gentle mint-green LCD backlight and calm bedtime beep.',
      colors: ['#4eff9e', '#1c4d3e', '#b8ff6e', '#f2fff7'],
      params: { backlightGlow: 1.45, afterglow: 1.35, segmentSpeed: 0.85, fillHue: 0.35 },
    },
    feverAlert: {
      about: 'Urgent warm-amber and crimson readout that climbs quickly with bold pulsing beep arcs.',
      colors: ['#ff5a36', '#7a1f24', '#ffd047', '#fff6e0'],
      params: {
        segmentSpeed: 1.95,
        beepReach: 1.7,
        afterglow: 1.65,
        segmentThick: 1.35,
        fillHue: 0.75,
        moteCount: 22,
      },
      speed: 1.15,
    },
    nightDim: {
      about: 'Quiet low-glow midnight readout in cool teal with slow segment climb and no loose motes.',
      colors: ['#38d9ff', '#1b3152', '#7098ff', '#e8faff'],
      params: { backlightGlow: 0.55, segmentSpeed: 0.55, beepReach: 0.55, moteCount: 0, fillHue: 0.25 },
      parts: { glowMotes: { off: true } },
      speed: 0.85,
    },
    pocketMini: {
      about: 'Compact bright violet-cyan readout with chunky bold digits and crisp confirmation arcs.',
      colors: ['#a875ff', '#3c256e', '#52ffe8', '#ffffff'],
      params: { unitSize: 0.82, segmentThick: 1.45, fillHue: 0.85, beepReach: 1.25 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
