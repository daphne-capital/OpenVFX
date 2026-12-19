// What a field (fx.field: many particles advanced on the GPU) draws, for the gate's measures. A field is one frame
// item, not CPU marks, so each measure that walks a frame's marks must ask here or it does not see the field at all.
// The first particles of the stream, which are the Canvas fallback's own reference (render/canvas2d/field.ts), stand
// for all of them: each is weighted by how many particles it stands for.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIELD_PATH_NAMES, decodeFieldPath } from '../../core/field-paths.ts';
import { Frame } from '../../core/frame.ts';
import { CANVAS_FIELD_LIMIT, fieldMarks } from '../../render/canvas2d/field.ts';

// Lazy getters: the gate reads a pair only when a live field actually requests it.
export const fieldPaths = {};
for (const name of FIELD_PATH_NAMES) {
  let cached;
  Object.defineProperty(fieldPaths, name, { get() {
    const base = join(import.meta.dirname, '..', '..', 'paths', name);
    return cached ??= decodeFieldPath(name, JSON.parse(readFileSync(`${base}.json`, 'utf8')), readFileSync(`${base}.bin`));
  } });
}

const MARK = 20;
const SCRATCH = new Frame();

/**
 * The field as points: `points` is one `{ x, y, alpha, energy, r, g, b }` per sampled particle (energy is area x
 * alpha x the number of particles it stands for, the measure the gate uses for marks), `count` the particles the
 * field draws, `bad` the sampled particles whose place or alpha is not a number.
 */
export function fieldPoints(item) {
  fieldMarks(item, SCRATCH);
  const m = SCRATCH.marks;
  const share = item.count / Math.max(1, Math.min(CANVAS_FIELD_LIMIT, item.count));
  const points = [];
  let bad = 0;
  for (let i = 0; i < SCRATCH.markCount; i += 1) {
    const o = i * MARK;
    const alpha = m[o + 15];
    if (!Number.isFinite(alpha) || !Number.isFinite(m[o]) || !Number.isFinite(m[o + 1]) || !Number.isFinite(m[o + 2])) {
      bad += 1;
      continue;
    }
    const energy = Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * alpha * share;
    points.push({ x: m[o], y: m[o + 1], alpha, energy: Number.isFinite(energy) ? energy : 0, r: m[o + 12], g: m[o + 13], b: m[o + 14] });
  }
  return { points, count: Math.round(SCRATCH.markCount * share), bad };
}

/** Everything the field draws, as one number: the sum of its particles' area x alpha. */
export function fieldWeight(item) {
  let total = 0;
  for (const p of fieldPoints(item).points) total += p.energy;
  return total;
}

/** The field's weight and its colour, the mean of its particles' colours by weight: `[weight, [r, g, b]]`. */
export function fieldColour(item) {
  let weight = 0;
  const rgb = [0, 0, 0];
  for (const p of fieldPoints(item).points) {
    weight += p.energy;
    rgb[0] += p.r * p.energy;
    rgb[1] += p.g * p.energy;
    rgb[2] += p.b * p.energy;
  }
  return [weight, weight > 0 ? rgb.map((c) => c / weight) : rgb];
}
