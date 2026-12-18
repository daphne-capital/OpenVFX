import { defineShape } from '../core/define.ts';

// Both pieces use the same cut in plate coordinates, even as they turn apart.
export const ceramicHalf = defineShape({
  name: 'ceramic-half',
  about: 'A piece of glazed crockery with a recessed well, painted sprigs and a chipped edge.',
  params: { side: 1, rough: 1, well: 0.56, leaves: 16, open: 0, depth: 0.09 },
  glsl: `float cutLine(float y) {
  float x = mix(-0.19, 0.035, clamp((y + 0.93) / 0.37, 0.0, 1.0));
  x += -0.14 * clamp((y + 0.56) / 0.22, 0.0, 1.0);
  x += 0.22 * clamp((y + 0.34) / 0.29, 0.0, 1.0);
  x += -0.19 * clamp((y + 0.05) / 0.18, 0.0, 1.0);
  x += 0.25 * clamp((y - 0.13) / 0.31, 0.0, 1.0);
  x += -0.12 * clamp((y - 0.44) / 0.15, 0.0, 1.0);
  x += 0.20 * clamp((y - 0.59) / 0.34, 0.0, 1.0);
  return x * p_rough;
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.045);
  float r = length(q);
  float seam = (cutLine(q.y) - q.x) * p_side;
  float outer = r - 0.88;
  float edge = max(outer, seam - 0.023 * (1.0 - p_open));
  vec2 base = q + vec2(0.0, clamp(-q.y, 0.0, p_depth));
  float wall = max(length(base) - 0.88, seam - 0.023 * (1.0 - p_open));
  float d = min(edge, wall);
  if (p_open <= 0.0) {
    d = p_side < 0.0 ? length(base) - 0.88 : 1.0;
  }
  float facing = dot(q, vec2(-0.52, 0.85));
  vec3 porcelain = mix(c0, c1, 0.12 + 0.11 * facing);
  float bowl = fillw(r - p_well, 0.16);
  vec3 glaze = mix(c1, c0, 0.36 + 0.26 * facing);
  glaze = mix(glaze, porcelain, bowl);
  glaze = mix(glaze, c2, stroke(r - p_well, 0.035));
  glaze = mix(glaze, c0, stroke(r - p_well - 0.042, 0.026));
  float theta = atan(q.y, q.x + 0.00001) * p_leaves;
  float band = (r - p_well) / (0.88 - p_well);
  vec2 petal = vec2(sin(theta * 0.5) * 1.45, (band - 0.53 - 0.08 * sin(theta)) * 5.2);
  float sprig = fillw((length(petal) - 1.0) * 0.045, 0.055);
  glaze = mix(glaze, c2, sprig);
  glaze = mix(glaze, c0, fillw((length(petal) - 0.45) * 0.045, 0.03));
  glaze = mix(glaze, c2, stroke(r - 0.823, 0.041));
  glaze = mix(glaze, c0, stroke(r - 0.855, 0.019));
  glaze = mix(glaze, c2, p_open * fillw(-seam - 0.028, 0.04));
  vec3 clay = mix(c2, c1, 0.18 + 0.14 * facing);
  vec3 rgb = mix(clay, glaze, fillw(mix(outer, edge, p_open), 0.08));
  return vec4(inked(rgb, 1.65 * mix(length(base) - 0.88, d, p_open)), fillw(d, 0.14));
}`,
});
