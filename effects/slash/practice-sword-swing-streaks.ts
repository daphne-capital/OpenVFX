import { clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { airCutSnap, bokkenBlade } from '../../shapes/slash-practice-sword-swing-streaks.ts';

type Params =
  | 'arcLength'
  | 'trailFade'
  | 'bladeSpeed'
  | 'reach'
  | 'streakWidth'
  | 'airLines'
  | 'bladeSize'
  | 'dust';

/** Total play duration in seconds: ~0.09 s overhead lift, ~0.12 s clean cut, ~0.47 s pale thinning arc and settling dust. */
const DURATION = 0.68;
/** Pieces the downward stroke is divided into for shedding dojo dust motes behind the moving blade. */
const DUST_PIECES = 5;

/**
 * Shared builder for normal and reduced-motion modes.
 * In `calm` mode, the blade settles gently with a minimal slow lean instead of whipping overhead,
 * while keeping the pale arc, slipstream lines, soft air mark, dust drift and sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.reach;
  const sweep = fx.p.arcLength;
  const speed = fx.p.bladeSpeed;
  const trailFade = fx.p.trailFade;
  const streakW = fx.p.streakWidth;
  const airLines = Math.round(fx.p.airLines);
  const bladeSize = fx.p.bladeSize;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-part recolour helper: when a single part is recoloured on its own, replace hot 'core' with 'primary'
  // so a one-colour recolour of that part displays the exact asked hue instead of near-white.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Overhead bokken geometry: pivot sits slightly behind and below origin so the full overhead arc
  // from high behind the head down to the forward guard frames cleanly around (0, 0).
  const px = -0.22 * R;
  const py = -0.20 * R;

  // High overhead jodan apex -> clean forward chudan stop.
  // Default sweep 2.75 rad (~158 deg): from +2.39 rad (+137 deg) down to -0.36 rad (-21 deg).
  const aEnd = -0.36;
  const aStart = aEnd + sweep;
  // Starting ready angle before the blade lifts overhead.
  const aReady = aStart - Math.min(1.05, sweep * 0.42);
  // Calm (reduced motion) blade starting angle so blade and liftArc stay physically joined.
  const calmStart = lerp(aStart, aEnd, 0.62) + 0.30;

  // Phase timings scaled by bladeSpeed, always finishing cleanly before DURATION.
  const tRaise = 0.09 / speed;
  const tCut = 0.12 / speed;
  const tStop = tRaise + tCut;
  const maxArcDur = DURATION - tRaise - (pixel ? 0.08 : 0.04);
  const arcDur = Math.max(0.22, Math.min(trailFade, maxArcDur));
  const cutFrac = clamp01(tCut / Math.max(0.08, arcDur));

  // Minimum visible ribbon width on pixel themes before snapping cleanly to 0 (prevents broken single-pixel dots).
  const cleanW = (w: number): number => (pixel && w < 0.085 ? 0 : w);

  // Point on a circular arc around the practitioner's grip pivot.
  const onArc = (rad: number, ang: number): [number, number] => [
    px + Math.cos(ang) * rad,
    py + Math.sin(ang) * rad,
  ];

  // ---- 1. Lift streak: slender upward streak as the wooden blade rises above the practitioner's head.
  const liftDur = Math.max(0.16, tRaise + 0.12);
  const liftA0 = calm ? calmStart + 0.42 : aReady;
  const liftA1 = calm ? calmStart : aStart;
  const liftWidth = Math.max(pixel ? 0.09 : 0.065, streakW * 0.46);
  const liftPath = (s: number): [number, number] => onArc(R * 0.96, lerp(liftA0, liftA1, s));
  const liftWidthCurve = keys([0, 0], [0.14, liftWidth * 0.85], [0.46, liftWidth], [0.88, 0]);
  fx.ribbon({
    name: 'liftArc',
    at: 0,
    dur: liftDur,
    path: liftPath,
    head: calm ? ramp(0.2, 1, ease.outCubic) : ramp(0, 1, ease.outCubic),
    tail: keys([0, 0], [0.38, 0.08], [0.92, 1]),
    width: (u) => cleanW(liftWidthCurve(u)),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.65,
    color: own('liftArc') ? ['secondary', 'primary'] : ['secondary', 'accent'],
    alpha: flat ? 1 : fall(0.58, ease.out),
    glow: soft ? 0.65 : 0,
    segments: 16,
  });

  // ---- 2. Wooden practice blade (bokken): rises overhead, snaps down cleanly, holds a beat at the stop, withdraws.
  // Tip of the bokken (local uv.x = +0.88) rides directly on the arc radius R.
  const bladeHalfW = R * 0.58;
  const bladeHalfH = R * 0.28 * bladeSize;
  const bladeCenterDist = R - 0.88 * bladeHalfW;
  const bladeDur = Math.min(DURATION - 0.08, tStop + Math.min(0.28, arcDur * 0.64));

  const bladeAngle = (u: number): number => {
    const t = u * bladeDur;
    if (calm) {
      // Reduced motion: a gentle, calm settle across a small portion of the stroke.
      return lerp(calmStart, aEnd, ease.outCubic(clamp01(t / (tStop + 0.14))));
    }
    if (t < tRaise) {
      return lerp(aReady, aStart, ease.inOut(t / tRaise));
    }
    if (t < tStop) {
      return lerp(aStart, aEnd, ease.outQuint((t - tRaise) / tCut));
    }
    // Slight crisp tenouchi rebound/settle at the clean stop in empty air.
    const holdU = clamp01((t - tStop) / Math.max(0.05, bladeDur - tStop));
    return aEnd - 0.032 * Math.sin(holdU * Math.PI) * (1 - holdU);
  };

  const bladeThickness = (u: number): number => {
    const t = u * bladeDur;
    const enter = clamp01(t / 0.04);
    const fadeStart = tStop + (bladeDur - tStop) * 0.36;
    if (t <= fadeStart) return lerp(0.65, 1, ease.out(enter));
    const exitU = clamp01((t - fadeStart) / Math.max(0.04, bladeDur - fadeStart - 0.03));
    return Math.max(0, 1 - ease.in(exitU));
  };

  fx.shape(bokkenBlade, {
    name: 'blade',
    at: 0,
    dur: bladeDur,
    pos: (u) => onArc(bladeCenterDist, bladeAngle(u)),
    size: [bladeHalfW, bladeHalfH],
    rot: bladeAngle,
    color: 'primary',
    color2: 'secondary',
    color3: own('blade') ? 'primary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.78], [0.08, 1], [0.76, 0.94], [0.95, 0]),
    glow: soft ? 0.38 : 0,
    p: {
      thickness: bladeThickness,
      curve: 0.15,
      edgeGlow: soft ? 0.85 : 0,
    },
  });

  // ---- 3. Main pale tip arc: trails behind the bokken tip and thins out cleanly over ~half a second.
  // Keep ribbon width safely bounded so wide streakWidth on a short arcLength never folds over itself.
  const tipW = Math.min(streakW, R * 0.42);
  const tipHead = (u: number): number => {
    if (calm) return lerp(0.35, 1, ease.outCubic(clamp01(u / Math.max(0.24, cutFrac * 1.4))));
    return ease.outQuint(clamp01(u / Math.max(0.14, cutFrac * 1.05)));
  };
  const tipTail = (u: number): number => {
    const hold = calm ? 0.16 : Math.min(0.28, cutFrac * 1.05);
    if (u <= hold) return 0;
    return ease.inOut(clamp01((u - hold) / Math.max(0.1, 0.94 - hold)));
  };
  // Calligraphic profile: sharp needle point at the leading tip, fullest behind it, tapering smoothly to tail.
  const tipTaper = (s: number): number => {
    const front = Math.pow(Math.max(0, 1 - s), 0.36);
    const back = Math.pow(Math.max(0, s), 0.72);
    return Math.min(1, front * back * 2.55);
  };
  const tipWidthRaw = keys([0, tipW * 0.94], [cutFrac * 0.9, tipW], [0.66, tipW * 0.64], [0.94, 0]);
  const tipWidthCurve = (u: number): number => cleanW(tipWidthRaw(u));
  const tipPath = (s: number, u: number): [number, number] => {
    // Subtle outward air-expansion drift as the pale wake thins in empty air.
    const drift = (calm ? 0.02 : 0.06) * R * ease.out(u) * (0.35 + 0.65 * s);
    return onArc(R + drift, lerp(aStart, aEnd, s));
  };

  // On light backgrounds in pixel themes (no outline), back the pale tip streak with a crisp secondary underlay
  // so it never vanishes into white paper.
  if (!soft && fx.look.outline <= 0 && fx.look.backdrop === 'light') {
    fx.ribbon({
      name: 'tipArc',
      at: tRaise,
      dur: arcDur,
      path: tipPath,
      head: tipHead,
      tail: tipTail,
      width: (u) => {
        const w = tipWidthCurve(u);
        return w > 0 ? w + 0.06 : 0;
      },
      taper: tipTaper,
      color: 'secondary',
      alpha: 1,
      glow: 0,
      segments: 32,
    });
  }

  fx.ribbon({
    name: 'tipArc',
    at: tRaise,
    dur: arcDur,
    path: tipPath,
    head: tipHead,
    tail: tipTail,
    width: tipWidthCurve,
    taper: tipTaper,
    color: own('tipArc')
      ? ['secondary', 'primary', 'primary']
      : soft
        ? ['secondary', 'primary', hot('tipArc')]
        : ['primary', hot('tipArc')],
    alpha: flat ? 1 : fall(0.58, ease.out),
    glow: soft ? 0.85 : 0,
    segments: 32,
  });

  // Crisp bright core filament riding right along the outer rim of the pale tip arc.
  const rimW = Math.max(pixel ? 0.09 : 0.052, tipW * 0.30);
  const rimWidthRaw = keys([0, rimW], [0.44, rimW * 0.88], [0.9, 0]);
  fx.ribbon({
    name: 'tipArc',
    at: tRaise,
    dur: arcDur * 0.9,
    path: (s, u) => {
      const drift = (calm ? 0.02 : 0.07) * R * ease.out(u) * (0.35 + 0.65 * s);
      return onArc(R + 0.2 * tipW + drift, lerp(aStart, aEnd, s));
    },
    head: tipHead,
    tail: keys([0, 0], [0.24, 0], [0.92, 1]),
    width: (u) => cleanW(rimWidthRaw(u)),
    taper: tipTaper,
    color: own('tipArc') ? ['primary', 'secondary'] : ['primary', hot('tipArc'), hot('tipArc')],
    alpha: flat ? 1 : fall(0.48, ease.out),
    glow: soft ? 1 : 0,
    segments: 28,
  });

  fx.light({
    name: 'tipArc',
    at: tRaise,
    dur: Math.min(0.42, arcDur),
    pos: onArc(R * 0.72, lerp(aStart, aEnd, 0.55)),
    color: 'primary',
    intensity: keys([0, 0.2], [0.25, 1.15], [1, 0]),
    radius: R * 2.4,
  });

  // ---- 4. Concentric inner air-cut slipstream streaks following the upper blade.
  // Distributed smoothly between 0.50*R and 0.82*R; alternating accent and secondary roles so every colour of a
  // multi-colour game palette reads strongly across the stroke.
  for (let i = 0; i < airLines; i += 1) {
    const frac = airLines === 1 ? 0.5 : i / (airLines - 1);
    const lineR = R * lerp(0.82, 0.52, frac);
    const delay = tRaise + 0.014 + i * 0.013;
    const lineDur = Math.max(0.16, Math.min(arcDur * lerp(0.94, 0.76, frac), DURATION - delay - (pixel ? 0.08 : 0.04)));
    const lineW = Math.max(pixel ? 0.095 : 0.052, tipW * lerp(0.48, 0.30, frac));
    const lineWidthRaw = keys([0, lineW * 0.88], [0.38, lineW], [0.92, 0]);
    const useAccent = i % 2 === 0;
    const lineColor: readonly Role[] = own('airStreaks')
      ? ['primary', 'secondary']
      : useAccent
        ? ['accent', 'secondary']
        : ['secondary', 'primary'];

    fx.ribbon({
      name: 'airStreaks',
      at: delay,
      dur: lineDur,
      path: (s, u) => {
        const spreadDrift = (calm ? 0.01 : 0.038) * R * ease.out(u) * (1 - 0.4 * frac);
        return onArc(lineR + spreadDrift, lerp(aStart - 0.06 * i, aEnd + 0.04 * i, s));
      },
      head: (u) => {
        if (calm) return lerp(0.3, 1, ease.outCubic(clamp01(u / 0.45)));
        return ease.outQuint(clamp01(u / Math.max(0.16, (tCut / lineDur) * 1.15)));
      },
      tail: keys([0, 0], [0.26 + 0.04 * i, 0], [0.93, 1]),
      width: (u) => cleanW(lineWidthRaw(u)),
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.65,
      color: lineColor,
      alpha: flat ? 1 : fall(0.5, ease.out),
      glow: soft ? 0.72 : 0,
      segments: 24,
    });
  }

  // ---- 5. Crisp air-cut tip snap: marks the clean martial stop in empty air at the bottom of the arc.
  const snapAt = tRaise + tCut * 0.72;
  const snapDur = Math.min(0.28, DURATION - snapAt - (pixel ? 0.08 : 0.05));
  // Tangent direction of the downward stroke at aEnd (clockwise: aEnd - PI/2).
  const snapAngle = aEnd - Math.PI * 0.5;
  const snapPos = onArc(R * 0.94, aEnd);
  const snapSize = Math.max(0.42, R * 0.36 + streakW * 0.42);
  fx.shape(airCutSnap, {
    name: 'tipSnap',
    at: snapAt,
    dur: snapDur,
    pos: (u) => {
      const push = (calm ? 0.03 : 0.14) * R * ease.outCubic(u);
      return [snapPos[0] + Math.cos(snapAngle) * push, snapPos[1] + Math.sin(snapAngle) * push];
    },
    size: [snapSize * 0.88, snapSize * 1.15],
    rot: snapAngle,
    color: own('tipSnap') ? 'primary' : 'accent',
    color2: hot('tipSnap'),
    alpha: flat ? 1 : fall(0.4, ease.out),
    glow: soft ? 0.78 : 0,
    p: {
      offset: calm ? 0.04 : ramp(-0.18, 0.32, ease.outCubic),
      width: keys([0, 0.08], [0.22, 0.17 * Math.min(1.4, chunk)], [0.88, 0]),
      span: ramp(0.58, 0.90, ease.outCubic),
      bend: 0.48,
    },
  });

  // ---- 6. Stirred dojo dust motes: shed behind the moving blade, drifting outward and settling downward under gravity.
  const dustTotal = Math.round(fx.p.dust);
  if (dustTotal >= 1) {
    const share = (total: number, idx: number): number =>
      Math.round((total * (idx + 1)) / DUST_PIECES) - Math.round((total * idx) / DUST_PIECES);

    for (let i = 0; i < DUST_PIECES; i += 1) {
      const n = share(dustTotal, i);
      if (n > 0) {
        const s0 = i / DUST_PIECES;
        const s1 = (i + 1) / DUST_PIECES;
        const pieceAt = tRaise + tCut * (1 - (1 - Math.min(s1, 0.94)) ** 0.30);
        const emitWin = Math.max(0.02, (tCut / DUST_PIECES) * 0.95);
        const avail = Math.max(0.14, DURATION - pieceAt - emitWin - (pixel ? 0.09 : 0.04));
        const maxLife = Math.min(pixel ? 0.34 : 0.44, avail);
        const minLife = Math.min(0.22, maxLife * 0.65);

        const segA0 = lerp(aStart, aEnd, s0);
        const segA1 = lerp(aStart, aEnd, s1);
        const midA = (segA0 + segA1) * 0.5;
        // Dust follows the stroke tangent slightly outward, then visibly settles downward under real gravity.
        const tangentDir = midA - Math.PI * 0.40;
        const rk = R / 1.65;

        fx.sprites({
          name: 'dustMotes',
          sprite: i % 2 === 0 ? 'mote' : 'spark',
          count: n * fx.intensity,
          at: pieceAt,
          emit: emitWin,
          life: [minLife, maxLife],
          from: { shape: 'arc', r: R * lerp(1.03, 0.80, (i % 2) * 0.5), a0: segA0, a1: segA1, at: [px, py] },
          dir: tangentDir,
          spread: 0.9,
          speed: calm ? [0.35, 0.8] : [1.15 * rk, 2.55 * rk],
          // Real downward gravity so dojo dust visibly settles toward the floor and responds to gravity: 0, wind, and floor.
          gravity: 3.4,
          drag: 2.3,
          // Flat themes enlarge small marks by `chunk` (1.7x toon, 1.5x pixel), so keep their raw dust size finer.
          size: flat ? [0.048, 0.072] : [0.068, 0.115],
          aspect: i % 2 === 0 ? 1 : flat ? 1.1 : [1.3, 2.0],
          sizeOver: pixel
            ? keys([0, 0.6], [0.15, 1], [0.76, 0.8], [1, 0])
            : keys([0, 0.35], [0.16, 1], [0.78, 0.72], [1, 0]),
          alphaOver: pixel ? undefined : fall(0.55, ease.out),
          color: own('dustMotes')
            ? ['primary', 'secondary']
            : i % 2 === 0
              ? [hot('dustMotes'), 'primary', 'secondary']
              : ['accent', 'secondary'],
          glow: soft ? 0.72 : 0,
        });
      }
    }
  }

  // ---- Audio & subtle martial kime feel.
  fx.sound('whoosh', { at: tRaise * 0.15, pitch: 0.85, volume: 0.38 });
  fx.sound('slash', { at: tRaise, pitch: 0.9 + 0.18 * speed, volume: 0.82 });
  fx.sound('sweep', { at: snapAt, pitch: 1.15, volume: 0.44 });
  if (!calm) {
    fx.feel({ at: snapAt, shake: 0.045, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'slash.practice-sword-swing-streaks',
  title: 'Practice Sword Swing Streaks',
  category: 'slash',
  use: 'A wooden practice blade rises overhead and cuts down cleanly through empty air, leaving a pale tapered arc and stirred dust motes. Place it on the practitioner facing the direction of the stroke.',
  find: {
    en: [
      'practice sword',
      'bokken',
      'wooden blade',
      'overhead slash',
      'suburi',
      'kendo swing',
      'air cut',
      'sword streak',
      'katana drill',
    ],
    zh: ['木剑', '挥剑', '素振', '剑道劈砍', '剑痕', '练剑残影'],
  },
  events: ['attack.slash', 'attack.melee'],
  timing: 'once',
  duration: DURATION,
  extent: 2.15,
  // At max reach (2.4), streakWidth (0.68), arcLength (3.6), dust (36): tip arc + drift + settling dust stays inside 3.6.
  extentMax: 3.6,
  elemental: true,
  source: 'practice-sword-swing-streaks/bokken-overhead-air-arc',
  params: {
    arcLength: {
      default: 2.75,
      min: 1.5,
      max: 3.6,
      about: 'Angular sweep of the overhead downward stroke in radians; 1.5 is a short compact chop, 3.6 a full deep cut.',
    },
    trailFade: {
      default: 0.48,
      min: 0.28,
      max: 0.54,
      about: 'Seconds the pale tip motion arc lingers and thins out after the blade passes.',
    },
    bladeSpeed: {
      default: 1.0,
      min: 0.65,
      max: 1.8,
      about: 'How quickly the wooden blade rises and cuts down; higher values snap the cut faster while the trail still lingers.',
    },
    reach: {
      default: 1.65,
      min: 0.95,
      max: 2.4,
      about: 'Swing radius from the practitioner grip to the blade tip in units; scales the blade, arc and dust together.',
    },
    streakWidth: {
      default: 0.36,
      min: 0.14,
      max: 0.68,
      about: 'Peak thickness of the main pale tip arc in units: 0.14 a fine razor line, 0.68 a broad brushed stroke.',
    },
    airLines: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of parallel inner air-cut slipstream streaks trailing behind the upper blade; rounded to a whole number.',
    },
    bladeSize: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Thickness and visual weight of the curved wooden practice blade silhouette along the stroke.',
    },
    dust: {
      default: 18,
      min: 0,
      max: 36,
      about: 'Fine dojo dust motes stirred along the blade wake and settling under gravity; 0 for none.',
    },
  },
  variants: {
    suburi: {
      about: 'A crisp dawn training drill: slender ivory-gold tip arc, rapid blade snap and light dust.',
      colors: ['#f5e0a8', '#b8823c', '#ffefad'],
      speed: 1.2,
      params: { bladeSpeed: 1.4, streakWidth: 0.22, airLines: 2, dust: 6, trailFade: 0.34 },
    },
    heavyBokken: {
      about: 'A weighty oak two-handed cut: longer reach, broad sweeping arc, four slipstreams and thick dojo dust.',
      colors: ['#e8984a', '#7c3e18', '#ffd27a'],
      speed: 0.85,
      params: { reach: 2.0, arcLength: 3.3, streakWidth: 0.56, airLines: 4, bladeSize: 1.4, dust: 30, trailFade: 0.52 },
    },
    windBamboo: {
      about: 'A swift bamboo shinai flick: pale jade air streaks without the wooden blade silhouette.',
      colors: ['#74e8be', '#227a5d', '#d2ff68'],
      speed: 1.3,
      params: { bladeSpeed: 1.65, arcLength: 2.2, streakWidth: 0.28, airLines: 3, dust: 12 },
      parts: { blade: { off: true } },
    },
    duskInk: {
      about: 'A quiet evening ink-brush stroke: deep indigo and crimson arcs lingering long in still air with no tip snap.',
      colors: ['#5c6cf0', '#2b3280', '#ff597a'],
      params: { arcLength: 3.15, trailFade: 0.54, streakWidth: 0.44, airLines: 3, bladeSize: 0.85, dust: 18 },
      parts: { tipSnap: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
