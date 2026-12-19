import { ease, fade, fall, keys, ramp } from '../core/curve.ts';
import { materialPaint, materialShape } from '../core/materials.ts';
import type { Fx } from '../core/types.ts';
import { fireball } from '../shapes/matter.ts';
import { local, part } from './common.ts';
import type { BlockOptions } from './common.ts';
import { smokeLobes } from './smoke.ts';

/** Smoke strength 0..1; rise in radii. A shorter, offset second front keeps the core exposed. */
export function fireBurst(fx: Fx, prefix: string, o: BlockOptions & { smoke?: number; rise?: number; turbulence?: number } = {}) {
  const { r, at, d, x, y, motion, drift } = local(fx, o, 0.88);
  const rise = (o.rise ?? 0.57) * r * motion * fx.look.gravity;
  const angle = fx.rand.angle();
  const smoke = o.smoke ?? 0.81;
  if (smoke > 0) smokeLobes(fx, prefix, { ...o, radius: (o.radius ?? 1) * 0.86, at: at + d * 0.18,
    duration: d * 0.82, rise: (o.rise ?? 0.57) + 0.28, opacity: smoke });
  const name = part(prefix, 'fireball');
  fx.shape(fireball, { name, at, dur: d * 0.77, sheet: 'fireball', ...materialShape('fire'), glow: 0.16,
    size: ramp(0.41 * r, 1.5 * r, fx.reduced ? ease.out : ease.outExpo), rot: angle,
    pos: u => [x + drift(u * 0.77), y + rise * u], alpha: fall(0.63),
    p: { age: ramp(0.02, 1), turbulence: o.turbulence ?? 0.92 } });
  fx.shape(fireball, { name, at: at + d * 0.07, dur: d * 0.52, ...materialShape('fire'), glow: 0.36,
    size: [ramp(0.27 * r, 0.91 * r, ease.outCubic), ramp(0.2 * r, 0.76 * r, ease.out)], rot: angle + 1.8,
    pos: u => [x + 0.14 * r * Math.cos(angle) * u + drift(u * 0.52), y + rise * u * 0.51],
    alpha: fade(0.08, 0.53), p: { age: ramp(0, 0.77), turbulence: 0.68 } });
}

/** One quick flight and one drifting tail. Buoyancy in units/s², count 0..80. */
export function embers(fx: Fx, prefix: string, o: BlockOptions & { count?: number; buoyancy?: number; spread?: number } = {}) {
  const { at, d, r, x, y, motion } = local(fx, o, 1.04);
  const dir = Math.PI / 2 + fx.rand.range(-0.3, 0.3);
  const n = Math.round((o.count ?? 18) * fx.intensity);
  for (const fast of [true, false]) {
    const speed = (fast ? 4.2 : 1.6) * r * motion / d;
    fx.sprites({ name: part(prefix, 'embers'), at: at + (fast ? 0 : 0.14 * d), sprite: fast ? 'spark' : 'mote', sheet: 'ember',
      flight: { from3d: { shape: 'sphere', at: [x, y, 0], r: 0.49 * r }, tilt: fast ? 0.18 : -0.13,
        dragZ: 1.8 / d, flowZ: 0.33 * r * motion / d },
      count: fast ? Math.round(n * 0.4) : n - Math.round(n * 0.4), emit: d * (fast ? 0.17 : 0.31),
      life: [0.29 * d, 0.55 * d], from: { shape: 'disc', at: [x, y], r: 0.49 * r }, dir, spread: o.spread ?? 3.6,
      speed: [0.42 * speed, speed], gravity: -(o.buoyancy ?? 3.7 * r / (d * d)) * motion, drag: 1.8 / d,
      size: [0.036 * r, 0.079 * r], sizeOver: keys([0, 0.42], [0.17, 1], [0.68, 0.66], [1, 0]),
      velocityStretch: fast ? 0.36 : 0, color: materialPaint('embers'), glow: 0.78, alphaOver: fall(0.63) });
  }
}
