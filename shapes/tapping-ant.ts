import { defineShape } from '../core/define.ts';

/** A worker seen from above, facing right. Its two feeler tips meet the next worker at x = 0.9. */
export const tappingAnt = defineShape({
  name: 'tapping-ant',
  about: 'Three shell plates, a narrow waist, alternating tripod steps and two jointed feelers.',
  params: { stepPhase: 0, touch: 0, fan: 0.4 },
  glsl: `float antSegment(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, abs(uv.y));
  float gait = sign(uv.y) * p_stepPhase;
  float limb = max(0.047, 0.53 * PIXEL);
  float legs = 2.0;
  for (int i = 0; i < 3; i++) {
    float row = float(i) - 1.0;
    float stride = (2.0 * abs(row) - 1.0) * gait;
    vec2 root = vec2(-0.05 + row * 0.104, 0.068);
    vec2 knee = vec2(-0.055 + 0.265 * row + 0.045 * stride, 0.365 - 0.05 * abs(row));
    vec2 foot = vec2(-0.085 + row * 0.51 + stride * 0.115, 0.64 - abs(row) * 0.115 + 0.045 * stride);
    legs = min(legs, min(antSegment(q, root, knee) - limb * 1.2, antSegment(q, knee, foot) - limb));
  }
  vec2 hinge = vec2(0.63, p_fan - 0.07 * p_touch);
  vec2 tip = mix(vec2(0.74, p_fan + 0.14), vec2(0.9, 0.13), p_touch);
  float feeler = min(antSegment(q, vec2(0.44, 0.115), hinge), antSegment(q, hinge, tip)) - limb;
  float bead = length(q - tip) - max(0.056, limb * 1.28);
  float abdomen = length((uv + vec2(0.585, 0.0)) * vec2(0.73, 1.0)) - 0.239;
  float middle = length((uv + vec2(0.04, 0.0)) * vec2(0.85, 1.0)) - 0.153;
  float head = length((uv - vec2(0.342, 0.0)) * vec2(0.96, 1.0)) - 0.211;
  float waist = antSegment(q, vec2(-0.33, 0.0), vec2(0.19, 0.0)) - 0.063;
  float shell = min(head, min(abdomen, middle));
  float d = min(min(waist, shell), min(legs, min(feeler, bead)));
  vec3 paint = mix(c1, c0, 0.38);
  if (shell < 0.0) {
    float curve = smoothstep(0.0, 0.16, -shell);
    paint = mix(c1, c0, curve * 0.74 + 0.12);
    if (middle < 0.0) paint = mix(c1, c2, 0.74);
    float seam = abs(q.x + 0.51 + 1.65 * q.y * q.y) - 0.024;
    if (abdomen < -0.02 && seam < 0.0) paint = c2;
    float eye = length(q - vec2(0.397, 0.117));
    if (eye < 0.062) paint = c1;
    if (eye < 0.035) paint = c2;
    float shine = length((uv + vec2(0.696, -0.094)) * vec2(0.52, 1.0));
    if (shine < 0.047) paint = c0;
  }
  if (bead < 0.0) paint = c2;
  return vec4(inked(paint, 1.95 * d), fillw(d, 0.09));
}`,
});
