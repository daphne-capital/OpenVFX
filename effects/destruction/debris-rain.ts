import { clamp01, defineEffect, ease, fade, keys, Rng, TAU } from '../../core/index.ts';
import type { Fx, Particle, Pen, Role, SimIo } from '../../core/index.ts';

type Params = 'area' | 'height' | 'density' | 'chunkSize' | 'fallSpeed' | 'bounce' | 'dust' | 'haze';

/** Period in seconds: 2 s is a whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps). */
const PERIOD = 2;
/** Seconds after stop() for the last falling pieces to land, bounce once and let dust settle. */
const RELEASE = 0.9;
/** Flat themes shrink sim marks to zero before the core's linear release fade drops alpha into the ghost/checker band. */
const FLAT_SHUT = 0.135;
/** Base downward gravity in units per second squared at fallSpeed 1. */
const BASE_GRAVITY = 11.5;

interface DebrisPiece {
  kind: 'chunk' | 'splinter';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  rot: number;
  spin: number;
  bounces: number;
  restAge: number;
  restLife: number;
  age: number;
  maxAge: number;
  tint: number;
  seed: number;
  landed: boolean;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  spin: number;
  age: number;
  life: number;
  tint: number;
  seed: number;
}

interface SimState {
  rng: Rng;
  pieces: DebrisPiece[];
  puffs: DustPuff[];
  chunkOwed: number;
  splinterOwed: number;
  simTime: number;
}

