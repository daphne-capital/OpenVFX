import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { pendulumBob, pendulumPivot, pendulumRod } from '../../shapes/impact-pendulum-impact.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'armLength'
  | 'startAngle'
  | 'accelCurve'
  | 'swingTime'
  | 'bobSize'
  | 'recoil'
  | 'shockSize'
  | 'sparks'
  | 'smearWidth';

/** Total play duration in seconds: crisp full-arc slam + recoil + clean empty tail for stepped themes. */
const DURATION = 1.0;
/** Quad margin for shock rings so outer bloom never clips. */
const ROOM = 1.18;

/**
 * Pendulum angle (radians) at time t in seconds.
 * Starts cocked high on the left (-startAngle), accelerates nonlinearly down to 0 at impactAt,
 * holds briefly in contact compression, then rebounds backward along -x with normalized damped recoil.
 */
function pendulumAngle(
  t: number,
  impactAt: number,
  bodyEnd: number,
  startAngle: number,
  accelPower: number,
  recoilFrac: number,
): number {
  if (t <= 0) return -startAngle;
  if (t < impactAt) {
    const u = t / impactAt;
    return -startAngle * (1 - Math.pow(u, accelPower));
  }
  const postSpan = Math.max(0.16, bodyEnd - impactAt);
  const r = Math.min(1, (t - impactAt) / postSpan);
  // Brief contact compression hold right at the impact point before rebounding backward.
  if (r < 0.09) return 0;
  const rr = (r - 0.09) / 0.91;
  // Normalized damped rebound so recoilFrac accurately sets the peak backward bounce angle.
  const omega = Math.PI * 1.35;
  const damp = 1.75;
  const tPeak = Math.atan2(omega, damp) / omega;
  const peak = Math.sin(omega * tPeak) * Math.exp(-damp * tPeak);
  const norm = peak > 1e-4 ? 1 / peak : 1;
  const bounce = norm * Math.sin(omega * rr) * Math.exp(-damp * rr);
  return -startAngle * recoilFrac * Math.max(0, bounce);
}

/**
 * Normalised kinetic heat (0..1) on the bob: rises steeply with angular velocity during the accelerating downswing,
 * peaks at collision, and cools down through the recoil.
 */
function kineticHeat(t: number, impactAt: number, accelPower: number): number {
  if (t <= 0) return 0;
  if (t < impactAt) {
    const u = t / impactAt;
    return Math.min(1, Math.pow(u, Math.max(1, accelPower - 1)));
  }
  const after = (t - impactAt) / 0.22;
  return after >= 1 ? 0 : (1 - after) * (1 - after);
}

