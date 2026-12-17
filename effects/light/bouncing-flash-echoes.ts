import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { echoTrail, flashStar, mirrorGlint } from '../../shapes/flash-echo.ts';

type Params =
  | 'bounces'
  | 'echoes'
  | 'echoDelay'
  | 'echoOffset'
  | 'span'
  | 'flashSize'
  | 'beamWidth'
  | 'mirrorSize'
  | 'sparks';

const DURATION = 1.1;
const ENTRY_AT = 0.018;
const TRAVEL_DUR = 0.44;

interface BounceNode {
  pos: Vec2;
  at: number;
  normalAngle: number;
  outAngle: number;
  echoDir: Vec2;
  echoAngle: number;
}

function normVec(x: number, y: number): Vec2 {
  const m = Math.hypot(x, y);
  return m > 1e-5 ? [x / m, y / m] : [1, 0];
}

function rotPt(x: number, y: number, c: number, s: number): Vec2 {
  return [x * c - y * s, x * s + y * c];
}

function makePolyline(pts: readonly Vec2[]): (s: number) => Vec2 {
  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(total);
  }
  const safeTotal = Math.max(total, 1e-5);
  return (s: number): Vec2 => {
    const target = Math.max(0, Math.min(1, s)) * safeTotal;
    for (let i = 1; i < pts.length; i += 1) {
      const c1 = cum[i]!;
      if (target <= c1 || i === pts.length - 1) {
        const c0 = cum[i - 1]!;
        const seg = Math.max(c1 - c0, 1e-5);
        const f = Math.max(0, Math.min(1, (target - c0) / seg));
        const a = pts[i - 1]!;
        const b = pts[i]!;
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      }
    }
    return pts[pts.length - 1]!;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const N = Math.max(2, Math.min(5, Math.round(fx.p.bounces)));
  const echoCount = Math.max(1, Math.min(5, Math.round(fx.p.echoes)));
  const echoDelay = fx.p.echoDelay;
  const echoOffset = fx.p.echoOffset * (calm ? 0.48 : 1);
  const span = fx.p.span;
  const flashR = fx.p.flashSize * k;
  const beamW = fx.p.beamWidth * k;
  const mirrorL = fx.p.mirrorSize * k;
  const flat = fx.look.solid > 0;
  const flatFlag = flat ? 1 : 0;
  const calmFlag = calm ? 1 : 0;

  const flipY = fx.rand.sign();
  const tilt = fx.rand.range(-0.36, 0.36);
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const starSpin = fx.rand.range(-0.35, 0.35);

  // Build N alternating zig-zag bounce vertices filling the arena around (0, 0).
  const verts: Vec2[] = [];
  for (let i = 0; i < N; i += 1) {
    const frac = i / (N - 1);
    const jx = fx.rand.range(-0.07, 0.07) * span;
    const jy = fx.rand.range(-0.1, 0.1) * span;
    const ux = (frac * 2 - 1) * span * 0.82 + jx;
    const side = (i % 2 === 0 ? 1 : -1) * flipY;
    const uy = side * span * 0.62 + jy;
    verts.push(rotPt(ux, uy, cosT, sinT));
  }

  // Incoming ray arrives from outside-left toward verts[0]; outgoing ray leaves verts[N-1] to outside-right.
  const first = verts[0]!;
  const second = verts[1]!;
  const last = verts[N - 1]!;
  const prevLast = verts[N - 2]!;

  const stubLen = span * 0.34;
  const firstOut = normVec(second[0] - first[0], second[1] - first[1]);
  const entryFrom = normVec(-Math.abs(firstOut[0]) * 0.72 - 0.35, firstOut[1] * 0.78);
  const entryPt: Vec2 = [first[0] + entryFrom[0] * stubLen, first[1] + entryFrom[1] * stubLen];

  const lastIn = normVec(last[0] - prevLast[0], last[1] - prevLast[1]);
  const exitTo = normVec(Math.abs(lastIn[0]) * 0.72 + 0.35, -lastIn[1] * 0.78);
  const exitPt: Vec2 = [last[0] + exitTo[0] * stubLen, last[1] + exitTo[1] * stubLen];

  const nodes: BounceNode[] = [];
  for (let i = 0; i < N; i += 1) {
    const p = verts[i]!;
    const pPrev = i === 0 ? entryPt : verts[i - 1]!;
    const pNext = i === N - 1 ? exitPt : verts[i + 1]!;
    const inDir = normVec(p[0] - pPrev[0], p[1] - pPrev[1]);
    const outDir = normVec(pNext[0] - p[0], pNext[1] - p[1]);
    // Bisector pointing inward along the reflection surface normal.
    const normal = normVec(outDir[0] - inDir[0], outDir[1] - inDir[1]);
    const echoDir = normVec(normal[0] * 0.74 + outDir[0] * 0.66, normal[1] * 0.74 + outDir[1] * 0.66);
    const at = ENTRY_AT + (i / (N - 1)) * TRAVEL_DUR;
    nodes.push({
      pos: p,
      at,
      normalAngle: Math.atan2(normal[1], normal[0]),
      outAngle: Math.atan2(outDir[1], outDir[0]),
      echoDir,
      echoAngle: Math.atan2(echoDir[1], echoDir[0]),
    });
  }

  // ---- 1. Continuous ricochet light beam + delayed echo beam (2 ribbons total, always <= 2 draw items).
  const chain: Vec2[] = [entryPt, ...verts, exitPt];
  const primaryPath = makePolyline(chain);
  const beamDur = ENTRY_AT + TRAVEL_DUR + 0.22;
  const beamTaper = (s: number): number => {
    const edge = Math.min(s, 1 - s);
    return 0.35 + 0.65 * Math.min(1, edge / 0.12);
  };
  const primaryHead = calm ? ramp(0.08, 1, ease.out) : keys([0, 0.06], [0.76, 1], [1, 1]);
  const primaryTail = keys([0, 0], [0.22, 0], [0.95, 1], [1, 1]);

  fx.ribbon({
    name: 'beams', at: 0, dur: beamDur, segments: 32,
    path: primaryPath, head: primaryHead, tail: primaryTail, taper: beamTaper,
    width: keys([0, beamW * 0.55], [0.1, beamW], [0.74, beamW * 0.85], [0.95, 0], [1, 0]),
    color: ['secondary', 'primary', 'accent'], alpha: 1, glow: flat ? 0 : 0.9,
  });

  // Delayed echo beam tracing the reflected zig-zag slightly shifted inward.
  const shift = echoOffset * 0.3;
  const echoChain: Vec2[] = nodes.map((n) => [n.pos[0] + n.echoDir[0] * shift, n.pos[1] + n.echoDir[1] * shift]);
  const echoBeamPath = makePolyline(echoChain);
  const echoBeamAt = Math.min(ENTRY_AT + echoDelay * 1.1, DURATION - beamDur - 0.08);
  const echoW = beamW * 0.62;
  fx.ribbon({
    name: 'beams', at: echoBeamAt, dur: beamDur * 0.92, segments: 26,
    path: echoBeamPath,
    head: keys([0, 0.05], [0.74, 1], [1, 1]),
    tail: keys([0, 0], [0.26, 0], [0.95, 1], [1, 1]),
    taper: beamTaper,
    width: keys([0, echoW * 0.42], [0.14, echoW], [0.7, echoW * 0.72], [0.95, 0], [1, 0]),
    color: ['secondary', 'accent', 'primary'], alpha: flat ? 1 : 0.84, glow: flat ? 0 : 0.76,
  });

  // ---- 2. Bounce vertices: combined mirror plane+echo, leading optical flash, combined echo trail.
  const flashCoreRole = fx.recoloured('flash', true) ? 'primary' : 'core';
  const eDur = calm ? 0.24 : 0.23;
  const mirrorBaseDur = 0.23;

  // Pick up to 3 evenly spaced bounce indices for directional sparks so draw items stay comfortably within budget.
  const sparkIndices = N <= 3 ? nodes.map((_, idx) => idx) : [0, Math.floor((N - 1) / 2), N - 1];
  const sparksPerBurst = fx.p.sparks >= 1 ? Math.max(1, Math.round((fx.p.sparks * k) / sparkIndices.length)) : 0;

  for (let i = 0; i < N; i += 1) {
    const node = nodes[i]!;
    const [vx, vy] = node.pos;
    const bounceAt = node.at;
    const starRot = node.normalAngle + starSpin + i * 0.18;

    // -- Combined primary + delayed echo mirror glint plane (1 draw item per bounce).
    const mEchoDelay = Math.min(echoDelay, Math.max(0.03, DURATION - 0.12 - bounceAt - mirrorBaseDur * 0.86));
    const mTotalDur = Math.min(mirrorBaseDur + mEchoDelay, DURATION - 0.1 - bounceAt);
    const mirrorQuadH = mirrorL * 1.2;
    const mEchoWorldShift = echoOffset * 0.24;
    const mirrorQuadW = Math.max(mirrorL * 0.4, mEchoWorldShift * 1.25 + mirrorL * 0.24) * 1.24;
    const mBladeW = Math.min(0.26, (mirrorL * (flat ? 0.13 : 0.11)) / mirrorQuadW);
    const mShiftUv = Math.min(0.44, mEchoWorldShift / mirrorQuadW);

    fx.shape(mirrorGlint, {
      name: 'mirrors', at: bounceAt, dur: mTotalDur, pos: [vx, vy],
      size: [mirrorQuadW, mirrorQuadH], rot: node.normalAngle,
      color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: 1, glow: flat ? 0 : 0.8,
      p: {
        length: 0.78,
        width: mBladeW,
        dur: mirrorBaseDur,
        echoDelay: mEchoDelay,
        echoShift: mShiftUv,
        flat: flatFlag,
        calm: calmFlag,
      },
    });

    // -- Leading bouncing optical flash star (quad padded by 1.16x so soft glow never clips its border).
    const flashQuadR = flashR * 1.16;
    fx.shape(flashStar, {
      name: 'flash', at: bounceAt, dur: 0.21, pos: [vx, vy],
      size: flat
        ? keys([0, flashQuadR * 0.44], [0.2, flashQuadR], [0.72, flashQuadR * 0.56], [0.9, 0], [1, 0])
        : keys([0, flashQuadR * 0.42], [0.18, flashQuadR], [0.85, flashQuadR * 0.66], [1, 0]),
      rot: starRot,
      color: 'primary', color2: 'accent', color3: flashCoreRole,
      alpha: flat ? 1 : fall(0.32, ease.out), glow: flat ? 0 : 0.95,
      p: {
        radius: 0.74,
        width: flat ? ramp(0.28, 0.18) : ramp(0.24, 0.14),
        diag: 0.56,
        flat: flatFlag,
      },
    });

    // -- Staggered echo afterimage trail + echo ring (1 draw item per bounce, even at 5 echoes!).
    const maxStep = Math.max(0.03, (DURATION - 0.1 - eDur - bounceAt) / echoCount);
    const stepTime = Math.min(echoDelay, maxStep);
    const echoTotalDur = Math.min(echoCount * stepTime + eDur, DURATION - 0.08 - bounceAt);
    const stepWorld = echoOffset * 0.34;
    const totalShift = echoCount * stepWorld;
    const midX = vx + node.echoDir[0] * totalShift * 0.5;
    const midY = vy + node.echoDir[1] * totalShift * 0.5;
    const echoQuadR = (totalShift * 0.5 + flashR * 0.96) * 1.18;

    fx.shape(echoTrail, {
      name: 'echoes', at: bounceAt, dur: echoTotalDur, pos: [midX, midY],
      size: echoQuadR, rot: node.echoAngle,
      color: 'accent', color2: 'secondary', color3: 'primary',
      alpha: 1, glow: flat ? 0 : 0.82,
      p: {
        count: echoCount,
        delay: stepTime,
        dur: eDur,
        step: stepWorld / echoQuadR,
        originX: -(totalShift * 0.5) / echoQuadR,
        starR: (flashR * 0.94) / echoQuadR,
        twist: 0.14 * flipY,
        flat: flatFlag,
        calm: calmFlag,
      },
    });

    // -- Directional reflection sparks under real gravity on key bounce vertices.
    if (sparksPerBurst > 0 && sparkIndices.includes(i)) {
      fx.sprites({
        name: 'sparks', at: bounceAt + 0.01, from: { shape: 'point', at: [vx, vy] }, sprite: 'spark',
        count: calm ? Math.max(1, Math.round(sparksPerBurst * 0.5)) : sparksPerBurst,
        life: [0.15, 0.28],
        dir: node.outAngle, spread: calm ? 0.45 : 0.95,
        speed: calm ? [1.8, 3.4] : [3.2, 6.2], drag: 5.5, gravity: 3.6,
        size: [0.055, 0.095], aspect: [2.4, 4.4],
        sizeOver: flat ? keys([0, 0.95], [0.72, 0.65], [1, 0]) : fall(0.28),
        alphaOver: flat ? 1 : fall(0.35),
        color: ['core', 'accent', 'primary'], glow: flat ? 0 : 1,
      });
    }

    // -- Dynamic light pulse at each bounce vertex.
    fx.light({
      name: 'light', at: bounceAt, dur: 0.2, pos: [vx, vy],
      color: i % 2 === 0 ? 'primary' : 'accent',
      intensity: keys([0, 1.8], [0.3, 0.95], [1, 0]), radius: flashR * 3.2,
    });

    // -- Echoing sound cascade: bright chime + receding bounce chimes.
    if (i === 0) {
      fx.sound('sparkle', { at: bounceAt, pitch: 1.15, volume: 0.85 });
      fx.sound('zap', { at: bounceAt + 0.01, pitch: 1.4, volume: 0.45 });
    } else if (i < 4) {
      const vol = Math.max(0.22, 0.68 - i * 0.14);
      fx.sound('sparkle', { at: bounceAt, pitch: 1.2 + i * 0.14, volume: vol });
    }
  }

  // ---- 3. Buoyant afterglow shimmer motes rising gently across the bounce arena (1 draw item).
  fx.sprites({
    name: 'motes', at: ENTRY_AT + 0.06, emit: TRAVEL_DUR, sprite: 'mote',
    count: Math.max(5, Math.round((4 + N * 1.5) * k)), life: [0.22, 0.36],
    from: { shape: 'box', w: span * 1.35, h: span * 1.0 },
    speed: calm ? [0.2, 0.5] : [0.4, 1.05], drag: 3.2, gravity: -1.5,
    size: [0.055, 0.095],
    sizeOver: flat ? keys([0, 0.4], [0.24, 1], [0.74, 0.65], [1, 0]) : bump(0.24),
    alphaOver: flat ? 1 : fade(0.15, 0.42),
    color: ['accent', 'secondary', 'primary'], glow: flat ? 0 : 0.9,
  });

  // Delayed acoustic echo chime on the final echo tail.
  fx.sound('sparkle', { at: ENTRY_AT + TRAVEL_DUR + Math.min(echoDelay, 0.1), pitch: 1.55, volume: 0.32 });

  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'light.bouncing-flash-echoes',
  title: 'Bouncing flash echoes',
  category: 'light',
  kind: 'echo',
  objects: [],
  use: 'A burst of light ricochets across multiple reflection points, leaving staggered echoing afterimages at each bounce. Place at the centre of the bounce area.',
  find: {
    en: [
      'bouncing light flash echoes',
      'flash echoes',
      'ricochet light',
      'mirror bounce flash',
      'delayed mirror light flashes bouncing',
      'light afterimage bounce',
      'stroboscopic light bounce',
    ],
    zh: ['弹跳闪光残影', '光影反弹回声', '镜面延迟闪光', '折射闪光残像', '连续反光'],
  },
  events: ['hit.blocked', 'shield.hit', 'spell.cast', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  extentMax: 4.1,
  elemental: true,
  params: {
    bounces: { default: 4, min: 2, max: 5, about: 'How many reflection bounce points the light flash strikes.' },
    echoes: { default: 3, min: 1, max: 5, about: 'How many delayed afterimage echoes trail behind each bounce flash.' },
    echoDelay: { default: 0.09, min: 0.035, max: 0.115, about: 'Seconds between consecutive afterimage echoes; longer delays create rhythmic mirror repeats.' },
    echoOffset: { default: 0.24, min: 0.06, max: 0.45, about: 'Distance in units each afterimage echo steps inward along the reflected path.' },
    span: { default: 1.45, min: 0.75, max: 1.95, about: 'Half-width of the zig-zag bouncing light path in units.' },
    flashSize: { default: 0.85, min: 0.46, max: 1.15, about: 'Radius of each bouncing optical star flash in units.' },
    beamWidth: { default: 0.25, min: 0.11, max: 0.42, about: 'Peak width of the bouncing light beams connecting reflection points, in units.' },
    mirrorSize: { default: 0.74, min: 0.34, max: 1.12, about: 'Half-length of the angled mirror reflection glint plane at each bounce point, in units.' },
    sparks: { default: 12, min: 0, max: 28, about: 'Total directional light sparks sprayed off the bounce points; 0 for none.' },
  },
  variants: {
    delayedMirror: {
      about: 'Delayed silver-cyan mirror flashes bouncing between crisp reflection planes with slow rhythmic echoes.',
      colors: ['#74e8ff', '#2759a8', '#f2fbff'],
      params: { bounces: 4, echoes: 4, echoDelay: 0.11, echoOffset: 0.34, mirrorSize: 1.08, beamWidth: 0.17, flashSize: 0.92, sparks: 8 },
      speed: 0.88,
    },
    prismRicochet: {
      about: 'A dazzling violet-gold prism ricochet with five rapid bounces, bold beams and dense star echoes.',
      colors: ['#d46bff', '#4a1d96', '#ffe45e'],
      params: { bounces: 5, echoes: 4, echoDelay: 0.05, echoOffset: 0.28, span: 1.7, beamWidth: 0.34, flashSize: 0.98, sparks: 22 },
      speed: 1.15,
    },
    laserStrobe: {
      about: 'Razor-thin crimson-amber laser bounces with wide offset ghost stars and no drifting motes.',
      colors: ['#ff2e55', '#8f1030', '#ffb703'],
      params: { bounces: 4, echoes: 3, echoDelay: 0.06, echoOffset: 0.42, beamWidth: 0.15, mirrorSize: 0.46, flashSize: 0.78, sparks: 18 },
      parts: { motes: { off: true } },
    },
    solarPulse: {
      about: 'Two heavy golden sunlight bounces with large slow-fading star echoes, thick beams and bright sparks.',
      colors: ['#ffc93c', '#c95f08', '#fff4b8'],
      params: { bounces: 2, echoes: 4, echoDelay: 0.095, echoOffset: 0.22, span: 1.5, flashSize: 1.12, beamWidth: 0.36, mirrorSize: 0.92, sparks: 24 },
      scale: 1.08,
    },
    ghostTrail: {
      about: 'Soft emerald-teal afterimage echoes without mirror planes or sparks, focused on floating light ghosts.',
      colors: ['#38f2c2', '#0d6e6e', '#d6fff4'],
      params: { bounces: 3, echoes: 5, echoDelay: 0.105, echoOffset: 0.38, flashSize: 0.78, beamWidth: 0.15, sparks: 0 },
      parts: { mirrors: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
