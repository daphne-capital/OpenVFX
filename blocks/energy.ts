import { ease, fade, fall, keys, ramp } from '../core/curve.ts';
import { materialPaint, materialShape } from '../core/materials.ts';
import type { Fx, Vec2 } from '../core/types.ts';
import { glow, ring } from '../shapes/basic.ts';
import { core, splash } from '../shapes/matter.ts';
import { local, part } from './common.ts';
import type { BlockOptions } from './common.ts';

export interface ArcOptions extends BlockOptions {
  /** Height and width in units, bend 0..0.4 of height, forks 0..5, contact in seconds after start. */
  height?: number; width?: number; bend?: number; forks?: number; contact?: number;
}

/** A single seeded channel. Branches start on actual vertices and die above the floor. */
export function electricArc(fx: Fx, prefix: string, o: ArcOptions = {}) {
  const { at, d, r, k, x, y, motion } = local(fx, o, 0.46);
  const height = (o.height ?? 3.5) * k;
  const width = (o.width ?? 0.1) * k * (1.12 + fx.look.solid * 0.48);
  const bend = (o.bend ?? 0.22) * height;
  const contact = Math.max(0, Math.min(d * 0.6, o.contact ?? 0.18 * d));
  const lag = contact / d;
  const soft = 1 - fx.look.solid;
  const phase = fx.rand.angle();
  const steps = 16;
  const points: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const jag = fx.rand.range(-0.37, 0.37);
    const dx = (1 - s) * 0.71 + Math.sin(s * 9 + phase) * Math.sin(s * Math.PI) * 0.42 + jag;
    points.push(i === steps ? [x, y] : [x + bend * dx, y + height * (1 - s + (i ? fx.rand.range(-0.039, 0.039) : 0))]);
  }
  function along(path: Vec2[], s: number): Vec2 {
    const place = s * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(place));
    const a = path[i]!, b = path[i + 1]!;
    return [a[0] + (b[0] - a[0]) * (place - i), a[1] + (b[1] - a[1]) * (place - i)];
  }
  const paint = materialShape('lightning');
  const current = keys([0, 0.24], [lag, 1], [0.67, 0.61], [1, 0]);
  fx.shape(glow, { name: part(prefix, 'pool'), space: 'ground', at, dur: d, pos: [x, y], size: [r, 0.38 * r],
    ...paint, glow: 0.86, alpha: u => (0.54 + motion * 0.35) * current(u) });
  const branches = Math.max(0, Math.min(5, Math.round(o.forks ?? 3)));
  for (let i = 0; i < branches; i++) {
    const root = 3 + i * 2;
    const start = points[root]!;
    const run = height * (i % 2 ? 1 : -1) * fx.rand.range(0.21, 0.37);
    const path: Vec2[] = [start];
    const drop = Math.min((start[1] - y) * 0.74, height * fx.rand.range(0.16, 0.35));
    for (let j = 1; j <= 6; j++) path.push([start[0] + run * (j / 6 + fx.rand.range(-0.12, 0.12)),
      start[1] - drop * (j / 6 + fx.rand.range(-0.13, 0.13))]);
    const delay = contact * root / steps;
    fx.ribbon({ name: part(prefix, 'forks'), at: at + delay, dur: d * 0.72 - delay, segments: 6, path: s => along(path, s),
      head: u => Math.min(1, u * 4), width: width * 1.04, taper: s => 1 - s, alpha: fall(0.36),
      color: materialPaint('lightning'), glow: 0.75 });
  }
  const channel = { name: part(prefix, 'bolt'), at, dur: d, segments: steps, path: (s: number) => along(points, s),
    taper: (s: number) => 0.64 + 0.48 * s, head: (u: number) => lag ? Math.min(1, u / lag) : 1 };
  if (soft > 0) fx.ribbon({ ...channel, width: width * 5.4, color: paint.color3, material: 'lightning', glow: 1,
    alpha: u => 0.33 * soft * current(u) });
  fx.ribbon({ ...channel, width: width * 2.12, color: paint.color2, material: 'lightning', glow: 0.74, alpha: current });
  fx.ribbon({ ...channel, width: width, color: paint.color, material: 'lightning', glow: 1, alpha: current });
  fx.shape(core, { name: part(prefix, 'contact'), sheet: 'energy', at: at + contact, dur: (d - contact) * 0.71,
    pos: [x, y], size: ramp(0.27 * r, 0.57 * r, ease.out), ...paint, glow: 0.71, alpha: fall(0.26),
    p: { radius: ramp(0.53, 0.09), corona: ramp(0.76, 0.12), speed: motion } });
}

