import { defineShape } from '../core/index.ts';

// All three passes sample the same stretched hide, including the flattened contact patch.
export const baseballHide = defineShape({
  name: 'baseball-hide',
  about: 'A yielding leather ball with two bowed channels and pairs of raised stitches.',
  params: { layer: 0, squash: 0, angle: 0, waist: 0.37, count: 12, thread: 0.028 },
  glsl: `vec4 shape(vec2 uv) {
  float press = max(0.0, p_squash);
  vec2 axes = 0.69 * vec2(1.0 + 0.81 * p_squash, 1.0 - p_squash);
  vec2 q = (uv + vec2(0.0, 0.69 * p_squash)) / axes;
  // At contact the lower hemisphere spreads farther than the crown.
  q.x /= 1.0 - 0.23 * press * q.y;
  float power = 2.0 + press * (1.4 - 1.2 * clamp(q.y, -1.0, 1.0));
  float r = pow(pow(abs(q.x), power) + pow(abs(q.y), power), 1.0 / power);
  float edge = (r - 1.0) * min(axes.x, axes.y);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec2 st = rot2(p_angle) * q;
  if (p_layer < 0.5) {
    float key = dot(vec3(q, z), vec3(-0.40, 0.53, 0.74));
    float tone = smoothstep(-0.42, 0.85, key);
    if (EDGE < 0.2) tone = floor(tone * 4.0 + 0.5) / 4.0;
    vec3 leather = mix(c2, c1, smoothstep(0.0, 0.62, tone));
    leather = mix(leather, c0, 0.92 * smoothstep(0.22, 0.92, tone));
    float pore = hash21(floor(st * 67.0));
    leather *= 0.96 + 0.04 * pore;
    leather += c0 * 0.18 * smoothstep(0.91, 1.0, r);
    return vec4(inked(leather, edge), fillw(edge, 0.22));
  }
  // The two halves run in opposite directions around the same continuous seam.
  float slope = 1.16 * st.y;
  float normal = inversesqrt(1.0 + slope * slope);
  float across = (abs(st.x) - p_waist - 0.58 * st.y * st.y) * normal;
  float clipBall = fillw(edge + 0.016, 0.06);
  float w = max(p_thread * (0.57 + 0.43 * smoothstep(0.05, 0.63, z)), PIXEL * 0.72);
  if (p_layer < 1.5) {
    float lip = abs(across) - 1.38 * w;
    vec3 welt = mix(c0 * 0.45, c1, smoothstep(-w, w, across));
    welt = mix(welt, c2, 0.64 * smoothstep(0.55 * w, 1.4 * w, across));
    return vec4(welt, fillw(lip * axes.x, 0.045) * clipBall);
  }
  float stepSize = 1.83 / p_count;
  float along = (st.y + slope * normal * across) * sign(st.x);
  float run = along * (1.0 + 0.24 * along * along);
  float local = (fract(run / stepSize + 0.5) - 0.5) * stepSize;
  vec2 stitch = vec2(abs(across), local);
  vec2 tip = vec2(0.093 + 0.7 * w, -0.48 * stepSize);
  stitch.y -= 0.24 * stepSize;
  float f = clamp(dot(stitch, tip) / dot(tip, tip), 0.0, 1.0);
  vec2 fibre = stitch - tip * f;
  float d = length(fibre);
  float hole = length(stitch - tip) - min(1.42 * w, 0.39 * stepSize);
  float line = min(d - w, hole);
  vec3 yarn = mix(c1 * 0.20, c0, 1.0 - smoothstep(0.62 * w, 1.04 * w, d));
  yarn = mix(yarn, c2, 0.23 * (1.0 - smoothstep(0.0, 0.45 * w, abs(fibre.y - w * 0.28))));
  return vec4(yarn, fillw(line * axes.y, 0.038) * clipBall);
}`,
});
