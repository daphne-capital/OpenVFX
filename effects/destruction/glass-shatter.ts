import { clamp01, defineEffect, ease, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { glassPane } from '../../shapes/glass.ts';

type Param =
  | 'paneSize'
  | 'paneAspect'
  | 'shards'
  | 'push'
  | 'cracks'
  | 'shardSize'
  | 'tumble'
  | 'glitter'
  | 'gravity';

/** Seconds between impact and the pane bursting into flying shards. */
const BURST_AT = 0.05;
/** Total effect length, matching the brief ("by 1.2 s"). */
const DURATION = 1.2;
/** Sim time by which every shard and floor glitter piece must be gone so stepped themes never pop at the end. */
const SIM_END = DURATION - BURST_AT - 0.06;

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  rot: number;
  spin: number;
  tumble: number;
  tumbleSpeed: number;
  age: number;
  life: number;
  big: boolean;
  bounced: boolean;
  tone: number;
  r: number;
}

interface Glitter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  spin: number;
  phase: number;
  age: number;
  life: number;
  r: number;
}

interface ShatterState {
  rng: Rng;
  shards: Shard[];
  glitters: Glitter[];
  spawned: boolean;
}

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay in sync. */
function make(fx: Fx<Param>, calm: boolean): void {
  const paneH = fx.p.paneSize;
  const paneW = paneH * fx.p.paneAspect;
  const cracks = Math.round(fx.p.cracks);
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const panePhase = fx.rand.next();

  // Floor plane below the pane where falling shards shatter a second time into floor glitter.
  const floorY = -(paneH + 0.42 * Math.sqrt(paneH));

  // ---- 1. Impact star: a sharp bright star right at the impact point (0, 0) as the blow lands.
  // Shrinking back to 0 by size keeps flat themes free of faint ghosts.
  const starMax = (0.36 + 0.3 * paneH) * k;
  fx.shape(burst, {
    name: 'impact', dur: 0.11, rot: fx.rand.angle(),
    size: (u) => starMax * (u < 0.28 ? 0.4 + 0.6 * ease.outExpo(u / 0.28) : 1 - ease.in((u - 0.28) / 0.72)),
    color: 'primary', color2: 'core', glow: soft ? 1 : 0.35,
    alpha: soft ? fall(0.35, ease.out) : 1,
    p: { spikes: Math.min(12, Math.max(4, cracks)), sharp: 2.5, inner: ramp(0.24, 0.08), jitter: 0.45 },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'impact', dur: 0.1, size: (0.65 + 0.5 * paneH) * k,
      color: 'primary', color2: 'core', glow: 1, alpha: ramp(0.9, 0, ease.out), p: { power: 2.1 },
    });
  }

  // ---- 2. Cracking pane: radial and polygonal spiderweb cracks race across the rectangular pane in 0.05 s,
  // hold crisply for a beat so stepped themes (12/15 fps) catch the fracture, then break open before 0.11 s.
  const paneQuad = Math.max(paneW, paneH) * 1.16;
  const uvW = paneW / paneQuad;
  const uvH = paneH / paneQuad;
  fx.shape(glassPane, {
    name: 'cracks', dur: 0.105, size: paneQuad,
    color: 'primary', color2: 'core', color3: 'secondary',
    glow: soft ? 0.9 : 0.1,
    alpha: 1,
    p: {
      width: uvW,
      height: uvH,
      cracks,
      // Cracks race from impact to the pane edge in the first 0.05 s (u = 0..0.48 of 0.105 s).
      reach: (u) => 0.18 + 0.82 * ease.outExpo(clamp01(u / 0.48)),
      // Hold fractured briefly, then snap open cleanly before 0.105 s so shards fly clear at 0.12 s.
      open: (u) => (u < 0.52 ? 0 : ease.in(clamp01((u - 0.52) / 0.44))),
      tint: soft ? 0.32 : 0,
      line: Math.pow(chunk, 0.65),
      solid: flat ? 1 : 0,
      phase: panePhase,
    },
  });

  // ---- 3. Fine splinter spray from the impact centre: fast tiny needles blasted straight out toward +x,
  // carrying the immediate impact punch and responding cleanly to the game's gravity and wind.
  const spraySpeed = fx.p.push * (calm ? 0.55 : 1.15);
  fx.sprites({
    name: 'spray', at: 0.04, sprite: 'spark',
    count: Math.max(5, Math.round(fx.p.shards * 0.45)) * fx.intensity,
    emit: 0.03, life: [0.22, 0.42],
    from: { shape: 'disc', r: Math.min(paneW, paneH) * 0.35 },
    dir: 0, spread: 1.55,
    speed: [spraySpeed * 0.65, spraySpeed * 1.35],
    drag: 2.1, gravity: fx.p.gravity * 0.85,
    size: [0.05, 0.08], aspect: pixel ? [1.3, 2.2] : [2.6, 4.8],
    sizeOver: fall(0.35, ease.out), alphaOver: fall(0.45),
    color: ['core', 'primary', 'secondary', 'accent'], glow: soft ? 0.95 : 0.2,
  });

  // ---- 4 & 5. Primary angular shards + secondary floor-shatter glitter (two sims from one shared seed so
  // `shards` and `glitter` are independent named parts a game can restyle or switch off separately).
  const simSeed = fx.rand.int(0x7fffffff);
  // Soft themes blur mark edges, so shards are sized bolder there; flat themes get chunk enlargement from pen.mark.
  const themeBoost = soft ? 1.45 : pixel ? 0.82 : 1.05;
  const shardScale = (fx.p.shardSize * Math.pow(paneH, 0.45) * themeBoost) / Math.pow(chunk, 0.65);
  const pushBase = fx.p.push * (calm ? 0.52 : 1);
  const tumbleScale = fx.p.tumble * (calm ? 0.35 : 1);
  const fallG = fx.p.gravity * (calm ? 0.72 : 1);
  const glitterEach = Math.round(fx.p.glitter);

  const init = (): ShatterState => ({
    rng: new Rng(simSeed),
    shards: [],
    glitters: [],
    spawned: false,
  });

  const spawnGlitter = (s: ShatterState, x: number, y: number, vx: number, count: number, t: number, onFloor: boolean): void => {
    const remaining = SIM_END - t;
    if (remaining <= 0.08 || count <= 0) return;
    const rng = s.rng;
    const glBoost = soft ? 1.4 : pixel ? 0.78 : 1.0;
    for (let j = 0; j < count; j += 1) {
      const life = Math.min(remaining - 0.015, rng.range(0.26, 0.5));
      if (s.glitters.length < 160 && life > 0.06) {
        s.glitters.push({
          x: x + rng.range(-0.12, 0.12),
          y: onFloor ? floorY + 0.03 : y + rng.range(-0.08, 0.08),
          vx: vx * rng.range(0.28, 0.72) + rng.range(-0.55, 1.35),
          vy: onFloor ? rng.range(0.95, 2.4) : rng.range(-0.3, 0.8),
          size: ((0.055 + 0.042 * rng.next()) * Math.sqrt(fx.p.shardSize) * glBoost) / Math.pow(chunk, 0.55),
          rot: rng.angle(),
          spin: rng.range(-12, 12) * tumbleScale,
          phase: rng.next() * TAU,
          age: 0,
          life,
          r: rng.next(),
        });
      }
    }
  };

  const step = (s: ShatterState, dt: number, t: number, io: SimIo): void => {
    const rng = s.rng;
    if (!s.spawned) {
      s.spawned = true;
      const total = Math.max(4, Math.round(fx.p.shards * io.intensity * io.density));
      for (let i = 0; i < total; i += 1) {
        // Stratified placement across the pane: tiny fast splinters near the impact, large bold shards from the edges,
        // with dense mid-pane coverage so the flying burst reads as a cohesive tumbling shower rather than a hollow ring.
        const sector = (i % cracks) + rng.range(0.08, 0.92);
        const angle = (sector / cracks) * TAU + panePhase * TAU;
        const rad = Math.pow((i + rng.range(0.1, 0.9)) / total, 0.68);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const edgeDist = Math.min(paneW / Math.max(Math.abs(dx), 1e-4), paneH / Math.max(Math.abs(dy), 1e-4));
        const dist = rad * edgeDist * rng.range(0.74, 0.96);
        const x = dx * dist;
        const y = dy * dist;

        const big = rad > 0.52;
        const size = (0.06 + 0.165 * Math.pow(rad, 1.3)) * rng.range(0.82, 1.24) * shardScale;
        const aspect = soft
          ? (big ? rng.range(1.75, 2.8) : rng.range(1.9, 3.2))
          : (big ? rng.range(1.4, 2.25) : rng.range(1.45, 2.6));

        // Forward-swept glass burst toward +x: inner impact splinters shoot fastest through the centre of the cone,
        // while larger edge pieces heave outward and trail in a cohesive tumbling sheet.
        const forward = pushBase * (1.14 - 0.42 * rad) * rng.range(0.72, 1.24);
        const spreadY = dy * (0.35 + 0.6 * rad) * (calm ? 0.45 : 1);
        const spreadX = Math.max(-0.2, dx * 0.35) * (0.4 + 0.5 * rad);
        const vx = Math.max(0.35, forward + spreadX);
        const vy = spreadY + rng.range(0.65, 2.05) * (calm ? 0.45 : 1) + (1 - rad) * 0.35;

        s.shards.push({
          x,
          y,
          vx,
          vy,
          size,
          aspect,
          rot: Math.atan2(dy, dx) + rng.range(-0.5, 0.5),
          spin: rng.sign() * rng.range(4.5, 11.5) * tumbleScale * (big ? 0.72 : 1.15),
          tumble: rng.next() * TAU,
          tumbleSpeed: rng.range(5.0, 10.5) * tumbleScale * (big ? 0.82 : 1.15),
          age: 0,
          life: Math.min(SIM_END - 0.04, rng.range(0.72, 1.0)),
          big,
          bounced: false,
          tone: (panePhase + i * 0.61803398875) % 1,
          r: rng.next(),
        });
      }
    }

    const gY = fallG * io.gravity;
    const windX = io.wind;
    const hasFloor = io.gravity > 0.08;

    // Step primary shards: real gravity on y, low air resistance on x so shards arc dramatically across +x.
    for (let i = s.shards.length - 1; i >= 0; i -= 1) {
      const sh = s.shards[i]!;
      sh.age += dt;
      sh.vx += windX * dt;
      sh.vy -= gY * dt;
      const dragX = sh.big ? 0.42 : 0.78;
      sh.vx *= Math.max(0, 1 - dragX * dt);
      sh.vy *= Math.max(0, 1 - 0.12 * dt);
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.spin * dt;
      sh.tumble += sh.tumbleSpeed * dt;

      let removed = false;
      if (hasFloor && sh.y <= floorY && sh.vy < 0) {
        sh.y = floorY;
        const burstN = Math.round(glitterEach * (sh.big ? 1.15 : 0.7) * io.density);
        spawnGlitter(s, sh.x, floorY, sh.vx, burstN, t, true);
        if (sh.big && !sh.bounced && t < SIM_END - 0.22) {
          // A large shard cracks into a smaller skipping chip on first impact, then shatters fully on the next.
          sh.bounced = true;
          sh.size *= 0.56;
          sh.vy = rng.range(1.1, 2.2);
          sh.vx *= rng.range(0.45, 0.7);
          sh.spin *= -1.15;
          sh.life = Math.min(sh.life, sh.age + 0.28);
        } else {
          s.shards.splice(i, 1);
          removed = true;
        }
      }

      if (!removed && (sh.age >= sh.life || t >= SIM_END)) {
        if (!hasFloor && glitterEach > 0 && t < SIM_END - 0.14) {
          spawnGlitter(s, sh.x, sh.y, sh.vx, Math.max(1, Math.round(glitterEach * 0.5 * io.density)), t, false);
        }
        s.shards.splice(i, 1);
      }
    }

    // Step secondary floor glitter.
    for (let i = s.glitters.length - 1; i >= 0; i -= 1) {
      const gl = s.glitters[i]!;
      gl.age += dt;
      gl.vx += windX * dt;
      gl.vy -= gY * 0.85 * dt;
      gl.vx *= Math.max(0, 1 - 1.6 * dt);
      gl.x += gl.vx * dt;
      gl.y += gl.vy * dt;
      gl.rot += gl.spin * dt;

      if (hasFloor && gl.y <= floorY && gl.vy < 0) {
        gl.y = floorY;
        gl.vy = -gl.vy * 0.36;
        gl.vx *= 0.62;
        gl.spin *= 0.6;
      }

      if (gl.age >= gl.life || t >= SIM_END) {
        s.glitters.splice(i, 1);
      }
    }
  };

  const drawShards = (s: ShatterState, pen: Pen, t: number): void => {
    if (t >= SIM_END) return;
    for (const sh of s.shards) {
      const u = clamp01(sh.age / sh.life);
      const tailFade = clamp01((SIM_END - t) / 0.12);
      const shrink = (u < 0.72 ? 1 : 1 - ease.in((u - 0.72) / 0.28)) * tailFade;
      if (shrink > 0.05) {
        // 3D tumble foreshortening and sharp specular flash only at the exact peak where a flat face catches the light.
        const face = Math.abs(Math.cos(sh.tumble));
        const glint = calm ? 0.2 * face : Math.pow(Math.abs(Math.sin(sh.tumble)), 10);
        const flashing = glint > 0.65;
        const width = sh.size * (0.42 + 0.58 * face) * shrink;
        const aspect = Math.max(1.3, sh.aspect * (0.8 + 0.45 * (1 - face)));

        // Paint strictly by theme roles (`core`, `primary`, `secondary`, `accent`) so any recolour reaches every shard.
        // Primary leads with real secondary and accent shares across every shard size so 3-colour palettes read clearly.
        const baseRole: Role = sh.tone < 0.5 ? 'primary' : sh.tone < 0.75 ? 'secondary' : 'accent';
        const color: Role = flashing ? 'core' : baseRole;
        const alpha = soft ? (0.88 + 0.12 * glint) * clamp01(1 - Math.max(0, u - 0.76) / 0.24) : 1;

        pen.mark({
          x: sh.x,
          y: sh.y,
          size: width,
          aspect,
          rot: sh.rot,
          sprite: 'shard',
          color,
          alpha,
          glow: soft ? (flashing ? 1 : 0.75) : 0,
          rand: sh.r,
        });

        // Crisp bright bevel edge inside larger soft-theme shards so they read as cut glass, not soft puffs.
        if (soft && sh.big && !flashing) {
          pen.mark({
            x: sh.x,
            y: sh.y,
            size: width * 0.42,
            aspect: aspect * 0.95,
            rot: sh.rot,
            sprite: 'shard',
            color: 'core',
            alpha: 0.6 * alpha,
            glow: 1,
            rand: sh.r,
          });
        }
        // Sharp specular glint star only on the few shards hitting exact reflection angle each frame.
        if (flashing && !calm && !pixel) {
          pen.mark({
            x: sh.x,
            y: sh.y,
            size: sh.size * (soft ? 0.78 : 0.48) * shrink * glint,
            rot: sh.rot * 0.5,
            sprite: 'flare',
            color: 'core',
            alpha: soft ? 0.95 * glint : 1,
            glow: soft ? 1 : 0,
            rand: sh.r,
          });
        }
      }
    }
  };

  const drawGlitter = (s: ShatterState, pen: Pen, t: number): void => {
    if (t >= SIM_END) return;
    for (const gl of s.glitters) {
      const u = clamp01(gl.age / gl.life);
      const tailFade = clamp01((SIM_END - t) / 0.1);
      const env = (u < 0.14 ? 0.55 + 0.45 * (u / 0.14) : u < 0.65 ? 1 : 1 - ease.in((u - 0.65) / 0.35)) * tailFade;
      if (env > 0.06) {
        // Twinkling sparkle on the floor: pops into crisp bright core glints as chips settle.
        const tw = 0.5 + 0.5 * Math.sin(gl.age * (calm ? 8 : 22) + gl.phase);
        const bright = tw > 0.6;
        const role: Role = bright ? 'core' : gl.r < 0.46 ? 'primary' : gl.r < 0.73 ? 'secondary' : 'accent';
        const size = gl.size * env * (0.78 + 0.55 * tw);

        pen.mark({
          x: gl.x,
          y: gl.y,
          size,
          aspect: pixel ? 1 : 1.4,
          rot: gl.rot,
          sprite: bright && !pixel ? 'flare' : 'shard',
          color: role,
          alpha: soft ? (0.78 + 0.22 * tw) * env : 1,
          glow: soft ? (bright ? 1 : 0.85) : 0,
          rand: gl.r,
        });
      }
    }
  };

  fx.sim<ShatterState>({
    name: 'shards',
    at: BURST_AT,
    init,
    step: (s, dt, t, _rng, io) => step(s, dt, t, io),
    draw: (s, pen, t) => drawShards(s, pen, t),
  });

  fx.sim<ShatterState>({
    name: 'glitter',
    at: BURST_AT,
    init,
    step: (s, dt, t, _rng, io) => step(s, dt, t, io),
    draw: (s, pen, t) => drawGlitter(s, pen, t),
  });

  // ---- 6. Light, camera feel, and crisp crash sound.
  fx.light({
    name: 'light',
    dur: 0.22,
    color: 'primary',
    intensity: keys([0, 1.5], [0.22, 1.1], [1, 0]),
    radius: 3.2 * paneH + 1.2,
  });

  fx.feel(calm ? { at: 0.02, hitstop: 30 } : { at: 0.02, shake: 0.22, hitstop: 35, zoom: 0.02 });
  fx.sound('hit', { at: 0, pitch: 1.65, volume: 0.85 });
  fx.sound('pop', { at: 0.04, pitch: 1.85, volume: 0.7 });
  fx.sound('sparkle', { at: 0.14, pitch: 1.45, volume: 0.55 });
  fx.sound('sparkle', { at: 0.52, pitch: 1.8, volume: 0.35 });
}

