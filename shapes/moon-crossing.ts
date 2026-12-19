import { defineShape } from '../core/define.ts';

export const crossingMoon = defineShape({
  name: 'crossing-moon',
  about: 'A bright lunar disc with foreshortened craters and irregular basalt plains.',
  params: { relief: 0.6, turn: 0 },
  glsl: `float basin(vec2 q, vec2 centre, float r) {
  vec2 v = q - centre;
  v += centre * dot(v, centre) * 0.85;
  float d = length(v) - r;
  float floorMask = fillw(d, 0.12);
  float lip = fillw(d - 0.02, 0.09) - floorMask;
  return floorMask * (0.74 + 0.25 * v.y / r) - lip * 0.62;
}
vec4 shape(vec2 uv) {
  vec2 q = rot2(p_turn) * uv / 0.91;
  float r = length(q);
  float d = length(uv) - 0.91;
  float grain = fbm(q * 5.0 + vec2(4.8, 2.7));
  float seas = smoothstep(0.49, 0.65, grain + 0.07 * q.y);
  float marks = basin(q, vec2(-0.53, 0.34), 0.21) + basin(q, vec2(-0.3, 0.58), 0.09)
    + basin(q, vec2(0.54, -0.43), 0.145) + basin(q, vec2(0.69, -0.18), 0.055)
    + basin(q, vec2(-0.23, -0.72), 0.105) + basin(q, vec2(0.24, 0.67), 0.075);
  float shade = 0.15 + 0.5 * r * r + 0.17 * q.x - 0.13 * q.y;
  shade += p_relief * (0.36 * seas + 0.51 * marks + 0.14 * grain);
  if (EDGE < 0.2) shade = floor(shade * 5.0 + 0.5) / 5.0;
  vec3 col = mix(c0, c1, clamp(shade, 0.0, 1.0));
  float shadow = 0.63 * smoothstep(0.32, 0.97, shade) + 0.22 * seas * p_relief;
  col = mix(col, c2, shadow);
  col *= 1.0 - p_relief * (0.23 * marks + 0.085 * seas);
  col = mix(col, c0, 0.82 * smoothstep(0.94, 0.985, r));
  return vec4(inked(col, d * 2.0), fillw(d, 0.13));
}`,
});

export const moonAureole = defineShape({
  name: 'moon-aureole',
  about: 'Bands of scattered moonlight outside the lunar limb.',
  params: { reach: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (length(uv) * (1.04 + p_reach) - 1.0) / p_reach;
  float d = (t - 0.98) * p_reach;
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.63, t));
  float a = pow(clamp(1.0 - t, 0.0, 1.0), 2.5);
  if (EDGE < 0.2) {
    a = max(fillw((t - 0.25) * p_reach, 0.15), stroke((t - 0.43) * p_reach, 0.014));
  }
  return vec4(col, a * fillw(d, 0.12));
}`,
});

export const moonRaven = defineShape({
  name: 'moon-raven',
  about: 'A raven in profile with bent wrists, separate flight feathers and a wedge tail.',
  params: { beat: 0.8, fan: 1, shade: 0.07 },
  glsl: `float quill(vec2 q, vec2 a, vec2 b, float base, float tip) {
  vec2 v = b - a;
  float s = clamp(dot(q - a, v) / max(dot(v, v), 0.0001), 0.0, 1.0);
  return length(q - a - v * s) - mix(base, tip, s);
}
float wing(vec2 q, float lift, float side) {
  vec2 root = vec2(0.06, 0.04);
  vec2 wrist = vec2(0.17 + side, 0.14 + 0.40 * lift);
  vec2 end = vec2(-0.29 + side, 0.78 * lift + 0.09);
  float d = quill(q, root, wrist, 0.16, 0.125);
  d = min(d, quill(q, vec2(-0.2, 0.04), wrist - vec2(0.19, 0.0), 0.105, 0.17));
  d = min(d, quill(q, wrist - vec2(0.12, 0.0), mix(wrist, end, 0.69) - vec2(0.08, 0.075 * lift), 0.185, 0.108));
  for (int i = 0; i < 5; i++) {
    float f = float(i) / 4.0;
    vec2 a = wrist - vec2(0.32 * f, 0.045 * f * lift);
    vec2 b = end + vec2(-0.28 * f, -p_fan * f * (0.18 + 0.29 * f) * lift);
    d = min(d, quill(q, a, b, 0.105, 0.009));
  }
  return d;
}
vec4 shape(vec2 q) {
  float nearWing = wing(q, 0.89 * p_beat + 0.10, 0.0);
  float farWing = wing(q, 0.66 * p_beat - 0.42, -0.18);
  float body = quill(q, vec2(-0.37, -0.035), vec2(0.22, 0.0), 0.085, 0.155);
  body = min(body, quill(q, vec2(0.19, 0.025), vec2(0.423, 0.094), 0.125, 0.118));
  body = min(body, quill(q, vec2(0.46, 0.09), vec2(0.713, 0.04), 0.072, 0.009));
  body = min(body, quill(q, vec2(-0.26, -0.039), vec2(-0.65, -0.093), 0.089, 0.112 * p_fan));
  for (int i = -1; i <= 1; i++) {
    float f = float(i);
    body = min(body, quill(q, vec2(-0.26, -0.039), vec2(-0.8 + 0.09 * abs(f), -0.1 + f * 0.094 * p_fan), 0.072, 0.043));
  }
  float d = min(body, min(nearWing, farWing));
  vec3 col = mix(c0, c1, 0.22 * fillw(farWing, 0.09)) * p_shade;
  float rim = smoothstep(-0.032, 0.0, d) * smoothstep(-0.14, 0.54, q.y);
  col = mix(col, c1, 0.46 * rim);
  return vec4(inked(col, d * 3.0), fillw(d, 0.08));
}`,
});
