import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ccStatusHalo, ledBarGraph, sevenSegmentShutter } from '../../shapes/tech-bench-supply-cc-switch.ts';

type Params =
  | 'radius'
  | 'flickerDepth'
  | 'segmentGap'
  | 'refreshRate'
  | 'barCount'
  | 'barWidth'
  | 'haloWidth'
  | 'sparks';

// Two seconds: exact whole frames in both 15 fps toon (30) and 12 fps pixel (24), so the shutter loop never stutters.
const PERIOD = 2;
// Opening trip-in duration; standing layers begin here so the hand-off is seamless in every theme.
const OPEN = 0.22;
// Release window after stop().
const RELEASE = 0.45;
// Rings that expand past the bezel use a larger quad so soft bloom never clips into flat sides.
const ROOM = 1.24;

/** Shared shrink-shut close curve: slight snap-out pop, then clean collapse to 0 well before release ends. */
function closeSnap(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.07 * ease.out(e / 0.12);
    if (e >= 0.58) return 0;
    const s = 1.07 * (1 - ease.inCubic((e - 0.12) / (0.58 - 0.12)));
    // Flat themes snap completely off once small so no lone ink hairline or stray pixel scrap lingers.
    return flat && s < 0.32 ? 0 : s;
  };
}

/** Thickness holds bold during the pop and drops cleanly to 0 before the release finishes. */
const closeThick = keys([0, 1], [0.24, 1.06], [0.56, 0], [1, 0]);

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const quad = 1.15 * R;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Live reactive load pressure (0.2..2, default 1) from handle.set('load', value).
  const load = (): number => Math.max(0.2, Math.min(2, fx.input('load', 1)));

  const cycles = calm ? 1 : Math.round(fx.p.refreshRate);
  const bars = Math.round(fx.p.barCount);
  const phase = fx.rand.next();
  const baseDepth = calm ? fx.p.flickerDepth * 0.35 : fx.p.flickerDepth;
  const weight = flat ? Math.min(1.22, 1 + 0.25 * (chunk - 1)) : 1;
  const bezelW = 0.044 * fx.p.haloWidth * Math.sqrt(chunk);
  const shut = closeSnap(flat);

  const grow = (u: number): number => 0.36 + 0.64 * ease.outBack(u);
  const introAlpha = flat ? 1 : fade(0.06, 0);

  // ---- Active status halo: backdrop aura (soft themes only) + chamfered octagonal instrument bezel.
  if (soft) {
    fx.shape(glow, {
      name: 'halo', loop: false, dur: OPEN, size: R * 1.15, color: 'secondary', color2: 'primary', glow: 0.75,
      alpha: (u) => 0.26 * ease.out(u), p: { radius: 0.95, power: 1.9 },
    });
    fx.shape(glow, {
      name: 'halo', at: OPEN, size: R * 1.18, color: 'secondary', color2: 'primary', glow: 0.75,
      alpha: (u) => (0.2 + 0.12 * pulse(1)(u)) * Math.min(1.3, 0.65 + 0.35 * load()),
      p: { radius: 0.96, power: 1.9 },
      close: { size: shut, alpha: keys([0, 1], [0.56, 0], [1, 0]) },
    });
  }

  fx.shape(ccStatusHalo, {
    name: 'halo', loop: false, dur: OPEN, size: (u) => quad * grow(u), color: 'secondary', color2: 'primary', color3: 'core',
    glow: 0.65, alpha: introAlpha,
    p: { radius: 0.85, width: bezelW, pulse: ramp(1.4, 1, ease.out), sweep: 0, phase, thick: ramp(0.55, 1, ease.out) },
  });
  fx.shape(ccStatusHalo, {
    name: 'halo', at: OPEN, size: quad, color: 'secondary', color2: 'primary', color3: 'core',
    glow: 0.65,
    p: {
      radius: 0.85,
      width: bezelW,
      pulse: (u) => (0.55 + 0.45 * pulse(1)(u)) * Math.min(1.4, 0.6 + 0.4 * load()),
      sweep: calm ? 0 : 1,
      phase,
      thick: 1,
    },
    close: { size: shut, p: { thick: closeThick } },
  });

  // ---- Flanking pulsing LED limit bars (accent + core + primary base).
  fx.shape(ledBarGraph, {
    name: 'ledBars', loop: false, dur: OPEN, size: (u) => quad * grow(u), color: 'accent', color2: 'core', color3: 'primary',
    glow: 0.85, alpha: introAlpha,
    p: {
      bars,
      width: fx.p.barWidth,
      level: ramp(0.18, 0.82, ease.outCubic),
      pulseAmp: 0,
      cycles: 0,
      phase,
      thick: ramp(0.5, 1, ease.out),
      weight,
    },
  });
  fx.shape(ledBarGraph, {
    name: 'ledBars', at: OPEN, size: quad, color: 'accent', color2: 'core', color3: 'primary',
    glow: 0.85,
    p: {
      bars,
      width: fx.p.barWidth,
      level: () => Math.min(0.94, 0.42 + 0.36 * load()),
      pulseAmp: calm ? 0.08 : 0.24,
      cycles,
      phase,
      thick: 1,
      weight,
    },
    close: { size: shut, p: { thick: closeThick } },
  });

  // ---- Central seven-segment LED digit with multiplexed refresh shutter (primary + core + secondary recessed).
  fx.shape(sevenSegmentShutter, {
    name: 'segments', loop: false, dur: OPEN, size: (u) => quad * grow(u), color: 'primary', color2: 'core', color3: 'secondary',
    glow: 0.9, alpha: introAlpha,
    p: {
      gap: fx.p.segmentGap,
      depth: baseDepth,
      cycles: 0,
      phase,
      thick: ramp(0.55, 1, ease.out),
      scale: 1,
      weight,
    },
  });
  fx.shape(sevenSegmentShutter, {
    name: 'segments', at: OPEN, size: quad, color: 'primary', color2: 'core', color3: 'secondary',
    glow: 0.9,
    p: {
      gap: fx.p.segmentGap,
      depth: () => Math.min(0.96, baseDepth * (0.68 + 0.32 * load())),
      cycles,
      phase,
      thick: 1,
      scale: 1,
      weight,
    },
    close: { size: shut, p: { thick: closeThick } },
  });

  // ---- Trip surge ring on engage and release snap ring on stop.
  if (flat) {
    fx.shape(solidRing, {
      name: 'tripRing', loop: false, dur: 0.28, size: R * 1.42, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.32, 0.94, ease.outCubic), width: ramp(0.14, 0) },
    });
    fx.shape(solidRing, {
      name: 'tripRing', when: 'stop', dur: 0.2, size: R * 1.26, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.92, 0.26, ease.inOut), width: ramp(0.13, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'tripRing', loop: false, dur: 0.3, size: R * 1.35 * ROOM, color: 'accent', color2: 'core', glow: 1,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.28 / ROOM, 0.94 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(ring, {
      name: 'tripRing', when: 'stop', dur: 0.24, size: R * 1.24 * ROOM, color: 'accent', color2: 'core', glow: 0.9,
      alpha: fall(0.15, ease.out),
      p: { radius: ramp(0.9 / ROOM, 0.24 / ROOM, ease.inOut), width: ramp(0.12 / ROOM, 0.025 / ROOM, ease.out) },
    });
  }

  // ---- Relay contact spark ticks: opening engage burst, steady holding ticks, and release discharge snap.
  // Real gravity so sparks arc naturally and respond to a game's gravity, wind and floor options.
  const sparkCount = fx.p.sparks;
  const sparkScale = Math.sqrt(R);
  const sparkSize = pix ? keys([0, 0.6], [0.2, 1], [0.75, 0.7], [1, 0]) : fall(0.25);
  const sparkAlpha = pix ? undefined : fade(0.04, 0.35);

  // Opening relay engage spark burst.
  fx.sprites({
    name: 'sparks', loop: false, at: 0.03, sprite: 'spark', count: sparkCount * k, emit: 0.05, life: [0.22, 0.38],
    from: { shape: 'ring', r: R * 0.94 }, speed: [calm ? 1.1 * R : 2.3 * R, calm ? 2.0 * R : 3.9 * R],
    gravity: 4.5, drag: 4.0,
    size: [0.062 * sparkScale, 0.098 * sparkScale], aspect: pix ? [1.4, 2.2] : [2.6, 4.4],
    sizeOver: sparkSize, alphaOver: sparkAlpha,
    color: ['core', 'accent', 'primary'], glow: 1,
  });

  // Active relay contact ticks while constant-current limiting holds (max life 0.5 divides PERIOD = 2 exactly).
  fx.sprites({
    name: 'sparks', at: OPEN, sprite: 'spark', rate: sparkCount * 0.85 * fx.intensity, life: [0.25, 0.5],
    from: { shape: 'ring', r: R * 0.96 }, speed: [calm ? 0.7 * R : 1.6 * R, calm ? 1.4 * R : 2.9 * R],
    gravity: 4.2, drag: 3.4,
    size: [0.058 * sparkScale, 0.092 * sparkScale], aspect: pix ? [1.3, 2.1] : [2.3, 3.8],
    sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.75, 0.7], [1, 0]) : bump(0.22),
    alphaOver: sparkAlpha,
    color: ['core', 'accent', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.3, 0]) },
  });

  // Release snap spark ticks when the relay disengages (finishes together with the collapsing bezel).
  fx.sprites({
    name: 'sparks', when: 'stop', at: 0.01, sprite: 'spark', count: sparkCount * 0.8 * k, emit: 0.03,
    life: flat ? [0.11, 0.17] : [0.14, 0.22],
    from: { shape: 'ring', r: R * 0.88 }, speed: [calm ? 0.9 * R : 1.8 * R, calm ? 1.6 * R : 3.2 * R],
    gravity: 4.2, drag: 4.2,
    size: [0.058 * sparkScale, 0.092 * sparkScale], aspect: pix ? [1.3, 2.1] : [2.4, 3.8],
    sizeOver: sparkSize, alphaOver: sparkAlpha,
    color: ['core', 'primary', 'accent'], glow: 1,
  });

  // ---- Active status lamp light for lit hosts.
  fx.light({
    name: 'light', loop: false, dur: OPEN, color: 'primary',
    intensity: ramp(0.4, 1.15, ease.out), radius: R * 3.2,
  });
  fx.light({
    name: 'light', at: OPEN, color: 'primary',
    intensity: (u) => (0.75 + 0.25 * pulse(1)(u)) * Math.min(1.4, 0.6 + 0.4 * load()),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.68, 0], [1, 0]) },
  });

  // ---- Relay click sounds and subtle tactile feedback.
  fx.sound('zap', { volume: 0.65, pitch: 1.35 });
  fx.sound('charge', { loop: true, volume: 0.32, pitch: 0.92 });
  fx.sound('pop', { when: 'stop', volume: 0.55, pitch: 1.4 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.03 });
  }
}

