import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { asphaltLoop, loopField, timingBeacon } from '../../shapes/energy-timing-loop-pulse.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'loopRadius'
  | 'pulseRate'
  | 'stripGlow'
  | 'loopDepth'
  | 'wireTurns'
  | 'rippleReach'
  | 'fieldSparks'
  | 'humMotes';

// 2 seconds: exact whole frames in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.55;
const GONE = 0.78;
const ROOM = 1.2;
const UP = Math.PI / 2;

/** Clean settling close curve over the release: brief hum swell, then shrinks cleanly to 0 before GONE. */
function closeLoop(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
    if (e >= GONE) return 0;
    const x = (e - 0.12) / (GONE - 0.12);
    const s = 1.05 * (1 - ease.inCubic(x));
    return flat && s < 0.22 ? 0 : s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.loopRadius * Math.sqrt(fx.intensity);
  const D = fx.p.loopDepth * Math.sqrt(fx.intensity);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const pulses = calm ? 1 : Math.round(fx.p.pulseRate);
  const glowAmt = fx.p.stripGlow;
  const turns = Math.round(fx.p.wireTurns);
  const reach = fx.p.rippleReach;

  // Tarmac strip and nested inductive coil quad half-sizes
  const roadHW = R / 0.88;
  const roadHH = D / 0.46;
  const beaconHW = (R * 1.1) / 0.82;
  const beaconHH = Math.max(0.68, D * 1.05);

  const shut = closeLoop(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const introAlpha = flat ? 1 : fade(0.1, 0);
  const introGrow = (u: number): number => 0.4 + 0.6 * ease.outBack(u);

  const particleSize = pix
    ? keys([0, 0.45], [0.18, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.3], [0.18, 1], [0.75, 0.85], [1, 0.15]);
  const particleAlpha = pix ? undefined : fade(0.1, 0.35);

  // ====================================================================
  // 1. TARMAC STRIP (space: 'ground'): road lane strip & kerb markers
  // ====================================================================
  fx.shape(asphaltLoop, {
    name: 'tarmacStrip', loop: false, dur: OPEN, space: 'ground',
    size: [(u) => roadHW * introGrow(u), (u) => roadHH * (0.45 + 0.55 * ease.outCubic(u))],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.1,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { halfW: 0.88, halfH: 0.46, pulses: 1, glow: glowAmt * 0.5 },
  });
  fx.shape(asphaltLoop, {
    name: 'tarmacStrip', at: OPEN, space: 'ground',
    size: [roadHW, roadHH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.1,
    p: { halfW: 0.88, halfH: 0.46, pulses, glow: glowAmt },
    close: { size: shut },
  });

  // ====================================================================
  // 2. WIRE LOOP (space: 'ground'): buried glowing coil & field ripples
  // ====================================================================
  fx.shape(loopField, {
    name: 'wireLoop', loop: false, dur: OPEN, space: 'ground',
    size: [(u) => roadHW * introGrow(u), (u) => roadHH * (0.45 + 0.55 * ease.outCubic(u))],
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.78,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { halfW: 0.72, halfH: 0.32, turns, pulses: 1, glow: glowAmt * 0.6 },
  });
  fx.shape(loopField, {
    name: 'wireLoop', at: OPEN, space: 'ground',
    size: [roadHW, roadHH],
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.78,
    p: { halfW: 0.72, halfH: 0.32, turns, pulses, glow: glowAmt },
    close: { size: shut },
  });

  // ====================================================================
  // 3. PULSE RINGS (space: 'ground'): transponder trigger wave rings
  // ====================================================================
  const pulsePhase = (u: number): number => (u * pulses) % 1;
  const ringQuad = Math.min(R * 0.92 * reach, R * 1.45);
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulseRings', loop: false, dur: 0.3, space: 'ground',
      size: ringQuad, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.24, 0.92, ease.outCubic), width: ramp(0.12 * Math.sqrt(chunk), 0) },
    });
    fx.shape(solidRing, {
      name: 'pulseRings', at: OPEN, space: 'ground',
      size: ringQuad, color: 'accent', color2: 'primary', glow: 0,
      p: {
        radius: (u) => 0.3 + 0.62 * ease.outCubic(Math.min(1, pulsePhase(u) / 0.38)),
        width: (u) => {
          const ph = pulsePhase(u);
          return ph < 0.36 ? 0.13 * Math.sqrt(chunk) * (1 - ph / 0.36) : 0;
        },
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    fx.shape(solidRing, {
      name: 'pulseRings', when: 'stop', dur: 0.3, space: 'ground',
      size: ringQuad, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.88, 0.28, ease.outCubic), width: ramp(0.12 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulseRings', loop: false, dur: 0.32, space: 'ground',
      size: ringQuad * ROOM, color: 'accent', color2: 'core', glow: 0.9,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.24 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.11 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(ring, {
      name: 'pulseRings', at: OPEN, space: 'ground',
      size: ringQuad * ROOM, color: 'accent', color2: 'primary', glow: 0.85,
      alpha: (u) => {
        const ph = pulsePhase(u);
        return ph < 0.5 ? 0.72 * (1 - ease.out(ph / 0.5)) : 0;
      },
      p: {
        radius: (u) => (0.3 + 0.62 * ease.outCubic(Math.min(1, pulsePhase(u) / 0.5))) / ROOM,
        width: (u) => (0.095 - 0.055 * Math.min(1, pulsePhase(u) / 0.5)) / ROOM,
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    fx.shape(ring, {
      name: 'pulseRings', when: 'stop', dur: 0.32, space: 'ground',
      size: ringQuad * ROOM, color: 'primary', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.15], [0.22, 0.8], [1, 0]),
      p: { radius: ramp(0.88 / ROOM, 0.28 / ROOM, ease.outCubic), width: ramp(0.1 / ROOM, 0.03 / ROOM, ease.out) },
    });
  }

  // ====================================================================
  // 4. BEACON (space: 'view'): twin trackside kerb transponder posts
  // ====================================================================
  fx.shape(timingBeacon, {
    name: 'beacon', loop: false, dur: OPEN,
    pos: [0, 0.16],
    size: [(u) => beaconHW * introGrow(u), (u) => beaconHH * introGrow(u)],
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.75,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { spanX: 0.82, pulses: 1, glow: glowAmt * 0.6 },
  });
  fx.shape(timingBeacon, {
    name: 'beacon', at: OPEN,
    pos: [0, 0.16],
    size: [beaconHW, beaconHH],
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.75,
    p: { spanX: 0.82, pulses, glow: glowAmt },
    close: { size: shut },
  });
  fx.light({
    name: 'beacon', at: OPEN, pos: [0, 0.15],
    color: 'accent',
    intensity: (u) => (0.4 + 0.75 * Math.exp(-pulsePhase(u) * 7.0)) * glowAmt,
    radius: R * 2.2,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ====================================================================
  // 5. FIELD SPARKS: electromagnetic micro-sparks under real gravity
  // ====================================================================
  if (fx.p.fieldSparks > 0) {
    const rateBoost = 0.8 + 0.12 * fx.p.pulseRate;
    // Initial energize spark burst
    fx.sprites({
      name: 'fieldSparks', loop: false, at: 0.03, sprite: 'spark',
      count: Math.max(4, fx.p.fieldSparks * 0.7) * k, emit: 0.08,
      life: [0.22, 0.36],
      from: { shape: 'box', w: R * 1.5, h: D * 0.6, at: [0, 0.05] },
      dir: UP, spread: 2.0, speed: [1.5 * rateBoost, 3.0 * rateBoost],
      gravity: 5.2, drag: 1.6,
      size: [0.055, 0.085], aspect: [2.2, 3.8],
      sizeOver: fall(0.35), alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
    // Standing loop sparks (max life 0.5 divides PERIOD = 2)
    fx.sprites({
      name: 'fieldSparks', at: OPEN, sprite: 'spark',
      rate: fx.p.fieldSparks * n,
      life: [0.28, 0.5],
      from: { shape: 'box', w: R * 1.5, h: D * 0.55, at: [0, 0.05] },
      dir: UP, spread: 1.9, speed: [1.2 * rateBoost, 2.4 * rateBoost],
      gravity: 5.0, drag: 1.5,
      size: [0.05, 0.08], aspect: [2.0, 3.6],
      sizeOver: particleSize, alphaOver: particleAlpha,
      color: ['core', 'accent', 'primary'], glow: 0.95,
      close: shrinkOut,
    });
    // Shutdown discharge sparks on stop
    fx.sprites({
      name: 'fieldSparks', when: 'stop', at: 0.02, sprite: 'spark',
      count: Math.max(4, fx.p.fieldSparks * 0.75) * k, emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'box', w: R * 1.4, h: D * 0.5, at: [0, 0.05] },
      dir: UP, spread: 2.1, speed: [1.5 * rateBoost, 2.9 * rateBoost],
      gravity: 5.4, drag: 1.7,
      size: [0.055, 0.085], aspect: [2.2, 3.8],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'primary', 'accent'], glow: 0.95,
    });
  }

  // ====================================================================
  // 6. HUM MOTES: buoyant road dust & field motes rising off tarmac
  // ====================================================================
  if (fx.p.humMotes > 0) {
    fx.sprites({
      name: 'humMotes', at: OPEN, sprite: 'mote',
      rate: fx.p.humMotes * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: R * 1.65, h: D * 0.8, at: [0, 0.06] },
      dir: UP, spread: 0.9, speed: [0.3, 0.75],
      // Buoyant ionized dust rises gently above the humming loop (scaled by io.gravity)
      gravity: -1.1, drag: 0.8,
      wobble: calm ? undefined : { amp: 0.09, freq: 1.3 },
      size: [0.06, 0.11],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      color: ['accent', 'primary', 'secondary'], glow: 0.9,
      close: shrinkOut,
    });
  }

  // ====================================================================
  // SOUND & SUBTLE FEEL
  // ====================================================================
  fx.sound('zap', { volume: 0.42, pitch: 1.15 });
  fx.sound('charge', { loop: true, volume: 0.24, pitch: 0.88 });
  fx.sound('whoosh', { when: 'stop', volume: 0.36, pitch: 0.85 });

  if (!calm) {
    fx.feel({ shake: 0.04, zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'energy.timing-loop-pulse',
  title: 'Timing Loop Pulse',
  category: 'energy',
  source: 'timing-loop-pulse/loop-wire-hum-under-asphalt',
  use: 'A buried inductive wire loop beneath racetrack tarmac hums softly and brightens on each crossing pulse with expanding field rings and kerb beacons; place across a start line, checkpoint or pit gate.',
  find: {
    en: [
      'timing loop', 'inductive loop', 'race checkpoint', 'lap line', 'tarmac strip', 'transponder pulse',
      'wire loop', 'sector gate', 'finish line', 'pit lane', 'speed trap', 'track sensor',
    ],
    zh: ['计时线圈', '赛道感应线', '柏油感应带', '检查点脉冲', '圈速感应', '维修区感应', '终点线光带', '电磁线圈'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  // At loopRadius 2.1, rippleReach 1.65, loopDepth 0.9, pulseRings & beacons stay inside 3.7.
  extentMax: 3.7,
  elemental: true,
  params: {
    loopRadius: {
      default: 1.35, min: 0.75, max: 2.1,
      about: 'Half-width of the buried tarmac wire loop and trackside kerb markers across the lane, in units.',
    },
    pulseRate: {
      default: 2, min: 1, max: 4,
      about: 'Trigger pulses per 2 s loop as cars cross the buried wire; rounded to a whole number so the loop has no jump.',
    },
    stripGlow: {
      default: 1.0, min: 0.35, max: 2.0,
      about: 'Brightness and width of the inductive strip hum, trigger flash and kerb beacon glow.',
    },
    loopDepth: {
      default: 0.68, min: 0.38, max: 1.05,
      about: 'Fore-and-aft depth of the rectangular buried wire coil along the track, in units.',
    },
    wireTurns: {
      default: 2, min: 1, max: 4,
      about: 'Number of nested saw-cut inductive wire turns glowing inside the tarmac loop; rounded to a whole number.',
    },
    rippleReach: {
      default: 1.0, min: 0.5, max: 1.65,
      about: 'How far the inductive transponder pulse ring spreads across the tarmac on each trigger.',
    },
    fieldSparks: {
      default: 12, min: 0, max: 30,
      about: 'Electromagnetic click-sparks kicking off the buried wire strip per second; 0 for none.',
    },
    humMotes: {
      default: 12, min: 0, max: 28,
      about: 'Illuminated dust and field motes drifting up from the humming tarmac per second; 0 for none.',
    },
  },
  variants: {
    sectorGreen: {
      about: 'A personal-best emerald timing sector strip: vivid green pulses, four nested coils and crisp sparks.',
      colors: ['#2ecc71', '#233542', '#a3ffb8'],
      params: { wireTurns: 4, stripGlow: 1.55, fieldSparks: 22 },
    },
    pitLimiter: {
      about: 'A high-tempo amber pit-lane speed strip firing four rapid pulses per loop with tight ripple reach.',
      colors: ['#ffb703', '#3c3642', '#ff595e'],
      params: { pulseRate: 4, rippleReach: 0.7, loopRadius: 1.05, fieldSparks: 20 },
    },
    finishGate: {
      about: 'A wide championship start-finish timing line in electric cyan and violet with broad sweeping rings.',
      colors: ['#48cae4', '#2b2d42', '#c77dff'],
      params: { loopRadius: 1.75, loopDepth: 0.85, rippleReach: 1.45, humMotes: 24 },
      volume: 1.2,
    },
    quietIdle: {
      about: 'A calm after-session tarmac wire loop humming softly at one slow pulse per loop, with no sparks or beacons.',
      speed: 0.65,
      params: { pulseRate: 1, stripGlow: 0.5, fieldSparks: 0, humMotes: 8 },
      parts: { beacon: { off: true }, fieldSparks: { off: true } },
      volume: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