/** A standing lip and separated ballistic beads. Lift 0.4..1.5, count 0..48. */
export function waterCrown(fx: Fx, prefix: string, o: BlockOptions & { lift?: number; count?: number } = {}) {
  const { at, d, r, x, y, motion } = local(fx, o, 0.71);
  const lift = o.lift ?? 1;
  const tilt = fx.rand.range(-0.12, 0.12);
  fx.shape(splash, { name: part(prefix, 'crown'), sheet: 'crown', at, dur: d * 0.8, pos: [x, y + r * 0.63],
    size: r, rot: tilt, ...materialShape('water'), alpha: fall(0.77), glow: 0.12,
    p: { age: ramp(0, 1), lift: lift * motion, spread: 1 } });
  fx.sprites({ name: part(prefix, 'droplets'), sheet: 'droplets', sprite: 'drop', at: at + 0.1 * d, emit: 0.1 * d,
    count: (o.count ?? 13) * fx.intensity, from: { shape: 'box', at: [x, y + 0.12 * r], w: 0.66 * r, h: 0.13 * r },
    life: [0.54 * d, 0.8 * d], dir: Math.PI / 2 + tilt, spread: 1.53, speed: [3.1 * r * lift * motion / d, 5.6 * r * lift * motion / d],
    gravity: 12.5 * r * motion / (d * d), size: [0.038 * r, 0.092 * r], sizeOver: fall(0.61), rot: 'velocity',
    velocityStretch: 0.12, color: materialPaint('water'), glow: 0.26 });
}

/** A low ellipse, two streams at the sides and one sign above the player. Height in units, count 0..48. */
export function healingRise(fx: Fx, prefix: string, o: BlockOptions & { height?: number; count?: number } = {}) {
  const { at, d, r, x, y, motion, k } = local(fx, o, 1.45);
  const h = (o.height ?? 2.1) * k;
  const tilt = fx.rand.range(-0.09, 0.09);
  fx.shape(ring, { name: part(prefix, 'circle'), space: 'ground', at, dur: d, pos: [x, y], size: [1.21 * r, 0.46 * r],
    ...materialShape('holy'), glow: 0.4, alpha: fade(0.12, 0.34), p: { radius: ramp(0.55, 0.8, ease.outCubic), width: 0.075 + 0.092 * fx.look.solid } });
  for (const side of [-1, 1]) {
    fx.sprites({ name: part(prefix, 'motes'), sprite: 'mote', at, count: 0.5 * (o.count ?? 14) * fx.intensity, emit: d * 0.45,
      from: { shape: 'box', at: [x + 0.76 * r * side, y], w: 0.29 * r, h: 0.11 * r }, dir: Math.PI / 2 + tilt, spread: 0.28,
      speed: [0.95 * h * motion / d, 1.61 * h * motion / d], gravity: -0.76 * h * motion / (d * d), life: [d * 0.32, d * 0.55],
      size: [r * 0.044, r * 0.091], sizeOver: fade(0.18, 0.5), color: materialPaint('holy'), glow: 0.68 });
  }
  const name = part(prefix, 'sign');
  fx.shape(glow, { name, sheet: 'energy', at: at + 0.14 * d, dur: 0.86 * d, pos: [x, y + h], size: 0.65 * r,
    ...materialShape('holy'), glow: 0.62, alpha: fade(0.18, 0.43) });
  fx.sprites({ name, sprite: 'cross', at: at + 0.14 * d, count: 1, life: 0.86 * d, speed: 0, rot: 0,
    from: { shape: 'point', at: [x, y + h] }, size: 0.33 * r, sizeOver: fade(0.15, 0.3), color: materialPaint('holy'), glow: 0.26 });
}
