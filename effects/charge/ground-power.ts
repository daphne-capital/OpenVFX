import { clamp01, defineEffect, ease, fade, keys, pulse, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, MarkShape, Pen, SimIo } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { groundCracks, heatRipples } from '../../shapes/ground-power.ts';
import { solidRing } from '../../shapes/solid.ts';
import { haze } from '../../shapes/warp.ts';

type Params = 'radius' | 'rockCount' | 'lift' | 'rockSize' | 'spin' | 'cracks' | 'crackGlow' | 'dust' | 'pulse' | 'heat';

const UP = Math.PI / 2;
// Two seconds: a whole number of frames at 15 fps (toon: 30) and 12 fps (pixel: 24), with two 1 s ground pulses per period.
const PERIOD = 2;
// Seconds the opening crack-split takes before the standing fissures take over seamlessly.
const OPEN = 0.35;
// Seconds after stop() for the floating rocks to drop, bounce on the floor, and settle cleanly away.
const RELEASE = 1;
// Extra room around pulsing rings so their soft glow never clips at the quad edge.
const ROOM = 1.25;

interface Rock {
  ang: number;
  rad: number;
  x: number;
  floorY: number;
  z: number;
  h: number;
  vx: number;
  vh: number;
  targetH: number;
  size: number;
  aspect: number;
  rot: number;
  spin: number;
  bounce: number;
  bounces: number;
  age: number;
  life: number;
  chunk: boolean;
  shapeIdx: number;
  r: number;
}

interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  r: number;
}

interface State {
  rng: Rng;
  rocks: Rock[];
  puffs: Puff[];
  opened: boolean;
  dropped: boolean;
  owed: number;
}

const NEON_ROCKS: readonly MarkShape[] = ['diamond', 'triangle', 'square'];

