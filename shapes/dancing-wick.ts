import { defineShape } from '../core/define.ts';

/** A travelling flame with two short tongues curling back into the main plume. */
export const dancingWick = defineShape({
  name: 'dancing-wick',
  about: 'A pointed flame with a pearl of hot light at the foot and a pair of curling tips.',
  params: { bend: 0, flutter: 0 },
  glsl: `float tongue(vec2 q, float r, float h, float curl) {
  float v = clamp(q.y / h, 0.0, 1.0);
  q.x -= curl * v * (2.0 - v);
  q.y -= h * v;
  return length(q) - r * (1.0 - v) * (1.0 + 0.32 * sin(5.0 * v));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 1.44);
  float t = clamp(q.y / 1.32, 0.0, 1.0);
  q.x -= t * (p_bend * t + 0.135 * sin(7.5 * t - p_flutter));
  float d = tongue(q, 0.44, 1.29 + 0.07 * sin(p_flutter), -0.08);
  float left = tongue(q - vec2(-0.31, 0.05), 0.23, 0.74 + 0.13 * cos(p_flutter), -0.30);
  float right = tongue(q - vec2(0.30, 0.04), 0.21, 0.61 - 0.14 * cos(p_flutter), 0.32);
  d = min(d, min(left, right));
  float heart = tongue(q + vec2(0.0, 0.14), 0.235, 0.78, 0.08);
  vec3 paint = mix(c2, c1, smoothstep(0.015, 0.145, -d));
  paint = mix(paint, c0, fillw(heart, 0.33));
  return vec4(inked(paint, d), fillw(d, 0.5));
}`,
});
