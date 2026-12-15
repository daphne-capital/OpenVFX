import { clamp01, defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { dirtColumn, scorchDisc } from '../../shapes/landmine.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'columnHeight' | 'debris' | 'columnWidth' | 'throwSpread' | 'smoke' | 'scorchSize' | 'clodSize' | 'flash';

const DURATION = 1.25;
const UP = Math.PI / 2;

interface Clod {
  x: number; y: number; vx: number; vy: number;
  floorY: number; rot: number; spin: number; size: number;
  age: number; maxLife: number; landed: boolean; landAge: number;
  r: number; bright: boolean;
}
interface LandingPuff {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; size: number; r: number; dark: boolean;
}
interface SimState {
  rng: Rng; spawned: boolean; clods: Clod[]; puffs: LandingPuff[];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const { columnHeight, debris, columnWidth, throwSpread, smoke, scorchSize, clodSize, flash } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const H = columnHeight * k;
  const W = columnWidth * k;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const flat = fx.look.solid > 0;
  const puffScale = 1 / Math.sqrt(chunk);

  // Dark scorch disc on the ground (`scorch`): snaps open at detonation, holds through the rain, erodes cleanly.
  fx.shape(scorchDisc, {
    name: 'scorch', space: 'ground', dur: 1.08,
    size: scorchSize * 1.18 * k, color: fx.recoloured('scorch') ? 'accent' : 'dark', color2: 'secondary', color3: 'primary', glow: 0.04,
    alpha: soft ? keys([0, 0.95], [0.74, 0.9], [1, 0]) : 1,
    p: {
      radius: keys([0, 0.25], [0.06, 0.78], [0.78, 0.78], [1, 0.72]),
      heat: flash > 0 ? keys([0, 0.75 * Math.min(1, flash)], [0.1, 0], [1, 0]) : 0,
      erode: keys([0, 0], [0.7, 0], [0.95, 1], [1, 1]),
    },
  });

  // Draw the floor flash last, but sample its rotation before the debris seed, even at zero.
  const flashAngle = fx.rand.range(-0.2, 0.2);

  // Tall vertical column of dirt and dark smoke (`column`), thrown straight up in 0.2 s, narrower than high.
  // Procedural vertical earthen fountain core that rockets up in 0.18 s and breaks up cleanly.
  fx.shape(dirtColumn, {
    name: 'column', at: 0.01, dur: 0.94,
    pos: [0, H * 0.48],
    size: [W * 1.05, H * 0.56],
    color: 'secondary', color2: fx.recoloured('column') ? 'accent' : 'dark', color3: 'primary', glow: 0.05,
    alpha: soft ? keys([0, 0.95], [0.6, 0.8], [1, 0]) : 1,
    p: {
      rise: keys([0, 0.18], [0.18, 1], [1, 1]),
      width: keys([0, 0.5], [0.18, 0.62], [0.58, 0.6], [1, 0.46]),
      heat: flash > 0 ? keys([0, 0.65 * Math.min(1, flash)], [0.13, 0], [1, 0]) : 0,
      erode: keys([0, 0], [0.35, 0.06], [0.76, 0.65], [0.95, 1], [1, 1]),
      calm: calm ? 1 : 0,
    },
  });

  // Dense billowing column puffs of dirt & dark smoke surging straight up through the full column height.
  fx.sprites({
    name: 'column', sprite: 'puff', at: 0.02, count: smoke * fx.intensity, emit: 0.14,
    life: [0.52, 0.86], from: { shape: 'box', w: W * 0.62, h: 0.24 },
    dir: UP, spread: 0.28, speed: [H * 2.1, H * 4.6], drag: 3.9, gravity: 1.4,
    size: [0.28 * W * puffScale, 0.54 * W * puffScale],
    sizeOver: keys([0, 0.42], [0.22, 1.05], [0.7, 1.18], [1, 0.12]),
    rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
    color: fx.recoloured('column') ? ['secondary', 'accent', 'primary'] : ['secondary', 'secondary', 'dark', 'dark'],
    alpha: soft ? 0.92 : 1, alphaOver: fade(0.06, 0.44), glow: 0.08,
  });

  // Fast vertical spray of soil streaks thrown straight up through the column in the first 0.2 s.
  fx.sprites({
    name: 'column', sprite: 'shard', at: 0.01, count: Math.max(5, smoke * 0.9 * fx.intensity), emit: 0.09,
    life: [0.46, 0.8], from: { shape: 'box', w: W * 0.48, h: 0.14 },
    dir: UP, spread: 0.34, speed: [H * 2.4, H * 3.9], drag: 2.0, gravity: 7.8,
    size: [0.065 * clodSize, 0.115 * clodSize], aspect: [1.1, 1.8],
    rot: [0, TAU], spin: calm ? 0 : [-8, 8],
    sizeOver: fall(0.58), alphaOver: fall(0.55),
    color: ['primary', 'secondary', 'secondary', fx.recoloured('column') ? 'accent' : 'dark'], glow: 0.04,
  });

  // ---- 4 & 5. Arcing clods & stones (`debris`) that rain back down for ~1 s, each kicking a tiny puff (`dust`) where it lands.
  // Both parts step the exact same deterministic physics from one shared seed, so switching off either leaves the other intact.
  const simSeed = fx.rand.int(0x7fffffff);
  const initSim = (): SimState => ({ rng: new Rng(simSeed), spawned: false, clods: [], puffs: [] });
  const stepSim = (s: SimState, dt: number, _t: number, io: SimIo): void => {
    if (!s.spawned) {
      s.spawned = true;
      const n = Math.max(2, Math.round(debris * io.intensity * io.density));
      const gravBase = 11.8;
      for (let i = 0; i < n; i += 1) {
        // Fan out mostly upward beside the column so clods peak high and rain back down over 0.4..0.84 s.
        const side = i % 2 === 0 ? 1 : -1;
        const frac = s.rng.range(0.32, 1);
        const flight = s.rng.range(0.4, 0.84);
        const hScale = Math.sqrt(Math.max(0.55, H / 3.4));
        const vy = Math.min(0.5 * gravBase * flight * (calm ? 0.72 : 1) * hScale, 5.7 * hScale);
        const estFlight = (2 * vy) / gravBase;
        const targetX = side * throwSpread * k * frac;
        const vx = targetX / Math.max(0.3, estFlight);
        const ground = s.rng.range(-0.2, 0.12) * scorchSize;
        const floorY = io.floor?.y ?? ground;
        s.clods.push({
          x: s.rng.range(-W * 0.3, W * 0.3),
          y: s.rng.range(0.08, 0.32),
          vx, vy, floorY,
          rot: s.rng.angle(),
          spin: calm ? 0 : s.rng.range(-10, 10),
          size: s.rng.range(0.115, 0.21) * clodSize,
          age: 0, maxLife: 0.96, landed: false, landAge: 0,
          r: s.rng.next(), bright: i % 2 === 0,
        });
      }
      // Collar of crater-rim dust puffs kicked out right at detonation.
      const collar = Math.max(4, Math.round(8 * io.intensity * io.density));
      for (let i = 0; i < collar; i += 1) {
        const ang = (i / collar) * TAU + s.rng.range(-0.2, 0.2);
        const r0 = scorchSize * 0.58 * k;
        s.puffs.push({
          x: Math.cos(ang) * r0, y: Math.sin(ang) * r0 * 0.32,
          vx: Math.cos(ang) * s.rng.range(0.7, 1.5),
          vy: s.rng.range(0.4, 1.0),
          age: 0, life: s.rng.range(0.32, 0.5),
          size: s.rng.range(0.2, 0.34) * W * puffScale,
          r: s.rng.next(), dark: i % 2 === 1,
        });
      }
    }

    const grav = 11.8 * io.gravity;
    for (let i = s.clods.length - 1; i >= 0; i -= 1) {
      const c = s.clods[i]!;
      c.age += dt;
      if (c.landed) {
        c.landAge += dt;
        c.x += c.vx * dt;
        c.vx *= Math.max(0, 1 - 10 * dt);
        if (c.landAge >= 0.16 || c.age >= c.maxLife) s.clods.splice(i, 1);
      } else {
        c.vx += io.wind * dt;
        c.vy -= grav * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.spin * dt;
        if (c.y <= c.floorY && c.vy < 0) {
          c.y = c.floorY;
          c.landed = true;
          c.landAge = 0;
          c.vx *= 1 - (io.floor?.friction ?? 0.75);
          c.vy = 0;
          // Kick a distinct little cluster of dust puffs right where this clod struck the ground.
          const puffCount = pixel ? 2 : 3;
          const remaining = DURATION - 0.14 - c.age;
          for (let j = 0; j < puffCount; j += 1) {
            if (s.puffs.length < 220 && remaining > 0.08) {
              s.puffs.push({
                x: c.x + s.rng.range(-0.08, 0.08),
                y: c.floorY + 0.05,
                vx: c.vx * 0.45 + s.rng.range(-0.48, 0.48),
                vy: s.rng.range(0.65, 1.4),
                age: 0, life: Math.min(0.26, remaining),
                size: s.rng.range(0.18, 0.3) * clodSize * puffScale,
                r: s.rng.next(), dark: j === 2,
              });
            }
          }
        } else if (c.age >= c.maxLife) {
          s.clods.splice(i, 1);
        }
      }
    }

    for (let i = s.puffs.length - 1; i >= 0; i -= 1) {
      const p = s.puffs[i]!;
      p.age += dt;
      if (p.age >= p.life) {
        s.puffs.splice(i, 1);
      } else {
        p.vx += io.wind * dt;
        p.vx *= Math.max(0, 1 - 3.2 * dt);
        p.vy *= Math.max(0, 1 - 2.6 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  };

  fx.sim<SimState>({
    name: 'debris',
    init: initSim,
    step: (s, dt, t, _rng, io) => stepSim(s, dt, t, io),
    draw(s, pen: Pen) {
      for (const c of s.clods) {
        const endFade = c.landed ? 1 - clamp01(c.landAge / 0.16) : 1 - ease.in(clamp01((c.age - 0.78) / 0.18));
        if (endFade > 0.05) {
          const sz = (c.size / Math.sqrt(chunk)) * (flat ? endFade : 0.45 + 0.55 * endFade);
          const col: Role = c.bright ? 'primary' : 'secondary';
          pen.mark({
            x: c.x, y: c.y, size: sz, aspect: pixel ? 1 : 1.15 + 0.55 * c.r, rot: pixel ? 0 : c.rot,
            sprite: 'shard', color: col, alpha: soft ? endFade : 1, glow: 0, rand: c.r,
          });
        }
      }
    },
  });

  fx.sim<SimState>({
    name: 'dust',
    init: initSim,
    step: (s, dt, t, _rng, io) => stepSim(s, dt, t, io),
    draw(s, pen: Pen) {
      for (const p of s.puffs) {
        const u = clamp01(p.age / Math.max(0.02, p.life));
        const swell = 0.5 + 0.9 * ease.out(u);
        const fadeOut = 1 - ease.in(Math.max(0, (u - 0.4) / 0.6));
        const sz = (p.size / Math.sqrt(chunk)) * (flat ? swell * fadeOut : swell);
        if (sz > 0.015 && fadeOut > 0.04) {
          pen.mark({
            x: p.x, y: p.y, size: sz, rot: p.r * TAU, sprite: 'puff',
            color: p.dark ? (fx.recoloured('dust') ? 'accent' : 'dark') : 'secondary',
            alpha: soft ? 0.82 * fadeOut : 1, glow: 0.04, rand: p.r,
          });
        }
      }
    },
  });

  // Brief floor-level light (`light`) ----
  // Short flash at floor level (`flash`): brief, low and earthy — very little fire.
  if (flash > 0) {
    // A low setting still has a narrow, legible circle on a coarse grid.
    const f = flash < 1 ? (pixel ? 0.55 : 0.32) + (pixel ? 0.45 : 0.68) * flash : flash;
    if (!calm) {
      fx.shape(burst, {
        name: 'flash', dur: 0.11, pos: [0, 0.16 * k],
        size: [ramp(0.55 * W * f, 1.15 * W * f, ease.outExpo), ramp(0.28 * W * f, 0.58 * W * f, ease.outExpo)],
        rot: flashAngle, color: 'primary', color2: 'core', glow: soft ? 0.92 : 0.15,
        alpha: soft ? fall(0.25, ease.out) : 1,
        p: {
          radius: flat ? keys([0, 0.3], [0.25, 0.86], [0.85, 0.05], [1, 0]) : 0.85,
          spikes: 7, sharp: 1.8, inner: 0.26, jitter: 0.4,
        },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'flash', dur: 0.14, pos: [0, 0.14 * k],
        size: [ramp(0.75 * W * f, 1.45 * W * f, ease.outCubic), ramp(0.36 * W * f, 0.72 * W * f, ease.outCubic)],
        color: 'primary', color2: 'core', glow: 0.85,
        alpha: keys([0, calm ? 0.45 : 0.85], [0.35, calm ? 0.32 : 0.5], [1, 0]), p: { radius: 0.9, power: 1.8 },
      });
    }
    // Tight low shock ring along the ground where the charge broke the crust.
    if (flat) {
      fx.shape(solidRing, {
        name: 'flash', space: 'ground', at: 0.01, dur: 0.2, size: scorchSize * 1.42 * k,
        color: 'secondary', color2: 'primary', glow: 0,
        p: { radius: ramp(0.25, 0.86, ease.outCubic), width: ramp((pixel ? 0.34 : 0.12) + 0.06 * Math.min(1.4, f), 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'flash', space: 'ground', at: 0.01, dur: 0.22, size: scorchSize * 1.48 * k,
        color: 'secondary', color2: 'primary', glow: 0.42, alpha: fall(0.25, ease.out),
        p: { radius: ramp(0.22, 0.84, ease.outCubic), width: ramp(0.13 * Math.min(1.4, f), 0.03, ease.out), bloom: 0.35 },
      });
    }
  }

  fx.light({
    name: 'light', dur: 0.22, pos: [0, 0.2], color: 'primary', radius: 4 * k,
    intensity: keys([0, calm ? 0.8 : 1.7], [0.22, calm ? 0.55 : 1.1], [1, 0]),
  });

  // ---- Sound & camera feel ----
  fx.sound('heavy', { at: 0, pitch: 0.8, volume: 0.9 });
  fx.sound('explosion', { at: 0.02, pitch: 0.72, volume: 0.65 });
  fx.sound('pop', { at: 0.64, pitch: 0.65, volume: 0.35 });
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.42, hitstop: 45, zoom: 0.03 });
}

export default defineEffect({
  id: 'explosion.landmine',
  title: 'Ground blast',
  category: 'explosion',
  use: 'A landmine, buried trap or artillery shell detonates on the ground, throwing up a tall narrow fountain of dirt and dark smoke while clods rain down and leave a scorch disc.',
  find: {
    en: ['landmine', 'ground blast', 'dirt explosion', 'shell impact', 'mine detonation', 'earth fountain', 'artillery hit', 'crater blast'],
    zh: ['地雷爆炸', '地面爆破', '泥土喷泉', '炮弹落地', '弹坑爆炸', '陷阱引爆'],
  },
  events: ['explode.small'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  center: [0, 1.55],
  extentMax: 5.4,
  elemental: true,
  params: {
    columnHeight: { default: 3.4, min: 1.8, max: 5.5, about: 'Height of the vertical dirt and smoke column in units; 3.4 towers above a character.' },
    debris: { default: 22, min: 4, max: 48, about: 'Number of earth clods and stones arcing out and raining back down.' },
    columnWidth: { default: 0.95, min: 0.5, max: 1.6, about: 'Width of the dirt column at its base in units; narrower than its height.' },
    throwSpread: { default: 2.1, min: 0.7, max: 3.5, about: 'How far sideways the clods and stones scatter before landing, in units.' },
    smoke: { default: 18, min: 4, max: 36, about: 'Number of dark dirt and smoke puffs thrown up in the column.' },
    scorchSize: { default: 1.05, min: 0.5, max: 2.0, about: 'Radius of the charred scorch disc left on the ground, in units.' },
    clodSize: { default: 1, min: 0.5, max: 1.8, about: 'Size multiplier for the flying clods, stones and their landing puffs.' },
    flash: { default: 1, min: 0, max: 2, about: 'Strength of the brief floor-level detonation flash; 0 leaves pure dirt and smoke.' },
  },
  variants: {
    artillery: {
      about: 'A heavy artillery shell hit: a towering dirt geyser, wide rain of clods, big crater and strong camera shake.',
      params: { columnHeight: 5.0, columnWidth: 1.35, debris: 40, throwSpread: 3.2, smoke: 30, scorchSize: 1.8, clodSize: 1.35 },
      shake: 1.7, pitch: 0.75,
    },
    snow: {
      about: 'A mine buried in deep snow: a pale icy powder fountain spraying crystal shards with no ground scorch.',
      colors: ['#e8f8ff', '#5ba4cf', '#ffffff'],
      shapes: { shard: 'diamond', puff: 'disc' },
      params: { columnHeight: 3.8, debris: 28, flash: 0.4 },
      parts: { scorch: { off: true } },
    },
    mud: {
      about: 'A wet bog or swamp blast: a thick olive-ochre geyser of heavy clods and bold splashes with almost no flash.',
      colors: ['#8c7a3b', '#4d421f', '#c7b86b'],
      params: { columnHeight: 2.8, columnWidth: 1.15, debris: 30, clodSize: 1.45, flash: 0.25 },
      speed: 0.85,
    },
    acid: {
      about: 'A toxic ground trap: a bright green chemical geyser throwing up thick fumes and a sharp ground flash.',
      colors: ['#80ff2e', '#2d7a14', '#e8ff6e'],
      params: { smoke: 32, columnHeight: 4.0, flash: 1.6, debris: 14 },
    },
    trap: {
      about: 'A small snappy floor trap: a compact quick puff of earth and a few stones with light shake.',
      params: { columnHeight: 2.0, columnWidth: 0.65, debris: 10, throwSpread: 1.1, smoke: 10, scorchSize: 0.65, clodSize: 0.75 },
      speed: 1.25, shake: 0.5, volume: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