/** Shared builder for full and reduced-motion versions (`calm` slows fall, tumble and bounce and drops camera shake). */
function buildDebris(fx: Fx<Params>, calm: boolean): void {
  const area = fx.p.area;
  const halfW = area * 0.5;
  const height = fx.p.height;
  const halfH = height * 0.5;
  const topY = halfH;
  const botY = -halfH;
  const density = fx.p.density * fx.intensity;
  const chunkScale = fx.p.chunkSize;
  const fall = fx.p.fallSpeed * (calm ? 0.62 : 1);
  const bounceParam = fx.p.bounce * (calm ? 0.4 : 1);
  const dustAmt = fx.p.dust;
  const hazeAmt = fx.p.haze;

  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  // Core multiplies sim mark sizes by look.chunk (1.7 toon, 1.5 pixel, 1.0 neon). Soft themes also feather edges
  // heavily, so give soft themes stronger visual weight on chunks, splinters and impact puffs to match toon/pixel punch.
  const simFit = soft ? 1.42 : 1.12 / Math.pow(fx.look.chunk, 0.58);
  const spriteFit = soft ? 1.2 : 1 / Math.sqrt(fx.look.chunk);
  const gBase = BASE_GRAVITY * fall * fall;

  // One shared deterministic seed so chunks, splinters and impact dustPuffs stay locked to the exact same impacts.
  const simSeed = fx.rand.int(0x7fffffff);
  const chunkRate = (1.7 + area * 0.44) * density * (calm ? 0.68 : 1);
  const splinterRate = (5.0 + area * 1.25) * density * (calm ? 0.62 : 1);
  const maxPieces = Math.min(180, Math.round((32 + area * 8) * Math.min(2.2, density)));
  const maxPuffs = Math.min(150, Math.round((28 + area * 6) * Math.min(2.2, density * Math.max(0.5, dustAmt))));

  const spawnPiece = (s: SimState, kind: 'chunk' | 'splinter', floorY: number, preDrop: number): void => {
    const rng = s.rng;
    const x = rng.range(-halfW * 0.92, halfW * 0.92);
    const spawnTop = Math.max(topY, floorY + 0.7);
    const y = spawnTop - preDrop * (spawnTop - floorY);
    const isChunk = kind === 'chunk';
    const baseSize = isChunk
      ? rng.range(0.19, 0.3) * chunkScale
      : rng.range(0.075, 0.135) * chunkScale;
    const aspect = isChunk
      ? rng.range(1.1, 1.5)
      : rng.next() < 0.65
        ? rng.range(1.75, 2.85)
        : rng.range(1.1, 1.45);
    const vy0 = isChunk
      ? -rng.range(0.8, 1.9) * fall
      : -rng.range(0.5, 1.6) * fall;
    // Approximate speed already gained for pre-seeded pieces so frame 0 reads naturally in motion.
    const dropDist = Math.max(0, spawnTop - y);
    const preVy = preDrop > 0 ? -Math.sqrt(vy0 * vy0 + 2 * gBase * dropDist) : vy0;
    const vx = rng.range(-0.65, 0.65) * (isChunk ? 0.6 : 1.15);
    const spinRate = (isChunk ? rng.range(2.2, 5.2) : rng.range(5.5, 11.5)) * rng.sign() * (calm ? 0.35 : 1);
    s.pieces.push({
      kind,
      x,
      y,
      vx,
      vy: preVy,
      size: baseSize,
      aspect,
      rot: rng.angle(),
      spin: spinRate,
      bounces: 0,
      restAge: 0,
      restLife: isChunk ? rng.range(0.32, 0.5) : rng.range(0.22, 0.38),
      age: preDrop > 0 ? 0.12 : 0,
      maxAge: rng.range(2.2, 3.0),
      tint: rng.next(),
      seed: rng.next(),
      landed: false,
    });
  };

  const spawnImpactDust = (s: SimState, x: number, floorY: number, scale: number, heavy: boolean, densityCap: number): void => {
    if (dustAmt <= 0.01) return;
    const rng = s.rng;
    const count = heavy
      ? Math.max(3, Math.round((3.4 + 2.2 * Math.min(1.6, dustAmt)) * densityCap))
      : Math.max(1, Math.round(1.5 * Math.min(1.4, dustAmt) * densityCap));
    const cap = Math.max(12, Math.round(maxPuffs * Math.max(0.25, densityCap)));
    for (let k = 0; k < count; k += 1) {
      if (s.puffs.length < cap) {
        const dir = k % 2 === 0 ? 1 : -1;
        const spread = heavy ? rng.range(0.45, 1.95) : rng.range(0.25, 0.95);
        const sz = (heavy ? rng.range(0.21, 0.36) : rng.range(0.11, 0.19)) * Math.sqrt(scale) * (0.65 + 0.42 * dustAmt);
        s.puffs.push({
          x: x + dir * rng.range(0.02, 0.16) * scale,
          y: floorY + rng.range(0.04, 0.14),
          vx: dir * spread * (calm ? 0.65 : 1),
          vy: rng.range(0.38, heavy ? 1.25 : 0.7) * (calm ? 0.65 : 1),
          size: sz,
          rot: rng.angle(),
          spin: rng.range(-1.8, 1.8),
          age: 0,
          life: heavy ? rng.range(0.46, 0.78) : rng.range(0.3, 0.48),
          tint: rng.next(),
          seed: rng.next(),
        });
      }
    }
  };

  // Seed initial mid-air falling pieces (and one fresh landing puff) right in init() so frame 0.01 s in smooth themes
  // is never empty and immediately shows chunks falling and raising dust.
  const init = (): SimState => {
    const s: SimState = {
      rng: new Rng(simSeed),
      pieces: [],
      puffs: [],
      chunkOwed: 0,
      splinterOwed: 0,
      simTime: 0,
    };
    const floor0 = fx.look.floor ? Math.max(botY, fx.look.floor.y) : botY;
    const initChunks = Math.max(2, Math.round((calm ? 2 : 3) * Math.min(1.5, density)));
    for (let i = 0; i < initChunks; i += 1) {
      const drop = i === 0 ? 0.84 : i === 1 ? 0.42 : s.rng.range(0.08, 0.68);
      spawnPiece(s, 'chunk', floor0, drop);
    }
    const initSplinters = Math.max(3, Math.round((calm ? 4 : 6) * Math.min(1.5, density)));
    for (let i = 0; i < initSplinters; i += 1) {
      spawnPiece(s, 'splinter', floor0, s.rng.range(0.08, 0.86));
    }
    if (dustAmt > 0.01) {
      spawnImpactDust(s, s.rng.range(-halfW * 0.55, halfW * 0.55), floor0, chunkScale, true, 0.85);
    }
    return s;
  };

  const step = (s: SimState, dt: number, _t: number, _rng: Rng, io: SimIo): void => {
    s.simTime += dt;
    const rng = s.rng;
    const floor = io.floor;
    const floorY = floor ? Math.max(botY, floor.y) : botY;
    const bounceK = floor ? clamp01(floor.bounce) : bounceParam;
    const friction = floor ? clamp01(floor.friction) : 0.32;
    const dScale = Math.max(0.15, io.density);
    const pieceCap = Math.max(10, Math.round(maxPieces * dScale));

    // Spawn scattered chunks and splinters while active; stop spawning cleanly once stop() is called.
    if (!io.stopped) {
      s.chunkOwed += chunkRate * dScale * dt;
      s.splinterOwed += splinterRate * dScale * dt;
      while (s.chunkOwed >= 1) {
        s.chunkOwed -= 1;
        if (s.pieces.length < pieceCap) spawnPiece(s, 'chunk', floorY, 0);
      }
      while (s.splinterOwed >= 1) {
        s.splinterOwed -= 1;
        if (s.pieces.length < pieceCap) spawnPiece(s, 'splinter', floorY, 0);
      }
    }

    const g = gBase * io.gravity;
    const sideLimit = halfW + 0.75;
    const ceilLimit = Math.max(topY, floorY + 0.7) + 0.65;

    for (let i = s.pieces.length - 1; i >= 0; i -= 1) {
      const p = s.pieces[i]!;
      p.age += dt;
      const isChunk = p.kind === 'chunk';

      // When stopped, gently hurry still-falling pieces so the last debris lands and settles within RELEASE.
      const stopBoost = io.stopped && !p.landed && io.gravity > 0 ? 1.55 : 1;
      if (!p.landed) {
        p.vy -= g * stopBoost * dt;
        p.vx += io.wind * dt;
        const airDrag = isChunk ? 0.65 : 1.05;
        p.vx *= Math.max(0, 1 - 0.18 * dt);
        p.vy *= Math.max(0, 1 - airDrag * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;

        // Floor impact: big chunks thud heavily, raise dust puffs and kick tiny chips; small pieces bounce!
        if (p.y <= floorY && io.gravity >= 0) {
          p.y = floorY;
          const hitSpeed = Math.abs(p.vy);
          if (isChunk) {
            if (p.bounces === 0 && hitSpeed > 1.2) {
              spawnImpactDust(s, p.x, floorY, chunkScale, true, dScale);
              const chips = calm ? 1 : 2;
              for (let c = 0; c < chips; c += 1) {
                if (s.pieces.length < pieceCap) {
                  const side = c === 0 ? -1 : 1;
                  s.pieces.push({
                    kind: 'splinter',
                    x: p.x + side * p.size * 0.45,
                    y: floorY + 0.04,
                    vx: side * rng.range(1.1, 2.5) + p.vx * 0.3,
                    vy: rng.range(1.7, 3.2) * (0.45 + 0.7 * bounceK),
                    size: rng.range(0.055, 0.095) * chunkScale,
                    aspect: rng.range(1.2, 1.8),
                    rot: rng.angle(),
                    spin: rng.range(6, 13) * side,
                    bounces: 1,
                    restAge: 0,
                    restLife: rng.range(0.18, 0.3),
                    age: 0,
                    maxAge: 1.2,
                    tint: rng.next(),
                    seed: rng.next(),
                    landed: false,
                  });
                }
              }
            }
            const chunkBounce = bounceK * 0.25;
            if (p.bounces === 0 && chunkBounce > 0.06 && hitSpeed > 2.2) {
              p.vy = hitSpeed * chunkBounce;
              p.vx = p.vx * (1 - friction) + rng.range(-0.65, 0.65);
              p.spin *= 0.5;
              p.bounces += 1;
            } else {
              p.vy = 0;
              p.vx *= 1 - friction;
              p.spin *= 0.2;
              p.landed = true;
            }
          } else {
            // Small splinters and stones bounce visibly across the floor!
            const maxBounces = bounceK > 0.55 ? 2 : 1;
            if (p.bounces === 0 && hitSpeed > 2.8 && rng.next() < 0.34) {
              spawnImpactDust(s, p.x, floorY, chunkScale * 0.65, false, dScale);
            }
            if (p.bounces < maxBounces && bounceK > 0.05 && hitSpeed > 1.35) {
              p.vy = Math.min(4.6, hitSpeed * bounceK * rng.range(0.85, 1.15));
              p.vx = p.vx * (1 - friction * 0.5) + rng.range(-1.7, 1.7) * (0.4 + bounceK);
              p.spin = rng.range(6, 14) * rng.sign() * (calm ? 0.4 : 1);
              p.bounces += 1;
            } else {
              p.vy = 0;
              p.vx *= 1 - friction;
              p.spin = 0;
              p.landed = true;
            }
          }
        }
      } else {
        p.restAge += dt;
        p.vx *= Math.max(0, 1 - (3.2 + 3 * friction) * dt);
        p.x += p.vx * dt;
        p.y = floorY;
      }

      const outOfBounds = Math.abs(p.x) > sideLimit || p.y > ceilLimit || p.y < floorY - 0.5;
      const done = (p.landed && p.restAge >= p.restLife) || p.age >= p.maxAge || outOfBounds;
      if (done) s.pieces.splice(i, 1);
    }

    for (let i = s.puffs.length - 1; i >= 0; i -= 1) {
      const f = s.puffs[i]!;
      f.age += dt;
      f.vx += io.wind * 0.45 * dt;
      f.vx *= Math.max(0, 1 - 2.5 * dt);
      f.vy *= Math.max(0, 1 - 3.0 * dt);
      // Gentle settling pull on dust puffs under normal gravity.
      f.vy -= 0.65 * io.gravity * dt;
      f.x += f.vx * dt;
      f.y = Math.max(floorY + 0.02, f.y + f.vy * dt);
      f.rot += f.spin * dt;
      if (f.age >= f.life || Math.abs(f.x) > sideLimit + 0.3) s.puffs.splice(i, 1);
    }
  };

  /** Flat themes shrink sim marks smoothly to 0 before the core's release fade turns them into ghosts/checkers. */
  const simFlatScale = (io: SimIo): number => {
    if (!flat || !io.stopped) return 1;
    return clamp01(1 - io.sinceStop / FLAT_SHUT);
  };

  // ---- Part 1: chunks (rare heavy tumbling rock/masonry blocks with layered angular facets)
  const drawChunks = (s: SimState, pen: Pen, t: number, io: SimIo): void => {
    const shut = simFlatScale(io);
    if (shut <= 0.001) return;
    const sub = Math.max(0, Math.min(1 / 60, t - s.simTime));
    const floorY = io.floor ? Math.max(botY, io.floor.y) : botY;
    for (let i = 0; i < s.pieces.length; i += 1) {
      const p = s.pieces[i]!;
      if (p.kind === 'chunk') {
        const enter = clamp01((p.age + sub) / 0.08);
        const restFade = p.landed ? clamp01(1 - (p.restAge + sub) / p.restLife) : 1;
        const sizeFade = flat ? Math.sqrt(restFade) * shut : (0.58 + 0.42 * restFade);
        const alpha = flat ? 1 : enter * restFade;
        const px = p.x + p.vx * sub;
        const drawY = Math.max(floorY, p.landed ? floorY : p.y + p.vy * sub);
        const rot = p.rot + p.spin * sub;
        const sz = p.size * simFit * (0.5 + 0.5 * enter) * sizeFade;
        if (sz > 0.01 && alpha > 0.01) {
          const primaryMain = p.tint < 0.56;
          const bodyRole: Role = primaryMain ? 'primary' : 'secondary';
          const facetRole: Role = primaryMain ? 'secondary' : 'primary';
          const glintRole: Role = p.tint < 0.52 ? 'core' : 'accent';
          const gMain = flat ? 0 : 0.58;
          const gFacet = flat ? 0 : 0.42;
          const gGlint = flat ? 0 : 0.92;
          // Main angular rock body
          pen.mark({
            x: px, y: drawY, size: sz, aspect: p.aspect, rot,
            sprite: 'shard', color: bodyRole, alpha, glow: gMain, rand: p.seed,
          });
          // Interlocking rotated facet for irregular jagged rubble silhouette
          const off = sz * 0.2;
          const ang = rot + 1.15;
          pen.mark({
            x: px + Math.cos(ang) * off, y: Math.max(floorY, drawY + Math.sin(ang) * off),
            size: sz * 0.76, aspect: 1.18, rot: rot + 0.85,
            sprite: 'shard', color: facetRole, alpha, glow: gFacet, rand: p.seed,
          });
          // Tumbling catchlight edge facet so chunks pop crisply on dark, mid and light backdrops
          if (!pixel || sz > 0.09) {
            const gAng = rot - 0.65;
            pen.mark({
              x: px + Math.cos(gAng) * sz * 0.2, y: Math.max(floorY, drawY + Math.sin(gAng) * sz * 0.2),
              size: sz * (soft ? 0.46 : 0.36), aspect: 1.35, rot: rot + 0.3,
              sprite: 'shard', color: glintRole, alpha: flat ? 1 : alpha * 0.95, glow: gGlint, rand: p.seed,
            });
          }
        }
      }
    }
  };

  // ---- Part 2: splinters (medium/small angular shards & bouncing stones)
  const drawSplinters = (s: SimState, pen: Pen, t: number, io: SimIo): void => {
    const shut = simFlatScale(io);
    if (shut <= 0.001) return;
    const sub = Math.max(0, Math.min(1 / 60, t - s.simTime));
    const floorY = io.floor ? Math.max(botY, io.floor.y) : botY;
    for (let i = 0; i < s.pieces.length; i += 1) {
      const p = s.pieces[i]!;
      if (p.kind === 'splinter') {
        const enter = clamp01((p.age + sub) / 0.06);
        const restFade = p.landed ? clamp01(1 - (p.restAge + sub) / p.restLife) : 1;
        const sizeFade = flat ? Math.sqrt(restFade) * shut : (0.55 + 0.45 * restFade);
        const alpha = flat ? 1 : enter * restFade;
        const px = p.x + p.vx * sub;
        const drawY = Math.max(floorY, p.landed ? floorY : p.y + p.vy * sub);
        const rot = p.rot + p.spin * sub;
        const sz = p.size * simFit * (0.52 + 0.48 * enter) * sizeFade;
        if (sz > 0.008 && alpha > 0.01) {
          // Strong share of 'accent' so 3-colour combinations paint bouncing splinters vividly in every theme.
          const role: Role = p.tint < 0.56 ? 'accent' : p.tint < 0.85 ? 'primary' : 'core';
          const gVal = flat ? 0 : (role === 'core' ? 0.92 : 0.72);
          pen.mark({
            x: px, y: drawY, size: sz, aspect: pixel && p.aspect < 1.35 ? 1 : p.aspect, rot,
            sprite: 'shard', color: role, alpha, glow: gVal, rand: p.seed,
          });
        }
      }
    }
  };

  // ---- Part 3: dustPuffs (ground dust clouds raised right where big chunks land)
  const drawDustPuffs = (s: SimState, pen: Pen, t: number, io: SimIo): void => {
    const shut = simFlatScale(io);
    if (shut <= 0.001) return;
    const sub = Math.max(0, Math.min(1 / 60, t - s.simTime));
    const floorY = io.floor ? Math.max(botY, io.floor.y) : botY;
    for (let i = 0; i < s.puffs.length; i += 1) {
      const f = s.puffs[i]!;
      const u = clamp01((f.age + sub) / f.life);
      const swell = flat
        ? (u < 0.2 ? 0.35 + 0.65 * ease.out(u / 0.2) : 1 - ease.in((u - 0.2) / 0.8)) * shut
        : 0.55 + 1.05 * ease.outCubic(u);
      const alpha = flat ? 1 : (0.72 * (u < 0.12 ? u / 0.12 : Math.pow((1 - u) / 0.88, 1.15)));
      const sz = f.size * (soft ? 1.38 : simFit) * swell;
      const fxPos = f.x + f.vx * sub;
      const drawY = Math.max(floorY, f.y + f.vy * sub);
      const rot = f.rot + f.spin * sub;
      if (sz > 0.012 && alpha > 0.01) {
        const role: Role = f.tint < 0.58 ? 'secondary' : f.tint < 0.84 ? 'primary' : 'accent';
        if (soft) {
          pen.mark({
            x: fxPos, y: drawY, size: sz * 1.15, aspect: 1.5, rot: rot * 0.3,
            sprite: 'disc', color: role, alpha: alpha * 0.48, glow: 0.22, rand: f.seed,
          });
        }
        pen.mark({
          x: fxPos, y: drawY, size: sz, aspect: 1.28, rot,
          sprite: 'puff', color: role, alpha, glow: flat ? 0 : 0.34, rand: f.seed,
        });
      }
    }
  };

  fx.sim<SimState>({ name: 'chunks', init, step, draw: drawChunks });
  fx.sim<SimState>({ name: 'splinters', init, step, draw: drawSplinters });
  fx.sim<SimState>({ name: 'dustPuffs', init, step, draw: drawDustPuffs });

  // ---- Flat-theme stop finishers (when: 'stop' starts at 0 so there is no gap as sim marks shrink, with 0 ghosts/checkers)
  if (flat) {
    const flatDropG = gBase * 0.65;
    const stopFinishSize = keys([0, 0.9], [0.68, 0.92], [1, 0]);
    fx.sprites({
      name: 'chunks', when: 'stop', at: 0, sprite: 'shard',
      count: Math.max(4, Math.round(4.5 * Math.min(1.8, density))), emit: 0.18, life: [0.34, 0.52],
      from: { shape: 'box', w: area * 0.84, h: height * 0.44, at: [0, -height * 0.08] },
      dir: -Math.PI / 2, spread: 0.35, speed: [0.6 * fall, 1.5 * fall], gravity: flatDropG, drag: 0.25,
      size: [0.18 * chunkScale * spriteFit, 0.26 * chunkScale * spriteFit], sizeOver: stopFinishSize,
      aspect: [1.05, 1.38], rot: [0, TAU], spin: [-5, 5],
      color: ['primary', 'secondary'], alpha: 1, glow: 0,
      each: (p: Particle) => {
        if (p.y < botY) { p.size = 0; p.alpha = 0; }
      },
    });
    fx.sprites({
      name: 'splinters', when: 'stop', at: 0, sprite: 'shard',
      count: Math.max(4, Math.round(6 * Math.min(1.8, density))), emit: 0.18, life: [0.3, 0.5],
      from: { shape: 'box', w: area * 0.85, h: height * 0.42, at: [0, -height * 0.12] },
      dir: -Math.PI / 2, spread: 0.45, speed: [0.5 * fall, 1.6 * fall], gravity: flatDropG, drag: 0.25,
      size: [0.068 * chunkScale * spriteFit, 0.11 * chunkScale * spriteFit], sizeOver: stopFinishSize,
      aspect: pixel ? 1 : [1.6, 2.5], rot: [0, TAU], spin: [-9, 9],
      color: ['accent', 'primary'], alpha: 1, glow: 0,
      each: (p: Particle) => {
        if (p.y < botY) { p.size = 0; p.alpha = 0; }
      },
    });
    if (dustAmt > 0.01) {
      fx.sprites({
        name: 'dustPuffs', when: 'stop', at: 0.06, sprite: 'puff',
        count: Math.max(4, Math.round(6 * Math.min(1.8, density * dustAmt))), emit: 0.26, life: [0.32, 0.48],
        from: { shape: 'box', w: area * 0.82, h: 0.22, at: [0, botY + 0.16] },
        dir: Math.PI / 2, spread: 1.9, speed: [0.4, 1.35], gravity: 0.4, drag: 2.8,
        size: [0.17 * spriteFit * (0.65 + 0.35 * dustAmt), 0.28 * spriteFit * (0.65 + 0.35 * dustAmt)],
        sizeOver: keys([0, 0.38], [0.22, 1], [0.74, 0.65], [1, 0]),
        rot: [0, TAU], spin: [-2, 2],
        color: ['secondary', 'primary'], alpha: 1, glow: 0,
      });
    }
  }

  // ---- Part 4: grit (fine tumbling pebbles and grit raining across the whole area under real gravity)
  // Max life 1 s divides PERIOD (2 s) cleanly. Sparser in pixel art so chunks and impact puffs stay the clear focus.
  const gritRate = Math.min(120, (pixel ? 7 + area * 1.6 : 11 + area * 2.8) * density * (calm ? 0.55 : 1));
  const gritGravity = (5.5 + height * 1.15) * fall;
  const clipArea = (softBand: number) => (p: Particle): void => {
    const outX = Math.abs(p.x) > halfW + 0.55;
    const outY = p.y < botY - 0.08 || p.y > topY + 0.55;
    if (outX || outY) {
      p.size = 0;
      p.alpha = 0;
    } else if (flat) {
      const botShrink = clamp01((p.y - botY) / 0.32);
      const topShrink = clamp01((topY + 0.4 - p.y) / 0.35);
      p.size *= Math.min(botShrink, topShrink);
    } else {
      const botFade = clamp01((p.y - botY) / softBand);
      const topFade = clamp01((topY + 0.4 - p.y) / softBand);
      p.alpha *= Math.min(botFade, topFade);
    }
  };
  fx.sprites({
    name: 'grit', sprite: 'mote', rate: gritRate, life: [0.55, 1],
    from: { shape: 'box', w: area * 0.94, h: height * 0.44, at: [0, topY - height * 0.16] },
    dir: -Math.PI / 2, spread: 0.4, speed: [0.6 * fall, 1.8 * fall], gravity: gritGravity, drag: 0.55,
    size: [0.048 * spriteFit * (0.78 + 0.22 * chunkScale), 0.082 * spriteFit * (0.78 + 0.22 * chunkScale)],
    sizeOver: flat ? keys([0, 0.4], [0.14, 1], [0.82, 0.9], [1, 0]) : keys([0, 0.35], [0.15, 1], [0.85, 0.85], [1, 0.2]),
    aspect: pixel ? 1 : [1.0, 1.5], rot: [0, TAU], spin: calm ? [-2.5, 2.5] : [-8, 8],
    color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : 0.92,
    alphaOver: flat ? undefined : fade(0.08, 0.2),
    glow: flat ? 0 : 0.72,
    each: clipArea(0.45),
    close: flat ? { size: keys([0, 1], [0.32, 0]) } : { alpha: keys([0, 1], [0.55, 0.7], [1, 0]) },
  });

  // ---- Part 5: haze (fine atmospheric dust haze sifting slowly down across the area)
  // Max life 2 s divides PERIOD (2 s) cleanly.
  if (hazeAmt > 0.01) {
    const hazeRate = Math.min(64, (pixel ? 4 + area * 0.85 : 6 + area * 1.25) * Math.min(2, density) * hazeAmt * (calm ? 0.7 : 1));
    const hazeG = (0.75 + height * 0.16) * (0.65 + 0.35 * fall);
    if (soft) {
      // Soft themes: silky, low-contrast atmospheric dust wisps (soft blurred discs so they read as a smooth dust veil
      // instead of 5-spoke smoke stars) paired with crisp sifting fine dust motes catching light.
      fx.sprites({
        name: 'haze', sprite: 'disc', rate: hazeRate * 0.48, life: [1.3, PERIOD],
        from: { shape: 'box', w: area * 0.88, h: height * 0.62, at: [0, height * 0.08] },
        dir: -Math.PI / 2, spread: 0.55, speed: [0.25 * fall, 0.7 * fall], gravity: hazeG, drag: 1.25,
        wobble: { amp: 0.22, freq: 0.85 },
        size: [0.52 * (0.74 + 0.26 * hazeAmt), 0.88 * (0.74 + 0.26 * hazeAmt)],
        aspect: 1.75,
        sizeOver: keys([0, 0.7], [0.5, 1.05], [1, 1.2]),
        rot: [-0.25, 0.25], spin: [-0.25, 0.25],
        color: ['secondary', 'primary'], alpha: 0.14, alphaOver: fade(0.25, 0.38), glow: 0.08,
        each: clipArea(0.85),
        close: { alpha: keys([0, 1], [0.45, 0.65], [1, 0]) },
      });
      fx.sprites({
        name: 'haze', sprite: 'mote', rate: hazeRate * 0.75, life: [1.1, PERIOD],
        from: { shape: 'box', w: area * 0.94, h: height * 0.65, at: [0, height * 0.12] },
        dir: -Math.PI / 2, spread: 0.65, speed: [0.2 * fall, 0.65 * fall], gravity: hazeG * 0.9, drag: 1.35,
        wobble: { amp: 0.18, freq: 1.2 },
        size: [0.068, 0.115], sizeOver: keys([0, 0.3], [0.25, 1], [0.8, 0.85], [1, 0.25]),
        color: ['accent', 'secondary'], alpha: 0.72, alphaOver: fade(0.18, 0.28), glow: 0.52,
        each: clipArea(0.55),
        close: { alpha: keys([0, 1], [0.5, 0.65], [1, 0]) },
      });
    } else {
      // Flat themes: crisp solid sifting dust specks (and small cartoon wisps in toon; pixel keeps puff exclusively for
      // ground impacts so the mid-air haze stays clean and airy).
      if (!pixel) {
        fx.sprites({
          name: 'haze', sprite: 'puff', rate: hazeRate * 0.32, life: [1.2, PERIOD],
          from: { shape: 'box', w: area * 0.88, h: height * 0.56, at: [0, height * 0.12] },
          dir: -Math.PI / 2, spread: 0.5, speed: [0.25 * fall, 0.7 * fall], gravity: hazeG, drag: 1.2,
          wobble: { amp: 0.16, freq: 0.9 },
          size: [0.095 * spriteFit * (0.75 + 0.25 * hazeAmt), 0.145 * spriteFit * (0.75 + 0.25 * hazeAmt)],
          sizeOver: keys([0, 0.25], [0.22, 1], [0.72, 0.85], [1, 0]),
          rot: [0, TAU], spin: [-0.8, 0.8],
          color: ['secondary', 'primary'], alpha: 1, glow: 0,
          each: clipArea(0.4),
          close: { size: keys([0, 1], [0.35, 0]) },
        });
      }
      fx.sprites({
        name: 'haze', sprite: 'mote', rate: hazeRate * (pixel ? 0.62 : 0.55), life: [1.1, PERIOD],
        from: { shape: 'box', w: area * 0.92, h: height * 0.62, at: [0, height * 0.1] },
        dir: -Math.PI / 2, spread: 0.6, speed: [0.2 * fall, 0.65 * fall], gravity: hazeG * 0.95, drag: 1.3,
        wobble: { amp: 0.15, freq: 1.1 },
        size: [0.04 * spriteFit, 0.065 * spriteFit],
        sizeOver: keys([0, 0.3], [0.2, 1], [0.76, 0.85], [1, 0]),
        color: ['secondary', 'accent'], alpha: 1, glow: 0,
        each: clipArea(0.35),
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    }
  }

  // ---- Light tremor shake throughout and audio (continuous low rumble + heavy rubble thuds + settling thud on stop)
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.14 });
    fx.feel({ at: 0.68, shake: 0.1 });
    fx.feel({ at: 1.36, shake: 0.12 });
    fx.feel({ when: 'stop', at: 0.16, shake: 0.07 });
  }
  fx.sound('rain', { loop: true, pitch: 0.56, volume: Math.min(1, 0.38 + 0.22 * fx.p.density) });
  fx.sound('heavy', { at: 0.12, pitch: 0.72, volume: Math.min(1, 0.36 + 0.16 * chunkScale) });
  fx.sound('hit', { at: 0.82, pitch: 0.64, volume: 0.34 });
  fx.sound('heavy', { when: 'stop', at: 0.2, pitch: 0.62, volume: 0.36 });
}

