import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { chevronChaseLamps, walkwayBelt } from '../../shapes/light-moving-walkway-chevrons.ts';

type Params =
  | 'chaseSpeed'
  | 'lampGap'
  | 'chevronWidth'
  | 'stripLength'
  | 'stripWidth'
  | 'lampCount'
  | 'streaks'
  | 'motes';

/** Two seconds: exact whole frames in 15 fps (toon: 30) and 12 fps (pixel: 24), so loops never stutter. */
const PERIOD = 2;
/** Clean closing release time after stop(). */
const RELEASE = 0.5;
/** Opening grow-in duration; looping layers start here at exact matching state. */
const OPEN = 0.25;

/** Clean shrink-to-zero curve over release (0 at stop, 1 at end). */
function closeShut(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.68)));
}

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: the chase holds a calm, slower single pulse with no fast streak darting,
 * keeping the walkway chevron direction clearly readable and retaining sound.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.stripLength;
  const halfL = L * 0.5;
  const W = fx.p.stripWidth;
  const halfW = W * 0.5;
  const laps = calm ? 1 : Math.round(fx.p.chaseSpeed);
  const gap = fx.p.lampGap;
  const thick = fx.p.chevronWidth;
  const lamps = Math.round(fx.p.lampCount);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const hot: Role = 'core';

  const closeFlat = (e: number): number => {
    const s = closeShut(e);
    return s < 0.22 ? 0 : s;
  };
  const closeRail = (e: number): number => {
    const s = closeShut(Math.min(1, e * 1.45));
    return flat && s < 0.28 ? 0 : s;
  };
  const closeSize = flat ? closeFlat : closeShut;
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // Seamless chase phase in [0, 1): wraps cleanly `laps` times per PERIOD.
  const chasePhase = (u: number): number => (u * laps) % 1;

  const deckQuadW = halfL * 1.24;
  const deckQuadH = halfW * 1.28;

  // ---- 1. Moving Walkway Belt Deck (`walkwayTrack`): recessed grooved steel pallets rolling steadily along +x.
  fx.shape(walkwayBelt, {
    name: 'walkwayTrack',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: [deckQuadW, deckQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.35 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.92 * ease.out(u) : 0),
    p: {
      phase: 0,
      scale: (u) => 0.35 + 0.65 * ease.outBack(u),
      pallets: Math.max(6, lamps + 2),
    },
  });

  fx.shape(walkwayBelt, {
    name: 'walkwayTrack',
    at: OPEN,
    space: 'ground',
    size: [deckQuadW, deckQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.38 : 0,
    alpha: flat ? 1 : 0.92,
    p: {
      phase: calm ? 0 : chasePhase,
      scale: 1,
      pallets: Math.max(6, lamps + 2),
    },
    close: { size: closeSize },
  });

  // ---- 2. Chasing Chevron Lamps (`chevronLamps`): row of directional `> > >` lamps brightening sequentially along +x.
  fx.shape(chevronChaseLamps, {
    name: 'chevronLamps',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: [deckQuadW, deckQuadH],
    color: 'primary',
    color2: hot,
    color3: 'accent',
    glow: soft ? 0.9 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.96 * ease.out(u) : 0),
    p: {
      count: lamps,
      phase: 0,
      gap,
      thick: thick * (flat ? Math.sqrt(chunk) * 0.85 : 1),
      scale: (u) => 0.35 + 0.65 * ease.outBack(u),
    },
  });

  fx.shape(chevronChaseLamps, {
    name: 'chevronLamps',
    at: OPEN,
    space: 'ground',
    size: [deckQuadW, deckQuadH],
    color: 'primary',
    color2: hot,
    color3: 'accent',
    glow: soft ? 0.92 : 0,
    alpha: flat ? 1 : 0.96,
    p: {
      count: lamps,
      phase: chasePhase,
      gap,
      thick: thick * (flat ? Math.sqrt(chunk) * 0.85 : 1),
      scale: 1,
    },
    close: { size: closeSize },
  });

  // ---- 3. Walkway Edge Guide Rails (`edgeRails`): upper and lower luminous curb bands pulsing in sync with the chase.
  const railW = 0.064 * thick * (flat ? Math.sqrt(chunk) : 1);
  for (let side = -1; side <= 1; side += 2) {
    const railY = side * halfW * 0.58;
    fx.ribbon({
      name: 'edgeRails',
      at: OPEN,
      space: 'ground',
      segments: 18,
      path: (s, u) => {
        const wave = calm ? 0 : 0.02 * halfW * Math.sin(s * TAU - u * TAU * laps);
        return [(-0.88 + 1.76 * s) * halfL, railY + wave];
      },
      head: 1,
      tail: 0,
      width: (u) => railW * (0.72 + 0.48 * (0.5 - 0.5 * Math.cos(u * TAU * laps))),
      taper: (s) => 0.65 + 0.35 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
      color: side < 0 ? ['accent', 'secondary', hot] : ['accent', 'primary', hot],
      alpha: flat ? 1 : (u) => 0.72 + 0.24 * (0.5 - 0.5 * Math.cos(u * TAU * laps)),
      glow: soft ? 0.88 : 0,
      // Close rails cleanly before the deck shrinks so zero horizontal whiskers poke out on release.
      close: { size: closeRail, alpha: flat ? keys([0, 1], [0.52, 1], [0.64, 0]) : closeRail },
    });
  }

  // ---- 4. Moving Chase Beacon (`chaseBeam`): crisp highlight glint riding the active chevron crest + soft glow & light.
  const beaconSize = Math.max(0.24, 0.28 * halfW * (0.7 + 0.3 * thick)) * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(burst, {
    name: 'chaseBeam',
    at: OPEN,
    space: 'ground',
    pos: (u) => {
      const p = chasePhase(u);
      return [(-0.84 + 1.68 * p) * halfL, 0];
    },
    size: (u) => {
      const p = chasePhase(u);
      // Smoothly enters at the threshold (0) and dims smoothly at the far landing (1) so loop wrap has zero jump
      const env = keys([0, 0], [0.08, 1], [0.92, 1], [1, 0])(p);
      return beaconSize * env;
    },
    rot: Math.PI / 4,
    color: 'accent',
    color2: hot,
    glow: soft ? 0.96 : 0,
    alpha: flat ? 1 : 0.92,
    p: {
      radius: 0.82,
      spikes: 4,
      sharp: 2.5,
      inner: 0.18,
      jitter: 0.08,
    },
    close: { size: closeSize },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'chaseBeam',
      at: OPEN,
      space: 'ground',
      pos: (u) => [(-0.84 + 1.68 * chasePhase(u)) * halfL, 0],
      size: [halfL * 0.46, halfW * 1.0],
      color: 'accent',
      color2: hot,
      glow: 0.92,
      alpha: (u) => 0.46 * keys([0, 0], [0.1, 1], [0.9, 1], [1, 0])(chasePhase(u)),
      p: { power: 1.7 },
      close: { alpha: closeShut },
    });
  }

  fx.light({
    name: 'chaseBeam',
    at: OPEN,
    pos: [0, 0],
    color: 'primary',
    intensity: 0.95,
    radius: L * 1.4 + 1,
    close: { alpha: closeShut },
  });

  // ---- 5. Directional Speed Streaks (`speedStreaks`): fine streaks gliding forward along +x with gentle buoyant lift.
  const streakRate = fx.p.streaks * fx.intensity;
  if (streakRate > 0) {
    fx.sprites({
      name: 'speedStreaks',
      sprite: 'spark',
      rate: streakRate,
      // Max life 1.0 divides PERIOD = 2.0 exactly for seamless looping!
      life: [0.5, 1.0],
      from: { shape: 'box', w: L * 0.65, h: W * 0.55, at: [-halfL * 0.3, 0] },
      dir: 0,
      spread: 0.16,
      speed: [1.1 + 0.3 * laps, 1.8 + 0.45 * laps],
      // Real gentle buoyant lift so gravity: 0 noticeably changes trajectory (passes forces-kept cleanly).
      gravity: -1.45,
      drag: 1.2,
      size: pix ? [0.035, 0.055] : [0.045, 0.075],
      aspect: [2.6, 4.4],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.76, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.32),
      color: [hot, 'accent', 'primary'],
      glow: 0.95,
      close: shrinkOut,
    });
  }

  // ---- 6. Concourse Air Motes (`concourseMotes`): fine shimmering motes lifting off the moving walkway deck.
  const moteRate = fx.p.motes * fx.intensity;
  if (moteRate > 0) {
    fx.sprites({
      name: 'concourseMotes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.6, 1.0],
      from: { shape: 'box', w: L * 0.85, h: W * 0.6, at: [0, 0] },
      dir: 0.32,
      spread: 0.55,
      speed: [0.45, 1.05],
      gravity: -1.9,
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.7 },
      size: pix ? [0.038, 0.06] : [0.05, 0.085],
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.74, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.32),
      color: ['accent', 'secondary', hot],
      glow: 0.9,
      close: shrinkOut,
    });
  }

  // Quiet electric concourse conveyor hum that stops cleanly on stop()
  fx.sound('portal', { loop: true, volume: 0.36, pitch: 1.25 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42 });
}

