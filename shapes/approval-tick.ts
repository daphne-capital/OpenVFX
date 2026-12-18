import { defineShape } from '../core/index.ts';

// Two joined round strokes share a boundary, so the elbow fades just like the arms.
export const approvalTick = defineShape({
  name: 'approval-tick',
  about: 'A rounded tick with a cut lower edge and a moving catchlight along the long arm.',
  params: { weight: 0.12, elbow: -0.19, depth: 0.45, polish: 0.3, shine: 0 },
  glsl: `float tickDistance(vec2 q, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(q - a - d * clamp(dot(q - a, d) / dot(d, d), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 a = vec2(-0.68, 0.03);
  vec2 b = vec2(p_elbow, -p_depth);
  vec2 c = vec2(0.68, 0.48);
  float d = min(tickDistance(uv, a, b), tickDistance(uv, b, c)) - p_weight;
  vec2 top = uv + vec2(0.0, p_weight * 0.38);
  float bevel = min(tickDistance(top, a, b), tickDistance(top, b, c)) - p_weight;
  float shade = smoothstep(-0.025, 0.018, bevel);
  float band = 1.0 - smoothstep(0.03, 0.24, abs(uv.x + 0.28 * uv.y - p_shine));
  float lip = 1.0 - smoothstep(0.01, 0.052, abs(d + p_weight * 0.32));
  vec3 face = mix(c0, c1, shade * p_polish);
  face = mix(face, c2, p_polish * (1.0 - shade) * (0.64 * band + 0.36 * lip));
  return vec4(inked(face, d), fillw(d, p_weight));
}`,
});
