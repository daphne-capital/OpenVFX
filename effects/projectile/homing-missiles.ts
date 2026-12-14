import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'count' | 'spread' | 'curve' | 'reach' | 'flight' | 'headSize' | 'trail' | 'impact';

/** Total duration in seconds: about 1 s for the full staggered homing volley and its arrival rings. */
const DURATION = 1.15;
/** Extra margin around expanding arrival rings so soft bloom never clips at the quad edge. */
const ROOM = 1.24;

interface MissilePlan {
  tStart: number;
  flightDur: number;
  tHit: number;
  launchAng: number;
  launchArm: number;
  approachAng: number;
  approachArm: number;
  hitOffX: number;
  hitOffY: number;
}

/** Progress along the cubic Bezier path over flight fraction u in 0..1: brisk launch, wide turn, accelerating dive. */
function pathProgress(u: number): number {
  const c = u < 0 ? 0 : u > 1 ? 1 : u;
  return 0.28 * c + 0.72 * c * c * (1.3 - 0.3 * c);
}

/** Evaluate a cubic Bezier position and tangent vector at parameter s in 0..1. */
function evalCubic(
  ox: number, oy: number, c1x: number, c1y: number, c2x: number, c2y: number, gx: number, gy: number, s: number,
): readonly [number, number, number, number] {
  const t = s < 0 ? 0 : s > 1 ? 1 : s;
  const m = 1 - t;
  const m2 = m * m;
  const t2 = t * t;
  const x = m2 * m * ox + 3 * m2 * t * c1x + 3 * m * t2 * c2x + t2 * t * gx;
  const y = m2 * m * oy + 3 * m2 * t * c1y + 3 * m * t2 * c2y + t2 * t * gy;
  const vx = 3 * m2 * (c1x - ox) + 6 * m * t * (c2x - c1x) + 3 * t2 * (gx - c2x);
  const vy = 3 * m2 * (c1y - oy) + 6 * m * t * (c2y - c1y) + 3 * t2 * (gy - c2y);
  return [x, y, vx, vy];
}

