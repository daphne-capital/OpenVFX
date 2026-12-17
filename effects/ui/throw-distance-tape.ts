import { clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  glowingMeasureTape,
  tapeDistanceTicks,
  throwBracketMarker,
  throwLandingBeacon,
} from '../../shapes/ui-throw-distance-tape.ts';

type Params =
  | 'tapeLength'
  | 'tapeWidth'
  | 'tickCount'
  | 'unrollSpeed'
  | 'markerSize'
  | 'closeIn'
  | 'sparkCount'
  | 'moteCount';

const DURATION = 1.65;
const UP = Math.PI / 2;
// Normalized half-span inside the tape quad so edge glow halos never clip the quad border.
const SPAN_UV = 0.82;

/**
 * Shared builder for standard and reduced-motion plays.
 * Default (`closeIn = 0`) unrolls a glowing graduated measuring tape along +x from the throw line to the landing
 * distance, stamping a luminous target beacon. Raising `closeIn` toward 1 starts the distance span extended and
 * draws both glowing ends inward toward a central lock-in pulse.
 */
function buildTape(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.tapeLength;
  const halfL = L * 0.5;
  const tapeW = fx.p.tapeWidth;
  const halfW = tapeW * 0.5;
  const ticks = Math.round(fx.p.tickCount);
  const speed = fx.p.unrollSpeed;
  const markerR = fx.p.markerSize;
  const closeIn = fx.p.closeIn;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Deterministic per-seed rotation offset and subtle motion variance so seeds look organically distinct.
  const seedRot = (fx.rand.next() - 0.5) * 0.9;
  const seedTilt = (fx.rand.next() - 0.5) * 0.45;
  const seedPhase = fx.rand.next() * 0.18;

  // Total active tape duration always finishes comfortably before DURATION so stepped 12/15 fps themes end empty.
  const tapeDur = Math.min(1.48, Math.max(0.88, 1.38 / Math.pow(speed, 0.42)));
  const unrollFrac = clamp01(0.46 / Math.pow(speed, 0.34));
  const holdEnd = 0.76;

  // Normalized [startFrac, endFrac] span along the tape over u in 0..1.
  const spanAt = (u: number): readonly [number, number] => {
    const start0 = 0;
    const end0 = calm
      ? 0.22 + 0.78 * ease.out(clamp01(u / Math.max(0.24, unrollFrac)))
      : ease.outCubic(clamp01(u / Math.max(0.20, unrollFrac)));

    const closeP = calm
      ? ease.smooth(clamp01((u - 0.08) / 0.66)) * 0.72
      : ease.inOut(clamp01((u - 0.06) / 0.68));
    const start1 = 0.43 * closeP;
    const end1 = 1 - 0.43 * closeP;

    return [lerp(start0, start1, closeIn), lerp(end0, end1, closeIn)];
  };

  const xAtFrac = (f: number): number => -halfL + f * L;

  // Bright scan head travels along the unrolling tip, then sweeps briskly back across the tape during the hold.
  const headAt = (u: number): number => {
    const [s0, s1] = spanAt(u);
    if (closeIn > 0.5) {
      return lerp(s1, 0.5, clamp01(u / holdEnd));
    }
    if (u <= unrollFrac) return s1;
    const holdU = clamp01((u - unrollFrac) / Math.max(0.1, holdEnd - unrollFrac));
    const wave = calm ? 1 : 0.5 + 0.5 * Math.cos((holdU + seedPhase) * TAU);
    return lerp(s0 + 0.08 * (s1 - s0), s1, wave);
  };

  // Flat themes shrink geometry cleanly to 0 before u = 0.87 with alpha = 1 (zero grey ghosts or pixel checkerboards).
  const flatThin = keys([0, 1], [holdEnd, 1], [0.87, 0], [1, 0]);
  const softFade = keys([0, 0.85], [0.06, 1], [holdEnd, 1], [0.95, 0], [1, 0]);

  const tapeQuadW = halfL / SPAN_UV;
  const tapeQuadH = Math.max(0.56, halfW * 2.25);
  const baseHalfH = Math.max(halfW / tapeQuadH, pix ? 0.18 / tapeQuadH : 0);

  // 1. Main glowing measuring tape strip laid along the ground.
  fx.shape(glowingMeasureTape, {
    name: 'tapeBody',
    space: 'ground',
    dur: tapeDur,
    size: [tapeQuadW, tapeQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.72 : 0.12,
    alpha: flat ? 1 : softFade,
    p: {
      span: SPAN_UV,
      startFrac: (u) => spanAt(u)[0],
      endFrac: (u) => spanAt(u)[1],
      halfH: flat ? (u) => baseHalfH * flatThin(u) : (u) => baseHalfH * (0.94 + 0.06 * Math.min(1, u / 0.12)),
      glowAmt: soft ? 1.1 : 0.8,
      headPos: headAt,
      closeMode: closeIn,
      bloom: soft ? 0.88 : 0,
    },
  });

  // 2. Graduated ruler tick marks and directional distance chevrons along the tape.
  const tickScale = (flat ? Math.sqrt(chunk) * 0.96 : 1.05) * (0.88 + 0.34 * (tapeW / 0.54));
  fx.shape(tapeDistanceTicks, {
    name: 'tickMarks',
    space: 'ground',
    dur: tapeDur,
    size: [tapeQuadW, tapeQuadH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.85 : 0.15,
    alpha: flat ? 1 : softFade,
    p: {
      span: SPAN_UV,
      startFrac: (u) => spanAt(u)[0],
      endFrac: (u) => spanAt(u)[1],
      halfH: flat ? (u) => baseHalfH * flatThin(u) : baseHalfH,
      ticks,
      headPos: headAt,
      closeMode: closeIn,
      tickScale,
    },
  });

  // 3. Throw-line anchor bracket at the start end (or left closing jaw when closeIn > 0).
  const bracketQuad = Math.max(0.42, halfW * 1.65 + markerR * 0.42);
  const baseThick = Math.max(0.14 * (flat ? Math.sqrt(chunk) * 0.85 : 1), pix ? 0.12 / bracketQuad : 0);
  fx.shape(throwBracketMarker, {
    name: 'throwOrigin',
    space: 'ground',
    dur: tapeDur,
    pos: (u) => [xAtFrac(spanAt(u)[0]), 0],
    size: bracketQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.65 : 0.1,
    alpha: flat ? 1 : softFade,
    p: {
      size: (u) => 0.68 * (0.75 + 0.25 * ease.outBack(clamp01(u / 0.16))),
      thickness: flat ? (u) => baseThick * flatThin(u) : baseThick,
      flip: 0,
      pulse: (u) => (calm ? 0.55 : 0.35 + 0.65 * Math.sin(clamp01(u / holdEnd) * Math.PI)),
      bloom: soft ? 0.78 : 0,
    },
  });

  // 4. Glowing throw-distance landing beacon riding the leading end (or closing in from the right).
  const beaconQuad = markerR * 1.24;
  const beaconBaseW = Math.max(0.13 * (flat ? Math.sqrt(chunk) * 0.86 : 1), pix ? 0.13 / beaconQuad : 0);
  const stampFrac = lerp(unrollFrac, 0.72, closeIn);
  const stampAt = Math.min(tapeDur * stampFrac, DURATION - 0.48);

  fx.shape(throwLandingBeacon, {
    name: 'landingMark',
    space: 'ground',
    dur: tapeDur,
    pos: (u) => [xAtFrac(spanAt(u)[1]), 0],
    size: (u) => {
      const popU = clamp01((u - stampFrac) / 0.16);
      const pop = calm ? 1 : u >= stampFrac ? 1 + 0.14 * Math.sin(popU * Math.PI) : 0.88 + 0.12 * ease.out(clamp01(u / Math.max(0.12, stampFrac)));
      return beaconQuad * pop;
    },
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.92 : 0.18,
    alpha: flat ? 1 : softFade,
    p: {
      radius: 0.62,
      width: flat ? (u) => beaconBaseW * flatThin(u) : beaconBaseW,
      diamond: flat ? (u) => 0.26 * flatThin(u) : 0.26,
      spin: calm ? seedRot : (u) => seedRot + ease.outCubic(u) * (closeIn > 0.5 ? -1.4 : 1.1),
      lock: (u) => {
        if (u < stampFrac) return 0.4 + 0.4 * (u / Math.max(0.08, stampFrac));
        return 0.7 + 0.3 * Math.cos(clamp01((u - stampFrac) / 0.28) * Math.PI);
      },
      bloom: soft ? 0.9 : 0,
    },
  });

  // Expanding lock-in distance ring stamped when the tape marks the landing point (or converges at center).
  const stampX = xAtFrac(spanAt(stampFrac)[1]);
  const ringDur = Math.min(0.46, Math.max(0.24, DURATION - stampAt - 0.16));
  const ringQuad = markerR * 1.4;
  if (flat) {
    fx.shape(solidRing, {
      name: 'landingMark',
      space: 'ground',
      at: stampAt,
      dur: ringDur,
      pos: [stampX, 0],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.44, 0.88, ease.outCubic),
        width: keys([0, 0.12 * Math.sqrt(chunk)], [0.22, 0.13 * Math.sqrt(chunk)], [0.82, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'landingMark',
      space: 'ground',
      at: stampAt,
      dur: ringDur,
      pos: [stampX, 0],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.88,
      alpha: keys([0, 0], [0.14, 0.92], [0.68, 0.38], [1, 0]),
      p: {
        radius: ramp(0.44, 0.90, ease.outCubic),
        width: ramp(0.14, 0.03, ease.out),
        bloom: 0.85,
      },
    });
  }

  // Luminous ground pool light anchored at the landing stamp position.
  fx.light({
    name: 'landingMark',
    dur: tapeDur,
    pos: [stampX, 0],
    color: 'accent',
    intensity: keys([0, 0.45], [stampFrac, 1.45 * k], [holdEnd, 0.72 * k], [1, 0]),
    radius: Math.max(1.8, markerR * 3.4),
  });

  // 5. High-visibility luminous tracer ribbon sweeping along the active measuring tape path.
  const ribbonDur = Math.min(tapeDur * 0.86, Math.max(0.44, (0.64 + 0.32 * closeIn) / Math.pow(speed, 0.35)));
  const ribbonW = Math.max(0.11, tapeW * 0.38) * Math.min(1.35, k);
  if (!calm) {
    fx.ribbon({
      name: 'distancePulse',
      space: 'ground',
      dur: ribbonDur,
      segments: 28,
      path: (s, u) => {
        const [f0, f1] = spanAt(Math.min(1, (u * ribbonDur) / tapeDur));
        const along = closeIn > 0.5 ? lerp(f1, f0, s) : lerp(f0, f1, s);
        return [xAtFrac(along), Math.sin(s * Math.PI) * 0.025 * (closeIn > 0.5 ? -1 : 1)];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.74)),
      tail: (u) => ease.inOut(clamp01((u - 0.2) / 0.8)),
      width: (u) => ribbonW * (1 - ease.in(clamp01((u - 0.62) / 0.38))),
      taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.92], [0.72, 0.92], [1, 0]),
      glow: 0.86,
    });
  } else {
    // Calm reduced-motion ribbon: a steady soft glowing centerline accent that thins cleanly away.
    fx.ribbon({
      name: 'distancePulse',
      space: 'ground',
      dur: ribbonDur,
      segments: 20,
      path: (s, u) => {
        const [f0, f1] = spanAt(Math.min(1, (u * ribbonDur) / tapeDur));
        return [xAtFrac(lerp(f0, f1, s)), 0];
      },
      head: 1,
      tail: 0,
      width: (u) => ribbonW * 0.72 * (1 - ease.out(u)),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.75], [0.55, 0.75], [1, 0]),
      glow: 0.65,
    });
  }

  // 6. Bright distance sparks snapping off the landing beacon and tape under real gravity.
  if (fx.p.sparkCount >= 1) {
    const sparkAt = Math.min(stampAt * 0.82, DURATION - 0.65);
    const sparkEmit = Math.min(0.24, Math.max(0.10, stampAt * 0.42));
    const sparkMaxLife = Math.min(0.48, Math.max(0.26, DURATION - sparkAt - sparkEmit - 0.15));
    const sparkMinLife = Math.max(0.18, sparkMaxLife * 0.55);
    const sparkFromX0 = lerp(stampX - halfL * 0.45, -halfL * 0.55, closeIn);
    const sparkFromX1 = lerp(stampX, halfL * 0.55, closeIn);
    fx.sprites({
      name: 'tapeSparks',
      sprite: 'spark',
      at: sparkAt,
      emit: sparkEmit,
      count: Math.max(2, Math.round(fx.p.sparkCount * fx.intensity)),
      life: [sparkMinLife, sparkMaxLife],
      from: { shape: 'line', from: [sparkFromX0, 0], to: [sparkFromX1, 0] },
      dir: (closeIn > 0.5 ? UP : Math.PI * 0.42) + seedTilt,
      spread: calm ? 0.95 : 1.85,
      speed: calm ? [0.9, 1.65] : [1.75, 3.2],
      gravity: 4.6,
      drag: 1.75,
      rot: 'velocity',
      size: [0.078, 0.13],
      aspect: [1.5, 2.7],
      sizeOver: pix ? keys([0, 0.6], [0.18, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.5], [0.16, 1], [0.76, 0.74], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.08, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // 7. Buoyant glowing distance motes rising off the illuminated tape strip (negative gravity).
  if (fx.p.moteCount >= 1) {
    const moteEmit = Math.min(0.48, tapeDur * 0.48);
    const moteMaxLife = Math.min(0.72, Math.max(0.34, DURATION - 0.06 - moteEmit - 0.16));
    const moteMinLife = Math.max(0.24, moteMaxLife * 0.56);
    fx.sprites({
      name: 'distanceMotes',
      sprite: 'mote',
      at: 0.06,
      emit: moteEmit,
      count: Math.max(2, Math.round(fx.p.moteCount * fx.intensity)),
      life: [moteMinLife, moteMaxLife],
      from: { shape: 'line', from: [-halfL * 0.88, 0], to: [halfL * 0.88, 0] },
      dir: UP + seedTilt * 0.5,
      spread: 1.25,
      speed: calm ? [0.38, 0.78] : [0.6, 1.3],
      gravity: -2.4,
      drag: 1.45,
      size: [0.082, 0.138],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.74, 0.84], [1, 0]) : keys([0, 0.35], [0.2, 1], [0.76, 0.78], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.12, 0.3),
      wobble: calm ? undefined : { amp: 0.1, freq: 1.9 },
      color: ['accent', 'primary', 'secondary'],
      glow: 0.85,
    });
  }

  if (!calm) {
    fx.feel({ at: stampAt, shake: 0.045, zoom: 0.015 });
  }

  fx.sound('whoosh', { at: 0.03, pitch: 1.18 + 0.12 * closeIn, volume: 0.45 });
  fx.sound('sparkle', { at: stampAt, pitch: 1.24 - 0.1 * closeIn, volume: 0.56 });
}

export default defineEffect({
  id: 'ui.throw-distance-tape',
  title: 'Glowing Throw Distance Tape',
  category: 'ui',
  use: 'A glowing graduated measuring tape unrolls along +x to mark a throw distance with a target beacon, or closes inward to show distance closing in. Place centred along the throw path on the ground.',
  find: {
    en: [
      'glowing tape marking throw distance',
      'throw distance tape',
      'glowing measuring tape',
      'distance marker line',
      'throw range indicator',
      'glowing distance closing in',
    ],
    zh: ['发光投掷测距带', '投掷距离标尺', '发光量距线', '距离收拢光带', '落点距离标记'],
  },
  events: ['ui.select', 'ui.confirm', 'attack.warning'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  extentMax: 3.75,
  elemental: true,
  kind: 'hud',
  objects: [],
  params: {
    tapeLength: {
      default: 3.4,
      min: 2.0,
      max: 4.8,
      about: 'Length in units of the glowing throw-distance tape laid along the ground.',
    },
    tapeWidth: {
      default: 0.54,
      min: 0.28,
      max: 0.84,
      about: 'Width in units of the glowing measuring tape strip.',
    },
    tickCount: {
      default: 12,
      min: 6,
      max: 20,
      about: 'Number of illuminated ruler graduation ticks spaced along the tape; rounded to a whole number.',
    },
    unrollSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.85,
      about: 'How briskly the tape rolls out to the throw mark or closes inward.',
    },
    markerSize: {
      default: 0.62,
      min: 0.36,
      max: 0.96,
      about: 'Radius in units of the glowing distance marker and landing ring.',
    },
    closeIn: {
      default: 0,
      min: 0,
      max: 1,
      about: '0 unrolls outward to mark a throw distance; higher values make the glowing distance span close inward.',
    },
    sparkCount: {
      default: 14,
      min: 0,
      max: 30,
      about: 'Number of bright sparks snapping off the tape and landing mark; 0 for none.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Number of rising glow motes drifting above the illuminated tape; 0 for none.',
    },
  },
  variants: {
    closingIn: {
      about: 'The glowing distance span starts extended and closes rapidly inward from both ends toward a pulsing lock-in beacon.',
      colors: ['#ff5e3a', '#7c1d38', '#ffd84d', '#fff7dc'],
      params: { closeIn: 1, unrollSpeed: 1.2, markerSize: 0.78, tapeWidth: 0.6, sparkCount: 22 },
    },
    longThrow: {
      about: 'An extended stadium laser tape stretching far along the throw path with fine ruler ticks and cyan-lime accents.',
      colors: ['#22f3ff', '#104e8b', '#a6ff4d', '#f0ffff'],
      params: { tapeLength: 4.5, tapeWidth: 0.4, tickCount: 18, unrollSpeed: 1.45, markerSize: 0.82, moteCount: 20 },
    },
    compactMark: {
      about: 'A short, bold tabletop distance strip with wide ticks, clean markers and no stray sparks for close-range throws.',
      colors: ['#ffd24c', '#6e3f14', '#63f5b8', '#fffbe6'],
      params: { tapeLength: 2.2, tapeWidth: 0.74, tickCount: 8, unrollSpeed: 0.85, markerSize: 0.5, sparkCount: 0, moteCount: 6 },
    },
    hazardRange: {
      about: 'A wide high-contrast amber warning tape closing partway in with slow tension and dense rising embers.',
      colors: ['#ffaa00', '#5a1e00', '#ff3355', '#fff2cc'],
      params: { closeIn: 0.65, tapeWidth: 0.76, tickCount: 14, unrollSpeed: 0.68, sparkCount: 26, moteCount: 24 },
    },
    connectingLine: {
      about: 'A slim glowing marker line stretching cleanly between start and end beacons with a bright tracer pulse.',
      colors: ['#38e8ff', '#165a9c', '#7dffb3', '#f2ffff'],
      glow: 1.3,
      params: { tapeLength: 4.2, tapeWidth: 0.28, unrollSpeed: 1.35, markerSize: 0.54, sparkCount: 0, moteCount: 8 },
      parts: { tickMarks: { off: true } },
    },
  },
  build(fx) {
    buildTape(fx, false);
  },
  reduced(fx) {
    buildTape(fx, true);
  },
});
