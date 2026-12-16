import { bump, defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { crystalFacet, crystalRing } from '../../shapes/crystal-bounce.ts';

type Params = 'bounces' | 'arcHeight' | 'reach' | 'crystalSize' | 'trailWidth' | 'ringSize' | 'shards' | 'glints';

interface Hop {
  t0: number;
  t1: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  peak: number;
}

const DURATION = 1.5;
const TRAVEL_DUR = 0.98;
const RESTITUTION = 0.62;
const Y_GROUND = -0.82;

/** Shared builder for full and reduced-motion versions (`calm` softens arcs, removes spin, burst flashes and shake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const hopCount = Math.max(2, Math.min(5, Math.round(fx.p.bounces)));
  const arcH = fx.p.arcHeight * (calm ? 0.62 : 1);
  const reach = fx.p.reach;
  const bodyR = fx.p.crystalSize;
  const trailW = fx.p.trailWidth;
  const ringR = fx.p.ringSize;
  const shardCount = Math.round(fx.p.shards);
  const glintCount = Math.round(fx.p.glints);

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // With a target the crystal light bounces from origin to target; without one it hops across the frame along +x.
  const startPos: Vec2 = fx.target ? [0, 0] : [-reach * 0.5, Y_GROUND];
  const endPos: Vec2 = fx.target ? fx.target : [reach * 0.5, Y_GROUND];

  // Subtle seed-driven variation in hop energy and spin direction, keeping bounds clean.
  const spinDir = fx.rand.sign();
  const baseAngle = fx.rand.range(-0.32, 0.32);
  const heightJit = fx.rand.range(0.95, 1.04);

  // Build elastic parabolic hops whose durations scale as sqrt(height) and sum to TRAVEL_DUR.
  const weights: number[] = [];
  let weightSum = 0;
  for (let i = 0; i < hopCount; i += 1) {
    const w = Math.pow(RESTITUTION, i * 0.5);
    weights.push(w);
    weightSum += w;
  }

  const hops: Hop[] = [];
  let accT = 0;
  let accFrac = 0;
  for (let i = 0; i < hopCount; i += 1) {
    const share = (weights[i] ?? 0) / weightSum;
    const t0 = accT;
    const t1 = i === hopCount - 1 ? TRAVEL_DUR : accT + share * TRAVEL_DUR;
    const f0 = accFrac;
    const f1 = i === hopCount - 1 ? 1 : accFrac + share;
    const peak = arcH * Math.pow(RESTITUTION, i) * (i === 0 ? heightJit : 1);
    hops.push({
      t0,
      t1,
      x0: lerp(startPos[0], endPos[0], f0),
      y0: lerp(startPos[1], endPos[1], f0),
      x1: lerp(startPos[0], endPos[0], f1),
      y1: lerp(startPos[1], endPos[1], f1),
      peak,
    });
    accT = t1;
    accFrac = f1;
  }

  /** Position of the bouncing crystal light along the multi-hop parabola at time t (seconds). */
  const posAt = (t: number): Vec2 => {
    const ct = Math.max(0, Math.min(TRAVEL_DUR, t));
    for (let i = 0; i < hops.length; i += 1) {
      const h = hops[i];
      if (h && (ct <= h.t1 || i === hops.length - 1)) {
        const s = Math.max(0, Math.min(1, (ct - h.t0) / Math.max(1e-4, h.t1 - h.t0)));
        const x = lerp(h.x0, h.x1, s);
        const y = lerp(h.y0, h.y1, s) + 4 * h.peak * s * (1 - s);
        return [x, y];
      }
    }
    return endPos;
  };

  /** Impact pulse 0..1 peaking sharply whenever the crystal touches down on a bounce point. */
  const bouncePulseAt = (t: number): number => {
    let best = 0;
    for (let i = 0; i < hops.length; i += 1) {
      const h = hops[i];
      if (h) {
        const dt = Math.abs(t - h.t1);
        if (dt < 0.085) {
          const v = 1 - dt / 0.085;
          if (v * v > best) best = v * v;
        }
      }
    }
    if (t < 0.06) {
      const v = 1 - t / 0.06;
      if (v * v > best) best = v * v;
    }
    return best;
  };

  // ---- 1. Luminous faceted ribbon trail following the exact bouncing parabolic arcs (long enough to show bounce cusps).
  const tailSpan = 0.48;
  const trailDur = TRAVEL_DUR + 0.24;
  const headCurve = (u: number): number => Math.min(1, u * (1 + tailSpan));
  const tailCurve = (u: number): number => Math.max(0, u * (1 + tailSpan) - tailSpan);
  const trailClose = (u: number): number => {
    if (u < 0.04) return ease.out(u / 0.04);
    if (u > 0.74) return Math.max(0, 1 - ease.in((u - 0.74) / 0.26));
    return 1;
  };

  // Outer chromatic crystal ribbon: secondary tail -> primary body -> accent leading edge.
  fx.ribbon({
    name: 'trail',
    dur: trailDur,
    segments: 56,
    path: (s) => posAt(s * TRAVEL_DUR),
    head: headCurve,
    tail: tailCurve,
    width: (u) => trailW * k * trailClose(u),
    taper: (s) => Math.pow(Math.sin(Math.min(1, Math.max(0, s)) * Math.PI), 0.5) * (0.4 + 0.6 * s),
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0.75], [0.1, 0.94], [0.76, 0.88], [1, 0]),
    glow: 0.92,
  });

  // Narrow bright prismatic inner core streak riding inside the outer ribbon.
  fx.ribbon({
    name: 'trail',
    dur: trailDur,
    segments: 56,
    path: (s) => posAt(s * TRAVEL_DUR),
    head: headCurve,
    tail: (u) => Math.max(0, u * (1 + tailSpan) - tailSpan * 0.7),
    width: (u) => trailW * 0.44 * k * trailClose(u),
    taper: (s) => Math.pow(Math.sin(Math.min(1, Math.max(0, s)) * Math.PI), 0.65) * (0.3 + 0.7 * s),
    color: ['primary', 'accent', 'core'],
    alpha: flat ? 1 : keys([0, 0.85], [0.1, 1], [0.76, 0.92], [1, 0]),
    glow: 1,
  });

  // ---- 2. Ground bounce ripple rings and faceted impact star flashes at every touchdown.
  for (let i = 0; i < hops.length; i += 1) {
    const h = hops[i];
    if (h) {
      const isFinal = i === hops.length - 1;
      const hitPos: Vec2 = [h.x1, h.y1];
      const scaleStep = isFinal ? 1.08 : Math.max(0.65, 1 - i * 0.13);
      const rDur = isFinal ? 0.3 : 0.25;
      const ringQuad = ringR * scaleStep * k;
      const ringRot = fx.rand.angle();

      // Faceted octagonal crystal ripple ring lying on the bounce plane (ease.in width keeps flat themes bold until shut).
      fx.shape(crystalRing, {
        name: 'rings',
        space: 'ground',
        at: h.t1,
        dur: rDur,
        pos: hitPos,
        size: ringQuad,
        rot: ringRot,
        color: 'accent',
        color2: 'primary',
        color3: 'secondary',
        alpha: flat ? 1 : fall(0.32, ease.out),
        glow: 0.92,
        p: {
          radius: ramp(0.22, 0.92, ease.outCubic),
          width: ramp(isFinal ? 0.24 : 0.21, 0, ease.in),
          sides: 8,
          bloom: 0.92,
        },
      });

      // Crisp secondary inner echo ring on the first and final bounces for layered depth.
      if (i === 0 || isFinal) {
        fx.shape(crystalRing, {
          name: 'rings',
          space: 'ground',
          at: h.t1 + 0.035,
          dur: rDur * 0.82,
          pos: hitPos,
          size: ringQuad * 0.78,
          rot: ringRot + Math.PI / 8,
          color: 'secondary',
          color2: 'accent',
          color3: 'primary',
          alpha: flat ? 1 : fall(0.26, ease.out),
          glow: 0.82,
          p: {
            radius: ramp(0.18, 0.86, ease.outCubic),
            width: ramp(0.19, 0, ease.in),
            sides: 6,
            bloom: 0.82,
          },
        });
      }

      // Brief sharp prismatic star flash right at touchdown (omitted in calm mode, shrinks cleanly to 0 for flat themes).
      if (!calm) {
        fx.shape(burst, {
          name: 'rings',
          at: h.t1,
          dur: isFinal ? 0.16 : 0.12,
          pos: hitPos,
          size: keys([0, 0.24 * ringQuad], [0.28, (isFinal ? 0.82 : 0.6) * ringQuad], [1, 0]),
          rot: ringRot,
          color: isFinal ? 'accent' : 'primary',
          color2: 'core',
          alpha: flat ? 1 : fall(0.35),
          glow: 1,
          p: { spikes: isFinal ? 8 : 6, sharp: 2.2, inner: ramp(0.34, 0.12), jitter: 0.22 },
        });
      }

      // ---- 3. Crystal shard spray kicked upward from each bounce (real gravity & floor bounce, ends well before DURATION).
      if (shardCount > 0) {
        const burstShards = Math.max(2, Math.round(shardCount * (isFinal ? 1.3 : Math.max(0.6, 1 - i * 0.12))));
        const topSpeed = (calm ? 3.5 : isFinal ? 5.8 : 5.1) * (0.74 + 0.26 * scaleStep);
        fx.sprites({
          name: 'shards',
          at: h.t1,
          sprite: 'shard',
          count: burstShards * fx.intensity,
          emit: 0.015,
          life: [0.16, isFinal ? 0.28 : 0.25],
          from: { shape: 'disc', r: 0.16 * bodyR, at: hitPos },
          dir: Math.PI / 2,
          spread: isFinal ? 2.5 : 2.1,
          speed: [topSpeed * 0.48, topSpeed],
          drag: 2.9,
          gravity: 8.4,
          size: [0.085 / Math.sqrt(chunk) + 0.025, 0.145 / Math.sqrt(chunk) + 0.035],
          aspect: [1.5, 2.5],
          rot: [0, TAU],
          spin: calm ? 0 : [-7.5, 7.5],
          sizeOver: keys([0, 0.9], [0.24, 1.05], [0.68, 0.8], [1, 0]),
          alphaOver: flat ? 1 : fall(0.45),
          color: ['accent', 'primary', 'secondary'],
          glow: 0.95,
        });
      }

      // ---- 4. Prismatic floating light glints rising gently from each bounce (buoyant negative gravity).
      if (glintCount > 0) {
        const burstGlints = Math.max(2, Math.round(glintCount * (isFinal ? 1.35 : Math.max(0.6, 1 - i * 0.12))));
        fx.sprites({
          name: 'glints',
          at: h.t1,
          sprite: 'flare',
          count: burstGlints * fx.intensity,
          emit: 0.02,
          life: [0.17, isFinal ? 0.29 : 0.26],
          from: { shape: 'disc', r: 0.44 * ringQuad, at: [hitPos[0], hitPos[1] + 0.22] },
          dir: Math.PI / 2,
          spread: 2.7,
          speed: calm ? [0.45, 1.35] : [1.0, 2.8],
          drag: 3.2,
          gravity: -1.9,
          size: [0.095, 0.165],
          rot: [0, TAU],
          spin: calm ? 0 : [-3.5, 3.5],
          sizeOver: bump(0.26),
          alphaOver: flat ? 1 : keys([0, 0.95], [0.55, 0.88], [1, 0]),
          color: ['core', 'accent', 'secondary'],
          glow: 1,
        });
      }

      // Ascending crystal chime sound on each bounce contact.
      fx.sound('coin', { at: h.t1, pitch: 1.18 + i * 0.2, volume: Math.max(0.24, 0.46 - i * 0.05) });
      fx.sound('sparkle', { at: h.t1, pitch: 1.24 + i * 0.16, volume: Math.max(0.22, 0.38 - i * 0.04) });
    }
  }

  // ---- 5. The bouncing faceted crystal light core itself (rides posAt directly, unaffected by wind/lift).
  const bodyQuad = (bodyR / 0.78) * k;
  const crystalDur = TRAVEL_DUR + 0.08;
  const crystalScale = (u: number): number => {
    const t = u * crystalDur;
    if (t < 0.04) return 0.48 + 0.52 * ease.outCubic(t / 0.04);
    if (t > TRAVEL_DUR - 0.02) {
      const endU = Math.min(1, (t - (TRAVEL_DUR - 0.02)) / 0.1);
      return Math.max(0, 1 - ease.inCubic(endU));
    }
    return 1;
  };

  // Soft radiant light aura behind the crystal on glowing themes only (same 'crystal' part).
  if (soft) {
    fx.shape(glow, {
      name: 'crystal',
      dur: crystalDur,
      pos: (u) => posAt(u * crystalDur),
      size: (u) => bodyQuad * (1.72 + 0.44 * bouncePulseAt(u * crystalDur)) * crystalScale(u),
      color: 'primary',
      color2: 'accent',
      alpha: (u) => (0.44 + 0.28 * bouncePulseAt(u * crystalDur)) * crystalScale(u),
      glow: 1,
      p: { power: 2.1 },
    });
  }

  // Faceted double-pointed crystal prism with squash-and-stretch on each bounce impact.
  fx.shape(crystalFacet, {
    name: 'crystal',
    dur: crystalDur,
    pos: (u) => posAt(u * crystalDur),
    size: [
      (u) => {
        const t = u * crystalDur;
        const sq = bouncePulseAt(t);
        return bodyQuad * (1 + (calm ? 0.08 : 0.24) * sq) * crystalScale(u);
      },
      (u) => {
        const t = u * crystalDur;
        const sq = bouncePulseAt(t);
        return bodyQuad * (1 - (calm ? 0.06 : 0.2) * sq) * crystalScale(u);
      },
    ],
    rot: (u) => {
      if (calm) return baseAngle * 0.4;
      return baseAngle + spinDir * u * TAU * (1.35 + 0.35 * hopCount);
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: 0.92,
    p: {
      radius: 0.78,
      pulse: (u) => bouncePulseAt(u * crystalDur),
      bloom: 0.95,
    },
  });

  // Launch crystal motes at start so the first leap opens with crisp luminous energy.
  if (glintCount > 0) {
    fx.sprites({
      name: 'glints',
      at: 0,
      sprite: 'mote',
      count: Math.max(3, Math.round(glintCount * 0.75)) * fx.intensity,
      emit: 0.02,
      life: [0.16, 0.28],
      from: { shape: 'disc', r: 0.2 * bodyR, at: startPos },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.9, 2.5],
      drag: 3.5,
      gravity: -1.5,
      size: [0.072, 0.125],
      sizeOver: bump(0.25),
      alphaOver: flat ? 1 : fall(0.42),
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Dynamic point lights flaring at launch and at each crystal bounce touchdown.
  fx.light({
    name: 'light',
    at: 0,
    dur: 0.24,
    pos: startPos,
    color: 'primary',
    intensity: (u) => 1.35 * (1 - ease.outCubic(u)),
    radius: 3.0 * Math.max(0.75, bodyR / 0.54),
  });
  for (let i = 0; i < hops.length; i += 1) {
    const h = hops[i];
    if (h) {
      const isFinal = i === hops.length - 1;
      fx.light({
        name: 'light',
        at: h.t1,
        dur: isFinal ? 0.3 : 0.24,
        pos: [h.x1, h.y1],
        color: isFinal ? 'accent' : 'primary',
        intensity: (u) => (isFinal ? 2.2 : 1.7) * Math.max(0, 1 - ease.outCubic(u)),
        radius: 3.4 * Math.max(0.75, bodyR / 0.54),
      });
    }
  }

  // Launch audio, final dissipation pop, subtle tactile feel and game signals.
  fx.sound('whoosh', { pitch: 1.25, volume: 0.46 });
  fx.sound('pop', { at: TRAVEL_DUR, pitch: 1.48, volume: 0.42 });
  const firstHop = hops[0];
  if (firstHop) {
    if (!calm) fx.feel({ at: firstHop.t1, shake: 0.12 });
    fx.signal('bounce', firstHop.t1);
  }
  fx.signal('end', TRAVEL_DUR);
}

export default defineEffect({
  id: 'light.crystal-bounce',
  title: 'Crystal light bounce',
  category: 'light',
  use: 'A faceted crystal of light skips in elastic parabolic bounces, trailing a luminous ribbon and bursting into prism rings, shards and glints at each touchdown. Play at the launch point with a target, or centred along +x.',
  find: {
    en: [
      'bouncing violet crystal light',
      'violet crystal light',
      'bouncing crystal light',
      'crystal light bounce',
      'bouncing prism light',
      'ricochet crystal',
      'amethyst crystal bounce',
      'skipping gem light',
      'bouncing crystal orb',
    ],
    zh: ['弹跳紫水晶光', '紫水晶弹跳光', '弹跳水晶光', '水晶光弹跳', '棱镜弹跳光', '紫晶跳动光'],
  },
  events: ['spell.cast', 'projectile.fire'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  center: [0.18, -0.05],
  // At reach 4.8, arcHeight 2.4, crystalSize 0.78, ringSize 1.65 and shards 16, everything fits within 4.25 units.
  extentMax: 4.3,
  elemental: true,
  kind: 'trail',
  objects: [],
  params: {
    bounces: { default: 3, min: 2, max: 5, about: 'Number of elastic bouncing hops along the path; rounded to a whole number.' },
    arcHeight: { default: 1.75, min: 0.75, max: 2.4, about: 'Peak height of the first crystal bounce arc in units.' },
    reach: { default: 3.1, min: 1.6, max: 4.8, about: 'Horizontal distance covered along +x in units when no target is passed.' },
    crystalSize: { default: 0.54, min: 0.28, max: 0.78, about: 'Half-size of the faceted crystal light core in units.' },
    trailWidth: { default: 0.34, min: 0.12, max: 0.56, about: 'Peak width of the luminous ribbon trail behind the bouncing crystal, in units.' },
    ringSize: { default: 1.12, min: 0.5, max: 1.65, about: 'Radius of the faceted crystal ripple ring expanding at each bounce point, in units.' },
    shards: { default: 9, min: 0, max: 16, about: 'Number of crystal shards flung upward from each bounce contact; 0 for none.' },
    glints: { default: 7, min: 0, max: 14, about: 'Number of prismatic light glints rising from each bounce; 0 for none.' },
  },
  variants: {
    violet: {
      about: 'Rich amethyst-violet crystal light with glowing lilac facets, wide prism ripples and abundant bouncing shards.',
      colors: ['#b45cff', '#5a189a', '#f0a6ff'],
      params: { bounces: 4, arcHeight: 1.9, crystalSize: 0.6, ringSize: 1.28, shards: 13, glints: 11 },
      glow: 1.2,
    },
    prism: {
      about: 'High-arcing cyan, magenta and gold prism hops with a broad luminous ribbon and rich star glints.',
      colors: ['#4ce6ff', '#d946ef', '#ffe066'],
      params: { bounces: 3, arcHeight: 2.25, trailWidth: 0.48, glints: 14, shards: 6 },
      pitch: 1.15,
    },
    ricochet: {
      about: 'Fast, low-skimming emerald crystal skips in five rapid hops throwing sharp shards with no floating glints.',
      colors: ['#34f5a5', '#0f7a5a', '#b8ff6b'],
      speed: 1.3,
      params: { bounces: 5, arcHeight: 1.0, reach: 4.3, crystalSize: 0.4, trailWidth: 0.24, shards: 14, glints: 0 },
      parts: { glints: { off: true } },
      pitch: 1.25,
    },
    heavyGem: {
      about: 'A large, slow crimson-ruby crystal leaping in two towering arcs into wide ground impact rings.',
      colors: ['#ff4d6d', '#800f2f', '#ffb703'],
      speed: 0.8,
      params: { bounces: 2, arcHeight: 2.3, crystalSize: 0.74, ringSize: 1.55, trailWidth: 0.44, shards: 12 },
      pitch: 0.78,
      shake: 1.6,
    },
    whisper: {
      about: 'A delicate ice-blue crystal mote taking compact hops with gentle ripples and no shard spray.',
      colors: ['#90e0ef', '#0077b6', '#e0fbff'],
      scale: 0.85,
      params: { bounces: 4, arcHeight: 1.15, reach: 2.2, crystalSize: 0.36, ringSize: 0.78, shards: 0, glints: 10 },
      parts: { shards: { off: true } },
      volume: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
