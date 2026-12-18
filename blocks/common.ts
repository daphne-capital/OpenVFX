import type { Fx, Vec2 } from '../core/types.ts';

/** Distances are effect units, times are seconds. Empty prefix keeps short part names. */
export interface BlockOptions {
  at?: number;
  duration?: number;
  radius?: number;
  pos?: Vec2;
}

export function part(prefix: string, name: string): string {
  return prefix ? prefix + name.charAt(0).toUpperCase() + name.slice(1) : name;
}

export function local(fx: Fx, options: BlockOptions, duration: number) {
  const k = Math.sqrt(fx.intensity);
  const r = Math.max(0.01, options.radius ?? 1) * k;
  const at = Math.max(0, options.at ?? 0);
  const d = Math.max(0.01, options.duration ?? duration);
  const [x, y] = options.pos ?? [0, 0];
  const motion = fx.reduced ? 0.48 : 1;
  const drift = (u: number) => 0.5 * fx.look.wind * (u * d) ** 2 * motion;
  return { k, r, at, d, x, y, motion, drift };
}
