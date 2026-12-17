// A small light field shared by the two Canvas bridge paths. Rows run down, as on the game's canvas.
import type { LightItem } from '../../core/frame.ts';
import type { VfxOptions } from '../../core/types.ts';

export interface LightAmounts {
  /** Soft light from the bright parts of the effects, 0..1. Default 0.65. */
  bloom?: number;
  /** How much the lights brighten the scene, 0..1. Default 1. Needs sceneImage. */
  relight?: number;
}

export interface LightMap {
  width: number;
  height: number;
  /** Channel maxima, with the strongest channel in alpha. */
  data: Uint8ClampedArray;
  bloom: number;
  relight: number;
}

export type Camera = Pick<DOMMatrix, 'a' | 'b' | 'c' | 'd' | 'e' | 'f'>;
const amount = (n: number | undefined, fallback: number) => n === undefined ? fallback : Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;

/** Allocate no surfaces until there is a light in view. Reuse the field even if the game switches players. */
export function createLightMap(options: boolean | LightAmounts | undefined) {
  if (!options) return;
  const bloom = amount(options === true ? undefined : options.bloom, 0.65);
  const relight = amount(options === true ? undefined : options.relight, 1);
  if (!bloom && !relight) return;
  let data = new Uint8ClampedArray(0);
  return (lights: readonly LightItem[], player: VfxOptions, view: Camera, w: number, h: number, sameSize: boolean): LightMap | undefined => {
    const surface = player.sceneImage && sameSize ? relight : 0;
    if (!lights.length || player.reducedMotion || (!surface && !bloom)) return;
    const width = Math.ceil(w / 4), height = Math.ceil(h / 4);
    const sx = width / w, sy = height / h;
    const a = view.a * sx, b = view.b * sy, c = view.c * sx, d = view.d * sy;
    const det = a * d - b * c;
    if (!det) return;
    const length = width * height * 4;
    let started = false;
    for (const l of lights) {
      if (l.reduced || !(l.radius > 0 && l.intensity > 0)) continue;
      // Bound the transformed disc, then step the inverse camera along each row. Also handles shear and reflections.
      const cx = a * l.x + c * l.y + view.e * sx, cy = b * l.x + d * l.y + view.f * sy;
      const rx = l.radius * Math.hypot(a, c), ry = l.radius * Math.hypot(b, d);
      const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(width, Math.ceil(cx + rx));
      const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(height, Math.ceil(cy + ry));
      if (x1 <= x0 || y1 <= y0) continue;
      if (!started) {
        if (data.length !== length) data = new Uint8ClampedArray(length);
        else data.fill(0);
        started = true;
      }
      const inv = 1 / (det * l.radius), dx = d * inv, dy = -b * inv;
      const peak = 255 * l.intensity / (l.intensity + 0.65);
      for (let y = y0; y < y1; y++) {
        let u = dx * (x0 + 0.5 - cx) - c * inv * (y + 0.5 - cy);
        let v = dy * (x0 + 0.5 - cx) + a * inv * (y + 0.5 - cy);
        let i = 4 * (y * width + x0);
        for (let x = x0; x < x1; x++, i += 4, u += dx, v += dy) {
          const f = 1 - u * u - v * v;
          if (f <= 0) continue;
          const k = peak * f * f;
          data[i] = Math.max(data[i]!, k * l.r);
          data[i + 1] = Math.max(data[i + 1]!, k * l.g);
          data[i + 2] = Math.max(data[i + 2]!, k * l.b);
          data[i + 3] = Math.max(data[i]!, data[i + 1]!, data[i + 2]!);
        }
      }
    }
    if (!started) return;
    // A zoomed-in light or a crowd of lights must not turn into an extra full-screen flash. Keep the brightest
    // local tenth at full strength, tapering the whole field when its integrated coverage exceeds that budget.
    let total = 0;
    for (let i = 3; i < length; i += 4) total += data[i]!;
    if (!total) return;
    const safe = player.flashSafe === false ? 1 : Math.min(1, 0.1 * 255 * width * height / total);
    return { width, height, data, bloom: bloom * safe, relight: surface * safe };
  };
}
