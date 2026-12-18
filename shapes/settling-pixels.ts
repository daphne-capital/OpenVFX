import { defineShape } from '../core/define.ts';

/** One strip of square lamps. Measure both axes in cell pitches, including the bevel. */
export const settlingPixels = defineShape({
  name: 'settling-pixels',
  about: 'Blinking square pixels with a raised top edge and a passing lock highlight.',
  params: { columns: 9, gap: 0.16, phase: 0, seed: 0, blink: 1, shine: 0, front: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Pad the strip by half a cell on each side, extending the end cells without repeating them.
  float x = uv.x * 0.5 * (p_columns + 1.0) + 0.5 * p_columns;
  float cell = clamp(floor(x), 0.0, p_columns - 1.0);
  vec2 q = vec2(x - cell - 0.5, uv.y);
  float offset = hash21(vec2(cell, p_seed));
  float beat = cos(6.2831853 * (p_phase + offset * 0.18 + 0.12 * cell));
  float openCell = 1.0 - p_blink * smoothstep(0.12, 0.84, beat);
  float r = 0.5 * (1.0 - p_gap) * openCell;
  float d = max(abs(q.x), abs(q.y)) - r;
  float a = fillw(d, 0.38) * smoothstep(0.0, 0.06, r);
  if (p_shine > 1.5) {
    float lipDepth = r - q.y;
    return vec4(c0, a * fillw(lipDepth - 0.12 * p_front, 0.08));
  }
  if (p_shine > 0.5) {
    float gloss = abs(cell + 0.5 - p_front + q.x - 0.42 * q.y);
    return vec4(c0, a * fillw(gloss - 0.69, 0.2));
  }
  float rim = max(q.x, -q.y);
  vec3 face = mix(c0, c1, smoothstep(r * 0.48, r * 0.58 + 0.001, rim));
  float lip = min(q.y, -q.x + 0.66 * r);
  face = mix(face, c2, 0.74 * smoothstep(r * 0.59, r * 0.69 + 0.001, lip));
  return vec4(inked(face, 1.7 * d), a);
}`,
});
