import { ease, fade, keys, ramp } from '../core/curve.ts';
import { materialPaint, materialShape } from '../core/materials.ts';
import type { Fx } from '../core/types.ts';
import { billow, flow } from '../shapes/matter.ts';
import { local, part } from './common.ts';
import type { BlockOptions } from './common.ts';

export interface SmokeOptions extends BlockOptions {
  /** 2..7 overlapping folds; spread 0..2, rise -1..2 radii, opacity 0..1. */
  lobes?: number; spread?: number; rise?: number; opacity?: number;
}

/** A low, heavy shoulder, a high torn pocket and smaller outriders. Keep the centre open for a hot layer. */
export function smokeLobes(fx: Fx, prefix: string, o: SmokeOptions = {}) {
  const { r, at, d, x, y, motion, drift } = local(fx, o, 1.05);
  const count = Math.max(2, Math.min(7, Math.round(o.lobes ?? 4)));
  const lean = fx.rand.range(-0.23, 0.23);
  const rise = (o.rise ?? 0.54) * motion * fx.look.gravity;
  const side = lean < 0 ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const lag = i === 0 ? 0 : fx.rand.range(0.035, 0.17);
    const dx = (i % 2 ? -side : side) * (i < 2 ? 0.37 : 0.72) * fx.rand.range(0.74, 1.28) * (o.spread ?? 1);
    const dy = i === 0 ? 0.31 : fx.rand.range(-0.25, 0.16);
    const size = r * (i < 2 ? 0.86 : 0.49) * fx.rand.range(0.87, 1.17);
    const angle = fx.rand.range(-0.44, 0.44);
    const alpha = fade(0.16, 0.48);
    fx.shape(billow, { name: part(prefix, 'smoke'), at: at + lag * d, dur: d * (1 - lag),
      sheet: i === 0 ? 'rolling-smoke' : 'puff', ...materialShape('smoke'), glow: 0,
      pos: u => [x + r * (dx * ease.outCubic(u) + lean * u) + drift(u), y + r * (dy * ease.out(u) + rise * u)],
      size: ramp(0.23 * size, 1.25 * size, ease.outCubic), rot: ramp(angle, angle + dx * motion * 0.48),
      alpha: u => alpha(u) * (o.opacity ?? 0.82),
      p: { age: ramp(0.05, 1), light: -1.57 - dx, relief: 0.83 } });
  }
}

/** A slow column with a turbulent head and a narrow feed. Height in radii, count 1..40. */
export function risingPlume(fx: Fx, prefix: string, o: BlockOptions & { height?: number; count?: number } = {}) {
  const { at, d, r, x, y, motion, drift } = local(fx, o, 1.6);
  const h = (o.height ?? 2.2) * r * motion * fx.look.gravity;
  const lean = fx.rand.range(-0.34, 0.34) * r;
  fx.shape(billow, { name: part(prefix, 'plume'), sheet: 'plume', at, dur: d, ...materialShape('smoke'),
    pos: u => [x + lean * u + drift(u), y + h * ease.out(u) * 0.76], glow: 0,
    size: ramp(0.38 * r, 1.24 * r, ease.out), alpha: fade(0.23, 0.43), p: { age: ramp(0, 1), light: -1.2 } });
  fx.sprites({ name: part(prefix, 'feed'), sprite: 'puff', at, count: (o.count ?? 9) * fx.intensity, emit: 0.42 * d,
    from: { shape: 'disc', at: [x, y], r: 0.24 * r }, life: [0.4 * d, 0.58 * d], dir: Math.PI / 2, spread: 0.68,
    speed: [0.54 * r / d, 0.96 * r / d], gravity: -4.6 * (o.height ?? 2.2) * r * motion / (d * d),
    size: [r * 0.19, r * 0.35], sizeOver: ramp(0.32, 1.5), alphaOver: fade(0.15, 0.46), color: materialPaint('smoke'), glow: 0 });
}

/** Split steam threads: height 0.5..4 radii, curl 0..1. */
export function steamWisp(fx: Fx, prefix: string, o: BlockOptions & { height?: number; curl?: number } = {}) {
  const { at, d, r, x, y, motion, drift } = local(fx, o, 1.25);
  const h = (o.height ?? 1.6) * r;
  const phase = fx.rand.angle();
  for (const side of [-1, 1]) {
    const lag = side < 0 ? 0 : 0.14;
    const baked = fx.look.pictures?.[side < 0 ? 'steam' : 'wisp'];
    fx.shape(flow, { name: part(prefix, side < 0 ? 'steam' : 'wisp'), sheet: side < 0 ? 'steam' : 'wisp',
      at: at + d * lag, dur: d * (1 - lag), ...materialShape('steam'), glow: 0.08, alpha: fade(0.21, 0.55),
      size: baked ? ramp(h * 0.28, h * 0.78, ease.out) : [ramp(h * 0.28, h * 0.78, ease.out), ramp(r * 0.24, r * 0.64)],
      pos: u => [x + drift(u) + r * side * (0.16 + (o.curl ?? 0.32) * Math.sin(phase + u * 5) * u),
        y + h * (0.22 + motion * fx.look.gravity * u * 0.92)],
      rot: baked ? 0 : Math.PI / 2 + 0.12 * side,
      p: { width: 0.62, speed: 0.7 * motion, erosion: keys([0, 0.7], [0.25, 0.15], [1, 1]) } });
  }
}
