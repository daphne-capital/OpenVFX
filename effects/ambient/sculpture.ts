import { bump, clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { stoneBust } from '../../shapes/ambient-sculpture.ts';

type Params = 'strikes' | 'force' | 'chipSize' | 'chips' | 'depth' | 'dust' | 'block' | 'rough';

const DURATION = 2.4;
// The first blow, the last blow, and when the finished face catches the light and the whole piece fades away.
const FIRST = 0.4;
const LAST = 1.55;
const GLINT = 1.72;
const FADE = 2.0;
const SWING = 0.2;
const GRAVITY = 5.5;
const DRAG = 2.6;

/** Where the chisel can be set, as shares of the block's half-size: corners first, then in toward the cheek. */
const POINTS: readonly (readonly [number, number])[] = [
  [-0.66, 0.84], [0.6, 0.86], [-0.7, 0.22], [0.62, 0.5], [-0.72, -0.34], [0.72, -0.3], [-0.22, -0.02], [0.3, 0.02], [0.4, 0.2],
];
/** Where the face ends up, in the block's own shares: the cheek catches the light there. */
const CHEEK: readonly [number, number] = [0.15, 0.28];
const FACE: readonly [number, number] = [0.05, 0.25];

interface Blow {
  /** Second of the strike. */
  t: number;
  /** Where the chisel's tip is set, in units. */
  x: number;
  y: number;
  /** Unit vector from the face out to the chisel's butt. */
  dx: number;
  dy: number;
  /** Fixed random numbers for the sparks this blow throws. */
  rs: number[];
}

interface Chip {
  x: number; y: number; vx: number; vy: number; rot: number; spin: number; born: number; life: number; size: number; aspect: number; color: Role;
}

const CHIP_COLORS: readonly Role[] = ['core', 'primary', 'primary', 'secondary', 'secondary', 'accent', 'accent'];

/** The blows, worked out once from the parameters, so every layer agrees on when and where the chisel lands. */
function blows(fx: Fx<Params>): Blow[] {
  const n = Math.max(3, Math.round(fx.p.strikes));
  const S = fx.p.block;
  const out: Blow[] = [];
  for (let i = 0; i < n; i += 1) {
    const [px, py] = POINTS[Math.floor((i * POINTS.length) / n)] ?? POINTS[0] ?? [0, 0];
    const jx = (fx.rand.next() - 0.5) * 0.08;
    const jy = (fx.rand.next() - 0.5) * 0.08;
    const x = (px + jx) * S * 0.8;
    const y = (py + jy) * S * 0.93;
    // The chisel is held out from the face, tilted a little off straight.
    const away = Math.atan2(y - FACE[1] * S, x - FACE[0] * S) + (fx.rand.next() - 0.5) * 0.5;
    out.push({
      t: lerp(FIRST, LAST, i / (n - 1)), x, y, dx: Math.cos(away), dy: Math.sin(away),
      rs: [fx.rand.next(), fx.rand.next(), fx.rand.next(), fx.rand.next(), fx.rand.next(), fx.rand.next(), fx.rand.next(), fx.rand.next()],
    });
  }
  return out;
}

/** The tool at second t: where its tip is, which way it points, how high the mallet is raised, and how much of it is there. */
function tool(bl: readonly Blow[], S: number, t: number): { x: number; y: number; dx: number; dy: number; raise: number; here: number } {
  const first = bl[0] as Blow;
  const last = bl[bl.length - 1] as Blow;
  let j = bl.findIndex((b) => b.t + 0.05 > t);
  if (j < 0) j = bl.length - 1;
  const b = bl[j] as Blow;
  const a = j > 0 ? (bl[j - 1] as Blow) : b;
  const move = j > 0 ? ease.inOut(clamp01((t - a.t - 0.06) / 0.14)) : 1;
  const d = b.t - t;
  const kick = Math.abs(d) < 0.04 ? 1 - Math.abs(d) / 0.04 : 0;
  const x = lerp(a.x, b.x, move) - b.dx * kick * 0.05 * S;
  const y = lerp(a.y, b.y, move) - b.dy * kick * 0.05 * S;
  const dirA = Math.atan2(a.dy, a.dx);
  let da = Math.atan2(b.dy, b.dx) - dirA;
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  const ang = dirA + da * move;
  const wait = j > 0 ? clamp01((t - a.t - 0.04) / 0.12) : 1;
  const raise = ease.out(clamp01(d / SWING)) * wait;
  const here = clamp01((t - (first.t - 0.32)) / 0.2) * (1 - clamp01((t - (last.t + 0.15)) / 0.2));
  return { x, y, dx: Math.cos(ang), dy: Math.sin(ang), raise, here };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.block;
  const k = Math.sqrt(fx.intensity);
  const bl = blows(fx);
  const n = bl.length;
  const flat = fx.look.solid > 0;
  const force = fx.p.force;
  const cs = fx.p.chipSize;
  const toolLen = 0.85 * S;

  // How much of the block has been cut away: each blow takes an equal share, quickly.
  const reveal = (u: number): number => {
    const t = u * DURATION;
    let r = 0;
    for (const b of bl) r += ease.outCubic(clamp01((t - b.t) / 0.14));
    return r / n;
  };
  // The whole piece is there until the fade at the end, and shrinks in flat themes in place of fading.
  const stands = keys([0, 0], [0.05 / DURATION, 1], [FADE / DURATION, 1], [1, 0]);
  const popIn = (u: number): number => ease.outBack(clamp01((u * DURATION) / 0.22));

  // ---- The block: the stone, cut down toward a head and shoulders.
  fx.shape(stoneBust, {
    name: 'block', size: (u) => S * (0.7 + 0.3 * Math.min(1, popIn(u))) * (flat ? stands(u) : 1), color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: (u) => (flat ? Math.min(1, stands(u) * 4) : stands(u)), glow: 0.25,
    p: { reveal, depth: fx.p.depth, rough: fx.p.rough, fresh: 1 },
  });

  // ---- The tool: a chisel set to each cut in turn and a mallet that comes down on it.
  const pose = (u: number) => tool(bl, S, u * DURATION);
  fx.ribbon({
    name: 'tool', segments: 2, color: ['core', 'accent'], glow: 0.3,
    path: (s, u) => {
      const q = pose(u);
      return [q.x + q.dx * toolLen * (1 - s), q.y + q.dy * toolLen * (1 - s)];
    },
    taper: (s) => 1 - 0.6 * s,
    width: (u) => 0.16 * pose(u).here,
    alpha: keys([0, 1], [0.82, 1], [0.9, 0], [1, 0]),
    close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.5, 1], [1, 0]) },
  });
  fx.ribbon({
    name: 'tool', segments: 2, color: ['secondary', 'primary'], glow: 0.2,
    path: (s, u) => {
      const q = pose(u);
      const h = 0.1 * S + q.raise * 0.5 * S;
      const cx = q.x + q.dx * (toolLen + h);
      const cy = q.y + q.dy * (toolLen + h);
      const a = Math.atan2(q.dy, q.dx) + Math.PI / 2 + q.raise * 0.7;
      const r = (s - 0.5) * 0.34 * S;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    },
    taper: () => 1,
    width: (u) => 0.22 * S * pose(u).here,
    alpha: keys([0, 1], [0.82, 1], [0.9, 0], [1, 0]),
    close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.5, 1], [1, 0]) },
  });

  // ---- The chips: white flakes knocked off at every blow, thrown out from the cut, falling as they go.
  const per = Math.max(1, Math.round(fx.p.chips * fx.intensity * (calm ? 0.5 : 1)));
  const throwV = (calm ? 0.55 : 1) * force;
  fx.sim<{ next: number; chips: Chip[] }>({
    name: 'chips',
    init: () => ({ next: 0, chips: [] }),
    step(s, dt, t, rng, io) {
      while (s.next < n && t >= (bl[s.next] as Blow).t) {
        const b = bl[s.next] as Blow;
        const count = Math.max(1, Math.round(per * io.density));
        for (let i = 0; i < count; i += 1) {
          const a = Math.atan2(b.dy, b.dx) + (rng.next() - 0.5) * 2.4;
          const v = (2.2 + rng.next() * 3) * throwV;
          s.chips.push({
            x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.8 * throwV, rot: rng.next() * 6.28, spin: (rng.next() - 0.5) * 14,
            born: t, life: 0.5 + rng.next() * 0.4, size: (0.07 + rng.next() * 0.09) * cs, aspect: 1 + rng.next() * 0.8,
            color: CHIP_COLORS[rng.int(CHIP_COLORS.length)] ?? 'core',
          });
        }
        s.next += 1;
      }
      for (const c of s.chips.filter((q) => t - q.born <= q.life)) {
        const damp = Math.exp(-DRAG * dt);
        c.vx = c.vx * damp + io.wind * dt;
        c.vy = c.vy * damp - GRAVITY * io.gravity * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.spin * dt;
        if (io.floor && c.y < io.floor.y) {
          c.y = io.floor.y;
          c.vy = Math.abs(c.vy) * io.floor.bounce;
          c.vx *= 1 - io.floor.friction * 0.5;
        }
      }
    },
    draw(s, pen, t) {
      for (const c of s.chips.filter((q) => t - q.born >= 0 && t - q.born <= q.life)) {
        const age = t - c.born;
        const left = 1 - ease.smooth(clamp01((age / c.life - 0.5) / 0.5));
        pen.mark({ x: c.x, y: c.y, size: c.size * (flat ? left : 0.6 + 0.4 * left), aspect: c.aspect, rot: c.rot, sprite: 'shard', color: c.color, glow: 0.5, alpha: flat ? 1 : left });
      }
    },
  });

  // ---- The strike: a bright flash where the chisel is hit, and a few sparks off the steel.
  if (!calm) {
    fx.sim<null>({
      name: 'strike', init: () => null, step: () => undefined,
      draw(_s, pen, t, io) {
        const lowest = io.floor ? io.floor.y : -1e9;
        for (const b of bl.filter((q) => t - q.t >= 0 && t - q.t <= 0.16)) {
          const age = t - b.t;
          const u = age / 0.16;
          const left = 1 - u;
          pen.mark({ x: b.x, y: Math.max(b.y, lowest), size: (0.18 + 0.2 * u) * S * force * (flat ? left : 1), sprite: 'glow', color: 'core', glow: 1, alpha: flat ? 1 : left * 0.9 });
          for (let i = 0; i < 4; i += 1) {
            const a = Math.atan2(b.dy, b.dx) + ((b.rs[i] ?? 0.5) - 0.5) * 2.2;
            const r = (0.12 + (b.rs[i + 4] ?? 0.5) * 0.4) * force * S * ease.outCubic(u);
            pen.mark({ x: b.x + Math.cos(a) * r, y: Math.max(lowest, b.y + Math.sin(a) * r), size: 0.05 * (flat ? left : 1), aspect: 2.2, rot: a, sprite: 'spark', color: i % 2 === 0 ? 'accent' : 'core', glow: 1, alpha: flat ? 1 : left });
          }
        }
      },
    });
  }

  // ---- The dust: marble powder that hangs in the air round the cuts and settles.
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'puff', at: FIRST, dur: DURATION - FIRST - 0.25, count: fx.p.dust * k, emit: LAST - FIRST + 0.1, life: [0.6, 1],
      from: { shape: 'disc', r: 0.6 * S, at: [0, 0.1 * S] }, speed: [0.1, 0.5], drag: 1.2, gravity: 0.5, size: [0.12, 0.22], sizeOver: lerpSize(),
      rot: [0, 6.28], spin: [-0.4, 0.4], color: ['primary', 'secondary', 'accent', 'core'], alpha: 0.4, alphaOver: bump(0.3), glow: 0.1,
    });
  }

  // ---- The glint: when the face is finished, the cheek catches the light.
  fx.sprites({
    name: 'glint', sprite: 'flare', at: GLINT, dur: 0.5, count: 2 * k, emit: 0.08, life: [0.4, 0.5], from: { shape: 'point', at: [CHEEK[0] * S, CHEEK[1] * S] },
    speed: 0, size: [0.2 * S, 0.3 * S], sizeOver: bump(0.35), color: ['core', 'accent'], glow: 1, alphaOver: fall(0.5),
  });

  fx.light({
    name: 'light', color: 'primary', radius: 3.2 * S,
    intensity: keys([0, 0], [FIRST / DURATION, 0.5], [LAST / DURATION, 0.8], [GLINT / DURATION, 1.2], [(GLINT + 0.3) / DURATION, 0.6], [1, 0]),
  });
  if (!calm) {
    for (const b of bl) fx.feel({ at: b.t, shake: 0.04 * Math.min(force, 1.6) });
  }
  for (let i = 0; i < n; i += 1) {
    const b = bl[i] as Blow;
    fx.sound('hit', { at: b.t, pitch: 1.3 + 0.1 * (i % 3), volume: 0.25 + 0.2 * Math.min(force, 1.6) });
  }
  fx.sound('sparkle', { at: GLINT, volume: 0.5 });
}

