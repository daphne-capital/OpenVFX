import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'orbit' | 'twist' | 'flight' | 'reach' | 'orbSize' | 'trail' | 'ribbon' | 'impact' | 'embers' | 'sparks';

const DURATION = 0.9;

/** Both normal and reduced-motion versions share one builder so they never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flight = fx.p.flight;
  const reach = fx.p.reach;
  const orbit = fx.p.orbit * (calm ? 0.7 : 1);
  const twist = fx.p.twist * (calm ? 0.55 : 1);
  const orbSize = fx.p.orbSize;
  const trailLen = fx.p.trail;
  // After arrival, the braided tails slurp quickly into the merge burst so no stray loop lingers past the ring.
  const zipDur = Math.min(trailLen * 0.62, 0.16, DURATION - flight - 0.04);
  const ribbonW = fx.p.ribbon;
  const impact = fx.p.impact;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const add = flat ? 0 : 1;
  const basePhase = calm ? 0.25 : fx.rand.angle();

  // With a target the pair flies from [0, 0] to fx.target; without one it crosses [-reach/2, 0] to [reach/2, 0].
  const startPos = (): Vec2 => (fx.target ? [0, 0] : [-reach / 2, 0]);
  const endPos = (): Vec2 => fx.target ?? [reach / 2, 0];

  /** Flight progress 0..1: mostly steady so the helix loops read evenly, with a crisp forward surge into impact. */
  const prog = (t: number): number => {
    const u = clamp01(t / flight);
    return 0.25 * u * u + 0.75 * u;
  };

  /** Shared line of flight at age t. Keeps y = 0 in default preview motion so particles start cleanly above any floor. */
  const centerAt = (t: number): [number, number] => {
    const p = prog(t);
    const a = startPos();
    const b = endPos();
    return [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
  };

  /** Unit perpendicular vector across the line of flight. */
  const normal = (): [number, number] => {
    const a = startPos();
    const b = endPos();
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  };

  /** Helix envelope along flight progress p: opens swiftly from launch, holds wide, then pinches cleanly into merge. */
  const envelope = (p: number): number => {
    if (p <= 0) return 0.14;
    if (p >= 1) return 0;
    const open = p < 0.14 ? 0.14 + 0.86 * ease.outCubic(p / 0.14) : 1;
    const pinch = p > 0.76 ? 1 - ease.in((p - 0.76) / 0.24) : 1;
    return open * pinch;
  };

  /** Helical offset of orb (+1 or -1) from the flight line at time t. */
  const helixOffset = (t: number, sign: number): [number, number] => {
    const p = prog(t);
    const r = orbit * envelope(p);
    const theta = basePhase + TAU * twist * t;
    const lat = sign * r * Math.sin(theta);
    const n = normal();
    return [n[0] * lat, n[1] * lat];
  };

  /** Foreshortening depth (+1 in front, -1 behind) so the crossing orb swells subtly over the far orb. */
  const orbScale = (t: number, sign: number): number => {
    const u = clamp01(t / flight);
    const depth = sign * Math.cos(basePhase + TAU * twist * t);
    const surge = u > 0.84 ? 1 + 0.28 * ease.out((u - 0.84) / 0.16) : 1;
    const popIn = u < 0.08 ? 0.45 + 0.55 * ease.out(u / 0.08) : 1;
    return popIn * surge * (1 + 0.16 * depth);
  };

  fx.motion((age) => centerAt(age));

  // ---- Launch: brief cast flash pinned to the start point where the twin orbs split apart.
  const launchDur = Math.min(0.14, flight * 0.7);
  const launchPos = (u: number): Vec2 => {
    const a = startPos();
    const c = centerAt(u * launchDur);
    return [a[0] - c[0], a[1] - c[1]];
  };
  if (soft) {
    fx.shape(glow, {
      name: 'launch', dur: launchDur, pos: launchPos,
      size: ramp(orbSize * 2.2, orbSize * 3.8, ease.out), color: 'secondary', color2: 'core',
      alpha: fall(0.1, ease.out), glow: 1,
    });
  }
  fx.shape(burst, {
    name: 'launch', dur: launchDur, pos: launchPos, rot: basePhase,
    size: keys([0, orbSize * 1.5], [0.28, orbSize * 2.7], [1, 0]),
    color: 'secondary', color2: 'core', alpha: flat ? 1 : fall(0.35), glow: flat ? 0 : 0.85,
    p: { spikes: 6, sharp: 1.8, inner: 0.3 },
  });

  // ---- Braided trails: two opposing helix ribbons that stay pinned in world space and zip swiftly into the merge.
  const ribbonDur = flight + zipDur;
  const tailAtFlight = Math.max(0, flight - trailLen);
  const helixPath = (sign: number) => (s: number, u: number): Vec2 => {
    const now = u * ribbonDur;
    const tHead = Math.min(flight, now);
    const tTail = now <= flight
      ? Math.max(0, now - trailLen)
      : lerp(tailAtFlight, flight, ease.out(clamp01((now - flight) / Math.max(1e-4, zipDur))));
    const tSample = lerp(tTail, tHead, s);
    const cNow = centerAt(now);
    const cSample = centerAt(tSample);
    const off = helixOffset(tSample, sign);
    return [cSample[0] - cNow[0] + off[0], cSample[1] - cNow[1] + off[1]];
  };
  const ribbonWidth = (u: number): number => {
    const now = u * ribbonDur;
    const open = now < 0.04 ? 0.35 + 0.65 * ease.out(now / 0.04) : 1;
    const zip = now > flight ? Math.max(0, 1 - ease.in(clamp01((now - flight) / Math.max(1e-4, zipDur)))) : 1;
    return ribbonW * open * zip;
  };
  const ribbonTaper = (s: number): number => {
    const tailFade = Math.min(1, s / 0.68) ** 0.7;
    const headJoin = s > 0.86 ? lerp(1, 0.58, (s - 0.86) / 0.14) : 1;
    return tailFade * headJoin;
  };
  const ribbonAlpha = flat ? 1 : (u: number): number => {
    const now = u * ribbonDur;
    return now > flight ? 1 - 0.55 * ease.in(clamp01((now - flight) / Math.max(1e-4, zipDur))) : 1;
  };

  fx.ribbon({
    name: 'strandA', dur: ribbonDur, path: helixPath(1), width: ribbonWidth, taper: ribbonTaper,
    color: ['secondary', 'secondary', 'primary', 'core'], alpha: ribbonAlpha, glow: flat ? 0 : 0.85, segments: 44,
  });
  fx.ribbon({
    name: 'strandB', dur: ribbonDur, path: helixPath(-1), width: ribbonWidth, taper: ribbonTaper,
    color: ['secondary', 'accent', 'accent', 'core'], alpha: ribbonAlpha, glow: flat ? 0 : 0.85, segments: 44,
  });

  // ---- Shed embers along the flight path: real downward gravity so wind, gravity and floor all reach them.
  const emberSizeOver = pix ? keys([0, 0.55], [0.2, 1], [1, 0]) : fall(0.25);
  const emberAlphaOver = pix ? undefined : fade(0.08, 0.35);
  fx.sprites({
    name: 'embers', dur: flight, sprite: 'mote', rate: fx.p.embers * fx.intensity, life: [0.16, 0.28],
    from: { shape: 'ring', r: Math.max(0.1, orbit * 0.78) }, speed: [0.45, 1.5], gravity: 2.4, drag: 2.3,
    size: [0.065, 0.11], sizeOver: emberSizeOver, alphaOver: emberAlphaOver,
    color: ['core', 'secondary', 'primary', 'accent'], glow: add, world: true,
  });

  // ---- Twin glowing orb heads: drawn as shapes riding the helix so wind/lift never detaches them from their trails.
  const orbA = (u: number): Vec2 => helixOffset(u * flight, 1);
  const orbB = (u: number): Vec2 => helixOffset(u * flight, -1);
  const orbSizeA = (u: number): number => orbSize * orbScale(u * flight, 1);
  const orbSizeB = (u: number): number => orbSize * orbScale(u * flight, -1);
  if (soft) {
    fx.shape(glow, {
      name: 'orbs', dur: flight, pos: orbA, size: (u) => orbSizeA(u) * 2.6,
      color: 'primary', color2: 'core', alpha: 0.76, glow: 1, p: { power: 2.1 },
    });
    fx.shape(glow, {
      name: 'orbs', dur: flight, pos: orbB, size: (u) => orbSizeB(u) * 2.6,
      color: 'accent', color2: 'core', alpha: 0.76, glow: 1, p: { power: 2.1 },
    });
  }
  // Larger quad with radius 0.54 keeps the soft halo well inside the quad border (no border clipping).
  fx.shape(disc, {
    name: 'orbs', dur: flight, pos: orbA, size: (u) => orbSizeA(u) * 1.48,
    color: 'primary', color2: 'core', glow: flat ? 0 : 0.85,
    p: { radius: 0.54, hole: -0.1, bloom: soft ? 1 : 0 },
  });
  fx.shape(disc, {
    name: 'orbs', dur: flight, pos: orbB, size: (u) => orbSizeB(u) * 1.48,
    color: 'accent', color2: 'core', glow: flat ? 0 : 0.85,
    p: { radius: 0.54, hole: -0.1, bloom: soft ? 1 : 0 },
  });

  // ---- Arrival merge: the two orbs collide into one brighter starburst, shockwave ring, sparks and lingering embers.
  const land = { at: flight };
  const big = (0.18 + 0.48 * orbSize) * impact;
  const remain = DURATION - flight;
  const burstDur = Math.min(0.18, remain * 0.62);
  const ringDur = Math.min(0.24, remain * 0.82);
  const sparkMaxLife = Math.min(0.28, remain * 0.88);
  const sparkMinLife = sparkMaxLife * 0.48;

  if (soft) {
    fx.shape(glow, {
      ...land, name: 'burst', dur: burstDur * 0.92,
      size: ramp(big * 2.4, big * 5.1, ease.outExpo), color: 'primary', color2: 'core',
      alpha: fall(0.12, ease.out), glow: 1, p: { power: 1.85 },
    });
  }
  fx.shape(burst, {
    ...land, name: 'burst', dur: burstDur, rot: basePhase + 0.6,
    size: flat
      ? keys([0, big * 2], [0.28, big * 4.4], [0.68, big * 3.6], [1, 0])
      : ramp(big * 1.8, big * 4.5, ease.outExpo),
    color: 'secondary', color2: 'core', alpha: flat ? 1 : fall(0.38, ease.out), glow: flat ? 0 : 0.9,
    p: { spikes: 8, sharp: 1.8, inner: 0.3, jitter: 0.32 },
  });

  if (flat) {
    fx.shape(solidRing, {
      ...land, name: 'ring', dur: ringDur, size: big * 5.1,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.14, 0.86, ease.outCubic), width: ramp(0.26, 0, ease.in) },
    });
    fx.shape(solidRing, {
      at: flight + 0.02, name: 'ring', dur: Math.max(0.1, ringDur - 0.07), size: big * 3.6,
      color: 'secondary', color2: 'accent', glow: 0,
      p: { radius: ramp(0.15, 0.84, ease.outCubic), width: ramp(0.24, 0, ease.in) },
    });
  } else {
    fx.shape(ring, {
      ...land, name: 'ring', dur: ringDur, size: big * 5.1,
      color: 'primary', color2: 'core', alpha: fall(0.22, ease.out), glow: 0.9,
      p: { radius: ramp(0.14, 0.86, ease.outCubic), width: ramp(0.2, 0.03, ease.out) },
    });
    fx.shape(ring, {
      at: flight + 0.02, name: 'ring', dur: Math.max(0.1, ringDur - 0.07), size: big * 3.6,
      color: 'secondary', color2: 'accent', alpha: fall(0.18, ease.out), glow: 0.85,
      p: { radius: ramp(0.15, 0.84, ease.outCubic), width: ramp(0.15, 0.025, ease.out) },
    });
  }

  fx.sprites({
    ...land, name: 'sparks', sprite: 'spark', count: fx.p.sparks * fx.intensity,
    life: [sparkMinLife, sparkMaxLife], speed: [3.4 * impact, 7.6 * impact], gravity: 4.8, drag: 4.4,
    size: [0.055, 0.092], aspect: [2.4, 4.4], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
    alphaOver: pix ? undefined : fall(0.45), color: ['core', 'primary', 'secondary', 'accent'], glow: add,
  });

  // Lingering embers popped out on arrival (scales with embers so 0 turns the part off cleanly).
  fx.sprites({
    ...land, name: 'embers', sprite: 'mote', count: (fx.p.embers / 7) * k,
    life: [sparkMinLife * 1.05, sparkMaxLife], speed: [0.8 * impact, 2.4 * impact], gravity: 2.8, drag: 3,
    size: [0.06, 0.105], sizeOver: pix ? keys([0, 0.6], [0.25, 1], [1, 0]) : bump(0.2),
    alphaOver: pix ? undefined : fade(0.1, 0.4), color: ['secondary', 'primary', 'accent'], glow: add,
  });

  // ---- Lighting, audio, camera feel and hit signal.
  const lit = Math.min(DURATION, flight + 0.25);
  fx.light({
    name: 'orbs', dur: lit, color: 'primary',
    intensity: keys([0, 1], [flight / lit, 1.05], [Math.min(0.95, (flight + 0.03) / lit), 1.85], [1, 0]),
    radius: 2.5 + orbit,
  });
  fx.sound('shoot', { pitch: 1.08 });
  fx.sound('whoosh', { at: flight * 0.35, volume: 0.35, pitch: 1.35 });
  fx.sound('hit', { at: flight, volume: 0.8 });
  fx.feel({ at: flight, shake: 0.14, zoom: 0.015 });
  fx.signal('hit', flight);
}

