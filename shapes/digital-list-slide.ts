import { defineShape } from '../core/define.ts';

// Work in row pitches, sampling the same moving strip through a stationary aperture.
const strip = `
float slotBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 slotPoint(vec2 uv) {
  float t = p_travel - uv.y / p_pitch;
  float index = floor(t + 0.5);
  float focus = 1.0 - smoothstep(0.0, 0.88, abs(index - p_travel));
  return vec4(uv.x / (0.88 + focus * 0.12), t - index, index + p_rows + 1.0, focus);
}
float windowEdge(vec2 uv) { return abs(uv.y) - p_pitch * (p_rows + 0.49); }
`;
const windowParams = { travel: 0, pitch: 0.34, rows: 2 };

export const listCards = defineShape({
  name: 'digital-list-cards', about: 'Sliding chamfered menu entries with a bright selected face and a leading tab.',
  params: { ...windowParams, height: 0.405, lock: 0 },
  glsl: `${strip}
vec4 shape(vec2 uv) {
  vec4 s = slotPoint(uv);
  vec2 p = vec2(s.x, s.y * p_pitch);
  float h = p_height * p_pitch;
  float d = slotBox(p, vec2(0.785, h), 0.043);
  d = max(d, (p.x - p.y - 0.785 - h + 0.085) * 0.707);
  float rim = smoothstep(-0.024, -0.014, d);
  vec3 face = mix(c0 * (0.27 + 0.16 * (1.0 - s.x)), c1 * (0.90 + p_lock * 0.10), s.w);
  vec3 edge = mix(c0, c2, s.w);
  vec3 col = mix(face, edge, rim);
  col = mix(col, c2, fillw(p.x + 0.731, 0.04));
  return vec4(inked(col, d * 4.0), fillw(max(d, windowEdge(uv)), 0.16));
}`,
});

export const listIndices = defineShape({
  name: 'digital-list-indices', about: 'Two-place segmented item numbers carried by the strip.',
  params: { ...windowParams, digit: 1 },
  glsl: `${strip}
float segmentDigit(vec2 p, float n) {
  float d = 2.0;
  if (n != 1.0) {
    if (n != 4.0) d = min(d, slotBox(p - vec2(0.0, 0.78), vec2(0.42, 0.12), 0.055));
    if (n != 4.0 && n != 7.0) d = min(d, slotBox(p + vec2(0.0, 0.78), vec2(0.42, 0.12), 0.055));
    if (n != 0.0 && n != 7.0) d = min(d, slotBox(p, vec2(0.42, 0.12), 0.055));
    if (n != 2.0 && n != 3.0 && n != 7.0) d = min(d, slotBox(p - vec2(-0.40, 0.39), vec2(0.12, 0.36), 0.055));
    if (n == 0.0 || n == 2.0 || n == 6.0 || n == 8.0) d = min(d, slotBox(p + vec2(0.40, 0.39), vec2(0.12, 0.36), 0.055));
  }
  if (n != 5.0 && n != 6.0) d = min(d, slotBox(p - vec2(0.40, 0.39), vec2(0.12, 0.36), 0.055));
  if (n != 2.0) d = min(d, slotBox(p - vec2(0.40, -0.39), vec2(0.12, 0.36), 0.055));
  return d;
}
vec4 shape(vec2 uv) {
  vec4 s = slotPoint(uv);
  vec2 scale = vec2(0.091, 0.268 * p_pitch) * p_digit;
  vec2 q = vec2(s.x + 0.557, -s.y * p_pitch) / scale;
  float d = min(segmentDigit(q + vec2(0.67, 0.0), 0.0), segmentDigit(q - vec2(0.67, 0.0), s.z));
  if (PIXEL > 0.012) d = segmentDigit(vec2(q.x * 0.55, q.y), s.z);
  return vec4(mix(c0, c1 * 0.16, s.w), fillw(max((d - 0.048) * scale.y, windowEdge(uv)), 0.04));
}`,
});

export const listLabels = defineShape({
  name: 'digital-list-labels', about: 'Paired label strokes and a stepped signal readout unique to each entry.',
  params: { ...windowParams, length: 1, seed: 0 },
  glsl: `${strip}
vec4 shape(vec2 uv) {
  vec4 s = slotPoint(uv);
  float key = fract(p_seed + s.z * 0.618);
  float len = (0.50 + key * 0.29) * p_length;
  vec2 p = vec2(s.x + 0.34, s.y * p_pitch);
  float title = slotBox(p - vec2(len * 0.5, 0.105 * p_pitch), vec2(len * 0.5, 0.080 * p_pitch), 0.014);
  float sub = 0.12 + 0.14 * (1.0 - key);
  float note = slotBox(p - vec2(sub, -0.135 * p_pitch), vec2(sub, 0.045 * p_pitch), 0.009);
  float ix = clamp(floor((s.x - 0.48) / 0.060), 0.0, 3.0);
  float h = (0.076 + 0.052 * ix) * p_pitch;
  float level = slotBox(p - vec2(0.85 + 0.06 * ix, h - 0.205 * p_pitch), vec2(0.019, h), 0.006);
  vec3 data = mix(c1, c0, step(title, note));
  data = mix(data, c0 * mix(0.46, 1.0, step(ix, 1.0 + key * 3.0)), step(level, min(title, note)));
  float d = max(windowEdge(uv), min(level, min(title, note)));
  return vec4(mix(data, c2 * 0.17, s.w), fillw(d, 0.055));
}`,
});

export const listCursor = defineShape({
  name: 'digital-list-cursor', about: 'A stationary arrow at the selection line and a thumb moving down its rail.',
  params: { travel: 0, pitch: 0.34, rows: 2, lock: 0, pointer: 1 },
  glsl: `${strip}
vec4 shape(vec2 uv) {
  float tip = -0.82 + 0.025 * p_lock;
  vec2 q = vec2((uv.x - tip) / p_pointer, uv.y * 0.34 / p_pitch);
  float arrow = max(-q.x - 0.115, (q.x + abs(q.y) * 1.1) * 0.67);
  float rail = slotBox(uv - vec2(0.875, 0.0), vec2(0.015, p_pitch * (p_rows + 0.39)), 0.014);
  float thumb = slotBox(uv - vec2(0.875, p_pitch * (0.5 - p_travel)), vec2(0.038, p_pitch * 0.44), 0.03);
  vec3 col = mix(c0, c1, step(thumb, rail));
  col = mix(col, mix(c1, c2, p_lock), step(arrow, min(rail, thumb)));
  return vec4(col, fillw(min(arrow, min(rail, thumb)), 0.07));
}`,
});
