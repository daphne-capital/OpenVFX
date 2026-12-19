import { defineShape } from '../core/define.ts';

// The two lips share a broken contour so that the teeth mesh again at the end of a breath.
export const breathShell = defineShape({
  name: 'breath-shell',
  about: 'A stippled shell in two interlocking pieces, or just the light in the split.',
  params: { gap: 0.06, beat: 0.5, teeth: 4, tilt: 0, phase: 0, seam: 0 },
  glsl: `float splinter(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0));
}
float fault(float x) {
  float w = x * p_teeth + p_phase + 0.21 * sin(6.7 * x + p_phase);
  float z = floor(w);
  float apex = 0.36 + 0.28 * hash21(vec2(z, p_phase));
  float tooth = min(fract(w) / apex, (1.0 - fract(w)) / (1.0 - apex));
  return -0.095 + p_tilt * x + 0.11 * x * x + tooth * (0.14 + 0.13 * hash21(vec2(z, 5.1)));
}
vec4 shape(vec2 uv) {
  float split = uv.y - fault(uv.x);
  float side = sign(split);
  vec2 q = uv - vec2(0.0, side * p_gap);
  vec2 egg = vec2(q.x / (0.7 - 0.12 * q.y), q.y / 0.81);
  float edge = (length(egg) - 1.0) * 0.7;
  float lip = (abs(split) - p_gap) * 0.55;
  vec2 root = vec2(-0.16, fault(-0.16));
  vec2 elbow = root + vec2(-0.15, 0.26);
  float crack = min(splinter(q, root, elbow), splinter(q, elbow, elbow + vec2(0.09, 0.025)));
  crack = min(crack, splinter(q, elbow + vec2(0.09, 0.025), elbow + vec2(-0.04, 0.27)));
  crack = min(crack, splinter(q, elbow, elbow + vec2(-0.21, 0.08)));
  vec2 base = vec2(0.28, fault(0.28));
  vec2 fork = base + vec2(-0.18, -0.23);
  crack = min(crack, min(splinter(q, base, fork), splinter(q, fork, fork + vec2(0.15, -0.17))));
  crack = min(crack, splinter(q, fork, fork + vec2(-0.2, -0.06)));
  float fissure = crack - max(0.64 * PIXEL, 0.012 + 0.015 * p_beat);
  float cut = min(lip, fissure);
  if (p_seam > 0.5) {
    float d = max(cut, edge + 0.009);
    float heat = 1.0 - smoothstep(0.0, 0.09, abs(split));
    vec3 fire = mix(c0, c1, heat * (0.35 + 0.65 * p_beat));
    float aura = halo(max(d, 0.0), 0.05 + p_beat * 0.11);
    return vec4(mix(c2, fire, fillw(d, 0.12)), max(fillw(d, 0.12), EDGE * 0.65 * aura));
  }
  float d = max(edge, -cut);
  float depth = sqrt(max(0.0, 1.0 - dot(egg, egg)));
  float diffuse = dot(vec3(egg, depth), vec3(-0.53, 0.62, 0.58));
  float shade = smoothstep(-0.32, 0.81, diffuse);
  if (EDGE < 0.2) shade = 0.16 + 0.69 * step(0.28, diffuse);
  vec3 paint = mix(c1, c0, shade);
  vec2 grain = q * 7.5 + p_phase;
  float speck = hash21(floor(grain));
  float dotD = length(fract(grain) - 0.5) - 0.19 * speck;
  paint = mix(paint, c1, 0.65 * step(0.67, speck) * fillw(dotD / 7.5, 0.08));
  float shine = length((egg - vec2(-0.39, 0.52)) * vec2(1.4, 0.91));
  float band = 1.0 - smoothstep(0.0, 0.12, abs(q.y + 0.38 - 0.38 * q.x * q.x - 0.88 * p_beat));
  paint = mix(paint, c2, max(0.72 * fillw(shine - 0.155, 0.14), 0.25 * band));
  paint = mix(paint, c2, 0.55 * (1.0 - smoothstep(0.0, 0.04, cut)));
  return vec4(inked(paint, d * 1.9), fillw(d, 0.25));
}`,
});
