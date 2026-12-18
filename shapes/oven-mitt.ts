import { defineShape } from '../core/index.ts';

export const ovenMitt = defineShape({
  name: 'oven-mitt',
  about: 'A soft quilted oven glove, bound cuff and hanging loop with springy fabric and drawn motion ticks.',
  params: { layer: 0, lift: 0, bend: 0, press: 0, thumb: 0, quilt: 4, cuff: 0.13, kick: 0 },
  glsl: `float mittLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / max(0.000001, dot(v, v)), 0.0, 1.0));
}
float mittBox(vec2 q, vec2 h, float r) {
  vec2 d = abs(q) - h + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 1.42 + vec2(0.0, 0.18);
  float floorY = -0.71;
  if (p_layer > 2.5) {
    if (p_kick >= 1.0) return vec4(c0, 0.0);
    float side = sign(q.x + 0.095);
    vec2 a = vec2(abs(q.x + 0.095), q.y - floorY);
    float x = 0.56 + 0.19 * p_kick + 0.22 * max(0.0, -side);
    float span = 1.0 - p_kick;
    vec2 tipA = vec2(x + 0.23, 0.11);
    vec2 tipB = vec2(x + 0.10, 0.35 + 0.025 * side);
    float d = mittLine(a, tipA - vec2(0.23, 0.06) * span, tipA);
    float e = mittLine(a, tipB - vec2(0.13, 0.17) * span, tipB);
    return vec4(mix(c0, c1, step(e, d)), fillw(min(d, e) - 0.044 * sqrt(span), 0.04));
  }
  if (p_layer > 1.5) {
    vec2 a = vec2(q.x + 0.05, (q.y - floorY) * 6.5);
    float d = length(a) - (0.55 - p_lift * 0.46 + p_press * 0.35);
    return vec4(c0, fillw(d, 0.3));
  }
  // The binding lands first. Higher rows of quilting keep travelling past the wrist.
  q.y = floorY + (q.y - floorY - p_lift) / (1.0 - p_press);
  float arm = q.y - floorY;
  float flex = arm * (0.24 + 0.53 * arm) - 1.20 * pow(max(0.0, arm - 0.94), 2.0);
  q.x -= p_bend * flex + (PLAY - 0.5) * 0.13 * arm;
  q.x /= 1.0 + p_press * 0.56;
  q.x += 0.095;
  float top = floorY + 2.0 * p_cuff;
  if (p_layer > 0.5) {
    float tab = abs(mittLine(q, vec2(-0.34, floorY + 0.11), vec2(-0.55, floorY + 0.18)) - 0.09) - 0.032;
    float band = mittBox(q - vec2(0.0, floorY + p_cuff), vec2(0.419, p_cuff), 0.048);
    float d = min(tab, band);
    float hem = abs(abs(q.y - floorY - p_cuff) - p_cuff * 0.51) - 0.014;
    vec3 col = mix(c0, c1, 0.19 * smoothstep(0.24, 0.4, q.x));
    float stitches = fillw(abs(fract(q.x * 10.0) - 0.5) - 0.33, 0.04);
    col = mix(col, c2, fillw(hem, 0.03) * fillw(band, 0.05) * stitches);
    return vec4(inked(col, d), fillw(d, 0.1));
  }
  float palm = length(vec2(q.x, max(q.y - 0.39, 0.0))) - 0.385;
  palm = max(palm, floorY + 0.035 - q.y);
  vec2 tip = vec2(0.635 + 0.5 * p_thumb, 0.126 - p_thumb);
  float thumb = mittLine(q, vec2(0.206, -0.274), tip) - 0.158;
  float join = max(0.0, 0.095 - abs(palm - thumb));
  float d = min(palm, thumb) - join * join / 0.38;
  // Bias-cut diamonds with a raised edge on the light side of each seam.
  vec2 bias = vec2(q.x + q.y, q.x - q.y) * p_quilt;
  vec2 diamond = abs(fract(bias) - 0.5);
  float thread = (0.5 - max(diamond.x, diamond.y)) / p_quilt;
  float loft = (1.0 - 4.0 * diamond.x * diamond.x) * (1.0 - 4.0 * diamond.y * diamond.y);
  vec3 col = mix(c0, c1, 0.12 + 0.56 * smoothstep(-0.12, 0.42, q.x) + 0.19 * (1.0 - loft));
  col = mix(col, c2, 0.27 * loft + 0.26 * fillw(abs(d + 0.068) - 0.016, 0.035));
  col = mix(col, c1, 0.84 * fillw(thread - 0.016, 0.038));
  col = mix(col, c1, 0.55 * fillw(q.y - top - 0.044, 0.08));
  return vec4(inked(col, d), fillw(d, 0.16));
}`,
});
