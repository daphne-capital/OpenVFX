import { TAU, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { stallBeaconHub, stallBeaconRing } from '../../shapes/beacon-ring-stall.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'ringRadius'
  | 'ringWidth'
  | 'segments'
  | 'stallDepth'
  | 'pulseReach'
  | 'sweepSpan'
  | 'hubSize'
  | 'sparks';

// Two seconds: exact whole-frame multiple at 15 fps (toon: 30) and 12 fps (pixel: 24).
const PERIOD = 2;
const RELEASE = 0.6;
// Margin inside quads so soft glows never touch a quad border.
const ROOM = 1.3;

/** Smoothly interpolated stall hitch intensity over one 2 s cycle; 0 at both u=0 and u=1 for seamless looping. */
function stallEnvelope(u: number, depth: number): number {
  const raw = keys(
    [0, 0],
    [0.24, 0],
    [0.32, 1],
    [0.56, 0.94],
    [0.64, 0.2],
    [0.71, 0.84],
    [0.82, 0.65],
    [0.91, 0],
    [1, 0],
  )(u);
  return clamp01(raw * depth);
}

/**
 * Rotation progress 0..1 turns per period.
 * Spins briskly, hits a mechanical catch with slight backward recoil, struggles forward, catches a second time,
 * then kicks back into smooth spin so u=0 and u=1 match seamlessly.
 */
function rotorTurns(u: number, depth: number, calm: boolean): number {
  if (calm) {
    // Reduced motion: calm steady rotation with a gentle hesitation instead of a sharp recoil.
    return keys(
      [0, 0],
      [0.32, 0.38],
      [0.55, 0.5 + 0.08 * (1 - depth)],
      [0.76, 0.74],
      [1, 1],
    )(u);
  }
  const recoil1 = 0.065 * depth;
  const recoil2 = 0.038 * depth;
  return keys(
    [0, 0],
    [0.28, 0.46],
    [0.35, 0.54],
    [0.42, 0.54 - recoil1],
    [0.52, 0.54 - recoil1 * 0.4],
    [0.63, 0.74],
    [0.71, 0.74 - recoil2],
    [0.79, 0.77],
    [1, 1],
  )(u);
}

/** Shared builder for full and reduced-motion versions so parts, colours and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.ringRadius;
  const bandFrac = fx.p.ringWidth;
  const segCount = Math.round(fx.p.segments);
  const depth = fx.p.stallDepth;
  const pulseR = Math.max(fx.p.pulseReach, R * 1.15);
  const sweep = fx.p.sweepSpan;
  const hubR = fx.p.hubSize;
  const sparkN = Math.round(fx.p.sparks * fx.intensity * (calm ? 0.45 : 1));

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-play seeded angles so every seed catches and sputters at its own position on the ring.
  const baseAngle = fx.rand.next() * TAU;
  const faultAngle = baseAngle + 0.54 * TAU;
  const tickPhase = fx.rand.next() * TAU;

  const stallAt = (u: number): number => stallEnvelope(u, depth) * (calm ? 0.35 : 1);
  const powerAt = (u: number): number => 1 - 0.52 * stallAt(u);
  const angleAt = (u: number): number => baseAngle + rotorTurns(u, depth, calm) * TAU;

  // Clean close curves on stop(): flat themes shrink solid shapes to 0 well before release ends.
  const shrinkShut = keys([0, 1], [0.08, 1.04], [0.64, 0], [1, 0]);
  const shrinkRibbon = keys([0, 1], [0.48, 0], [1, 0]);
  // Keep ribbon alpha at 1 while thinning in flat themes (no grey ghost or checkerboard), then drop to 0 once width hits 0.
  const cutRibbonAlpha = keys([0, 1], [0.46, 1], [0.5, 0], [1, 0]);
  const shrinkFast = keys([0, 1], [0.34, 0], [1, 0]);
  const fadeDim = keys([0, 1], [0.75, 0], [1, 0]);

  // ---- 1. Outer hesitant stutter pulse ring: expands out, stalls mid-flight, then thins cleanly away.
  if (calm) {
    const steadyQuad = pulseR * 1.12;
    if (flat) {
      fx.shape(solidRing, {
        name: 'stutterPulse',
        pos: [0, 0],
        size: steadyQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0,
        p: {
          radius: (u) => (0.76 + 0.05 * powerAt(u)) / 1.12,
          width: (u) => (0.07 + 0.015 * powerAt(u)) / 1.12,
        },
        close: { size: keys([0, 1], [0.45, 1], [0.55, 0], [1, 0]), p: { width: keys([0, 1], [0.45, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'stutterPulse',
        pos: [0, 0],
        size: steadyQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0.85,
        alpha: (u) => 0.45 + 0.25 * powerAt(u),
        p: {
          radius: (u) => (0.76 + 0.05 * powerAt(u)) / 1.12,
          width: 0.068 / 1.12,
          bloom: 0.85,
        },
        close: { alpha: fadeDim },
      });
    }
  } else {
    const pulseQuad = pulseR * 1.14;
    const pulseU = (u: number): number => {
      if (u <= 0.04 || u >= 0.9) return -1;
      return clamp01((u - 0.04) / 0.86);
    };
    const pulseRadius = (u: number): number => {
      const ru = pulseU(u);
      if (ru < 0) return (R * 0.94) / pulseQuad;
      // Launches cleanly from the outer rim of the beacon ring, stalls mid-expansion with a slight sag, then breaks out.
      const sag = 0.08 * depth;
      const frac = keys(
        [0, 0],
        [0.32, 0.68],
        [0.48, 0.68 - sag],
        [0.64, 0.7 - sag * 0.35],
        [1, 0.96],
      )(ru);
      const rad = lerp(R * 0.96, pulseR * 0.94, frac);
      return rad / pulseQuad;
    };

    if (flat) {
      fx.shape(solidRing, {
        name: 'stutterPulse',
        pos: [0, 0],
        size: pulseQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0,
        p: {
          radius: pulseRadius,
          width: (u) => {
            const ru = pulseU(u);
            if (ru < 0) return 0;
            return keys([0, 0], [0.08, 0.125], [0.5, 0.1], [0.82, 0.075], [1, 0])(ru);
          },
        },
        close: { size: keys([0, 1], [0.45, 1], [0.55, 0], [1, 0]), p: { width: keys([0, 1], [0.45, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'stutterPulse',
        pos: [0, 0],
        size: pulseQuad,
        color: 'accent',
        color2: 'secondary',
        glow: 0.92,
        alpha: (u) => {
          const ru = pulseU(u);
          if (ru < 0) return 0;
          return keys([0, 0], [0.08, 0.94], [0.52, 0.78], [0.82, 0.42], [1, 0])(ru);
        },
        p: {
          radius: pulseRadius,
          width: (u) => {
            const ru = pulseU(u);
            if (ru < 0) return 0.015;
            return ramp(0.105, 0.048, ease.out)(ru);
          },
          bloom: 0.84,
        },
        close: { alpha: fadeDim, size: ramp(1, 1.06) },
      });
    }
  }

  // ---- 2. Main segmented amber beacon ring: spins, catches with recoil, drops out stalled segments.
  const ringQuad = R * ROOM;
  const uvRingR = 0.68;
  const uvBandW = clamp01(bandFrac * 0.72 * (flat ? Math.sqrt(chunk) * 0.88 : 1));
  fx.shape(stallBeaconRing, {
    name: 'beaconRing',
    pos: [0, 0],
    size: ringQuad,
    color: 'gold',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.94,
    p: {
      radius: uvRingR,
      width: Math.max(0.085, Math.min(0.24, uvBandW)),
      segments: segCount,
      angle: angleAt,
      stall: stallAt,
      faultAngle,
      power: powerAt,
      phase: tickPhase,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.45, ease.in), alpha: fadeDim },
  });

  // ---- 3. Orbiting sweep arc ribbons riding the ring circumference: compress and slip on each stall hitch.
  const sweepPathR = R * (uvRingR * ROOM);
  const mainRibW = Math.max(0.11, R * bandFrac * 0.74 * (flat ? 1.05 : 1));
  fx.ribbon({
    name: 'sweepArc',
    path: (s, u) => {
      const lead = angleAt(u);
      const span = sweep * TAU * (1 - 0.62 * stallAt(u));
      const a = lead - (1 - s) * span;
      return [Math.cos(a) * sweepPathR, Math.sin(a) * sweepPathR];
    },
    width: (u) => mainRibW * (0.68 + 0.32 * powerAt(u)),
    taper: (s) => 0.2 + 0.8 * Math.sin(s * Math.PI * 0.82),
    color: ['secondary', 'gold', 'accent', 'core'],
    alpha: flat ? 1 : (u) => 0.84 + 0.16 * powerAt(u),
    glow: flat ? 0 : 0.98,
    segments: 24,
    close: flat ? { size: shrinkRibbon, alpha: cutRibbonAlpha } : { size: shrinkRibbon, alpha: fadeDim },
  });

  // Opposing counter-arc ribbon that slips out of phase during the stall.
  const counterR = sweepPathR * 1.18;
  const counterW = Math.max(0.075, mainRibW * 0.62);
  fx.ribbon({
    name: 'sweepArc',
    path: (s, u) => {
      const lead = angleAt(u) + Math.PI + 0.42 * stallAt(u);
      const span = sweep * TAU * 0.48 * (1 - 0.36 * stallAt(u));
      const a = lead - (1 - s) * span;
      return [Math.cos(a) * counterR, Math.sin(a) * counterR];
    },
    width: (u) => counterW * (0.65 + 0.35 * powerAt(u)),
    taper: (s) => 0.18 + 0.82 * Math.sin(s * Math.PI),
    color: ['secondary', 'accent', 'gold'],
    alpha: flat ? 1 : (u) => 0.72 + 0.24 * powerAt(u),
    glow: flat ? 0 : 0.84,
    segments: 18,
    close: flat ? { size: shrinkRibbon, alpha: cutRibbonAlpha } : { size: shrinkRibbon, alpha: fadeDim },
  });

  // ---- 4. Central beacon emitter lens & collar hub + dynamic lighting (shared part name 'beaconHub').
  const hubQuad = hubR * 1.48;
  fx.shape(stallBeaconHub, {
    name: 'beaconHub',
    pos: [0, 0],
    size: hubQuad,
    color: 'gold',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    p: {
      radius: 0.48,
      collar: 0.78,
      power: powerAt,
      stall: stallAt,
      angle: (u) => -angleAt(u) * 0.5,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.28, ease.in), alpha: fadeDim },
  });

  fx.light({
    name: 'beaconHub',
    pos: [0, 0],
    color: 'gold',
    intensity: (u) => (0.6 + 0.8 * powerAt(u)) * fx.intensity,
    radius: 1.6 + 1.1 * R,
    close: { alpha: fall(0, ease.out) },
  });

  // ---- 5. Tangential sputter sparks ejected on both stall hitches (real gravity; finishes well inside PERIOD).
  if (sparkN > 0) {
    const burst1 = Math.max(3, Math.round(sparkN * 0.64));
    const burst2 = Math.max(2, sparkN - burst1);
    const tangentDir = faultAngle + Math.PI * 0.32;
    const speedScale = calm ? 0.52 : 1;

    fx.sprites({
      name: 'stallSparks',
      sprite: 'spark',
      at: 0.62,
      emit: 0.22,
      dur: PERIOD,
      count: burst1,
      // Max end: 0.62 + 0.22 + 0.52 = 1.36 s < PERIOD (2.0 s), so loop is 100% seamless.
      life: [0.28, 0.52],
      from: { shape: 'arc', r: sweepPathR * 1.16, a0: faultAngle - 0.65, a1: faultAngle + 0.65 },
      dir: tangentDir,
      spread: 1.75,
      speed: [1.55 * speedScale, 2.75 * speedScale],
      gravity: 2.8,
      drag: 2.35,
      // Flat themes scale marks under 0.8 units up by chunk (1.5x-1.7x), so keep flat base size compact to prevent clumping.
      size: flat ? [0.052, 0.08] : [0.068, 0.112],
      aspect: flat ? [1.4, 2.1] : [1.7, 2.8],
      rot: 'velocity',
      sizeOver: pix
        ? keys([0, 0.5], [0.16, 1], [0.72, 0.8], [1, 0])
        : keys([0, 0.35], [0.16, 1], [0.74, 0.66], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.34),
      color: ['core', 'gold', 'accent'],
      glow: flat ? 0 : 1,
      close: { size: shrinkFast },
    });

    fx.sprites({
      name: 'stallSparks',
      sprite: 'mote',
      at: 1.3,
      emit: 0.16,
      dur: PERIOD,
      count: burst2,
      // Max end: 1.30 + 0.16 + 0.44 = 1.90 s < PERIOD (2.0 s), so loop is 100% seamless.
      life: [0.24, 0.44],
      from: { shape: 'ring', r: sweepPathR * 1.12 },
      dir: faultAngle - Math.PI * 0.25,
      spread: 2.2,
      speed: [0.95 * speedScale, 1.8 * speedScale],
      gravity: 2.5,
      drag: 2.0,
      size: flat ? [0.052, 0.078] : [0.065, 0.102],
      sizeOver: pix
        ? keys([0, 0.45], [0.18, 1], [0.72, 0.76], [1, 0])
        : keys([0, 0.3], [0.18, 1], [0.74, 0.65], [1, 0]),
      alphaOver: flat ? undefined : fade(0.1, 0.36),
      color: ['gold', 'accent', 'secondary'],
      glow: flat ? 0 : 0.92,
      close: { size: shrinkFast },
    });
  }

  // ---- Audio & subtle mechanical stall hitch feel.
  fx.sound('charge', { loop: true, volume: 0.24, pitch: 0.86 });
  fx.sound('zap', { at: 0.72, volume: 0.38, pitch: 0.8 });
  fx.sound('pop', { at: 1.32, volume: 0.26, pitch: 0.7 });
  fx.sound('whoosh', { when: 'stop', volume: 0.3, pitch: 0.76 });
  fx.feel({ at: 0.72, shake: 0.05 });
}

export default defineEffect({
  id: 'light.beacon-ring-stall',
  title: 'Beacon ring stall',
  category: 'light',
  use: 'A segmented warning beacon ring that catches, recoils, dims and sputters sparks as its rotation stalls. Place it on a malfunctioning beacon, relay, objective node or machinery warning marker.',
  find: {
    en: [
      'amber beacon ring stalling',
      'beacon ring stall',
      'stalling beacon ring',
      'warning beacon glitch',
      'sputtering beacon ring',
      'amber warning ring',
      'jammed rotary beacon',
      'failing signal ring',
    ],
    zh: ['琥珀色信标环停滞', '信标环卡顿', '故障警示环', '旋转信标失速', '闪烁信标光环'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.15,
  // At max params: pulseReach 2.35 * 1.14 = 2.68; sparks from ringRadius 1.55 * 0.884 * 1.12 + 0.78 + 0.28 = 2.60.
  extentMax: 2.95,
  kind: 'orbit',
  objects: [],
  params: {
    ringRadius: {
      default: 1.08,
      min: 0.55,
      max: 1.55,
      about: 'Radius of the segmented beacon ring in units.',
    },
    ringWidth: {
      default: 0.22,
      min: 0.12,
      max: 0.36,
      about: 'Thickness of the illuminated beacon ring segments as a fraction of ring radius.',
    },
    segments: {
      default: 8,
      min: 4,
      max: 12,
      about: 'Number of illuminated arc segments around the beacon ring; rounded to a whole number.',
    },
    stallDepth: {
      default: 0.8,
      min: 0.25,
      max: 1,
      about: 'How sharply the beacon ring catches, recoils, drops segments and dims during each stall hitch.',
    },
    pulseReach: {
      default: 1.65,
      min: 0.95,
      max: 2.35,
      about: 'How far the hesitant outer stutter ring expands outward, in units.',
    },
    sweepSpan: {
      default: 0.34,
      min: 0.14,
      max: 0.58,
      about: 'Length of the orbiting luminous sweep arc around the ring, as a share of a full turn.',
    },
    hubSize: {
      default: 0.34,
      min: 0.18,
      max: 0.56,
      about: 'Radius of the central beacon emitter lens and collar, in units.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 28,
      about: 'Number of sputter sparks thrown off each stall hitch; 0 for none.',
    },
  },
  variants: {
    amberWarning: {
      about: 'Industrial amber-and-copper hazard beacon stalling hard with six chunky segments and heavy sputter sparks.',
      colors: ['#ffae19', '#8c3b08', '#ffe680'],
      params: { segments: 6, ringWidth: 0.3, stallDepth: 1, sparks: 24 },
    },
    crimsonFault: {
      about: 'Urgent red emergency beacon choking on a wide distress pulse with a bright orange sputter.',
      colors: ['#ff2e2e', '#6e0d14', '#ff9933'],
      params: { pulseReach: 2.2, sweepSpan: 0.5, stallDepth: 0.95, hubSize: 0.46 },
    },
    ghostedRelay: {
      about: 'Compact cyan telemetry relay ring with twelve fine segments and no sputter sparks.',
      colors: ['#38e8ff', '#1c4f7a', '#b8f4ff'],
      params: { ringRadius: 0.72, segments: 12, ringWidth: 0.14, pulseReach: 1.15, sparks: 0 },
      parts: { stallSparks: { off: true } },
    },
    heavyRotor: {
      about: 'Oversized slow-turning industrial warning beacon with a thick sweep band and heavy slow-motion stall drag.',
      speed: 0.7,
      colors: ['#ff8c1a', '#5c280a', '#ffd24d'],
      params: { ringRadius: 1.38, ringWidth: 0.32, sweepSpan: 0.52, hubSize: 0.48 },
    },
    minimalRing: {
      about: 'Clean stalling beacon ring alone without the outer stutter pulse or sparks, for compact UI markers.',
      params: { ringRadius: 0.85, segments: 8, sweepSpan: 0.24, stallDepth: 0.65 },
      parts: { stutterPulse: { off: true }, stallSparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
