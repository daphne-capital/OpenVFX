import { defineShape } from '../core/define.ts';

// A quarter round and its two tangent rays, measured from the middle of the bend.
export const softenedEdge = defineShape({
  name: 'softened-edge',
  about: 'Tapered reflection along a rounded corner with independent blur and reach.',
  params: { radius: 0.31, reach: 1.05, width: 0.08, offset: 0, blur: 0.2, bias: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.46 - p_radius);
  vec2 outward = max(q, vec2(0.0));
  float edge = length(outward) + min(max(q.x, q.y), 0.0) - p_radius;
  float arc = atan(max(outward.y, 0.0001), max(outward.x, 0.0001)) - 0.78539816;
  float along = arc * p_radius + min(q.y, 0.0) - min(q.x, 0.0);
  float t = (along - p_bias) / max(0.001, p_reach);
  float taper = 1.0 - smoothstep(0.16, 1.0, abs(t));
  float w = p_width * taper;
  float dist = abs(edge - p_offset * taper);
  float rim = dist - w;
  float coverage = fillw(max(rim, abs(along - p_bias) - p_reach), max(w, 0.001));
  float haze = halo(dist, max(w, 0.0001)) * taper;
  float shade = smoothstep(0.0, max(w, 0.001), dist);
  vec3 col = mix(mix(c0, c1, smoothstep(-0.65, 0.45, t)), c2, shade);
  float alpha = mix(coverage, haze, p_blur);
  return vec4(col, alpha * smoothstep(0.0, 0.06, taper));
}`,
});
