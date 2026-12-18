import { defineShape } from '../core/define.ts';

// Coordinates are in half-heights. The planted shoe moves back at a constant
// rate; its partner swings through on a raised, eased return arc.
export const walker = defineShape({
  name: 'light-trail-walker',
  about: 'Side view of a walker with alternating planted feet, swinging arms and a luminous leading edge.',
  params: { cycle: 0, reach: 0.36, bob: 0.03 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 v = b - a;
  float s = clamp(dot(q - a, v) / max(dot(v, v), 0.0001), 0.0, 1.0);
  return length(q - a - s * v) - mix(ra, rb, s);
}
float leg(vec2 q, vec2 hip, float t) {
  float f = fract(t) * 2.0;
  float swing = max(f - 1.0, 0.0);
  float x = 1.0 - 2.0 * min(f, 1.0) + 2.0 * smoothstep(0.0, 1.0, swing);
  float lift = sin(3.14159 * swing);
  vec2 ankle = vec2(x * p_reach, -0.845 + 0.18 * lift);
  vec2 knee = mix(hip, ankle, 0.51) + vec2(0.042 + 0.20 * lift, 0.027 * lift);
  vec2 toe = ankle + vec2(0.129 - 0.035 * lift, -0.036 - 0.073 * lift);
  float d = min(limb(q, hip, knee, 0.108, 0.072), limb(q, knee, ankle, 0.073, 0.047));
  return min(d, limb(q, ankle - vec2(0.012, 0.019), toe, 0.058, 0.042));
}
float arm(vec2 q, vec2 shoulder, float t) {
  float swing = cos(6.2831853 * t) * p_reach;
  vec2 elbow = shoulder + vec2(-0.075 - swing * 0.50, -0.256 + abs(swing) * 0.12);
  vec2 hand = elbow + vec2(0.102 - swing * 0.44, -0.246 + max(0.0, -swing) * 0.39);
  float d = min(limb(q, shoulder, elbow, 0.079, 0.057), limb(q, elbow, hand, 0.057, 0.039));
  return min(d, length(q - hand) - 0.053);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.81, 1.18);
  vec2 hip = vec2(-0.022, -0.058 + p_bob);
  vec2 shoulder = hip + vec2(0.057, 0.517);
  vec2 head = shoulder + vec2(0.058, 0.277);
  float back = min(leg(q, hip, p_cycle + 0.5), arm(q, shoulder, p_cycle + 0.5));
  float body = min(limb(q, hip, shoulder, 0.129, 0.155), limb(q, shoulder, head, 0.074, 0.066));
  body = min(body, length((q - head) * vec2(1.09, 0.92)) - 0.149);
  body = min(body, limb(q, head + vec2(0.108, 0.003), head + vec2(0.128, -0.038), 0.036, 0.03));
  body = min(body, leg(q, hip, p_cycle));
  float front = arm(q, shoulder, p_cycle);
  float d = min(back, min(body, front));
  vec3 paint = mix(c1, c0, smoothstep(-0.74, 0.45, q.y));
  paint = mix(paint, c2, 0.72 * smoothstep(0.54, 0.9, q.y));
  if (body > 0.0) paint = c1;
  if (front <= 0.0) paint = mix(c1, c2, 0.23 + 0.53 * smoothstep(0.0, 0.04, -front));
  float edge = 1.0 - smoothstep(0.0, 0.033, abs(d));
  paint = mix(paint, c2, edge * 0.81);
  return vec4(inked(paint, d * 3.4), max(fillw(d, 0.085), EDGE * 0.44 * halo(max(0.0, d), 0.061)));
}`,
});
