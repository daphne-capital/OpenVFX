import { defineShape } from '../core/define.ts';

// Four monoline capitals in a single signed coordinate system. Inverting the
// projection flips both the letter order and the handedness of each stroke.
export const mirrorOpen = defineShape({
  name: 'mirror-open',
  about: 'An OPEN inscription turning about its vertical axis, with an optional rippled underside.',
  params: { face: 1, depth: 0, weight: 0.108, reflection: 0, wave: 0.06, phase: 0, shine: 0 },
  glsl: `float penLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float penBox(vec2 q, vec2 halfSize, float r) {
  vec2 d = abs(q) - halfSize + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(2.45, 1.0);
  float y = q.y;
  if (p_reflection > 0.5) {
    q.y = -q.y;
    q.x += p_wave * (sin(y * 14.0 + p_phase) + 0.43 * sin(y * 31.0 - p_phase)) * (0.7 - 0.45 * y);
  }
  float foreshorten = max(0.033, abs(p_face));
  q.x /= p_face < 0.0 ? -foreshorten : foreshorten;
  // The near edge is taller and wider as the lettering swings through profile.
  q /= max(0.5, 1.0 + 0.10 * p_depth * q.x);
  vec2 o = q + vec2(1.56, 0.0);
  float d = abs(penBox(o, vec2(0.34, 0.53), 0.32));
  vec2 p = q + vec2(0.52, 0.0);
  d = min(d, penLine(p, vec2(-0.31, -0.53), vec2(-0.31, 0.53)));
  vec2 bowl = p - vec2(0.01, 0.25);
  d = min(d, abs(penBox(bowl, vec2(0.32, 0.28), clamp(0.29 + bowl.x, 0.0, 0.27))));
  vec2 e = q - vec2(0.52, 0.0);
  d = min(d, penLine(e, vec2(-0.31, -0.53), vec2(-0.31, 0.53)));
  d = min(d, penLine(vec2(e.x, abs(e.y)), vec2(-0.31, 0.53), vec2(0.30, 0.53)));
  d = min(d, penLine(e, vec2(-0.31, 0.0), vec2(0.18, 0.0)));
  vec2 n = q - vec2(1.56, 0.0);
  d = min(d, penLine(vec2(abs(n.x), n.y), vec2(0.32, 0.53), vec2(0.32, -0.53)));
  d = min(d, penLine(n, vec2(-0.32, 0.53), vec2(0.32, -0.53)));
  float sd = d - p_weight;
  float gleam = 1.0 - smoothstep(0.03, 0.34, abs(uv.x - 0.12 * y - p_shine));
  vec3 rgb = mix(c0, c1, smoothstep(-0.44, 0.36, y));
  rgb = mix(rgb, c2, max(gleam, 0.68 * (1.0 - foreshorten)));
  if (p_reflection > 0.5) {
    float slit = abs(y + 0.28 + 0.07 * sin(uv.x * 7.0 + p_phase));
    sd = max(sd, 0.038 - slit);
  }
  float edge = abs(uv.x) - 0.024 * (1.0 - smoothstep(0.05, 0.22, foreshorten));
  float profile = max(edge, abs(y) - 0.64);
  sd = mix(profile, sd, smoothstep(0.09, 0.24, foreshorten));
  float coverage = fillw(sd, 0.13);
  float bloom = EDGE * 0.38 * halo(max(sd, 0.0), 0.12);
  return vec4(inked(rgb, sd * 1.8), max(coverage, bloom));
}`,
});