export default defineEffect({
  id: 'destruction.debris-rain',
  title: 'Falling debris',
  category: 'destruction',
  kind: 'debris', objects: [],
  use: 'Debris falls from above during a cave tremor, crumbling ceiling or the aftermath of a blast; place it centred on the area and stop it when the tremor ends.',
  find: {
    en: ['falling debris', 'debris rain', 'rubble', 'ceiling collapse', 'cave tremor', 'earthquake debris', 'falling rocks', 'splinters', 'wreckage'],
    zh: ['落石碎屑', '碎石雨', '天花板碎屑', '地震落石', '塌方碎块', '碎屑飘落'],
  },
  events: ['world.quake'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.12,
  extent: 3.8,
  extentMax: 7.0,
  elemental: true,
  params: {
    area: { default: 6, min: 2.5, max: 11, about: 'Width of the falling debris zone in units; 6 covers a small room, 11 spans a wide hall.' },
    height: { default: 5, min: 3, max: 8, about: 'Vertical drop span from ceiling to floor in units.' },
    density: { default: 1, min: 0.3, max: 2.4, about: 'How heavily debris rains down: 0.3 is a sparse trickle, 1 steady rubble, 2.4 a dense shower.' },
    chunkSize: { default: 1, min: 0.55, max: 1.75, about: 'Size of the falling rock chunks and splinters: 0.55 small pebbles, 1.75 heavy masonry blocks.' },
    fallSpeed: { default: 1, min: 0.55, max: 1.8, about: 'How fast chunks and grit drop under gravity: 0.55 drifts slowly, 1.8 slams down hard.' },
    bounce: { default: 0.45, min: 0, max: 0.8, about: 'How high small pieces rebound off the floor: 0 lands dead, 0.8 skips and scatters briskly.' },
    dust: { default: 1, min: 0, max: 2.2, about: 'Size and density of dust puffs raised where big chunks land; 0 for none.' },
    haze: { default: 1, min: 0, max: 2.2, about: 'Thickness of the fine dust haze sifting down through the air; 0 for none.' },
  },
  variants: {
    tremor: {
      about: 'A light cave tremor: sparse small pebbles, gentle grit and thin drifting dust over a narrow area.',
      params: { area: 4, density: 0.68, chunkSize: 0.88, dust: 0.7, haze: 0.6 },
      shake: 0.4,
    },
    caveIn: {
      about: 'A violent cave-in: wide dense shower of heavy rock blocks raising thick billowing dust clouds.',
      params: { area: 9.5, density: 2, chunkSize: 1.5, dust: 1.8, haze: 1.6 },
      shake: 1.7,
      volume: 1.3,
    },
    emberAsh: {
      about: 'Burning ruins after a blast: glowing orange-gold embers, charred rubble and warm smoldering ash drifting down.',
      colors: ['#ff6a1a', '#7c2b14', '#ffd84d'],
      glow: 1.4,
      params: { fallSpeed: 0.75, haze: 1.6, bounce: 0.55 },
    },
    icicles: {
      about: 'Falling ice shards and frost dust: crisp cyan-white splinters skipping briskly off the floor.',
      colors: ['#5ed8ff', '#2768d4', '#d8f6ff'],
      params: { chunkSize: 0.85, bounce: 0.75, dust: 0.7, fallSpeed: 1.35 },
    },
    shrapnel: {
      about: 'Falling metal wreckage after a blast: fast jagged steel shards bouncing hard with bright sparks and no dust haze.',
      colors: ['#7e9bb8', '#3c4d66', '#ffaa33'],
      params: { fallSpeed: 1.45, bounce: 0.78, dust: 0.5 },
      parts: { haze: { off: true } },
    },
  },
  build(fx) {
    buildDebris(fx, false);
  },
  reduced(fx) {
    buildDebris(fx, true);
  },
});
