import { ease, fade, fall, keys, ramp } from '../core/curve.ts';
import { materialPaint, materialShape } from '../core/materials.ts';
import type { Material } from '../core/materials.ts';
import type { Fx } from '../core/types.ts';
import { glow } from '../shapes/basic.ts';
import { core, scorch, shockfront } from '../shapes/matter.ts';
import { local, part } from './common.ts';
import type { BlockOptions } from './common.ts';

export interface SprayOptions extends BlockOptions {
  /** 0..96 particles; speed in units/s, gravity in units/s², angles in radians. */
  count?: number; speed?: number; gravity?: number; dir?: number; spread?: number;
  width?: number; material?: Material; name?: string;
}

/** Three unequal jets, not a wheel of evenly spaced rays. */
export function sparkStreaks(fx: Fx, prefix: string, o: SprayOptions = {}) {
  const { at, d, r, k, x, y, motion } = local(fx, o, 0.56);
  const n = Math.round((o.count ?? 24) * fx.intensity);
  const speed = (o.speed ?? 10 * r) * motion;
  const width = (o.width ?? 0.062) * k;
  const span = o.spread ?? 4.7;
  const tilt = fx.rand.range(-0.09, 0.09);
  const first = Math.round(n * 0.46), second = Math.round(n * 0.31);
  for (const [offset, count, power] of [[-0.31, first, 1], [0.26, second, 0.84], [0.06, n - first - second, 0.63]] as const) {
    const top = speed * power * fx.rand.range(0.92, 1.13);
    fx.sprites({ name: part(prefix, o.name ?? 'sparks'), at, count, sprite: 'spark', from: { shape: 'point', at: [x, y] },
      flight: { from3d: { shape: 'sphere', at: [x, y, 0], r: 0.025 * r }, tilt: offset * 1.4, dragZ: 1.09 / d },
      emit: d * 0.08, life: [0.55 * d, 0.92 * d], dir: (o.dir ?? Math.PI / 2) + (offset + tilt) * span,
      spread: span * 0.26, speed: [0.68 * top, top], drag: 1.09 / d, gravity: (o.gravity ?? 9 * r) * motion,
      size: [0.52 * width, width], sizeOver: fall(0.19), rot: 'velocity', aspect: fx.reduced ? 1.45 : 2.2,
      velocityStretch: { amount: 0.52, max: 5.6 }, color: materialPaint(o.material ?? 'embers'), glow: 0.88 });
  }
}

/** Angular, spinning chips with a smaller trailing fraction. */
export function debrisChips(fx: Fx, prefix: string, o: SprayOptions = {}) {
  const { at, d, r, k, x, y, motion } = local(fx, o, 0.68);
  const speed = (o.speed ?? 6.4 * r) * motion;
  const width = (o.width ?? 0.086) * k;
  const dir = (o.dir ?? Math.PI / 2) + fx.rand.range(-0.11, 0.11);
  const n = Math.round((o.count ?? 14) * fx.intensity);
  for (const large of [true, false]) {
    const w = large ? width : width * 0.54;
    fx.sprites({ name: part(prefix, o.name ?? 'chips'), at, count: large ? Math.ceil(n / 3) : n - Math.ceil(n / 3),
      emit: 0.08 * d, life: [0.59 * d, 0.92 * d], sprite: 'shard', from: { shape: 'point', at: [x, y] },
      flight: { from3d: { shape: 'sphere', at: [x, y, 0], r: 0.025 * r }, path: 'debris', pathScale: r },
      speed: [0.63 * speed, speed * (large ? 0.93 : 1.21)], dir, spread: o.spread ?? 2.48, drag: 0.72 / d,
      gravity: (o.gravity ?? 14 * r) * motion, rot: [0, 6.28], spin: [-11 * motion, 11 * motion],
      size: [w * 0.64, w], aspect: [1.32, 2.45], sizeOver: fall(0.54), color: materialPaint(o.material ?? 'earth'), glow: 0.05 });
  }
}