export default defineEffect({
  id: 'projectile.spiral-shot',
  title: 'Twin spiral shot',
  category: 'projectile',
  kind: 'trail',
  objects: [],
  use: 'Two glowing orbs twist around each other in a braided double helix toward a target, merging in a bright burst and shockwave ring on the "hit" signal.',
  find: {
    en: ['spiral shot', 'twin shot', 'double helix', 'helix projectile', 'braided bolt', 'twisting orbs', 'twin orbs', 'spiral spell'],
    zh: ['双螺旋弹', '螺旋弹道', '双球弹', '缠绕弹', '螺旋法术', '双生弹'],
  },
  events: ['projectile.fire', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 4.3,
  // At reach 8.8, orbit 1.05, orbSize 0.42 and impact 1.75 together, the arrival ring reaches 4.4 + 3.41 = 7.81 units.
  extentMax: 8.2,
  elemental: true,
  params: {
    orbit: { default: 0.58, min: 0.22, max: 1.05, about: 'Radius of the twin helix around the line of flight, in units.' },
    twist: { default: 4.6, min: 1.8, max: 7.5, about: 'Full turns the two orbs wind around each other per second of flight.' },
    flight: { default: 0.45, min: 0.2, max: 0.6, about: 'Seconds the twin orbs take to travel to the target and merge.' },
    reach: { default: 5.4, min: 3.2, max: 8.8, about: 'Distance flown along its direction when no target is given, in units.' },
    orbSize: { default: 0.26, min: 0.13, max: 0.42, about: 'Radius of each orbiting energy head, in units.' },
    trail: { default: 0.28, min: 0.09, max: 0.34, about: 'Seconds of braided trail kept behind each orb.' },
    ribbon: { default: 0.28, min: 0.11, max: 0.48, about: 'Width of each braided helix trail, in units.' },
    impact: { default: 1, min: 0.5, max: 1.75, about: 'Scale of the arrival merge burst, shockwave ring and impact spark speed.' },
    embers: { default: 52, min: 0, max: 110, about: 'Embers shed per second along the spiral path and at impact; 0 for none.' },
    sparks: { default: 16, min: 0, max: 32, about: 'Sparks flying off when the twin orbs merge on arrival; 0 for none.' },
  },
  variants: {
    binary: {
      about: 'Fire and frost entwined: a blazing orange strand braided around a cyan ice strand.',
      colors: ['#ff6b1a', '#7c2ae8', '#33e6ff'],
      params: { orbit: 0.72, twist: 5.6, ribbon: 0.34 },
      parts: {
        strandA: { colors: ['#ff3b00', '#ff8c24', '#fff2b0'] },
        strandB: { colors: ['#0055cc', '#29d9ff', '#e8ffff'] },
      },
    },
    void: {
      about: 'A dark arcane braid: deep violet coils that wind tightly with dense embers and no impact sparks.',
      colors: ['#9b4dff', '#320b6e', '#ff47c2'],
      params: { orbit: 0.82, twist: 7, flight: 0.56, ribbon: 0.36, embers: 95, sparks: 0 },
      parts: { launch: { off: true } },
    },
    needle: {
      about: 'A razor-fast plasma stitch: tight heads streaking far on crisp bright threads for a sharp impact.',
      colors: ['#009ce0', '#0044d6', '#5ec200'],
      params: { orbit: 0.28, twist: 7.5, flight: 0.3, reach: 6.6, orbSize: 0.19, trail: 0.32, ribbon: 0.19, impact: 0.9, embers: 30, sparks: 22 },
    },
    solar: {
      about: 'Twin sun-flares: large golden orbs in a broad, leisurely spiral that erupts in a wide burst.',
      colors: ['#ffbe2e', '#d9480f', '#fff078'],
      params: { orbit: 0.9, twist: 2.4, flight: 0.58, orbSize: 0.38, ribbon: 0.4, impact: 1.5, sparks: 28 },
    },
    venom: {
      about: 'An acidic double helix: toxic green and chartreuse ribbons shedding dense embers with no arrival burst.',
      colors: ['#7dff33', '#238a1f', '#e5ff52'],
      params: { orbit: 0.65, twist: 5.2, embers: 105, sparks: 20 },
      parts: { burst: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
