import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { basiliskEye, stoneCrust } from '../../shapes/summon-basilisk-gaze-stone-creep.ts';

type Param =
  | 'reach'
  | 'sweep'
  | 'beamWidth'
  | 'sweepSpeed'
  | 'eyeSize'
  | 'crustDensity'
  | 'coldLine'
  | 'shards'
  | 'dust';

const DURATION = 0.88;
const BEAM_AT = 0.05;
const PIECES = 6;

/** Shared builder for full and reduced-motion versions (`calm` softens the sweep into a steady blooming gaze). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { reach, sweep, beamWidth, sweepSpeed, eyeSize, crustDensity, coldLine, shards, dust } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a single part is given colours of its own, paint its bright highlights in primary rather than near-white core.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const halfSweep = sweep * 0.5;
  const aStart = halfSweep;
  const aEnd = -halfSweep;

  // Sweep timing: scales smoothly with sweepSpeed while ensuring the stone crust and cold line linger
  // dramatically and erode cleanly to zero before DURATION ends (clean empty final frame in stepped themes).
  const sweepDur = Math.min(0.54, 0.4 / sweepSpeed);
  const beamDur = sweepDur + 0.08;
  const crustDur = Math.min(DURATION - BEAM_AT - 0.04, Math.max(0.72, sweepDur + 0.34));
  const coldDur = Math.min(DURATION - BEAM_AT - 0.05, Math.max(0.68, sweepDur + 0.3));
  const eyeDur = Math.min(DURATION - 0.12, BEAM_AT + sweepDur + 0.15);

  // Sweep progress over the beam's active window (0 at +halfSweep, 1 at -halfSweep).
  const sweepProgress = (tSec: number): number => {
    const u = clamp01((tSec - BEAM_AT) / Math.max(0.05, sweepDur));
    return ease.inOut(u);
  };
  const sweepAngle = (tSec: number): number => (calm ? 0 : lerp(aStart, aEnd, sweepProgress(tSec)));

  // ---- 1. Creeping polygonal flagstone crust on the courtyard floor, revealed strictly behind the beam ----
  const rIn = reach * 0.21;
  const rOut = reach;
  const xMin = Math.max(0.08, rIn * Math.cos(halfSweep) * 0.72);
  const xMax = rOut * 1.04;
  const cx = (xMin + xMax) * 0.5;
  const hw = (xMax - xMin) * 0.5;
  const hh = Math.max(0.55, rOut * Math.sin(halfSweep) * 1.04);

  const sweepFrac = clamp01(sweepDur / Math.max(0.05, crustDur));
  const dissolveStart = Math.min(0.78, Math.max(sweepFrac + 0.14, 0.64));

  fx.shape(stoneCrust, {
    name: 'crust',
    space: 'ground',
    at: BEAM_AT,
    dur: crustDur,
    pos: [cx, 0],
    size: [hw, hh],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.34 : 0.05,
    alpha: 1,
    p: {
      cx,
      hw,
      hh,
      rIn,
      rOut,
      halfSweep,
      swept: calm
        ? (u) => ease.outCubic(clamp01(u / Math.max(0.18, sweepFrac * 0.85)))
        : (u) => ease.inOut(clamp01(u / Math.max(0.1, sweepFrac))),
      dissolve: (u) => {
        if (u <= dissolveStart) return 0;
        return ease.in(clamp01((u - dissolveStart) / Math.max(0.08, 0.96 - dissolveStart)));
      },
      density: crustDensity,
      rimGlow: (u) => {
        if (u <= sweepFrac) return 0.95;
        return 0.95 * (1 - clamp01((u - sweepFrac) / Math.max(0.1, 1 - sweepFrac)));
      },
      radial: calm ? 1 : 0,
    },
  });

  // ---- 2. Cold etched line lingering along the outer beam edge across the flagstones ----
  if (coldLine > 0) {
    const coldSweepFrac = clamp01(sweepDur / Math.max(0.05, coldDur));
    const coldW = (0.095 + 0.065 * coldLine) * (flat ? Math.max(1, chunk * 0.8) : 1);
    const arcPath = (radius: number) => (s: number): [number, number] => {
      const a = lerp(aStart, aEnd, s);
      return [Math.cos(a) * radius, Math.sin(a) * radius];
    };
    const coldHead = calm ? 1 : (u: number): number => ease.inOut(clamp01(u / Math.max(0.1, coldSweepFrac)));
    const coldTail = calm ? 0 : keys([0, 0], [Math.min(0.76, coldSweepFrac + 0.14), 0], [0.95, 1], [1, 1]);
    const coldWidth = calm
      ? keys([0, 0], [Math.min(0.32, coldSweepFrac * 0.6), 0], [Math.min(0.52, coldSweepFrac), coldW], [0.76, coldW * 0.8], [0.94, 0], [1, 0])
      : keys([0, coldW], [Math.min(0.8, coldSweepFrac + 0.16), coldW * 0.86], [0.95, 0], [1, 0]);

    // Bold outer etched frost line where the beam edge kissed the courtyard
    fx.ribbon({
      name: 'coldLine',
      space: 'ground',
      at: BEAM_AT + 0.015,
      dur: coldDur,
      path: arcPath(reach * 0.97),
      head: coldHead,
      tail: coldTail,
      width: coldWidth,
      taper: (s) => 0.4 + 0.6 * Math.sin(clamp01(s) * Math.PI),
      color: own('coldLine') ? ['primary', 'secondary'] : ['accent', 'core', 'primary'],
      alpha: flat ? 1 : keys([0, 0.95], [0.76, 0.88], [1, 0]),
      glow: soft ? 0.9 : 0.25,
      segments: 28,
    });

    // Secondary inner cold seam etching across mid-courtyard
    fx.ribbon({
      name: 'coldLine',
      space: 'ground',
      at: BEAM_AT + 0.035,
      dur: coldDur * 0.88,
      path: arcPath(reach * 0.62),
      head: coldHead,
      tail: calm ? 0 : keys([0, 0], [Math.min(0.68, coldSweepFrac + 0.06), 0], [0.94, 1], [1, 1]),
      width: calm
        ? keys([0, 0], [0.22, 0], [0.42, coldW * 0.56], [0.72, coldW * 0.4], [0.92, 0], [1, 0])
        : keys([0, coldW * 0.56], [0.72, coldW * 0.44], [0.93, 0], [1, 0]),
      taper: (s) => 0.32 + 0.68 * Math.sin(clamp01(s) * Math.PI),
      color: own('coldLine') ? 'primary' : ['accent', 'primary'],
      alpha: flat ? 1 : keys([0, 0.78], [0.7, 0.65], [1, 0]),
      glow: soft ? 0.7 : 0.18,
      segments: 22,
    });
  }

  // ---- 3. The sweeping gaze beam sliding out from the narrow basilisk eyes ----
  const extendEnd = 0.15;
  const retractStart = clamp01(sweepDur / Math.max(0.05, beamDur));
  const beamExtend = (u: number): number => ease.outCubic(clamp01(u / extendEnd));
  const beamWidthCurve = (scale: number) => (u: number): number => {
    const grow = ease.outCubic(clamp01(u / 0.12));
    if (u <= retractStart) return scale * grow;
    const shrink = 1 - ease.in(clamp01((u - retractStart) / Math.max(0.06, 0.94 - retractStart)));
    return scale * shrink;
  };
  const beamPath = (s: number, u: number): [number, number] => {
    const tSec = BEAM_AT + u * beamDur;
    const a = sweepAngle(tSec);
    const len = reach * beamExtend(u) * s;
    return [Math.cos(a) * len, Math.sin(a) * len];
  };

  // Outer venomous gaze lance
  const outerW = beamWidth * (flat ? Math.max(1, chunk * 0.78) : 1);
  fx.ribbon({
    name: 'beam',
    space: 'ground',
    at: BEAM_AT,
    dur: beamDur,
    path: beamPath,
    width: beamWidthCurve(outerW),
    taper: (s) => 0.22 + 0.78 * Math.sin(clamp01(s) * Math.PI * 0.78),
    color: own('beam') ? ['primary', 'primary', 'secondary'] : soft ? ['core', 'primary', 'secondary'] : ['primary', 'primary', 'secondary'],
    alpha: flat ? 1 : keys([0, 0.95], [retractStart, 0.92], [1, 0]),
    glow: soft ? 0.95 : 0.3,
    segments: 18,
  });

  // Hot inner filament riding the centre of the gaze beam
  const coreW = outerW * 0.4;
  fx.ribbon({
    name: 'beam',
    space: 'ground',
    at: BEAM_AT,
    dur: beamDur * 0.96,
    path: beamPath,
    width: beamWidthCurve(coreW),
    taper: (s) => 0.18 + 0.82 * Math.sin(clamp01(s) * Math.PI * 0.82),
    color: own('beam') ? 'primary' : ['core', 'core', 'primary'],
    alpha: flat ? 1 : keys([0, 1], [retractStart, 0.95], [1, 0]),
    glow: 1,
    segments: 16,
  });

  // Contact ring where the sweeping gaze tip meets the stone courtyard
  const tipPos = (u: number): [number, number] => {
    const tSec = BEAM_AT + u * beamDur;
    const a = sweepAngle(tSec);
    const r = reach * 0.96 * beamExtend(u);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const tipSize = Math.max(0.32, beamWidth * 1.18) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'beam',
      space: 'ground',
      at: BEAM_AT + 0.025,
      dur: beamDur * 0.92,
      pos: tipPos,
      size: tipSize,
      color: 'primary',
      color2: hot('beam'),
      glow: 0.2,
      p: {
        radius: keys([0, 0.2], [0.15, 0.76], [0.84, 0.72], [1, 0.1]),
        width: keys([0, 0.24], [0.8, 0.2], [0.95, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'beam',
      space: 'ground',
      at: BEAM_AT + 0.025,
      dur: beamDur * 0.92,
      pos: tipPos,
      size: tipSize * 1.4,
      color: 'primary',
      color2: hot('beam'),
      glow: 0.95,
      alpha: keys([0, 0], [0.12, 0.92], [0.8, 0.85], [1, 0]),
      p: {
        radius: keys([0, 0.15], [0.18, 0.52], [0.85, 0.56], [1, 0.34]),
        width: keys([0, 0.15], [0.8, 0.11], [1, 0.02]),
        bloom: 0.85,
      },
    });
  }

  // ---- 4. Narrowing basilisk slit-eye flare at the origin ----
  fx.shape(basiliskEye, {
    name: 'eyes',
    at: 0,
    dur: eyeDur,
    pos: [0, 0],
    size: eyeSize * 1.24 * k,
    rot: (u) => sweepAngle(u * eyeDur) * 0.35,
    color: 'primary',
    color2: hot('eyes'),
    color3: 'accent',
    glow: soft ? 0.9 : 0.2,
    alpha: 1,
    p: {
      open: keys([0, 0.22], [0.12, 1], [0.76, 0.94], [0.94, 0.02], [1, 0]),
      slit: keys([0, 0.24], [0.16, 0.1], [0.76, 0.1], [1, 0.18]),
      flare: keys([0, 0.35], [0.14, 1], [0.76, 0.82], [1, 0]),
    },
  });

  // ---- 5. Staggered stone shards (real downward gravity) and chalky mineral dust (buoyant rise) ----
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / PIECES) - Math.round((total * i) / PIECES);

  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const s0 = i / PIECES;
    const s1 = (i + 1) / PIECES;
    const tPass = BEAM_AT + sweepDur * (calm ? s0 * 0.28 : s0 * 0.86);
    const emit = Math.max(0.03, (sweepDur / PIECES) * 0.8);
    return {
      a0: lerp(aStart, aEnd, s0),
      a1: lerp(aStart, aEnd, s1),
      at: tPass,
      emit,
    };
  });

  const gone = DURATION - 0.14;

  if (shards > 0) {
    const shardTotal = Math.max(1, Math.round(shards));
    const shardSize = pix ? [0.075, 0.115] as const : [0.085, 0.145] as const;
    pieces.forEach((p, i) => {
      const count = share(shardTotal, i);
      if (count <= 0) return;
      const maxLife = Math.max(0.16, Math.min(0.36, gone - p.at - p.emit));
      const minLife = Math.min(0.2, maxLife * 0.58);
      fx.sprites({
        name: 'shards',
        sprite: 'shard',
        at: p.at,
        emit: p.emit,
        count: count * n,
        life: [minLife, maxLife],
        from: { shape: 'arc', r: reach * 0.82, a0: p.a0, a1: p.a1 },
        dir: Math.PI * 0.5,
        spread: calm ? 0.9 : 1.7,
        speed: calm ? [0.9, 1.8] : [1.7, 3.5],
        gravity: 8.2,
        drag: 1.5,
        size: shardSize,
        aspect: pix ? [1, 1.25] : [1.15, 1.85],
        sizeOver: keys([0, 0.45], [0.15, 1], [0.76, 0.82], [1, 0]),
        alphaOver: pix ? undefined : fade(0.06, 0.25),
        spin: [-4.5, 4.5],
        color: own('shards') ? ['primary', 'secondary'] : ['accent', 'secondary', 'primary'],
        glow: soft ? 0.55 : 0.1,
      });
    });
  }

  if (dust > 0) {
    const dustTotal = Math.max(1, Math.round(dust));
    const dustSize = pix ? [0.07, 0.115] as const : [0.085, 0.15] as const;
    pieces.forEach((p, i) => {
      const count = share(dustTotal, i);
      if (count <= 0) return;
      const at = p.at + 0.025;
      const maxLife = Math.max(0.18, Math.min(0.4, gone - at - p.emit));
      const minLife = Math.min(0.22, maxLife * 0.58);
      fx.sprites({
        name: 'dust',
        sprite: 'mote',
        at,
        emit: p.emit,
        count: count * n,
        life: [minLife, maxLife],
        from: { shape: 'arc', r: reach * 0.64, a0: p.a0, a1: p.a1 },
        dir: Math.PI * 0.5,
        spread: 1.4,
        speed: calm ? [0.25, 0.7] : [0.45, 1.2],
        gravity: -1.6,
        drag: 1.1,
        wobble: calm ? undefined : { amp: 0.08, freq: 1.6 },
        size: dustSize,
        sizeOver: keys([0, 0.35], [0.2, 1], [0.78, 0.8], [1, 0]),
        alphaOver: pix ? undefined : fade(0.1, 0.3),
        color: own('dust') ? ['primary', 'secondary'] : [hot('dust'), 'primary', 'accent'],
        glow: soft ? 0.85 : 0.18,
      });
    });
  }

  // ---- 6. Dynamic light, camera feel, and audio cues ----
  fx.light({
    name: 'light',
    at: 0,
    dur: BEAM_AT + beamDur,
    pos: [reach * 0.45, 0],
    color: 'primary',
    intensity: keys([0, 0.4], [0.15, 1.8 * k], [0.75, 1.4 * k], [1, 0]),
    radius: reach * 1.6,
  });

  if (!calm) {
    fx.feel({ at: BEAM_AT, shake: 0.18, zoom: 0.03 });
  }

  fx.sound('charge', { at: 0, volume: 0.45 });
  fx.sound('sweep', { at: BEAM_AT, volume: 0.85 });
  fx.sound('sparkle', { at: BEAM_AT + sweepDur * 0.35, volume: 0.4 });
}

export default defineEffect({
  id: 'summon.basilisk-gaze-stone-creep',
  title: 'Basilisk Gaze and Stone Creep',
  category: 'summon',
  use: 'A basilisk narrows its eyes and sweeps a petrifying gaze beam across a courtyard, leaving a creeping chalky stone crust and a cold etched line behind it. Place at the caster facing +x.',
  find: {
    en: ['basilisk', 'petrify', 'stone gaze', 'gaze beam', 'stone creep', 'medusa', 'gorgon', 'petrification', 'sweep beam'],
    zh: ['蛇怪凝视', '石化射线', '石化', '石壳蔓延', '凝视光束', '石化凝视'],
  },
  events: ['spell.cast', 'attack.warning', 'break.stone'],
  timing: 'once',
  duration: DURATION,
  attack: 0.12,
  extent: 2.6,
  center: [1.4, 0],
  extentMax: 5.0,
  elemental: true,
  source: 'basilisk-gaze-stone-creep/basilisk-gaze-beam-sweep',
  params: {
    reach: {
      default: 3.2,
      min: 1.8,
      max: 4.8,
      about: 'How far the gaze beam and creeping stone crust reach across the courtyard, in units.',
    },
    sweep: {
      default: 1.65,
      min: 0.7,
      max: 2.35,
      about: 'Total angle in radians the gaze sweeps across the floor: 0.7 is a tight glare, 2.35 a broad arc.',
    },
    beamWidth: {
      default: 0.36,
      min: 0.16,
      max: 0.68,
      about: 'Full width of the sweeping gaze beam in units.',
    },
    sweepSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.65,
      about: 'How briskly the beam sweeps across its arc: 0.55 is a slow creeping stare, 1.65 a sudden lash.',
    },
    eyeSize: {
      default: 0.68,
      min: 0.38,
      max: 1.05,
      about: 'Half-size of the narrowing basilisk slit-eye flare at the origin, in units.',
    },
    crustDensity: {
      default: 1.0,
      min: 0.35,
      max: 1.6,
      about: 'Coverage and slab thickness of the chalky stone crust left behind the beam.',
    },
    coldLine: {
      default: 1.0,
      min: 0,
      max: 1.8,
      about: 'Width and presence of the cold etched line left along the beam edge; 0 for none.',
    },
    shards: {
      default: 18,
      min: 0,
      max: 38,
      about: 'Petrified stone chips kicked up behind the sweeping gaze; 0 for none.',
    },
    dust: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Chalky mineral dust motes lifting off the freshly crusted courtyard; 0 for none.',
    },
  },
  variants: {
    petrify: {
      about: 'The classic pale-green basilisk gaze leaving a chalky slate-grey stone crust and frost-pale cold line.',
      colors: ['#8ee89a', '#8d9699', '#d2e8dc', '#f4fff6'],
      params: { beamWidth: 0.42, crustDensity: 1.25, coldLine: 1.25 },
    },
    cockatrice: {
      about: 'A swift cockatrice glare: a narrow amber-gold lash sweeping rapidly and throwing sharp stone chips.',
      colors: ['#ffb833', '#7a6855', '#ff6e3a', '#fff4cc'],
      speed: 1.3,
      params: { sweep: 1.1, beamWidth: 0.22, sweepSpeed: 1.5, shards: 32, dust: 10 },
    },
    gorgon: {
      about: 'A dread gorgon sweep: a broad, slow amethyst gaze blanketing a wide arc in thick crust and heavy dust.',
      colors: ['#b46bff', '#5a4d6e', '#e0b8ff', '#f7ebff'],
      speed: 0.8,
      params: { reach: 4.1, sweep: 2.2, beamWidth: 0.58, sweepSpeed: 0.68, crustDensity: 1.5, coldLine: 0, dust: 30 },
    },
    frostGaze: {
      about: 'A glacial frost gaze: an ice-blue beam etching a bold frozen rim with drifting crystal motes and no shards.',
      colors: ['#5ce1ff', '#4b7fa8', '#c8f7ff', '#ffffff'],
      params: { coldLine: 1.7, beamWidth: 0.3, dust: 28, shards: 0 },
    },
    snapGlare: {
      about: 'A compact close-quarters glare: short reach and narrow arc with a bold slit eye for a quick telegraph.',
      scale: 0.72,
      speed: 1.4,
      params: { reach: 2.1, sweep: 0.85, eyeSize: 0.82, crustDensity: 0.75, shards: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