/** An expanding crest with a delayed inner reflection. Depth 0.2..1, width 0.01..0.12. */
export function shockRing(fx: Fx, prefix: string, o: BlockOptions & { width?: number; depth?: number; material?: Material } = {}) {
  const { at, d, r, x, y } = local(fx, o, 0.48);
  const depth = o.depth ?? 0.54;
  const angle = fx.rand.angle();
  for (const echo of [false, true]) {
    const size = r * (echo ? 0.81 : 1.08);
    fx.shape(shockfront, { name: part(prefix, echo ? 'echo' : 'ring'), space: 'ground', at: at + (echo ? d * 0.13 : 0),
      dur: d * (echo ? 0.87 : 1), pos: [x, y], size: [size, size * depth], rot: Math.sin(angle) * 0.04,
      sheet: echo ? undefined : 'shock', ...materialShape(o.material ?? 'lightning'), glow: echo ? 0.12 : 0.56,
      alpha: echo ? u => 0.42 * (1 - u) : fall(0.44), p: { radius: ramp(fx.reduced ? 0.44 : 0.12, 0.88, ease.outCubic),
        width: ramp((o.width ?? 0.056) * (echo ? 0.5 : 1), 0.008), breakup: ramp(0.04, 1) } });
  }
}

/** Low outflow over a scar. Depth 0.2..1; heat 0..1, count 0..48. */
export function dustRing(fx: Fx, prefix: string, o: BlockOptions & { heat?: number; count?: number; depth?: number } = {}) {
  const { at, d, r, x, y, motion } = local(fx, o, 0.97);
  const depth = o.depth ?? 0.52;
  fx.shape(scorch, { name: part(prefix, 'scorch'), space: 'ground', at, dur: d, pos: [x, y], size: [0.8 * r, 0.8 * r * depth],
    rot: fx.rand.range(-0.18, 0.18), ...materialShape('earth'), glow: 0, alpha: fall(0.45), p: { heat: ramp(o.heat ?? 0.54, 0) } });
  fx.shape(shockfront, { name: part(prefix, 'dust'), sheet: 'dust-ring', space: 'ground', at, dur: d * 0.7, pos: [x, y],
    size: [r, r * depth], ...materialShape('earth'), glow: 0, alpha: fall(0.22),
    p: { radius: ramp(0.23, 0.87, ease.out), width: ramp(0.092, 0.018), breakup: ramp(0.42, 1) } });
  fx.sprites({ name: part(prefix, 'dust'), at, sprite: 'puff', sheet: 'dust', space: 'ground', count: (o.count ?? 13) * fx.intensity,
    from: { shape: 'ring', r: 0.14 * r, at: [x, y] }, speed: [1.8 * r * motion / d, 2.8 * r * motion / d], drag: 2.9 / d,
    emit: 0.085 * d, life: [0.43 * d, 0.76 * d], size: [r * 0.13, r * 0.28], sizeOver: ramp(0.36, 1.24),
    alphaOver: fade(0.12, 0.73), color: materialPaint('earth'), glow: 0,
    each: p => { p.y = y + (p.y - y) * depth; } });
}

/** A local flash, never a screen post. Brightness 0..3. */
export function flashLight(fx: Fx, prefix: string, o: BlockOptions & { brightness?: number; material?: Material } = {}) {
  const { at, d, r, x, y, motion } = local(fx, o, 0.32);
  const material = o.material ?? 'fire';
  const strength = (o.brightness ?? 1) * motion;
  const name = part(prefix, 'flash');
  fx.shape(glow, { name, at, dur: d, pos: [x, y], size: ramp(0.58 * r, 1.6 * r, ease.out), ...materialShape(material),
    glow: 1, alpha: u => 0.64 * strength * (1 - u) ** 2 });
  fx.shape(core, { name, at, dur: d * 0.58, pos: [x, y], size: ramp(0.42 * r, r, ease.out), rot: fx.rand.angle(),
    ...materialShape(material), glow: 0.72, alpha: u => strength * (1 - u * u),
    p: { radius: keys([0, 0.44], [0.28, 0.62], [1, 0.03]), corona: ramp(0.95, 0.15), speed: motion } });
  fx.light({ name: part(prefix, 'light'), at, dur: d, pos: [x, y], radius: 3.7 * r,
    color: materialShape(material).color2, intensity: u => 2.1 * strength * (1 - u) ** 2 });
}
