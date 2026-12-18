import { defineShape } from '../core/index.ts';

// One repeating cell per crab. The two end cells shrink into the coral before wrapping.
export const reefCrabs = defineShape({
  name: 'reef-crabs',
  about: 'Side-stepping reef crabs with alternating feet, stalk eyes and notched claws.',
  params: { count: 4, shift: 0, beat: 0, bend: 0.1, shell: 0.95, claw: 1, lamps: 0, shine: 1 },
  glsl: `float crabLink(vec2 q, vec2 a, vec2 b) {
    vec2 v = b - a;
    return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
  }
  vec4 shape(vec2 uv) {
    uv *= 1.1;
    if (abs(uv.x) >= 1.0 || abs(uv.y) > 0.75 || p_shell < 0.001) return vec4(0.0);
    float pitch = 2.0 / p_count;
    float cell = floor((uv.x + 1.0) / pitch - p_shift);
    float x = (cell + 0.5 + p_shift) * pitch - 1.0;
    float emerge = 1.0 - smoothstep(1.0 - 0.42 * pitch, 1.0, abs(x));
    float r = 0.48 * pitch * p_shell * emerge;
    if (r < 0.001) return vec4(0.0);
    float tide = p_bend * (sin(4.6 * x + 0.55) + 0.28 * sin(9.2 * x - 0.3));
    float slope = p_bend * (4.6 * cos(4.6 * x + 0.55) + 2.576 * cos(9.2 * x - 0.3));
    float cycle = p_beat + 3.5 * x + PLAY * 6.283185;
    float stride = sin(cycle);
    float bounce = 0.045 * stride * stride;
    vec2 q = vec2(uv.x - x, uv.y - tide) / r;
    q.y -= 0.37 + bounce;
    float incline = 0.32 * atan(slope);
    q = vec2(dot(q, vec2(cos(incline), sin(incline))), dot(q, vec2(-sin(incline), cos(incline))));
    if (abs(q.y) > 1.2 || abs(q.x) > 1.05) return vec4(0.0);
    float side = q.x < 0.0 ? -1.0 : 1.0;
    vec2 m = vec2(abs(q.x), q.y);
    float pulse = 0.82 + 0.18 * cos(cycle * 0.5);
    vec2 claw = vec2(0.665, 0.425 + 0.105 * stride * side);
    vec2 eye = vec2(0.205, 0.345);
    if (p_lamps > 0.5) {
      float aura = halo(length(q * vec2(0.9, 1.15)), 0.88);
      float tips = halo(length(m - claw), 0.34);
      float pearl = length(m - eye) - 0.072;
      float bead = length(m - vec2(0.28, 0.06)) - 0.067 * sqrt(p_shine);
      float dots = fillw(min(pearl, bead) * r, 0.045 * r);
      float haze = EDGE > 0.2 ? (0.46 * aura + 0.48 * tips) * pulse * p_shine : 0.0;
      return vec4(mix(c0, c1, dots), max(haze, dots));
    }
    float legs = 2.0;
    for (int i = 0; i < 3; ++i) {
      float j = float(i);
      float phase = cycle + j * 2.094395;
      float lift = max(0.0, sin(phase) * side);
      vec2 knee = vec2(0.27 + 0.205 * j, -0.105 - 0.045 * j + 0.06 * lift);
      vec2 toe = vec2(0.32 + 0.235 * j - 0.105 * side * cos(phase), -0.385 - bounce + 0.145 * lift);
      float foot = x + side * toe.x * r;
      float ledge = p_bend * (sin(4.6 * foot + 0.55) + 0.28 * sin(9.2 * foot - 0.3));
      toe.y += clamp((ledge - tide) / r - side * toe.x * sin(incline), -0.35, 0.25);
      knee.y += 0.4 * (toe.y + 0.385);
      legs = min(legs, crabLink(m, vec2(0.1 + 0.085 * j, -0.075), knee) - 0.073);
      legs = min(legs, crabLink(m, knee, toe) - 0.054);
    }
    float arm = crabLink(m, vec2(0.35, 0.005), vec2(0.56, 0.045)) - 0.079;
    arm = min(arm, crabLink(m, vec2(0.56, 0.045), claw) - 0.072);
    vec2 palm = (m - claw) / p_claw;
    float notch = abs(palm.x + 0.3 * palm.y) - (0.52 + 0.23 * side * stride) * (palm.y + 0.015);
    float pinch = max(length(palm * vec2(1.0, 0.91)) - 0.23, -notch) * p_claw;
    float shell = length(q * vec2(0.61, 1.0)) - 0.274 + 0.055 * max(0.0, -q.y);
    float stalk = crabLink(m, vec2(0.16, 0.12), eye) - 0.05;
    float socket = length(m - eye) - 0.099;
    float d = min(min(legs, arm), min(min(stalk, socket), min(shell, pinch)));
    vec3 paint = c1;
    if (shell < 0.0) {
      float plate = smoothstep(-0.19, 0.17, q.y);
      paint = mix(c1, c0, 0.28 + 0.72 * plate);
      float lip = abs(q.y + 0.11 + 0.33 * q.x * q.x) - 0.021;
      paint = mix(paint, c2, fillw(lip * r, 0.025 * r) * 0.82);
    }
    if (pinch < 0.0) paint = mix(c0, c2, smoothstep(-0.14, 0.18, palm.y));
    if (socket < 0.0) paint = c1;
    float rim = abs(d + 0.032) - 0.017;
    paint = mix(paint, c2, fillw(rim * r, 0.02 * r) * pulse * 0.65);
    return vec4(inked(paint, d * 0.8), fillw(d * r, r * 0.09));
  }`,
});
