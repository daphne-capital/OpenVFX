import { defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { releaseCone } from '../../shapes/release-cone.ts';

type Param = 'size' | 'forward' | 'coneAngle' | 'coneLength' | 'streaks' | 'ringWidth' | 'sparks' | 'sparkSpeed';

// Margin around ring quads so soft-theme halos are never clipped by the quad edges.
const ROOM = 1.22;

/**
 * Shared builder for both normal and reduced-motion versions.
 * `calm` keeps the directional discharge unmistakable without harsh flashes, snap-bursts, or camera trauma.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const k = Math.sqrt(fx.intensity);
  const fwd = fx.p.forward;
  const soft = fx.look.edge > 0.2;
  const rw = fx.p.ringWidth;

  // Cone half-angle: at forward 0 it opens to a full 360-degree radial burst (PI);
  // as forward rises it tightens smoothly toward the declared coneAngle.
  const coneHalf = lerp(Math.PI, fx.p.coneAngle, Math.pow(fwd, 0.65));

  // ---- 1. Origin flash (0.00..0.14 s): sharp radiant starburst at (0, 0) BEFORE the forward cone shoots out,
  // so stepped themes (toon 15 fps, pixel 12 fps) cleanly read frame 1 as a bright origin flash.
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', dur: 0.14, size: ramp(0.8 * S, 1.5 * S, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: soft ? fall(0.35) : 1, glow: 0.95,
      p: {
        spikes: Math.round(7 + 3 * (1 - fwd)),
        sharp: 2.3,
        inner: keys([0, 0.3], [0.55, 0.16], [0.9, 0]),
        radius: keys([0, 0.94], [0.6, 0.9], [0.92, 0]),
        jitter: 0.45,
      },
    });
    fx.shape(disc, {
      name: 'flash', dur: 0.11, size: ramp(0.32 * S, 0.56 * S, ease.outExpo),
      color: 'core', color2: 'core', alpha: soft ? fall(0.45) : 1, glow: 1,
      p: { radius: keys([0, 0.85], [0.55, 0.72], [0.9, 0]), bloom: 1 },
    });
  } else {
    fx.shape(disc, {
      name: 'flash', dur: 0.22, size: ramp(0.52 * S, 0.86 * S, ease.outCubic),
      color: 'primary', color2: 'core', alpha: soft ? keys([0, 0.75], [0.45, 0.7], [1, 0]) : 1, glow: 0.75,
      p: { radius: keys([0, 0.82], [0.65, 0.68], [0.9, 0]), bloom: 0.65 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'flash', dur: calm ? 0.22 : 0.16, size: ramp(1.15 * S, 1.9 * S, ease.outCubic),
      color: 'primary', color2: 'core', alpha: keys([0, calm ? 0.55 : 0.95], [0.35, calm ? 0.45 : 0.75], [1, 0]), glow: 1,
      p: { power: 1.75 },
    });
  }

  // ---- 2. Thick blast ring (0.04..0.26 s): stays thick and brightly filled in flat themes until a crisp close,
  // avoiding thin ink-only wireframes in toon and broken single-pixel dots in pixel.
  const ringQuad = 1.56 * S * ROOM;
  const ringXScale = 1 - 0.26 * fwd;
  const ringShift = 0.28 * S * fwd;
  const baseThick = Math.min(0.36, 0.22 * rw) / ROOM;
  const ringWidthCurve = soft
    ? keys([0, baseThick], [0.45, baseThick * 0.72], [0.92, 0])
    : keys([0, baseThick], [0.72, Math.max(baseThick * 0.65, 0.085)], [0.82, 0]);
  fx.shape(ring, {
    name: 'ring', at: 0.04, dur: calm ? 0.28 : 0.23,
    pos: (u) => [ringShift * ease.outCubic(u), 0],
    size: [ringQuad * ringXScale, ringQuad],
    color: fx.recoloured('ring') ? 'accent' : 'primary', color2: 'core', glow: 0.92,
    alpha: soft ? fall(0.35, ease.out) : 1,
    p: {
      radius: ramp(0.18 / ROOM, 0.91 / ROOM, calm ? ease.out : ease.outCubic),
      width: ringWidthCurve,
      bloom: 0.95,
    },
  });

  // ---- 3. Floor shock ring (0.05..0.31 s): runs outward along the floor plane.
  const floorQuad = 1.82 * S * ROOM;
  const floorShift = 0.24 * S * fwd;
  const floorThick = Math.min(0.32, 0.19 * rw) / ROOM;
  const floorWidthCurve = soft
    ? keys([0, floorThick], [0.45, floorThick * 0.68], [0.92, 0])
    : keys([0, floorThick], [0.7, Math.max(floorThick * 0.65, 0.085)], [0.8, 0]);
  fx.shape(ring, {
    name: 'floorRing', space: 'ground', at: 0.05, dur: calm ? 0.3 : 0.26,
    pos: (u) => [floorShift * ease.outCubic(u), 0],
    size: floorQuad,
    color: 'secondary', color2: 'primary', glow: 0.85,
    alpha: soft ? keys([0, 0.92], [0.48, 0.75], [1, 0]) : 1,
    p: {
      radius: ramp(0.2 / ROOM, 0.92 / ROOM, calm ? ease.out : ease.outCubic),
      width: floorWidthCurve,
      bloom: 0.8,
    },
  });

  // ---- 4. Second burst of light (0.06..0.38 s): directional cone of streaks shooting boldly forward along +x,
  // punching clearly past the thick blast ring. Starts after stepped frame 1 so the origin flash reads first.
  // Focused forward blasts reach further along +x than an all-round radial discharge.
  const reachUnits = S * fx.p.coneLength * lerp(2.05, 2.9, fwd);
  const coneQuad = reachUnits * (1.02 - 0.34 * fwd);
  const conePosX = reachUnits * 0.56 * fwd;
  const originUvX = -conePosX / Math.max(coneQuad, 0.01);
  const reachUv = (reachUnits * 0.95) / Math.max(coneQuad, 0.01);
  const rayCount = Math.round(fx.p.streaks);
  const rayWidth = (0.084 / Math.pow(rayCount / 9, 0.32)) * (1 + 0.14 * (1 - fwd));

  fx.shape(releaseCone, {
    name: 'cone', at: 0.06, dur: calm ? 0.34 : 0.32,
    pos: [conePosX, 0],
    size: coneQuad,
    color: 'primary', color2: fx.recoloured('cone') ? 'accent' : 'core', color3: 'accent', glow: 0.96,
    alpha: soft ? fall(0.52, ease.out) : 1,
    p: {
      originX: originUvX,
      angle: coneHalf,
      rays: rayCount,
      reach: reachUv,
      head: ramp(0.25, 1, calm ? ease.outCubic : ease.outExpo),
      tail: keys([0, 0], [0.24, 0], [0.88, 1]),
      width: rayWidth,
      shrink: keys([0, 1], [0.66, 0.92], [0.88, 0]),
      wedge: calm ? keys([0, 0.45], [0.38, 0.3], [0.72, 0]) : keys([0, 0.85], [0.22, 0.62], [0.52, 0]),
      bloom: calm ? 0.55 : 0.98,
    },
  });

  // Fast streak needles riding inside the forward burst for extra speed and per-seed life.
  const streakCount = Math.max(4, Math.round(rayCount * 0.85)) * fx.intensity;
  const streakSpeed = (calm ? 7.0 : 14.2) * S * fx.p.coneLength;
  fx.sprites({
    name: 'cone', sprite: 'spark', at: 0.05, count: streakCount, emit: 0.03,
    life: calm ? [0.18, 0.28] : [0.14, 0.26],
    from: { shape: 'disc', r: 0.2 * S },
    dir: fwd > 0.05 ? 0 : undefined,
    spread: fwd > 0.05 ? coneHalf * 1.65 : TAU,
    speed: [streakSpeed * 0.62, streakSpeed],
    drag: 4.0,
    size: [0.065 * Math.sqrt(S), 0.11 * Math.sqrt(S)],
    aspect: [3.4, 6.2],
    rot: 'velocity',
    sizeOver: keys([0, 0.55], [0.16, 1], [0.72, 0.65], [1, 0]),
    alphaOver: fall(0.45),
    color: ['core', 'primary', 'accent'],
    glow: 1,
  });

  // ---- 5. Sparks flying forward and out (0.04..0.44 s): split cleanly by `forward` bias, obeying real gravity.
  const totalSparks = fx.p.sparks * fx.intensity;
  const topSpeed = fx.p.sparkSpeed * (0.45 + 0.55 * S) * (calm ? 0.55 : 1);
  const sparkGrav = (calm ? 2.4 : 5.4) * S;
  const sparkSize: readonly [number, number] = [0.065 * Math.sqrt(S), 0.115 * Math.sqrt(S)];

  const fwdCount = totalSparks * fwd;
  const outCount = totalSparks * (1 - fwd);

  if (fwdCount > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.04, count: fwdCount, emit: 0.03,
      life: [0.22, 0.37],
      from: { shape: 'disc', r: 0.28 * S },
      dir: 0, spread: Math.min(Math.PI * 1.35, coneHalf * 2.0),
      speed: [topSpeed * 0.58, topSpeed * 1.25], drag: 3.5, gravity: sparkGrav,
      size: sparkSize, aspect: [2.8, 5.4], rot: 'velocity',
      sizeOver: keys([0, 1], [0.7, 0.78], [1, 0]), alphaOver: fall(0.55),
      color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
    });
  }
  if (outCount > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.04, count: outCount, emit: 0.03,
      life: [0.22, 0.37],
      from: { shape: 'ring', r: 0.3 * S },
      spread: TAU,
      speed: [topSpeed * 0.44, topSpeed * 0.92], drag: 3.9, gravity: sparkGrav,
      size: sparkSize, aspect: [2.5, 4.6], rot: 'velocity',
      sizeOver: keys([0, 1], [0.7, 0.78], [1, 0]), alphaOver: fall(0.55),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- 6. Lingering glow & drifting embers fading cleanly by 0.48 s (before 0.5 s).
  if (soft) {
    fx.shape(glow, {
      name: 'afterglow', at: 0.04, dur: 0.44,
      pos: (u) => [0.6 * S * fwd * ease.outCubic(u), 0],
      size: [ramp(1.25 * S, (1.65 + 0.7 * fwd) * S, ease.outCubic), ramp(1.15 * S, 1.45 * S, ease.outCubic)],
      color: 'secondary', color2: 'primary',
      alpha: keys([0, 0], [0.14, 0.7 * fx.look.edge], [0.62, 0.24 * fx.look.edge], [1, 0]),
      glow: 1, p: { power: 1.65 },
    });
  }
  fx.sprites({
    name: 'afterglow', sprite: 'mote', at: 0.07, count: Math.max(8, Math.round(11 * k)), emit: 0.05,
    life: [0.24, 0.35],
    from: { shape: 'disc', r: 0.55 * S, at: [0.5 * S * fwd, 0] },
    dir: fwd > 0.1 ? 0 : undefined,
    spread: fwd > 0.1 ? Math.min(TAU, coneHalf * 2.3) : TAU,
    speed: [1.2 * S, 3.0 * S], drag: 2.5, gravity: -1.6 * S,
    size: [0.075 * Math.sqrt(S), 0.135 * Math.sqrt(S)],
    sizeOver: keys([0, 0.3], [0.2, 1], [0.74, 0.78], [1, 0]), alphaOver: fade(0.08, 0.45),
    color: ['core', 'primary', 'secondary'], glow: 0.9,
  });

  // ---- Lighting, camera feel, sound.
  fx.light({
    name: 'light', dur: 0.48, pos: [0.5 * S * fwd, 0], color: 'primary',
    intensity: calm
      ? keys([0, 0.45], [0.18, 1.6], [1, 0])
      : keys([0, 3.0], [0.14, 2.2], [0.55, 0.55], [1, 0]),
    radius: 5.4 * S,
  });
  fx.feel(calm ? { hitstop: 30 } : { shake: 0.55, zoom: 0.06, hitstop: 45 });
  fx.sound('heavy', { volume: 0.95 });
  fx.sound('whoosh', { at: 0.04, pitch: 1.15, volume: 0.72 });
}

export default defineEffect({
  id: 'charge.release',
  title: 'Charge release',
  category: 'charge',
  use: 'A character or weapon lets go of gathered power in one forceful push. Play it at the caster or muzzle, pointing along the direction of the release.',
  find: {
    en: ['charge release', 'energy burst', 'power release', 'unleash', 'blast wave', 'charged shot', 'muzzle burst', 'power surge', 'discharge'],
    zh: ['蓄力释放', '能量爆发', '聚气释放', '蓄力爆发', '气功波发射', '冲击释放'],
  },
  events: ['charge.release'],
  timing: 'once',
  duration: 0.52,
  extent: 2.65,
  center: [0.45, 0],
  // The forward cone reaches size * coneLength * 2.9. Its padded quad spans 1.24 times that.
  extentMax: 13.5,
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 2.2, about: 'Overall scale of the release in units; 1 is a character-sized burst reaching about 2.8 units.' },
    forward: { default: 0.65, min: 0, max: 1, about: 'Forward bias along +x: 0 is a round radial discharge, 1 channels almost all energy forward.' },
    coneAngle: { default: 0.78, min: 0.3, max: 1.6, about: 'Half-angle of the forward light cone in radians: 0.3 is a tight lance, 1.6 a wide fan.' },
    coneLength: { default: 1, min: 0.5, max: 1.7, about: 'Reach of the forward streak cone relative to size: 0.5 is a short punch, 1.7 a long surge.' },
    streaks: { default: 9, min: 4, max: 18, about: 'Number of bright light streaks fanning through the burst; rounded to a whole number.' },
    ringWidth: { default: 1, min: 0.4, max: 2.2, about: 'Thickness of the outward blast ring and floor shock ring: 0.4 is a thin line, 2.2 a heavy band.' },
    sparks: { default: 22, min: 0, max: 48, about: 'Number of sparks thrown forward and outward by the release, 0 for none.' },
    sparkSpeed: { default: 12, min: 5, max: 18, about: 'Top launch speed of the sparks in units per second at size 1; faster sparks fly further.' },
  },
  variants: {
    nova: {
      about: 'An all-round power nova: zero forward bias sends a heavy radial shockwave and 360-degree streaks out in every direction.',
      params: { forward: 0, ringWidth: 1.7, streaks: 14, sparks: 32 },
      shake: 1.3,
    },
    lance: {
      about: 'A focused golden energy lance: all power channeled into a narrow, long jet of streaks with no floor ring.',
      colors: ['#ffd84a', '#ff7b1a', '#fff6b8'],
      params: { forward: 1, coneAngle: 0.35, coneLength: 1.65, streaks: 6, sparkSpeed: 16 },
      parts: { floorRing: { off: true } },
    },
    overcharge: {
      about: 'A massive overcharged discharge: crimson-violet blast with thick rings, dense sparks, and intense camera recoil.',
      colors: ['#ff3b8d', '#6e1cff', '#ffd6f0'],
      params: { size: 1.5, ringWidth: 1.8, streaks: 14, sparks: 42, sparkSpeed: 14 },
      shake: 1.6, zoom: 1.8,
    },
    quick: {
      about: 'A crisp half-charge pop: smaller, faster, and cleaner with fewer sparks and no lingering afterglow.',
      speed: 1.35,
      params: { size: 0.65, coneLength: 0.7, streaks: 5, sparks: 10 },
      parts: { afterglow: { off: true } },
      shake: 0.5, zoom: 0.5,
    },
    void: {
      about: 'A dark arcane release: indigo and cyan streaks sweeping out slowly with crackling spark jitter.',
      colors: ['#6b4cff', '#1c0f5e', '#6bf7ff'],
      speed: 0.75, jitter: 0.45,
      params: { forward: 0.8, coneAngle: 1.2, streaks: 12, ringWidth: 0.6 },
      sounds: { heavy: 'zap' },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