/** Shared builder for full and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.armLength;
  const startAngle = fx.p.startAngle * (calm ? 0.56 : 1);
  const accelPower = calm ? Math.min(fx.p.accelCurve, 1.75) : fx.p.accelCurve;
  const impactAt = fx.p.swingTime;
  const bobScale = fx.p.bobSize * Math.sqrt(fx.intensity);
  const recoilFrac = fx.p.recoil * (calm ? 0.45 : 1);
  const shockR = fx.p.shockSize * (calm ? 0.72 : 1) * Math.sqrt(fx.intensity);
  const sparkCount = fx.p.sparks * fx.intensity;
  const smearW = fx.p.smearWidth;

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Every layer finishes cleanly by <= 0.88 s so stepped themes (12/15 fps) end completely empty with zero stray specks.
  const maxEnd = DURATION - 0.12;
  const bodyEnd = Math.min(maxEnd, impactAt + 0.44);
  const bobQuad = 0.66 * bobScale;
  const rodLen = Math.max(0.45, L - 0.36 * bobScale);

  const bobPos = (t: number): Vec2 => {
    const a = pendulumAngle(t, impactAt, bodyEnd, startAngle, accelPower, recoilFrac);
    return [L * Math.sin(a), L - L * Math.cos(a)];
  };

  const rodPos = (t: number): Vec2 => {
    const a = pendulumAngle(t, impactAt, bodyEnd, startAngle, accelPower, recoilFrac);
    const mid = rodLen * 0.5;
    return [mid * Math.sin(a), L - mid * Math.cos(a)];
  };

  // Smooth shrink-out for flat themes and smooth fade-out for soft themes near bodyEnd.
  const flatReveal = keys([0, 0.9], [0.06, 1], [0.72, 1], [0.92, 0], [1, 0]);
  const softAlpha = keys([0, 0.88], [0.05, 1], [0.74, 1], [0.96, 0], [1, 0]);

  // ---- 1. Bold accelerating crescent motion smear ribbon sweeping along the circular downswing arc behind the bob.
  const smearAt = impactAt * 0.05;
  const smearEnd = Math.min(maxEnd, impactAt + 0.28);
  const smearDur = smearEnd - smearAt;
  const mainRibbonW = 0.82 * smearW * Math.min(1.4, bobScale) * (calm ? 0.58 : 1) * Math.sqrt(chunk);
  const impactUInSmear = (impactAt - smearAt) / smearDur;

  fx.ribbon({
    name: 'swingArc',
    at: smearAt,
    dur: smearDur,
    segments: 40,
    path: (s) => {
      // Sweeps along the exact circular pendulum arc from release (-startAngle) into the impact point (+0.05).
      const a = -startAngle * (1 - s) + 0.05 * s;
      return [L * Math.sin(a), L - L * Math.cos(a)];
    },
    head: (u) => {
      if (u >= impactUInSmear) return 1;
      const t = smearAt + u * smearDur;
      // Tracks the accelerating bob cleanly down the circular arc.
      return Math.pow(Math.max(0, t / impactAt), Math.max(1.2, accelPower * 0.94));
    },
    tail: (u) => {
      // Anchors near the upper arc through the fast whip so the full accelerating crescent feeds into impact,
      // then snaps cleanly into (0, 0) after collision.
      if (u < impactUInSmear * 0.65) return 0;
      if (u < impactUInSmear) {
        const p = (u - impactUInSmear * 0.65) / (impactUInSmear * 0.35);
        return 0.18 * p * p;
      }
      const post = (u - impactUInSmear) / Math.max(0.05, 1 - impactUInSmear);
      return 0.18 + 0.82 * ease.outCubic(post);
    },
    width: (u) => {
      const pre = Math.min(1, u / Math.max(0.1, impactUInSmear));
      const grow = 0.3 + 0.7 * Math.pow(pre, 1.15);
      const decay =
        u <= impactUInSmear ? 1 : 1 - ease.out((u - impactUInSmear) / Math.max(0.05, 1 - impactUInSmear));
      return mainRibbonW * grow * decay;
    },
    // Slim near release, flaring wide and heavy toward the bottom impact point.
    taper: (s) => (0.18 + 0.82 * Math.pow(s, 0.82)) * Math.min(1, (1 - s) * 12 + 0.2),
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0.1], [0.16, 0.94], [impactUInSmear, 1], [0.92, 0], [1, 0]),
    glow: soft ? 0.88 : 0.22,
  });

  // Outer whip speed-line ribbon igniting on the outer radius during the final accelerating surge into (0, 0).
  const whipAt = impactAt * 0.28;
  const whipEnd = Math.min(maxEnd, impactAt + 0.18);
  const whipDur = whipEnd - whipAt;
  const whipImpactU = (impactAt - whipAt) / whipDur;
  const whipR = L + 0.3 * Math.min(1.3, bobScale);
  fx.ribbon({
    name: 'swingArc',
    at: whipAt,
    dur: whipDur,
    segments: 28,
    path: (s) => {
      const a = -startAngle * 0.86 * (1 - s) + 0.06 * s;
      return [whipR * Math.sin(a), L - whipR * Math.cos(a)];
    },
    head: (u) => (u >= whipImpactU ? 1 : Math.pow(u / Math.max(0.1, whipImpactU), Math.max(1.2, accelPower * 0.7))),
    tail: (u) =>
      u <= whipImpactU * 0.5 ? 0 : ease.inOut((u - whipImpactU * 0.5) / Math.max(0.1, 1 - whipImpactU * 0.5)),
    width: (u) =>
      0.24 * smearW * Math.sqrt(chunk) * (calm ? 0.55 : 1) * keys([0, 0.25], [whipImpactU, 1], [0.9, 0], [1, 0])(u),
    taper: (s) => 0.2 + 0.8 * s,
    color: ['primary', 'accent', fx.recoloured('swingArc') ? 'accent' : 'core'],
    alpha: flat ? 1 : keys([0, 0], [whipImpactU, 0.98], [1, 0]),
    glow: soft ? 0.96 : 0.25,
  });

  // ---- 2. Overhead pivot mount and rigid swinging pendulum arm (part: pendulumArm, object).
  const rodHalfH = rodLen * 0.56;
  const rodHalfW = Math.max(0.28 * Math.min(1.35, bobScale), 0.25);
  fx.shape(pendulumRod, {
    name: 'pendulumArm',
    dur: bodyEnd,
    pos: (u) => rodPos(u * bodyEnd),
    rot: (u) => pendulumAngle(u * bodyEnd, impactAt, bodyEnd, startAngle, accelPower, recoilFrac),
    size: [rodHalfW, rodHalfH],
    color: 'secondary',
    color2: 'accent',
    color3: fx.recoloured('pendulumArm') ? 'primary' : 'core',
    glow: soft ? 0.34 : 0.1,
    alpha: flat ? 1 : softAlpha,
    p: {
      thickness: Math.max(0.22 * Math.sqrt(chunk), pix ? 0.26 : 0),
      span: 0.88,
      reveal: flat ? flatReveal : 1,
    },
  });

  fx.shape(pendulumPivot, {
    name: 'pendulumArm',
    dur: bodyEnd,
    pos: [0, L],
    size: 0.31 * Math.sqrt(Math.min(1.4, bobScale) * chunk),
    color: 'secondary',
    color2: 'accent',
    color3: fx.recoloured('pendulumArm') ? 'primary' : 'core',
    glow: soft ? 0.32 : 0.1,
    alpha: flat ? 1 : softAlpha,
    p: {
      reveal: flat ? flatReveal : 1,
    },
  });

  // ---- 3. Heavy weighted pendulum bob (part: pendulumBob, object).
  fx.shape(pendulumBob, {
    name: 'pendulumBob',
    dur: bodyEnd,
    pos: (u) => bobPos(u * bodyEnd),
    rot: (u) => pendulumAngle(u * bodyEnd, impactAt, bodyEnd, startAngle, accelPower, recoilFrac),
    size: bobQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.44 : 0.12,
    alpha: flat ? 1 : softAlpha,
    p: {
      reveal: flat ? flatReveal : 1,
      heat: (u) => kineticHeat(u * bodyEnd, impactAt, accelPower),
      squash: (u) => {
        if (calm) return 0;
        const dt = u * bodyEnd - impactAt;
        if (dt < 0 || dt > 0.085) return 0;
        return 0.24 * Math.sin((dt / 0.085) * Math.PI);
      },
    },
  });

  // ---- 4. Collision impact flash, starburst & dynamic light right at the contact point (shifted slightly +x on the leading face).
  const hitPos: Vec2 = [0.16 * Math.min(1.3, bobScale), 0];
  if (soft) {
    fx.shape(glow, {
      name: 'impactFlash',
      at: impactAt,
      dur: calm ? 0.17 : 0.14,
      pos: hitPos,
      size: calm
        ? ramp(0.65 * shockR, 1.08 * shockR, ease.outCubic)
        : keys([0, 1.05 * shockR], [0.3, 1.18 * shockR], [1, 0.72 * shockR]),
      color: 'primary',
      color2: fx.recoloured('impactFlash') ? 'accent' : 'core',
      glow: 0.92,
      alpha: calm ? keys([0, 0], [0.22, 0.58], [1, 0]) : keys([0, 0.9], [0.35, 0.74], [1, 0]),
      p: { radius: 0.9, power: 1.9 },
    });
  }

  fx.shape(burst, {
    name: 'impactFlash',
    at: impactAt,
    dur: calm ? 0.16 : 0.14,
    pos: hitPos,
    rot: fx.rand.angle(),
    size: calm
      ? (u) => 0.8 * shockR * keys([0, 0.48], [0.3, 1], [1, 0])(u)
      : (u) => 0.98 * shockR * keys([0, 0.92], [0.36, 1.04], [0.76, 0.52], [1, 0])(u),
    color: 'primary',
    color2: fx.recoloured('impactFlash') ? 'accent' : 'core',
    glow: soft ? 0.92 : 0.22,
    alpha: soft ? keys([0, 1], [0.45, 0.92], [1, 0]) : 1,
    p: {
      radius: 0.9,
      spikes: 9,
      sharp: 1.5,
      inner: calm ? 0.34 : keys([0, 0.44], [0.4, 0.38], [1, 0.14]),
      jitter: 0.35,
    },
  });

  fx.shape(disc, {
    name: 'impactFlash',
    at: impactAt,
    dur: calm ? 0.12 : 0.1,
    pos: hitPos,
    size: (u) => 0.46 * shockR * keys([0, 0.92], [0.5, 1], [1, 0])(u),
    color: 'accent',
    color2: fx.recoloured('impactFlash') ? 'primary' : 'core',
    glow: soft ? 1 : 0.25,
    alpha: soft ? keys([0, 1], [0.5, 0.9], [1, 0]) : 1,
    p: { radius: 0.82, hole: -0.1, bloom: soft ? 0.6 : 0 },
  });

  fx.light({
    name: 'impactFlash',
    at: impactAt,
    dur: 0.24,
    pos: hitPos,
    color: 'primary',
    radius: 3.4 * shockR,
    intensity: calm ? keys([0, 0], [0.22, 1.0], [1, 0]) : keys([0, 2.2], [0.24, 1.85], [1, 0]),
  });

  // ---- 5. Double expanding shock rings snapping out from the collision point.
  const ringAt = impactAt + 0.015;
  const ringDur1 = Math.min(0.24, maxEnd - ringAt);
  const ringAt2 = ringAt + 0.05;
  const ringDur2 = Math.min(0.24, maxEnd - ringAt2);

  if (flat) {
    fx.shape(solidRing, {
      name: 'shockRings',
      at: ringAt,
      dur: ringDur1,
      pos: hitPos,
      size: shockR * ROOM,
      color: 'primary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.18 / ROOM, 0.94 / ROOM, calm ? ease.out : ease.outExpo),
        width: keys([0, (0.24 * Math.sqrt(chunk)) / ROOM], [0.42, (0.17 * Math.sqrt(chunk)) / ROOM], [0.88, 0], [1, 0]),
      },
    });
    fx.shape(solidRing, {
      name: 'shockRings',
      at: ringAt2,
      dur: ringDur2,
      pos: hitPos,
      size: shockR * 1.05 * ROOM,
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.14 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: keys([0, (0.17 * Math.sqrt(chunk)) / ROOM], [0.45, (0.12 * Math.sqrt(chunk)) / ROOM], [0.88, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockRings',
      at: ringAt,
      dur: Math.min(0.28, maxEnd - ringAt),
      pos: hitPos,
      size: shockR * ROOM,
      color: 'primary',
      color2: 'accent',
      glow: 0.95,
      alpha: keys([0, 0.96], [0.28, 0.82], [0.72, 0.32], [1, 0]),
      p: {
        radius: ramp(0.18 / ROOM, 0.94 / ROOM, calm ? ease.out : ease.outExpo),
        width: ramp((calm ? 0.14 : 0.21) / ROOM, 0.02 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
    fx.shape(ring, {
      name: 'shockRings',
      at: ringAt2,
      dur: Math.min(0.28, maxEnd - ringAt2),
      pos: hitPos,
      size: shockR * 1.05 * ROOM,
      color: 'secondary',
      color2: 'accent',
      glow: 0.88,
      alpha: keys([0, 0.78], [0.3, 0.58], [0.76, 0.22], [1, 0]),
      p: {
        radius: ramp(0.14 / ROOM, 0.92 / ROOM, ease.outCubic),
        width: ramp((calm ? 0.12 : 0.17) / ROOM, 0.02 / ROOM, ease.out),
        bloom: 0.7,
      },
    });
  }

  // ---- 6. High-velocity metallic sparks blasted forward along +x (impact tangent) under real gravity.
  const jetScale = Math.sqrt(Math.max(0.6, shockR / 1.45));
  const sparkEmit = calm ? 0.035 : 0.02;
  const maxParticleLife = Math.max(0.22, maxEnd - 0.04 - impactAt - sparkEmit);
  fx.sprites({
    name: 'sparks',
    at: impactAt,
    sprite: 'spark',
    count: Math.max(4, Math.round(sparkCount)),
    emit: sparkEmit,
    life: [Math.min(0.18, maxParticleLife * 0.62), Math.min(0.35, maxParticleLife)],
    from: { shape: 'disc', r: 0.16 * Math.min(1.4, bobScale), at: hitPos },
    dir: 0.12,
    spread: calm ? 1.15 : 1.75,
    speed: calm ? [3.2 * jetScale, 6.0 * jetScale] : [5.2 * jetScale, 10.4 * jetScale],
    drag: 3.8,
    gravity: calm ? 5.5 : 11.2,
    size: soft ? [0.074, 0.118] : pix ? [0.076, 0.108] : [0.086, 0.124],
    aspect: soft ? [2.6, 4.4] : pix ? [1.25, 1.85] : [1.8, 2.7],
    rot: 'velocity',
    sizeOver: keys([0, 0.78], [0.14, 1.12], [0.64, 0.7], [0.92, 0], [1, 0]),
    alphaOver: flat ? undefined : fall(0.48, ease.out),
    color: [fx.recoloured('sparks') ? 'accent' : 'core', 'primary', 'accent'],
    glow: soft ? 0.95 : 0.25,
  });

  // ---- 7. Chunky tumbling shards & impact dust knocked loose at impact under real gravity.
  const debrisEmit = 0.025;
  const maxDebrisLife = Math.max(0.22, maxEnd - 0.04 - impactAt - debrisEmit);
  fx.sprites({
    name: 'debris',
    at: impactAt,
    sprite: 'shard',
    count: Math.max(4, Math.round(sparkCount * 0.5)),
    emit: debrisEmit,
    life: [Math.min(0.2, maxDebrisLife * 0.65), Math.min(0.36, maxDebrisLife)],
    from: { shape: 'disc', r: 0.18 * Math.min(1.4, bobScale), at: hitPos },
    dir: 0.25,
    spread: calm ? 1.3 : 2.1,
    speed: calm ? [2.2 * jetScale, 4.4 * jetScale] : [3.4 * jetScale, 7.4 * jetScale],
    drag: 2.8,
    gravity: calm ? 6.8 : 13.5,
    size: soft ? [0.1, 0.16] : [0.095, 0.145],
    aspect: [1.15, 1.6],
    rot: [0, TAU],
    spin: calm ? [-3.5, 3.5] : [-10, 10],
    sizeOver: keys([0, 0.72], [0.16, 1.05], [0.68, 0.74], [0.92, 0], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.34),
    color: ['accent', 'primary', 'secondary'],
    glow: soft ? 0.6 : 0.15,
  });

  const puffEmit = 0.035;
  const maxPuffLife = Math.max(0.2, maxEnd - 0.04 - (impactAt + 0.015) - puffEmit);
  fx.sprites({
    name: 'debris',
    at: impactAt + 0.015,
    sprite: 'puff',
    count: Math.max(4, Math.round(sparkCount * 0.38)),
    emit: puffEmit,
    life: [Math.min(0.22, maxPuffLife * 0.68), Math.min(0.36, maxPuffLife)],
    from: { shape: 'disc', r: 0.22 * Math.min(1.3, bobScale), at: hitPos },
    dir: 0.35,
    spread: 2.4,
    speed: calm ? [0.7, 1.6] : [1.1, 2.7],
    drag: 3.6,
    gravity: -1.1,
    size: [0.17 / Math.sqrt(chunk), 0.3 / Math.sqrt(chunk)],
    sizeOver: keys([0, 0.42], [0.22, 1.08], [0.68, 0.85], [0.92, 0], [1, 0]),
    rot: [0, TAU],
    spin: [-1.2, 1.2],
    alpha: soft ? 0.66 : 0.9,
    alphaOver: flat ? undefined : fade(0.1, 0.38),
    color: ['secondary', 'primary', 'accent'],
    glow: soft ? 0.22 : 0,
  });

  // ---- 8. Timing signal, camera feel & layered metallic impact audio.
  fx.signal('impact', impactAt);
  fx.feel(
    calm
      ? { at: impactAt, hitstop: 50 }
      : { at: impactAt, shake: Math.min(0.85, 0.48 * Math.sqrt(fx.p.bobSize)), hitstop: 85, zoom: 0.055 },
  );
  fx.sound('whoosh', { at: Math.max(0.02, impactAt * 0.42), volume: 0.5, pitch: 0.82 + 0.08 * accelPower });
  fx.sound('heavy', { at: impactAt, volume: 0.92, pitch: 0.86 });
  fx.sound('hit', { at: impactAt + 0.025, volume: 0.46, pitch: 1.18 });
}

export default defineEffect({
  id: 'impact.pendulum-impact',
  title: 'Accelerating Pendulum Impact',
  category: 'impact',
  use: 'A heavy weighted pendulum accelerates down a circular arc and slams into the impact point with a shockwave, sparks and metallic recoil; place it at the point of impact.',
  find: {
    en: [
      'accelerating pendulum impact',
      'pendulum impact',
      'pendulum slam',
      'swinging weight impact',
      'wrecking ball impact',
      'pendulum trap hit',
      'accelerating swing strike',
      'heavy pendulum smash',
    ],
    zh: ['加速摆锤撞击', '摆锤冲击', '摆锤重击', '铁球撞击', '钟摆撞击特效', '加速挥砸'],
  },
  events: ['hit.heavy', 'attack.heavy', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.25,
  center: [0.05, 0.52],
  // Covers armLength 2.25, startAngle 1.65, bobSize 1.45, shockSize 2.15 and smearWidth 1.8 together.
  extentMax: 3.45,
  elemental: true,
  kind: 'jolt',
  objects: ['pendulumArm', 'pendulumBob'],
  params: {
    armLength: {
      default: 1.65,
      min: 1.15,
      max: 2.25,
      about: 'Length of the rigid pendulum arm from overhead pivot to the impact point, in units.',
    },
    startAngle: {
      default: 1.32,
      min: 0.7,
      max: 1.65,
      about: 'Starting backswing angle in radians; larger angles sweep a wider, faster downswing arc.',
    },
    accelCurve: {
      default: 2.4,
      min: 1.3,
      max: 4.8,
      about: 'Acceleration exponent of the downswing: 1.3 falls steadily, 4.8 holds high then whips violently into impact.',
    },
    swingTime: {
      default: 0.38,
      min: 0.22,
      max: 0.48,
      about: 'Seconds from release at the backswing peak until the pendulum connects at the impact point.',
    },
    bobSize: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Scale of the weighted pendulum bob: 0.65 is a compact plumb weight, 1.45 a massive wrecking mass.',
    },
    recoil: {
      default: 0.36,
      min: 0.08,
      max: 0.72,
      about: 'Fraction of the starting swing angle the pendulum rebounds backward after striking.',
    },
    shockSize: {
      default: 1.42,
      min: 0.85,
      max: 2.15,
      about: 'Outer radius of the collision shock rings and starburst at the impact point, in units.',
    },
    sparks: {
      default: 18,
      min: 4,
      max: 36,
      about: 'Number of metallic sparks and tumbling shards blasted forward along +x at impact.',
    },
    smearWidth: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Thickness of the accelerating motion smear ribbon trailing behind the swinging bob.',
    },
  },
  variants: {
    wreckingBall: {
      about: 'A colossal demolition pendulum: oversized fiery iron bob, long arm, massive shockwave and heavy camera punch.',
      colors: ['#ff7a29', '#4a3a3a', '#ffd95e'],
      params: { armLength: 2.1, bobSize: 1.38, shockSize: 2.0, sparks: 32, accelCurve: 3.4, recoil: 0.24 },
      shake: 1.5,
      zoom: 1.5,
      hitstop: 1.3,
      pitch: 0.78,
    },
    guillotineSnap: {
      about: 'A lightning-fast cold steel whip: rapid downswing with extreme whip acceleration, icy cyan flash and crisp recoil.',
      colors: ['#5ce6ff', '#274d7a', '#f0fbff'],
      params: { swingTime: 0.24, accelCurve: 4.5, bobSize: 0.82, smearWidth: 1.55, recoil: 0.16, shockSize: 1.32 },
      pitch: 1.3,
    },
    clockworkBell: {
      about: 'A resonant brass pendulum strike: bold golden-bronze hues, wide echoing shock rings and high bouncy recoil.',
      colors: ['#f2b73f', '#6b4726', '#fff0a8'],
      params: { startAngle: 1.48, recoil: 0.68, shockSize: 1.95, sparks: 10, swingTime: 0.44, accelCurve: 2.1 },
      pitch: 1.08,
    },
    arcaneCenser: {
      about: 'A mystical swinging strike: luminous violet-magenta trail with wide smear, buoyant sparks and shifted arm hue.',
      colors: ['#c55cff', '#482085', '#61f2ff'],
      params: { smearWidth: 1.7, accelCurve: 3.2, bobSize: 0.92, sparks: 24, recoil: 0.48 },
      gravity: 0.35,
      parts: { pendulumArm: { hue: 40 } },
    },
    firelightSwing: {
      about: 'A bronze pendulum catches a warm flare of firelight at the bottom of its swing.',
      colors: ['#cf4816', '#503037', '#ffb74d'],
      speed: 0.58,
      params: { armLength: 1.95, startAngle: 0.94, accelCurve: 1.9, swingTime: 0.46, bobSize: 1.14, recoil: 0.56 },
      parts: {
        swingArc: { off: true },
        impactFlash: { off: true },
        shockRings: { off: true },
        sparks: { off: true },
        debris: { off: true },
      },
      shake: 0,
      zoom: 0,
      hitstop: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
