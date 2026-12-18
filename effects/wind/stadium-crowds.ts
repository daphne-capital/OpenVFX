import { defineEffect, ease, hash01, TAU } from '../../core/index.ts';
import type { Fx, Role, SimIo } from '../../core/index.ts';
import { stadiumBowl } from '../../shapes/wind-bowl.ts';

type Params =
  | 'radius' | 'sections' | 'tiers' | 'squash' | 'speed' | 'armHeight' | 'hold' | 'waves' | 'sway' | 'cheer' | 'flashes';

/** Sim steps are 1/60 s: drawing moves the wave on by the part of a step since the last one. */
const STEP = 1 / 60;
/** Seat columns in each section. */
const COLS = 3;
/** Seconds a section takes to stand up, and to sit back down. */
const RISE = 0.3;
const DROP = 0.45;
/** The bowl's outer edge and pitch edge inside its quad (shares of the quad's half-width). */
const OUT = 0.92;
const PITCH = 0.5;
/** Where the wave begins to show: marks grow in over this many seconds, as a sim is not faded in by `attack`. */
const GROW = 0.3;
/** Most confetti pieces and camera-flash slots alive at once. */
const MAX_PIECES = 90;
const MAX_FLASH = 18;

interface Fan {
  x: number; y: number; section: number; pos: number; role: Role; r: number; size: number; thin: number; row: number;
}
interface Wave { f: number; t: number }
interface Piece { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; spin: number }
interface Confetti extends Wave { pieces: Piece[]; owed: number[]; seed: number }

/** 0 to 1 over one standing: up in RISE, held, down in DROP. `s` is seconds since the wave reached the fan. */
function stand(s: number, hold: number): number {
  if (s < 0) return 0;
  if (s < RISE) return ease.outCubic(s / RISE);
  if (s < RISE + hold) return 1;
  if (s < RISE + hold + DROP) return 1 - ease.inOut((s - RISE - hold) / DROP);
  return 0;
}

