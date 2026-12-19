import { bump, defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { woodCrack } from '../../shapes/wood-crack.ts';

type Params = 'pieces' | 'spread' | 'size' | 'splinters' | 'dust' | 'force' | 'spin' | 'bounce';

const DURATION = 1.5;
const UP = Math.PI / 2;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  size: number;
  aspect: number;
  floorY: number;
  bounced: boolean;
  resting: boolean;
  restRot: number;
  shade: number;
  fadeAt: number;
  goneAt: number;
  r: number;
}

interface SimState {
  items: Piece[];
  built: boolean;
}

/** Snap an angle to the nearest flat horizontal resting angle (0 or PI) with a slight natural tilt. */
function nearestFlat(angle: number, tilt: number): number {
  const k = Math.round(angle / Math.PI);
  return k * Math.PI + tilt;
}

/** Shared builder: `calm` is the reduced-motion version with gentler fan-out, calmer spin and no camera shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const pieceCount = Math.round(fx.p.pieces);
  const spread = fx.p.spread;
  const scale = fx.p.size;
  const splinterCount = Math.round(fx.p.splinters);
  const dustCount = fx.p.dust;
  const force = fx.p.force * (calm ? 0.68 : 1);
  const spinMul = fx.p.spin * (calm ? 0.25 : 1);
  const bounce = fx.p.bounce;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  // Soft themes feather edges inward, so planks get a modest width boost there; flat themes already get look.chunk
  // scaling inside simLayer, moderated here so planks stay sleek, long wood boards in every art style.
  const plankScale = (1 + 0.44 * fx.look.edge) / Math.sqrt(chunk);
  const splinterScale = (1 + 0.32 * fx.look.edge) / Math.pow(chunk, 0.35);
  const floorBase = -0.76 * scale;

  // ---- 1. Light puff of wood dust BEHIND the planks so the splitting boards always read cleanly (part: 'dust')
  // Flat themes keep constant alpha at 1 and use smaller puffs so pixel art never dithers them into checkerboards.
  if (dustCount >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'puff', count: Math.round(dustCount * n), emit: 0.04, life: [0.24, 0.44],
      from: { shape: 'ring', r: 0.22 * scale }, dir: UP, spread: Math.min(TAU, spread * 1.1 + 1.0),
      speed: [0.9 * force * scale, 2.1 * force * scale], drag: 4.2, gravity: -0.4,
      size: soft ? [0.14 * scale, 0.24 * scale] : [0.095 * scale, 0.16 * scale],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.72, 0.72], [1, 0.05]),
      alpha: soft ? 0.36 : 1, alphaOver: fade(0.08, 0.52), rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.18 : 0,
    });
    // Light floor dust puffs kicked up where the planks first hit the ground (~0.36 s).
    fx.sprites({
      name: 'dust', at: 0.35, sprite: 'puff', count: Math.max(2, Math.round(dustCount * 0.42 * n)), emit: 0.1,
      life: [0.22, 0.38], from: { shape: 'box', w: 1.8 * scale, h: 0.12 * scale, at: [0, floorBase] },
      dir: UP, spread: 1.5, speed: [0.35 * scale, 0.8 * scale], drag: 4.6, gravity: -0.35,
      size: soft ? [0.11 * scale, 0.19 * scale] : [0.075 * scale, 0.13 * scale],
      sizeOver: bump(0.26),
      alpha: soft ? 0.28 : 1, alphaOver: fade(0.08, 0.55), rot: [0, TAU],
      color: ['primary', 'secondary'], glow: soft ? 0.1 : 0,
    });
  }

  // ---- 2. Brief dry wood-grain split at the break point (part: 'crack')
  fx.shape(woodCrack, {
    name: 'crack', dur: 0.14, size: 1.22 * scale * k, rot: fx.rand.range(-0.22, 0.22),
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: soft ? keys([0, 0.95], [0.4, 0.85], [1, 0]) : 1,
    glow: soft ? 0.85 : 0,
    p: {
      reach: ramp(0.28, 0.88, ease.outExpo),
      width: keys([0, 0.16], [0.22, 0.14], [0.92, 0]),
      spread: spread / 3,
      bloom: soft ? 0.78 : 0,
    },
  });

  // ---- 3. Long spinning wood planks that fan outward, bounce once on the floor, slide and settle (part: 'planks')
  const plankSeed = fx.rand.int(0x7fffffff);

  const ensureBuilt = (s: SimState, seed: number, io: SimIo, spawn: (rng: Rng, io: SimIo) => Piece[]): void => {
    if (!s.built) {
      s.built = true;
      s.items = spawn(new Rng(seed), io);
    }
  };

  const stepPieces = (
    s: SimState, dt: number, io: SimIo, seed: number, spawn: (rng: Rng, io: SimIo) => Piece[], dragAir: number, slideDrag: number,
  ): void => {
    ensureBuilt(s, seed, io, spawn);
    const g = 15.5 * io.gravity;
    const hasFloor = io.gravity > 0.05;
    for (let i = 0; i < s.items.length; i += 1) {
      const p = s.items[i]!;
      if (p.resting) {
        const damp = Math.exp(-slideDrag * dt);
        p.vx *= damp;
        p.x += p.vx * dt;
        // Settle cleanly flat onto the floor rather than balancing on an end.
        p.rot += (p.restRot - p.rot) * Math.min(1, 16 * dt);
      } else {
        p.vx += io.wind * dt;
        p.vy -= g * dt;
        const air = Math.exp(-(hasFloor ? dragAir : 3.4) * dt);
        // Broadside drag grows with lateral speed: fast boards launch wide but lose speed before the slide.
        p.vx *= air / (1 + 0.46 * Math.abs(p.vx) * dt);
        p.vy *= hasFloor ? Math.exp(-0.45 * dt) : air;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        if (!hasFloor) {
          p.spin *= Math.exp(-3.6 * dt);
        }
        if (hasFloor && p.y <= p.floorY && p.vy < 0) {
          p.y = p.floorY;
          if (!p.bounced) {
            p.bounced = true;
            p.vy = -p.vy * bounce;
            p.vx *= 0.68;
            p.spin = -p.spin * 0.4;
            if (Math.abs(p.vy) < 0.5) {
              p.vy = 0;
              p.resting = true;
              p.restRot = nearestFlat(p.rot, (p.r - 0.5) * 0.1);
            }
          } else {
            p.vy = 0;
            p.resting = true;
            p.restRot = nearestFlat(p.rot, (p.r - 0.5) * 0.1);
          }
        }
      }
    }
  };

  const drawPieces = (
    s: SimState, seed: number, io: SimIo, spawn: (rng: Rng, io: SimIo) => Piece[],
    pen: Pen, t: number, baseGlow: number, highlight: boolean,
  ): void => {
    ensureBuilt(s, seed, io, spawn);
    for (let i = 0; i < s.items.length; i += 1) {
      const p = s.items[i]!;
      if (t >= p.goneAt) {
        // Past this piece's fade window; draw nothing so the last frames stay completely clean.
      } else {
        const leave = t <= p.fadeAt ? 1 : Math.max(0, 1 - (t - p.fadeAt) / Math.max(0.01, p.goneAt - p.fadeAt));
        const bodyScale = soft ? 1 : leave;
        const bodyAlpha = soft ? ease.out(leave) : 1;
        if (bodyScale > 0.02 && bodyAlpha > 0.02) {
          const role: Role = p.shade < 0.38 ? 'primary' : p.shade < 0.62 ? 'accent' : 'secondary';
          pen.mark({
            x: p.x, y: p.y, size: p.size * bodyScale, aspect: p.aspect, rot: p.rot,
            sprite: 'square', color: role, alpha: bodyAlpha, glow: baseGlow, rand: p.r,
          });
          // Soft themes get a warm centre bevel highlight along each plank so boards read bold and three-dimensional.
          if (highlight && soft) {
            pen.mark({
              x: p.x, y: p.y, size: p.size * 0.46 * bodyScale, aspect: p.aspect * 1.4, rot: p.rot,
              sprite: 'square', color: 'core', alpha: bodyAlpha * 0.58, glow: 0.75, rand: p.r,
            });
          }
        }
      }
    }
  };

  const spawnPlanks = (rng: Rng, io: SimIo): Piece[] => {
    const count = Math.max(2, Math.round(pieceCount * io.intensity * io.density));
    const list: Piece[] = [];
    const speedBase = 4.15 * force * Math.sqrt(scale);
    for (let i = 0; i < count; i += 1) {
      // Clean radial fan across `spread` centred upward so individual planks separate briskly and never clump.
      const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
      const jitter = rng.range(-0.1, 0.1);
      const ang = UP + frac * spread + jitter;
      const spd = speedBase * rng.range(0.76, 1.14);
      const vx = Math.cos(ang) * spd;
      const vy = Math.sin(ang) * spd + rng.range(0.15, 0.72) * force * Math.sqrt(scale);
      // Planks spin naturally in the direction they fly: left pieces counter-clockwise, right clockwise.
      const dirSign = vx < -0.15 ? 1 : vx > 0.15 ? -1 : rng.sign();
      const rot0 = ang + rng.range(-0.35, 0.35);
      const r = rng.next();
      list.push({
        x: Math.cos(ang) * 0.28 * scale + rng.range(-0.08, 0.08) * scale,
        y: Math.sin(ang) * 0.22 * scale + rng.range(-0.1, 0.1) * scale,
        vx,
        vy,
        rot: rot0,
        spin: dirSign * rng.range(8.5, 14.5) * spinMul,
        size: rng.range(0.115, 0.155) * scale * plankScale,
        aspect: rng.range(2.8, 3.85),
        floorY: floorBase + rng.range(-0.14, 0.12) * scale,
        bounced: false,
        resting: false,
        restRot: 0,
        // Alternate dark bark, plank faces and freshly exposed grain across the fan.
        shade: (i % 3 === 0 ? 0.78 : i % 3 === 1 ? 0.25 : 0.5) + rng.range(-0.1, 0.1),
        fadeAt: 1.08 + rng.range(0, 0.08),
        goneAt: 1.32 + rng.range(0, 0.07),
        r,
      });
    }
    return list;
  };

  fx.sim<SimState>({
    name: 'planks',
    init: () => ({ items: [], built: false }),
    step: (s, dt, _t, _rng, io) => stepPieces(s, dt, io, plankSeed, spawnPlanks, 1.48, 8.8),
    draw: (s, pen, t, io) => drawPieces(s, plankSeed, io, spawnPlanks, pen, t, soft ? 0.56 : 0, true),
  });

  // ---- 4. Spray of small sharp wood splinters bouncing alongside the planks (part: 'splinters')
  const splinterSeed = fx.rand.int(0x7fffffff);
  const spawnSplinters = (rng: Rng, io: SimIo): Piece[] => {
    const count = Math.max(2, Math.round(splinterCount * io.intensity * io.density));
    const list: Piece[] = [];
    const speedBase = 4.65 * force * Math.sqrt(scale);
    for (let i = 0; i < count; i += 1) {
      const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
      const ang = UP + frac * (spread * 1.12) + rng.range(-0.26, 0.26);
      const spd = speedBase * rng.range(0.58, 1.18);
      const vx = Math.cos(ang) * spd;
      const vy = Math.sin(ang) * spd + rng.range(0.15, 0.95) * force * Math.sqrt(scale);
      const dirSign = vx < 0 ? 1 : -1;
      const r = rng.next();
      list.push({
        x: Math.cos(ang) * 0.22 * scale + rng.range(-0.09, 0.09) * scale,
        y: Math.sin(ang) * 0.18 * scale + rng.range(-0.09, 0.09) * scale,
        vx,
        vy,
        rot: ang,
        spin: dirSign * rng.range(11, 21) * spinMul,
        size: rng.range(0.044, 0.072) * scale * splinterScale,
        aspect: rng.range(2.6, 4.3),
        floorY: floorBase + rng.range(-0.18, 0.14) * scale,
        bounced: false,
        resting: false,
        restRot: 0,
        shade: rng.next(),
        fadeAt: 0.96 + rng.range(0, 0.12),
        goneAt: 1.24 + rng.range(0, 0.1),
        r,
      });
    }
    return list;
  };

  fx.sim<SimState>({
    name: 'splinters',
    init: () => ({ items: [], built: false }),
    step: (s, dt, _t, _rng, io) => stepPieces(s, dt, io, splinterSeed, spawnSplinters, 1.85, 9.8),
    draw: (s, pen, t, io) => drawPieces(s, splinterSeed, io, spawnSplinters, pen, t, soft ? 0.58 : 0, false),
  });

  // ---- 5. Fine sawdust chips spraying out with real gravity (part: 'chips')
  fx.sprites({
    name: 'chips', sprite: 'mote', count: Math.max(4, Math.round((pieceCount + splinterCount * 0.5) * 0.65 * n)),
    emit: 0.03, life: [0.3, 0.62], from: { shape: 'disc', r: 0.24 * scale },
    dir: UP, spread: Math.min(TAU, spread * 1.15), speed: [1.5 * force * scale, 3.8 * force * scale],
    drag: 3.1, gravity: 8.5,
    size: [0.042 * scale, 0.074 * scale], sizeOver: keys([0, 0.8], [0.2, 1], [0.75, 0.8], [1, 0]),
    alphaOver: fade(0.05, 0.35), color: ['core', 'primary', 'secondary'], glow: soft ? 0.45 : 0,
  });

  // ---- 6. Brief warm impact light (part: 'light')
  fx.light({ name: 'light', dur: 0.16, color: 'primary', intensity: fall(0, ease.out), radius: 2.6 * scale });

  // ---- Sound & light shake: a dry woody crack and a subtle clatter as the planks hit the floor
  fx.sound('hit', { pitch: 0.86, volume: 0.82 });
  fx.sound('pop', { at: 0.02, pitch: 0.68, volume: 0.45 });
  fx.sound('hit', { at: 0.36, pitch: 1.18, volume: 0.22 });
  if (!calm) {
    fx.feel({ shake: 0.12, hitstop: 25 });
  }
}

export default defineEffect({
  id: 'destruction.wood-break',
  title: 'Wood break',
  category: 'destruction',
  kind: 'debris', objects: [],
  use: 'A wooden crate, barrel, door or plank is smashed. Place it at the centre of the broken object.',
  find: {
    en: ['wood break', 'crate break', 'barrel smash', 'splinters', 'planks', 'wooden crate', 'smash wood', 'door break'],
    zh: ['木箱破碎', '木头碎裂', '木板飞溅', '木桶打碎', '木屑', '破门'],
  },
  events: ['break.wood'],
  timing: 'once',
  duration: DURATION,
  // Include the outer ends of rotating boards through the rebound and slide, not just their centres.
  extent: 3.1,
  extentMax: 5.6,
  source: 'beat-em-ups/crate-splinter-burst',
  params: {
    pieces: { default: 6, min: 4, max: 12, about: 'Number of long wood plank pieces that split outward; rounded to a whole number.' },
    spread: { default: 2.4, min: 0.9, max: 4.4, about: 'Angle of the fan the planks split into, in radians; 0.9 is tight upward, 4.4 fans wide.' },
    size: { default: 1, min: 0.55, max: 1.7, about: 'Overall scale of the planks, splinters, floor drop and dust puff.' },
    splinters: { default: 16, min: 4, max: 36, about: 'Number of small sharp wood splinters sprayed alongside the planks.' },
    dust: { default: 6, min: 0, max: 18, about: 'Puffs of sawdust released as the wood snaps and bounces; 0 for none.' },
    force: { default: 1, min: 0.55, max: 1.55, about: 'How hard the planks and splinters are flung outward.' },
    spin: { default: 1, min: 0.3, max: 2.2, about: 'How fast the planks tumble end over end through the air.' },
    bounce: { default: 0.36, min: 0.1, max: 0.65, about: 'How high the planks and splinters rebound on their bounce off the floor.' },
  },
  variants: {
    crate: {
      about: 'A warm oak crate smash: honey-brown planks with generous sawdust and splinters.',
      colors: ['#c98a4b', '#7a4b23', '#f5d29a'],
      params: { pieces: 7, splinters: 22, dust: 12, spread: 2.8 },
    },
    barrel: {
      about: 'A bursting wooden barrel: eight dark-stave planks flung wide and fast with a lively bounce.',
      colors: ['#9e6334', '#522c14', '#e0a96d'],
      params: { pieces: 8, spread: 4.0, force: 1.35, bounce: 0.55, spin: 1.6 },
    },
    door: {
      about: 'A heavy door kicked in: large, slow-tumbling timbers in a tight spread with a firm shake.',
      colors: ['#8c5832', '#472814', '#d4a373'],
      speed: 0.85,
      shake: 1.8,
      pitch: 0.75,
      params: { pieces: 5, size: 1.45, spread: 1.4, spin: 0.65, dust: 10 },
    },
    bamboo: {
      about: 'Snapping green bamboo: slender, fast-spinning stalks bursting light and high with crisp splinters and little dust.',
      colors: ['#7bc950', '#3d7a28', '#e2f7a8'],
      speed: 1.25,
      pitch: 1.4,
      params: { pieces: 8, size: 0.78, force: 1.3, spin: 2.0, splinters: 24, dust: 2 },
    },
    charred: {
      about: 'Burnt timber breaking apart: dark ashy planks with glowing ember chips, low bounce and a thick dust cloud.',
      colors: ['#ff7b29', '#3d2b24', '#ffd066'],
      params: { pieces: 6, force: 0.72, bounce: 0.16, dust: 16, splinters: 10 },
      parts: { crack: { off: true } },
    },
    dustySticks: {
      about: 'Loose sticks tumble end over end, bounce in pale dust and settle on the ground.',
      colors: ['#bb743b', '#754122', '#e2a75e'],
      glow: 0.08, shake: 0, speed: 0.85, scale: 1.5, density: 1.4,
      params: { pieces: 5, size: 0.78, spread: 3.1, force: 0.55, spin: 1.55, bounce: 0.32, dust: 18 },
      parts: {
        crack: { off: true }, light: { off: true }, chips: { off: true }, splinters: { off: true },
        dust: { colors: ['#e2c698', '#906d4e', '#f7e4c0'], size: 4 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
