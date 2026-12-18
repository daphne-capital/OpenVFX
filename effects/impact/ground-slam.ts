import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { groundCracks } from '../../shapes/ground-slam.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'cracks' | 'crackWidth' | 'debris' | 'bounce' | 'dust' | 'shock' | 'sparks';

// Total duration: cracks race out in 0.15 s, cool to dark seams and clear cleanly by 1.0 s.
const DURATION = 1.05;
// Extra quad headroom for rings so soft glows never clip the quad edge.
const ROOM = 1.25;
// Crack reach inside its quad, leaving room for outer glow on soft themes.
const REACH = 0.84;

interface RockPiece {
  x: number;
  y: number;
  floorY: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  size: number;
  aspect: number;
  life: number;
  big: boolean;
  rand: number;
}

interface RockState {
  spawned: boolean;
  pieces: RockPiece[];
}

/** Both versions share one builder; `calm` is reduced motion: gentler flash, slower shock, lower debris arcs, no shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const pixelTheme = fx.look.theme.pixel > 0;

  // ---- 1. Bright impact star at the contact point (peaks for ~3 frames, stays readable in stepped themes).
  if (!calm) {
    fx.shape(burst, {
      name: 'impact', dur: 0.11, size: ramp(0.45 * R * k, 1.25 * R * k, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: fall(0.32), glow: 1,
      p: { spikes: 9, sharp: 2.3, inner: ramp(0.36, 0.1), jitter: 0.5 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'impact', dur: 0.09, size: 1.15 * R * k, color: 'primary', color2: 'core', alpha: fall(0.2), glow: 1,
        p: { power: 1.6 },
      });
    }
  } else if (soft) {
    fx.shape(glow, {
      name: 'impact', dur: 0.2, size: 1.0 * R * k, color: 'primary', color2: 'core',
      alpha: keys([0, 0.35], [0.25, 0.72], [1, 0]), glow: 0.85, p: { power: 1.7 },
    });
  }

  // ---- 2. Jagged floor cracks racing out in 0.15 s, glowing in the main colour, cooling to dark seams, clearing by 1 s.
  const crackPhase = fx.rand.next();
  const baseCrackW = (pixelTheme ? 0.06 : flat ? 0.052 * Math.sqrt(chunk) : 0.048) * fx.p.crackWidth;
  // Width ramps up with the strike, holds strong while cooling, then narrows cleanly to 0 before 0.92 s (no ghosts).
  const crackW = (u: number): number => {
    if (u >= 0.92) return 0;
    const grow = ease.outCubic(clamp01(u / 0.08));
    const shrink = u > 0.66 ? 1 - ease.in(clamp01((u - 0.66) / 0.26)) : 1;
    return baseCrackW * grow * shrink;
  };
  fx.shape(groundCracks, {
    name: 'cracks', space: 'ground', dur: 0.96, size: ((R * 1.05) / REACH) * k,
    color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.72,
    // Keep solid opacity in flat themes (disappearing purely by narrowing & receding); soft themes fade gently at the tail.
    alpha: flat ? 1 : keys([0, 1], [0.74, 1], [0.94, 0]),
    p: {
      cracks: Math.round(fx.p.cracks),
      reach: REACH,
      progress: (u) => {
        const out = ease.outCubic(clamp01(u / (calm ? 0.22 : 0.15)));
        const close = u > 0.72 ? 1 - 0.75 * ease.in(clamp01((u - 0.72) / 0.2)) : 1;
        return out * close;
      },
      width: crackW,
      // Blazes hot as cracks shoot out, then dims smoothly into dark fractured seams by ~0.58 s.
      heat: keys([0, 1], [0.18, 1], [0.55, 0.12], [0.78, 0]),
      jag: 0.135,
      phase: crackPhase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Thick dust ring rolling outward around the crater rim so the glowing cracks stay clear in the centre.
  if (fx.p.dust >= 1) {
    const P = (R / 1.8) / Math.sqrt(chunk);
    fx.sprites({
      name: 'dustRing', space: 'ground', sprite: 'puff', at: 0.02, count: fx.p.dust * n, emit: 0.03,
      life: [0.34, 0.54], from: { shape: 'ring', r: R * 0.54 },
      speed: calm ? [1.6 * R, 2.6 * R] : [2.8 * R, 4.4 * R], drag: 4.2,
      size: [0.22 * P, 0.34 * P], sizeOver: keys([0, 0.45], [0.3, 1.1], [0.72, 0.95], [1, 0]),
      rot: [0, TAU], spin: [-1.4, 1.4],
      color: fx.recoloured('dustRing') ? ['accent', 'primary', 'secondary', 'secondary'] : ['primary', 'secondary', 'dark', 'dark'],
      alpha: flat ? 0.95 : 0.72, alphaOver: fade(0.08, 0.28),
      glow: 0.18,
    });
  }

  // ---- 4. Thin fast shock ring passing the dust ring on the floor.
  const shockSize = R * fx.p.shock * k * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockRing', space: 'ground', at: 0.02, dur: calm ? 0.48 : 0.36, size: shockSize,
      color: 'accent', color2: 'primary', glow: 0,
      p: {
        radius: ramp(0.18 / ROOM, 0.96 / ROOM, ease.outCubic),
        width: ramp((pixelTheme ? 0.15 : 0.14) / ROOM, 0, ease.out),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockRing', space: 'ground', at: 0.02, dur: calm ? 0.48 : 0.36, size: shockSize,
      color: 'primary', color2: 'accent', glow: 0.95, alpha: fall(0.25, ease.out),
      p: {
        radius: ramp(0.16 / ROOM, 0.96 / ROOM, ease.outCubic),
        width: ramp(0.14 / ROOM, 0.02 / ROOM, ease.out),
        bloom: 0.9,
      },
    });
  }

  // ---- 5. Rock chunks and gravel thrown up and out, falling under real gravity and bouncing off the floor.
  if (fx.p.debris >= 1) {
    const bounce = fx.p.bounce;
    const rockGrav = 15.5;
    fx.sim<RockState>({
      name: 'rocks',
      at: 0.01,
      init(): RockState {
        return { spawned: false, pieces: [] };
      },
      step(state, dt, _t, rng, io) {
        if (!state.spawned) {
          state.spawned = true;
          const total = Math.max(1, Math.round(fx.p.debris * io.intensity * io.density));
          const speedScale = calm ? 0.55 : 1;
          for (let i = 0; i < total; i += 1) {
            const big = i < total * 0.45;
            const ang = rng.angle();
            const r0 = rng.range(0.08, 0.42) * R;
            const x0 = Math.cos(ang) * r0;
            // Landing plane sits around the floor ring footprint so chunks visibly bounce in both top-down and side views.
            const floorY = Math.sin(ang) * r0 * 0.32;
            const outSpeed = (big ? rng.range(1.2, 2.6) : rng.range(1.7, 3.8)) * Math.sqrt(R / 1.8) * speedScale;
            const upSpeed = (big ? rng.range(3.8, 6.2) : rng.range(4.4, 7.2)) * Math.sqrt(R / 1.8) * speedScale;
            state.pieces.push({
              x: x0,
              y: floorY + 0.08,
              floorY,
              vx: Math.cos(ang) * outSpeed,
              vy: upSpeed,
              rot: rng.angle(),
              spin: rng.range(-10, 10) * speedScale,
              size: big ? rng.range(0.11, 0.175) : rng.range(0.058, 0.092),
              aspect: big ? rng.range(1.1, 1.55) : rng.range(1.0, 1.4),
              life: big ? rng.range(0.64, 0.9) : rng.range(0.54, 0.82),
              big,
              rand: rng.next(),
            });
          }
        }
        for (let i = 0; i < state.pieces.length; i += 1) {
          const p = state.pieces[i];
          if (p) {
            p.vx += io.wind * dt;
            p.vy -= rockGrav * io.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.spin * dt;
            if (io.gravity > 0 && p.y < p.floorY && p.vy < 0) {
              p.y = p.floorY;
              const nextVy = -p.vy * bounce;
              if (nextVy > 0.45) {
                p.vy = nextVy;
                p.vx *= 0.68;
                p.spin *= 0.55;
              } else {
                p.vy = 0;
                p.vx *= 0.82;
                p.spin *= 0.5;
              }
            }
          }
        }
      },
      draw(state, pen, t) {
        for (let i = 0; i < state.pieces.length; i += 1) {
          const p = state.pieces[i];
          if (p && t < p.life) {
            const u = clamp01(t / p.life);
            const shrink = u > 0.72 ? 1 - ease.in((u - 0.72) / 0.28) : 1;
            const sz = p.size * shrink;
            if (sz > 0.004) {
              const col: Role = u < 0.14 ? 'core' : p.big ? 'secondary' : p.rand < 0.5 ? 'primary' : 'accent';
              pen.mark({
                x: p.x,
                y: p.y,
                size: sz,
                sprite: p.big ? 'shard' : 'mote',
                color: col,
                alpha: flat ? 1 : fade(0.04, 0.28)(u),
                rot: p.rot,
                aspect: p.aspect,
                glow: u < 0.22 ? 0.65 : 0.15,
                rand: p.rand,
              });
            }
          }
        }
      },
    });
  }

  // ---- 6. Snappy spray of hot sparks bursting up and out from the contact point.
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.01, count: fx.p.sparks * n, emit: 0.02, life: [0.22, 0.44],
      from: { shape: 'disc', r: 0.2 * R }, dir: Math.PI / 2, spread: 2.35,
      speed: calm ? [2.2 * R, 4.2 * R] : [4.2 * R, 7.6 * R], drag: 5.0, gravity: 7.5,
      size: [0.05, 0.085], aspect: [2.4, 4.2], sizeOver: fall(0.35), alphaOver: fall(0.45),
      color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  // ---- 7. Contact light cooling alongside the glowing cracks.
  fx.light({
    name: 'light', dur: 0.68, color: 'primary',
    intensity: calm ? keys([0, 0], [0.14, 1.3], [1, 0]) : keys([0, 2.4], [0.16, 1.5], [1, 0]),
    radius: 4.5 * R,
  });

  // ---- Feel & sound: big camera shake and 80 ms hit-stop (reduced motion caps hit-stop at 60 ms, no shake).
  fx.feel(calm ? { hitstop: 60 } : { shake: 0.55, hitstop: 80, zoom: 0.028 });
  fx.sound('heavy', { volume: 1 });
  fx.sound('explosion', { at: 0.02, pitch: 0.72, volume: 0.55 });
}

export default defineEffect({
  id: 'impact.ground-slam',
  title: 'Ground slam',
  category: 'impact',
  kind: 'rings',
  objects: [],
  use: 'A hammer, fist or heavy body smashes into the floor: play it at the point of impact.',
  find: {
    en: ['ground slam', 'slam', 'earth shatter', 'crater', 'floor cracks', 'heavy strike', 'smash', 'stomp', 'seismic impact'],
    zh: ['砸地', '重击地面', '震地', '裂地', '地面裂纹', '重落'],
  },
  events: ['attack.heavy', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  center: [0, 0.25],
  // At radius 3.4 and shock 2.0 the shock ring quad reaches 3.4 * 2.0 * 1.25 = 8.5 units.
  extentMax: 8.8,
  elemental: true,
  params: {
    radius: { default: 1.8, min: 0.9, max: 3.4, about: 'Reach of the floor cracks and shock ring in units; 1.8 suits a heavy slam.' },
    cracks: { default: 6, min: 4, max: 10, about: 'Number of jagged crack lines racing out across the floor; rounded to a whole number.' },
    crackWidth: { default: 1, min: 0.5, max: 2.0, about: 'Thickness of the glowing floor cracks: 0.5 hairlines, 2 wide fissures.' },
    debris: { default: 20, min: 0, max: 48, about: 'Number of rock chunks and gravel pieces thrown up to bounce on the floor; 0 for none.' },
    bounce: { default: 0.45, min: 0.1, max: 0.75, about: 'How high the rock chunks rebound on landing: 0.1 dull thud, 0.75 lively bounce.' },
    dust: { default: 16, min: 0, max: 36, about: 'How many puffs make the outward-rolling dust ring; 0 leaves a clean shock.' },
    shock: { default: 1.35, min: 0.7, max: 2.0, about: 'How far the thin shock ring races past the cracks, as a share of radius.' },
    sparks: { default: 14, min: 0, max: 32, about: 'Hot sparks thrown upward from the contact point on impact; 0 for none.' },
  },
  variants: {
    seismic: {
      about: 'A massive earth-shatter for a boss or titan: wide cracks, broad fissures, a storm of bouncing boulders and heavy shake.',
      params: { radius: 2.8, cracks: 9, crackWidth: 1.7, debris: 40, dust: 28, sparks: 22 }, shake: 1.6, pitch: 0.75,
    },
    magma: {
      about: 'A volcanic lava smash: blazing orange-red molten fissures, wide glowing cracks and a shower of hot sparks.',
      colors: ['#ff6a1a', '#8c1500', '#ffe04a'], glow: 1.4,
      params: { crackWidth: 1.8, sparks: 28, dust: 8 },
    },
    frost: {
      about: 'A glacial ice shatter: eight sharp cyan-blue hairline fractures with lively bouncing ice chunks and no dust cloud.',
      colors: ['#6be6ff', '#1c5ec4', '#eefcff'],
      params: { cracks: 8, crackWidth: 0.65, bounce: 0.7, debris: 28, dust: 0 },
      parts: { dustRing: { off: true } },
    },
    holy: {
      about: 'A radiant paladin hammer smash: golden cracks, a far-reaching shock ring and bright sparks with no flying rock debris.',
      colors: ['#ffd94a', '#c97b00', '#fff9d6'],
      params: { shock: 1.75, sparks: 26, debris: 0 },
      parts: { rocks: { off: true } },
    },
    light: {
      about: 'A brisk fist smash or heavy stomp: a compact crack star with fewer rocks, faster timing and lighter camera shake.',
      speed: 1.35, shake: 0.5,
      params: { radius: 1.1, cracks: 5, debris: 10, dust: 10, sparks: 8 },
    },
    clayFissure: {
      about: 'A small impact lights a thin branching fissure in dry clay that cools to a red-brown seam.',
      colors: ['#f47539', '#79321e', '#ffc174'], glow: 0.35, shake: 0.2,
      params: { radius: 2.65, cracks: 4, crackWidth: 0.5, debris: 4, bounce: 0.14, dust: 0, sparks: 0 },
      parts: { impact: { size: 0.24 }, shockRing: { off: true }, rocks: { size: 0.65, colors: ['#bb5b37', '#843722', '#db8654'] } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
