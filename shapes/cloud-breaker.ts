import { defineShape } from '../core/define.ts';

/** Join neighbouring banks softly but leave the inside of the breaking lip open. */
export const cloudBreaker = defineShape({
  name: 'cloud-breaker',
  about: 'A scalloped vapour bank rising to an overhanging, rolling crest.',
  params: { curl: 1, phase: 0 },
  glsl: `float joinBank(float a, float b) {
  float h = max(0.0, 1.0 - abs(a - b) / 0.09);
  return min(a, b) - 0.0225 * h * h;
}
float bank(vec2 q, float phase) {
  float d = length(q - vec2(-1.12, -0.34)) - 0.16;
  d = joinBank(d, length(q - vec2(-0.84, -0.31 + 0.05 * sin(phase))) - 0.245);
  d = joinBank(d, length(q - vec2(-0.54, -0.35)) - 0.325);
  d = joinBank(d, length(q - vec2(-0.21, -0.15 + 0.07 * cos(phase))) - 0.415);
  d = joinBank(d, length(q - vec2(0.06, -0.26 + 0.045 * sin(phase))) - 0.225);
  d = joinBank(d, length(q - vec2(0.09, 0.17)) - 0.39);
  d = joinBank(d, length(q - vec2(0.37, 0.40 + 0.06 * sin(phase))) - 0.365);
  d = joinBank(d, length(q - vec2(0.69, 0.40)) - 0.275);
  d = joinBank(d, length(q - vec2(0.90, 0.26 - 0.06 * p_curl)) - 0.235);
  return joinBank(d, length(q - vec2(0.93 - 0.11 * p_curl, 0.17 - 0.22 * p_curl)) - 0.155);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.45, 1.0);
  q.y += 0.025 * sin(10.0 * q.x - p_phase + 3.0 * q.y);
  float d = bank(q, p_phase);
  float under = bank(q + vec2(0.075, 0.19), p_phase);
  float rim = bank(q + vec2(0.02, 0.082), p_phase);
  float softness = 0.014 + EDGE * 0.15;
  vec3 col = mix(c1, c0, smoothstep(-0.09 - softness, -0.09 + softness, under));
  col = mix(col, c2, smoothstep(-softness, softness, rim));
  float a = max(fillw(d, 0.48), EDGE * 0.26 * halo(max(d, 0.0), 0.14));
  return vec4(inked(col, d * 1.6), a);
}`,
});
