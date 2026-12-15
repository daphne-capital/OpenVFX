import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Closing, Fx, Role, Vec2 } from '../../core/index.ts';
import { simAmberSweep, simCradleBase, simMotionCabin, simPitchGauge } from '../../shapes/tech-flight-simulator-motion-cabin.ts';

const TAU = Math.PI * 2;
const HALF_PI = Math.PI * 0.5;
const OPEN = 0.22;

type Params =
  | 'pitchAngle'
  | 'sweepSpeed'
  | 'pivotDrag'
  | 'cabinScale'
  | 'sheenStrength'
  | 'horizonGlow'
  | 'gaugeArc'
  | 'dustRate';

function compose(fx: Fx<Params>, calm: boolean): void {
  const { pitchAngle, sweepSpeed, pivotDrag, cabinScale, sheenStrength, horizonGlow, gaugeArc, dustRate } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const sc = cabinScale;
  const laps = calm ? 1 : Math.max(1, Math.round(sweepSpeed));

  // Smooth seamless-looping nose-up pitch wave (period divides 2 s exactly):
  // higher pivotDrag weights hydraulic dwell longer at peak pitch before easing down.
  const dragExp = 0.72 / Math.max(0.3, pivotDrag);
  const pitchWave = (u: number): number => {
    if (calm) return 0.58 + 0.14 * Math.sin(u * TAU);
    const raw = 0.5 - 0.5 * Math.cos(u * TAU * laps);
    return raw > 1e-4 ? raw ** dragExp : 0;
  };
  const pitchAt = (u: number): number => pitchAngle * pitchWave(u);

  // Amber sheen glides across the seat backs while the pitch holds near peak.
  const sheenPosAt = (u: number): number => {
    const phase = (u * laps) % 1;
    return -0.45 + 0.95 * ease.inOut(phase);
  };
  const sheenAmpAt = (u: number): number => {
    const hold = 0.35 + 0.65 * pitchWave(u);
    return sheenStrength * hold * (calm ? 0.72 : 1);
  };

  // Exact pivot kinematics so the cabin hull, amber sheen and front hydraulic jack lock together with zero gap.
  const pivotX = -0.44 * sc;
  const pivotY = -0.22 * sc;
  const relX = 0.44 * sc;
  const relY = 0.48 * sc;
  const cabinCenter = (u: number): Vec2 => {
    const a = pitchAt(u);
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [pivotX + relX * c - relY * s, pivotY + relX * s + relY * c];
  };

  // Base pedestal quad framing (sized so jackTop reaches the exact lifted underside of the nose at max pitchAngle).
  const baseW = 1.38 * sc;
  const baseH = 1.08 * sc;
  const basePos: Vec2 = [0, -0.18 * sc];
  // Local attachment point under the cabin nose relative to pivot: (+0.96 * sc, 0) when level.
  const jackAnchorX = (u: number): number => {
    const a = pitchAt(u);
    const worldX = pivotX + 0.96 * sc * Math.cos(a);
    return (worldX - basePos[0]) / baseW;
  };
  const jackAnchorY = (u: number): number => {
    const a = pitchAt(u);
    const worldY = pivotY + 0.96 * sc * Math.sin(a);
    return (worldY - basePos[1]) / baseH;
  };

  // Clean release curves: cabin eases gently back to level while sheen & gauge dim first and flat themes shrink cleanly.
  const closeBase: Closing = flat
    ? { size: keys([0, 1], [0.18, 1.02], [0.5, 0.48], [0.51, 0], [1, 0]), p: { pitch: keys([0, 1], [0.42, 0]) } }
    : { size: ramp(1, 0.94, ease.out), alpha: keys([0, 1], [0.3, 0.72], [0.78, 0], [1, 0]), p: { pitch: keys([0, 1], [0.55, 0]) } };

  const closeCabin: Closing = flat
    ? {
        size: keys([0, 1], [0.18, 1.02], [0.5, 0.48], [0.51, 0], [1, 0]),
        p: { horizon: keys([0, 1], [0.4, 0]), sheen: keys([0, 1], [0.35, 0]) },
      }
    : {
        size: ramp(1, 0.94, ease.out),
        alpha: keys([0, 1], [0.32, 0.75], [0.8, 0], [1, 0]),
        p: { horizon: keys([0, 1], [0.55, 0]), sheen: keys([0, 1], [0.45, 0]) },
      };

  const closeSheen: Closing = flat
    ? { size: keys([0, 1], [0.36, 0.5], [0.37, 0], [1, 0]), p: { strength: keys([0, 1], [0.36, 0]) } }
    : { alpha: keys([0, 1], [0.48, 0], [1, 0]), p: { strength: keys([0, 1], [0.48, 0]) } };

  const closeGauge: Closing = flat
    ? { size: keys([0, 1], [0.34, 0.5], [0.35, 0], [1, 0]), p: { pitch: keys([0, 1], [0.34, 0]) } }
    : { alpha: keys([0, 1], [0.6, 0], [1, 0]), p: { pitch: keys([0, 1], [0.48, 0]) } };

  // 1. Bay pedestal cradle, pivot fulcrum and telescoping front hydraulic pitch strut.
  const baseParams = {
    pitch: pitchAt,
    drag: pivotDrag,
    load: pitchWave,
    jackX: jackAnchorX,
    jackY: jackAnchorY,
  };
  if (flat) {
    fx.shape(simCradleBase, {
      name: 'cradleBase',
      loop: false,
      dur: OPEN,
      pos: basePos,
      size: [(u) => baseW * (0.55 + 0.45 * ease.outCubic(u)), (u) => baseH * (0.55 + 0.45 * ease.outCubic(u))],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: closeBase,
      p: { pitch: 0, drag: pivotDrag, load: 0.2, jackX: jackAnchorX(0), jackY: jackAnchorY(0) },
    });
  }
  fx.shape(simCradleBase, {
    name: 'cradleBase',
    at: flat ? OPEN : 0,
    pos: basePos,
    size: [baseW, baseH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.3 : 0,
    close: closeBase,
    p: baseParams,
  });

  // 2. Pitching flight-simulator motion cabin with wrap-around dome glass, sliding horizon and pilot seat backs.
  const cabW = 1.56 * sc;
  const cabH = 1.06 * sc;
  const cabParams = {
    horizon: (u: number) => pitchWave(u) * (0.65 + 0.65 * (pitchAngle / 0.58)),
    horGlow: horizonGlow,
    sheen: sheenAmpAt,
    sheenPos: sheenPosAt,
  };
  if (flat) {
    fx.shape(simMotionCabin, {
      name: 'motionCabin',
      loop: false,
      dur: OPEN,
      pos: cabinCenter(0),
      size: [(u) => cabW * (0.58 + 0.42 * ease.outCubic(u)), (u) => cabH * (0.58 + 0.42 * ease.outCubic(u))],
      rot: 0,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: closeCabin,
      p: { horizon: 0, horGlow: horizonGlow, sheen: 0.3 * sheenStrength, sheenPos: -0.45 },
    });
  }
  fx.shape(simMotionCabin, {
    name: 'motionCabin',
    at: flat ? OPEN : 0,
    pos: cabinCenter,
    size: [cabW, cabH],
    rot: pitchAt,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    close: closeCabin,
    p: cabParams,
  });

  // 3. Soft amber sheen moving across the seat backs & dome interior while pitch holds (+ interior cabin light).
  const sheenParams = {
    sweepX: sheenPosAt,
    strength: sheenAmpAt,
    width: 0.24 + 0.12 * sheenStrength,
  };
  if (flat) {
    fx.shape(simAmberSweep, {
      name: 'amberSheen',
      loop: false,
      dur: OPEN,
      pos: cabinCenter(0),
      size: [(u) => cabW * (0.58 + 0.42 * ease.outCubic(u)), (u) => cabH * (0.58 + 0.42 * ease.outCubic(u))],
      rot: 0,
      color: hot('amberSheen'),
      color2: 'accent',
      glow: 0,
      close: closeSheen,
      p: { sweepX: -0.45, strength: 0.4 * sheenStrength, width: 0.3 },
    });
  }
  fx.shape(simAmberSweep, {
    name: 'amberSheen',
    at: flat ? OPEN : 0,
    pos: cabinCenter,
    size: [cabW, cabH],
    rot: pitchAt,
    color: hot('amberSheen'),
    color2: 'accent',
    glow: soft ? 0.88 : 0,
    close: closeSheen,
    p: sheenParams,
  });
  fx.light({
    name: 'amberSheen',
    pos: [0.15 * sc, 0.24 * sc],
    color: 'accent',
    intensity: (u) => 0.85 * fx.intensity * sheenAmpAt(u),
    radius: 1.85 * sc,
    close: { alpha: keys([0, 1], [0.6, 0], [1, 0]) },
  });

  // 4. Bold curved nose-pitch attitude sweep arc & degree ticks floating cleanly ahead of the lifting nose.
  const gaugeW = 0.88 * sc * gaugeArc;
  const gaugeH = 0.94 * sc * gaugeArc;
  const gaugePos: Vec2 = [1.22 * sc + 0.14 * (gaugeArc - 1), 0.34 * sc];
  const gaugeParams = {
    pitch: pitchAt,
    maxPitch: Math.max(pitchAngle + 0.1, 0.36),
    radius: 0.92,
  };
  if (flat) {
    fx.shape(simPitchGauge, {
      name: 'pitchGauge',
      loop: false,
      dur: OPEN,
      pos: gaugePos,
      size: [(u) => gaugeW * (0.55 + 0.45 * ease.outCubic(u)), (u) => gaugeH * (0.55 + 0.45 * ease.outCubic(u))],
      color: 'primary',
      color2: 'accent',
      color3: hot('pitchGauge'),
      glow: 0,
      close: closeGauge,
      p: { pitch: 0.04, maxPitch: Math.max(pitchAngle + 0.1, 0.36), radius: 0.92 },
    });
  }
  fx.shape(simPitchGauge, {
    name: 'pitchGauge',
    at: flat ? OPEN : 0,
    pos: gaugePos,
    size: [gaugeW, gaugeH],
    color: 'primary',
    color2: 'accent',
    color3: hot('pitchGauge'),
    glow: soft ? 0.78 : 0,
    close: closeGauge,
    p: gaugeParams,
  });

  // 5. Fine training-bay dust specks drifting off the moving pivot cradle under real downward gravity (life divides 2 s).
  const rate = dustRate * fx.intensity * (calm ? 0.45 : 1);
  if (rate > 0) {
    const dustSizeCurve = flat
      ? keys([0, 0.65], [0.22, 1], [0.7, 0.52], [0.705, 0])
      : keys([0, 0.45], [0.2, 1], [0.74, 0.62], [1, 0]);
    fx.sprites({
      name: 'bayDust',
      sprite: 'mote',
      rate,
      life: [0.25, 0.5],
      from: { shape: 'line', from: [-0.82 * sc, -0.34 * sc], to: [0.82 * sc, -0.26 * sc] },
      dir: -HALF_PI,
      spread: 1.25,
      speed: calm ? [0.1, 0.28] : [0.22, 0.62],
      gravity: 3.0,
      drag: 1.85,
      size: pixel ? [0.055, 0.085] : [0.06, 0.1],
      sizeOver: dustSizeCurve,
      color: ['accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fall(0.35),
      glow: soft ? 0.68 : 0,
      close: { size: keys([0, 1], [0.35, 0]) },
    });

    // Subtle settling dust puff as the cradle eases back to level on stop.
    fx.sprites({
      name: 'bayDust',
      when: 'stop',
      at: 0.02,
      sprite: 'mote',
      count: Math.max(3, Math.round(rate * 0.4)),
      life: [0.16, 0.3],
      from: { shape: 'line', from: [-0.7 * sc, -0.58 * sc], to: [0.7 * sc, -0.58 * sc] },
      dir: HALF_PI,
      spread: 1.6,
      speed: [0.2, 0.65],
      gravity: 3.4,
      drag: 1.9,
      size: pixel ? [0.055, 0.085] : [0.06, 0.095],
      sizeOver: dustSizeCurve,
      color: ['primary', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fall(0.35),
      glow: soft ? 0.6 : 0,
    });
  }

  // Quiet hydraulic servo hum / settle sounds and subtle motion-rig feel.
  fx.sound('rise', { pitch: 0.74, volume: 0.36 });
  fx.sound('sweep', { at: 0.12, pitch: 0.86, volume: 0.3 });
  fx.sound('pop', { when: 'stop', pitch: 0.68, volume: 0.4 });

  if (!calm) {
    fx.feel({ shake: 0.03, zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.035 });
  }
}

export default defineEffect({
  id: 'tech.flight-simulator-motion-cabin',
  title: 'Flight Simulator Motion Cabin',
  category: 'tech',
  use: 'A flight-simulator training cabin pitches nose-up on its pivot cradle while the dome horizon slides downward and a warm amber sheen glides across the seat backs.',
  find: {
    en: ['flight simulator', 'motion cabin', 'pitch cradle', 'cockpit dome', 'horizon line', 'hydraulic rig', 'amber sheen', 'pilot training'],
    zh: ['飞行模拟器', '动感座舱', '俯仰摇篮', '穹幕地平线', '座舱光泽'],
  },
  events: ['ui.target', 'objective', 'buff.speed'],
  timing: 'sustained',
  duration: 2,
  release: 0.5,
  attack: 0.2,
  extent: 2.15,
  extentMax: 3.65,
  elemental: true,
  params: {
    pitchAngle: {
      default: 0.34,
      min: 0.14,
      max: 0.58,
      about: 'Peak nose-up pitch angle of the motion cabin in radians; drives the cabin lift, strut stroke and dome horizon drop.',
    },
    sweepSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Pitch-and-sheen sweeps per 2 s cycle; rounded to a whole number for seamless loops.',
    },
    pivotDrag: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Hydraulic damping on the cradle pivot; higher values dwell longer at peak nose-up pitch.',
    },
    cabinScale: {
      default: 1.0,
      min: 0.68,
      max: 1.42,
      about: 'Overall scale of the simulator cabin, dome and pivot cradle.',
    },
    sheenStrength: {
      default: 1.0,
      min: 0.3,
      max: 1.85,
      about: 'Brightness and width of the soft amber sheen sweeping across the seat backs.',
    },
    horizonGlow: {
      default: 1.0,
      min: 0.3,
      max: 1.9,
      about: 'Strength of the projected horizon line and sky-ground contrast on the dome glass.',
    },
    gaugeArc: {
      default: 1.0,
      min: 0.5,
      max: 1.6,
      about: 'Size of the curved nose-pitch attitude arc ahead of the cabin.',
    },
    dustRate: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Rate of fine training-bay dust specks drifting off the moving pivot cradle per second; 0 for none.',
    },
  },
  variants: {
    duskApproach: {
      about: 'A warm amber dusk training pass with a rich golden seat-back sheen over twilight dome glass.',
      colors: ['#ffb84d', '#2b3e7a', '#ff7b3a'],
      params: { sheenStrength: 1.65, pitchAngle: 0.42, horizonGlow: 1.5 },
    },
    nightSortie: {
      about: 'A cool night-bay instrument check with high hydraulic pivot hold, crisp cyan horizon and slow timing.',
      colors: ['#4ce0ff', '#1b2b6e', '#7affc2'],
      speed: 0.78,
      params: { pivotDrag: 1.65, horizonGlow: 1.75, dustRate: 8 },
    },
    steepClimb: {
      about: 'An energetic takeoff climb cue with steep nose-up pitch, brisk double sweep and a wide attitude arc.',
      colors: ['#ff9c3b', '#384666', '#ffe46b'],
      params: { pitchAngle: 0.56, sweepSpeed: 2, gaugeArc: 1.45, dustRate: 22 },
    },
    compactBay: {
      about: 'A compact motion pod with gentle pitch and no floating bay dust, suited to small HUD or prop cues.',
      scale: 0.76,
      params: { cabinScale: 0.78, pitchAngle: 0.24, gaugeArc: 0.7 },
      parts: { bayDust: { off: true } },
    },
    rawCradle: {
      about: 'A clean mechanical cabin and cradle with the holographic attitude gauge switched off.',
      colors: ['#70c8ff', '#314563', '#ffc252'],
      parts: { pitchGauge: { off: true } },
      params: { sheenStrength: 1.5, cabinScale: 1.15 },
    },
  },
  source: 'flight-simulator-motion-cabin/cabin-pitch-cradle-sweep',
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