/** Both versions share one builder; `calm` is the reduced-motion one: hands hold still and nothing flashes or flies. */
function make(fx: Fx<Params>, calm: boolean): void {
  const P = fx.p;
  const R = P.radius;
  const S = Math.max(4, Math.round(P.sections));
  const tiers = Math.max(1, Math.round(P.tiers));
  const squash = P.squash;
  const waves = Math.max(1, Math.round(P.waves));
  const quad = R / OUT;
  const rIn = (R * PITCH) / OUT;
  const first = fx.rand.int(S);
  const seed = fx.rand.int(0x7fffffff);
  const soft = fx.look.edge > 0.2;

  // ---- the layout: every fan in the bowl, with the place the wave reaches it. Back rows first, so a nearer fan is
  // drawn over a farther one.
  const rowR = (j: number): number => rIn + ((R - rIn) * (j + 0.5)) / tiers;
  const pitch = (TAU * (rIn + R) * 0.5) / (S * COLS);
  const depth = ((R - rIn) / tiers) * squash;
  const size = Math.max(0.11, Math.min(0.4 * pitch, 0.85 * depth));
  const fans: Fan[] = [];
  for (let k = 0; k < S; k += 1) {
    for (let c = 0; c < COLS; c += 1) {
      for (let j = 0; j < tiers; j += 1) {
        const a = -Math.PI / 2 - ((k + (c + 0.5) / COLS) * TAU) / S;
        const section = (k + first) % S;
        const i = fans.length;
        fans.push({
          x: Math.cos(a) * rowR(j), y: Math.sin(a) * rowR(j) * squash, section, row: j,
          pos: section + (0.3 * (c + 0.5)) / COLS + (0.12 * j) / tiers, role: k % 2 === 0 ? 'primary' : 'secondary',
          r: hash01(seed, i), size, thin: hash01(seed, i, 7),
        });
      }
    }
  }
  fans.sort((a, b) => b.y - a.y);
  const bySection: Fan[][] = Array.from({ length: S }, () => []);
  for (const fan of fans) bySection[fan.section]!.push(fan);

  // ---- the wave: how far each fan is up (0..1), from where the front is (`f`, in sections, grown by the speed).
  const lift = (fan: Fan, f: number, speed: number, hold: number): number => {
    let up = 0;
    for (let i = 0; i < waves; i += 1) {
      const d = f + (i * S) / waves - fan.pos;
      if (d >= 0) up = Math.max(up, stand((d % S) / speed, hold));
    }
    return up;
  };
  const live = (t: number): number => Math.min(1, t / GROW);
  const now = (w: Wave, io: SimIo, t: number): number => w.f + io.input('speed', P.speed) * Math.max(0, Math.min(STEP, t - w.t));
  const run = (w: Wave, dt: number, t: number, io: SimIo): void => {
    w.f += io.input('speed', P.speed) * dt;
    w.t = t + dt;
  };
  const lo = (io: SimIo, y: number): number => (io.floor ? Math.max(io.floor.y, y) : y);
  const arm = (io: SimIo): number => io.input('arm', P.armHeight) * Math.sqrt(io.intensity);
  const hold = (io: SimIo): number => io.input('hold', P.hold);

  // ---- the stands: tiers and aisles round a pitch. Flat themes close it by shrinking, soft ones fade it as well.
  fx.shape(stadiumBowl, {
    name: 'stands', size: quad, color: 'accent', color2: 'core', color3: 'secondary',
    p: { radius: OUT, pitchEdge: PITCH, squash, sections: S, tiers, aisle: 0.014 * fx.look.chunk, rim: 0.03 * fx.look.chunk },
    close: { size: (e: number): number => Math.max(0, Math.min(1, (0.95 - e) / 0.4)) },
  });

  // ---- the fans: a body and a head in every seat, in the colour of the section. Sections alternate main and
  // highlight colour so the wave reads as blocks passing.
  fx.sim<Wave>({
    name: 'fans',
    init: () => ({ f: 0, t: 0 }),
    step: (w, dt, t, _rng, io) => run(w, dt, t, io),
    draw: (w, pen, t, io) => {
      const f = now(w, io, t);
      const g = live(t);
      const speed = io.input('speed', P.speed);
      for (const fan of fans.filter((one) => one.thin <= io.density)) {
        const up = lift(fan, f, speed, hold(io));
        const sb = fan.size * g;
        const rise = sb * 1.3 * up;
        pen.mark({ x: fan.x, y: lo(io, fan.y + sb * 0.25 + rise * 0.5), size: sb, sprite: 'mote', color: fan.role, alpha: 1, glow: 0, rand: fan.r });
        pen.mark({ x: fan.x, y: lo(io, fan.y + sb * 1.4 + rise), size: sb * 0.62, sprite: 'mote', color: 'core', alpha: 1, glow: 0, rand: fan.r });
      }
    },
  });

  // ---- camera flashes: little white twinkles that go off all over the stands.
  const slots = calm ? 0 : Math.min(MAX_FLASH, Math.round(P.flashes * fx.intensity));
  fx.sim<Wave>({
    name: 'flashes',
    init: () => ({ f: 0, t: 0 }),
    step: (w, dt, t) => { w.t = t + dt; },
    draw: (w, pen, t, io) => {
      const g = live(t);
      const n = Math.min(slots, Math.round(slots * io.density));
      for (let i = 0; i < n; i += 1) {
        const period = 0.7 + 1.1 * hash01(seed, i, 1);
        const clock = t + period * hash01(seed, i, 2);
        const cycle = Math.floor(clock / period);
        const local = clock - cycle * period;
        const k = local / 0.16;
        const a = hash01(seed, i, cycle, 3) * TAU;
        const rad = rIn + (R - rIn) * (0.1 + 0.85 * hash01(seed, i, cycle, 4));
        const x = Math.cos(a) * rad;
        const y = lo(io, Math.sin(a) * rad * squash + size * 1.2);
        const s = (0.15 + 0.2 * hash01(seed, i, cycle, 5)) * Math.sin(Math.PI * Math.min(1, k)) * g * Math.max(0.8, size * 3) * (k <= 1 ? 1 : 0);
        if (soft && s > 0) pen.mark({ x, y, size: s * 2.2, sprite: 'glow', color: 'core', alpha: 0.5, glow: 1, rand: k });
        if (s > 0) pen.mark({ x, y, size: s, sprite: 'flare', color: 'core', alpha: 1, glow: soft ? 1 : 0, rand: k });
      }
    },
  });

  // ---- the arms: as the wave reaches a fan it stands, throws up both arms and waves its hands; held for a beat,
  // then it drops back into its seat.
  fx.sim<Wave>({
    name: 'arms',
    init: () => ({ f: 0, t: 0 }),
    step: (w, dt, t, _rng, io) => run(w, dt, t, io),
    draw: (w, pen, t, io) => {
      const f = now(w, io, t);
      const g = live(t);
      const speed = io.input('speed', P.speed);
      const reach = arm(io);
      const sway = calm ? 0 : P.sway;
      for (const fan of fans.filter((one) => one.thin <= io.density)) {
        const up = lift(fan, f, speed, hold(io));
        const sb = fan.size * g;
        const shoulderY = fan.y + sb * 0.9 + sb * 1.3 * up;
        const len = reach * up * Math.max(1, sb * 5);
        const wide = Math.max(0.05, sb * 0.34) * up;
        for (const side of up > 0.02 ? ([-1, 1] as const) : []) {
          const wave = Math.sin(t * 9 + fan.r * TAU + (side > 0 ? 1.7 : 0)) * sway;
          const tilt = side * (0.2 + 0.12 * fan.r) + wave * 0.3;
          const dx = Math.sin(tilt) * len;
          const dy = Math.cos(tilt) * len;
          const sx = fan.x + side * sb * 0.55;
          pen.mark({
            x: sx + dx / 2, y: lo(io, shoulderY + dy / 2), size: wide, aspect: Math.max(1, len / 2 / wide), rot: Math.atan2(dy, dx),
            sprite: 'spark', color: 'core', alpha: 1, glow: 0, rand: fan.r,
          });
          pen.mark({ x: sx + dx, y: lo(io, shoulderY + dy), size: sb * 0.45 * up, sprite: 'mote', color: fan.role, alpha: 1, glow: 0, rand: fan.r });
        }
      }
    },
  });

  // ---- confetti: the section the wave has just reached throws some up, and it falls under the game's gravity.
  const hands = (fan: Fan, reach: number): number => fan.y + fan.size * 1.8 + reach * Math.max(1, fan.size * 5);
  const colours: readonly Role[] = ['primary', 'accent', 'core', 'primary', 'accent'];
  fx.sim<Confetti>({
    name: 'cheer',
    init: () => ({ f: 0, t: 0, pieces: [], owed: [], seed }),
    step: (s, dt, t, rng, io) => {
      const speed = io.input('speed', P.speed);
      const before = s.f;
      run(s, dt, t, io);
      const toss = calm ? 0 : Math.round(P.cheer * io.intensity * io.density);
      if (!io.stopped && toss > 0) {
        // Every whole section the front passes in this step throws.
        for (let i = 0; i < waves; i += 1) {
          const off = (i * S) / waves;
          for (let n = Math.floor(before + off) + 1; n <= Math.floor(s.f + off); n += 1) {
            const group = bySection[(((n - 1 - first) % S) + S) % S]!;
            const room = group.length > 0 && s.pieces.length < MAX_PIECES;
            for (let m = 0; m < (room ? toss : 0); m += 1) {
              const fan = group[rng.int(group.length)]!;
              s.pieces.push({
                x: fan.x + rng.range(-0.25, 0.25), y: hands(fan, io.input('arm', P.armHeight)), vx: rng.range(-0.8, 0.8) + 0.15 * (speed - 1),
                vy: rng.range(1.8, 3.4), age: -RISE * rng.range(0.6, 1.2), life: rng.range(1.0, 1.6), r: rng.next(), spin: rng.range(-9, 9),
              });
            }
          }
        }
      }
      const floor = io.floor;
      for (let i = s.pieces.length - 1; i >= 0; i -= 1) {
        const p = s.pieces[i]!;
        p.age += dt;
        const flying = p.age >= 0;
        p.vy -= flying ? 3.4 * io.gravity * dt : 0;
        p.vx += flying ? io.wind * dt : 0;
        p.vx *= 1 - (flying ? 0.8 * dt : 0);
        p.vy *= 1 - (flying ? 0.5 * dt : 0);
        p.x += flying ? p.vx * dt : 0;
        p.y += flying ? p.vy * dt : 0;
        if (flying && floor && p.y < floor.y) {
          p.y = floor.y;
          p.vy = Math.abs(p.vy) * floor.bounce;
          p.vx *= 1 - floor.friction;
        }
        if (p.age > p.life) s.pieces.splice(i, 1);
      }
    },
    draw: (s, pen, t) => {
      const since = Math.max(0, Math.min(STEP, t - s.t));
      for (const p of s.pieces.filter((one) => one.age >= 0)) {
        const k = p.age / p.life;
        const grow = Math.min(1, p.age / 0.08) * Math.min(1, (1 - k) * 4);
        pen.mark({
          x: p.x + p.vx * since, y: p.y + p.vy * since, size: 0.075 * grow, aspect: 1.6, rot: p.r * TAU + p.age * p.spin,
          sprite: 'shard', color: colours[Math.floor(p.r * 5) % 5]!, alpha: soft ? Math.min(1, (1 - k) * 3) : 1, glow: soft ? 0.5 : 0, rand: p.r,
        });
      }
    },
  });

  fx.sound('sweep', { loop: true, volume: 0.4 });
}

