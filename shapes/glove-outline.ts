import { defineShape } from '../core/define.ts';

/** The same signed edge drives both the diffuse light and the narrow moving highlight. */
export const gloveOutline = defineShape({
  name: 'glove-outline',
  about: 'Paired open gloves with inset wrist bands, splayed fingers and a light travelling up the edge.',
  params: { gap: 0.46, lean: 0.12, width: 0.025, reach: 1, layer: 0, sweep: 0, veil: 1 },
  glsl: `float gloveBox(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
float gloveLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) - p_gap, uv.y);
  q.x -= p_lean * q.y;
  float h = q.y + 0.035;
  float d = gloveBox(vec2(q.x, h), vec2(0.261 + 0.11 * h, 0.295), 0.106);
  float tips = p_reach * 0.42;
  d = min(d, gloveLine(q, vec2(-0.201, 0.13), vec2(-0.25, 0.18 + tips)) - 0.061);
  d = min(d, gloveLine(q, vec2(-0.061, 0.18), vec2(-0.082, 0.26 + tips)) - 0.063);
  d = min(d, gloveLine(q, vec2(0.078, 0.17), vec2(0.103, 0.205 + tips)) - 0.059);
  d = min(d, gloveLine(q, vec2(0.208, 0.125), vec2(0.277, 0.085 + tips * 0.86)) - 0.054);
  d = min(d, gloveLine(q, vec2(-0.155, -0.21), vec2(-0.368, 0.056)) - 0.078);
  float cuff = gloveBox(q + vec2(0.0, 0.435), vec2(0.218 - 0.13 * (q.y + 0.435), 0.154), 0.046);
  d = min(d, cuff);
  float edge = abs(d);
  float wave = abs(q.y - p_sweep + 0.23 * q.x);
  float shine = 1.0 - smoothstep(0.0, 0.25, wave);
  float w = p_width * (1.0 + 0.35 * shine);
  float cut = p_veil - q.y + 0.3 * q.x;
  float show = EDGE > 0.2 ? smoothstep(-0.66, 0.66, cut) : step(0.0, cut);
  if (p_layer < 0.5) {
    float haze = EDGE > 0.2 ? halo(edge, w) : fillw(edge - w * 0.32, 0.08);
    return vec4(mix(c1, c0, smoothstep(-0.43, 0.38, q.y)), haze * show);
  }
  if (p_layer < 1.5) {
    float line = stroke(d, w);
    vec3 tint = mix(c1, c0, smoothstep(-0.52, 0.36, q.y));
    return vec4(mix(tint, c2, 0.28 + 0.72 * shine), line * show);
  }
  float band = gloveBox(q + vec2(0.0, 0.435), vec2(0.179, 0.079), 0.026);
  vec2 fold = vec2(abs(q.x), q.y);
  float seam = gloveLine(fold, vec2(0.065, -0.155), vec2(0.125, 0.092));
  seam = min(seam, gloveLine(q, vec2(0.0, -0.116), vec2(0.0, 0.124)));
  float mark = min(abs(band), seam);
  return vec4(mix(c0, c1, shine), stroke(mark, w) * show);
}`,
});
