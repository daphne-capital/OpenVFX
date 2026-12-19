import { defineShape } from '../core/define.ts';

export const crossingProfile = defineShape({
  name: 'crossing-profile',
  about: 'A pedestrian in profile with articulated shoes, sleeves and coat, and an optional flying scarf.',
  params: { facing: 1, phase: 0, swing: 0.4, coat: 0, scarf: 0, build: 1 },
  glsl: `float seam(vec2 q, vec2 a, vec2 b, float r, float s) {
  vec2 v = b - a;
  float h = clamp(dot(q - a, v) / max(0.0001, dot(v, v)), 0.0, 1.0);
  return length(q - a - v * h) - mix(r, s, h);
}
vec4 shape(vec2 uv) {
  vec2 q = 1.24 * vec2(uv.x * p_facing, uv.y);
  float stride = sin(p_phase);
  float lift = cos(p_phase);
  float bob = 0.052 * lift * lift;
  float heft = p_build;
  vec2 hip = vec2(0.0, -0.07 + bob);
  vec2 collar = hip + vec2(0.055, 0.495);
  vec2 head = collar + vec2(0.038, 0.245);
  float coat = seam(q, collar, hip - vec2(0.035, p_coat), 0.146 * heft, 0.192 * heft + p_coat * 0.22);
  float face = length((q - head) * vec2(1.08, 0.94)) - 0.17;
  face = min(face, seam(q, head + vec2(0.1, 0.02), head + vec2(0.175, -0.035), 0.052, 0.027));
  float hair = max(length((q - head - vec2(-0.028, 0.043)) * vec2(1.0, 1.06)) - 0.19, q.x * 0.58 - q.y + head.y - 0.032);
  float body = min(min(face, hair), min(coat, seam(q, collar, head, 0.081, 0.09)));
  vec3 paint = mix(c0, c1, smoothstep(-0.08, 0.0, -q.x - 0.065) * 0.46);
  if (face < 0.0) paint = c2;
  if (hair < 0.0) paint = c1;
  float d = body;
  for (int i = 0; i < 2; i++) {
    float side = float(i) * 2.0 - 1.0;
    float dx = stride * side * p_swing;
    float up = max(0.0, side * lift);
    vec2 ankle = vec2(dx, -0.79 + 0.173 * up);
    vec2 knee = mix(hip, ankle, 0.51) + vec2(0.031 + 0.171 * up, 0.056 * up);
    vec2 toe = ankle + vec2(0.133, -0.043 - 0.054 * up);
    float leg = min(seam(q, hip, knee, 0.116 * heft, 0.079), seam(q, knee, ankle, 0.08, 0.051));
    float shoe = seam(q, ankle - vec2(0.016, 0.042), toe, 0.061, 0.049);
    vec2 elbow = collar + vec2(-0.043 - dx * 0.52, -0.266 + 0.088 * abs(dx));
    vec2 hand = elbow + vec2(0.082 - dx * 0.52, -0.235 + 0.31 * abs(dx));
    float sleeve = min(seam(q, collar, elbow, 0.101, 0.077), seam(q, elbow, hand, 0.078, 0.056));
    float palm = length(q - hand) - 0.068;
    vec3 trousers = i == 0 ? mix(c1, c0, p_scarf > 0.0 ? 0.56 : 0.0) : c0;
    if (body > 0.0 && min(leg, shoe) < d) paint = shoe < leg ? c1 : trousers;
    d = min(d, min(leg, shoe));
    if (min(sleeve, palm) < (i == 0 ? d : 0.0)) paint = palm < sleeve ? c2 : (i == 0 ? c1 : mix(c0, c2, 0.44));
    d = min(d, min(sleeve, palm));
  }
  if (p_scarf > 0.0) {
    vec2 a = collar + vec2(0.0, 0.052);
    float t = clamp((a.x - q.x) / p_scarf, 0.0, 1.0);
    float wave = 0.068 * sin(7.5 * t - 2.0 * p_phase) * t;
    float silk = max(abs(q.y - a.y + t * 0.14 - wave) - (0.072 - 0.035 * t), max(q.x - a.x - 0.14, a.x - q.x - p_scarf));
    if (silk < 0.0) paint = c2;
    d = min(d, silk);
  }
  return vec4(inked(paint, d * 1.56), fillw(d, 0.14));
}`,
});

export const stoppedDial = defineShape({
  name: 'stopped-dial', about: 'An open clock face with twelve cut hour markers and two hands.',
  params: { hand: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dial = abs(r - 0.89) - 0.042 * p_weight;
  float angle = atan(uv.y, uv.x + 0.00001);
  float tick = floor(angle * 1.909859 + 0.5) * 0.523599;
  float along = dot(uv, vec2(-sin(tick), cos(tick)));
  float mark = max(abs(along) - 0.045 * p_weight, abs(r - 0.737) - 0.087);
  vec2 hand = vec2(sin(p_hand), cos(p_hand));
  vec2 hour = vec2(-0.83, 0.56);
  float longD = length(uv - hand * clamp(dot(hand, uv), 0.0, 0.568)) - 0.055 * p_weight;
  float shortD = length(uv - hour * clamp(dot(hour, uv), 0.0, 0.41)) - 0.069 * p_weight;
  float hands = min(min(longD, shortD), r - 0.087);
  float d = min(min(dial, mark), hands);
  return vec4(inked(hands < min(dial, mark) ? c1 : (mark < dial ? c2 : c0), d * 3.0), fillw(d, 0.05));
}`,
});
