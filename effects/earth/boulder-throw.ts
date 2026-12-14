import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { boulder, groundCrack } from '../../shapes/boulder.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'size' | 'arc' | 'reach' | 'flight' | 'spin' | 'gravel' | 'chunks' | 'dust';

const UP = Math.PI / 2;
/** Total length of the effect in seconds (covers rise, lurch, longest flight and smash settle). */
const DURATION = 1.65;
/** Seconds the boulder takes to tear up out of the cracking ground. */
const T_RISE = 0.3;
/** Seconds the boulder lurches back in heavy anticipation before the hurl. */
const T_LURCH = 0.16;
/** Moment the boulder launches forward along its heavy arc. */
const T_LAUNCH = T_RISE + T_LURCH;

interface GravelPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  role: Role;
  shard: boolean;
  rand: number;
}

interface GravelState {
  carry: number;
  items: GravelPiece[];
}

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const arcH = fx.p.arc * (calm ? 0.72 : 1);
  const flight = fx.p.flight;
  const landAt = T_LAUNCH + flight;
  const spinTurns = fx.p.spin * (calm ? 0.35 : 1);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const shapeSeed = fx.rand.next();
  const craterSeed = fx.rand.next();
  // Keep puffs balanced across themes so flat chunk enlargement does not swamp the smash.
  const puffScale = S / Math.sqrt(fx.look.chunk);

  // Origin and target: with a target given, tear from [0, 0] and hurl to target;
  // without one (previews), centre the throw horizontally around x = 0.
  const startX = fx.target ? 0 : -fx.p.reach * 0.5;
  const goalX = fx.target ? fx.target[0] : fx.p.reach * 0.5;
  const goalY = fx.target ? fx.target[1] : 0;
  const dirSign = goalX >= startX ? 1 : -1;

  // Key anchor points of the boulder's centre: rise out of the fissure, lurch back heavily, then arc to target.
  const riseY = 0.96 * S;
  const lurchX = startX - dirSign * (calm ? 0.2 : 0.76) * S;
  const lurchY = (calm ? 1.02 : 1.18) * S;
  const landY = goalY + 0.3 * S;

  const boulderPos = (age: number): Vec2 => {
    const gx = fx.target ? fx.target[0] : goalX;
    const gy = fx.target ? fx.target[1] : goalY;
    if (age <= T_RISE) {
      const u = clamp01(age / T_RISE);
      return [startX, lerp(0.14 * S, riseY, ease.outCubic(u))];
    }
    if (age <= T_LAUNCH) {
      const u = clamp01((age - T_RISE) / T_LURCH);
      const e = ease.inOut(u);
      return [lerp(startX, lurchX, e), lerp(riseY, lurchY, e)];
    }
    const t = clamp01((age - T_LAUNCH) / flight);
    const x = lerp(lurchX, gx, t);
    const y = lerp(lurchY, gy + 0.3 * S, t) + 4 * arcH * t * (1 - t);
    return [x, y];
  };

  const boulderVel = (age: number): Vec2 => {
    const dt = 0.008;
    const a = boulderPos(Math.max(0, age - dt));
    const b = boulderPos(Math.min(landAt, age + dt));
    const span = Math.max(1e-4, Math.min(landAt, age + dt) - Math.max(0, age - dt));
    return [(b[0] - a[0]) / span, (b[1] - a[1]) / span];
  };

  const dustCount = fx.p.dust;
  const flatPuffSize = keys([0, 0.38], [0.16, 1.05], [0.64, 0.88], [1, 0]);
  const softPuffSize = ramp(0.45, 1.28, ease.outCubic);

  // ---- 1. Origin ground cracks: tear open briskly as the boulder rips out, then close cleanly mid-flight.
  const originCrackDur = T_LAUNCH + 0.32;
  fx.shape(groundCrack, {
    name: 'cracks',
    space: 'ground',
    at: 0,
    dur: originCrackDur,
    pos: [startX, 0],
    size: 1.65 * S * k,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.95], [0.14, 1], [0.62, 0.85], [1, 0]),
    glow: flat ? 0 : 0.35,
    p: {
      open: keys([0, 0.36], [0.2, 1], [0.6, 1], [0.95, 0], [1, 0]),
      arms: 6,
      width: keys([0, 0.055], [0.18, 0.085], [0.58, 0.075], [0.93, 0.004], [1, 0]),
      pit: 0.28,
      reach: 0.8,
      seed: shapeSeed,
    },
  });

  // ---- 2. Tear-up dust pouring off behind and around the rising boulder (drawn behind the rock so its silhouette stays crisp).
  if (dustCount >= 1) {
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: 0.02,
      count: Math.max(5, dustCount * 0.72) * n,
      emit: T_RISE * 0.95,
      life: [0.22, 0.38],
      from: { shape: 'box', w: S * 1.45, h: S * 0.55, at: [startX, S * 0.3] },
      dir: UP,
      spread: 2.8,
      speed: [0.9 * S, 2.5 * S],
      gravity: 6.2,
      drag: 1.9,
      size: [0.25 * puffScale, 0.46 * puffScale],
      sizeOver: flat ? flatPuffSize : softPuffSize,
      rot: [0, TAU],
      spin: [-2.2, 2.2],
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.86,
      alphaOver: flat ? 1 : fade(0.1, 0.45),
      glow: flat ? 0 : 0.26,
    });
  }

  // ---- 3. Heavy flight wake ribbon sweeping behind the hurled boulder (drawn behind the boulder).
  // Kept in ['secondary', 'primary', 'core'] so it never mixes through muddy grey between contrasting roles.
  const trailDur = flight + 0.12;
  fx.ribbon({
    name: 'trail',
    at: T_LAUNCH,
    dur: trailDur,
    segments: 20,
    path: (s) => boulderPos(T_LAUNCH + s * flight),
    head: (u) => Math.min(1, (u * trailDur) / flight),
    tail: (u) => clamp01(((u * trailDur) / flight) - 0.38),
    width: (u) => {
      const t = (u * trailDur) / flight;
      const env = t < 0.12 ? ease.out(t / 0.12) : t < 1 ? 1 : clamp01(1 - (t - 1) / (0.12 / flight));
      return S * (calm ? 0.62 : 0.98) * env;
    },
    taper: (s) => Math.sin(s * Math.PI) ** 0.65 * (0.2 + 0.8 * s),
    color: ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : keys([0, 0.78], [0.78, 0.78], [1, 0]),
    glow: flat ? 0 : 0.55,
  });

  // ---- 4. The boulder itself: rises out of the earth in 0.3 s, lurches back, then tumbles on its heavy arc.
  const quadR = S / 0.78;
  fx.shape(boulder, {
    name: 'boulder',
    at: 0,
    dur: landAt,
    pos: (u) => boulderPos(u * landAt),
    size: (u) => {
      const age = u * landAt;
      if (age < T_RISE) return quadR * lerp(0.88, 1, ease.outCubic(age / T_RISE));
      if (!calm && age > landAt - 0.04) {
        const hitU = (age - (landAt - 0.04)) / 0.04;
        return quadR * lerp(1, 1.1, hitU);
      }
      return quadR;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.32,
    p: {
      radius: 0.78,
      rough: 0.34,
      emerge: (u) => {
        const age = u * landAt;
        return age >= T_RISE ? 1 : ease.out(clamp01(age / T_RISE));
      },
      spin: (u) => {
        const age = u * landAt;
        if (age <= T_RISE) return dirSign * 0.14 * ease.out(age / T_RISE);
        if (age <= T_LAUNCH) {
          const lu = (age - T_RISE) / T_LURCH;
          return dirSign * lerp(0.14, 0.62, ease.inOut(lu));
        }
        const ft = clamp01((age - T_LAUNCH) / flight);
        return dirSign * (0.62 - spinTurns * TAU * ft);
      },
      cracks: 0.9,
      seed: shapeSeed,
    },
  });

  // ---- 5. Shedding gravel sim: chunky pebbles and stone chips tumble off the boulder as it rises and spins in flight.
  // Responds to real io.gravity, io.wind and io.floor bounces. Each piece holds one solid role so colours stay clean.
  if (fx.p.gravel >= 0.5) {
    const gravelRate = fx.p.gravel;
    const gravelRoles: readonly Role[] = ['primary', 'secondary', 'accent'];
    const maxFinish = DURATION - 0.09;
    const softBoost = soft ? 1.25 : 1;
    fx.sim<GravelState>({
      name: 'gravel',
      at: 0.03,
      init() {
        return { carry: 0, items: [] };
      },
      step(state, dt, t, rng, io) {
        const age = t + 0.03;
        const emitting = !io.stopped && age < landAt - 0.015;
        if (emitting) {
          const phaseGain = age < T_RISE ? 1.35 : age < T_LAUNCH ? 0.9 : 1.15;
          state.carry += gravelRate * phaseGain * io.intensity * io.density * dt;
          const pos = boulderPos(age);
          const vel = boulderVel(age);
          while (state.carry >= 1) {
            state.carry -= 1;
            const ang = rng.angle();
            const rad = S * rng.range(0.45, 0.88);
            const lifeRaw = rng.range(0.24, 0.42);
            const life = Math.min(lifeRaw, Math.max(0.08, maxFinish - age));
            if (life > 0.08) {
              const fling = (calm ? 0.6 : 1.25 + 0.5 * spinTurns) * S;
              const isShard = rng.next() < 0.74;
              state.items.push({
                x: pos[0] + Math.cos(ang) * rad,
                y: Math.max(0.06, pos[1] + Math.sin(ang) * rad * 0.72),
                vx: vel[0] * rng.range(0.14, 0.34) + Math.cos(ang) * fling * rng.range(0.4, 1.15),
                vy: vel[1] * rng.range(0.08, 0.24) + Math.sin(ang) * fling * 0.65 - rng.range(0.4, 1.5),
                age: 0,
                life,
                size: S * softBoost * (isShard ? rng.range(0.11, 0.2) : rng.range(0.08, 0.14)),
                rot: rng.angle(),
                spin: rng.range(-10, 10),
                role: gravelRoles[rng.int(3)] ?? 'primary',
                shard: isShard,
                rand: rng.next(),
              });
            }
          }
        }
        const grav = 11.5 * io.gravity;
        const wind = io.wind;
        const floor = io.floor;
        let write = 0;
        for (let i = 0; i < state.items.length; i += 1) {
          const g = state.items[i];
          if (g) {
            g.age += dt;
            if (g.age < g.life) {
              g.vx += wind * dt;
              g.vy -= grav * dt;
              g.vx *= Math.max(0, 1 - 0.65 * dt);
              g.vy *= Math.max(0, 1 - 0.3 * dt);
              g.x += g.vx * dt;
              g.y += g.vy * dt;
              g.rot += g.spin * dt;
              if (floor !== null && g.y < floor.y) {
                g.y = floor.y;
                if (g.vy < 0) {
                  g.vy = -g.vy * floor.bounce;
                  g.vx *= 1 - floor.friction;
                }
              }
              state.items[write] = g;
              write += 1;
            }
          }
        }
        state.items.length = write;
      },
      draw(state, pen) {
        for (let i = 0; i < state.items.length; i += 1) {
          const g = state.items[i];
          if (g) {
            const u = clamp01(g.age / g.life);
            const scale = u < 0.62 ? 1 : clamp01((1 - u) / 0.38);
            const sz = g.size * scale;
            if (sz > 0.008) {
              pen.mark({
                x: g.x,
                y: g.y,
                size: sz,
                sprite: g.shard ? 'shard' : 'mote',
                color: g.role,
                alpha: flat ? 1 : (u < 0.55 ? 1 : clamp01((1 - u) / 0.45)),
                rot: g.rot,
                aspect: g.shard ? 1.3 : 1,
                glow: flat ? 0 : 0.42,
                rand: g.rand,
              });
            }
          }
        }
      },
    });
  }

  // Loose dirt clods kicked up as the ground cracks open.
  fx.sprites({
    name: 'chunks',
    sprite: 'shard',
    at: 0,
    count: Math.max(4, fx.p.chunks * 0.45) * n,
    emit: T_RISE * 0.78,
    life: [0.24, 0.38],
    from: { shape: 'box', w: S * 1.4, h: S * 0.25, at: [startX, 0.1 * S] },
    dir: UP,
    spread: 1.9,
    speed: [2.2 * S, 4.8 * S],
    gravity: 11.5,
    drag: 1.0,
    size: [0.1 * S, 0.2 * S],
    sizeOver: keys([0, 0.85], [0.65, 1], [1, 0]),
    rot: [0, TAU],
    spin: [-8, 8],
    color: ['primary', 'secondary'],
    alphaOver: flat ? 1 : fall(0.55),
    glow: flat ? 0 : 0.32,
  });

  // ---- 6. Landing smash! Crater cracks, ground shockwave, impact flash, heavy rock chunks and dust burst.
  const smashRem = Math.max(0.36, Math.min(0.5, DURATION - landAt - 0.06));

  // Impact ground crater & fissures ripping open at the landing spot, closing cleanly before duration ends.
  fx.shape(groundCrack, {
    name: 'cracks',
    space: 'ground',
    at: landAt,
    dur: smashRem,
    pos: [goalX, goalY],
    size: 2.15 * S * k,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 1], [0.6, 0.92], [1, 0]),
    glow: flat ? 0 : 0.5,
    p: {
      open: keys([0, 0.3], [0.12, 1], [0.56, 1], [0.92, 0], [1, 0]),
      arms: 7,
      width: keys([0, 0.06], [0.12, 0.105], [0.54, 0.088], [0.9, 0.004], [1, 0]),
      pit: 0.3,
      reach: 0.82,
      seed: craterSeed,
    },
  });

  // Ground shockwave ring racing outward from the smash (balanced thickness so chunks & dust lead the silhouette).
  const ringDur = Math.min(0.3, smashRem * 0.64);
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave',
      space: 'ground',
      at: landAt,
      dur: ringDur,
      pos: [goalX, goalY],
      size: 2.35 * S * k,
      color: 'accent',
      color2: 'primary',
      alpha: 1,
      glow: 0,
      p: {
        radius: ramp(0.16, 0.92, ease.outCubic),
        width: ramp(0.18, 0, ease.out),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave',
      space: 'ground',
      at: landAt,
      dur: ringDur,
      pos: [goalX, goalY],
      size: 2.35 * S * k,
      color: 'accent',
      color2: 'core',
      alpha: fall(0.25, ease.out),
      glow: 0.85,
      p: {
        radius: ramp(0.16, 0.92, ease.outCubic),
        width: ramp(0.2, 0.025, ease.out),
      },
    });
  }

  // Crisp brief smash starburst and soft glow (omitted in reduced-motion mode).
  if (!calm) {
    fx.shape(burst, {
      name: 'shockwave',
      at: landAt,
      dur: pix ? 0.14 : 0.12,
      pos: [goalX, landY],
      size: flat ? keys([0, 0.95 * S * k], [0.42, 1.65 * S * k], [1, 0]) : ramp(0.85 * S * k, 1.75 * S * k, ease.outExpo),
      rot: fx.rand.angle(),
      color: 'accent',
      color2: 'core',
      alpha: flat ? 1 : fall(0.38),
      glow: flat ? 0 : 0.92,
      p: { spikes: 8, sharp: 1.9, inner: ramp(0.38, 0.14), jitter: 0.45 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'shockwave',
        at: landAt,
        dur: 0.22,
        pos: [goalX, landY],
        size: ramp(1.15 * S * k, 2.15 * S * k, ease.outCubic),
        color: 'primary',
        color2: 'core',
        alpha: fall(0.15, ease.out),
        glow: 0.9,
        p: { power: 1.7 },
      });
    }
  }

  // Heavy billowing dust burst rolling outward from the smash (drawn under the flying boulder chunks).
  if (dustCount >= 1) {
    const dustMaxLife = Math.max(0.3, smashRem - 0.04);
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: landAt,
      count: dustCount * n,
      emit: 0.035,
      life: [dustMaxLife * 0.62, dustMaxLife],
      from: { shape: 'disc', r: 0.65 * S, at: [goalX, goalY + 0.2 * S] },
      dir: UP,
      spread: 2.95,
      speed: calm ? [1.6 * S, 3.6 * S] : [2.8 * S, 6.2 * S],
      gravity: 3.4,
      drag: 2.2,
      size: [0.38 * puffScale, 0.72 * puffScale],
      sizeOver: flat ? flatPuffSize : softPuffSize,
      rot: [0, TAU],
      spin: [-2.2, 2.2],
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? 1 : keys([0, 1], [0.55, 0.85], [1, 0]),
      glow: flat ? 0 : 0.3,
    });
  }

  // Big shattered boulder chunks blasting high and wide outside the dust cloud under heavy gravity.
  const chunkMaxLife = Math.max(0.28, smashRem - 0.05);
  fx.sprites({
    name: 'chunks',
    sprite: 'shard',
    at: landAt,
    count: fx.p.chunks * n,
    emit: 0.02,
    life: [chunkMaxLife * 0.64, chunkMaxLife],
    from: { shape: 'disc', r: 0.52 * S, at: [goalX, landY] },
    dir: UP,
    spread: calm ? 1.8 : 2.3,
    speed: calm ? [2.6 * S, 5.0 * S] : [4.6 * S, 8.8 * S],
    gravity: calm ? 8.5 : 12.2,
    drag: 0.8,
    size: [0.18 * S, 0.34 * S],
    aspect: [1.0, 1.4],
    sizeOver: keys([0, 1], [0.68, 0.92], [1, 0]),
    rot: [0, TAU],
    spin: [-9, 9],
    color: ['primary', 'secondary'],
    alphaOver: flat ? 1 : fall(0.6),
    glow: flat ? 0 : 0.38,
  });

  // Crisp accent mineral chips & sparks snapping outward on impact (solid accent role, zero muddy mid-tones).
  fx.sprites({
    name: 'chunks',
    sprite: 'spark',
    at: landAt,
    count: Math.max(5, fx.p.chunks * 0.6) * n,
    emit: 0.02,
    life: [0.16, Math.min(0.28, chunkMaxLife * 0.72)],
    from: { shape: 'disc', r: 0.35 * S, at: [goalX, landY] },
    dir: UP,
    spread: 2.6,
    speed: calm ? [2.8 * S, 5.4 * S] : [5.2 * S, 9.6 * S],
    gravity: 11.5,
    drag: 2.8,
    size: [0.065 * k, 0.11 * k],
    aspect: [2.2, 4.0],
    sizeOver: fall(0.35),
    alphaOver: flat ? 1 : fall(0.45),
    color: 'accent',
    glow: flat ? 0 : 0.95,
  });

  // ---- 7. Lighting, camera feel, sounds and hit signal.
  fx.light({
    name: 'shockwave',
    at: 0,
    dur: T_RISE + 0.12,
    pos: [startX, 0.45 * S],
    color: 'primary',
    intensity: keys([0, 0.45], [0.35, 1.15], [1, 0]),
    radius: 3.4 * S,
  });
  fx.light({
    name: 'shockwave',
    at: landAt,
    dur: Math.min(0.4, smashRem),
    pos: [goalX, landY],
    color: 'accent',
    intensity: calm ? keys([0, 0], [0.2, 1.4], [1, 0]) : keys([0, 2.8], [0.18, 1.65], [1, 0]),
    radius: 5.8 * S,
  });

  // Subtle tear-up rumble and strong smash impact shake + hitstop.
  if (calm) {
    fx.feel({ at: landAt, hitstop: 50 });
  } else {
    fx.feel({ at: 0.04, shake: 0.22 });
    fx.feel({ at: landAt, shake: 0.82, hitstop: 65, zoom: 0.05 });
  }

  fx.sound('rise', { at: 0, volume: 0.74, pitch: 0.7 });
  fx.sound('heavy', { at: 0.05, volume: 0.54, pitch: 0.78 });
  fx.sound('whoosh', { at: T_LAUNCH, volume: 0.92, pitch: 0.65 });
  fx.sound('heavy', { at: landAt, volume: 1, pitch: 0.72 });
  fx.sound('explosion', { at: landAt + 0.01, volume: 0.85, pitch: 0.76 });
  fx.signal('hit', landAt);
}

