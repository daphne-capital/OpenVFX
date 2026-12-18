import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'coins'
  | 'coinSize'
  | 'bounce'
  | 'dropHeight'
  | 'spread'
  | 'sparksPerBounce'
  | 'sparkHeat'
  | 'embers';

const UP = Math.PI / 2;
/** Total effect length in seconds: coins spill, bounce 2-3 times striking hot sparks, then skitter and vanish cleanly. */
const DURATION = 1.6;
const FLOOR_BASE = -0.82;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Pure deterministic hash in [0, 1) so coins, bounce sparks and contact flashes lock onto identical strike points. */
function hash01(seed: number, idx: number, ch: number): number {
  let n = Math.imul(seed ^ Math.imul(idx + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(ch + 1, 0xc2b2ae35);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = n ^ (n >>> 12);
  return ((n >>> 0) % 1000003) / 1000003;
}

function hashRange(seed: number, idx: number, ch: number, min: number, max: number): number {
  return min + (max - min) * hash01(seed, idx, ch);
}

interface CoinBody {
  idx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floorY: number;
  born: number;
  life: number;
  radius: number;
  phase: number;
  flipRate: number;
  tilt: number;
  tiltRate: number;
  bounces: number;
  maxBounces: number;
  landedAt: number;
  rand: number;
}

interface CoinSimState {
  coins: CoinBody[];
  spawned: number;
  total: number;
}

interface HotSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  floorY: number;
  born: number;
  life: number;
  size: number;
  aspect: number;
  bounced: boolean;
  tone: number;
  rand: number;
}

interface SparkSimState {
  trackers: CoinBody[];
  spawned: number;
  total: number;
  sparks: HotSpark[];
  initialFired: boolean;
}

interface ImpactFlash {
  x: number;
  y: number;
  born: number;
  life: number;
  size: number;
  rot: number;
  tone: number;
  rand: number;
}

interface FlashSimState {
  trackers: CoinBody[];
  spawned: number;
  total: number;
  flashes: ImpactFlash[];
  initialFired: boolean;
}

interface CoinSpawnCfg {
  simSeed: number;
  dropHeight: number;
  spread: number;
  drawR: number;
  bounce: number;
  baseGrav: number;
  calm: boolean;
  emitWindow: number;
}

/** Deterministic coin launch profile: mixed low fast drops (early bounce) and taller leaps (staggered later bounces). */
function spawnCoin(
  idx: number,
  t: number,
  cfg: CoinSpawnCfg,
  floorOverride: number | null,
): CoinBody {
  const { simSeed, dropHeight, spread, drawR, baseGrav, calm } = cfg;
  const fanSeed = hash01(simSeed, 0, 99);
  const quasi = ((idx * 0.6180339887 + fanSeed) % 1) * 2 - 1;
  const fan = quasi * 0.92 + hashRange(simSeed, idx, 1, -0.14, 0.14);
  const floorY = FLOOR_BASE + hashRange(simSeed, idx, 2, -0.13, 0.13);
  const startFloor = floorOverride !== null ? floorOverride : floorY;

  // Alternate low snappy tosses (hit floor early at ~0.18-0.30s) and higher leaps (hit at ~0.40-0.64s).
  const lowWave = idx % 2 === 0;
  const startY = Math.max(startFloor + 0.25, startFloor + hashRange(simSeed, idx, 3, lowWave ? 0.62 : 0.48, lowWave ? 1.05 : 0.88));
  const peakAboveStart = lowWave
    ? dropHeight * hashRange(simSeed, idx, 4, 0.18, 0.44)
    : dropHeight * hashRange(simSeed, idx, 4, 0.62, 1.02);
  const vy0 = Math.sqrt(Math.max(0.35, 2 * baseGrav * peakAboveStart));
  const vx0 = fan * spread * hashRange(simSeed, idx, 5, 0.88, 1.28);

  const sign = hash01(simSeed, idx, 6) < 0.5 ? -1 : 1;
  const maxLife = Math.max(0.75, DURATION - t - 0.08);
  return {
    idx,
    x: fan * 0.38 + hashRange(simSeed, idx, 7, -0.09, 0.09),
    y: startY,
    vx: vx0,
    vy: vy0,
    floorY,
    born: t,
    life: maxLife,
    radius: drawR * hashRange(simSeed, idx, 8, 0.86, 1.15),
    phase: hashRange(simSeed, idx, 9, 0, TAU),
    flipRate: hashRange(simSeed, idx, 10, 10.5, 17.5) * (calm ? 0.4 : 1) * sign,
    tilt: hashRange(simSeed, idx, 11, -0.35, 0.35),
    tiltRate: calm ? 0 : hashRange(simSeed, idx, 12, -3.0, 3.0),
    bounces: 0,
    maxBounces: cfg.bounce >= 0.4 ? 3 : 2,
    landedAt: -1,
    rand: hash01(simSeed, idx, 13),
  };
}

/** Advance a list of coin bodies by one step, invoking `onBounce` at every crisp floor strike. */
function stepCoins(
  list: CoinBody[],
  dt: number,
  t: number,
  cfg: CoinSpawnCfg,
  gravMul: number,
  wind: number,
  floor: { y: number; bounce: number; friction: number } | null,
  onBounce?: (c: CoinBody, impactSpeed: number, bounceNum: number, floorY: number) => void,
): void {
  let write = 0;
  for (let i = 0; i < list.length; i += 1) {
    const c = list[i];
    if (c) {
      const age = t - c.born;
      const settleDone = c.landedAt >= 0 && t - c.landedAt > 0.22;
      if (age < c.life && !settleDone) {
        const activeFloor = floor ? floor.y : c.floorY;
        const activeBounce = floor ? floor.bounce : cfg.bounce;
        const activeFriction = floor ? floor.friction : 0.28;

        if (c.landedAt < 0) {
          c.vx += wind * dt;
          c.vy -= cfg.baseGrav * gravMul * dt;
          const air = Math.exp(-0.5 * dt);
          c.vx *= air;
          if (Math.abs(gravMul) <= 0.05) {
            c.vy *= Math.exp(-1.15 * dt);
          }
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.phase += c.flipRate * dt;
          c.tilt += c.tiltRate * dt;

          if (gravMul > 0.05 && c.y <= activeFloor && c.vy < 0) {
            const impactSpeed = Math.abs(c.vy);
            c.y = activeFloor;
            if (c.bounces < c.maxBounces && activeBounce > 0.05 && impactSpeed > 0.85) {
              c.bounces += 1;
              const jitter = floor ? 1 : hashRange(cfg.simSeed, c.idx, 20 + c.bounces, 0.9, 1.12);
              // Restitution tuned so coins make visible lively parabolic rebounds instead of hugging the floor.
              const reboundVel = floor ? impactSpeed * activeBounce : impactSpeed * Math.min(0.88, Math.sqrt(activeBounce) * 0.94);
              c.vy = reboundVel * jitter;
              c.vx *= Math.max(0.22, 1 - activeFriction);
              c.flipRate *= 1.18;
              c.tiltRate *= 0.8;
              if (onBounce) onBounce(c, impactSpeed, c.bounces, activeFloor);
            } else {
              if (c.bounces === 0 && onBounce) {
                onBounce(c, impactSpeed, 1, activeFloor);
              }
              c.vy = 0;
              c.vx *= Math.max(0.12, (1 - activeFriction) * 0.55);
              c.landedAt = t;
              c.flipRate *= 0.25;
            }
          }
        } else {
          c.vx *= Math.exp(-8.5 * dt);
          c.x += c.vx * dt;
          c.phase += c.flipRate * dt;
        }

        list[write] = c;
        write += 1;
      }
    }
  }
  list.length = write;
}

/** Shared effect builder (`calm` = reduced motion). */
function make(fx: Fx<Params>, calm: boolean): void {
  const coinCount = Math.round(fx.p.coins);
  const coinR = fx.p.coinSize;
  const bounceFactor = fx.p.bounce;
  const dropH = fx.p.dropHeight;
  const spread = fx.p.spread;
  const sparksPerHit = Math.round(fx.p.sparksPerBounce);
  const heat = fx.p.sparkHeat;
  const emberCount = Math.round(fx.p.embers);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Over light backdrops neon draws `core` deep blue; keep hot highlights golden unless core is brighter than gold.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';

  const recBurst = fx.recoloured('strikeBurst');
  const recCoins = fx.recoloured('coins');
  const ownRecCoins = fx.recoloured('coins', true);
  const recSparks = fx.recoloured('sparks');
  const ownRecSparks = fx.recoloured('sparks', true);
  const recFlashes = fx.recoloured('impactFlashes');
  const ownRecFlashes = fx.recoloured('impactFlashes', true);
  const recEmbers = fx.recoloured('embers');

  // Scale coins gently against chunk so toon/pixel coins remain crisp minted pieces without clumping.
  const drawR = coinR / Math.pow(chunk, pix ? 0.54 : 0.38);
  const simSeed = Math.floor(fx.rand.next() * 1e9) | 1;
  const emitWindow = 0.2;
  // Lively gravity giving readable parabolic coin arcs, multiple crisp bounces, and clean settle before 1.55 s.
  const baseGrav = (2 * dropH) / (0.34 * 0.34);

  const cfg: CoinSpawnCfg = {
    simSeed,
    dropHeight: dropH,
    spread,
    drawR,
    bounce: bounceFactor,
    baseGrav,
    calm,
    emitWindow,
  };

  // ---- 1. Opening ground impact shock & hot heat pulse (`strikeBurst`) ----
  const burstW = Math.min(1.5, 0.48 + 0.26 * spread);
  const burstH = burstW * 0.44;
  const burstPrimary: Role = recBurst ? 'secondary' : 'bad';
  const burstAccent: Role = recBurst ? 'accent' : 'gold';
  if (flat) {
    fx.shape(solidRing, {
      name: 'strikeBurst',
      dur: 0.2,
      pos: [0, FLOOR_BASE + 0.14],
      size: [burstW, burstH],
      color: burstPrimary,
      color2: burstAccent,
      glow: 0,
      p: { radius: ramp(0.18, 0.9, ease.outCubic), width: keys([0, 0.24], [0.5, 0.14], [0.74, 0.08], [0.75, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'strikeBurst',
      dur: 0.22,
      pos: [0, FLOOR_BASE + 0.14],
      size: [burstW, burstH],
      color: burstPrimary,
      color2: burstAccent,
      alpha: keys([0, 0.95], [0.3, 0.7], [1, 0]),
      glow: 0.95,
      p: { radius: ramp(0.16, 0.92, ease.outCubic), width: ramp(0.22, 0.03, ease.out) },
    });
  }
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'strikeBurst',
      dur: 0.24,
      pos: [0, FLOOR_BASE + 0.2],
      size: [burstW * 0.95, burstW * 0.62],
      color: recBurst ? 'primary' : 'bad',
      color2: burstAccent,
      glow: 1,
      alpha: keys([0, 0.58], [0.22, 0.62], [1, 0]),
      p: { power: 1.8 },
    });
  }
  fx.light({
    name: 'strikeBurst',
    dur: 0.95,
    pos: [0, FLOOR_BASE + 0.35],
    color: recBurst ? 'primary' : 'gold',
    radius: Math.max(2.6, spread * 1.65),
    intensity: calm
      ? keys([0, 0.25], [0.25, 0.95], [0.65, 0.6], [1, 0])
      : keys([0, 1.35], [0.22, 1.45], [0.55, 1.2], [1, 0]),
  });

  // ---- 2. Tumbling, multi-bouncing minted coins (`coins`) ----
  fx.sim<CoinSimState>({
    name: 'coins',
    init: () => ({ coins: [], spawned: 0, total: -1 }),
    step: (s, dt, t, _rng, io) => {
      if (s.total < 0) {
        s.total = Math.max(4, Math.round(coinCount * io.intensity * io.density));
      }
      const lead = Math.max(2, Math.round(s.total * 0.32));
      const targetSpawned = t >= emitWindow
        ? s.total
        : Math.min(s.total, lead + Math.floor(((t + dt) / emitWindow) * (s.total - lead)));
      for (let idx = s.spawned; idx < targetSpawned; idx += 1) {
        s.spawned += 1;
        s.coins.push(spawnCoin(idx, t, cfg, io.floor ? io.floor.y : null));
      }
      stepCoins(s.coins, dt, t, cfg, io.gravity, io.wind, io.floor);
    },
    draw: (s, pen, t) => {
      for (let i = 0; i < s.coins.length; i += 1) {
        const c = s.coins[i];
        if (c) {
          const age = t - c.born;
          const u = clamp01(age / c.life);
          const settleU = c.landedAt >= 0 ? clamp01((t - c.landedAt) / 0.22) : 0;
          const endU = Math.max(settleU, clamp01((u - 0.78) / 0.22));
          const birth = clamp01(age / 0.035);
          const vanishSize = flat ? keys([0, 1], [0.52, 0.86], [0.82, 0.45], [0.83, 0])(endU) : 1 - 0.55 * ease.in(endU);
          const alpha = flat ? 1 : (0.65 + 0.35 * birth) * (1 - ease.in(endU));
          const rad = c.radius * (0.68 + 0.32 * birth) * vanishSize;

          if (rad > 0.01 && alpha > 0.01) {
            const signedCos = Math.cos(c.phase);
            const cosFlip = Math.abs(signedCos);
            const edgeFactor = 0.24 + 0.76 * cosFlip;
            const minor = rad * edgeFactor;
            const aspect = rad / Math.max(minor, 0.005);

            // Metallic specular flash as coin turns through the catching angle.
            const glintWave = Math.max(0, 1 - Math.abs(cosFlip - 0.58) / 0.17);
            const isGlint = glintWave > 0.25 && c.landedAt < 0;

            // Un-recoloured: classic rich gold coins with bright metallic highlights.
            // Recoloured: balanced 3-role split across gold/primary, secondary (backs) and accent (highlights/rims).
            let bodyCol: Role;
            if (recCoins) {
              if (ownRecCoins) {
                bodyCol = signedCos >= 0 ? 'gold' : 'secondary';
              } else if (c.idx % 3 === 2) {
                bodyCol = signedCos >= 0 ? 'accent' : 'secondary';
              } else {
                bodyCol = signedCos >= 0 ? 'gold' : 'secondary';
              }
            } else {
              bodyCol = 'gold';
            }
            const rimCol: Role = recCoins ? 'accent' : hot;

            pen.mark({
              x: c.x,
              y: c.y,
              size: minor,
              aspect,
              rot: c.tilt,
              sprite: 'disc',
              color: bodyCol,
              alpha,
              glow: soft ? 0.3 + 0.35 * glintWave : 0,
              rand: c.rand,
            });

            // Crisp embossed bevel rim on soft themes so coins read unmistakably as minted discs.
            if (soft && cosFlip > 0.28) {
              pen.mark({
                x: c.x,
                y: c.y,
                size: minor * 0.72,
                aspect,
                rot: c.tilt,
                sprite: 'ring',
                color: rimCol,
                alpha: alpha * 0.62 * cosFlip,
                glow: 0.85,
                rand: c.rand,
              });
            }

            // Specular star glint on the turning coin face.
            if (isGlint && endU < 0.45) {
              const gSize = rad * (0.48 + 0.45 * glintWave) * (soft ? 1.15 : 0.85);
              pen.mark({
                x: c.x,
                y: c.y,
                size: gSize,
                rot: c.tilt + 0.35,
                sprite: 'flare',
                color: rimCol,
                alpha: flat ? 1 : alpha * glintWave * 0.82,
                glow: soft ? 1 : 0.15,
                rand: c.rand,
              });
            }
          }
        }
      }
    },
  });

  // ---- 3. Hot metallic sparks struck on every coin bounce + initial clink (`sparks`) ----
  const sparkGrav = Math.max(7.2, baseGrav * 0.32);
  fx.sim<SparkSimState>({
    name: 'sparks',
    init: () => ({ trackers: [], spawned: 0, total: -1, sparks: [], initialFired: false }),
    step: (s, dt, t, rng, io) => {
      if (s.total < 0) {
        s.total = Math.max(4, Math.round(coinCount * io.intensity));
      }
      const lead = Math.max(2, Math.round(s.total * 0.32));
      const targetSpawned = t >= emitWindow
        ? s.total
        : Math.min(s.total, lead + Math.floor(((t + dt) / emitWindow) * (s.total - lead)));
      for (let idx = s.spawned; idx < targetSpawned; idx += 1) {
        s.spawned += 1;
        s.trackers.push(spawnCoin(idx, t, cfg, io.floor ? io.floor.y : null));
      }

      const emitHotSpray = (
        ox: number,
        oy: number,
        biasVx: number,
        count: number,
        speedMul: number,
        floorY: number,
        preSpread = 0,
      ): void => {
        const remain = DURATION - 0.06 - t;
        if (remain < 0.08 || count <= 0) return;
        const actual = Math.max(1, Math.round(count * io.density * (pix ? 0.68 : 1)));
        for (let k = 0; k < actual; k += 1) {
          // Energetic upward & diagonal fan so blazing spark needles soar gracefully above the bouncing coins.
          const ang = rng.range(0.3, Math.PI - 0.3);
          const spd = rng.range(3.0, 5.6) * heat * speedMul;
          const life = Math.min(remain, rng.range(0.24, 0.44) * (0.8 + 0.2 * heat));
          // Crisp needle-thin width in soft themes (avoids additive white blobbing), readable blocks in flat themes.
          const baseSz = soft ? rng.range(0.036, 0.062) : rng.range(0.056, 0.084);
          const sz = baseSz * (0.8 + 0.2 * heat) / Math.pow(chunk, soft ? 0.2 : 0.45);
          const leadDist = preSpread > 0 ? rng.range(0.08, preSpread) : 0;
          s.sparks.push({
            x: ox + Math.cos(ang) * leadDist + rng.range(-0.04, 0.04),
            y: oy + 0.04 + Math.sin(ang) * leadDist,
            vx: Math.cos(ang) * spd + biasVx * 0.2,
            vy: Math.sin(ang) * spd,
            floorY,
            born: t,
            life,
            size: sz,
            aspect: pix ? rng.range(1.3, 2.0) : flat ? rng.range(1.7, 2.6) : rng.range(3.4, 5.6) * (0.85 + 0.15 * heat),
            bounced: false,
            tone: rng.int(3),
            rand: rng.next(),
          });
        }
      };

      // Initial hot clink spray at t = 0 so frame 1 immediately radiates hot sparks (and works at gravity = 0).
      if (!s.initialFired) {
        s.initialFired = true;
        const initFloor = io.floor ? io.floor.y : FLOOR_BASE;
        const initCount = Math.max(6, Math.round(sparksPerHit * 1.8 * io.intensity));
        emitHotSpray(0, initFloor + 0.32, 0, initCount, 0.92, initFloor, 0.26);
      }

      stepCoins(s.trackers, dt, t, cfg, io.gravity, io.wind, io.floor, (c, impactSpeed, bounceNum, activeFloor) => {
        // Every coin strike blasts a vivid spray of razor-crisp hot sparks!
        const energy = clamp01(impactSpeed / 7.5);
        const hitScale = bounceNum === 1 ? 1.0 : bounceNum === 2 ? 0.68 : 0.45;
        const burstN = Math.max(1, Math.round(sparksPerHit * hitScale * (0.65 + 0.45 * energy)));
        emitHotSpray(c.x, activeFloor, c.vx, burstN, 0.78 + 0.36 * energy, activeFloor);
      });

      // Step live sparks under real gravity + wind, with a sizzling single micro-bounce on the floor.
      let write = 0;
      for (let i = 0; i < s.sparks.length; i += 1) {
        const sp = s.sparks[i];
        if (sp) {
          const age = t - sp.born;
          if (age < sp.life) {
            sp.vx += io.wind * dt;
            sp.vy -= sparkGrav * io.gravity * dt;
            const drag = Math.exp(-1.45 * dt);
            sp.vx *= drag;
            sp.vy *= drag;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;

            const activeFloor = io.floor ? io.floor.y : sp.floorY;
            if (io.gravity > 0.05 && sp.y <= activeFloor && sp.vy < 0) {
              sp.y = activeFloor;
              if (!sp.bounced) {
                sp.bounced = true;
                sp.vy = Math.abs(sp.vy) * (io.floor ? io.floor.bounce : 0.46);
                sp.vx *= 0.78;
              } else {
                sp.vy = 0;
                sp.vx *= 0.55;
              }
            }
            s.sparks[write] = sp;
            write += 1;
          }
        }
      }
      s.sparks.length = write;
    },
    draw: (s, pen, t) => {
      for (let i = 0; i < s.sparks.length; i += 1) {
        const sp = s.sparks[i];
        if (sp) {
          const u = clamp01((t - sp.born) / sp.life);
          const sizeCurve = flat
            ? keys([0, 1], [0.58, 0.85], [0.8, 0.48], [0.81, 0])(u)
            : keys([0, 0.9], [0.16, 1.05], [0.68, 0.75], [1, 0])(u);
          const sz = sp.size * sizeCurve;
          const alpha = flat ? 1 : 1 - ease.in(clamp01((u - 0.4) / 0.6));

          if (sz > 0.008 && alpha > 0.01) {
            const speed = Math.hypot(sp.vx, sp.vy);
            const rot = speed > 0.05 ? Math.atan2(sp.vy, sp.vx) : UP;
            const dynAspect = Math.max(1.3, sp.aspect * clamp01(0.5 + speed * 0.22));

            // Cooling heat ramp: brief white-hot flash -> molten gold -> fiery red-orange streak (`bad`).
            let col: Role;
            if (recSparks) {
              if (ownRecSparks) {
                col = u < 0.4 ? 'primary' : u < 0.72 ? 'secondary' : 'accent';
              } else if (sp.tone === 0) {
                col = u < 0.2 ? hot : u < 0.58 ? 'primary' : 'secondary';
              } else if (sp.tone === 1) {
                col = u < 0.45 ? 'secondary' : 'accent';
              } else {
                col = u < 0.3 ? 'accent' : u < 0.68 ? 'secondary' : 'accent';
              }
            } else {
              col = u < 0.14 ? hot : u < 0.38 ? 'gold' : 'bad';
            }

            pen.mark({
              x: sp.x,
              y: sp.y,
              size: sz,
              aspect: dynAspect,
              rot,
              sprite: 'spark',
              color: col,
              alpha,
              glow: soft ? 0.82 : 0.22,
              rand: sp.rand,
            });
          }
        }
      }
    },
  });

  // ---- 4. Crisp hot contact flashes at coin bounce strikes (`impactFlashes`) ----
  fx.sim<FlashSimState>({
    name: 'impactFlashes',
    init: () => ({ trackers: [], spawned: 0, total: -1, flashes: [], initialFired: false }),
    step: (s, dt, t, rng, io) => {
      if (s.total < 0) {
        s.total = Math.max(4, Math.round(coinCount * io.intensity));
      }
      const lead = Math.max(2, Math.round(s.total * 0.32));
      const targetSpawned = t >= emitWindow
        ? s.total
        : Math.min(s.total, lead + Math.floor(((t + dt) / emitWindow) * (s.total - lead)));
      for (let idx = s.spawned; idx < targetSpawned; idx += 1) {
        s.spawned += 1;
        s.trackers.push(spawnCoin(idx, t, cfg, io.floor ? io.floor.y : null));
      }

      const pushFlash = (x: number, y: number, scale: number): void => {
        const remain = DURATION - 0.08 - t;
        if (remain < 0.06) return;
        const pixMul = pix ? 0.62 : 1;
        s.flashes.push({
          x,
          y: y + 0.02,
          born: t,
          life: Math.min(remain, rng.range(0.1, 0.18)),
          size: scale * pixMul * (0.78 + 0.25 * heat) / Math.pow(chunk, 0.42),
          rot: pix ? 0 : rng.range(0, TAU),
          tone: rng.int(2),
          rand: rng.next(),
        });
      };

      if (!s.initialFired) {
        s.initialFired = true;
        const initFloor = io.floor ? io.floor.y : FLOOR_BASE;
        pushFlash(0, initFloor + 0.3, 0.24);
        pushFlash(-0.2, initFloor + 0.25, 0.17);
        pushFlash(0.2, initFloor + 0.26, 0.17);
      }

      stepCoins(s.trackers, dt, t, cfg, io.gravity, io.wind, io.floor, (c, impactSpeed, bounceNum, activeFloor) => {
        if (bounceNum <= 2 && rng.next() < io.density) {
          const energy = clamp01(impactSpeed / 7.5);
          pushFlash(c.x, activeFloor, (bounceNum === 1 ? 0.18 : 0.13) * (0.7 + 0.45 * energy));
        }
      });

      let write = 0;
      for (let i = 0; i < s.flashes.length; i += 1) {
        const f = s.flashes[i];
        if (f && t - f.born < f.life) {
          s.flashes[write] = f;
          write += 1;
        }
      }
      s.flashes.length = write;
    },
    draw: (s, pen, t) => {
      for (let i = 0; i < s.flashes.length; i += 1) {
        const f = s.flashes[i];
        if (f) {
          const u = clamp01((t - f.born) / f.life);
          const pop = flat
            ? keys([0, 0.65], [0.28, 1], [0.72, 0.52], [0.73, 0])(u)
            : keys([0, 0.45], [0.22, 1.15], [1, 0])(u);
          const sz = f.size * pop;
          const alpha = flat ? 1 : 1 - ease.in(u);
          if (sz > 0.01 && alpha > 0.01) {
            const flareCol: Role = recFlashes
              ? (ownRecFlashes ? 'primary' : f.tone === 0 ? 'accent' : 'secondary')
              : (u < 0.35 ? hot : 'gold');
            pen.mark({
              x: f.x,
              y: f.y,
              size: sz,
              rot: f.rot,
              sprite: 'flare',
              color: flareCol,
              alpha,
              glow: soft ? 1 : 0.2,
              rand: f.rand,
            });
            if (soft) {
              pen.mark({
                x: f.x,
                y: f.y,
                size: sz * 0.72,
                aspect: 1.9,
                rot: 0,
                sprite: 'ring',
                color: recFlashes ? 'secondary' : 'bad',
                alpha: alpha * 0.62,
                glow: 0.9,
                rand: f.rand,
              });
            }
          }
        }
      }
    },
  });

  // ---- 5. Buoyant hot embers rising off the struck bounce floor (`embers`) ----
  if (emberCount > 0) {
    const emberS = 1 / Math.pow(chunk, 0.42);
    const emberPaint: Paint = recEmbers ? ['accent', 'secondary', 'primary'] : ['bad', 'gold'];
    const emberSize = flat
      ? keys([0, 0.55], [0.2, 1], [0.68, 0.72], [0.82, 0.45], [0.83, 0])
      : keys([0, 0.45], [0.2, 1], [0.7, 0.78], [1, 0]);
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      at: 0.04,
      count: Math.max(2, Math.round(emberCount * n)),
      emit: 0.74,
      life: [0.36, 0.64],
      from: { shape: 'box', w: spread * 1.65, h: 0.38, at: [0, FLOOR_BASE + 0.24] },
      dir: UP,
      spread: 1.25,
      speed: [0.65 * heat, 1.45 * heat],
      drag: 1.15,
      gravity: -2.6,
      wobble: calm ? undefined : { amp: 0.18, freq: 3.4 },
      size: [0.062 * emberS, 0.115 * emberS],
      sizeOver: emberSize,
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.35),
      color: emberPaint,
      glow: soft ? 1 : 0.22,
    });
  }

  // ---- Metallic coin clinks & sizzling strike crackles ----
  fx.sound('coin', { at: 0, volume: 0.82, pitch: 1.0 });
  fx.sound('sparkle', { at: 0.04, volume: 0.56, pitch: 1.35 });
  fx.sound('coin', { at: 0.22, volume: 0.72, pitch: 1.12 });
  fx.sound('hit', { at: 0.24, volume: 0.36, pitch: 1.85 });
  fx.sound('coin', { at: 0.44, volume: 0.64, pitch: 1.24 });
  fx.sound('sparkle', { at: 0.48, volume: 0.48, pitch: 1.48 });
  fx.sound('coin', { at: 0.72, volume: 0.46, pitch: 1.32 });
  fx.sound('coin', { at: 0.96, volume: 0.32, pitch: 1.42 });

  if (!calm) {
    fx.feel({ shake: 0.11, zoom: 0.02 });
    fx.feel({ at: 0.24, shake: 0.06, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'reward.bouncing-coin-sparks',
  title: 'Bouncing coin sparks',
  category: 'reward',
  kind: 'debris',
  objects: [],
  use: 'Heavy coins spill and ricochet across a hard floor, striking sprays of hot metallic sparks and contact flashes on every bounce.',
  find: {
    en: [
      'bouncing coins hot sparks',
      'bouncing coins',
      'coin sparks',
      'hot sparks coins',
      'ricochet coins',
      'coin clatter sparks',
      'fiery coin spill',
      'forge coins',
      'sparking loot',
      'gold bounce sparks',
    ],
    zh: ['弹跳金币火花', '金币弹跳', '金币火星', '炽热金币', '金币撞击火花', '战利品火花'],
  },
  events: ['reward.big', 'pickup.coin', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.85,
  center: [0, 0.08],
  extentMax: 4.85,
  params: {
    coins: {
      default: 18,
      min: 8,
      max: 34,
      about: 'Number of tumbling coins bouncing across the floor; rounded to a whole number.',
    },
    coinSize: {
      default: 0.19,
      min: 0.11,
      max: 0.3,
      about: 'Radius of each minted coin, in units.',
    },
    bounce: {
      default: 0.62,
      min: 0.25,
      max: 0.8,
      about: 'Restitution of each coin rebound on the floor; higher values give livelier multi-bounces.',
    },
    dropHeight: {
      default: 1.55,
      min: 0.7,
      max: 2.35,
      about: 'Initial leap height of the coins above the bounce floor, in units.',
    },
    spread: {
      default: 1.9,
      min: 0.75,
      max: 2.8,
      about: 'Horizontal reach of the bouncing coins and spark fan, in units.',
    },
    sparksPerBounce: {
      default: 6,
      min: 2,
      max: 12,
      about: 'Hot metallic sparks struck outward each time a coin hits the floor.',
    },
    sparkHeat: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Speed, streak length and brightness of the hot sparks flung from coin impacts.',
    },
    embers: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Rising hot cinders drifting up from the strike zone; 0 for none.',
    },
  },
  variants: {
    anvilForge: {
      about: 'Molten forge-struck gold coins rebounding hard with fierce orange-white spark storms and abundant rising cinders.',
      colors: ['#ffcf33', '#ff5a1f', '#fff3b8'],
      params: { coins: 24, bounce: 0.76, sparksPerBounce: 11, sparkHeat: 1.55, embers: 34 },
      shake: 1.4,
      volume: 1.2,
    },
    silverRicochet: {
      about: 'Crisp silver coins ricocheting swiftly in a tight scatter with snappy bounce and cool bright sparks.',
      colors: ['#b8d4f2', '#4c75a8', '#e6f5ff'],
      params: { coins: 20, coinSize: 0.16, spread: 1.2, bounce: 0.78, sparksPerBounce: 8, sparkHeat: 1.25 },
      speed: 1.25,
      pitch: 1.22,
    },
    copperSpill: {
      about: 'A modest bronze spill with lower arcs, gentle bounces, restrained sparks and no rising embers.',
      colors: ['#e08938', '#8f3c16', '#ffd28a'],
      params: { coins: 11, dropHeight: 0.95, spread: 1.35, bounce: 0.34, sparksPerBounce: 3, sparkHeat: 0.65, embers: 0 },
      parts: { embers: { off: true } },
      volume: 0.72,
      shake: 0.4,
    },
    jackpotBlaze: {
      about: 'A massive fiery treasury eruption with thirty-four big coins bouncing wide and showering intense hot sparks.',
      colors: ['#ffe047', '#e8431a', '#fff6c2'],
      params: { coins: 34, coinSize: 0.24, dropHeight: 2.1, spread: 2.55, bounce: 0.72, sparksPerBounce: 10, sparkHeat: 1.4, embers: 36 },
      volume: 1.3,
      shake: 1.5,
    },
    arcaneMints: {
      about: 'Slow-motion violet and cyan enchanted tokens bouncing gently with luminous drifting sparks and elevated float.',
      colors: ['#4ce8ff', '#8a3dff', '#ff6be6'],
      params: { coins: 16, dropHeight: 1.85, bounce: 0.74, sparksPerBounce: 7, sparkHeat: 1.15, embers: 26 },
      speed: 0.75,
      gravity: 0.65,
      pitch: 0.92,
    },
    neonFloorRipple: {
      about: 'A neon ring expands across the floor as cyan sparks skip outward and fade to magenta.',
      colors: ['#17efff', '#5951ff', '#ff29d6'],
      params: { coins: 17, coinSize: 0.11, dropHeight: 2.1, spread: 2.65, bounce: 0.45, sparksPerBounce: 8, sparkHeat: 0.8, embers: 14 },
      parts: {
        coins: { size: 0.52, colors: ['#19dbff', '#725bff', '#ff29d6'] },
        embers: { size: 0.72 }, strikeBurst: { size: 2.1 }, impactFlashes: { size: 2 },
        sparks: { size: 1.3, colors: ['#49ffff', '#438cff', '#ff29d6'] },
      },
      gravity: 1.35, speed: 0.85, glow: 1.15, shake: 0, volume: 0,
    },
    garageFloorSparks: {
      about: 'Hot metal sparks spray across the garage floor, skipping low and cooling to red.',
      colors: ['#ffac34', '#ff7215', '#ffce58'], gravity: 1.5, shake: 0, volume: 0,
      params: { coins: 19, coinSize: 0.11, dropHeight: 2.3, spread: 2.65, bounce: 0.58, sparksPerBounce: 10, sparkHeat: 1.06, embers: 0 },
      parts: { coins: { size: 0.32 }, strikeBurst: { off: true }, impactFlashes: { size: 0.55 }, sparks: { size: 0.86, colors: ['#ffe79a', '#ff921d', '#f5430b'] } },
    },
    whiteGroundSparks: {
      about: 'Sharp white sparks fan out in low bursts and skip across the ground.',
      colors: ['#ffffff', '#e0e8f2', '#a3b0c2'], gravity: 1.65, glow: 0.45, shake: 0, volume: 0,
      params: { coins: 17, coinSize: 0.11, dropHeight: 2.3, spread: 2.7, bounce: 0.6, sparksPerBounce: 10, sparkHeat: 1.2, embers: 0 },
      parts: { coins: { size: 0.32 }, strikeBurst: { off: true }, impactFlashes: { size: 0.52 }, sparks: { size: 1.17, colors: ['#ffffff', '#edf3fb', '#8492a4'] } },
    },
    candyScatter: {
      about: 'A handful of glossy candy buttons bounce apart and skitter across the floor.',
      colors: ['#ff365f', '#19d6c4', '#ffb92e'],
      params: { coins: 16, coinSize: 0.25, dropHeight: 1.18, spread: 2.34, bounce: 0.59, embers: 0 },
      parts: { strikeBurst: { off: true }, sparks: { off: true }, impactFlashes: { off: true } },
      glow: 0.15,
      shake: 0,
      volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
