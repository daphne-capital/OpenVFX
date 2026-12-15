import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, SpritesSpec, Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { meteorCrater, meteorRock, meteorTarget } from '../../shapes/meteor.ts';
import { ripple } from '../../shapes/warp.ts';

type Param = 'size' | 'angle' | 'fallTime' | 'tailLength' | 'chunks' | 'shockwave' | 'craterHeat' | 'smoke';

const DURATION = 2.3;
const UP = Math.PI / 2;
/** Extra quad margin for rings so their halo never touches the quad edge. */
const RING_ROOM = 1.2;

/** Hot puffs cool from luminous fire to solid smoke as they age. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/**
 * Shared builder for both full and reduced-motion (`calm`) plays.
 * Draw order is deliberate:
 *   - Ground layers (warning target, crater, shockwave ring & dust) sit on the floor underneath aerial fire & debris.
 *   - Falling meteor tail + smoke trail + tumbling boulder streak down to (0, 0) over fallTime.
 *   - On impact, the fireball, starburst flash, flung rock chunks, embers and rising smoke erupt ON TOP of the crater.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const hit = fx.p.fallTime;
  const rad = (fx.p.angle * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // Flat themes enlarge particles via chunk; moderate large puff sizes so fireballs stay balanced with the shockwave.
  const puffScale = S / Math.sqrt(fx.look.chunk);
  // Pixel themes turn alphas between 0.2 and 0.6 into a checkerboard, so keep smoke solid there and shrink it out.
  const smokeAlpha = soft ? 0.62 : 1;
  const soot = (name: string) => fx.recoloured(name) ? 'primary' as const : 'dark' as const;

  // Descent path from upper sky to (0, 0). Sub-linear size scaling keeps large meteors framed cleanly.
  const dropDist = 4.15 * Math.pow(S, 0.5);
  const startX = -sinA * dropDist;
  const startY = cosA * dropDist;
  // Accelerating fall: already visibly entering on the first frame, slamming down fast at impact.
  const travel = (u: number): number => 0.18 * u + 0.82 * u * u;
  const meteorPos = (u: number): Vec2 => {
    const k = 1 - travel(u);
    return [startX * k, startY * k];
  };
  const backX = -sinA;
  const backY = cosA;
  const backAngle = Math.atan2(backY, backX);
  const perpX = cosA;
  const perpY = sinA;

  // Remaining time after impact for the crater glow and rising smoke (leaves a clean empty tail before DURATION).
  const craterDur = Math.max(0.85, Math.min(1.55, fx.duration - hit - 0.12));

  // ---- 1. Ground layers (warning target, crater, shockwave) — drawn first so aerial blast erupts over them ----

  // Ground warning ring: grows on the floor (ground space) until impact.
  const targetSize = 1.65 * S;
  fx.shape(meteorTarget, {
    name: 'warning', space: 'ground', dur: hit, size: targetSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
    alpha: keys([0, 0.45], [0.06, 0.96], [0.95, 1], [1, 0]),
    p: {
      outer: 0.74,
      fill: ramp(0.1, 1, ease.in),
      width: (u) => (0.052 + (calm ? 0 : 0.018 * u)) * Math.sqrt(fx.look.chunk),
      pool: soft ? 0.16 : 0,
    },
  });

  // Glowing scorched crater on the floor: revealed underneath the dissipating fireball and cools for ~1.5 s.
  const craterSize = 1.58 * S * (0.84 + 0.16 * fx.p.craterHeat);
  const craterShrink = keys([0, 0.35], [0.05, 1], [0.78, 1], [1, 0]);
  const craterGlow = (u: number): number => fx.p.craterHeat * 1.18 * Math.max(0, 1 - Math.pow(u, 1.45));

  fx.shape(meteorCrater, {
    name: 'crater', space: 'ground', at: hit, dur: craterDur, size: craterSize,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.62,
    alpha: soft ? keys([0, 0], [0.04, 1], [0.74, 0.95], [1, 0]) : keys([0, 0], [0.03, 1], [0.95, 1], [1, 0]),
    p: { radius: 0.78, heat: craterGlow, shrink: craterShrink, cracks: 7 },
  });

  // Soft heat glow hovering over the molten crater on soft-light themes.
  if (soft) {
    fx.shape(glow, {
      name: 'crater', space: 'ground', at: hit, dur: craterDur * 0.88,
      size: craterSize * 1.08, color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => Math.min(0.85, 0.48 * fx.p.craterHeat) * keys([0, 0], [0.08, 1], [0.65, 0.6], [1, 0])(u),
      p: { radius: 0.86, power: 1.7 },
    });
  }

  // Ground shockwave ring racing outward along the floor; on flat themes it thins to 0 instead of fading to grey.
  const waveR = fx.p.shockwave * S;
  fx.shape(ring, calm
    ? {
      name: 'shockwave', space: 'ground', at: hit + 0.02, dur: 0.52, size: waveR * 0.92 * RING_ROOM,
      color: 'primary', color2: 'core',
      alpha: soft ? keys([0, 0], [0.22, 0.65], [1, 0]) : keys([0, 0.9], [0.85, 0.9], [1, 0]),
      glow: 0.75,
      p: {
        radius: ramp(0.2 / RING_ROOM, 0.88 / RING_ROOM, ease.out),
        width: ramp(0.13 / RING_ROOM, soft ? 0.025 / RING_ROOM : 0.065 / RING_ROOM, ease.out),
        bloom: 0.7,
      },
    }
    : {
      name: 'shockwave', space: 'ground', at: hit, dur: 0.28, size: waveR * RING_ROOM,
      color: 'primary', color2: 'core',
      alpha: soft ? fall(0.24, ease.out) : keys([0, 1], [0.85, 1], [1, 0]),
      glow: 0.88,
      p: {
        radius: ramp(0.16 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic),
        width: ramp(0.18 / RING_ROOM, soft ? 0.028 / RING_ROOM : 0.075 / RING_ROOM, ease.out),
        bloom: 0.75,
      },
    });

  // Ground dust ring thrown outward across the floor on impact.
  fx.sprites({
    name: 'shockwave', space: 'ground', sprite: 'puff', at: hit + 0.01,
    count: (calm ? 12 : 20) * n, emit: 0.04, life: [0.36, 0.56],
    from: { shape: 'ring', r: 0.42 * S },
    speed: calm ? [1.3 * waveR * 0.6, 2.0 * waveR * 0.6] : [2.1 * waveR * 0.78, 3.2 * waveR * 0.78],
    drag: 3.1, size: [0.3 * puffScale, 0.52 * puffScale],
    sizeOver: keys([0, 0.45], [0.3, 1.2], [0.75, 1.1], [1, 0]),
    rot: [0, TAU], spin: [-1.5, 1.5],
    color: ['primary', 'secondary', soot('shockwave')], alpha: soft ? 0.78 : 1, alphaOver: fade(0.06, 0.42), glow: 0.25,
    each: cooling,
  });

  // Scene-image ripple warp on impact (hosts without scene image already show the drawn shockwave ring).
  if (!calm) {
    fx.post(ripple, {
      name: 'shockwave', anchored: true, at: hit + 0.01, dur: 0.44, alpha: fall(0.28, ease.out), fallback: 'none',
      p: { radius: ramp(0.25 * S, waveR * 1.05, ease.outCubic), width: ramp(0.35 * S, 0.58 * S), strength: 0.16 * S },
    });
  }

  // ---- 2. Falling meteor boulder, long fiery tail & smoky contrail ----
  const tailSpan = 0.82 * fx.p.tailLength;
  const tailW = 0.94 * S;
  const rockSize = 0.74 * S;

  // Smoky contrail puffs trailing behind the burning boulder (drawn behind the fiery ribbon & rock).
  // Start each short-lived emitter on the actual flight curve. Once shed,
  // the particles respond to wind and lift independently of the boulder.
  const shed = (spec: SpritesSpec & { count: number; emit: number }): void => {
    const steps = Math.min(12, spec.count);
    for (let i = 0; i < steps; i += 1) {
      const emit = spec.emit / steps;
      const at = i * emit;
      const count = Math.round((i + 1) * spec.count / steps) - Math.round(i * spec.count / steps);
      fx.sprites({
        ...spec, at, emit, count,
        from: { shape: 'disc', r: 0.22 * S, at: meteorPos((at + 0.5 * emit) / hit) },
      });
    }
  };
  const trailSmoke = fx.p.smoke > 0 ? Math.max(1, Math.round(fx.p.smoke * 0.48 * n)) : 0;
  if (trailSmoke > 0) {
    shed({
      name: 'smoke', sprite: 'puff', count: trailSmoke, emit: hit * 0.92,
      life: [0.36, 0.62],
      dir: backAngle, spread: 0.85, speed: [0.42 * S, 1.2 * S], drag: 2.2, gravity: -1.2 * S,
      size: [0.26 * puffScale, 0.44 * puffScale],
      sizeOver: keys([0, 0.55], [0.35, 1.25], [0.75, 1.25], [1, 0]),
      rot: [0, TAU], spin: [-1.2, 1.2], wobble: { amp: 0.08, freq: 1.8 },
      color: ['secondary', soot('smoke'), soot('smoke')], alpha: smokeAlpha, alphaOver: fade(0.1, 0.4), glow: 0.12,
    });
  }

  // Outer fiery tail ribbon: streaks long behind the falling boulder and collapses right into impact.
  const tailDur = hit + 0.025;
  fx.ribbon({
    name: 'tail', dur: tailDur, segments: 24, glow: 0.92,
    color: ['secondary', 'primary', 'core'],
    width: (u) => {
      const f = Math.min(1, (u * tailDur) / hit);
      const shrink = u > hit / tailDur ? 1 - (u - hit / tailDur) / (0.025 / tailDur) : 1;
      return tailW * (0.55 + 0.45 * ease.out(f)) * Math.max(0, shrink);
    },
    taper: (s) => Math.pow(s, 1.2) * (1 - 0.14 * Math.max(0, (s - 0.85) / 0.15)),
    alpha: keys([0, 0.65], [0.07, 0.98], [0.9, 1], [1, 0]),
    path: (s, u) => {
      const tNow = Math.min(1, (u * tailDur) / hit);
      const headDist = 1 - travel(tNow);
      const tailLen = tailSpan * Math.min(1, 0.52 + 0.72 * tNow);
      const along = Math.min(1.12, headDist + (1 - s) * tailLen);
      const flutter = calm ? 0 : Math.sin(s * 12 - u * 28) * 0.09 * S * (1 - s);
      return [startX * along + perpX * flutter, startY * along + perpY * flutter];
    },
  });

  // Inner white-hot plasma core of the tail.
  const coreTailDur = hit + 0.02;
  fx.ribbon({
    name: 'tail', dur: coreTailDur, segments: 16, glow: 1,
    color: ['primary', 'core', 'core'],
    width: (u) => {
      const f = Math.min(1, (u * coreTailDur) / hit);
      const shrink = u > hit / coreTailDur ? 1 - (u - hit / coreTailDur) / (0.02 / coreTailDur) : 1;
      return tailW * 0.45 * (0.6 + 0.4 * f) * Math.max(0, shrink);
    },
    taper: (s) => Math.pow(s, 1.6),
    alpha: keys([0, 0.7], [0.07, 1], [0.9, 1], [1, 0]),
    path: (s, u) => {
      const tNow = Math.min(1, (u * coreTailDur) / hit);
      const headDist = 1 - travel(tNow);
      const tailLen = tailSpan * 0.66 * Math.min(1, 0.52 + 0.72 * tNow);
      const along = Math.min(1.08, headDist + (1 - s) * tailLen);
      return [startX * along, startY * along];
    },
  });

  // Fiery sparks shed along the meteor's path as it burns through the air.
  const trailSparks = Math.round(18 * fx.p.tailLength * n);
  if (trailSparks > 0) {
    shed({
      name: 'tail', sprite: 'spark', count: trailSparks, emit: hit * 0.94,
      life: [0.18 * fx.p.tailLength + 0.08, 0.34 * fx.p.tailLength + 0.14],
      dir: backAngle, spread: 0.75, speed: [1.0 * S, 2.8 * S], drag: 2.5, gravity: -1.0 * S,
      size: [0.055 * S, 0.095 * S], aspect: [2.4, 4.4], sizeOver: fall(0.25),
      alphaOver: fade(0.08, 0.45), color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // Soft heat bloom around the falling rock on soft-light themes.
  if (soft) {
    fx.shape(glow, {
      name: 'meteor', dur: hit, pos: meteorPos, size: rockSize * 1.45,
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.45], [0.08, 0.8], [0.95, 0.92], [1, 0]), p: { radius: 0.9, power: 1.8 },
    });
  }

  // The tumbling burning meteor boulder itself, nose aligned with the entry vector.
  const spinDir = fx.rand.sign();
  fx.shape(meteorRock, {
    name: 'meteor', dur: hit, pos: meteorPos,
    size: (u) => rockSize * (0.76 + 0.28 * ease.out(u)),
    rot: rad, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.78,
    alpha: keys([0, 0.65], [0.05, 1], [0.96, 1], [1, 0]),
    p: {
      radius: 0.5,
      spin: calm ? 0.3 : ramp(0, spinDir * 2.8),
      rough: 0.24,
      cracks: 1.05,
      heat: ramp(0.85, 1.4, ease.in),
    },
  });

  // ---- 3. Aerial impact burst: fireball, flash starburst, sparks & flung rock chunks ON TOP of crater ----

  // Fiery impact burst: hot fireball puffs billowing upward and outward out of the strike point.
  fx.sprites({
    name: 'blast', sprite: 'puff', at: hit, count: 18 * n, emit: calm ? 0.1 : 0.04,
    life: [0.36, 0.58], from: { shape: 'disc', r: 0.36 * S, at: [0, 0.14 * S] },
    dir: UP, spread: 2.35, speed: calm ? [1.1 * S, 2.4 * S] : [2.1 * S, 4.6 * S],
    drag: calm ? 2.8 : 4.2, gravity: -1.6 * S,
    size: [0.46 * puffScale, 0.76 * puffScale],
    sizeOver: calm ? keys([0, 0.45], [0.3, 1.2], [0.75, 1.05], [1, 0]) : keys([0, 0.4], [0.22, 1.26], [0.72, 1.05], [1, 0]),
    rot: [0, TAU], color: ['core', 'core', 'primary', 'secondary', soot('blast')],
    alphaOver: calm ? keys([0, 0], [0.22, 0.95], [0.6, 0.8], [1, 0]) : keys([0, 1], [0.55, 0.88], [1, 0]),
    glow: 0.9, each: cooling,
  });

  // Brief impact starburst & core flash on top of the opening fireball (skipped in reduced motion).
  if (!calm) {
    fx.shape(burst, {
      name: 'blast', at: hit, dur: 0.16, pos: [0, 0.14 * S],
      size: ramp(1.15 * S, 2.35 * S, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core',
      alpha: soft ? fall(0.35) : keys([0, 1], [0.72, 1], [1, 0]),
      glow: 0.92,
      p: { radius: ramp(0.88, soft ? 0.7 : 0.06, ease.in), spikes: 10, sharp: 1.75, inner: ramp(0.38, 0.12), jitter: 0.55 },
    });
    fx.shape(disc, {
      name: 'blast', at: hit, dur: 0.1, pos: [0, 0.1 * S],
      size: ramp(0.58 * S, 1.15 * S, ease.outExpo), color: 'core', color2: 'core',
      alpha: soft ? fall(0.35) : keys([0, 1], [0.65, 1], [1, 0]),
      glow: 1, p: { radius: ramp(0.75, soft ? 0.5 : 0.05, ease.in), bloom: 0.55 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'blast', at: hit, dur: 0.15, pos: [0, 0.12 * S],
        size: ramp(1.3 * S, 2.2 * S, ease.outExpo), color: 'primary', color2: 'core',
        alpha: fall(0.22), glow: 1, p: { radius: 0.88, power: 1.8 },
      });
    }
  }

  // Impact sparks sprayed upward in high ballistic arcs.
  fx.sprites({
    name: 'blast', sprite: 'spark', at: hit, count: (calm ? 9 : 18) * n, emit: 0.03,
    life: [0.36, 0.68], from: { shape: 'disc', r: 0.3 * S },
    dir: UP, spread: 2.1, speed: calm ? [2.2 * S, 4.0 * S] : [4.6 * S, 8.6 * S],
    drag: 2.3, gravity: (calm ? 5.5 : 10.5) * S,
    size: [0.06 * S, 0.105 * S], aspect: [2.5, 4.4], sizeOver: fall(0.35),
    alphaOver: fall(0.45), color: ['core', 'primary', 'secondary'], glow: 1,
  });

  // Flung glowing rock chunks: heavy shards launched high and wide right after the initial impact flash.
  if (fx.p.chunks > 0) {
    fx.sprites({
      name: 'chunks', sprite: 'shard', at: hit + 0.03, count: fx.p.chunks * n, emit: 0.04,
      life: [0.52, 0.9], from: { shape: 'ring', r: 0.35 * S, at: [0, 0.1 * S] },
      dir: UP, spread: 1.72, speed: calm ? [2.6 * S, 4.8 * S] : [5.2 * S, 9.4 * S],
      drag: 1.2, gravity: (calm ? 6.5 : 13.5) * S,
      size: [0.13 * S, 0.24 * S], aspect: [1.15, 1.7], rot: [0, TAU], spin: [-7, 7],
      sizeOver: keys([0, 0.72], [0.1, 1], [0.76, 0.9], [1, 0]),
      alphaOver: fall(0.68), color: ['core', 'primary', 'secondary', 'secondary'], glow: 0.65,
      each: cooling,
    });
  }

  // ---- 4. Aftermath particles: embers & dark smoke rising out of the glowing crater ----

  // Glowing embers rising buoyantly off the molten crater (negative gravity so game gravity/wind reach them).
  const emberCount = Math.round((10 + 12 * fx.p.craterHeat) * n);
  if (emberCount > 0) {
    const emberEmit = Math.max(0.25, craterDur - 0.65);
    fx.sprites({
      name: 'crater', sprite: 'mote', at: hit + 0.08, count: emberCount, emit: emberEmit,
      life: [0.42, 0.64], from: { shape: 'disc', r: 0.85 * S },
      dir: UP, spread: 1.05, speed: [0.45 * S, 1.25 * S], drag: 1.0, gravity: -2.0 * S,
      size: [0.06 * S, 0.11 * S], sizeOver: bump(0.22),
      alphaOver: fade(0.1, 0.42), wobble: { amp: 0.11, freq: 2.2 },
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // Lingering dark smoke rising around and above the glowing crater so the molten fissures stay readable below.
  const craterSmoke = fx.p.smoke * 0.75 * n;
  if (craterSmoke > 0) {
    const smokeEmit = Math.max(0.25, craterDur - 0.7);
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: hit + 0.16, count: craterSmoke, emit: smokeEmit,
      life: [0.48, 0.68], from: { shape: 'ring', r: 0.62 * S, at: [0, 0.24 * S] },
      dir: UP, spread: 0.78, speed: [0.55 * S, 1.35 * S], drag: 0.9, gravity: -2.1 * S,
      size: [0.28 * puffScale, 0.48 * puffScale],
      sizeOver: keys([0, 0.55], [0.3, 1.25], [0.75, 1.2], [1, 0]),
      rot: [0, TAU], spin: [-0.8, 0.8], wobble: { amp: 0.12, freq: 1.5 },
      color: ['secondary', soot('smoke'), soot('smoke')], alpha: smokeAlpha, alphaOver: fade(0.12, 0.38), glow: 0.15,
    });
  }

  // ---- 5. Lighting, camera feel & sound ----
  fx.light({
    name: 'blast', at: hit, dur: Math.min(1.15, craterDur), pos: [0, 0.28 * S], color: 'primary',
    radius: 6.5 * S,
    intensity: calm
      ? keys([0, 0], [0.14, 1.4], [0.5, 0.65], [1, 0])
      : keys([0, 3.0], [0.09, 2.2], [0.38, 1.05], [1, 0]),
  });

  fx.feel(calm ? { at: hit, hitstop: 50 } : { at: hit, shake: 0.74, hitstop: 70, zoom: 0.06 });
  fx.sound('whoosh', { at: 0, pitch: 0.78, volume: 0.7 });
  fx.sound('explosion', { at: hit, pitch: 0.85, volume: 1 });
  fx.sound('heavy', { at: hit + 0.02, pitch: 0.72, volume: 0.85 });
}

export default defineEffect({
  id: 'cosmic.meteor',
  title: 'Meteor strike',
  category: 'cosmic',
  use: 'A burning meteor streaks from the sky onto a telegraphed floor target, slams down in a fiery blast of debris, and leaves a glowing smoking crater. Play it at the impact point.',
  find: {
    en: ['meteor', 'meteor strike', 'meteorite', 'asteroid', 'comet', 'sky fall', 'orbital impact', 'fireball strike', 'crater'],
    zh: ['陨石', '流星坠落', '天降陨石', '彗星撞击', '陨石坑'],
  },
  events: ['explode.large'],
  timing: 'once',
  duration: DURATION,
  extent: 4.1,
  // Holds size 1.8 and shockwave 3.4 together (and angle up to 45 deg).
  extentMax: 8.6,
  center: [0, 1.1],
  elemental: true,
  needs: ['scene-image'],
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall scale of the meteor, impact burst, shockwave and crater; 1 is a crater about two units across.' },
    angle: { default: 28, min: -45, max: 45, about: 'Entry angle in degrees from straight down; positive streaks in from upper left, negative from upper right.' },
    fallTime: { default: 0.6, min: 0.35, max: 1.0, about: 'Seconds the meteor takes to streak down while the warning ring fills before impact.' },
    tailLength: { default: 1, min: 0.35, max: 1.8, about: 'Length of the fiery tail ribbon and trailing spark wake behind the falling rock.' },
    chunks: { default: 16, min: 0, max: 36, about: 'How many glowing rock chunks are flung upward on impact, 0 for none.' },
    shockwave: { default: 2.5, min: 1.2, max: 3.4, about: 'Radius the ground shockwave and dust ring expand to at size 1, in units.' },
    craterHeat: { default: 1, min: 0.25, max: 2.0, about: 'How brightly and widely the impact crater glows and throws up embers before cooling.' },
    smoke: { default: 18, min: 0, max: 38, about: 'How many smoke puffs trail the falling rock and rise from the glowing crater, 0 for none.' },
  },
  variants: {
    comet: {
      about: 'An icy blue comet streaking in at a sharp angle with a long frost tail, crystal shards and light mist.',
      colors: ['#5ce1ff', '#1b4fd6', '#e6fbff'],
      shapes: { shard: 'diamond' },
      params: { angle: 38, tailLength: 1.7, smoke: 4, craterHeat: 0.7 },
    },
    asteroid: {
      about: 'A massive planet-killer boulder with a slower fall, huge shockwave, heavy debris rain and thick smoke.',
      scale: 1.2, shake: 1.6,
      params: { size: 1.45, fallTime: 0.88, angle: 16, chunks: 32, shockwave: 3.2, smoke: 32 },
    },
    arcane: {
      about: 'A violet void-star strike dropping steeply with a blazing plasma tail, bright crater and no smoke.',
      colors: ['#b85cff', '#4815a8', '#f0d6ff'],
      params: { angle: 12, fallTime: 0.45, tailLength: 1.5, chunks: 10, craterHeat: 1.75 },
      parts: { smoke: { off: true } },
    },
    toxic: {
      about: 'A corrosive blight meteor that bursts into green fire and leaves a heavily smoking acid crater.',
      colors: { primary: '#8aff3b', secondary: '#2d7a16', accent: '#d9ff70', core: '#f4ffd6', dark: '#273d1c' },
      params: { chunks: 6, craterHeat: 1.8, smoke: 34, shockwave: 2.9 },
    },
    barrage: {
      about: 'A small, fast meteorette for rapid meteor showers, with a quick fall and lighter shake.',
      speed: 1.35, shake: 0.5,
      params: { size: 0.55, fallTime: 0.4, angle: 34, chunks: 10, smoke: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
