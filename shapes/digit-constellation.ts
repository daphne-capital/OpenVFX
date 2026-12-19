import { defineShape } from '../core/define.ts';

// Rounded calculator strokes, joined across the corners so the small counters stay open.
export const skyDigit = defineShape({
  name: 'sky-digit',
  about: 'One numeral from a floating seven-segment display.',
  params: { digit: 2, weight: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float n = floor(p_digit + 0.5);
  vec2 q = abs(uv);
  float h = max(q.x - 0.32, 0.0);
  float d = 2.0;
  if (n != 1.0 && n != 4.0) d = length(vec2(h, uv.y - 0.68));
  if (n != 0.0 && n != 1.0 && n != 7.0) d = min(d, length(vec2(h, q.y)));
  if (n != 1.0 && n != 4.0 && n != 7.0) d = min(d, length(vec2(h, uv.y + 0.68)));
  float upper = max(abs(uv.y - 0.34) - 0.29, 0.0);
  float lower = max(abs(uv.y + 0.34) - 0.29, 0.0);
  if (n != 1.0 && n != 2.0 && n != 3.0 && n != 7.0) d = min(d, length(vec2(uv.x + 0.37, upper)));
  if (n != 5.0 && n != 6.0) d = min(d, length(vec2(uv.x - 0.37, upper)));
  if (n == 0.0 || n == 2.0 || n == 6.0 || n == 8.0) d = min(d, length(vec2(uv.x + 0.37, lower)));
  if (n != 2.0) d = min(d, length(vec2(uv.x - 0.37, lower)));
  d -= max(p_weight, 0.54 * PIXEL);
  vec3 face = mix(c1, c0, smoothstep(-0.65, 0.35, uv.y));
  face = mix(face, c2, 0.62 * smoothstep(0.4, 0.78, uv.y));
  return vec4(inked(face, d), max(fillw(d, 0.24), 0.32 * EDGE * halo(max(d, 0.0), 0.16)));
}`,
});

export const poleStar = defineShape({
  name: 'digit-pole-star',
  about: 'A faceted four-ray star with a hot diamond heart.',
  params: { waist: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) * vec2(1.12, 1.0);
  vec2 q = vec2(max(a.x, a.y), min(a.x, a.y));
  vec2 normal = normalize(vec2(p_waist, 0.91 - p_waist));
  float d = dot(q - vec2(0.91, 0.0), normal);
  vec3 facet = mix(c1, c0, smoothstep(-0.035, 0.035, uv.x * uv.y));
  vec3 face = mix(c2, facet, smoothstep(p_waist, p_waist + 0.055, q.x + q.y));
  float bloom = EDGE * 0.6 * halo(length(uv), 0.85);
  return vec4(inked(face, d), max(fillw(d, 0.35), bloom));
}`,
});