export default defineEffect({
  id: 'earth.boulder-throw',
  title: 'Boulder throw',
  category: 'earth',
  use: 'A giant rock is torn from the cracking ground, lurched back and hurled on a heavy arc to smash at the target. Play it at the thrower with a target and apply damage on the "hit" signal.',
  find: {
    en: ['boulder throw', 'rock throw', 'hurl boulder', 'earth projectile', 'giant rock', 'stone toss', 'earth slam', 'heavy lob'],
    zh: ['投掷巨石', '巨石投掷', '抛石', '飞石', '土系投射物', '砸石'],
  },
  events: ['projectile.fire', 'attack.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 4.3,
  center: [0.2, 1.0],
  // At reach 6.6, size 1.35, arc 3.0, chunks 36 and dust 32 together (measured ~5.74).
  extentMax: 6.8,
  elemental: true,
  params: {
    size: { default: 0.92, min: 0.55, max: 1.35, about: 'Radius of the boulder in units; scales the cracks, smashed chunks and dust burst.' },
    arc: { default: 1.9, min: 0.8, max: 3.0, about: 'Peak height of the thrown arc above the line to the target, in units.' },
    reach: { default: 4.6, min: 2.8, max: 6.6, about: 'Horizontal throw distance in units when no target is given.' },
    flight: { default: 0.48, min: 0.32, max: 0.64, about: 'Seconds the boulder spends in the air from launch to impact.' },
    spin: { default: 0.85, min: 0.2, max: 2.2, about: 'Turns the boulder rotates through during flight; low values feel heavy and slow.' },
    gravel: { default: 32, min: 0, max: 64, about: 'Gravel bits and pebbles shed per second during the rise and arc; 0 for none.' },
    chunks: { default: 20, min: 4, max: 36, about: 'Smashed rock chunks and sharp grit blasted outward on landing.' },
    dust: { default: 18, min: 0, max: 32, about: 'Dust puffs pouring off during the tear-up and bursting on landing; 0 for none.' },
  },
  variants: {
    magma: {
      about: 'A molten volcanic boulder: glowing orange-crimson crust with bright gold seams and thick fiery ash.',
      colors: ['#ff6a1f', '#8f1b0a', '#ffe04d'],
      params: { size: 1.08, dust: 26, chunks: 26 },
    },
    glacier: {
      about: 'A jagged chunk of glacial ice hurled on a high, sweeping arc that shatters into crisp cyan shards.',
      colors: ['#7ce8ff', '#2167b8', '#e6fbff'],
      params: { arc: 2.6, spin: 1.35, chunks: 28, dust: 10 },
    },
    meteor: {
      about: 'A colossal boss-scale boulder: huge rock on a towering, slow lob that shatters violently with heavy shake.',
      params: { size: 1.28, arc: 2.9, flight: 0.62, gravel: 52, chunks: 32, dust: 28 },
      shake: 1.6,
    },
    pebble: {
      about: 'A quick, compact stone toss: smaller rock on a low, fast trajectory with sparse gravel and light dust.',
      params: { size: 0.58, arc: 0.9, flight: 0.34, spin: 1.5, gravel: 12, chunks: 8, dust: 6 },
      shake: 0.5,
    },
    obsidian: {
      about: 'A dark volcanic-glass boulder with vivid magenta fractures that shatters into clean shards with no dust cloud.',
      colors: ['#8e48ff', '#2d134d', '#ff5ce1'],
      params: { size: 0.96, spin: 1.15, chunks: 28 },
      parts: { dust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
