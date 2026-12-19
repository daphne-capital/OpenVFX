import { defineShape } from '../core/define.ts';

/** Mirror the anatomy, but give each bank of legs its own stroke. */
export const shoreCrab = defineShape({
  name: 'shore-crab-kicker',
  about: 'A broad crab with stalk eyes, notched pincers and independently raking feet.',
  params: { left: 0, right: 0, gaze: 0 },
  glsl: `float shellOval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float crabJoint(vec2 q, vec2 a, vec2 b, float w, float tip) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - t * ab) - mix(w, tip, t);
}
vec4 shape(vec2 uv) {
  float kick = uv.x < 0.0 ? p_left : p_right;
  vec2 q = vec2(abs(uv.x), uv.y);
  float bob = 0.045 * (p_left + p_right);
  vec2 b = q - vec2(0.0, bob);
  float legs = 2.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 root = vec2(0.23 + f * 0.046, -0.21 + 0.065 * f + bob);
    vec2 knee = vec2(0.415 + 0.137 * f + 0.055 * kick, -0.264 + 0.091 * f + 0.08 * kick);
    vec2 toe = vec2(0.355 + 0.193 * f + 0.16 * kick, -0.468 + f * 0.022 + kick * (0.035 + 0.076 * f));
    legs = min(legs, crabJoint(q, root, knee, 0.047, 0.039));
    legs = min(legs, crabJoint(q, knee, toe, 0.041, 0.009));
  }
  vec2 palm = vec2(0.631 + kick * 0.052, 0.199 + 0.091 * kick);
  vec2 elbow = vec2(0.508, 0.012 + 0.03 * kick);
  float arm = min(crabJoint(b, vec2(0.32, -0.07), elbow, 0.061, 0.048),
                  crabJoint(b, elbow, palm, 0.051, 0.083));
  vec2 h = b - palm;
  float claw = shellOval(h, vec2(0.166, 0.189));
  float notch = abs(h.x + 0.35 * h.y) - (0.46 + 0.18 * kick) * (h.y + 0.023);
  claw = max(claw, -notch);
  vec2 eye = b - vec2(0.177, 0.273);
  float stalk = crabJoint(b, vec2(0.133, 0.117), vec2(0.177, 0.273), 0.048, 0.031);
  float lid = length(eye) - 0.090;
  float shell = shellOval(b - vec2(0.0, -0.049), vec2(0.434, 0.247));
  float d = min(min(legs, arm), min(stalk, min(lid, min(shell, claw))));
  vec3 paint = mix(c1, c0, smoothstep(-0.41, 0.05, q.y));
  vec3 carapace = mix(c1, c0, smoothstep(-0.23, -0.115, b.y + 0.41 * b.x * b.x));
  float band = shellOval(b - vec2(0.0, -0.12), vec2(0.385, 0.239));
  carapace = mix(carapace, c2, 0.78 * smoothstep(-0.013, 0.014, band));
  float spot = min(length(b - vec2(0.294, 0.041)) - 0.032, length(b - vec2(0.219, 0.077)) - 0.018);
  carapace = mix(carapace, c2, fillw(spot, 0.04));
  float grin = abs(b.y + 0.089 - 2.7 * b.x * b.x) - 0.012;
  carapace = mix(carapace, c1, fillw(max(grin, b.x - 0.121), 0.03));
  paint = mix(paint, inked(carapace, shell * 2.2), fillw(shell, 0.14));
  vec3 knuckle = mix(c1, c0, smoothstep(-0.165, -0.031, h.y - h.x * 0.42));
  knuckle = mix(knuckle, c2, fillw(shellOval(h - vec2(0.087, 0.07), vec2(0.025, 0.06)), 0.04));
  paint = mix(paint, knuckle, fillw(claw, 0.09));
  vec2 pupil = eye - vec2(sign(uv.x) * p_gaze, 0.002);
  vec3 iris = mix(c2, c1, fillw(length(pupil) - 0.051, 0.06));
  iris = mix(iris, c2, fillw(length(pupil - vec2(0.015, 0.021)) - 0.015, 0.025));
  paint = mix(paint, iris, fillw(lid, 0.08));
  return vec4(inked(paint, d * 2.6), fillw(d, 0.055));
}`,
});
