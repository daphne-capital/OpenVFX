import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { capAfterglow, capacitorBank, chargeRings } from '../../shapes/tech-boot-self-test-sequence.ts';

type Param =
  | 'chargeLevel'
  | 'ringWidth'
  | 'humPitch'
  | 'cells'
  | 'bankWidth'
  | 'cellHeight'
  | 'sparks'
  | 'afterglow';

/** Total effect duration in seconds. */
const DUR = 1.6;

/**
 * Boot Self Test Sequence (Capacitor Bank Charge Ring): a row of brass-capped capacitors fills with
 * climbing rings of pale light as power wakes up, snapping shut in a short white flash at each cap and
 * leaving a thin luminous cap afterglow before retracting cleanly.
 * `calm` is the reduced-motion version: smooth unhurried charge climb, gentle cap glow, no snap shake.
 */
function bootSelfTest(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const chargeLevel = fx.p.chargeLevel;
  const ringW = fx.p.ringWidth;
  const humPitch = fx.p.humPitch;
  const cells = Math.round(fx.p.cells);
  const bankW = fx.p.bankWidth * k;
  const cellH = fx.p.cellHeight * k;
  const afterglow = fx.p.afterglow;

  // Timing inside 1.6 s:
  // - 0.00..0.08 s: brass-capped capacitor bank rises cleanly into frame on its power rail.
  // - 0.08..snapAt: pale charge rings climb each cylinder in left-to-right cascade with harmonic hum ripples.
  // - snapAt..snapAt+0.18 s: each ring snaps shut at its peak in a short white flash + cap sparks.
  // - snapAt+0.05..1.24 s: charge fill settles while thin luminous afterglow holds on each brass cap.
  // - 1.24..1.44 s: afterglow is already cleared cleanly to 0, then the bank smoothly lowers into the rail!
  const chargeStart = 0.08;
  const chargeDur = 0.7;
  const snapAt = chargeStart + chargeDur;
  const bankDur = 1.44;
  const tToU = (sec: number): number => clamp01(sec / bankDur);

  const quadHW = (bankW * 0.5 + 0.35 * k) * 1.32;
  const quadHH = (cellH * 0.5 + 0.35 * k) * 1.35;
  const spanXUv = clamp01((bankW * 0.5) / Math.max(quadHW, 0.2));
  const bodyHUv = clamp01((cellH * 0.5) / Math.max(quadHH, 0.2));
  const ringWP = clamp01((ringW * k) / Math.max(quadHH, 0.2)) * 2.2;

  const bankRise = keys([0, 0], [tToU(0.08), 1], [tToU(1.24), 1], [1, 0]);
  // Keep shape layer alphas at 1 while shader params (rise/settle/fadeOut) handle clean 0..1..0 closure so
  // flat themes (solid > 0) never shrink the whole multi-cell quad off-center toward (0, 0).
  const bankAlpha = 1;

  // 1. Row of brass-capped cylindrical capacitors standing on the horizontal power bus bar.
  fx.shape(capacitorBank, {
    name: 'bank',
    at: 0,
    dur: bankDur,
    size: [quadHW, quadHH],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: bankAlpha,
    glow: 0.32,
    p: {
      cells,
      spanX: spanXUv,
      bodyH: bodyHUv,
      rise: bankRise,
      glowCap: (u) => {
        const t = u * bankDur;
        if (t < snapAt) return 0;
        return keys([0, 1], [0.55, 0.65], [0.85, 0], [1, 0])(clamp01((t - snapAt) / Math.max(bankDur - snapAt, 0.1)));
      },
    },
  });

  // 2. Climbing pale charge rings and harmonic charge fill rising up each capacitor cylinder.
  const ringDur = Math.max(0.8, 1.24 - chargeStart);
  fx.shape(chargeRings, {
    name: 'chargeRings',
    at: chargeStart,
    dur: ringDur,
    size: [quadHW, quadHH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: 1,
    glow: 0.85,
    p: {
      cells,
      spanX: spanXUv,
      bodyH: bodyHUv,
      prog: (u) => {
        const t = chargeStart + u * ringDur;
        const p = clamp01((t - chargeStart) / Math.max(chargeDur + 0.14, 0.2));
        return calm ? ease.smooth(p) : p;
      },
      level: chargeLevel,
      ringW: ringWP,
      hum: calm ? 0.5 + 0.35 * humPitch : humPitch,
      // Settles cleanly down into the rail after the snap flash so the thin cap afterglow stands out crisply.
      settle: keys([0, 1], [0.76, 1], [1, 0]),
    },
  });

  // Soft ambient charge halo behind the waking bank in glowing themes only.
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'chargeRings',
      at: chargeStart + 0.04,
      dur: 1.2,
      pos: [0, 0.05 * k],
      size: [bankW * 0.78, cellH * 0.88],
      color: 'primary',
      color2: 'accent',
      alpha: keys([0, 0], [0.5, 0.45 * fx.look.edge], [0.68, 0.56 * fx.look.edge], [1, 0]),
      glow: 0.9,
      p: { power: 1.8 },
    });
  }

  // 3. Snap-shut white cap flashes and thin lingering afterglow rim on each brass cap (clears at 1.24 s BEFORE bank lowers).
  const capStart = snapAt - 0.02;
  const capDur = Math.max(0.4, 1.24 - capStart);
  fx.shape(capAfterglow, {
    name: 'capFlash',
    at: capStart,
    dur: capDur,
    size: [quadHW, quadHH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: 1,
    glow: 0.95,
    p: {
      cells,
      spanX: spanXUv,
      bodyH: bodyHUv,
      tSec: (u) => capStart + u * capDur,
      snapAt,
      level: chargeLevel,
      glowStr: calm ? afterglow * 0.72 : afterglow,
      fadeOut: keys([0, 1], [0.65, 1], [1, 0]),
    },
  });

  // 4. Power-bus wake trace sweeping along the bottom rail, oscillating visibly with humPitch!
  const railY = -cellH * 0.5 - 0.04 * k;
  fx.ribbon({
    name: 'busTrace',
    at: 0.04,
    dur: Math.min(1.02, snapAt + 0.22),
    segments: 22,
    path: (s, u) => {
      const x = (s - 0.5) * bankW * 1.04;
      const waveAmp = (calm ? 0.03 : 0.04 + 0.055 * humPitch) * k * Math.sin(s * Math.PI);
      const wave = Math.sin(s * (8 + 14 * humPitch) - u * (10 + 16 * humPitch)) * waveAmp;
      return [x, railY + wave];
    },
    head: ramp(0.08, 1.0, ease.outCubic),
    tail: keys([0, 0], [0.58, 0.02], [1, 0.99]),
    width: (u) => (0.06 + ringW * 0.45) * k * keys([0, 0.3], [0.16, 1], [0.76, 0.8], [1, 0])(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['core', 'primary', 'accent'],
    alpha: 0.95,
    glow: 0.88,
  });

  // 5. Crisp electrical snap sparks popping from the brass top caps when the rings snap shut (real gravity!).
  const sparkCount = fx.p.sparks;
  if (sparkCount >= 1) {
    const capY = cellH * 0.5 + 0.04 * k;
    const sparkSpan = bankW * 0.44;
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: snapAt,
      count: Math.round(sparkCount * n),
      emit: 0.14,
      life: [0.24, 0.42],
      from: { shape: 'line', from: [-sparkSpan, capY], to: [sparkSpan, capY] },
      dir: Math.PI / 2,
      spread: 2.5,
      speed: calm ? [0.7 * k, 1.45 * k] : [1.35 * k, 2.85 * k],
      drag: 2.8,
      gravity: calm ? 3.2 * k : 6.4 * k,
      size: [0.055 * k, 0.095 * k],
      aspect: calm ? [1.6, 2.3] : [2.2, 3.8],
      sizeOver: fall(0.35),
      alphaOver: fall(0.4),
      color: ['core', 'primary', 'accent'],
      glow: 0.95,
    });
  }

  // 6. Buoyant glowing charge motes lifting softly off the heated brass caps during the afterglow.
  const capY = cellH * 0.5 + 0.05 * k;
  const moteSpan = bankW * 0.45;
  const moteCount = Math.max(4, Math.round((8 + 6 * afterglow) * n));
  fx.sprites({
    name: 'ionMotes',
    sprite: 'flare',
    at: snapAt + 0.02,
    count: moteCount,
    emit: 0.18,
    life: [0.24, 0.36],
    from: { shape: 'line', from: [-moteSpan, capY], to: [moteSpan, capY] },
    dir: Math.PI / 2,
    spread: 1.5,
    speed: [0.25 * k, 0.78 * k],
    drag: 2.2,
    gravity: -1.3 * k,
    size: [0.07 * (0.7 + 0.35 * afterglow) * k, 0.135 * (0.7 + 0.35 * afterglow) * k],
    rot: [0, 6.28],
    spin: calm ? [-0.4, 0.4] : [-1.4, 1.4],
    sizeOver: bump(0.3),
    alphaOver: fade(0.15, 0.42),
    color: ['core', 'accent', 'primary'],
    glow: 0.92,
  });

  // Dynamic light pulsing brighter as the bank charges and snapping bright on peak.
  fx.light({
    name: 'capFlash',
    at: chargeStart,
    dur: 1.24,
    pos: [0, 0.2 * k],
    color: 'primary',
    radius: Math.max(bankW, cellH) * 1.75,
    intensity: keys([0, 0], [0.52, (calm ? 0.9 : 1.4) * chargeLevel], [0.6, (calm ? 1.3 : 2.4) * afterglow], [0.76, 0.85 * afterglow], [1, 0]),
  });

  // Subtle camera snap when the charge rings lock shut at the brass caps.
  if (!calm) {
    fx.feel({ at: snapAt, shake: 0.18 * chargeLevel, hitstop: 25, zoom: 0.015 });
  }

  // Audio feedback driven directly by humPitch: climbing mains hum, ring rise, top snap flash & cap afterglow chime.
  fx.sound('charge', { at: 0.04, pitch: clamp01((humPitch - 0.5) / 1.5) * 0.9 + 0.55, volume: 0.72 });
  fx.sound('rise', { at: 0.14, pitch: clamp01((humPitch - 0.5) / 1.5) * 1.1 + 0.65, volume: 0.62 });
  fx.sound('zap', { at: snapAt, pitch: clamp01((humPitch - 0.5) / 1.5) * 1.1 + 0.85, volume: 0.82 });
  fx.sound('sparkle', { at: snapAt + 0.06, pitch: clamp01((humPitch - 0.5) / 1.5) * 1.0 + 0.8, volume: 0.55 });
}

