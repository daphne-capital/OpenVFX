import { defineShape } from '../core/define.ts';

// Each link is painted in two passes. Where the eyes overlap the near rail of
// one passes over the far rail of its neighbour, never over the whole eye.
export const forgedLink = defineShape({
  name: 'chain-clink-link',
  about: 'Half of a rolled steel link with a dark bevel and a raking reflection.',
  params: { radius: 0.42, gauge: 0.115, side: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float end = 0.78 - p_radius;
  vec2 q = uv - vec2(clamp(uv.x, -end, end), 0.0);
  float r = length(q);
  float tube = (r - p_radius) / p_gauge;
  float d = abs(r - p_radius) - p_gauge;
  vec2 n = q / max(0.001, r);
  float facing = dot(n, vec2(-0.53, 0.84));
  float ridge = abs(tube - 0.47 * facing);
  float gleam = smoothstep(0.4, 0.86, cos(uv.x * 6.5 + p_shine + n.x));
  vec3 metal = mix(c1, c0, 1.0 - smoothstep(0.24, 0.79, ridge));
  metal = mix(metal, c2, (1.0 - smoothstep(0.07, 0.36, ridge)) * (0.28 + 0.72 * gleam));
  float halfEye = step(0.0, uv.y * p_side);
  return vec4(inked(metal, d), fillw(d, p_gauge) * halfEye);
}`,
});

export const clinkGlint = defineShape({
  name: 'chain-clink-glint',
  about: 'A fine four-point highlight pinched around a hot contact point.',
  params: { waist: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.22, 1.0);
  float d = (q.x + q.y + q.x * q.y / p_waist - 0.91) * 0.5;
  float a = fillw(d, 0.5);
  return vec4(mix(c0, c1, smoothstep(0.26, 0.72, length(q))), a);
}`,
});
