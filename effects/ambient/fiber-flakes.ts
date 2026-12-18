import { clamp01, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, RngLike } from '../../core/index.ts';

type Controls = 'density' | 'width' | 'flakeSize' | 'length' | 'fallSpeed' | 'sway' | 'fray' | 'bank';

type Tuft = {
  x: number; y: number; vx: number; vy: number; phase: number; turn: number;
  radius: number; age: number; rest: number; drag: number; lean: number;
};

function drift(fx: Fx<Controls>, calm: boolean) {
  const { density, width, flakeSize, length, fallSpeed, sway, fray, bank } = fx.p;
  const half = width / 2;
  const breeze = sway * (calm ? 0.23 : 1);
  const speed = fallSpeed * (calm ? 0.45 : 1);
  const top = 2.55;
  const lip = (x: number) => -2.36 + bank * (0.77 + 0.17 * Math.sin(x * 2.2) + 0.09 * Math.cos(x * 4.6));
  const close = { size: keys([0, 1], [0.38, 0]) };
  const amount = density * fx.intensity * width / 5.6;

  // Two overlapping, tapered drifts give a soft, uneven edge to the landing surface.
  for (const front of [false, true]) {
    fx.ribbon({
      name: 'bank', segments: 48,
      width: u => bank * (front ? 0.39 : 0.87) * (1 + (calm ? 0.03 : 0.09) * Math.sin(TAU * u)),
      path(s, u) {
        const x = (s - 0.5) * width;
        const ripple = bank * breeze * 0.12 * Math.sin(TAU * (s * 3 - u));
        return [x, front ? lip(x) - bank * 0.15 + ripple : (lip(x) - 2.36 + ripple) / 2];
      },
      taper(s) {
        const depth = front ? 1 : (lip((s - 0.5) * width) + 2.36) / (bank * 0.87);
        return depth * Math.min(1, 5 * s, 5 * (1 - s)) * (1 - 0.77 * clamp01(1 - 2 * bank) * Math.sin(s * 5 * Math.PI) ** 4);
      },
      color: front ? ['primary', 'core', 'primary'] : ['secondary', 'primary', 'secondary'], glow: 0,
      close: { ...close, alpha: keys([0, 1], [0.24, 1], [0.38, 0]) },
    });
  }

  // Small fibres roll edge-on independently, with shorter fragments further back.
  for (const far of [true, false]) {
    const size = flakeSize * (far ? 0.25 : 0.32) * (1 + fx.look.edge * 0.4);
    fx.sprites({
      name: far ? 'flecks' : 'threads', sprite: far ? 'shard' : 'streak',
      rate: amount * (far ? 9 : 7), life: 4,
      from: { shape: 'box', w: width * 0.95, h: 2.9, at: [0, 1.22] },
      gravity: speed * (far ? 3 : 4.2), drag: 3.5,
      wobble: { amp: breeze * (far ? 0.4 : 0.7), freq: far ? 0.47 : 0.33 },
      size: [size * 0.67, size * 1.18], aspect: far ? [1.3, 2.5] : [3 * length, 5 * length],
      rot: [-1.5, 1.5], spin: [-breeze, breeze], glow: 0,
      color: far ? ['secondary', 'primary', 'secondary'] : ['accent', 'accent', 'primary'],
      sizeOver: keys([0, 0], [0.11, 1], [0.78, 1], [1, 0]), close,
      each(p) {
        p.size *= clamp01((half - Math.abs(p.x)) * 4) * clamp01((p.y - lip(p.x)) * 4);
        p.rot += breeze * Math.sin(p.age * 3 + p.r[1] * TAU);
      },
    });
  }

  // Each tuft carries a ragged fan of slivers. Broadside catches more air than edge-on;
  // on contact the fan lies flat and the wind stops carrying it sideways.
  function spawn(rng: RngLike, y: number): Tuft {
    return {
      x: rng.range(-half * 0.9, half * 0.9), y, vx: 0, vy: 0, phase: rng.angle(),
      turn: rng.range(1.5, 3.3) * rng.sign() * (calm ? 0.32 : 1),
      radius: flakeSize * rng.range(0.87, 1.35) * (1 + 0.46 * fx.look.edge), age: 0, rest: 0,
      drag: rng.range(2.3, 3.5), lean: rng.range(-0.75, 0.75),
    };
  }
  const body = fx.recoloured('tufts') ? 'primary' : 'core';
  const count = Math.min(100, Math.ceil(amount * 21));
  fx.sim({
    name: 'tufts',
    init: rng => Array.from({ length: count }, () => spawn(rng, rng.range(-2, top))),
    step(tufts, dt, t, rng, io) {
      const floor = io.floor;
      for (let i = 0; i < tufts.length; i++) {
        const f = tufts[i]!;
        f.age += dt;
        f.phase += dt * f.turn;
        const drag = f.drag + 1.4 * Math.cos(f.phase) ** 2;
        f.vx += dt * (io.wind + breeze * 4 * Math.sin(f.phase) - drag * f.vx);
        f.vy += dt * (-4 * speed * io.gravity + fx.look.lift - drag * f.vy);
        f.x += dt * f.vx;
        f.y += dt * f.vy;
        const surface = floor ? floor.y : lip(f.x);
        if (f.y < surface && f.vy <= 0) {
          f.y = surface;
          f.vy *= -(floor?.bounce ?? 0);
          f.vx *= 1 - (floor?.friction ?? 0.95);
          f.rest += dt;
        }
        if (!io.stopped && (f.rest > 0.82 || Math.abs(f.x) > half || f.y > top + 0.3 || f.age > 12)) {
          tufts[i] = spawn(rng, io.gravity < 0 ? -2.1 : top);
        }
      }
    },
    draw(tufts, pen, t, io) {
      const n = Math.round(tufts.length * io.density);
      for (let i = 0; i < n; i++) {
        const f = tufts[i]!;
        const settle = clamp01(f.rest * 6);
        const edge = clamp01((half - Math.abs(f.x)) * 3) * clamp01((top + 0.3 - f.y) * 3);
        const radius = f.radius * edge * clamp01(f.age * 4) * clamp01((0.82 - f.rest) * 2.4)
          * clamp01(12 - f.age) * clamp01(1 - io.sinceStop * 2.4);
        const angle = (f.lean + 0.88 * Math.sin(f.phase)) * (1 - settle);
        const spread = fray * (0.62 + 0.38 * Math.cos(f.phase)) * (1 - 0.6 * settle);
        const dx = Math.cos(angle), dy = Math.sin(angle);
        for (let j = -1; j <= 1; j++) {
          const cross = j * spread * 0.44;
          const along = j * f.lean * 0.84;
          if (radius > 0) pen.mark({
            x: f.x + radius * (along * dx - cross * dy), y: f.y + radius * (along * dy + cross * dx),
            sprite: j === 0 ? 'streak' : 'petal', size: radius * (j === 0 ? 0.44 : 0.29),
            rot: angle + j * spread * 0.36, aspect: length * (j === 0 ? 2.68 : 4.7),
            color: j < 0 ? 'secondary' : j === 0 ? body : 'accent', glow: 0,
          });
        }
      }
    },
  });
  fx.sound('rain', { loop: true, volume: 0.09 * density, pitch: 0.62 });
}

