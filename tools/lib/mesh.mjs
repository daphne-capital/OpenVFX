import { meshGeometry } from '../../core/mesh-geometry.ts';

/** Exact projected bounds, and the same box-area × alpha proxy the gate uses for shapes. */
export function* meshBoxes(item) {
  const g = meshGeometry(item.geometry), a = item.instances;
  for (let j = 0; j < a.length; j += 12) {
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    for (let i = 0; i < g.length; i += 6) {
      const x = a[j + 3] + a[j] * g[i] + a[j + 4] * g[i + 1] + a[j + 8] * g[i + 2];
      const y = a[j + 7] + a[j + 1] * g[i] + a[j + 5] * g[i + 1] + a[j + 9] * g[i + 2];
      left = Math.min(left, x); right = Math.max(right, x);
      bottom = Math.min(bottom, y); top = Math.max(top, y);
    }
    const w = (right - left) / 2, h = (top - bottom) / 2;
    yield { x: left + w, y: bottom + h, w, h, energy: 4 * w * h * item.alpha * (1 - item.erode) };
  }
}

export function meshWeight(item) {
  let total = 0;
  for (const box of meshBoxes(item)) total += box.energy;
  return total;
}