export default defineEffect({
  id: 'tech.bench-supply-cc-switch',
  title: 'Bench Supply Limit Switch',
  category: 'tech',
  kind: 'hud',
  objects: [],
  source: 'bench-supply-cc-switch/seven-segment-flicker-shutter',
  use: 'A bench power supply indicator flickers cleanly as constant-current limiting trips, pulsing LED bars, relay spark ticks and an active status halo until released.',
  find: {
    en: [
      'bench supply', 'limit switch', 'constant current', 'seven segment', 'flicker shutter',
      'led bar', 'relay spark', 'overload indicator', 'power supply', 'tech gauge',
    ],
    zh: ['稳压电源', '限流开关', '恒流指示', '七段数码管', 'LED指示条', '继电器火花', '过载指示'],
  },
  events: ['charge.gather', 'ui.target'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 2.0,
  extentMax: 3.6,
  elemental: true,
  params: {
    radius: {
      default: 1, min: 0.6, max: 1.8,
      about: 'Half-size of the indicator assembly in units; 1 suits a standard panel gauge or unit marker.',
    },
    flickerDepth: {
      default: 0.65, min: 0.15, max: 0.95,
      about: 'How deeply each seven-segment bar dims during the multiplexed shutter sweep: 0.15 is subtle, 0.95 nearly blanks each bar in turn.',
    },
    segmentGap: {
      default: 0.11, min: 0.03, max: 0.2,
      about: 'Spacing between adjacent seven-segment LED bars: 0.03 packs them tight, 0.2 opens wide dark gaps.',
    },
    refreshRate: {
      default: 2, min: 1, max: 4,
      about: 'Multiplexed shutter sweeps and LED pulse cycles per 2 s loop; rounded to a whole number so the loop stays seamless.',
    },
    barCount: {
      default: 5, min: 2, max: 8,
      about: 'Number of stacked LED segments in each flanking current-limit bargraph; rounded to a whole number.',
    },
    barWidth: {
      default: 1, min: 0.5, max: 1.8,
      about: 'Width of the flanking pulsing LED limit bars: 0.5 draws slim strips, 1.8 bold meter blocks.',
    },
    haloWidth: {
      default: 1, min: 0.45, max: 1.9,
      about: 'Thickness of the active octagonal status bezel and corner brackets: 0.45 is a crisp hairline, 1.9 a heavy collar.',
    },
    sparks: {
      default: 12, min: 0, max: 32,
      about: 'Relay contact spark ticks thrown on trip and while constant-current limiting holds; 0 for none.',
    },
  },
  variants: {
    amberTrip: {
      about: 'Classic workbench constant-current trip in warm amber LEDs with deep shuttering and brisk relay sparks.',
      colors: ['#ff9d1c', '#d9531e', '#ffe066'],
      params: { flickerDepth: 0.85, refreshRate: 3, sparks: 24, barCount: 6 },
    },
    overloadFault: {
      about: 'Urgent red overcurrent fault alarm with a heavy status collar, wide pulsing meter bars and rapid shutter sweeps.',
      colors: ['#ff2e3b', '#8f1128', '#ff9b26'],
      params: { radius: 1.35, haloWidth: 1.7, barWidth: 1.6, refreshRate: 4, sparks: 30 },
      speed: 1.3, shake: 1.8, pitch: 1.2,
    },
    benchGreen: {
      about: 'Calm constant-voltage standby readout in cool instrument green with wide segment gaps and no relay sparks.',
      colors: ['#29e38c', '#147a6e', '#a6ffcf'],
      params: { flickerDepth: 0.25, segmentGap: 0.18, refreshRate: 1, barCount: 4, sparks: 0 },
      parts: { tripRing: { off: true } }, speed: 0.7, volume: 0.5, shake: 0,
    },
    compactGauge: {
      about: 'A small panel indicator with chunky two-bar meters and subtle sparks for crowded consoles or small props.',
      params: { radius: 0.65, barCount: 2, barWidth: 1.3, haloWidth: 0.7, sparks: 6 },
      volume: 0.7, shake: 0.4,
    },
    phosphorScope: {
      about: 'A bright cyan oscilloscope readout with fine stacked meter bars, wide halo and crisp spark ticks.',
      colors: ['#2ef2ff', '#1b63c9', '#b8ff6b'],
      params: { barCount: 8, barWidth: 0.75, segmentGap: 0.16, haloWidth: 1.3, flickerDepth: 0.75 },
      parts: { halo: { hue: -18 } },
    },
    chargeMeter: {
      about: 'Twin meters charge in glowing steps while sparks fade from gold through cyan to blue.',
      colors: { primary: '#3c58ff', secondary: '#15399c', accent: '#00cfff', core: '#ffea54' },
      params: { barCount: 8, barWidth: 1.8, refreshRate: 1, haloWidth: 0.7, sparks: 18 },
      parts: { segments: { off: true }, tripRing: { off: true }, sparks: { size: 1.25 } },
      speed: 0.65, glow: 0.75, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
