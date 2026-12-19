import { defineShape } from '../core/define.ts';

export const biscuitEdge = defineShape({
  name: 'biscuit-edge',
  about: 'A scalloped pastry cutter with a travelling glint on the raised edge.',
  params: { flutes: 16, width: 0.06, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float wave = cos(p_flutes * a);
  float r = 0.705 + (0.54 / p_flutes) * wave;
  float d = abs(length(uv) - r) / sqrt(1.0 + 0.58 * (1.0 - wave * wave));
  float shine = smoothstep(0.55, 1.0, cos(a - p_phase));
  float w = p_width * (1.0 + 0.22 * shine);
  float line = stroke(d, w);
  float aura = EDGE * 0.65 * halo(d, 2.1 * w);
  float shade = smoothstep(0.03, 0.72, -cos(a - p_phase));
  vec3 enamel = mix(mix(c0, c1, shade), c2, 0.1 + 0.9 * shine);
  return vec4(mix(c1, enamel, line), max(line, aura));
}`,
});

export const sugarBorder = defineShape({
  name: 'sugar-border',
  about: 'A ring of round sugar beads pressed into the border of a biscuit.',
  params: { beads: 16, size: 0.035, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float sector = 6.2831853 / p_beads;
  float local = mod(a + 0.5 * sector, sector) - 0.5 * sector;
  vec2 q = length(uv) * vec2(cos(local), sin(local)) - vec2(0.564, 0.0);
  float glint = smoothstep(0.6, 1.0, cos(a - p_phase));
  float d = length(q) - max(p_size * (1.0 + 0.36 * glint), PIXEL * 0.62);
  return vec4(mix(c0, c1, glint), max(fillw(d, p_size), EDGE * 0.44 * halo(max(0.0, d), p_size)));
}`,
});

export const gingerbreadPrint = defineShape({
  name: 'gingerbread-print',
  about: 'Hollow gingerbread figure with round toes, icing buttons and a smile.',
  params: { width: 0.05, phase: 0 },
  glsl: `float finger(vec2 q, vec2 a, vec2 b, float radius) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0)) - radius;
}
float joinDough(float a, float b) {
  float k = max(0.055 - abs(a - b), 0.0);
  return min(a, b) - k * k / 0.22;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float body = finger(q, vec2(0.0, -0.11), vec2(0.0, 0.077), 0.137);
  float arm = finger(q, vec2(0.084, 0.064), vec2(0.307, 0.108), 0.083);
  float leg = finger(q, vec2(0.058, -0.117), vec2(0.19, -0.33), 0.094);
  float head = length(q - vec2(0.0, 0.286)) - 0.161;
  float d = joinDough(joinDough(joinDough(body, leg), arm), head);
  float eyes = length(q - vec2(0.058, 0.313));
  float smile = length(q - vec2(0.0, 0.291));
  float mouth = max(abs(smile - 0.073) - 0.018, q.y - 0.259);
  float buttons = length(vec2(q.x, abs(q.y + 0.045) - 0.067));
  float detail = min(min(eyes - 0.029, buttons - 0.04), mouth);
  float icing = fillw(detail, 0.035);
  float line = stroke(d, p_width);
  float gleam = smoothstep(0.0, 0.45, dot(uv, vec2(cos(p_phase), sin(p_phase))));
  vec3 colour = mix(c1, mix(c0, c2, gleam), line);
  float bloom = EDGE * 0.58 * halo(abs(d), 2.2 * p_width);
  vec3 trim = mix(c1, c2, smoothstep(0.15, 0.5, EDGE));
  return vec4(mix(colour, trim, icing), max(icing, max(line, bloom)));
}`,
});