/** Dust puffs open as they drift. */
function lerpSize(): (u: number) => number {
  return (u) => 0.7 + 0.8 * ease.out(u);
}

export default defineEffect({
  id: 'ambient.sculpture',
  title: 'Sculpture carving',
  category: 'ambient',
  use: 'A statue taking shape: a mallet drives a chisel into a rough stone block, white chips fly and a head and shoulders surface from the stone. Play it where a carving, a crafting or an unlock moment happens.',
  find: {
    en: ['sculpture', 'carving', 'chisel', 'marble', 'stone carving', 'statue', 'monument', 'sculptor', 'mallet and chisel', 'chips flying', 'bust reveal'],
    zh: ['雕塑', '雕刻', '凿子', '大理石', '石雕', '雕像', '锤凿', '石屑'],
  },
  events: ['spawn', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  extentMax: 6,
  source: 'sculpture/chip-shower-figure',
  params: {
    strikes: { default: 6, min: 3, max: 9, about: 'Blows of the chisel before the face is done. Rounded to a whole number.' },
    force: { default: 1, min: 0.4, max: 1.8, about: 'How hard each blow lands: how far and fast the chips are thrown, how big the flash and how hard the shake.' },
    chipSize: { default: 1, min: 0.5, max: 2, about: 'Size of the flying chips.' },
    chips: { default: 9, min: 3, max: 18, about: 'Chips thrown off by each blow.' },
    depth: { default: 1, min: 0, max: 1.5, about: 'How much relief the finished face has: 0 for a flat cut-out, 1 a rounded head with shaded cheek, more is deeper shadow.' },
    dust: { default: 14, min: 0, max: 30, about: 'Puffs of stone dust hanging round the cuts; 0 for none.' },
    block: { default: 1.15, min: 0.7, max: 1.5, about: 'Half-size of the stone block in units.' },
    rough: { default: 0.5, min: 0, max: 1, about: 'How rough and chipped the block\'s outline is; 0 for clean edges.' },
  },
  variants: {
    granite: {
      about: 'A dark grey granite block hacked at with heavy, few blows and big chunky chips.',
      colors: ['#8d949e', '#454b55', '#e3e8ee'], params: { strikes: 4, chipSize: 1.7, chips: 12, force: 1.5, rough: 1, depth: 0.7 },
    },
    gilded: {
      about: 'A golden statue cut with fine strokes, no dust and a bright glint on the finished face.',
      colors: ['#ffcf4a', '#a8641a', '#fff3b8'], params: { depth: 1.4, dust: 0, chips: 6, chipSize: 0.8, rough: 0.2 },
    },
    fine: {
      about: 'A delicate finishing pass: many light taps, tiny chips and a drifting cloud of dust.',
      params: { strikes: 9, chips: 15, chipSize: 0.55, force: 0.6, dust: 26, rough: 0.2 },
    },
    jade: {
      about: 'Green jade worked slowly with a few strong blows and almost no dust.',
      colors: ['#4fd18c', '#1b6b4a', '#d8ffe8'], params: { strikes: 5, dust: 3, depth: 1.2 }, speed: 0.75,
    },
    mini: {
      about: 'A small quick carving for a crafting icon or a list item.',
      scale: 0.55, params: { strikes: 4, chips: 5, dust: 4 }, speed: 1.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
