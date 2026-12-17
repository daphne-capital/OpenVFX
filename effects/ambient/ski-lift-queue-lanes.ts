import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { brassStanchion, snowLaneTrack } from '../../shapes/ambient-ski-lift-queue-lanes.ts';

type Params =
  | 'ropeLength'
  | 'snapForce'
  | 'coilTightness'
  | 'ropeWidth'
  | 'postHeight'
  | 'swoopSag'
  | 'snowSpray'
  | 'hookSparks';

/** Duration of the stanchion pull, rope unspool, taut snap shiver and clean close, in seconds. */
const DURATION = 1.2;

/** Normalized time at which the pulled stanchion plants and the unspooled rope snaps taut. */
const SNAP_U = 0.45;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the stanchion glides smoothly across the snow, unspooling the rope into a gentle
 * catenary without sharp whip oscillations or camera shake.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const span = fx.p.ropeLength;
  const snapF = fx.p.snapForce;
  const coilT = fx.p.coilTightness;
  const rWidth = fx.p.ropeWidth;
  const pHeight = fx.p.postHeight;
  const sagScale = fx.p.swoopSag;
  const sprayN = fx.p.snowSpray;
  const sparkN = fx.p.hookSparks;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hotCore: Role = fx.look.backdrop === 'light' && !fx.recoloured() ? 'gold' : 'core';

  // Layout coordinates (world units) — bold macro presence inside the frame
  const halfLen = span * 0.5 * k;
  const groundY = -0.52 * k;
  const postHalfH = 0.90 * pHeight * k;
  const postHalfW = 0.46 * pHeight * k;
  const postCenterY = groundY + postHalfH * 0.64;
  // Hook eyelet sits at uv = (±0.25, 0.40) inside brassStanchion
  const hookOffsetY = postHalfH * 0.40;
  const hookOffsetX = postHalfW * 0.25;

  // Stanchion pull progress (0 -> 1 over u = 0.02..SNAP_U) with smooth readable glide
  const pullU = (u: number): number => {
    const raw = clamp01((u - 0.02) / (SNAP_U - 0.02));
    return calm ? ease.smooth(raw) : ease.out(raw);
  };

  // Right stanchion base X moves from -0.58 * halfLen out to +halfLen (matches snowLaneTrack xR = mix(-0.36, 0.62, un)!)
  const startX = -halfLen * (0.36 / 0.62);
  const rightPostX = (u: number): number => lerp(startX, halfLen, pullU(u));
  // Slight lift off the snow as the stanchion is hauled, planting cleanly at SNAP_U
  const rightLiftY = (u: number): number => {
    const p = pullU(u);
    return Math.sin(Math.PI * p) * (calm ? 0.12 : 0.24) * pHeight * k;
  };

  // Post recoil lean when the rope snaps taut at SNAP_U
  const snapDecay = (u: number): number => {
    const dt = u - SNAP_U;
    if (dt <= 0) return 0;
    return Math.exp(-dt * 10.0) * Math.sin(dt * (calm ? 16 : 38));
  };
  const snapPulse = (u: number): number => {
    const dt = u - SNAP_U;
    if (dt <= 0) return 0;
    return Math.exp(-dt * 8.0);
  };

  // Clean open/close envelopes (flat shapes drop alpha right after open reaches 0 so no-pop-at-end passes)
  const openEnv = keys([0, 0.72], [0.05, 1], [0.74, 1], [0.85, 0]);
  const flatCutAlpha = keys([0, 1], [0.83, 1], [0.86, 0]);
  const softAlpha = keys([0, 0.65], [0.05, 0.96], [0.74, 0.92], [0.87, 0]);

  // Anchor & pulled hook world positions at time u (tracking post openEnv scale cleanly around pedestal base)
  const baseAnchorY = postCenterY - postHalfH * 0.60;
  const scaledHookDy = (u: number): number => (postHalfH * 0.60 + hookOffsetY) * openEnv(u);
  const leftHookPos = (u: number): Vec2 => {
    const lean = -snapDecay(u) * 0.09 * snapF;
    return [-halfLen + hookOffsetX * openEnv(u) + lean * postHalfH, baseAnchorY + scaledHookDy(u)];
  };
  const rightHookPos = (u: number): Vec2 => {
    const p = pullU(u);
    const dragTilt = Math.sin(Math.PI * p) * (calm ? 0.06 : 0.14);
    const lean = snapDecay(u) * 0.11 * snapF - dragTilt;
    return [
      rightPostX(u) - hookOffsetX * openEnv(u) + lean * postHalfH,
      baseAnchorY + rightLiftY(u) + scaledHookDy(u),
    ];
  };

  // ---- 1. Packed snow queue lane bed & stanchion base snow-cuffs (space: 'ground')
  // laneW = halfLen / 0.62 aligns UV x = ±0.62 directly beneath both stanchion bases!
  const laneW = halfLen / 0.62;
  const laneH = Math.max(0.56, halfLen * 0.46);
  fx.shape(snowLaneTrack, {
    name: 'snowLane',
    space: 'ground',
    dur: DURATION,
    pos: [0, groundY - 0.02 * k],
    size: [laneW, laneH],
    color: own('snowLane') ? 'primary' : 'accent',
    color2: 'secondary',
    color3: own('snowLane') ? 'primary' : hotCore,
    glow: soft ? 0.58 : 0.05,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      unspool: pullU,
      snap: snapPulse,
      open: openEnv,
    },
  });

  // ---- 2. Brass stanchion posts (left stationary anchor + right hauled stanchion)
  fx.shape(brassStanchion, {
    name: 'stanchions',
    dur: DURATION,
    pos: [-halfLen, postCenterY],
    size: [postHalfW, postHalfH],
    rot: (u) => -snapDecay(u) * 0.12 * snapF * (calm ? 0.35 : 1),
    color: 'primary',
    color2: own('stanchions') ? 'secondary' : hotCore,
    color3: 'secondary',
    glow: soft ? 0.72 : 0.08,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      hookSide: 1,
      gleam: (u) => 0.4 + 0.95 * snapPulse(u),
      open: openEnv,
    },
  });

  fx.shape(brassStanchion, {
    name: 'stanchions',
    dur: DURATION,
    pos: (u) => [rightPostX(u), postCenterY + rightLiftY(u)],
    size: [postHalfW, postHalfH],
    rot: (u) => {
      const p = pullU(u);
      const haulTilt = Math.sin(Math.PI * p) * (calm ? -0.07 : -0.17);
      const recoil = snapDecay(u) * 0.16 * snapF * (calm ? 0.35 : 1);
      return haulTilt + recoil;
    },
    color: 'primary',
    color2: own('stanchions') ? 'secondary' : hotCore,
    color3: 'secondary',
    glow: soft ? 0.76 : 0.08,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      hookSide: -1,
      gleam: (u) => 0.48 + 1.05 * snapPulse(u),
      open: openEnv,
    },
  });

  // ---- 3. Parametric curve for the unspooling coiled rope -> low snow swoop -> taut snap shiver
  const coilTurns = 1.4 + 2.2 * coilT;
  const ropePoint = (s: number, u: number): Vec2 => {
    const p0 = leftHookPos(u);
    const p1 = rightHookPos(u);
    const un = pullU(u);
    const bx = lerp(p0[0], p1[0], s);
    const by = lerp(p0[1], p1[1], s);
    const pin = Math.sin(Math.PI * s); // 0 at both hooks, 1 at centre

    // Coil spiral loops unspool smoothly as the stanchion pulls out across the snow
    const opScale = openEnv(u);
    const coilEnv = Math.pow(1 - un, 1.25) * pin * opScale;
    const loopPhase = s * Math.PI * 2 * coilTurns - un * Math.PI * 3.8;
    const coilRadX = (0.11 + 0.16 * coilT) * k * coilEnv;
    const coilRadY = (0.16 + 0.21 * coilT) * k * coilEnv;
    const cx = Math.cos(loopPhase) * coilRadX;
    const cy = Math.sin(loopPhase) * coilRadY;

    // Swooping catenary sag dips low across the snow (skimming cleanly above snow surface), then snaps taut at SNAP_U
    const taut = ease.outCubic(clamp01((u - (SNAP_U - 0.06)) / 0.10));
    const clearance = Math.max(0.25 * k, by - (groundY + 0.04 * k));
    const maxDip = Math.min(0.76 * sagScale * k, clearance * 0.96);
    const tautDip = Math.min(0.15 * sagScale * k, clearance * 0.34);
    const swoopDepth = lerp(maxDip, tautDip, taut) * opScale;
    const sagY = -pin * swoopDepth;

    // Travelling transverse shiver wave running the full length after taut snap
    const dt = u - SNAP_U;
    let shiverY = 0;
    let shiverX = 0;
    if (dt > 0) {
      const env = Math.exp(-dt * (calm ? 12 : 7.8)) * snapF * pin * k * opScale;
      const amp = (calm ? 0.08 : 0.30) * env;
      // Fundamental pluck + 3rd harmonic travelling wave shooting back from right hook to anchor
      const w1 = Math.sin(s * Math.PI * 1.0 - dt * (calm ? 14 : 32));
      const w3 = Math.sin(s * Math.PI * 3.0 + dt * (calm ? 22 : 50)) * 0.62;
      shiverY = (w1 + w3) * amp;
      shiverX = Math.cos(s * Math.PI * 2.0 + dt * 38) * amp * 0.20;
    }

    const finalY = Math.max(groundY + 0.02 * k, by + cy + sagY + shiverY);
    return [bx + cx + shiverX, finalY];
  };

  // Main braided queue rope ribbon (vivid secondary rope contrasting brass posts & alpine snow lane)
  const ropePaint: readonly Role[] = own('queueRope')
    ? ['primary', 'secondary']
    : ['secondary'];
  const ropeWidthCurve = keys([0, 0.55], [0.05, 1], [0.74, 1], [0.83, 0]);
  const ropeAlphaCurve = keys([0, 0.98], [0.82, 0.98], [0.86, 0]);
  fx.ribbon({
    name: 'queueRope',
    dur: DURATION,
    segments: 46,
    head: keys([0, 0.35], [0.07, 1], [1, 1]),
    tail: keys([0, 0], [1, 0]),
    width: (u) => rWidth * (pix ? 1.15 : 1) * k * ropeWidthCurve(u),
    taper: (s) => 0.74 + 0.26 * Math.sin(Math.PI * s),
    path: ropePoint,
    color: ropePaint,
    alpha: ropeAlphaCurve,
    glow: soft ? 0.88 : 0.06,
  });

  // ---- 4. Taut snap tension wave shooting back along the shivering rope + hook snap rings
  const waveDur = DURATION * 0.40;
  const waveAt = DURATION * (SNAP_U - 0.02);
  const wavePaint: readonly Role[] = own('snapWave')
    ? ['primary', 'secondary']
    : soft
      ? ['accent', hotCore]
      : [hotCore, 'accent'];
  fx.ribbon({
    name: 'snapWave',
    at: waveAt,
    dur: waveDur,
    segments: 38,
    // Reverse sweep along s (from pulled right hook s=1 back to left anchor s=0)
    head: keys([0, 0.15], [0.65, 1], [1, 1]),
    tail: keys([0, 0], [0.16, 0], [0.86, 1]),
    width: (u) => rWidth * (0.85 + 0.55 * snapF) * k * keys([0, 0.45], [0.18, 1], [0.7, 0.8], [0.86, 0])(u),
    taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * s),
    path: (s, wu) => {
      const globalU = (waveAt + wu * waveDur) / DURATION;
      return ropePoint(1 - s, clamp01(globalU));
    },
    color: wavePaint,
    alpha: keys([0, 0.98], [0.84, 0.98], [0.90, 0]),
    glow: soft ? 0.98 : 0.14,
  });

  // Crisp tension snap rings popping at the pulled hook (u = SNAP_U) and anchor hook (u = SNAP_U + 0.06)
  const snapRingSize = (0.44 + 0.30 * snapF) * k;
  const ringShape = flat ? solidRing : ring;
  const hookSnapRings: readonly { at: number; pos: Vec2 }[] = [
    { at: DURATION * SNAP_U, pos: rightHookPos(SNAP_U) },
    { at: DURATION * (SNAP_U + 0.06), pos: leftHookPos(SNAP_U + 0.06) },
  ];
  for (const hr of hookSnapRings) {
    fx.shape(ringShape, {
      name: 'snapWave',
      at: hr.at,
      dur: 0.32,
      pos: hr.pos,
      size: (u) => snapRingSize * (0.28 + 0.85 * ease.outCubic(u)),
      color: own('snapWave') ? 'primary' : 'accent',
      color2: own('snapWave') ? 'secondary' : hotCore,
      glow: soft ? 0.94 : 0.1,
      alpha: flat ? keys([0, 1], [0.78, 1], [0.84, 0]) : keys([0, 0.96], [0.24, 0.86], [0.88, 0]),
      p: flat
        ? { radius: 0.78, width: (u) => 0.17 * chunk * keys([0, 1], [0.76, 0])(u) }
        : { radius: 0.78, width: (u) => 0.14 * (1 - u * 0.75), bloom: 0.76 },
    });
  }

  // Dynamic snap light attached to snapWave
  fx.light({
    name: 'snapWave',
    dur: DURATION,
    pos: [0, postCenterY + 0.1],
    color: 'accent',
    intensity: (u) => (0.25 + 1.5 * snapPulse(u) * Math.min(1.6, 0.6 + 0.5 * snapF)) * keys([0, 1], [0.76, 1], [0.88, 0])(u),
    radius: span * 1.45,
  });

  // ---- 5. Kicked snow powder puffs & frost chips under real downward gravity
  if (sprayN >= 1) {
    const snowPaint: readonly Role[] = own('snowSpray') ? ['primary', 'secondary'] : ['secondary', 'accent'];
    const puffUnit = 1 / Math.pow(chunk, 0.3);

    // Snow swept up along the snow line as the rope unspools and the post drags
    fx.sprites({
      name: 'snowSpray',
      sprite: 'puff',
      at: 0.05,
      count: Math.max(3, Math.round(sprayN * 0.55)) * fx.intensity,
      emit: DURATION * 0.38,
      life: [0.30, 0.44],
      from: { shape: 'line', from: [-halfLen * 0.78, groundY + 0.06], to: [halfLen * 0.95, groundY + 0.06] },
      dir: Math.PI / 2,
      spread: 1.05,
      speed: calm ? [0.5, 0.95] : [0.95, 1.9],
      gravity: calm ? 3.5 : 5.8,
      drag: 1.75,
      size: [0.18 * puffUnit, 0.30 * puffUnit],
      sizeOver: flat
        ? keys([0, 0.38], [0.22, 1.08], [0.7, 0.8], [0.94, 0])
        : keys([0, 0.38], [0.25, 1.12], [0.74, 1.16], [1, 0.45]),
      rot: [0, 6.28],
      spin: [-1.8, 1.8],
      alpha: soft ? 0.76 : 1,
      alphaOver: flat ? undefined : fade(0.12, 0.4),
      color: snowPaint,
      glow: soft ? 0.38 : 0.05,
    });

    // Crisp powder burst kicked up where the hauled stanchion plants + rope snaps off the snow
    fx.sprites({
      name: 'snowSpray',
      sprite: 'shard',
      at: DURATION * (SNAP_U - 0.02),
      count: Math.max(3, Math.round(sprayN * 0.45)) * fx.intensity,
      emit: 0.07,
      life: [0.26, 0.40],
      from: { shape: 'line', from: [-halfLen * 0.65, groundY + 0.16], to: [halfLen, groundY + 0.1] },
      dir: Math.PI / 2,
      spread: 1.25,
      speed: calm ? [0.65, 1.2] : [1.25 * Math.sqrt(snapF), 2.5 * Math.sqrt(snapF)],
      gravity: calm ? 4.0 : 6.8,
      drag: 1.35,
      size: pix ? [0.075, 0.12] : [0.085, 0.15],
      sizeOver: flat ? keys([0, 0.5], [0.2, 1], [0.72, 0.7], [0.94, 0]) : bump(0.22),
      rot: [0, 6.28],
      spin: [-4, 4],
      alphaOver: flat ? undefined : fade(0.08, 0.34),
      color: snowPaint,
      glow: soft ? 0.5 : 0.08,
    });
  }

  // ---- 6. Metallic brass hook glints & frost snap sparks flying off the taut rope
  if (sparkN >= 1) {
    const sparkPaint: readonly Role[] = own('hookSparks')
      ? ['primary', 'secondary']
      : soft
        ? [hotCore, 'primary', 'accent']
        : ['primary', 'accent'];
    fx.sprites({
      name: 'hookSparks',
      sprite: 'flare',
      at: DURATION * SNAP_U,
      count: Math.max(3, Math.round(sparkN)) * fx.intensity,
      emit: 0.12,
      life: [0.22, 0.36],
      from: { shape: 'line', from: [-halfLen * 0.9, postCenterY + hookOffsetY - 0.12], to: [halfLen * 0.9, postCenterY + hookOffsetY - 0.12] },
      dir: Math.PI / 2,
      spread: 1.85,
      speed: calm ? [0.6, 1.15] : [1.15 * Math.sqrt(snapF), 2.4 * Math.sqrt(snapF)],
      gravity: calm ? 2.6 : 4.6,
      drag: 1.45,
      size: pix ? [0.07, 0.115] : [0.085, 0.15],
      sizeOver: flat ? keys([0, 0.4], [0.18, 1], [0.7, 0.68], [0.94, 0]) : bump(0.2),
      alphaOver: flat ? undefined : fade(0.08, 0.34),
      color: sparkPaint,
      glow: 0.96,
    });
  }

  // ---- Camera feel & audio
  if (!calm) {
    fx.feel({ at: DURATION * SNAP_U, shake: Math.min(0.32, 0.13 * snapF), zoom: 0.012 });
  }
  fx.sound('whoosh', { at: 0.05, pitch: 1.04, volume: 0.52 });
  fx.sound('pop', { at: DURATION * (SNAP_U - 0.02), pitch: 0.88, volume: 0.54 });
  fx.sound('hit', { at: DURATION * SNAP_U, pitch: 1.32, volume: 0.62 });
  fx.sound('sparkle', { at: DURATION * (SNAP_U + 0.04), pitch: 1.24, volume: 0.42 });
}

