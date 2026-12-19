import { defineShape } from '../core/define.ts';

// Both passes use the outside of the union, so no seams light up at the elbows or neck.
export const crowdContour = defineShape({
  name: 'crowd-freeze-contour',
  about: 'A cheering spectator or the light travelling up the edge of the same pose.',
  params: { rim: 0, spread: 1, left: 0.7, right: 0.9, tilt: 0, hair: 0, strokeSize: 0.05, sweep: 1, flare: 0.12, cut: -0.8 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - t * ab) - mix(ra, rb, t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= (q.y + 0.38) * p_tilt;
  vec2 skull = q - vec2(0.0, 0.26);
  float head = length(skull * vec2(1.04, 0.86)) - 0.158;
  float tuft = length(skull - vec2(0.092, 0.14)) - p_hair;
  float d = min(head, max(tuft, 0.035 - p_hair));
  d = min(d, limb(q, vec2(0.0, 0.14), vec2(0.0, -0.02), 0.075, 0.095));
  float trunk = abs(q.x) - 0.205 - 0.08 * q.y;
  trunk = max(trunk, max(-0.58 - q.y, q.y - 0.025 + 0.27 * abs(q.x)));
  d = min(d, trunk);
  float lift = q.x < 0.0 ? p_left : p_right;
  vec2 v = vec2(abs(q.x), q.y);
  vec2 elbow = vec2((0.47 - 0.11 * lift) * max(0.81, p_spread), -0.21 + 0.46 * lift);
  vec2 fist = elbow + vec2((0.15 - 0.21 * lift) * p_spread, 0.23 + 0.11 * lift);
  d = min(d, limb(v, vec2(0.155, -0.078), elbow, 0.105, 0.064));
  d = min(d, limb(v, elbow, fist, 0.069, 0.048));
  d = min(d, length(v - fist) - 0.081);
  d = min(d, length(v - fist + vec2(0.055, 0.02)) - 0.044);
  float reveal = fillw(p_cut - q.y, 0.09);
  if (p_rim < 0.5) {
    float bib = abs(q.y + 0.145 - abs(q.x) * 0.52) - 0.02;
    float trim = fillw(max(bib, abs(q.x) - 0.145), 0.045);
    vec3 paint = mix(c0, c1, 0.35 * smoothstep(-0.52, 0.24, q.y) + 0.49 * trim);
    paint *= 1.0 - smoothstep(-0.1, 0.1, p_sweep - q.y) * (0.77 - 0.27 * trim);
    return vec4(inked(paint, d * 2.5), fillw(d, 0.16) * reveal);
  }
  float line = abs(d) - 0.5 * max(p_strokeSize, PIXEL);
  float band = p_sweep - q.y;
  float lead = 1.0 - smoothstep(0.0, 0.21, abs(band));
  float edge = fillw(line, 0.06);
  float haze = EDGE * 0.45 * halo(max(line, 0.0), p_flare * 0.65);
  vec3 tint = mix(c0, c1, smoothstep(-0.47, 0.55, q.y));
  vec3 ray = mix(tint, c2, max(lead, 0.55 * fillw(abs(d) - 0.18 * p_strokeSize, 0.035)));
  return vec4(mix(tint, ray, edge), max(edge, haze) * fillw(-band, 0.09) * reveal);
}`,
});