/** Shared builder for normal and reduced motion (`calm` holds heat waves still, slows rock tumble and removes shake and warp). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const lift = fx.p.lift;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();
  const rays = Math.round(fx.p.cracks);
  // Subtle floor cracks: thin angular fissures that glow faintly beneath the rising rocks.
  const crackW = 0.0175 * fx.p.crackGlow * Math.sqrt(chunk);
  const crackQuad = R * 1.24;
  const crackAlpha = soft ? 0.74 : pixel ? 1 : 0.84;
  const beat = pulse(2);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Heat ripples rising above the ground circle (scene warp first when supported, plus horizontal shimmer waves)
  if (fx.p.heat > 0.01) {
    if (!calm) {
      fx.post(haze, {
        name: 'heat', anchored: true, alpha: Math.min(1, 0.9 * fx.p.heat),
        p: {
          width: R * 1.15, height: lift * 0.95, lift: lift * 0.58,
          amount: 0.11 * fx.p.heat, grain: 0.4, rise: 1.6,
        },
        close: { alpha: keys([0, 1], [0.45, 0]) },
        fallback: 'none',
      });
    }
    const heatAlpha = soft ? Math.min(0.6, 0.4 * fx.p.heat) : pixel ? 1 : 0.58;
    const heatWidth = (soft ? 0.02 : 0.015 * Math.sqrt(chunk)) * (0.65 + 0.35 * fx.p.heat);
    fx.shape(heatRipples, {
      name: 'heat', pos: [0, lift * 0.62], size: [R * 1.05, lift * 0.62],
      color: 'accent', color2: 'core', glow: soft ? 0.72 : 0, alpha: heatAlpha,
      p: {
        waves: Math.min(5, Math.max(2, Math.round(2.5 + fx.p.heat))),
        amp: calm ? 0.022 : 0.045,
        width: heatWidth,
        strength: Math.min(1, 0.55 + 0.35 * fx.p.heat),
        cycles: calm ? 0 : 2,
        phase,
      },
      close: { size: keys([0, 1], [0.45, 0]), alpha: soft ? keys([0, 1], [0.4, 0]) : 1, p: { width: keys([0, 1], [0.38, 0]) } },
    });
  }

  // ---- 2. Faint glowing cracks in the floor (split open on start, pulse gently once a second, narrow away in place on stop)
  const crackBase = { radius: 0.86, rays, glow: 0.72 * fx.p.crackGlow, ring: 0.32, phase };
  fx.shape(groundCracks, {
    name: 'cracks', loop: false, space: 'ground', dur: OPEN, size: crackQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.62 : 0,
    alpha: (u) => crackAlpha * fade(0.05, 0)(u),
    p: { ...crackBase, width: (u) => crackW * (0.42 + 0.58 * ease.outCubic(u)), reach: ramp(0.24, 1, ease.outCubic), pulse: ramp(0.95, 0.2, ease.out) },
  });
  fx.shape(groundCracks, {
    name: 'cracks', at: OPEN, space: 'ground', size: crackQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.62 : 0,
    alpha: crackAlpha,
    p: { ...crackBase, width: crackW, reach: 1, pulse: (u) => 0.18 + 0.82 * beat(u) },
    // Narrow and extinguish in place on the floor rather than shrinking into a miniature star.
    close: {
      alpha: soft ? keys([0, 1], [0.55, 0]) : 1,
      size: keys([0, 1], [0.58, 1], [0.64, 0]),
      p: { width: keys([0, 1], [0.2, 0.7], [0.54, 0]), reach: keys([0, 1], [0.56, 0.55]) },
    },
  });

  // ---- 3. Every second a ring of dust pulses outward across the ground
  if (fx.p.pulse > 0.01) {
    const pScale = fx.p.pulse;
    const ringQuad = R * 1.25 * ROOM;
    if (flat) {
      fx.shape(solidRing, {
        name: 'dustRing', space: 'ground', dur: 1, loop: true, size: ringQuad,
        color: 'secondary', color2: 'primary', glow: 0, alpha: pixel ? 1 : 0.55,
        p: {
          radius: (u) => (0.35 + 0.62 * ease.outCubic(clamp01(u / 0.72))) / ROOM,
          width: (u) => (u > 0.72 ? 0 : 0.045 * Math.sqrt(pScale) * Math.sin((u / 0.72) * Math.PI) / ROOM),
        },
        close: { size: keys([0, 1], [0.28, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'dustRing', space: 'ground', dur: 1, loop: true, size: ringQuad,
        color: 'secondary', color2: 'primary', glow: 0.3,
        alpha: keys([0, 0], [0.1, 0.4 * Math.min(1.4, pScale)], [0.78, 0], [1, 0]),
        p: {
          radius: (u) => (0.32 + 0.66 * ease.outCubic(clamp01(u / 0.8))) / ROOM,
          width: (u) => (0.08 - 0.055 * clamp01(u / 0.8)) * Math.sqrt(pScale) / ROOM,
          bloom: 0.45,
        },
        close: { alpha: keys([0, 1], [0.3, 0]) },
      });
    }
    fx.sprites({
      name: 'dustRing', space: 'ground', at: 0.04, dur: 1, loop: true, sprite: 'puff',
      count: Math.round(16 * pScale * k), emit: 0.06, life: [0.46, 0.76],
      from: { shape: 'ring', r: R * 0.46 }, speed: [0.95 * R, 1.55 * R], drag: 2.7,
      size: [0.12, 0.21], sizeOver: keys([0, 0.35], [0.22, 1], [1, 0.15]), alphaOver: fade(0.12, 0.48),
      color: ['secondary', 'primary'], alpha: soft ? 0.46 : 0.82, glow: soft ? 0.15 : 0,
      close: shrinkOut,
    });
  }

  // ---- 4. Dust lifting off the floor around the character (real negative gravity for buoyancy) + landing dust on stop
  // Max life is 1 s (half of PERIOD = 2 s) so streams repeat seamlessly and fire's extra lift stays inside extent.
  if (fx.p.dust > 0.01) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * 0.6 * fx.intensity, life: [0.6, 1],
      from: { shape: 'box', w: R * 1.9, h: R * 0.5, at: [0, 0] },
      dir: UP, spread: 0.26, speed: [0.5 * lift, 0.95 * lift], gravity: -0.95 * lift, drag: 1.2,
      size: [0.05, 0.09], sizeOver: keys([0, 0.25], [0.16, 1], [0.78, 0.8], [1, 0.15]),
      alphaOver: fade(0.12, 0.35), wobble: { amp: calm ? 0.04 : 0.1, freq: 1.5 },
      color: ['accent', 'accent', 'primary'], glow: soft ? 0.7 : 0, close: shrinkOut,
    });
    fx.sprites({
      name: 'dust', sprite: 'puff', rate: fx.p.dust * 0.4 * fx.intensity, life: [0.6, 1],
      from: { shape: 'box', w: R * 1.95, h: R * 0.48, at: [0, -0.05] },
      dir: UP, spread: 0.3, speed: [0.42 * lift, 0.8 * lift], gravity: -0.72 * lift, drag: 1.35,
      size: [0.09, 0.17], sizeOver: keys([0, 0.3], [0.2, 1], [0.8, 0.65], [1, 0.1]),
      alphaOver: fade(0.15, 0.4), wobble: { amp: calm ? 0.03 : 0.08, freq: 1.1 },
      color: ['secondary', 'primary'], alpha: soft ? 0.38 : 0.78, glow: soft ? 0.08 : 0, close: shrinkOut,
    });
    // Ground dust kick-up when the dropped rocks hit the floor on stop.
    fx.sprites({
      name: 'dust', when: 'stop', space: 'ground', at: 0.27, dur: 0.48, sprite: 'puff',
      count: Math.round((6 + fx.p.dust * 0.55) * k), emit: 0.14, life: [0.22, 0.34],
      from: { shape: 'ring', r: R * 0.82 }, speed: [0.6 * R, 1.25 * R], drag: 3.4,
      size: [0.11, 0.19], sizeOver: keys([0, 0.5], [0.25, 1], [1, 0]), alphaOver: fade(0.08, 0.45),
      color: ['secondary', 'primary'], alpha: soft ? 0.52 : 0.88, glow: soft ? 0.12 : 0,
    });
  }

  // ---- 5. The hero: floating rocks and pebbles lifting in a circle, tumbling upward, then dropping and bouncing on stop
  const simSeed = fx.rand.int(0x7fffffff);
  const spinScale = (calm ? 0.25 : 1) * fx.p.spin;
  const rockSize = fx.p.rockSize;

  const spawnRock = (rng: Rng, initial: boolean): Rock => {
    const ang = rng.angle();
    const rad = R * rng.range(0.52, 1.08);
    const isChunk = rng.next() < 0.45;
    const baseSize = isChunk ? rng.range(0.115, 0.18) : rng.range(0.055, 0.092);
    const targetH = lift * (isChunk ? rng.range(0.38, 0.92) : rng.range(0.48, 1.05));
    const h = initial ? targetH * rng.range(0.08, 0.46) : 0;
    return {
      ang,
      rad,
      x: Math.cos(ang) * rad,
      floorY: Math.sin(ang) * rad * 0.34,
      z: 0,
      h,
      vx: 0,
      vh: initial ? rng.range(0.45, 1.15) : rng.range(0.3, 0.8),
      targetH,
      size: baseSize * rockSize,
      aspect: isChunk ? rng.range(1.08, 1.44) : rng.range(1.0, 1.35),
      rot: rng.angle(),
      spin: rng.sign() * rng.range(1.0, 2.6) * spinScale,
      bounce: isChunk ? rng.range(0.38, 0.48) : rng.range(0.44, 0.56),
      bounces: 0,
      age: initial ? rng.range(0.12, 0.7) : 0,
      life: rng.range(2.6, 4.1),
      chunk: isChunk,
      shapeIdx: rng.int(3),
      r: rng.next(),
    };
  };

  const init = (): State => ({ rng: new Rng(simSeed), rocks: [], puffs: [], opened: false, dropped: false, owed: 0 });

  const step = (s: State, dt: number, io: SimIo): void => {
    const rng = s.rng;
    const want = Math.min(100, Math.max(2, Math.round(fx.p.rockCount * io.intensity * io.density)));

    if (!s.opened) {
      s.opened = true;
      const first = Math.max(2, Math.round(want * 0.82));
      for (let i = 0; i < first; i += 1) s.rocks.push(spawnRock(rng, true));
    }

    if (!io.stopped) {
      const deficit = Math.max(0, want - s.rocks.length);
      if (deficit > 0) {
        s.owed += Math.max(deficit * 4.5, want * 0.45) * dt;
        while (s.owed >= 1 && s.rocks.length < want) {
          s.owed -= 1;
          s.rocks.push(spawnRock(rng, false));
        }
      }
    } else if (!s.dropped) {
      s.dropped = true;
      for (const p of s.rocks) {
        p.vx += Math.cos(p.ang) * rng.range(0.14, 0.5);
        p.spin *= 1.6;
        if (p.h < 0.18 && io.gravity > 0.05) p.vh = Math.max(p.vh, 0.9);
      }
    }

    const fallG = (26 + 8 * lift) * io.gravity;
    const maxX = R * 1.48;
    const maxH = lift * 1.2;

    for (let i = s.rocks.length - 1; i >= 0; i -= 1) {
      const p = s.rocks[i]!;
      p.age += dt;
      if (!io.stopped) {
        // Levitation pulls upward toward targetH while real gravity tugs downward against it.
        const bob = Math.sin(p.age * 2.5 + p.r * TAU) * 0.13 * lift;
        const pullUp = (p.targetH + bob - p.h) * 2.1 + 0.85 * lift;
        const gravSag = 0.95 * io.gravity;
        p.vh += (pullUp - gravSag) * dt;
        p.vh *= Math.max(0, 1 - 2.3 * dt);
        p.h = Math.min(maxH, Math.max(0, p.h + p.vh * dt));
        p.vx += io.wind * 0.35 * dt;
        p.vx *= Math.max(0, 1 - 2.4 * dt);
        p.x = Math.max(-maxX, Math.min(maxX, p.x + p.vx * dt));
        p.rot += p.spin * dt;
        if (p.age > p.life) s.rocks.splice(i, 1);
      } else {
        // Power cuts out: rocks fall under real gravity and bounce on the floor.
        p.vh -= fallG * dt;
        p.vx += io.wind * 0.45 * dt;
        if (Math.abs(io.gravity) <= 0.05) {
          p.vh *= Math.max(0, 1 - 3.2 * dt);
          p.vx *= Math.max(0, 1 - 2.6 * dt);
        }
        p.h += p.vh * dt;
        p.x = Math.max(-maxX, Math.min(maxX, p.x + p.vx * dt));
        p.rot += p.spin * dt;

        if (p.h <= 0 && p.vh < 0) {
          p.h = 0;
          if (Math.abs(p.vh) > 1.0 && p.bounces < 2) {
            const impact = Math.min(1, Math.abs(p.vh) / 9);
            p.vh = -p.vh * p.bounce;
            p.vx *= 0.65;
            p.spin *= 0.65;
            p.bounces += 1;
            if (s.puffs.length < 44) {
              s.puffs.push({
                x: p.x, y: p.floorY, z: p.z,
                vx: rng.range(-0.65, 0.65), vy: rng.range(0.28, 0.72),
                size: p.size * (0.75 + 0.45 * impact), age: 0, life: 0.25, r: rng.next(),
              });
            }
          } else {
            p.vh = 0;
            p.vx *= 0.28;
            p.spin *= 0.2;
          }
        }
      }
    }

    for (let i = s.puffs.length - 1; i >= 0; i -= 1) {
      const f = s.puffs[i]!;
      f.age += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= Math.max(0, 1 - 4 * dt);
      f.vy *= Math.max(0, 1 - 4 * dt);
      if (f.age >= f.life) s.puffs.splice(i, 1);
    }
  };

  const draw = (s: State, pen: Pen, _t: number, io: SimIo): void => {
    // In flat/pixel themes sim marks fade by alpha over RELEASE; shrink them right after the bounce while env is still solid.
    const shrinkStart = flat ? RELEASE * 0.38 : RELEASE * 0.58;
    const shrinkSpan = flat ? RELEASE * 0.18 : RELEASE * 0.24;
    const stopScale = !io.stopped ? 1 : clamp01(1 - (io.sinceStop - shrinkStart) / shrinkSpan);
    if (stopScale <= 0) return;
    const levitate = !io.stopped ? 1 : clamp01(1 - io.sinceStop / 0.12);

    // Bounce impact dust puffs on the floor.
    for (const f of s.puffs) {
      const u = clamp01(f.age / f.life);
      const sz = f.size * (0.55 + 0.9 * ease.out(u)) * (1 - u * u) * stopScale;
      if (sz >= 0.008) {
        pen.mark({
          x: f.x, y: f.y, size: sz, sprite: 'puff', color: 'secondary',
          alpha: soft ? 0.6 * (1 - u) : 1, glow: soft ? 0.14 : 0, rand: f.r,
        });
      }
    }

    // Draw back-half rocks first, then front-half rocks so the rising ring has clear depth.
    for (let pass = 0; pass < 2; pass += 1) {
      const front = pass === 1;
      for (const p of s.rocks) {
        const born = clamp01(p.age / 0.12);
        const fadeOut = io.stopped ? 1 : clamp01((p.life - p.age) / 0.32);
        // Scale down in flat themes where theme.chunk already enlarges marks.
        const themeFit = pixel ? 0.64 : flat ? 0.72 : 1.06;
        const sz = p.size * themeFit * born * fadeOut * stopScale;
        if ((p.floorY <= 0) === front && sz >= 0.01) {
          const y = p.floorY + p.h;
          const baseShape = NEON_ROCKS[p.shapeIdx % 3] ?? 'diamond';

          // Subtle power aura clinging to each floating rock in soft themes; cuts out the moment power drops.
          if (soft && levitate > 0.02) {
            pen.mark({
              x: p.x, y, size: sz * 1.9, sprite: 'glow', color: 'primary',
              alpha: 0.38 * levitate * born * fadeOut, rand: p.r,
            });
          }

          const pebbleRole = p.r < 0.45 ? 'accent' : 'primary';
          if (soft) {
            // Neon: crisp faceted stone polygons with a two-tone chunk + glowing underside rim.
            pen.mark({
              x: p.x, y, size: sz, aspect: p.aspect, rot: p.rot,
              sprite: baseShape, color: p.chunk ? 'secondary' : pebbleRole,
              alpha: 1, glow: 0.22, rand: p.r,
            });
            if (p.chunk) {
              const dx = Math.cos(p.rot + 1.1) * sz * 0.26;
              const dy = Math.sin(p.rot + 1.1) * sz * 0.26;
              pen.mark({
                x: p.x + dx, y: y + dy, size: sz * 0.7, aspect: 1.2, rot: p.rot + 0.85,
                sprite: 'triangle', color: 'primary', alpha: 0.96, glow: 0.36, rand: p.r,
              });
              pen.mark({
                x: p.x - dx * 0.35, y: y - sz * 0.22, size: sz * 0.52, rot: p.rot + 0.3,
                sprite: 'diamond', color: levitate > 0.25 ? 'accent' : 'core',
                alpha: 0.95 * born * fadeOut, glow: 0.8 * levitate, rand: p.r,
              });
            }
          } else if (pixel) {
            // Pixel: chunky square boulders (bigger chunks get an offset corner block so silhouettes look rocky).
            pen.mark({
              x: p.x, y, size: sz, aspect: 1, rot: 0,
              sprite: 'shard', color: p.chunk ? 'secondary' : pebbleRole,
              alpha: 1, glow: 0, rand: p.r,
            });
            if (p.chunk) {
              pen.mark({
                x: p.x + Math.cos(p.rot) * sz * 0.48, y: y - sz * 0.34,
                size: sz * 0.62, aspect: 1, rot: 0,
                sprite: 'shard', color: levitate > 0.25 ? 'accent' : 'primary',
                alpha: 1, glow: 0, rand: p.r,
              });
            }
          } else {
            // Toon: jagged angular inked boulders with a warm lit underside edge (never floral dots).
            pen.mark({
              x: p.x, y, size: sz, aspect: p.aspect, rot: p.rot,
              sprite: baseShape, color: p.chunk ? 'secondary' : pebbleRole,
              alpha: 1, glow: 0, rand: p.r,
            });
            if (p.chunk) {
              pen.mark({
                x: p.x + Math.cos(p.rot) * sz * 0.22, y: y - sz * 0.24,
                size: sz * 0.52, aspect: 1.3, rot: p.rot + 0.7, sprite: 'triangle',
                color: levitate > 0.25 ? 'accent' : 'primary',
                alpha: 1, glow: 0, rand: p.r,
              });
            }
          }
        }
      }
    }
  };

  fx.sim<State>({ name: 'rocks', init, step: (s, dt, _t, _rng, io) => step(s, dt, io), draw });

  // ---- 6. Ground light pulsing with the cracks
  fx.light({
    name: 'light', pos: [0, 0.2], color: 'primary', radius: R * 3 + 0.8,
    intensity: (u) => 0.6 + 0.35 * fx.p.crackGlow * beat(u),
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- Sound & camera feel: deep rumble, steady small tremor, and a heavy thud when the rocks drop
  fx.sound('thunder', { at: 0, pitch: 0.6, volume: 0.45 });
  fx.sound('charge', { loop: true, pitch: 0.55, volume: 0.7 });
  fx.sound('heavy', { when: 'stop', at: 0.28, pitch: 0.85, volume: 0.65 });
  fx.sound('pop', { when: 'stop', at: 0.52, pitch: 0.6, volume: 0.35 });

  if (!calm) {
    fx.feel({ at: 0, shake: 0.09 });
    fx.feel({ at: 0.5, shake: 0.06 });
    fx.feel({ at: 1.0, shake: 0.07 });
    fx.feel({ at: 1.5, shake: 0.06 });
    fx.feel({ when: 'stop', at: 0.28, shake: 0.12 });
  }
}

export default defineEffect({
  id: 'charge.ground-power',
  title: 'Power gather',
  category: 'charge',
  kind: 'debris',
  objects: [],
  use: 'A character draws raw power up from the earth before a big move: rocks and pebbles lift off the floor around them over glowing cracks, then drop and bounce when stopped. Place it at their feet.',
  find: {
    en: ['power gather', 'ground charge', 'floating rocks', 'levitating debris', 'earth charge', 'power up', 'anime charge', 'telekinesis', 'rumble'],
    zh: ['蓄力聚能', '大地蓄力', '浮石', '碎石升空', '聚气', '爆气蓄力', '念力浮石'],
  },
  events: ['charge.gather', 'absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.7,
  center: [0, 0.55],
  extentMax: 4.8,
  elemental: true,
  needs: ['scene-image'],
  params: {
    radius: { default: 1.25, min: 0.6, max: 2.4, about: 'Radius of the ground circle the rocks lift from, in units; 1.25 surrounds a character.' },
    rockCount: { default: 24, min: 6, max: 48, about: 'Rocks and pebbles lifting off the floor around the character.' },
    lift: { default: 2, min: 0.8, max: 3, about: 'Height in units the rocks float upward while power gathers.' },
    rockSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the lifted rocks and pebbles, as a share of the usual chunks.' },
    spin: { default: 1, min: 0, max: 3, about: 'How fast the floating rocks tumble as they rise; 0 keeps them upright.' },
    cracks: { default: 7, min: 3, max: 12, about: 'Glowing fracture lines radiating across the floor; rounded to a whole number.' },
    crackGlow: { default: 1, min: 0.2, max: 2, about: 'Strength and width of the glowing floor cracks.' },
    dust: { default: 14, min: 0, max: 36, about: 'Dust motes and puffs rising from the ground per second; 0 for none.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Strength of the outward ring of dust that pulses every second; 0 leaves it out.' },
    heat: { default: 1, min: 0, max: 2, about: 'Strength of the heat ripples rising above the circle; 0 turns them off.' },
  },
  variants: {
    volcanic: {
      about: 'Molten earth charging up: glowing magma cracks, fierce heat ripples and charred chunks lifting out of lava.',
      colors: ['#ff6a1a', '#8c1f08', '#ffe066'],
      params: { cracks: 10, crackGlow: 1.7, heat: 1.8, dust: 24, lift: 2.3 },
    },
    seismic: {
      about: 'Heavy titan charge: a wide circle of huge, slow-tumbling boulders with strong ground dust rings.',
      params: { radius: 2.1, rockCount: 38, rockSize: 1.6, spin: 0.45, lift: 2.5, pulse: 1.8, cracks: 11 },
      shake: 1.8, pitch: 0.7,
    },
    arcane: {
      about: 'Levitation spell: violet-cyan runic fissures lifting fine crystalline shards high with minimal dust.',
      colors: ['#63e6ff', '#5b3dff', '#f0c4ff'],
      shapes: { shard: 'diamond', mote: 'star' },
      params: { rockSize: 0.7, lift: 2.7, spin: 2.2, dust: 6, pulse: 0.5, heat: 0.6 },
    },
    subtle: {
      about: 'A quiet focus gather: a compact circle of pebbles lifting gently with no dust rings or heat haze.',
      params: { radius: 0.96, rockCount: 14, lift: 1.15, rockSize: 0.84, crackGlow: 1.15, dust: 8, pulse: 0, heat: 0 },
      parts: { dustRing: { off: true }, heat: { off: true } },
      shake: 0.3, volume: 0.5,
    },
    frost: {
      about: 'Glacial power gather: icy blue floor fractures lifting jagged frost chunks through cold mist.',
      colors: ['#7fe7ff', '#2a6fff', '#e8fbff'],
      params: { cracks: 9, crackGlow: 1.4, rockCount: 28, heat: 0.4, dust: 22 },
      pitch: 1.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
