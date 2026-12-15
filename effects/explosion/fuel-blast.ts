import { defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Particle, Pen, SimIo } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { scorchRing } from '../../shapes/scorch.ts';

type Param = 'fireball' | 'blobs' | 'burnTime' | 'rise' | 'scatter' | 'flameSize' | 'smoke' | 'scorch';

const UP = Math.PI / 2;
const DURATION = 2.75;
const TAIL_EVERY = 2;

/** Hot fuel puffs glow brightly while burning and turn to heavy opaque smoke as they cool. */
const cooling = (p: Particle): void => {
  const cool = 1 - p.u;
  p.glow *= cool * cool;
};

interface Blob {
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floorY: number;
  maxFlight: number;
  flightAge: number;
  landed: boolean;
  landTime: number;
  burnAge: number;
  burnDur: number;
  size: number;
  phase: number;
  r: number;
  tx: number[];
  ty: number[];
}

interface BlobState {
  rng: Rng;
  blobs: Blob[];
  spawned: boolean;
  ticks: number;
}

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the ignition flash and camera shake are removed, the fireball swells and rises smoothly,
 * fuel blobs arc lower, and the landed ground fires flicker steadily instead of sharply.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.fireball * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const rise = fx.p.rise;
  const riseK = rise / 2;
  const scatter = fx.p.scatter;
  const burnTime = fx.p.burnTime;
  const flameSize = fx.p.flameSize;
  const scorchR = fx.p.scorch * Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // Soft themes need slightly fuller puffs so the rising fireball reads with rich volume;
  // flat themes tame chunk scaling so puffs stay well-proportioned.
  const puffScale = soft ? R * 1.25 : R / Math.sqrt(fx.look.chunk);

  // ---- 1. Dark scorch ring on the floor under it all.
  // On flat themes it breaks apart and dissolves in place via expanding `hole` rather than shrinking into a small dot.
  const scorchDur = Math.min(DURATION - 0.14, 0.46 + burnTime);
  fx.shape(scorchRing, {
    name: 'scorch',
    space: 'ground',
    at: 0.02,
    dur: scorchDur,
    size: keys([0, scorchR * 0.35], [0.07, scorchR * 1.12], [1, scorchR * 1.12]),
    color: 'secondary',
    color2: 'primary',
    color3: fx.recoloured('scorch') ? 'accent' : 'dark',
    alpha: soft
      ? keys([0, 0], [0.06, 0.62], [0.74, 0.44], [1, 0])
      : keys([0, 1], [0.92, 1], [0.98, 0]),
    glow: soft ? 0.14 : 0,
    p: {
      radius: 0.82,
      hole: soft
        ? 0.56
        : keys([0, 0.6], [0.8, 0.62], [0.94, 1.02], [1, 1.18]),
      heat: keys([0, 1], [0.18, 0.65], [0.42, 0.15], [0.7, 0]),
      rough: 0.18,
    },
  });

  // ---- 2. Brief ignition flash at the barrel, omitted in reduced motion.
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash',
        dur: 0.12,
        pos: [0, 0.25 * R],
        size: ramp(1.1 * R, 1.85 * R, ease.outExpo),
        color: 'primary',
        color2: 'core',
        alpha: fall(0.2, ease.out),
        glow: 1,
        p: { power: 1.55 },
      });
    }
    fx.shape(burst, {
      name: 'flash',
      dur: 0.11,
      pos: [0, 0.24 * R],
      size: ramp(0.75 * R, 1.45 * R, ease.outExpo),
      rot: fx.rand.angle(),
      color: 'primary',
      color2: 'core',
      alpha: soft ? fall(0.35) : keys([0, 1], [0.75, 1], [1, 0]),
      glow: 0.9,
      p: { spikes: 8, sharp: 1.8, inner: ramp(0.4, 0.14), jitter: 0.45 },
    });
  }

  // ---- 3. Rolling rising fireball: swells tightly and lifts ~2 units over 0.6 s via real buoyancy,
  // turning inside out from white-hot core through primary/secondary into dark smoke.
  if (soft) {
    fx.shape(glow, {
      name: 'fireball',
      dur: 0.78,
      pos: (u) => [0, 0.24 + rise * 0.96 * ease.outCubic(u)],
      size: ramp(0.85 * R, 1.75 * R, ease.outCubic),
      color: 'secondary',
      color2: 'primary',
      alpha: calm
        ? keys([0, 0.35 * fx.look.edge], [0.16, 0.8 * fx.look.edge], [0.65, 0.42 * fx.look.edge], [1, 0])
        : keys([0, 0.2 * fx.look.edge], [0.1, 0.88 * fx.look.edge], [0.64, 0.44 * fx.look.edge], [1, 0]),
      glow: 1,
      p: { power: 1.45 },
    });
  }

  const corePuffs = Math.round((calm ? 12 : 17) * n);
  fx.sprites({
    name: 'fireball',
    sprite: 'puff',
    count: corePuffs,
    emit: calm ? 0.14 : 0.12,
    life: [0.54, 0.72],
    from: { shape: 'disc', r: 0.36 * R, at: [0, 0.18] },
    dir: UP,
    spread: 0.56,
    speed: calm ? [1.3 * riseK, 2.3 * riseK] : [1.9 * riseK, 3.1 * riseK],
    gravity: -4.5 * riseK,
    drag: 1.4,
    size: [0.42 * puffScale, 0.66 * puffScale],
    sizeOver: keys([0, 0.42], [0.22, 1.08], [0.66, 1.28], [0.9, 0.6], [1, 0]),
    rot: [0, TAU],
    spin: [-2.2, 2.2],
    color: ['core', 'core', 'primary', 'primary', 'secondary', fx.recoloured('fireball') ? 'accent' : 'dark'],
    alphaOver: fade(0.05, 0.35),
    glow: 0.92,
    each: cooling,
  });

  // Outer rolling fire collar turning inside out around the rising core.
  fx.sprites({
    name: 'fireball',
    sprite: 'puff',
    at: 0.05,
    count: Math.round((calm ? 8 : 12) * n),
    emit: 0.16,
    life: [0.58, 0.8],
    from: { shape: 'ring', r: 0.5 * R, at: [0, 0.24] },
    dir: UP,
    spread: 0.9,
    speed: calm ? [1.0 * riseK, 1.9 * riseK] : [1.5 * riseK, 2.7 * riseK],
    gravity: -3.7 * riseK,
    drag: 1.7,
    size: [0.36 * puffScale, 0.58 * puffScale],
    sizeOver: keys([0, 0.45], [0.24, 1.08], [0.68, 1.22], [0.9, 0.55], [1, 0]),
    rot: [0, TAU],
    spin: [-2.5, 2.5],
    color: fx.recoloured('fireball') ? ['primary', 'accent', 'secondary'] : ['primary', 'secondary', 'secondary', 'dark', 'dark'],
    alphaOver: fade(0.08, 0.38),
    glow: 0.6,
    each: cooling,
  });

  // ---- 4. Heavy dark smoke rolling out of the rising fireball crown and billowing upward.
  fx.sprites({
    name: 'smoke',
    sprite: 'puff',
    at: 0.26,
    count: fx.p.smoke * n,
    emit: 0.28,
    life: [0.75, 1.15],
    from: { shape: 'disc', r: 0.58 * R, at: [0, 1.0 * riseK] },
    dir: UP,
    spread: 1.35,
    speed: [0.8 * riseK, 1.85 * riseK],
    gravity: -1.75 * riseK,
    drag: 1.4,
    wobble: { amp: 0.12, freq: 1.2 },
    size: [0.46 * puffScale, 0.72 * puffScale],
    sizeOver: keys([0, 0.48], [0.24, 1.1], [0.74, 1.32], [0.92, 0.5], [1, 0]),
    rot: [0, TAU],
    spin: [-1.2, 1.2],
    color: fx.recoloured('smoke') ? ['secondary', 'accent', 'primary'] : ['secondary', 'dark', 'dark'],
    alpha: soft ? 0.82 : 0.94,
    alphaOver: fade(0.14, 0.36),
    glow: 0.08,
  });

  // ---- 5 & 6. Burning fuel blobs thrown out in arcs (`blobs`) that land as flickering ground fires (`fires`).
  // Both sims run the same lightweight deterministic trajectory from `simSeed` so a game can independently
  // restyle or switch off airborne blobs vs landed ground fires while landing spots always match exactly.
  const simSeed = fx.rand.int(0x7fffffff);
  const blobCountBase = Math.max(1, Math.round(fx.p.blobs));

  const init = (): BlobState => ({ rng: new Rng(simSeed), blobs: [], spawned: false, ticks: 0 });

  const step = (s: BlobState, dt: number, t: number, _rng: unknown, io: SimIo): void => {
    if (!s.spawned) {
      s.spawned = true;
      const count = Math.max(1, Math.round(blobCountBase * io.intensity * io.density));
      for (let i = 0; i < count; i += 1) {
        const ang = ((i + s.rng.range(0.12, 0.88)) / count) * TAU;
        // Scatter clearly around and outside the scorch ring so the landed fires frame the blast zone.
        const distShare = s.rng.range(0.62, 1.05);
        const targetX = Math.cos(ang) * scatter * distShare;
        // The projected ground behind the barrel can rise only as far as the top of the launch patch.
        const floorY = io.floor?.y ?? Math.min(0.4, Math.sin(ang) * scatter * 0.48 * distShare - 0.1);
        const vy0 = s.rng.range(3.8, 5.3) * (calm ? 0.68 : 1);
        const estFlight = (vy0 + Math.sqrt(Math.max(0.2, vy0 * vy0 + 2 * 16.5 * Math.max(0.1, 0.28 - floorY)))) / 16.5;
        const vx0 = (targetX / Math.max(0.25, estFlight)) * 1.18;
        s.blobs.push({
          delay: s.rng.range(0.01, 0.09),
          x: s.rng.range(-0.2, 0.2) * R,
          y: Math.max(floorY, 0.25 + s.rng.range(0, 0.2)),
          vx: vx0,
          vy: vy0,
          floorY,
          // A floating ember burns out in flight. Only contact can start a ground fire.
          maxFlight: (io.gravity > 0 ? 1.28 : 0.57) + s.rng.range(0, 0.12),
          flightAge: 0,
          landed: false,
          landTime: 0,
          burnAge: 0,
          burnDur: burnTime * s.rng.range(0.84, 1.0),
          size: s.rng.range(0.85, 1.2),
          phase: s.rng.range(0, TAU),
          r: s.rng.next(),
          tx: [],
          ty: [],
        });
      }
    }

    s.ticks += 1;
    const record = s.ticks % TAIL_EVERY === 0;
    const grav = 16.5 * io.gravity;

    for (let i = 0; i < s.blobs.length; i += 1) {
      const b = s.blobs[i]!;
      if (t >= b.delay) {
        if (!b.landed && b.flightAge < b.maxFlight) {
          b.flightAge += dt;
          b.vx += io.wind * dt;
          b.vy -= grav * dt;
          b.vx *= 1 - 0.72 * dt;
          b.vy *= 1 - 0.32 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (record) {
            b.tx.unshift(b.x);
            b.ty.unshift(b.y);
            if (b.tx.length > 4) {
              b.tx.pop();
              b.ty.pop();
            }
          }
          if (io.gravity > 0 && b.vy <= 0 && b.y <= b.floorY) {
            b.y = b.floorY;
            b.landed = true;
            b.landTime = t;
            b.burnDur = Math.min(DURATION - 0.12 - t, b.burnDur);
          }
        } else if (b.landed) {
          b.burnAge += dt;
        }
      }
    }
  };

  const drawBlobs = (s: BlobState, pen: Pen, t: number): void => {
    for (let i = 0; i < s.blobs.length; i += 1) {
      const b = s.blobs[i]!;
      if (t >= b.delay && !b.landed && b.flightAge < b.maxFlight) {
        const rot = Math.atan2(b.vy, b.vx);
        const speed = Math.hypot(b.vx, b.vy);
        const cool = Math.min(1, (b.maxFlight - b.flightAge) / 0.18);
        const sz = (0.14 + 0.04 * b.size) * Math.sqrt(flameSize) * cool;
        // Trailing fiery tail behind each arcing fuel blob.
        for (let k = 1; k < b.tx.length; k += 1) {
          const f = 1 - k / (b.tx.length + 0.5);
          pen.mark({
            x: b.tx[k]!,
            y: b.ty[k]!,
            size: sz * (soft ? 0.85 : 0.72) * f,
            sprite: soft ? 'puff' : 'mote',
            color: k === 1 ? 'primary' : 'secondary',
            alpha: soft ? 0.82 * f : 1,
            glow: soft ? 0.9 : 0.2,
            rand: b.r,
          });
        }
        if (soft) {
          pen.mark({ x: b.x, y: b.y, size: sz * 2.4, sprite: 'glow', color: 'primary', alpha: 0.72, rand: b.r });
        }
        pen.mark({
          x: b.x,
          y: b.y,
          size: sz,
          aspect: pixel ? 1.3 : Math.min(2.3, 1.15 + speed * 0.12),
          rot,
          sprite: 'spark',
          color: 'primary',
          alpha: 1,
          glow: soft ? 0.95 : 0.2,
          rand: b.r,
        });
        pen.mark({
          x: b.x,
          y: b.y,
          size: sz * 0.62,
          sprite: 'mote',
          color: 'core',
          alpha: 1,
          glow: soft ? 1 : 0.1,
          rand: b.r,
        });
      }
    }
  };

  const drawFires = (s: BlobState, pen: Pen, t: number): void => {
    for (let i = 0; i < s.blobs.length; i += 1) {
      const b = s.blobs[i]!;
      if (b.landed && b.burnDur > 0.05 && b.burnAge < b.burnDur) {
        const u = b.burnAge / b.burnDur;
        // Fast pop-in on landing, lively burn across the middle, clean shrink to 0 before end.
        const env = u < 0.07
          ? 0.45 + 0.55 * (u / 0.07)
          : u < 0.75
            ? 1 - 0.12 * ((u - 0.07) / 0.68)
            : 0.88 * (1 - (u - 0.75) / 0.25);
        if (env > 0.02) {
          const f1 = Math.sin(t * 15 + b.phase);
          const f2 = Math.sin(t * 25 + b.phase * 2.3);
          const flick = calm ? 0.92 + 0.08 * Math.sin(t * 5 + b.phase) : 0.82 + 0.22 * (0.6 * f1 + 0.4 * f2);
          const flick2 = calm ? 0.92 + 0.08 * Math.cos(t * 5 + b.phase) : 0.82 + 0.22 * (0.6 * f2 - 0.4 * f1);
          const fs = flameSize * b.size;
          const sway = calm ? 0 : 0.07 * fs * Math.sin(t * 11 + b.phase * 1.7);

          // Warm ground light pool under each little fire on soft themes.
          if (soft) {
            pen.mark({
              x: b.x,
              y: b.y + 0.08 * fs,
              size: 0.62 * fs * env * flick,
              sprite: 'glow',
              color: 'secondary',
              alpha: 0.62 * env,
              rand: b.r,
            });
          }

          // Broad fiery base puddle / lower flame crown (secondary).
          pen.mark({
            x: b.x + sway * 0.25,
            y: b.y + 0.12 * fs * env,
            size: (soft ? 0.28 : 0.2) * fs * env * flick,
            aspect: soft ? 1.15 : 1.1,
            rot: b.phase + t * 1.8,
            sprite: 'puff',
            color: 'secondary',
            alpha: soft ? 0.92 : 1,
            glow: soft ? 0.8 : 0.2,
            rand: b.r,
          });

          // Side licking flame tongue (secondary -> primary).
          pen.mark({
            x: b.x - 0.09 * fs + sway * 0.7,
            y: b.y + 0.24 * fs * env * flick2,
            size: (soft ? 0.2 : 0.14) * fs * env * flick2,
            aspect: pixel ? 1.25 : 1.55,
            rot: UP + 0.22 - sway * 2,
            sprite: soft ? 'puff' : 'spark',
            color: 'secondary',
            alpha: soft ? 0.88 : 1,
            glow: soft ? 0.9 : 0.2,
            rand: b.r + 0.3,
          });

          // Main taller flame tongue (bright primary).
          pen.mark({
            x: b.x + 0.05 * fs + sway,
            y: b.y + 0.3 * fs * env * flick,
            size: (soft ? 0.21 : 0.15) * fs * env * flick,
            aspect: pixel ? 1.35 : 1.65,
            rot: UP - 0.12 - sway * 2.5,
            sprite: soft ? 'puff' : 'spark',
            color: 'primary',
            alpha: 1,
            glow: soft ? 1 : 0.2,
            rand: b.r,
          });

          // Hot white-gold heart at the base of the flame.
          pen.mark({
            x: b.x + sway * 0.2,
            y: b.y + 0.13 * fs * env,
            size: (soft ? 0.13 : 0.1) * fs * env * (0.85 + 0.15 * f2),
            sprite: 'mote',
            color: fx.recoloured('fires') ? 'accent' : 'core',
            alpha: 1,
            glow: soft ? 1 : 0.1,
            rand: b.r,
          });

          // Rising ember spark curling up off the burning fuel puddle.
          if (env > 0.28) {
            const cycle = ((b.burnAge * 1.9 + b.r) % 1 + 1) % 1;
            const sparkEnv = Math.sin(cycle * Math.PI);
            pen.mark({
              x: b.x + sway * 1.3 + Math.sin(cycle * TAU + b.phase) * 0.1 * fs,
              y: b.y + (0.28 + 0.62 * cycle) * fs * env,
              size: 0.065 * fs * sparkEnv * env,
              sprite: 'mote',
              color: cycle < 0.45 ? (fx.recoloured('fires') ? 'accent' : 'core') : 'primary',
              alpha: soft ? sparkEnv * env : 1,
              glow: soft ? 1 : 0.1,
              rand: b.r,
            });
          }
        }
      }
    }
  };

  fx.sim<BlobState>({ name: 'blobs', init, step, draw: drawBlobs });
  fx.sim<BlobState>({ name: 'fires', init, step, draw: drawFires });

  // ---- 7. Strong light that flares with ignition and dims steadily with the burning flames.
  const lightDur = Math.min(DURATION - 0.08, 0.55 + burnTime);
  fx.light({
    name: 'light',
    dur: lightDur,
    pos: [0, 0.45 * R],
    color: 'primary',
    intensity: calm
      ? keys([0, 0.3], [0.1, 1.6], [0.28, 1.0], [0.75, 0.55], [1, 0])
      : keys([0, 2.8], [0.1, 2.1], [0.28, 1.15], [0.75, 0.6], [1, 0]),
    radius: 5.5 * R,
  });

  // Shake and low fuel-tank roar.
  fx.feel(calm ? { hitstop: 50 } : { shake: 0.55, hitstop: 50, zoom: 0.04 });
  fx.sound('explosion', { pitch: 0.72, volume: 0.95 });
  fx.sound('whoosh', { at: 0.08, pitch: 0.62, volume: 0.55 });
}