/** Shared builder for full and reduced motion (`calm`: fewer seekers, gentler arcs, no shake or zoom). */
function make(fx: Fx<Params>, calm: boolean): void {
  const rawCount = Math.max(2, Math.min(10, Math.round(fx.p.count)));
  const count = calm ? Math.max(2, Math.round(rawCount * 0.5)) : rawCount;
  const spread = fx.p.spread * (calm ? 0.65 : 1);
  const curve = fx.p.curve * (calm ? 0.5 : 1);
  const reach = fx.p.reach;
  const baseFlight = fx.p.flight;
  const headSize = fx.p.headSize;
  const trailFrac = fx.p.trail;
  const popScale = fx.p.impact;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;

  // With a target the volley launches from the origin into fx.target; without one it spans [-reach/2, +reach/2].
  const getEndpoints = (): readonly [number, number, number, number] => {
    const t = fx.target;
    if (t) return [0, 0, t[0], t[1]];
    return [-reach * 0.5, 0, reach * 0.5, 0];
  };

  // Plan staggered launches, arrival times (0.05 s apart, tightened gently at high count to fit inside DURATION),
  // wide alternating fan angles, and distinct dive-in sides around the target.
  const maxHitSpan = Math.max(0.08, DURATION - 0.28 - baseFlight);
  const hitStep = count > 1 ? Math.min(0.05, maxHitSpan / (count - 1)) : 0;
  const launchStep = count > 1 ? Math.min(0.016, 0.1 / (count - 1)) : 0;
  const flip = fx.rand.sign();
  const plans: MissilePlan[] = [];

  for (let i = 0; i < count; i += 1) {
    const side = (i % 2 === 0 ? 1 : -1) * flip;
    const rank = Math.floor(i / 2);
    const halfCount = Math.max(1, Math.ceil(count / 2));
    // Spread missiles from inner tight swoops to wide outer loops that whip round and dive in from the far side.
    const tier = halfCount === 1 ? 0.6 : rank / (halfCount - 1);
    const launchAng = side * (0.22 + 0.78 * tier) * (spread * 0.5) + fx.rand.range(-0.1, 0.1);
    const launchArm = (0.34 + 0.24 * curve) * (0.72 + 0.48 * tier) * fx.rand.range(0.92, 1.08);
    // Distinct dive-in directions around the target: inner dives from front-diagonal, mid from top/bottom,
    // outer bends all the way past the target and dives back in from the far side!
    const diveSpan = 0.5 + 1.55 * tier + 0.48 * (curve - 0.5);
    const approachAng = Math.PI - side * diveSpan + fx.rand.range(-0.12, 0.12);
    const approachArm = (0.28 + 0.28 * curve) * (0.7 + 0.52 * tier) * fx.rand.range(0.92, 1.08);
    const tStart = i * launchStep;
    const tHit = baseFlight + i * hitStep;
    const hitSpread = 0.24 * popScale;
    const hitAng = approachAng + Math.PI + fx.rand.range(-0.35, 0.35);
    const hitRad = fx.rand.range(0.05, hitSpread);
    plans.push({
      tStart,
      flightDur: Math.max(0.18, tHit - tStart),
      tHit,
      launchAng,
      launchArm,
      approachAng,
      approachArm,
      hitOffX: Math.cos(hitAng) * hitRad,
      hitOffY: Math.sin(hitAng) * hitRad,
    });
  }

  /** Sample missile `m` along its live homing Bezier curve at path parameter s in 0..1. */
  const sampleMissile = (m: MissilePlan, s: number): readonly [number, number, number, number] => {
    const [ox, oy, tx, ty] = getEndpoints();
    const gx = tx + m.hitOffX;
    const gy = ty + m.hitOffY;
    const dx = gx - ox;
    const dy = gy - oy;
    const dist = Math.max(0.4, Math.hypot(dx, dy));
    const fxu = dx / dist;
    const fyu = dy / dist;
    const lxu = -fyu;
    const lyu = fxu;

    const ca = Math.cos(m.launchAng);
    const sa = Math.sin(m.launchAng);
    const c1x = ox + (ca * fxu + sa * lxu) * (dist * m.launchArm);
    const c1y = oy + (ca * fyu + sa * lyu) * (dist * m.launchArm);

    const cb = Math.cos(m.approachAng);
    const sb = Math.sin(m.approachAng);
    const c2x = gx + (cb * fxu + sb * lxu) * (dist * m.approachArm);
    const c2y = gy + (cb * fyu + sb * lyu) * (dist * m.approachArm);

    return evalCubic(ox, oy, c1x, c1y, c2x, c2y, gx, gy, s);
  };

  // ====================================================================
  // LAUNCH FAN BURST AT ORIGIN
  // ====================================================================
  const [ox0, oy0] = getEndpoints();
  if (soft) {
    fx.shape(glow, {
      name: 'launch', dur: 0.16, pos: () => [getEndpoints()[0], getEndpoints()[1]],
      size: ramp(headSize * 2.4, headSize * 5.2, ease.outExpo), color: 'primary', color2: 'core',
      alpha: fall(0.15, ease.out), glow: 1, p: { power: 1.7 },
    });
  }
  fx.sprites({
    name: 'launch', sprite: 'spark', count: (calm ? 4 : 8) * k, emit: 0.06, life: [0.14, 0.24],
    from: { shape: 'point', at: [ox0, oy0] }, dir: 0, spread: Math.min(spread, 3.6),
    speed: [2.2, 4.6], drag: 6, gravity: 1.5,
    size: [0.045, 0.075], aspect: soft ? [2.2, 3.8] : pixel ? 1 : [1.5, 2.4],
    sizeOver: fall(0.25), alphaOver: fall(0.35), color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
  });

  // ====================================================================
  // CURLING, TAPERING HOMING TRAILS (one silky ribbon per seeker)
  // ====================================================================
  for (let i = 0; i < plans.length; i += 1) {
    const m = plans[i]!;
    const tailHang = Math.min(0.18, Math.max(0.08, trailFrac * 0.24));
    const ribDur = Math.min(DURATION - m.tStart - 0.06, m.flightDur + tailHang);
    const uHit = Math.min(0.95, m.flightDur / Math.max(ribDur, 0.01));
    // Bold enough in toon & pixel so the curling, converging trails read as unbroken anime ribbons.
    const ribWidth = headSize * (soft ? 1.48 : pixel ? 1.85 : 1.65);

    fx.ribbon({
      name: 'trails', at: m.tStart, dur: ribDur, segments: 28,
      path: (s): Vec2 => {
        const pt = sampleMissile(m, s);
        return [pt[0], pt[1]];
      },
      head: (u) => (u < uHit ? pathProgress(u / Math.max(uHit, 1e-4)) : 1),
      tail: (u) => {
        if (u < uHit) return Math.max(0, pathProgress(u / Math.max(uHit, 1e-4)) - trailFrac);
        const tailAtHit = Math.max(0, 1 - trailFrac);
        const kZip = (u - uHit) / Math.max(1 - uHit, 1e-4);
        return tailAtHit + (1 - tailAtHit) * ease.out(kZip);
      },
      width: (u) => {
        if (u < 0.06) return ribWidth * ease.out(u / 0.06);
        if (u < uHit) return ribWidth;
        return ribWidth * Math.max(0, 1 - ease.in((u - uHit) / Math.max(1 - uHit, 1e-4)));
      },
      taper: pixel ? (q) => 0.28 + 0.72 * q : (q) => q ** 0.85,
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.88], [uHit, 0.98], [1, 0]),
      glow: soft ? 0.92 : 0,
    });
  }

  // ====================================================================
  // GLOWING SEEKER HEADS (batched consecutive marks riding each ribbon tip)
  // ====================================================================
  for (let i = 0; i < plans.length; i += 1) {
    const m = plans[i]!;
    const ride = (p: Particle): void => {
      const [x, y, vx, vy] = sampleMissile(m, pathProgress(p.u));
      p.x = x;
      p.y = y;
      p.rot = Math.atan2(vy, vx);
    };
    if (soft) {
      fx.sprites({
        name: 'heads', at: m.tStart, sprite: 'glow', count: 1, life: m.flightDur,
        size: headSize * 2.8, sizeOver: keys([0, 0.5], [0.1, 1], [0.92, 1.1], [1, 0.2]),
        color: 'primary', alpha: 0.72, alphaOver: keys([0, 0.7], [0.9, 1], [1, 0]), each: ride,
      });
    }
    fx.sprites({
      name: 'heads', at: m.tStart, sprite: pixel ? 'mote' : 'spark', count: 1, life: m.flightDur,
      size: headSize * (pixel ? 0.95 : 1.0), aspect: pixel ? 1 : soft ? 2.0 : 1.8,
      sizeOver: keys([0, 0.5], [0.1, 1], [0.9, 1.12], [1, 0.15]),
      color: soft ? 'core' : 'primary', alphaOver: flat ? 1 : keys([0, 1], [0.92, 1], [1, 0]),
      glow: soft ? 1 : 0, each: ride,
    });
    if (!soft && !pixel) {
      // Toon bright hot nose highlight inside the inked seeker dart.
      fx.sprites({
        name: 'heads', at: m.tStart, sprite: 'mote', count: 1, life: m.flightDur,
        size: headSize * 0.48, sizeOver: keys([0, 0.5], [0.1, 1], [0.9, 1], [1, 0.1]),
        color: 'core', alphaOver: 1, glow: 0, each: ride,
      });
    }
  }

  // ====================================================================
  // STAGGERED ARRIVAL POPS, RINGS & SPARKS (0.05 s apart at the target)
  // ====================================================================
  for (let i = 0; i < plans.length; i += 1) {
    const m = plans[i]!;
    const hitPos = (): Vec2 => {
      const [, , tx, ty] = getEndpoints();
      return [tx + m.hitOffX, ty + m.hitOffY];
    };
    const rem = Math.max(0.14, DURATION - m.tHit - 0.06);
    const ringDur = Math.min(0.2, rem);
    const ringSize = (0.68 + 0.18 * (i / Math.max(1, plans.length - 1))) * popScale * ROOM;

    if (flat) {
      fx.shape(solidRing, {
        name: 'rings', at: m.tHit, dur: ringDur, pos: hitPos, size: ringSize,
        color: 'primary', color2: 'core', glow: 0,
        p: {
          radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outCubic),
          width: keys([0, 0.34 / ROOM], [0.45, 0.24 / ROOM], [0.82, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'rings', at: m.tHit, dur: ringDur, pos: hitPos, size: ringSize,
        color: 'primary', color2: 'core', glow: 0.92, alpha: fall(0.18, ease.out),
        p: {
          radius: ramp(0.14 / ROOM, 0.9 / ROOM, ease.outCubic),
          width: ramp(0.22 / ROOM, 0.035 / ROOM, ease.out),
          bloom: 0.95,
        },
      });
    }
  }

  // Arrival pop flashes & starburst flares (consecutive marks batch cleanly into one item).
  for (let i = 0; i < plans.length; i += 1) {
    const m = plans[i]!;
    const rem = Math.max(0.12, DURATION - m.tHit - 0.06);
    const popLife = Math.min(0.15, rem);
    const placePop = (p: Particle): void => {
      const [, , tx, ty] = getEndpoints();
      p.x = tx + m.hitOffX;
      p.y = ty + m.hitOffY;
    };
    if (soft) {
      fx.sprites({
        name: 'pops', at: m.tHit, sprite: 'glow', count: 1, life: popLife,
        size: 0.52 * popScale, sizeOver: ramp(0.4, 1.3, ease.outExpo),
        color: 'primary', alpha: 0.88, alphaOver: fall(0.1), each: placePop,
      });
    }
    fx.sprites({
      name: 'pops', at: m.tHit, sprite: 'flare', count: 1, life: popLife,
      size: 0.3 * popScale, sizeOver: bump(0.22), rot: [0, 6.28], spin: calm ? 0 : [-5, 5],
      color: ['core', 'primary'], alphaOver: flat ? 1 : fall(0.3), glow: soft ? 1 : 0, each: placePop,
    });
  }

  // Arrival directional impact sparks (real gravity + wind for crisp physics and forces-kept).
  const sparksPerHit = Math.max(2, Math.round((calm ? 2 : 5) * k));
  for (let i = 0; i < plans.length; i += 1) {
    const m = plans[i]!;
    const [, , tx, ty] = getEndpoints();
    const rem = Math.max(0.14, DURATION - m.tHit - 0.06);
    const sparkMax = Math.min(0.22, rem);
    fx.sprites({
      name: 'sparks', at: m.tHit, sprite: 'spark', count: sparksPerHit, life: [sparkMax * 0.58, sparkMax],
      from: { shape: 'point', at: [tx + m.hitOffX, ty + m.hitOffY] },
      speed: [3.2 * popScale, 6.8 * popScale], drag: 4.8, gravity: 4.5,
      size: [0.055, 0.09], aspect: soft ? [2.4, 4.0] : pixel ? 1 : [1.6, 2.4],
      sizeOver: fall(0.3), alphaOver: fall(0.4), color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
    });
  }

  // ====================================================================
  // LIGHT, SIGNAL, SOUND & CAMERA FEEL
  // ====================================================================
  const firstHit = plans[0]!.tHit;
  const lastHit = plans[plans.length - 1]!.tHit;
  const lightDur = Math.min(DURATION - 0.06, lastHit + 0.22);
  fx.light({
    name: 'light', dur: lightDur, pos: [getEndpoints()[2], getEndpoints()[3]], color: 'primary',
    radius: 2.5 + popScale * 1.4,
    intensity: (u) => {
      const t = u * lightDur;
      if (t < firstHit) return 0.2 + 0.4 * (t / Math.max(firstHit, 0.01));
      if (t <= lastHit + 0.04) return 1.65;
      return 1.65 * Math.max(0, 1 - (t - lastHit - 0.04) / Math.max(lightDur - lastHit - 0.04, 0.01));
    },
  });

  fx.signal('hit', firstHit);
  fx.sound('shoot', { volume: 0.65, pitch: 1.15 });
  fx.sound('whoosh', { at: 0.06, volume: 0.45, pitch: 1.28 });
  fx.sound('pop', { at: firstHit, volume: 0.55, pitch: 1 });
  fx.sound('hit', { at: plans[Math.floor(plans.length / 2)]!.tHit, volume: 0.6, pitch: 1.12 });
  fx.sound('pop', { at: lastHit, volume: 0.6, pitch: 1.24 });
  if (!calm) {
    fx.feel({ at: 0, shake: 0.06 });
    fx.feel({ at: firstHit, shake: 0.12 });
    fx.feel({ at: lastHit, shake: 0.16, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'projectile.homing-missiles',
  title: 'Homing missiles',
  category: 'projectile',
  use: 'A volley of glowing seekers fans out from the origin, swings wide on curling trails and dives into the target from different sides in rapid staggered hits. Pass target to home onto a foe.',
  find: {
    en: ['homing missiles', 'seeker volley', 'magic missiles', 'swarm missiles', 'homing projectiles', 'curving missiles', 'itano circus', 'lock on'],
    zh: ['追踪导弹', '追踪弹幕', '齐射飞弹', '制导导弹', '弧线飞弹', '魔法飞弹群'],
  },
  events: ['projectile.fire', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  // At reach 10 or curve 1.8 the sweeping arcs reach up to ~8 units from the midpoint.
  extentMax: 8.6,
  elemental: true,
  source: 'projectiles/homing-curve-dodge',
  params: {
    count: { default: 6, min: 2, max: 10, about: 'Number of homing seekers launched in the volley; rounded to a whole number.' },
    spread: { default: 2.3, min: 0.6, max: 3.8, about: 'Fan angle in radians the missiles leave the origin across: 0.6 is narrow, 3.8 fans wide.' },
    curve: { default: 1, min: 0.25, max: 1.8, about: 'How wide the seekers swing out and bend round before diving into the target.' },
    reach: { default: 5, min: 2.2, max: 10, about: 'Distance flown along +x when no target is given, in units.' },
    flight: { default: 0.54, min: 0.3, max: 0.68, about: 'Seconds the first seeker takes to reach the target; later missiles arrive staggered behind it.' },
    headSize: { default: 0.14, min: 0.08, max: 0.28, about: 'Radius of each glowing seeker head and width of its curling trail.' },
    trail: { default: 0.56, min: 0.15, max: 0.82, about: 'Length of each thin, tapering ribbon trail as a share of the flight path.' },
    impact: { default: 1, min: 0.4, max: 2, about: 'Size of the arrival pop, expanding ring and spark scatter at each hit.' },
  },
  variants: {
    barrage: {
      about: 'A full missile swarm: ten fiery seekers fanning out wide on sweeping loops with bold impact rings.',
      colors: ['#ff8826', '#d42215', '#ffe985'],
      params: { count: 10, spread: 3.4, curve: 1.45, trail: 0.6, impact: 1.3 },
      shake: 1.5,
    },
    arcane: {
      about: 'A volley of violet magic darts: five brisk, tightly curling seekers with long glowing trails and star pops.',
      colors: ['#b56bff', '#4c18b8', '#f0dcff'],
      shapes: { spark: 'star', mote: 'diamond' },
      params: { count: 5, flight: 0.42, curve: 1.3, trail: 0.68, headSize: 0.12 },
      parts: { launch: { off: true } },
    },
    micro: {
      about: 'A quick cluster of tiny needle seekers: four fast pinpoint darts on tight arcs with light pops.',
      params: { count: 4, spread: 1.2, curve: 0.45, flight: 0.34, headSize: 0.09, impact: 0.6 },
      volume: 0.7,
      pitch: 1.3,
    },
    plasma: {
      about: 'Three heavy emerald plasma orbs swinging on huge lazy arcs that detonate in wide rings.',
      colors: ['#4dff88', '#0d8a55', '#e3ffed'],
      params: { count: 3, spread: 3, curve: 1.65, headSize: 0.24, impact: 1.8, flight: 0.62 },
      pitch: 0.8,
    },
    clean: {
      about: 'Pure curling trails and glowing heads: six sleek cyan seekers with long trails and no impact sparks.',
      colors: ['#4ce8ff', '#1462b8', '#e8fdff'],
      params: { count: 6, curve: 1.2, trail: 0.7 },
      parts: { sparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