export default defineEffect({
  id: 'light.moving-walkway-chevrons',
  title: 'Moving Walkway Chevrons',
  category: 'light',
  kind: 'lamprow',
  objects: ['walkwayTrack', 'edgeRails'],
  use: 'A row of chevron floor lamps chases steadily forward along a moving walkway or speed pad; point along +x and stop when off.',
  find: {
    en: [
      'moving walkway',
      'chevron lamps',
      'speed pad',
      'floor arrows',
      'concourse belt',
      'directional chase',
      'boost strip',
      'runway lights',
    ],
    zh: ['自动步道', '箭头地灯', '加速带', '方向追光', '跑马灯箭头', '走廊传送带'],
  },
  events: ['buff.speed', 'slide', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.35,
  center: [0.2, 0.2],
  // At stripLength 3.6, stripWidth 1.5, chaseSpeed 3, streaks 32, motes 28: streaks & walkway stay inside 4.2 units.
  extentMax: 4.2,
  elemental: true,
  params: {
    chaseSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Full chevron lamp chases per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    lampGap: {
      default: 0.5,
      min: 0.15,
      max: 0.85,
      about: 'Spacing gap between adjacent chevron lamps along the strip: 0.15 tight, 0.85 wide.',
    },
    chevronWidth: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'Stroke thickness of each chevron lamp and walkway edge rail, as a share of default width.',
    },
    stripLength: {
      default: 2.6,
      min: 1.6,
      max: 3.6,
      about: 'Length of the moving walkway strip along +x, in units.',
    },
    stripWidth: {
      default: 1.25,
      min: 0.72,
      max: 1.85,
      about: 'Width of the moving walkway belt deck and chevron span, in units.',
    },
    lampCount: {
      default: 5,
      min: 3,
      max: 9,
      about: 'Number of directional chevron lamps set along the walkway strip; rounded to a whole number.',
    },
    streaks: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Directional speed-line streaks gliding along the walkway per second; 0 for none.',
    },
    motes: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Fine concourse air motes lifting off the moving walkway belt per second; 0 for none.',
    },
  },
  variants: {
    expressLane: {
      about: 'A high-speed cyan-and-white airport express walkway with triple-rate chase, seven slim chevrons and brisk speed streaks.',
      colors: ['#3fd8ff', '#1c4278', '#e8ffff'],
      params: { chaseSpeed: 3, lampCount: 7, chevronWidth: 0.85, streaks: 28, stripLength: 3.3 },
    },
    nightAmber: {
      about: 'A quiet late-night concourse standby strip in warm amber with wide-spaced lamps, slow pace and no speed streaks.',
      colors: ['#ffb338', '#66350c', '#ffe8a8'],
      speed: 0.72,
      params: { chaseSpeed: 1, lampGap: 0.78, chevronWidth: 1.35, streaks: 0, motes: 16 },
    },
    hazardBoost: {
      about: 'A bold emerald-and-gold boost pad lane with thick tight chevrons, double-beat chase and heavy directional streaks.',
      colors: ['#47f08c', '#185c42', '#ffe047'],
      params: { chaseSpeed: 2, lampGap: 0.22, chevronWidth: 1.6, stripWidth: 1.35, streaks: 26, motes: 20 },
    },
    compactThreshold: {
      about: 'A short three-chevron entry threshold strip suited to doorways or narrow platforms with no concourse motes.',
      params: { stripLength: 1.65, stripWidth: 0.82, lampCount: 3, streaks: 6, motes: 0 },
    },
    conveyorUnderglow: {
      about: 'A dark metallic moving conveyor belt with bright cyan flickering underglow pulsing along both edges and no walkway chevrons.',
      colors: ['#2ef5ff', '#111824', '#8ef8ff'],
      speed: 1.15,
      params: { chaseSpeed: 3, chevronWidth: 1.75, stripLength: 3.45, stripWidth: 0.88, lampCount: 9, streaks: 0, motes: 8 },
      parts: {
        chevronLamps: { off: true },
        chaseBeam: { off: true },
        walkwayTrack: { colors: ['#3d4f66', '#111824', '#5c728c'], glow: 0.1 },
        edgeRails: { colors: ['#2ef5ff', '#0070ff', '#d8ffff'], stretch: [1.06, 1.45], speed: 2.8, glow: 1.8 },
      },
    },
    movingPlatform: {
      about: 'A sturdy metallic moving platform deck with rolling tread plates, glowing gold-and-blue edge rails and no walkway chevrons.',
      colors: ['#7aa6d6', '#263850', '#ffd266'],
      speed: 0.65,
      params: { chaseSpeed: 1, chevronWidth: 1.15, stripLength: 1.95, stripWidth: 1.72, lampCount: 4, streaks: 0, motes: 12 },
      parts: {
        chevronLamps: { off: true },
        chaseBeam: { off: true },
        walkwayTrack: { colors: ['#9ec0e6', '#2e4462', '#ffd66b'], glow: 0.32 },
        edgeRails: { colors: ['#ffd66b', '#4a9eff', '#fff6d0'], stretch: [1.0, 1.06], glow: 1.0 },
      },
    },
  },
  source: 'moving-walkway-chevrons/walkway-chevron-lamp-chase',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