export default defineEffect({
  id: 'destruction.glass-shatter',
  title: 'Glass shatter',
  category: 'destruction',
  kind: 'debris',
  objects: [],
  use: 'A window, pane or bottle shatters from an impact: cracks race across the glass before angular shards burst toward +x, tumble in the light and break into glitter on the floor. Place it at the impact point.',
  find: {
    en: ['glass shatter', 'shatter', 'break glass', 'window break', 'broken glass', 'glass shards', 'bottle smash', 'pane shatter', 'crystal break'],
    zh: ['玻璃破碎', '碎玻璃', '窗户破碎', '打碎玻璃', '玻璃碎片', '粉碎'],
  },
  events: ['break.glass', 'shield.break'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // Shards burst along +x and fall onto the floor below the pane.
  center: [1.15, -0.25],
  // With paneSize 2, paneAspect 1.5, push 8 and shardSize 1.9 all together.
  extentMax: 8.8,
  elemental: true,
  params: {
    paneSize: {
      default: 1.0, min: 0.45, max: 2.0,
      about: 'Half-height of the glass pane in units: 0.45 suits a bottle, 1 a character-tall window, 2 a tall glass wall.',
    },
    paneAspect: {
      default: 0.72, min: 0.3, max: 1.5,
      about: 'Width over height of the pane: 0.3 a slender bottle, 0.72 a window pane, 1.5 a wide windshield.',
    },
    shards: {
      default: 24, min: 8, max: 52,
      about: 'How many angular shards burst from the pane; larger pieces come from the edges and tiny ones from the impact point.',
    },
    push: {
      default: 4.0, min: 1.0, max: 8.0,
      about: 'Forward impulse pushing the shards toward +x, in units per second.',
    },
    cracks: {
      default: 8, min: 4, max: 14,
      about: 'Number of radial fracture lines racing across the pane before it breaks; rounded to a whole number.',
    },
    shardSize: {
      default: 1.0, min: 0.5, max: 1.9,
      about: 'Size multiplier for the flying shards: 0.5 fine glass chips, 1.9 heavy jagged chunks.',
    },
    tumble: {
      default: 1.0, min: 0.2, max: 2.4,
      about: 'How fast the shards spin, flip and flash in the light while flying.',
    },
    glitter: {
      default: 3, min: 0, max: 6,
      about: 'Glittering specks each falling shard breaks into when it hits the floor; 0 skips the secondary scatter.',
    },
    gravity: {
      default: 11, min: 4, max: 18,
      about: 'Downward pull on falling shards in units per second squared; multiplied by the game\'s gravity option.',
    },
  },
  variants: {
    bottle: {
      about: 'A green glass bottle smashing: a narrow pane bursting into small fast shards and bright floor glitter.',
      colors: ['#1eb854', '#0e592b', '#6ec418', '#b8f268'],
      params: { paneSize: 0.72, paneAspect: 0.42, shards: 28, shardSize: 0.95, push: 4.4, cracks: 6, glitter: 5 },
      pitch: 1.35, volume: 0.85,
    },
    stainedGlass: {
      about: 'A tall stained-glass window shattering: vivid rose, violet and gold shards tumbling in a rich wide cascade.',
      colors: ['#ff4fa8', '#6838ff', '#ffe066', '#fff7e6'],
      params: { paneSize: 1.45, paneAspect: 0.75, shards: 40, shardSize: 1.3, tumble: 1.5, glitter: 5 },
      shake: 1.5, pitch: 0.85,
    },
    windshield: {
      about: 'A wide tempered windshield crumbling: dense spiderweb cracks bursting into dozens of fine chips that drop steeply.',
      colors: ['#4cb8e6', '#25668c', '#7bc8e2', '#f2fbff'],
      params: { paneSize: 1.15, paneAspect: 1.4, cracks: 14, shards: 48, shardSize: 0.55, push: 2.2, gravity: 15, glitter: 4 },
    },
    crystal: {
      about: 'A heavy crystal barrier breaking: big slow-tumbling blue chunks pushed far forward with no floor glitter.',
      colors: ['#38d4ff', '#1e4ee6', '#7294ff', '#e0faff'],
      params: { paneSize: 1.3, shardSize: 1.75, shards: 14, push: 6.5, tumble: 0.65, glitter: 0 },
      parts: { glitter: { off: true } }, pitch: 0.7, shake: 1.6,
    },
    fallingWax: {
      about: 'Thick honey-colored wax shards tumble down and break into smaller flakes on the floor.',
      colors: ['#f3c36b', '#d48b40', '#ffdf9c', '#dda654'],
      params: { paneSize: 1.25, paneAspect: 0.9, shards: 18, shardSize: 1.3, push: 1, gravity: 16, tumble: 0.48, glitter: 3 },
      parts: { impact: { off: true }, cracks: { off: true }, spray: { off: true }, light: { off: true } },
      glow: 0, shake: 0, hitstop: 0, volume: 0,
    },
    floatingGlass: {
      about: 'Loose glass pieces float in midair and flicker white as they turn in the light.',
      colors: ['#75cffa', '#4884c5', '#98efe4', '#ffffff'],
      params: { paneSize: 1.3, paneAspect: 1.16, shards: 17, shardSize: 1.5, push: 1, gravity: 4, tumble: 2.1, glitter: 0 },
      parts: { impact: { off: true }, cracks: { off: true }, spray: { off: true }, glitter: { off: true }, light: { off: true } },
      speed: 0.32, glow: 0.45, shake: 0, hitstop: 0, volume: 0,
    },
    quiet: {
      about: 'A small background pane breaking gently: few shards, soft drop and no impact star or camera shake.',
      params: { paneSize: 0.75, shards: 12, push: 2.0, glitter: 2 },
      parts: { impact: { off: true } }, shake: 0, hitstop: 0, volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
