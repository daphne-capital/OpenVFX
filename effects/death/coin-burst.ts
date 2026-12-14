import { bump, defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, SimIo } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'coins' | 'gems' | 'spread' | 'height' | 'bounce' | 'lootSize' | 'puff' | 'glints';

const DURATION = 1.5;
/** Downward acceleration of falling coins and gems, in units per second squared (scaled by io.gravity). */
const GRAV = 28;
/** Built-in floor line when the game provides no Styling.floor, below the enemy's pop centre. */
const DEFAULT_FLOOR = -0.82;
/** Vertical origin of the enemy defeat pop where coins and gems erupt from. */
const POP_Y = 0.08;
/** Horizontal speed kept after a bounce when no Styling.floor friction is given. */
const DEFAULT_KEEP_X = 0.74;

interface LootPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Subtle per-piece perspective depth offset on the built-in floor band so loot scatters naturally, never in one stiff line. */
  floorOffset: number;
  spin: number;
  spinSpeed: number;
  tilt: number;
  size: number;
  bounces: number;
  settled: boolean;
  glintAt: number;
  endAt: number;
  r: number;
}

interface LootState {
  rng: Rng;
  items: LootPiece[];
  spawned: boolean;
}

/**
 * Build both the normal and reduced-motion versions from one blueprint.
 * `calm` softens the opening pop, lowers the fountain arc and slows the coin tumble while keeping the loot readable.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const spread = fx.p.spread;
  const height = fx.p.height * (calm ? 0.62 : 1);
  const bounceDef = fx.p.bounce * (calm ? 0.52 : 1);
  const lootSize = fx.p.lootSize;

  // ---- Beat 1: the enemy pops (0.00 s to 0.38 s)
  // A punchy starburst flash where the enemy vanishes. On flat themes it stays solid and collapses cleanly by size.
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', pos: [0, POP_Y], dur: 0.17, rot: fx.rand.angle(),
      size: flat
        ? keys([0, 0.42 * k], [0.22, 1.15 * k], [0.68, 0.76 * k], [1, 0])
        : ramp(0.45 * k, 1.28 * k, ease.outExpo),
      color: 'primary', color2: 'core', alpha: flat ? 1 : fall(0.25, ease.out), glow: flat ? 0 : 0.9,
      p: { spikes: 9, sharp: 1.75, inner: ramp(0.44, 0.14), jitter: 0.42 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'flash', pos: [0, POP_Y], dur: 0.22, size: ramp(0.75 * k, 1.6 * k, ease.outCubic),
        color: 'primary', color2: 'core', alpha: ramp(0.85, 0, ease.out), glow: 1, p: { power: 1.65 },
      });
    }
  } else {
    fx.shape(burst, {
      name: 'flash', pos: [0, POP_Y], dur: 0.24, rot: fx.rand.angle(),
      size: flat
        ? keys([0, 0.3 * k], [0.3, 0.78 * k], [0.75, 0.48 * k], [1, 0])
        : ramp(0.35 * k, 0.85 * k, ease.outCubic),
      color: 'primary', color2: 'core', alpha: flat ? 1 : keys([0, 0], [0.25, 0.72], [1, 0]), glow: flat ? 0 : 0.55,
      p: { spikes: 6, sharp: 1.3, inner: 0.46, jitter: 0.2 },
    });
  }

  // Expanding defeat shock-ring in secondary + primary so the defeat pop reads distinctly from the gold loot.
  const ringReach = (1.15 + 0.2 * spread) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', pos: [0, POP_Y], dur: calm ? 0.34 : 0.3, size: ringReach,
      color: 'secondary', color2: 'primary', glow: 0,
      p: { radius: ramp(0.14, 0.92, ease.outCubic), width: ramp(0.24, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', pos: [0, POP_Y], dur: calm ? 0.38 : 0.34, size: ringReach,
      color: 'secondary', color2: 'primary', alpha: fall(0.32, ease.out), glow: 1,
      p: { radius: ramp(0.14, 0.94, ease.outCubic), width: ramp(0.24, 0.04, ease.out) },
    });
  }

  // Quick defeat puff cloud: bursts out around the pop and clears out by 0.42 s as the loot fountain crests.
  // Buoyant negative gravity responds cleanly to Styling.gravity and Styling.wind.
  const puffCount = Math.round(fx.p.puff * n);
  if (puffCount > 0) {
    const puffScale = 1 / Math.sqrt(chunk);
    fx.sprites({
      name: 'puff', sprite: 'puff', at: 0.01, count: puffCount, emit: 0.04, life: [0.26, 0.42],
      from: { shape: 'ring', r: 0.3 * k, at: [0, POP_Y] }, speed: calm ? [1.6, 2.8] : [2.8, 4.6], drag: 4.8,
      gravity: -2.0, size: [0.28 * puffScale * k, 0.46 * puffScale * k],
      sizeOver: flat ? keys([0, 0.45], [0.22, 1.08], [0.68, 0.82], [1, 0]) : keys([0, 0.4], [0.22, 1.12], [1, 0.55]),
      alphaOver: flat ? undefined : fade(0.08, 0.45),
      rot: [0, TAU], spin: [-1.4, 1.4], color: ['primary', 'secondary', 'secondary'], glow: flat ? 0 : 0.55,
    });
  }

  // ---- Beat 2: coins and gems erupt in a fountain, tumble, bounce once on the floor line, glint and vanish.
  // Two independent sims (`coins` and `gems`) so games can recolour, resize, swap sprites or switch off either part.
  const makeLootSim = (
    name: 'coins' | 'gems',
    baseCount: number,
    isGem: boolean,
    simSeed: number,
  ): void => {
    const init = (): LootState => ({ rng: new Rng(simSeed), items: [], spawned: false });

    const step = (s: LootState, dt: number, io: SimIo): void => {
      const floor = io.floor;
      const bounce = floor ? floor.bounce : bounceDef;
      const keepX = floor ? Math.max(0.1, 1 - floor.friction) : DEFAULT_KEEP_X;

      if (!s.spawned) {
        s.spawned = true;
        const count = baseCount <= 0 ? 0 : Math.max(1, Math.round(baseCount * io.intensity * io.density));
        for (let i = 0; i < count; i += 1) {
          // Evenly stratified horizontal slots spanning the full [-spread, +spread] width, offset between coins and gems
          // so jewels tuck cleanly into the gaps between coins instead of piling on top of them.
          const edgeSpan = count === 1 ? s.rng.range(-0.45, 0.45) : (i / (count - 1)) * 2 - 1;
          const phaseOffset = isGem ? 0.14 * (i % 2 === 0 ? 1 : -1) : 0;
          const jitter = s.rng.range(-0.14, 0.14) / Math.max(1, count * 0.45);
          const lane = Math.max(-1, Math.min(1, edgeSpan * (isGem ? 0.86 : 0.96) + phaseOffset + jitter));
          const nudged = Math.abs(lane) < 0.08 ? (lane < 0 ? -0.14 : 0.14) : lane;
          const targetX = nudged * spread * s.rng.range(0.92, 1.04);
          const x0 = nudged * 0.24 + s.rng.range(-0.08, 0.08);
          const floorOffset = (((i + (isGem ? 1 : 0)) % 3) - 1) * 0.15 + s.rng.range(-0.04, 0.04);
          const pieceFloorY = floor ? floor.y : DEFAULT_FLOOR + floorOffset;
          let y0 = POP_Y + s.rng.range(-0.05, 0.16);
          if (floor && y0 < floor.y + 0.06) y0 = floor.y + 0.06;

          // Tall central fountain arcs with wide sweeping outer arcs.
          const centerBoost = 1.08 - 0.16 * Math.abs(lane);
          const vy = s.rng.range(isGem ? 6.5 : 6.1, isGem ? 8.2 : 7.9) * height * centerBoost;

          // Solve horizontal launch speed so pieces truly land across [-spread, +spread] accounting for air drag & bounce.
          const fallH = Math.max(0.05, y0 - pieceFloorY);
          const vLand = Math.sqrt(vy * vy + 2 * GRAV * fallH);
          const t1 = ((vy + vLand) / GRAV) * 0.93;
          const t2 = ((2 * vLand * bounceDef) / GRAV) * 0.9;
          const tEff = Math.max(0.38, t1 * 0.86 + t2 * DEFAULT_KEEP_X * 0.78);
          const vx = (targetX - x0) / tEff;

          // Stagger resting glints sequentially across the floor so they twinkle in a lively wave rather than one clump.
          const settleEst = Math.min(1.02, t1 + t2 + 0.03);
          const waveSlot = count > 1 ? (i / (count - 1)) * 0.18 : 0.05;
          const glintAt = Math.min(1.18, settleEst + waveSlot + s.rng.range(0.01, 0.05));
          // Finish cleanly before 1.36 s so toon (15 fps) and pixel (12 fps) show an empty final frame with no stray dots.
          const endAt = Math.min(1.34, Math.max(1.16, glintAt + s.rng.range(0.14, 0.18)));

          s.items.push({
            x: x0,
            y: y0,
            vx,
            vy,
            floorOffset,
            spin: s.rng.range(0, TAU),
            spinSpeed: s.rng.sign() * s.rng.range(isGem ? 6.5 : 12, isGem ? 11.5 : 18) * (calm ? 0.4 : 1),
            tilt: s.rng.range(-0.24, 0.24),
            size: (isGem ? s.rng.range(0.185, 0.225) : s.rng.range(0.195, 0.235)) * lootSize,
            bounces: 0,
            settled: false,
            glintAt,
            endAt,
            r: s.rng.next(),
          });
        }
      }

      const grav = GRAV * io.gravity;
      for (const p of s.items) {
        const pieceFloorY = floor ? floor.y : DEFAULT_FLOOR + p.floorOffset;
        if (p.settled) {
          p.vx += io.wind * 0.12 * dt;
          p.vx *= Math.max(0, 1 - 8.5 * dt);
          p.x += p.vx * dt;
          if (floor && p.y < floor.y) p.y = floor.y;
          // Ease upright on the floor so each coin face or gem catches its resting glint.
          p.spin += (0 - Math.sin(p.spin)) * Math.min(1, 10 * dt);
          p.tilt *= Math.max(0, 1 - 6 * dt);
        } else {
          p.vx += io.wind * dt;
          p.vy -= grav * dt;
          const airDrag = io.gravity <= 0.05 ? 1.5 : 0.22;
          p.vx *= Math.max(0, 1 - airDrag * dt);
          p.vy *= Math.max(0, 1 - airDrag * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.spin += p.spinSpeed * dt;

          // Enforce game floor whenever provided, or the built-in floor band when falling under positive gravity.
          const activeFloor = floor !== null || io.gravity > 0.05;
          if (activeFloor && p.y <= pieceFloorY) {
            p.y = pieceFloorY;
            if (p.vy < 0) {
              if (floor !== null) {
                const nextVy = -p.vy * bounce;
                p.vx *= keepX;
                if (nextVy > 0.55 && p.bounces < 3) {
                  p.vy = nextVy;
                  p.bounces += 1;
                  p.spinSpeed *= 0.65;
                } else {
                  p.vy = 0;
                  p.settled = true;
                }
              } else if (p.bounces < 1 && bounce > 0.05) {
                // Each coin and gem hops cleanly once on the floor line, then settles.
                p.vy = -p.vy * bounce;
                p.vx *= keepX;
                p.bounces = 1;
                p.spinSpeed *= 0.55;
              } else {
                p.vy = 0;
                p.vx *= 0.28;
                p.settled = true;
              }
            }
          }
        }
      }
    };

    const draw = (s: LootState, pen: Pen, t: number, _io: SimIo): void => {
      // Flat themes enlarge small marks by `chunk`; counter-scale partially so neon, toon and pixel read at matching weight.
      const sizeFit = pix ? 1 / Math.pow(chunk, 0.62) : flat ? 1 / Math.pow(chunk, 0.72) : 1;
      for (const p of s.items) {
        if (t < p.endAt) {
          const born = Math.min(1, t / 0.045);
          const rem = p.endAt - t;
          const leaveWindow = flat ? 0.14 : 0.22;
          const leave = rem < leaveWindow ? Math.max(0, rem / leaveWindow) : 1;
          const scale = born * (flat ? ease.out(leave) : 0.35 + 0.65 * ease.out(leave));
          if (scale > 0.12) {
            const alpha = flat ? 1 : ease.out(leave);
            const r = p.size * sizeFit * scale;
            // Sit the bottom edge of each piece right on its floor line.
            const drawY = p.y + r * 0.92;

            // Crisp star glint right after settling on the floor (shorter & tighter in pixel so adjacent crosses never merge).
            const glintHalf = pix ? 0.095 : 0.13;
            const glintDist = Math.abs(t - p.glintAt);
            const restingGlint = glintDist < glintHalf ? 1 - glintDist / glintHalf : 0;

            if (!isGem) {
              // Tumbling coin: cos(spin) foreshortens its horizontal width while keeping height 2*r.
              const spinVal = Math.cos(p.spin);
              const spinCos = p.settled ? 0.94 : Math.max(0.26, Math.abs(spinVal));
              const rot = Math.PI / 2 + p.tilt;
              const rimShift = (p.settled ? 0.04 : 0.08 * (1.15 - spinCos)) * r * 3.0 * (spinVal >= 0 ? 1 : -1);

              if (soft) {
                pen.mark({
                  x: p.x, y: drawY, size: r * 1.65, sprite: 'glow', color: 'gold', alpha: 0.28 * alpha, rand: p.r,
                });
              }
              // 3D metallic coin rim / edge in secondary: shows as a beveled coin edge as it tumbles and carries the 2nd colour.
              pen.mark({
                x: p.x + rimShift, y: drawY - r * 0.06, size: r * Math.max(0.32, spinCos * 1.12),
                aspect: 1.06 / Math.max(0.32, spinCos * 1.12), rot,
                sprite: 'disc', color: 'secondary', alpha, glow: flat ? 0 : 0.22, rand: p.r,
              });
              // Main gold coin face: kept rich and saturated in soft themes so it never washes out to white.
              pen.mark({
                x: p.x, y: drawY, size: r * spinCos, aspect: 1 / spinCos, rot,
                sprite: 'disc', color: 'gold', alpha, glow: flat ? 0 : 0.32, rand: p.r,
              });
              // Slim vertical centre coin stamp in core so coins read unmistakably as coins rather than plain dots.
              if (spinCos > 0.42 && (!pix || r * spinCos > 0.06)) {
                const innerW = r * spinCos * 0.22;
                pen.mark({
                  x: p.x, y: drawY, size: innerW, aspect: (r * 0.5) / Math.max(0.01, innerW), rot,
                  sprite: 'disc', color: 'core', alpha: flat ? 1 : 0.85 * alpha, glow: flat ? 0 : 0.65, rand: p.r,
                });
              }
              // Crisp star glint off the coin rim once landed.
              if (restingGlint > 0.2) {
                const gs = pix ? r * (0.55 + 0.35 * restingGlint) : r * (0.85 + 0.7 * restingGlint);
                pen.mark({
                  x: p.x + r * 0.48, y: drawY + r * 0.52, size: gs, sprite: 'flare', color: 'core',
                  alpha: flat ? 1 : restingGlint * alpha, rot: p.r * 1.4, glow: flat ? 0 : 1, rand: p.r,
                });
              }
            } else {
              // Faceted crystal gem in the accent role: vivid diamond body, bright upper facet, and resting star glint.
              const gemRot = p.settled ? Math.PI / 2 + p.tilt * 0.5 : p.spin;
              if (soft) {
                pen.mark({
                  x: p.x, y: drawY, size: r * 1.75, sprite: 'glow', color: 'accent', alpha: 0.34 * alpha, rand: p.r,
                });
              }
              pen.mark({
                x: p.x, y: drawY, size: r * 0.96, aspect: 1.42, rot: gemRot,
                sprite: 'diamond', color: 'accent', alpha, glow: flat ? 0 : 0.45, rand: p.r,
              });
              if (!pix || r > 0.08) {
                pen.mark({
                  x: p.x - r * 0.15, y: drawY + r * 0.18, size: r * 0.34, aspect: 1.35, rot: gemRot,
                  sprite: 'diamond', color: 'core', alpha: flat ? 1 : 0.82 * alpha, glow: flat ? 0 : 0.8, rand: p.r,
                });
              }
              if (restingGlint > 0.2) {
                const gs = pix ? r * (0.55 + 0.35 * restingGlint) : r * (0.9 + 0.75 * restingGlint);
                pen.mark({
                  x: p.x + r * 0.38, y: drawY + r * 0.48, size: gs, sprite: 'flare', color: 'core',
                  alpha: flat ? 1 : restingGlint * alpha, rot: p.r * 2.0, glow: flat ? 0 : 1, rand: p.r,
                });
              }
            }
          }
        }
      }
    };

    fx.sim<LootState>({
      name,
      at: 0.03,
      init,
      step: (s, dt, _t, _rng, io) => step(s, dt, io),
      draw: (s, pen, t, io) => draw(s, pen, t, io),
    });
  };

  makeLootSim('coins', Math.round(fx.p.coins), false, fx.rand.int(0x7fffffff));
  makeLootSim('gems', Math.round(fx.p.gems), true, fx.rand.int(0x7fffffff));

  // ---- Sparkle glints bursting out with the fountain in accent and gold.
  const glintCount = Math.round(fx.p.glints * n);
  if (glintCount > 0) {
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 0.04, count: glintCount, emit: 0.16, life: [0.35, 0.62],
      from: { shape: 'disc', r: 0.42 * k, at: [0, POP_Y + 0.15] }, dir: Math.PI / 2, spread: 2.0,
      speed: [1.8 * height, (2.8 + 0.65 * spread) * height], drag: 3.0, gravity: -1.3,
      size: flat ? [0.09, 0.15] : [0.15, 0.25],
      sizeOver: flat ? keys([0, 0.3], [0.25, 1], [0.75, 0.7], [1, 0]) : bump(0.25),
      alphaOver: flat ? undefined : fade(0.08, 0.45),
      rot: [0, 1.5], spin: calm ? [-1.5, 1.5] : [-4, 4],
      color: ['core', 'accent', 'gold'], glow: flat ? 0 : 0.9,
    });
  }

  // ---- Dynamic light and game feel.
  fx.light({
    name: 'light', pos: [0, POP_Y], dur: 0.7, color: 'gold', radius: 3.6 * k,
    intensity: calm ? keys([0, 0], [0.15, 1.0], [1, 0]) : keys([0, 2.0], [0.12, 1.3], [1, 0]),
  });

  fx.feel(calm ? { hitstop: 35 } : { shake: 0.22, hitstop: 40, zoom: 0.03 });
  fx.sound('pop', { at: 0, volume: 0.85 });
  fx.sound('coin', { at: 0.06, volume: 0.85, pitch: 1.0 });
  fx.sound('coin', { at: 0.58, volume: 0.55, pitch: 1.18 });
  fx.sound('sparkle', { at: 0.94, volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'death.coin-burst',
  title: 'Coin burst defeat',
  category: 'death',
  use: 'An enemy pops into a fountain of tumbling coins and gems that bounce once and glint on the floor. Play it where the defeated enemy stood.',
  find: {
    en: ['coin burst', 'enemy death loot', 'loot drop', 'coins pop', 'defeat loot', 'gold burst', 'gem drop', 'piñata'],
    zh: ['金币爆出', '怪物死亡掉落', '爆金币', '战利品爆发', '击败掉落'],
  },
  events: ['death.enemy', 'pickup.coin', 'item.drop'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, 0.2],
  extentMax: 4.2,
  params: {
    coins: { default: 7, min: 3, max: 14, about: 'Number of gold coins that burst out of the defeated enemy.' },
    gems: { default: 3, min: 0, max: 8, about: 'Number of faceted accent gems mixed into the loot burst; 0 for none.' },
    spread: { default: 1.75, min: 0.7, max: 3.0, about: 'How wide across the floor the coins and gems scatter, in units.' },
    height: { default: 1.0, min: 0.55, max: 1.65, about: 'How high the loot fountain launches before falling back to the floor.' },
    bounce: { default: 0.52, min: 0.15, max: 0.75, about: 'How high each coin and gem hops on its single floor bounce, as a share of its landing speed.' },
    lootSize: { default: 1.0, min: 0.65, max: 1.55, about: 'Size of the coins and gems; 1.55 is about half again as large.' },
    puff: { default: 9, min: 0, max: 18, about: 'Number of defeat puffs in the opening pop cloud; 0 for none.' },
    glints: { default: 8, min: 0, max: 18, about: 'Number of twinkling sparkles bursting around the fountain; 0 for none.' },
  },
  variants: {
    jackpot: {
      about: 'A generous boss or mimic drop: a wide, high fountain of large coins, gems and bright sparkles with stronger punch.',
      params: { coins: 14, gems: 7, spread: 2.6, height: 1.4, lootSize: 1.3, glints: 16 },
      volume: 1.25, shake: 1.5,
    },
    ruby: {
      about: 'A crimson treasure burst: ruby gems and rose-gold coins erupting from a fiery defeat pop.',
      colors: ['#ff476f', '#8f1340', '#ffd166'],
      params: { coins: 5, gems: 7, glints: 12 },
    },
    emerald: {
      about: 'A forest-gem drop: gleaming emerald jewels and jade coins with no defeat smoke cloud.',
      colors: ['#38e07b', '#0d6e4c', '#c7ff6b'],
      params: { coins: 6, gems: 6, height: 1.2 },
      parts: { puff: { off: true } },
    },
    cursed: {
      about: 'A dark spectral bounty: violet coins and ghost-cyan shards with heavy low bounces and no bright flash.',
      colors: ['#9b4dff', '#3b1578', '#52f7ff'],
      speed: 0.78,
      params: { coins: 8, gems: 5, bounce: 0.2, puff: 15 },
      parts: { flash: { off: true } },
    },
    tiny: {
      about: 'A compact pop for small swarm foes: four small coins in a tight hop with no gems and softer sound.',
      scale: 0.75, speed: 1.25, volume: 0.65,
      params: { coins: 4, gems: 0, spread: 0.9, height: 0.7, lootSize: 0.8, puff: 5, glints: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
