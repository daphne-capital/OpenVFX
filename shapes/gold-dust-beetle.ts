import { defineShape } from '../core/index.ts';

export const dustPrint = defineShape({
  name: 'beetle-dust-print',
  about: 'A scattered pinch of fine and coarse grains left at one contact point.',
  params: { spread: 1, grain: 0.12, age: 0, gap: 0.52, patch: 0.38, lead: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float side = sign(uv.y);
  vec2 local = (uv - vec2(-0.306 * p_gap * side * p_lead, p_gap * side)) / p_patch;
  float d = 2.0;
  float tint = 0.0;
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    vec2 h = vec2(hash21(vec2(n, SEED * 24.0)), hash21(vec2(SEED * 13.0, n + 7.0)));
    vec2 at = (h - 0.5) * vec2(1.52, 1.22) * p_spread;
    float r = p_grain * (1.0 - n * 0.083) * (1.0 - smoothstep(0.47, 1.0, p_age + n * 0.018));
    vec2 delta = abs(local - side * at);
    float grain = mix(length(delta), delta.x + delta.y, h.x) - r;
    if (grain < d) { d = grain; tint = h.y; }
  }
  vec3 ore = mix(c0, c1, 0.52 * smoothstep(0.55, 0.96, tint));
  vec3 metal = mix(ore, c2, 0.46 * fillw(d + 0.075, 0.06));
  return vec4(inked(metal, d), fillw(d, 0.095));
}`,
});

export const dustGleam = defineShape({
  name: 'beetle-dust-gleam',
  about: 'Four pointed reflection on an isolated fleck of metal.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = (a.x + 0.12) * (a.y + 0.12) - 0.12;
  return vec4(mix(c0, c1, fillw(length(uv) - 0.22, 0.18)), fillw(d, 0.14));
}`,
});

export const dustBeetle = defineShape({
  name: 'dust-beetle',
  about: 'A jewel beetle seen from above, walking in alternating tripods with jointed feet and sweeping feelers.',
  params: { phase: 0, stride: 0.15, sweep: 0.5 },
  glsl: `float beetleLink(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float beetleOval(vec2 q, vec2 r) { return (length(q / r) - 1.0) * min(r.x, r.y); }
vec4 shape(vec2 uv) {
  float side = sign(uv.y);
  vec2 q = vec2(uv.x, abs(uv.y));
  float walk = side * sin(p_phase);
  float lift = side * cos(p_phase);
  float joint = max(0.046, 0.61 * PIXEL);
  float limb = 1.0;
  for (int j = 0; j < 3; j++) {
    float row = float(j) - 1.0;
    float group = 2.0 * abs(row) - 1.0;
    float dx = p_stride * walk * group;
    vec2 hip = vec2(0.015 + 0.21 * row, 0.17);
    vec2 knee = vec2(0.36 * row + dx * 0.42, 0.53 - 0.045 * row * row);
    vec2 foot = vec2(0.53 * row + dx, 0.76 - 0.115 * row * row - 0.12 * max(0.0, lift * group));
    limb = min(limb, beetleLink(q, hip, knee) - 1.36 * joint);
    limb = min(limb, beetleLink(q, knee, foot) - joint);
    limb = min(limb, length(q - foot) - 1.32 * joint);
  }
  vec2 bend = vec2(0.69, 0.145 + 0.052 * walk);
  vec2 tip = vec2(0.87 + 0.035 * lift, 0.32 + 0.086 * walk);
  float wire = min(beetleLink(q, vec2(0.48, 0.095), bend), beetleLink(q, bend, tip));
  limb = min(limb, wire - 0.024);
  float knob = length(q - tip) - 0.055;
  float shell = beetleOval(q + vec2(0.215, 0.0), vec2(0.495, 0.368));
  float bib = beetleOval(q - vec2(0.22, 0.0), vec2(0.208, 0.302));
  float head = beetleOval(q - vec2(0.444, 0.0), vec2(0.17, 0.216));
  float eye = length(q - vec2(0.493, 0.154)) - 0.064;
  float body = min(shell, min(bib, head));
  float d = min(min(limb, knob), min(body, eye));
  vec3 paint = mix(c1, c0, 0.34);
  paint = mix(paint, c0, fillw(knob, 0.05));
  float vault = clamp(-shell * 3.6, 0.0, 1.0);
  vec3 wing = mix(c1, c0, 0.45 + 0.55 * vault);
  float seam = min(q.y - 0.023, abs(shell + 0.047) - 0.015);
  wing = mix(wing, c1, fillw(seam, 0.025));
  float spots = min(length(q - vec2(-0.39, 0.154)) - 0.078, length(q - vec2(-0.118, 0.228)) - 0.061);
  wing = mix(wing, c1, fillw(spots, 0.08));
  float shine = abs(q.x - 0.36 * uv.y - p_sweep) - 0.044;
  wing = mix(wing, c2, 0.62 * fillw(shine, 0.09) * vault);
  paint = mix(paint, wing, fillw(shell, 0.35));
  paint = mix(paint, mix(c1, c2, 0.58 * fillw(bib + 0.072, 0.16)), fillw(bib, 0.23));
  paint = mix(paint, c1, fillw(head, 0.18));
  paint = mix(paint, c0, fillw(eye, 0.06));
  paint = mix(paint, c2, fillw(length(q - vec2(0.518, 0.158)) - 0.031, 0.03));
  return vec4(inked(paint, d), fillw(d, 0.11));
}`,
});
