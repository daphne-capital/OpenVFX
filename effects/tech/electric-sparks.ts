import { clamp01, defineEffect, fade, fall, keys, Rng, TAU } from '../../core/index.ts';
import type { Fx, Particle, Pen, RngLike, Role, SimIo } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { shortArcs } from '../../shapes/electric-sparks.ts';

type Params = 'bursts' | 'sparks' | 'arcReach' | 'arcCount' | 'spread' | 'drop' | 'bounce' | 'smoke';

/** Two seconds: a whole number of drawings at both 15 fps (toon) and 12 fps (pixel), so stepped themes loop cleanly. */
const PERIOD = 2;
/** Release time after stop() so bouncing sparks finish cleanly without popping. */
const RELEASE = 0.65;
/** Seconds flat themes take to shrink remaining sim sparks to zero after stop(). */
const SIM_SHRINK = 0.24;

interface ShortBurst {
  at: number;
  dur: number;
  strength: number;
  dir: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  r: number;
  bounces: number;
}

interface SimState {
  sparks: Spark[];
  fired: number[];
}

/** Smoke wisps start faintly lit by the electrical arc and cool quickly into dark acrid smoke. */
const coolSmoke = (p: Particle): void => {
  const k = Math.max(0, 1 - p.u * 2.5);
  p.glow *= k * k;
};

/** Plan uneven, erratic shorting bursts inside one 2 s period, leaving quiet pauses between them and across the seam. */
function planBursts(fx: Fx<Params>, calm: boolean): readonly ShortBurst[] {
  const count = Math.max(1, Math.min(5, Math.round(fx.p.bursts)));
  const span = 1.48;
  const step = span / count;
  const list: ShortBurst[] = [];
  for (let i = 0; i < count; i += 1) {
    // Keep burst 0 past t = 0.14 and the last burst by 1.52 so loop boundaries stay smooth and no fresh burst pops after stop().
    const jitter = i === 0 ? fx.rand.range(0, 0.06) : fx.rand.range(-0.2, 0.2) * step;
    const at = Math.max(0.14, Math.min(1.52, 0.14 + i * step + jitter));
    const dur = calm ? fx.rand.range(0.22, 0.28) : fx.rand.range(0.2, 0.28);
    const strength = fx.rand.range(0.84, 1.18);
    // Main spray cone aims roughly outward/upward with erratic seeded tilt per burst.
    const dir = Math.PI * 0.5 + fx.rand.range(-1.1, 1.1);
    list.push({ at, dur, strength, dir });
  }
  return list;
}