export default defineEffect({
  id: 'tech.boot-self-test-sequence',
  title: 'Boot Self Test Sequence',
  category: 'tech',
  kind: 'lamprow',
  objects: ['bank'],
  use: 'A row of brass-capped capacitors fills with climbing rings of pale light that snap shut in a short white flash and leave a thin cap afterglow. Play it centred on the capacitor bank.',
  find: {
    en: ['boot sequence', 'self test', 'capacitor bank', 'charge ring', 'power up', 'relay wake', 'startup', 'machine boot', 'capacitor charge'],
    zh: ['开机自检', '电容充电', '启动序列', '电源唤醒', '电容组', '充能环'],
  },
  events: ['ui.ready', 'charge.release'],
  timing: 'once',
  duration: DUR,
  extent: 2.85,
  extentMax: 4.15,
  center: [0, 0.05],
  elemental: true,
  source: 'boot-self-test-sequence/capacitor-bank-charge-ring',
  params: {
    chargeLevel: { default: 0.92, min: 0.35, max: 1.0, about: 'How high up each capacitor cylinder the pale charge ring climbs before snapping shut.' },
    ringWidth: { default: 0.14, min: 0.06, max: 0.28, about: 'Thickness of the climbing ring of light wrapping each capacitor and its bus trace.' },
    humPitch: { default: 1.0, min: 0.5, max: 2.0, about: 'Pitch of the power-rail hum and frequency of the harmonic ripples pulsing through the charge.' },
    cells: { default: 4, min: 2, max: 6, about: 'Number of brass-capped capacitors standing in the row; rounded to a whole number.' },
    bankWidth: { default: 3.4, min: 2.0, max: 4.8, about: 'Total horizontal span of the capacitor bank and bottom bus rail, in units.' },
    cellHeight: { default: 2.0, min: 1.2, max: 2.9, about: 'Vertical height of the capacitor cylinders from the bus rail to their brass caps, in units.' },
    sparks: { default: 20, min: 0, max: 44, about: 'How many electrical sparks pop from the brass caps when the rings snap shut; 0 for none.' },
    afterglow: { default: 1.0, min: 0.3, max: 1.8, about: 'Strength and thickness of the thin afterglow left ringing each brass cap after the flash.' },
  },
  variants: {
    brassRelay: {
      about: 'Vintage brass diagnostic bank: warm amber-gold caps, deep bronze tubes and slow low-frequency charge hum.',
      colors: ['#ffe08a', '#6b4222', '#ffae38'],
      params: { humPitch: 0.6, ringWidth: 0.2, afterglow: 1.5 },
      speed: 0.85,
    },
    coldBoot: {
      about: 'Crisp diagnostic cold start: six tall ice-cyan capacitors humming at high pitch with brisk snaps and no sparks.',
      colors: ['#4ef2ff', '#1b478a', '#9effe8'],
      params: { cells: 6, humPitch: 1.85, cellHeight: 2.5, bankWidth: 4.2 },
      parts: { sparks: { off: true } },
    },
    overcharge: {
      about: 'High-voltage capacitor surge: thick luminous charge rings, intense cap flashes and heavy spark showers.',
      colors: ['#ff5a36', '#5c1438', '#ffde59'],
      params: { chargeLevel: 1.0, ringWidth: 0.26, sparks: 42, afterglow: 1.7 },
      shake: 1.5,
    },
    compactBank: {
      about: 'A small three-cell auxiliary test bank: compact footprint with quick pale charge rings.',
      scale: 0.72,
      params: { cells: 3, bankWidth: 2.4, cellHeight: 1.5, chargeLevel: 0.8 },
      speed: 1.2,
    },
    flickeringCells: {
      about: 'Six cyan cells flicker with pink flashes that travel from left to right.',
      colors: ['#078aaf', '#32106c', '#492aae'],
      params: { cells: 6, bankWidth: 4.8, cellHeight: 1.2, humPitch: 2, ringWidth: 0.08, chargeLevel: 0.82, afterglow: 0.32 },
      parts: {
        bank: { off: true }, busTrace: { off: true }, capFlash: { colors: ['#ff2685', '#711664', '#ff9054'] },
        sparks: { off: true }, ionMotes: { off: true },
      },
      speed: 0.72,
      shake: 0,
    },
    marchingFlash: {
      about: 'A row of six dim lights brightens as gold flashes march from left to right.',
      colors: ['#693211', '#b8440a', '#bc5a12'],
      params: { cells: 6, bankWidth: 4.6, cellHeight: 1.2, ringWidth: 0.06, chargeLevel: 0.85, afterglow: 0.4 },
      parts: {
        bank: { off: true }, busTrace: { off: true }, capFlash: { colors: ['#ffe274', '#b8440a', '#ff961e'] },
        sparks: { off: true }, ionMotes: { off: true },
      },
      speed: 0.8,
      shake: 0,
    },
  },
  build(fx) {
    bootSelfTest(fx, false);
  },
  reduced(fx) {
    bootSelfTest(fx, true);
  },
});
