import { bump, defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { grenadeBody } from '../../shapes/grenade.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'arcHeight' | 'flight' | 'bounce' | 'reach' | 'size' | 'smoke' | 'preview' | 'blast';

interface FuseSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  aspect: number;
  role: Role;
  rand: number;
}

interface SmokeDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  role: Role;
  rand: number;
}

/** Hot blast puffs start glowing and cool into smoke over their life. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/** Shared builder for full and reduced-motion versions (`calm` removes tumble spin and camera shake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const arcH = fx.p.arcHeight;
  const flight = fx.p.flight;
  const bounce = fx.p.bounce;
  const reach = fx.p.reach;
  const bodyR = fx.p.size;
  const smokeAmt = fx.p.smoke;
  const previewAmt = fx.p.preview;
  const blastAmt = fx.p.blast;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // With a target the grenade flies from the origin to it; without one it arcs across the centre for previews.
  const startPos = (): Vec2 => (fx.target ? [0, 0] : [-reach * 0.5, 0]);
  const endPos = (): Vec2 => (fx.target ? fx.target : [reach * 0.5, 0]);

  // First landing happens slightly short of the final rest spot when there is a bounce, then hops to the target.
  const hasBounce = bounce > 0;
  const bounceDur = hasBounce ? Math.min(0.3, 0.23 * Math.sqrt(bounce / 0.32)) : 0;
  const restDur = 0.34;
  const bounceEnd = flight + bounceDur;
  const detonateAt = bounceEnd + restDur;
  const bounceShare = hasBounce ? Math.min(0.22, 0.28 * Math.sqrt(bounce)) : 0;

  const landPos = (): Vec2 => {
    const a = startPos();
    const b = endPos();
    const frac = 1 - bounceShare;
    return [lerp(a[0], b[0], frac), lerp(a[1], b[1], frac)];
  };

  /** Grenade centre position at time t (seconds), covering high parabolic lob, single bounce and brief rest. */
  const posAt = (t: number): Vec2 => {
    const a = startPos();
    const l = landPos();
    const b = endPos();
    if (t <= flight) {
      const s = Math.max(0, Math.min(1, t / flight));
      return [lerp(a[0], l[0], s), lerp(a[1], l[1], s) + 4 * arcH * s * (1 - s)];
    }
    if (hasBounce && t <= bounceEnd) {
      const s = Math.max(0, Math.min(1, (t - flight) / bounceDur));
      return [lerp(l[0], b[0], s), lerp(l[1], b[1], s) + 4 * (arcH * bounce) * s * (1 - s)];
    }
    return [b[0], b[1]];
  };

  // Tumble angle over flight and bounce, settling gently at rest.
  const spinDir = fx.rand.sign();
  const flightSpin = calm ? 0 : spinDir * TAU * 2.4;
  const bounceSpin = calm ? 0 : spinDir * TAU * 0.55;
  const rotAt = (t: number): number => {
    if (t <= flight) return flightSpin * (t / flight);
    if (hasBounce && t <= bounceEnd) {
      const s = (t - flight) / bounceDur;
      return flightSpin + bounceSpin * ease.outCubic(s);
    }
    return flightSpin + bounceSpin;
  };

  /** World-space position of the grenade's rotating fuse tip at time t. */
  const fuseTipAt = (t: number): Vec2 => {
    const [gx, gy] = posAt(t);
    const r = rotAt(t);
    const quadR = (bodyR / 0.56) * k;
    const lx = quadR * 0.22;
    const ly = quadR * 0.78;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [gx + lx * c - ly * s, gy + lx * s + ly * c];
  };

  // Two crisp warning blink pulses during the rest beat before detonation.
  const blinkAt = (t: number): number => {
    if (t < bounceEnd) return 0;
    const tr = t - bounceEnd;
    const b1 = tr >= 0.03 && tr <= 0.14 ? bump(0.35)((tr - 0.03) / 0.11) : 0;
    const b2 = tr >= 0.18 && tr <= 0.3 ? bump(0.35)((tr - 0.18) / 0.12) : 0;
    return Math.max(b1, b2);
  };

  // ---- Faint dotted preview arc along the lob parabola (fades cleanly as the grenade passes along it).
  if (previewAmt > 0) {
    const dotCount = Math.max(9, Math.round(12 + reach * 1.5));
    const dotSize = (soft ? 0.15 : 0.11 * Math.sqrt(chunk)) * Math.sqrt(previewAmt);
    const duration = flight + bounceDur * 0.45;
    for (let i = 0; i < dotCount; i++) {
      const beat = (i + 0.5) * flight / dotCount;
      const shrink = (u: number): number => Math.min(1, Math.max(0, (beat + 0.19 - u * duration) / 0.14));
      const diameter = (u: number): number => dotSize * shrink(u) * Math.min(1, 0.5 + 6 * u, 7 * (1 - u));
      // Short round-ended strokes map the same live parabola as the body.
      // These are guide marks, so weather must not carry them off the path.
      fx.ribbon({
        name: 'arcPreview', dur: duration, segments: 4,
        path: (s, u) => {
          const [x, y] = posAt(beat);
          return [x + (s - 0.5) * diameter(u), y];
        },
        width: diameter, taper: s => Math.sqrt(4 * s * (1 - s)),
        color: ['accent', 'primary'], glow: 0.75,
        alpha: flat ? 1 : keys([0, 0], [0.06, 0.68], [0.76, 0.68], [1, 0]),
      });
    }
  }

  // ---- Thin trail of discrete smoke dots shed along the flight parabola (applies real gravity buoyancy & wind).
  if (smokeAmt > 0) {
    const dotRate = (13 + 9 * smokeAmt) * fx.intensity;
    fx.sim<{ list: SmokeDot[]; carry: number }>({
      name: 'smokeTrail',
      init: () => ({ list: [], carry: 0.6 }),
      step(state, dt, t, rng, io) {
        const emitting = t < bounceEnd + restDur * 0.25;
        if (emitting) {
          state.carry += dt * dotRate * io.density;
          while (state.carry >= 1) {
            state.carry -= 1;
            const [fxPos, fyPos] = fuseTipAt(t);
            const isFlight = t <= bounceEnd;
            state.list.push({
              x: fxPos + rng.range(-0.04, 0.04),
              y: fyPos + rng.range(-0.04, 0.04),
              vx: rng.range(-0.22, 0.22),
              vy: rng.range(0.18, 0.5),
              age: 0,
              life: isFlight ? rng.range(0.4, 0.58) : rng.range(0.2, 0.3),
              size: (rng.range(soft ? 0.145 : 0.11, soft ? 0.215 : 0.165) * Math.sqrt(smokeAmt)) / Math.sqrt(chunk),
              role: rng.next() < 0.65 ? 'primary' : 'secondary',
              rand: rng.next(),
            });
          }
        }
        const next: SmokeDot[] = [];
        for (let i = 0; i < state.list.length; i += 1) {
          const d = state.list[i];
          if (d) {
            d.age += dt;
            if (d.age < d.life) {
              // Gentle buoyant drift scaled by io.gravity and pushed by io.wind.
              d.vx += io.wind * dt;
              d.vy += 1.6 * io.gravity * dt;
              const damp = Math.exp(-2.2 * dt);
              d.vx *= damp;
              d.vy *= damp;
              d.x += d.vx * dt;
              const floor = io.floor;
              const above = floor && d.y >= floor.y;
              d.y += d.vy * dt;
              if (above && d.y < floor.y) {
                d.y = floor.y;
                d.vy = -d.vy * floor.bounce;
                d.vx *= 1 - floor.friction;
              }
              next.push(d);
            }
          }
        }
        state.list = next;
      },
      draw(state, pen) {
        for (let i = 0; i < state.list.length; i += 1) {
          const d = state.list[i];
          if (d) {
            const u = d.age / d.life;
            const shrink = u < 0.18 ? 0.55 + 2.5 * u : 1 - (u - 0.18) / 0.82;
            const alpha = flat ? (shrink > 0.2 ? 0.9 : 0) : 0.84 * (1 - u * u);
            if (shrink > 0.05 && alpha > 0.02) {
              pen.mark({
                x: d.x,
                y: d.y,
                size: d.size * (0.65 + 0.5 * shrink),
                sprite: 'puff',
                color: u < 0.6 ? d.role : 'secondary',
                alpha,
                glow: u < 0.45 ? 0.42 : 0.16,
                rand: d.rand,
              });
            }
          }
        }
      },
    });
  }

  // ---- Tumbling round grenade body with top collar, fuse stem and blinking warning indicator.
  const quadR = (bodyR / 0.56) * k;
  fx.shape(grenadeBody, {
    name: 'body',
    dur: detonateAt,
    pos: (u) => posAt(u * detonateAt),
    size: quadR,
    rot: (u) => rotAt(u * detonateAt),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.45,
    p: {
      radius: 0.56,
      blink: (u) => blinkAt(u * detonateAt),
      bloom: 0.85,
    },
  });

  // ---- Sputtering fuse sparks spraying off the rotating fuse tip (responds to real gravity and wind).
  const fuseRate = (calm ? 18 : 34) * fx.intensity;
  fx.sim<{ list: FuseSpark[]; carry: number }>({
    name: 'fuse',
    init: () => ({ list: [], carry: 0.5 }),
    step(state, dt, t, rng, io) {
      if (t < detonateAt) {
        const rateMul = t >= bounceEnd ? 1.55 : 1;
        state.carry += dt * fuseRate * rateMul * io.density;
        while (state.carry >= 1) {
          state.carry -= 1;
          const [fxPos, fyPos] = fuseTipAt(t);
          const ang = rng.angle();
          const spd = rng.range(1.6, 4.1);
          state.list.push({
            x: fxPos,
            y: fyPos,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd + 0.9,
            age: 0,
            life: rng.range(0.12, 0.24),
            size: rng.range(0.052, 0.085),
            aspect: rng.range(2.2, 4.0),
            role: rng.next() < 0.45 ? 'core' : rng.next() < 0.82 ? 'accent' : 'primary',
            rand: rng.next(),
          });
        }
      }
      const next: FuseSpark[] = [];
      for (let i = 0; i < state.list.length; i += 1) {
        const s = state.list[i];
        if (s) {
          s.age += dt;
          if (s.age < s.life) {
            s.vx += io.wind * dt;
            s.vy -= 9 * io.gravity * dt;
            const damp = Math.exp(-3.6 * dt);
            s.vx *= damp;
            s.vy *= damp;
            s.x += s.vx * dt;
            const floor = io.floor;
            const above = floor && s.y >= floor.y;
            s.y += s.vy * dt;
            if (above && s.y < floor.y) {
              s.y = floor.y;
              s.vy = -s.vy * floor.bounce;
              s.vx *= 1 - floor.friction;
            }
            next.push(s);
          }
        }
      }
      state.list = next;
    },
    draw(state, pen, t, io) {
      // Bright sizzling coal right at the rotating fuse tip while lit.
      if (t < detonateAt && io.density > 0) {
        const [fxPos, fyPos] = fuseTipAt(t);
        const pulseSz = bodyR * k * (0.4 + 0.1 * Math.sin(t * 58));
        pen.mark({ x: fxPos, y: fyPos, size: pulseSz, sprite: 'flare', color: 'core', alpha: 1, glow: 1, rot: t * 9 });
      }
      for (let i = 0; i < state.list.length; i += 1) {
        const s = state.list[i];
        if (s) {
          const u = s.age / s.life;
          const shrink = 1 - u * u;
          if (shrink > 0.08) {
            pen.mark({
              x: s.x,
              y: s.y,
              size: s.size * shrink,
              aspect: s.aspect,
              rot: Math.atan2(s.vy, s.vx),
              sprite: 'spark',
              color: s.role,
              alpha: flat ? 1 : shrink,
              glow: 1,
              rand: s.rand,
            });
          }
        }
      }
    },
  });

  // ---- Bounce landing puff and tiny contact ring where the grenade first touches down.
  if (flat) {
    fx.shape(solidRing, {
      name: 'bouncePuff',
      space: 'ground',
      at: flight,
      dur: 0.2,
      pos: landPos,
      size: bodyR * 2.3 * k,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.25, 0.85, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'bouncePuff',
      space: 'ground',
      at: flight,
      dur: 0.22,
      pos: landPos,
      size: bodyR * 2.5 * k,
      color: 'primary',
      color2: 'core',
      alpha: fall(0.25, ease.out),
      glow: 0.7,
      p: { radius: ramp(0.2, 0.88, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  }
  fx.sprites({
    name: 'bouncePuff',
    at: flight,
    sprite: 'spark',
    count: 7 * fx.intensity,
    life: [0.14, 0.26],
    from: { shape: 'point', get at() { return landPos(); } },
    dir: Math.PI / 2,
    spread: 1.9,
    speed: [1.5, 3.4],
    drag: 4.5,
    gravity: 7.5,
    size: [0.05, 0.08],
    aspect: [2.2, 3.8],
    sizeOver: fall(0.3),
    color: ['core', 'primary', 'secondary'],
    glow: 0.9,
  });

  // ---- Two crisp warning beacon rings while the grenade rests before detonating.
  const pingTimes = [bounceEnd + 0.04, bounceEnd + 0.19];
  for (let i = 0; i < pingTimes.length; i += 1) {
    const pt = pingTimes[i] ?? bounceEnd;
    if (flat) {
      fx.shape(solidRing, {
        name: 'blink',
        at: pt,
        dur: 0.13,
        pos: endPos,
        size: bodyR * 2.6 * k,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: { radius: ramp(0.3, 0.9, ease.outCubic), width: ramp(0.16, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'blink',
        at: pt,
        dur: 0.13,
        pos: endPos,
        size: bodyR * 2.6 * k,
        color: 'accent',
        color2: 'core',
        alpha: fall(0.25, ease.out),
        glow: 0.95,
        p: { radius: ramp(0.28, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
      });
    }
  }

  // ---- Optional small blast at detonation (omitted when blast is 0 so the game can play explosion.blast).
  if (blastAmt > 0) {
    const B = blastAmt * k;
    const blastPuff = B / Math.sqrt(chunk);
    if (!calm) {
      fx.shape(burst, {
        name: 'blast',
        at: detonateAt,
        dur: 0.12,
        pos: endPos,
        size: ramp(0.5 * B, 1.2 * B, ease.outExpo),
        rot: fx.rand.angle(),
        color: 'primary',
        color2: 'core',
        alpha: fall(0.35),
        glow: 0.95,
        p: { spikes: 8, sharp: 1.9, inner: ramp(0.38, 0.14), jitter: 0.45 },
      });
      if (soft) {
        fx.shape(glow, {
          name: 'blast',
          at: detonateAt,
          dur: 0.2,
          pos: endPos,
          size: ramp(0.85 * B, 1.45 * B, ease.outCubic),
          color: 'primary',
          color2: 'core',
          alpha: fall(0.15),
          glow: 1,
          p: { power: 1.6 },
        });
      }
    }
    if (flat) {
      fx.shape(solidRing, {
        name: 'blast',
        space: 'ground',
        at: detonateAt + 0.01,
        dur: 0.24,
        pos: endPos,
        size: 1.5 * B,
        color: 'primary',
        color2: 'core',
        glow: 0,
        p: { radius: ramp(0.18, 0.9, ease.outCubic), width: ramp(0.18, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'blast',
        space: 'ground',
        at: detonateAt + 0.01,
        dur: 0.26,
        pos: endPos,
        size: 1.6 * B,
        color: 'primary',
        color2: 'core',
        alpha: fall(0.25, ease.out),
        glow: 0.85,
        p: { radius: ramp(0.15, 0.92, ease.outCubic), width: ramp(0.18, 0.02, ease.out) },
      });
    }
    fx.sprites({
      name: 'blast',
      at: detonateAt,
      sprite: 'puff',
      count: 10 * fx.intensity,
      emit: 0.03,
      life: [0.2, 0.31],
      from: { shape: 'disc', r: 0.22 * B, get at() { return endPos(); } },
      speed: calm ? [0.8 * B, 1.8 * B] : [1.4 * B, 3.1 * B],
      drag: 4.5,
      gravity: -1.4,
      size: [0.3 * blastPuff, 0.52 * blastPuff],
      sizeOver: keys([0, 0.45], [0.25, 1.15], [0.82, 0.88], [1, 0]),
      rot: [0, TAU],
      color: ['core', 'primary', 'secondary', fx.recoloured('blast') ? 'accent' : 'dark'],
      alphaOver: keys([0, 1], [0.55, 0.85], [1, 0]),
      glow: 0.85,
      each: cooling,
    });
    fx.sprites({
      name: 'blast',
      at: detonateAt,
      sprite: 'spark',
      count: 16 * fx.intensity,
      emit: 0.02,
      life: [0.18, 0.3],
      from: { shape: 'point', get at() { return endPos(); } },
      dir: Math.PI / 2,
      spread: 4.4,
      speed: calm ? [1.6 * B, 3.4 * B] : [3.4 * B, 7.6 * B],
      drag: 5,
      gravity: 8.5,
      size: [0.055, 0.09],
      aspect: [2.4, 4.4],
      sizeOver: fall(0.35),
      alphaOver: fall(0.45),
      color: ['core', 'primary', 'accent'],
      glow: 1,
    });
  }

  // ---- Dynamic light at the target spot: rises on the two blinks and flares with the final blast.
  const lightStart = bounceEnd;
  const lightDur = restDur + (blastAmt > 0 ? 0.3 : 0.04);
  fx.light({
    name: 'light',
    at: lightStart,
    dur: lightDur,
    get pos() { return endPos(); },
    color: 'primary',
    intensity: (u) => {
      const t = lightStart + u * lightDur;
      if (t < detonateAt) return 0.3 + 1.1 * blinkAt(t);
      if (blastAmt === 0) return 0;
      const bu = Math.min(1, (t - detonateAt) / 0.3);
      return 2.0 * blastAmt * (1 - ease.outCubic(bu));
    },
    radius: 3.4 * Math.max(0.7, blastAmt),
  });

  // ---- Timed sound, feel and signals ("hit" on first bounce, "detonate" at end of rest beat).
  fx.sound('whoosh', { pitch: 0.95, volume: 0.65 });
  fx.sound('pop', { at: flight, pitch: 0.72, volume: 0.55 });
  fx.sound('coin', { at: bounceEnd + 0.04, pitch: 1.7, volume: 0.32 });
  fx.sound('coin', { at: bounceEnd + 0.19, pitch: 2.05, volume: 0.38 });
  if (blastAmt > 0) {
    fx.sound('explosion', { at: detonateAt, pitch: 1.25, volume: Math.min(1, 0.72 * blastAmt) });
    if (!calm) fx.feel({ at: detonateAt, shake: Math.min(0.4, 0.22 * blastAmt), hitstop: 30 });
  }
  fx.signal('hit', flight);
  fx.signal('detonate', detonateAt);
}

export default defineEffect({
  id: 'projectile.grenade-lob',
  title: 'Grenade lob',
  category: 'projectile',
  use: 'A tumbling orb follows a dotted arc, hops and blinks before a burst. Play at the start with target, or at the flight midpoint along +x. Emits hit on contact and detonate at the burst, even when blast is 0.',
  find: {
    en: ['grenade', 'grenade lob', 'bomb throw', 'lob', 'potion throw', 'mortar', 'parabolic projectile', 'arc throw', 'bouncing bomb'],
    zh: ['手雷', '投掷炸弹', '抛物线投掷', '药水投掷', '弹跳炸弹', '迫击炮弹'],
  },
  events: ['projectile.fire'],
  timing: 'once',
  duration: 1.85,
  extent: 2.95,
  center: [0.3, 0.8],
  // At reach 6.8, arcHeight 3.4, size 0.65 and blast 1.8, trajectory and blast fit inside 5.9 units from [0.3, 0.8].
  extentMax: 6.0,
  elemental: true,
  source: 'projectiles/grenade-lob-arc',
  params: {
    arcHeight: { default: 1.95, min: 0.6, max: 3.4, about: 'Peak height of the lobbed parabola above the throw line, in units.' },
    flight: { default: 0.68, min: 0.38, max: 0.86, about: 'Seconds the grenade spends in the air before its first landing.' },
    bounce: { default: 0.32, min: 0, max: 0.65, about: 'Height of the single bounce as a share of arc height; 0 drops dead without bouncing.' },
    reach: { default: 3.8, min: 1.8, max: 6.8, about: 'Horizontal throw distance along +x in units when no target is passed.' },
    size: { default: 0.42, min: 0.22, max: 0.65, about: 'Radius of the round grenade body in units; 0.42 reads clearly at game scale.' },
    smoke: { default: 1, min: 0, max: 2.2, about: 'Density and size of the thin trail of smoke dots along the arc; 0 hides the trail.' },
    preview: { default: 1, min: 0, max: 2, about: 'Strength of the faint dotted preview arc along the throw path; 0 hides it.' },
    blast: { default: 1, min: 0, max: 1.8, about: 'Size of the small blast at detonation; set 0 to hand the blast to explosion.blast on the "detonate" signal.' },
  },
  variants: {
    frag: {
      about: 'A military frag grenade: flatter, brisk throw with a sharp bounce and a punchy amber-gold detonation.',
      colors: ['#ffaa33', '#6b8f38', '#fff0a8'],
      params: { arcHeight: 1.35, flight: 0.54, bounce: 0.42, blast: 1.35 },
    },
    potion: {
      about: 'An alchemist\'s potion flask: a high emerald-cyan lob that lands without bouncing and bursts in a bright splash.',
      colors: ['#3dffb8', '#158a7a', '#e8fff7'],
      params: { arcHeight: 2.75, bounce: 0, size: 0.48, blast: 1.4, smoke: 0.4 },
      parts: { blink: { off: true } },
    },
    mortar: {
      about: 'A heavy iron mortar bomb: a towering slow crimson lob trailing thick smoke into a heavy blast.',
      colors: ['#ff4a2e', '#6e1616', '#ffd257'],
      speed: 0.85,
      params: { arcHeight: 3.2, flight: 0.84, size: 0.58, smoke: 1.9, blast: 1.65 },
      shake: 1.8,
    },
    flashbang: {
      about: 'A tactical stun canister: a bouncy icy cyan-white lob with bright warning pings and no smoke trail.',
      colors: ['#7df2ff', '#3b7aff', '#ffffff'],
      params: { arcHeight: 1.5, bounce: 0.58, smoke: 0, preview: 1.5, blast: 1.1 },
    },
    handoff: {
      about: 'A signal-only timed throw: violet-gold charge with a bold dotted arc and blast set to 0 for explosion.blast.',
      colors: ['#b87aff', '#4c2699', '#ffe875'],
      params: { blast: 0, preview: 1.8, bounce: 0.38 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
