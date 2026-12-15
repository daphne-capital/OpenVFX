import { defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { liquidSplat, splatCollar } from '../../shapes/splatter.ts';

type Params = 'size' | 'droplets' | 'linger' | 'forward' | 'ragged' | 'lobes' | 'spread' | 'gloss';

const DUR = 2.4;

interface Drop {
  spawnT: number;
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  landed: boolean;
  landSize: number;
  airSize: number;
  role: Role;
  r: number;
}

interface DropState {
  ready: boolean;
  drops: Drop[];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const fwd = fx.p.forward;
  const ragged = fx.p.ragged;
  const lobes = Math.round(fx.p.lobes);
  const spread = fx.p.spread * (calm ? 0.65 : 1);
  const gloss = fx.p.gloss;
  const linger = fx.p.linger;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  // Timing windows derived from `linger` (0.3..1.0): impact flattens fast, holds its shape, then fades/dries cleanly.
  const endTime = Math.min(0.95, 0.28 + 0.67 * linger);
  const holdEnd = endTime * 0.66;
  const splatDur = DUR * endTime;

  // Quad half-size for the main flat ground splat; offset slightly along +x so forward streaks stay inside the quad.
  const quad = S * (1.28 + 0.14 * Math.min(fwd, 1.5)) * k;
  const quadShiftX = 0.14 * Math.min(fwd, 1.5) * quad;

  // ---- 1. Main ragged star-shaped splat on the floor (space: 'ground')
  fx.shape(liquidSplat, {
    name: 'splat', space: 'ground', at: 0, dur: splatDur,
    pos: [quadShiftX, 0], size: quad,
    color: 'primary', color2: 'core', color3: 'secondary',
    glow: soft ? 0.35 + 0.2 * Math.min(1.5, gloss) : 0.04,
    // Soft themes fade smoothly out; flat themes stay solid and dry/shrink away via `dry` so no grey smudge/checker forms.
    alpha: soft
      ? keys([0, 0.92], [0.06, 1], [holdEnd / endTime, 1], [1, 0])
      : keys([0, 1], [0.94, 1], [0.99, 0]),
    p: {
      open: (u) => 0.22 + 0.78 * ease.outExpo(Math.min(1, u / (calm ? 0.12 : 0.07))),
      lobes,
      ragged,
      forward: fwd,
      gloss,
      dry: soft
        ? keys([0, 0], [holdEnd / endTime, 0], [1, 0.36])
        : keys([0, 0], [holdEnd / endTime, 0], [0.95, 1]),
      bloom: soft ? 0.65 : 0,
    },
  });

  // ---- 2. Brief organic wet splash collar snapping outward on impact (space: 'ground'; omitted in calm mode)
  if (!calm) {
    fx.shape(splatCollar, {
      name: 'ring', space: 'ground', at: 0, dur: 0.2,
      pos: [0.08 * S * fwd, 0], size: S * 1.16 * k,
      color: 'primary', color2: 'core', glow: soft ? 0.55 : 0.05,
      alpha: soft ? keys([0, 0.85], [0.25, 0.75], [1, 0]) : keys([0, 1], [0.85, 1], [0.92, 0]),
      p: {
        radius: ramp(0.28, 0.92, ease.outCubic),
        width: ramp(0.11, 0, ease.out),
        bloom: soft ? 0.7 : 0,
      },
    });
  }

  // ---- 3. Longer directional paint/ink streaks shooting ahead along +x and sticking on the floor (space: 'ground')
  const streakCount = Math.round((3 + 3 * fwd) * fx.intensity);
  if (streakCount >= 1 && fwd >= 0.05) {
    const streakSpeed = (4.2 + 5.2 * fwd) * Math.sqrt(S) * spread * (calm ? 0.5 : 1);
    fx.sprites({
      name: 'streaks', sprite: 'drop', space: 'ground', flat: true, at: 0, emit: 0.02,
      count: streakCount, life: [splatDur * 0.78, splatDur * 0.88],
      from: { shape: 'arc', r: S * 0.56, a0: -0.58, a1: 0.58 },
      dir: 0, spread: 0.9, speed: [streakSpeed * 0.6, streakSpeed], drag: 8.5,
      size: [0.068 * Math.sqrt(S), 0.11 * Math.sqrt(S)],
      aspect: [1.9 + 0.6 * fwd, 2.8 + 0.9 * fwd],
      rot: 'velocity',
      sizeOver: soft
        ? keys([0, 0.4], [0.05, 1], [0.7, 1], [1, 0.7])
        : keys([0, 0.45], [0.06, 1], [0.68, 1], [1, 0]),
      alphaOver: soft ? keys([0, 1], [0.65, 1], [1, 0]) : keys([0, 1], [0.9, 1], [1, 0]),
      color: ['primary', 'primary', 'secondary'],
      glow: soft ? 0.4 : 0.04,
    });
  }

  // ---- 4. Arcing droplets that fly outward under gravity and land on the floor (space: 'ground') as lingering small dots
  if (fx.p.droplets >= 1) {
    const dropGoal = fx.p.droplets;
    const dropEnd = splatDur * 0.96;
    const dropHold = dropEnd * 0.68;
    fx.sim<DropState>({
      name: 'droplets',
      space: 'ground',
      at: 0,
      init(): DropState {
        return { ready: false, drops: [] };
      },
      step(s, dt, t, rng, io: SimIo) {
        if (!s.ready) {
          s.ready = true;
          const count = Math.max(1, Math.round(dropGoal * io.intensity * io.density));
          for (let i = 0; i < count; i += 1) {
            // Bias slightly toward +x in the travel direction while keeping a full ring of flung droplets all round.
            const baseAng = ((i + rng.range(0.1, 0.9)) / count) * TAU;
            const fwdPush = 0.5 * fwd * (0.4 + 0.6 * rng.next());
            const spd = rng.range(1.85, 3.65) * Math.sqrt(S) * spread * (calm ? 0.5 : 1);
            const vx = Math.cos(baseAng) * spd + fwdPush * spd * 0.52;
            const vy = Math.sin(baseAng) * spd * 0.84;
            const pickRole = rng.next();
            const role: Role = pickRole < 0.58 ? 'primary' : pickRole < 0.88 ? 'secondary' : 'core';
            const baseSize = rng.range(0.055, 0.105) * Math.sqrt(S) * (pixel ? 0.95 : 1);
            s.drops.push({
              spawnT: rng.range(0, 0.03),
              x: Math.cos(baseAng) * S * 0.24,
              y: Math.sin(baseAng) * S * 0.24,
              h: 0.05,
              vx,
              vy,
              vh: rng.range(2.2, 4.3) * Math.sqrt(S) * (calm ? 0.4 : 1),
              landed: false,
              landSize: baseSize * 1.12,
              airSize: baseSize * 0.85,
              role,
              r: rng.next(),
            });
          }
        }
        const g = 20 * io.gravity;
        const maxReach = S * (1.1 + 0.72 * spread + 0.3 * fwd);
        for (const p of s.drops) {
          if (t >= p.spawnT && !p.landed) {
            if (io.gravity > 0) {
              p.vx += io.wind * dt;
              p.vh -= g * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.h += p.vh * dt;
              if (p.h <= 0) {
                p.h = 0;
                p.vx = 0;
                p.vy = 0;
                p.vh = 0;
                p.landed = true;
              }
            } else {
              // Top-down / zero-gravity mode: droplets glide radially under fluid drag and stick as dots.
              p.vx = (p.vx + io.wind * dt) * Math.max(0, 1 - 6.5 * dt);
              p.vy *= Math.max(0, 1 - 6.5 * dt);
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.h = Math.max(0, p.h - dt * 0.3);
              if (Math.hypot(p.vx, p.vy) < 0.25) {
                p.h = 0;
                p.landed = true;
              }
            }
            const dist = Math.hypot(p.x, p.y);
            if (dist > maxReach) {
              const sc = maxReach / dist;
              p.x *= sc;
              p.y *= sc;
            }
          }
        }
      },
      draw(s, pen: Pen, t) {
        if (t <= dropEnd) {
          const fadeT = t <= dropHold ? 0 : Math.min(1, (t - dropHold) / Math.max(0.05, dropEnd - dropHold));
          const lifeScale = soft ? 1 - 0.25 * fadeT : 1 - fadeT;
          const lifeAlpha = soft ? 1 - fadeT : 1;
          if (lifeScale > 0.02 && lifeAlpha > 0.02) {
            for (const p of s.drops) {
              if (t >= p.spawnT) {
                const sz = (p.landed ? p.landSize : p.airSize) * lifeScale;
                if (sz > 0.01) {
                  const rot = p.landed ? p.r * TAU : Math.atan2(p.vy + p.vh, p.vx);
                  pen.mark({
                    x: p.x,
                    y: p.y + p.h,
                    z: p.h,
                    size: sz,
                    aspect: p.landed ? 1 : 1.55,
                    rot,
                    sprite: p.landed ? 'disc' : 'drop',
                    color: p.role,
                    alpha: lifeAlpha,
                    glow: soft ? (p.landed ? 0.35 : 0.65) : 0,
                    rand: p.r,
                  });
                }
              }
            }
          }
        }
      },
    });
  }

  // ---- 5. Crisp energetic liquid spray bursting off the impact moment (fast, real gravity)
  fx.sprites({
    name: 'spray', sprite: 'drop', at: 0, emit: 0.03,
    count: Math.round((calm ? 6 : 14) * fx.intensity),
    life: [0.18, 0.36], from: { shape: 'disc', r: S * 0.22 },
    dir: Math.PI * 0.32, spread: 2.3,
    speed: [2.2 * Math.sqrt(S) * spread, 4.8 * Math.sqrt(S) * spread],
    drag: 3.4, gravity: 15,
    size: [0.05 * Math.sqrt(S), 0.085 * Math.sqrt(S)], aspect: [1.5, 2.3], rot: 'velocity',
    sizeOver: keys([0, 0.5], [0.2, 1], [0.7, 0.85], [1, 0]),
    alphaOver: keys([0, 1], [0.55, 0.9], [1, 0]),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.68 : 0.05,
  });

  // ---- 6. Brief wet impact light, splash sound, subtle feel
  fx.light({
    name: 'light', at: 0, dur: 0.42, pos: [0.1 * S * fwd, 0.15], color: 'primary',
    intensity: keys([0, 0.95], [0.22, 0.65], [1, 0]), radius: S * 2.4 + 0.8,
  });
  fx.sound('pop', { at: 0, pitch: 0.72, volume: 0.75 });
  fx.sound('whoosh', { at: 0.01, pitch: 1.25, volume: 0.4 });
  if (!calm) fx.feel({ at: 0, shake: 0.08 });
}

export default defineEffect({
  id: 'liquid.splatter',
  title: 'Liquid splatter',
  category: 'liquid',
  use: 'A blob of paint, ink, juice or potion hits a surface and flattens into a ragged stain with flung droplets. Play it where the liquid lands, pointing along its travel direction.',
  find: {
    en: ['liquid splatter', 'splatter', 'splat', 'paint splash', 'ink blot', 'potion spill', 'juice splat', 'stain', 'puddle'],
    zh: ['液体飞溅', '泼溅', '颜料飞溅', '墨迹', '药水泼洒', '污渍', '水渍'],
  },
  events: [],
  timing: 'once',
  duration: DUR,
  extent: 2.5,
  center: [0.45, 0],
  extentMax: 4.2,
  elemental: true,
  params: {
    size: { default: 1.25, min: 0.6, max: 2.3, about: 'Radius of the main ragged floor splat in units; flung droplets scale in proportion.' },
    droplets: { default: 22, min: 4, max: 48, about: 'How many liquid droplets arc outward and land as small dots around the splat.' },
    linger: { default: 0.78, min: 0.3, max: 1, about: 'How long the flat stain holds before fading out, as a share of the 2.4 s clip.' },
    forward: { default: 1, min: 0, max: 2, about: 'How strongly the splat and streaks shoot forward along +x in the travel direction: 0 is straight down, 2 a hard glancing hit.' },
    ragged: { default: 1, min: 0.25, max: 1.8, about: 'How deep and jagged the star-shaped splash fingers reach around the edge.' },
    lobes: { default: 8, min: 5, max: 12, about: 'Number of ragged splash arms radiating from the puddle; rounded to a whole number.' },
    spread: { default: 1, min: 0.5, max: 1.8, about: 'How far the flung droplets and directional streaks scatter past the main stain.' },
    gloss: { default: 1, min: 0, max: 1.8, about: 'Strength of the wet specular shine across the puddle: 0 is matte ink, 1.8 glossy paint.' },
  },
  variants: {
    paint: {
      about: 'A vivid glossy paint splash: bright magenta with ten ragged arms, wide flung droplets and high specular shine.',
      colors: ['#ff2d78', '#a10d4b', '#ffd84a'],
      params: { lobes: 10, droplets: 34, spread: 1.25, gloss: 1.65 },
    },
    ink: {
      about: 'A matte calligraphy ink blot: deep indigo with long forward streaks, sharp fingers, zero gloss and no splash ring.',
      colors: ['#32448c', '#12183b', '#8ea2ff'],
      params: { gloss: 0, ragged: 1.55, forward: 1.65, linger: 0.96 },
      parts: { ring: { off: true } },
    },
    potion: {
      about: 'A glowing magical elixir spill: bright emerald-mint puddle dropped straight down with soft sheen and fewer droplets.',
      colors: ['#3cf296', '#0e7a48', '#d9ffea'],
      glow: 1.5,
      params: { forward: 0.15, gloss: 1.7, droplets: 14, ragged: 0.75 },
    },
    juice: {
      about: 'A bright citrus juice splash: compact orange splatter bursting with a wide spray of tiny droplets that fades quickly.',
      colors: ['#ff8524', '#c23b0a', '#ffe875'],
      params: { size: 0.95, droplets: 38, spread: 1.45, linger: 0.45 },
    },
    heavy: {
      about: 'A huge glancing splatter: oversized stain streaking hard along +x with forty droplets and long linger.',
      shake: 2,
      params: { size: 1.85, forward: 1.8, droplets: 40, ragged: 1.5, linger: 0.95 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