export default defineEffect({
  id: 'explosion.fuel-blast',
  title: 'Fuel explosion',
  category: 'explosion',
  use: 'A fuel barrel, gas tank or oil drum explodes, lifting a rolling fireball into heavy smoke and leaving scattered ground fires burning.',
  find: {
    en: ['fuel explosion', 'fuel blast', 'barrel explode', 'gas tank', 'napalm', 'oil fire', 'firebomb', 'incendiary', 'burning fuel'],
    zh: ['油桶爆炸', '燃料爆炸', '燃油爆炸', '汽油弹', '燃烧弹', '残留火焰'],
  },
  events: ['barrel.explode', 'explode.large'],
  timing: 'once',
  duration: DURATION,
  extent: 3.3,
  center: [0, 0.7],
  // At fireball 2.0, rise 3.2, scatter 3.6, flameSize 1.9, scorch 2.5: smoke tops near +5.7 (5.0 from center),
  // scattered fires reach +-4.5 horizontally.
  extentMax: 5.6,
  elemental: true,
  params: {
    fireball: { default: 1.1, min: 0.55, max: 2.0, about: 'Size of the rolling fireball at launch, in units; 1.1 suits a fuel barrel.' },
    blobs: { default: 8, min: 3, max: 16, about: 'How many burning blobs of fuel arc outward and land as small fires; rounded to a whole number.' },
    burnTime: { default: 2.0, min: 0.7, max: 2.2, about: 'Seconds the landed fuel blobs keep flickering as small fires on the ground.' },
    rise: { default: 2.0, min: 1.0, max: 3.2, about: 'How high the rolling fireball lifts over its first 0.6 s as it turns into smoke, in units.' },
    scatter: { default: 2.2, min: 1.0, max: 3.6, about: 'How far outward across the ground the burning fuel blobs arc before landing, in units.' },
    flameSize: { default: 1.0, min: 0.5, max: 1.9, about: 'Size of the small flickering fires left burning where each fuel blob lands.' },
    smoke: { default: 14, min: 4, max: 28, about: 'How many puffs of heavy dark smoke roll out of the rising fireball.' },
    scorch: { default: 1.45, min: 0.7, max: 2.5, about: 'Radius of the dark scorch ring left on the ground under the blast, in units.' },
  },
  variants: {
    napalm: {
      about: 'A wide napalm splash: fourteen blazing orange-gold fuel blobs scattering far and burning hot and long.',
      colors: ['#ff8c1a', '#b32400', '#ffe95c'],
      params: { blobs: 14, scatter: 3.2, burnTime: 2.2, flameSize: 1.45, scorch: 2.1 },
    },
    chemical: {
      about: 'A ruptured chemical drum: acid-green flames, dense dark-green rolling smoke and eleven glowing pools.',
      colors: { primary: '#7dff2e', secondary: '#249420', accent: '#e5ff78', core: '#f4ffd6', dark: '#1f3b1e' },
      params: { fireball: 1.2, blobs: 11, smoke: 22, flameSize: 1.3 },
    },
    canister: {
      about: 'A small gas canister pop: compact, brisk, with only four small fires that burn out quickly.',
      scale: 0.68,
      speed: 1.2,
      shake: 0.5,
      params: { fireball: 0.7, blobs: 4, burnTime: 1.0, rise: 1.3, smoke: 6, scorch: 0.9 },
    },
    tanker: {
      about: 'A massive fuel-tanker detonation: a towering fireball, thick dark smoke, wide scorch and heavy camera punch.',
      params: { fireball: 1.8, rise: 2.9, blobs: 13, scatter: 3.1, smoke: 24, scorch: 2.2 },
      shake: 1.8,
      zoom: 1.6,
    },
    plasmaFuel: {
      about: 'A sci-fi reactor fuel rupture: magenta and indigo energy arcs leaving glowing diamond-spark fires with no smoke.',
      colors: ['#ff47b8', '#4220ff', '#7bfaff'],
      shapes: { mote: 'diamond' },
      params: { blobs: 10, scatter: 2.8, flameSize: 1.25, burnTime: 2.1 },
      parts: { smoke: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