export default defineEffect({
  id: 'ambient.fiber-flakes', title: 'Falling dry fiber flakes', category: 'ambient',
  use: 'Center over a patch of ground where pale tufts shed from dry cloth or plant stalks and settle in the breeze.',
  find: {
    en: ['falling dry pale fiber flakes', 'floating lint', 'frayed cotton tufts', 'airborne fibres', 'plant fluff drifting down'],
    zh: ['干燥浅色纤维飘落', '漂浮的棉絮', '飞絮', '绒毛飘落'],
  },
  events: ['ambient.dust'], timing: 'sustained', duration: 4, release: 0.85,
  extent: 3.15, extentMax: 4.1, kind: 'motes', objects: ['bank'],
  params: {
    density: { default: 1, min: 0.48, max: 1.8, about: 'Amount of loose fibre in the air.' },
    width: { default: 5.6, min: 3.4, max: 7.2, about: 'Width of the falling curtain in units.' },
    flakeSize: { default: 0.155, min: 0.11, max: 0.21, about: 'Size of the tufts and loose shreds.' },
    length: { default: 1, min: 0.7, max: 1.45, about: 'Length of individual strands relative to their width.' },
    fallSpeed: { default: 1.25, min: 0.78, max: 1.95, about: 'How quickly dry flakes sink in still air.' },
    sway: { default: 0.58, min: 0.12, max: 1.1, about: 'Sideways flutter in the passing breeze.' },
    fray: { default: 1, min: 0.42, max: 1.65, about: 'How far the split ends of each tuft open.' },
    bank: { default: 0.11, min: 0.05, max: 0.62, about: 'Depth of the soft ridge where tufts settle.' },
  },
  variants: {
    snowDrift: {
      about: 'Dry straw fibres drift onto a thick blue-white bank of snow.',
      colors: ['#dfbb7e', '#986c45', '#fff1cd'], parts: { bank: { colors: ['#d4edff', '#8baace', '#ffffff'] } },
      params: { bank: 0.55, length: 1.3, sway: 0.83, fallSpeed: 0.93 },
    },
    cotton: {
      about: 'Plump cotton lint floats lazily in a quiet room.',
      colors: ['#f1e5d7', '#bba8a2', '#fffaf1'], params: { fray: 1.45, length: 0.72, flakeSize: 0.2, density: 0.7 },
      speed: 0.72,
    },
    husks: {
      about: 'A brisk shower of narrow golden husks falls from harvested grain.',
      colors: ['#e4ac47', '#99602a', '#fff0ad'], params: { density: 1.55, fallSpeed: 1.9, length: 1.4, fray: 0.48 },
    },
  },
  build: fx => drift(fx, false), reduced: fx => drift(fx, true),
});