export default defineEffect({
  id: 'ambient.ski-lift-queue-lanes',
  title: 'Ski Lift Queue Lanes',
  category: 'ambient',
  kind: 'cord',
  objects: ['snowLane', 'stanchions'],
  use: 'A brass ski-lift stanchion pulls across the snow, unspooling its coiled queue rope until it snaps taut with a crisp shiver.',
  find: {
    en: ['ski lift', 'queue lane', 'stanchion', 'rope unspool', 'rope snap', 'brass post', 'alpine queue', 'snow lane'],
    zh: ['缆车排队', '隔离柱', '拉绳展开', '雪地通道', '铜柱拉绳', '绳索绷紧'],
  },
  events: ['level.start', 'ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  attack: 0.08,
  extent: 2.35,
  center: [0, 0.05],
  // At ropeLength 3.3, postHeight 1.55, snapForce 1.9 and snowSpray 40 the snow lane, posts and spray reach ~3.55 units.
  extentMax: 3.85,
  elemental: true,
  source: 'ski-lift-queue-lanes/stanchion-coil-unspool',
  params: {
    ropeLength: {
      default: 2.3, min: 1.3, max: 3.3,
      about: 'Total distance in units the brass stanchion pulls across the snow as the rope unspools.',
    },
    snapForce: {
      default: 1.0, min: 0.35, max: 1.9,
      about: 'Strength of the taut-rope snap recoil, transverse shiver wave and hook tension pulse.',
    },
    coilTightness: {
      default: 1.0, min: 0.35, max: 1.85,
      about: 'How tightly the hanging rope is coiled before unspooling: 0.35 is a loose swoop, 1.85 is a tight corkscrew.',
    },
    ropeWidth: {
      default: 0.145, min: 0.06, max: 0.22,
      about: 'Thickness of the braided queue rope ribbon stretching between the stanchion hooks, in units.',
    },
    postHeight: {
      default: 1.0, min: 0.6, max: 1.55,
      about: 'Height scale of the brass anchor and hauled stanchion posts.',
    },
    swoopSag: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'How low the unspooling rope swoops toward the packed snow before pulling taut.',
    },
    snowSpray: {
      default: 18, min: 0, max: 40,
      about: 'Loose snow puffs and frost chips kicked up by the sweeping rope and planting base; 0 for none.',
    },
    hookSparks: {
      default: 14, min: 0, max: 32,
      about: 'Metallic brass glints and icy snap sparks flicked off the hooks on taut recoil; 0 for none.',
    },
  },
  variants: {
    alpineVelvet: {
      about: 'Classic alpine lift-queue barrier: warm brass posts, crimson velvet rope swooping low and kicking fresh powder.',
      colors: ['#f4b942', '#d93848', '#8ecae6', '#fff8e7'],
      params: { ropeLength: 2.55, ropeWidth: 0.16, swoopSag: 1.35, snowSpray: 28, snapForce: 1.2 },
    },
    glacierExpress: {
      about: 'High-speed gondola lane: wide icy span, tightly coiled silver-cyan cable, fierce taut whip-snap and frost sparks.',
      colors: ['#caf0f8', '#3a86ff', '#48cae4', '#ffffff'],
      speed: 1.18,
      params: { ropeLength: 3.0, coilTightness: 1.7, snapForce: 1.75, hookSparks: 28, swoopSag: 0.65 },
    },
    nightSlalom: {
      about: 'Floodlit dusk queue setup: tall amber-gold stanchions hauling a heavy orange safety line in a slow sweeping arc.',
      colors: ['#ffbe0b', '#fb5607', '#8338ec', '#fff6cc'],
      speed: 0.82,
      params: { postHeight: 1.38, ropeWidth: 0.19, swoopSag: 1.55, coilTightness: 0.6, snowSpray: 22 },
    },
    tidyRope: {
      about: 'Compact indoor lodge barrier: short stanchion pull, fine taut line, gentle settle and no kicked snow or sparks.',
      scale: 0.86,
      params: { ropeLength: 1.45, snapForce: 0.55, ropeWidth: 0.085, snowSpray: 0, hookSparks: 0 },
      parts: { snowLane: { off: true } },
    },
    pinkBridge: {
      about: 'Stretching pink bridge unspooling from a tight coil across a wide gap and snapping taut with glowing anchor rings.',
      colors: ['#ff3b9a', '#ff66c4', '#ff8ed4', '#ffe8f6'],
      stretch: [1.12, 0.95],
      speed: 0.9,
      intensity: 1.1,
      params: {
        ropeLength: 3.05,
        ropeWidth: 0.22,
        postHeight: 0.78,
        coilTightness: 1.45,
        swoopSag: 0.52,
        snapForce: 0.6,
        snowSpray: 0,
        hookSparks: 14,
      },
      parts: {
        snowLane: { off: true },
        stanchions: { off: true },
        queueRope: { colors: ['#ff2e93', '#ff85d0'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
