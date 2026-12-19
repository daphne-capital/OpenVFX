import { defineShape } from '../core/define.ts';

/** Side view, with the wing case resting on the left and the feet below the belly. */
export const clickBeetle = defineShape({
  name: 'click-beetle',
  about: 'A domed, spotted wing case, a hinged collar and three pairs of folding legs.',
  params: { tuck: 0, feeler: 0, spot: 1, arch: 0 },
  glsl: `float beetleOval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float beetleBar(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float thin = max(0.032, PIXEL * 0.59);
  float legs = 2.0;
  float farLegs = 2.0;
  for (int i = 0; i < 3; i++) {
    float side = float(i) - 1.0;
    float root = side * 0.265 - 0.04;
    vec2 hip = vec2(root, -0.08);
    vec2 knee = vec2(root + side * 0.20 + 0.065, -0.18 + p_tuck * 0.085);
    vec2 toe = vec2(root + side * (0.31 - p_tuck * 0.15) - 0.045, -0.455 + 0.205 * p_tuck);
    vec2 claw = toe + vec2(side * 0.065 + 0.025, 0.012);
    vec2 back = toe + vec2(0.145, 0.056);
    vec2 joint = knee + vec2(0.075, 0.02);
    farLegs = min(farLegs, min(beetleBar(q, hip, joint), beetleBar(q, joint, back)) - thin);
    legs = min(legs, min(beetleBar(q, hip, knee) - thin * 1.55,
      min(beetleBar(q, knee, toe) - thin * 1.18, beetleBar(q, toe, claw) - thin)));
  }
  vec2 head = q - vec2(0.445, 0.015 + p_arch);
  float feelers = 2.0;
  for (int i = 0; i < 2; i++) {
    float n = float(i);
    vec2 bend = vec2(0.19 + n * 0.08, 0.265 - n * 0.12 + p_feeler);
    vec2 tip = bend + vec2(0.105 + n * 0.055, 0.085 - n * 0.11 + p_feeler * 0.45);
    feelers = min(feelers, min(min(beetleBar(head, vec2(0.07, 0.08), bend),
      beetleBar(head, bend, tip)) - thin * 0.78, length(head - tip) - 0.037));
  }
  float d = min(legs, min(feelers, farLegs));
  vec3 col = mix(c1 * 0.6, c2, fillw(min(legs, feelers), 0.05));
  float belly = beetleOval(q - vec2(-0.07, -0.055), vec2(0.55, 0.159));
  col = mix(col, c1 * 0.64, fillw(belly, 0.2));
  d = min(d, belly);
  float face = beetleOval(head, vec2(0.185, 0.171));
  vec2 eye = head - vec2(0.067, 0.035);
  vec3 mask = mix(c1 * 0.46, c1, smoothstep(-0.15, 0.15, head.y));
  mask = mix(mask, c2, fillw(length(eye) - 0.079, 0.08));
  mask = mix(mask, c1 * 0.16, fillw(length(eye - vec2(0.015, 0.0)) - 0.046, 0.05));
  mask = mix(mask, c0, fillw(length(eye - vec2(0.027, 0.022)) - 0.019, 0.02));
  col = mix(col, mask, fillw(face, 0.17));
  d = min(d, face);
  vec2 neck = q - vec2(0.225, 0.066 + p_arch * 0.55);
  float collar = beetleOval(neck, vec2(0.183, 0.236));
  vec3 band = mix(c1 * 0.5, c2, smoothstep(-0.17, 0.13, neck.y));
  col = mix(col, inked(band, collar * 1.8), fillw(collar, 0.22));
  d = min(d, collar);
  vec2 shell = q - vec2(-0.258, 0.002);
  shell.y -= shell.x * 0.115;
  float wing = max(beetleOval(shell, vec2(0.459, 0.365)), -shell.y - 0.12 + 0.24 * shell.x * shell.x);
  vec3 enamel = mix(c1, c0, smoothstep(-0.115, 0.19, shell.y));
  float patches = min(length(shell - vec2(-0.232, 0.083)) - 0.079 * p_spot,
    min(length(shell - vec2(-0.024, 0.18)) - 0.094 * p_spot, length(shell - vec2(0.175, 0.043)) - 0.069 * p_spot));
  enamel = mix(enamel, c1 * 0.31, fillw(patches, 0.09));
  float rim = abs(shell.y + 0.058 - 0.24 * shell.x * shell.x) - 0.018;
  enamel = mix(enamel, c2, fillw(rim, 0.04));
  float shine = abs(beetleOval(shell, vec2(0.395, 0.303))) - 0.017;
  enamel = mix(enamel, c2, fillw(max(shine, max(0.17 - shell.y, abs(shell.x - 0.135) - 0.117)), 0.04));
  col = mix(col, inked(enamel, wing * 1.7), fillw(wing, 0.32));
  d = min(d, wing);
  return vec4(inked(col, d * 3.2), fillw(d, 0.11));
}`,
});