/** Shared builder for full and reduced-motion shorting sparks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const bursts = planBursts(fx, calm);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const arcReach = fx.p.arcReach * k;
  const arcCount = Math.max(1, Math.min(4, Math.round(fx.p.arcCount)));
  const spread = fx.p.spread;
  const drop = fx.p.drop;
  const baseBounce = fx.p.bounce;
  const puffScale = 1 / Math.sqrt(chunk);

  // Clean endings on stop(): soft themes fade quickly; flat themes shrink solidly so no new burst pops after stop().
  const closeMark = soft
    ? { alpha: keys([0, 1], [0.55, 0]), size: keys([0, 1], [0.75, 0.2]) }
    : { size: keys([0, 1], [0.3, 0]) };
  const closeShape = soft
    ? { alpha: keys([0, 1], [0.22, 0]) }
    : { size: keys([0, 1], [0.16, 0]) };
  const closeLight = { alpha: keys([0, 1], [0.35, 0]) };

  // ---- 1. Blinking fault light & glow halo at the origin during each erratic burst, then quiet between bursts.
  for (const b of bursts) {
    const glowDur = b.dur * 1.25;
    const glowFrac = Math.min(0.45, glowDur / PERIOD);

    if (soft) {
      const peakAlpha = calm ? 0.42 : lightBg ? 0.58 : 0.84;
      fx.shape(glow, {
        name: 'blink',
        at: b.at,
        dur: PERIOD,
        size: (u) => {
          const t = u / glowFrac;
          if (t >= 1) return 0;
          const flick = calm ? 1 : 0.76 + 0.24 * Math.sin(t * 28);
          return (0.82 + 0.38 * b.strength) * k * flick * keys([0, 0.55], [0.16, 1], [0.65, 0.78], [1, 0])(t);
        },
        color: 'primary',
        color2: 'core',
        glow: 1,
        alpha: (u) => {
          const t = u / glowFrac;
          if (t >= 1) return 0;
          const flick = calm ? 1 : 0.7 + 0.3 * Math.sin(t * 34);
          return peakAlpha * flick * keys([0, 0.35], [0.14, 1], [0.62, 0.68], [1, 0])(t);
        },
        p: { radius: 0.9, power: 1.85 },
        close: closeShape,
      });
    } else {
      // Flat themes (toon, pixel): crisp blinking starburst core at the fault that shrinks shut solidly.
      const popFrac = Math.min(0.35, (b.dur * 0.95) / PERIOD);
      fx.shape(burst, {
        name: 'blink',
        at: b.at,
        dur: PERIOD,
        rot: fx.rand.angle(),
        size: (u) => {
          const t = u / popFrac;
          if (t >= 1) return 0;
          const flick = calm ? 1 : 0.78 + 0.22 * Math.sin(t * 26);
          return 0.52 * b.strength * k * flick * keys([0, 0.45], [0.22, 1], [0.72, 0.62], [1, 0])(t);
        },
        color: 'primary',
        color2: 'core',
        glow: 0.3,
        alpha: 1,
        p: { radius: 0.85, spikes: 7, sharp: 1.9, inner: 0.3, jitter: 0.45 },
        close: closeShape,
      });
    }

    // Dynamic blinking point light at the origin.
    fx.light({
      name: 'blink',
      at: b.at,
      dur: PERIOD,
      color: 'primary',
      radius: 3.4 * k,
      intensity: (u) => {
        const t = u / glowFrac;
        if (t >= 1) return 0;
        const flick = calm ? 1 : 0.6 + 0.4 * Math.sin(t * 32);
        return (calm ? 0.9 : 1.9) * b.strength * flick * keys([0, 0.2], [0.15, 1], [0.65, 0.6], [1, 0])(t);
      },
      close: closeLight,
    });
  }

  // ---- 2. Short erratic zigzag electric arcs snapping out from the fault during each burst.
  for (let bi = 0; bi < bursts.length; bi += 1) {
    const b = bursts[bi]!;
    const arcFrac = Math.min(0.45, b.dur / PERIOD);
    const quad = (arcReach * b.strength) / 0.72;
    fx.shape(shortArcs, {
      name: 'arcs',
      at: b.at,
      dur: PERIOD,
      size: (u) => (u < arcFrac ? quad : 0),
      color: 'core',
      color2: bi % 3 === 1 ? 'accent' : 'primary',
      color3: 'secondary',
      glow: soft ? 0.95 : 0.3,
      alpha: soft
        ? (u) => {
            const t = u / arcFrac;
            if (t >= 1) return 0;
            return keys([0, 0.4], [0.12, 1], [0.72, 0.9], [1, 0])(t);
          }
        : 1,
      p: {
        count: calm ? Math.max(1, Math.min(2, arcCount)) : arcCount,
        width: (u) => {
          const t = u / arcFrac;
          if (t >= 1) return 0;
          const baseW = soft ? 0.05 : pixel ? 0.058 : 0.082;
          return baseW * keys([0, 0.55], [0.14, 1], [0.76, 0.82], [1, 0])(t);
        },
        jag: calm ? 0.12 : 0.19,
        snap: calm ? 0 : 20,
        reach: 0.72,
      },
      close: closeShape,
    });
  }

  // ---- 3. Wisps of burnt electrical smoke curling up from the fault after each burst.
  if (fx.p.smoke >= 1) {
    for (const b of bursts) {
      fx.sprites({
        name: 'smoke',
        at: b.at + 0.03,
        dur: PERIOD,
        sprite: 'puff',
        count: Math.max(1, Math.round(fx.p.smoke * b.strength * k)),
        emit: 0.14,
        life: [0.42, 0.68],
        from: { shape: 'disc', r: 0.12 },
        dir: Math.PI * 0.5,
        spread: 1.1,
        speed: [0.35, 1.05],
        drag: 2.2,
        gravity: -1.35,
        wobble: { amp: 0.09, freq: 1.8 },
        size: soft ? [0.16, 0.28] : [0.14 * puffScale, 0.24 * puffScale],
        sizeOver: soft
          ? keys([0, 0.4], [0.22, 1.0], [0.75, 1.45], [1, 0.12])
          : keys([0, 0.25], [0.22, 1.0], [0.7, 1.05], [1, 0]),
        rot: [0, TAU],
        spin: [-0.9, 0.9],
        color: ['secondary', 'dark', 'dark'],
        alpha: soft ? 0.48 : 1,
        alphaOver: soft ? keys([0, 0], [0.18, 0.85], [0.65, 0.55], [1, 0]) : 1,
        glow: 0.18,
        each: coolSmoke,
        close: closeMark,
      });
    }
  }

  // ---- 4. Crisp origin embers flicking out on each burst (pure sprite layer, complements the bouncing spark sim).
  for (const b of bursts) {
    fx.sprites({
      name: 'embers',
      at: b.at,
      dur: PERIOD,
      sprite: 'spark',
      count: Math.max(3, Math.round(fx.p.sparks * 0.35 * b.strength * n)),
      emit: Math.min(0.12, b.dur * 0.65),
      life: [0.16, 0.34],
      from: { shape: 'disc', r: 0.06 },
      dir: b.dir,
      spread: 2.3,
      speed: [1.6 * spread, 4.4 * spread],
      drag: 3.6,
      gravity: calm ? 6.5 : 11,
      size: soft ? [0.05, 0.08] : pixel ? [0.048, 0.072] : [0.056, 0.082],
      aspect: soft ? [2.0, 3.6] : pixel ? [1, 1.3] : [1.4, 2.2],
      rot: 'velocity',
      sizeOver: soft ? fall(0.3) : keys([0, 0.75], [0.2, 1], [0.72, 0.55], [1, 0]),
      alphaOver: soft ? fade(0.04, 0.45) : 1,
      color: ['core', 'primary', 'accent', 'secondary'],
      glow: soft ? 0.95 : 0.3,
      close: closeMark,
    });
  }

  // ---- 5. Falling and bouncing spark spray simulation (respects io.gravity, io.wind and io.floor).
  const simSeed = fx.rand.int(0x7fffffff);
  fx.sim<SimState>({
    name: 'sparks',
    init: () => ({
      sparks: [],
      fired: bursts.map(() => -1),
    }),
    step: (state: SimState, dt: number, t: number, rng: RngLike, io: SimIo) => {
      const cycle = Math.floor(t / PERIOD);
      const local = t - cycle * PERIOD;
      const extFloor = io.floor;
      const floorY = extFloor ? Math.max(extFloor.y, -drop) : -drop;
      const bounceK = extFloor ? extFloor.bounce : baseBounce;
      const fricK = extFloor ? extFloor.friction : 0.72;
      const grav = (calm ? 7.5 : 13.5) * io.gravity;

      if (!io.stopped) {
        const burstRng = new Rng(simSeed + cycle * 997);
        for (let bi = 0; bi < bursts.length; bi += 1) {
          const b = bursts[bi]!;
          if (cycle > (state.fired[bi] ?? -1) && local >= b.at) {
            state.fired[bi] = cycle;
            const spawnCount = Math.max(
              2,
              Math.min(64, Math.round(fx.p.sparks * b.strength * io.intensity * io.density)),
            );
            for (let i = 0; i < spawnCount; i += 1) {
              if (state.sparks.length < 240) {
                const ang = b.dir + (rng.next() - 0.5) * 2.5;
                const spd = (calm ? rng.range(1.2, 2.8) : rng.range(2.0, 5.1)) * spread * b.strength;
                const startOff = rng.range(0.05, 0.16);
                state.sparks.push({
                  x: Math.cos(ang) * startOff,
                  y: Math.sin(ang) * startOff,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd + (calm ? 0.4 : 1.0),
                  age: 0,
                  life: rng.range(0.46, 0.78),
                  size: soft ? rng.range(0.056, 0.092) : pixel ? rng.range(0.052, 0.076) : rng.range(0.062, 0.09),
                  r: burstRng.next(),
                  bounces: 0,
                });
              }
            }
          }
        }
      }

      const dragFactor = Math.max(0, 1 - 1.35 * dt);
      for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
        const p = state.sparks[i]!;
        p.age += dt;
        p.vx = p.vx * dragFactor + io.wind * dt;
        p.vy = p.vy * dragFactor - grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (io.gravity > 0 && p.y < floorY) {
          p.y = floorY;
          if (p.vy < -0.45 && p.bounces < 3) {
            p.vy = -p.vy * bounceK * rng.range(0.82, 1.08);
            p.vx = p.vx * fricK + (rng.next() - 0.5) * 0.6;
            p.bounces += 1;
          } else {
            p.vy = 0;
            p.vx *= Math.max(0, 1 - 7 * dt);
          }
        } else if (extFloor && p.y < extFloor.y) {
          p.y = extFloor.y;
          if (p.vy < 0) p.vy = -p.vy * extFloor.bounce;
        }

        if (p.age >= p.life) {
          state.sparks.splice(i, 1);
        }
      }
    },
    draw: (state: SimState, pen: Pen, lt: number, io: SimIo) => {
      const endScale = soft || !io.stopped ? 1 : Math.max(0, 1 - io.sinceStop / SIM_SHRINK);
      if (endScale > 0) {
        const sub = Math.max(0, lt - Math.floor(lt * 60 + 1e-6) / 60);
        const extFloor = io.floor;
        const floorY = extFloor ? Math.max(extFloor.y, -drop) : -drop;
        for (let i = 0; i < state.sparks.length; i += 1) {
          const p = state.sparks[i]!;
          const u = clamp01((p.age + sub) / p.life);
          const speed = Math.hypot(p.vx, p.vy);
          const rot = speed > 0.05 ? Math.atan2(p.vy, p.vx) : 0;
          const shrink = keys([0, 0.5], [0.1, 1.08], [0.7, 0.82], [1, 0])(u) * endScale;
          if (shrink > 0.001) {
            const px = p.x + p.vx * sub;
            let py = p.y + p.vy * sub;
            if (io.gravity > 0 && py < floorY) py = floorY;
            if (extFloor && py < extFloor.y) py = extFloor.y;
            const alpha = soft ? keys([0, 1], [0.6, 0.9], [1, 0])(u) : 1;
            const color: Role = u < 0.18 ? 'core' : p.r < 0.34 ? 'accent' : u < 0.56 ? 'primary' : 'secondary';
            const aspect = soft
              ? 1.1 + clamp01(speed / 5.5) * 2.8
              : pixel
                ? 1
                : 1 + clamp01(speed / 6) * 1.1;
            pen.mark({
              x: px,
              y: py,
              size: p.size * shrink,
              aspect,
              rot,
              sprite: 'spark',
              color,
              alpha,
              glow: soft ? 0.95 : 0.3,
              rand: p.r,
            });
          }
        }
      }
    },
  });

  // ---- 6. Timed zap/sparkle sounds and subtle electrical jolt feel on each burst.
  for (const b of bursts) {
    fx.sound('zap', { at: b.at, volume: 0.55 * b.strength, pitch: 1.05 + (b.strength - 1) * 0.5 });
    fx.sound('sparkle', { at: b.at + 0.05, volume: 0.28 * b.strength, pitch: 1.35 });
    if (!calm) {
      fx.feel({ at: b.at, shake: 0.08 * b.strength });
    }
  }
}

export default defineEffect({
  id: 'tech.electric-sparks',
  title: 'Shorting sparks',
  category: 'tech',
  use: 'A broken cable or damaged machine shorting out with erratic arcs, blinking light and bouncing sparks: play it at the fault and stop it when repaired.',
  find: {
    en: ['shorting sparks', 'electric sparks', 'broken cable', 'damaged machine', 'short circuit', 'electrical fault', 'arcing', 'sparking wire'],
    zh: ['短路火花', '电火花', '漏电', '损坏机器', '电弧', '断线火花'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.05,
  extent: 2.4,
  center: [0, -0.15],
  // Covers drop up to 2.4, spread up to 1.8 and arcReach up to 1.8.
  extentMax: 4.8,
  elemental: true,
  params: {
    bursts: { default: 3, min: 1, max: 5, about: 'Irregular shorting bursts per 2 s loop; rounded to a whole number.' },
    sparks: { default: 18, min: 6, max: 44, about: 'Small bright sparks sprayed on each burst to fall and bounce.' },
    arcReach: { default: 0.95, min: 0.45, max: 1.8, about: 'Reach of the short zigzag crackle arcs jumping from the fault, in units.' },
    arcCount: { default: 3, min: 1, max: 4, about: 'Number of tiny zigzag arcs snapping out per burst; rounded to a whole number.' },
    spread: { default: 1, min: 0.4, max: 1.8, about: 'How fast and wide the falling sparks spray outward from the fault.' },
    drop: { default: 1.2, min: 0.4, max: 2.4, about: 'Distance below the fault to the floor where sparks bounce, in units (unless the game sets a higher floor).' },
    bounce: { default: 0.52, min: 0.15, max: 0.85, about: 'Bounciness of sparks hitting the floor: 0.15 dull hop, 0.85 lively ricochet.' },
    smoke: { default: 4, min: 0, max: 12, about: 'Small wisps of burnt electrical smoke curling up after each burst; 0 for clean arcs only.' },
  },
  variants: {
    overload: {
      about: 'A violent high-voltage overload: five rapid bursts per loop with wide jagged arcs, heavy bouncing sparks and burnt smoke.',
      colors: ['#4ce8ff', '#2b5bff', '#ffffff'],
      params: { bursts: 5, sparks: 36, arcReach: 1.55, arcCount: 4, spread: 1.45, smoke: 9 },
      volume: 1.25,
    },
    dying: {
      about: 'A sputtering low-power fault: one infrequent amber short per loop with a handful of low-bouncing sparks.',
      colors: ['#ffb833', '#d95b16', '#fff2b2'],
      params: { bursts: 1, sparks: 8, arcReach: 0.55, arcCount: 1, spread: 0.65, smoke: 2 },
      volume: 0.65,
    },
    welder: {
      about: 'Hot golden welding spatter: dense, high-bouncing amber sparks spraying wide with no electric arcs.',
      colors: ['#ffd54a', '#ff7a1f', '#fff8d6'],
      params: { bursts: 4, sparks: 42, spread: 1.5, bounce: 0.82, arcReach: 0.45, arcCount: 1 },
      parts: { arcs: { off: true } },
    },
    plasma: {
      about: 'A clean plasma conduit leak: vivid violet-magenta crackle arcs and gently drifting sparks with no smoke.',
      colors: ['#e04cff', '#6a2bff', '#ffd6ff'],
      params: { bursts: 3, arcReach: 1.45, arcCount: 4, smoke: 0 },
      parts: { smoke: { off: true } },
      gravity: 0.25,
    },
    retro: {
      about: 'Snappy arcade circuit short: blocky pixel-style bursts in electric lime with crisp arcs and bouncy sparks.',
      colors: ['#7dff47', '#1fa63a', '#ebff9e'],
      params: { bursts: 3, sparks: 14, bounce: 0.7 },
      pixel: 3,
      fps: 12,
      edge: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