export default defineEffect({
  id: 'wind.stadium-crowds',
  title: 'Stadium crowd wave',
  category: 'wind',
  kind: 'wave',
  objects: ['stands'],
  use: 'A stadium crowd does the wave: one section stands and throws its arms up, then the motion runs round the bowl section by section. Place it on the middle of the arena.',
  find: {
    en: ['stadium wave', 'crowd wave', 'mexican wave', 'stadium crowd', 'fans cheering', 'arena crowd', 'stands', 'audience', 'ripple'],
    zh: ['球场人浪', '人浪', '观众席', '体育场', '球迷欢呼', '观众'],
  },
  events: ['buff.attack', 'buff.speed'],
  timing: 'reactive',
  duration: 3,
  release: 0.6,
  attack: 0.25,
  extent: 4.9,
  extentMax: 7.6,
  params: {
    radius: { default: 4.2, min: 2.5, max: 6, about: 'Half the width of the bowl in units; 4.2 is about eight characters across.' },
    sections: { default: 12, min: 6, max: 16, about: 'Sections of seating round the bowl, each standing as one block. Rounded to a whole number.' },
    tiers: { default: 3, min: 2, max: 4, about: 'Rows of seating from the pitch to the top of the stands. Rounded to a whole number.' },
    squash: { default: 0.6, min: 0.4, max: 0.85, about: 'How tall the bowl looks against its width: 0.4 a low oval seen from the side, 0.85 nearly from above.' },
    speed: { default: 1.6, min: 0.5, max: 4, about: 'Sections the wave passes each second; 1.6 is a walking pace. The game can drive this live with handle.set("speed", n).' },
    armHeight: { default: 0.8, min: 0.3, max: 1.6, about: 'How high the arms reach once a fan stands, as a multiple of the default. The game can drive this live with handle.set("arm", n).' },
    hold: { default: 0.8, min: 0.2, max: 1.8, about: 'Seconds a section stays up before it drops back into its seats: more makes a wider band of standing fans.' },
    waves: { default: 1, min: 1, max: 3, about: 'Waves running round the bowl at once. Rounded to a whole number.' },
    sway: { default: 1, min: 0, max: 1.6, about: 'How much the raised hands wave side to side; 0 holds the arms still.' },
    cheer: { default: 4, min: 0, max: 10, about: 'Confetti pieces thrown up by each section as the wave reaches it; 0 for none.' },
    flashes: { default: 6, min: 0, max: 16, about: 'Camera flashes going off in the stands each second; 0 for none.' },
  },
  variants: {
    derby: {
      about: 'A fierce local derby: red and gold stands, a fast wave with high arms, and a storm of flashes and confetti.',
      colors: ['#ff3b3b', '#ffd23b', '#fff4d6'], params: { speed: 2.6, armHeight: 1.2, flashes: 14, cheer: 8, hold: 0.6 },
    },
    slowRoll: {
      about: 'A lazy evening wave: a long, slow roll with a wide band of standing fans and only the odd flash.',
      params: { speed: 0.8, hold: 1.6, armHeight: 0.6, flashes: 2, cheer: 1, sway: 0.5 },
    },
    twin: {
      about: 'Two waves chasing each other round a big bowl with many sections.',
      params: { waves: 2, sections: 16, radius: 5.2, tiers: 4, speed: 2.2 },
    },
    smallClub: {
      about: 'A small ground: a handful of sections and rows, with a quick wave and little confetti.',
      params: { radius: 2.8, sections: 8, tiers: 2, speed: 1.2, cheer: 2, flashes: 3 },
    },
    shakerDrop: {
      about: 'Stadium fans shake bright yellow and pink shakers overhead, then lower them section by section.',
      colors: ['#fbff38', '#ff82bc', '#17254a', '#6385ac'],
      params: { sections: 8, tiers: 2, squash: 0.76, armHeight: 0.58, hold: 0.28, sway: 1.15, waves: 2, speed: 2.4 },
      parts: {
        stands: { colors: ['#345891', '#17315c', '#263f70', '#7b9ad1'] },
        fans: { colors: ['#4a91ce', '#7764c7', '#233456', '#c1d8ff'], size: 1.25 },
        arms: { size: 1.65 }, flashes: { off: true }, cheer: { off: true },
      },
    },
    bare: {
      about: 'Only the crowd and the wave: no camera flashes and no confetti.',
      parts: { flashes: { off: true }, cheer: { off: true } },
    },
  },
  source: 'stadium-crowds/tier-ripple-relay',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
