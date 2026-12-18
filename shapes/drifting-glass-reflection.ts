import { defineShape } from '../core/define.ts';

export const glassEdge = defineShape({
  name: 'drift-glass-edge',
  about: 'A polished pane with light catching opposite edges of its bevel.',
  params: { rim: 0.022 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.87, 0.84);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.07;
  float edge = stroke(d, p_rim);
  float glint = smoothstep(0.15, 1.24, abs(uv.x - uv.y));
  vec3 tint = mix(c0, c1, glint * 0.82);
  float inner = EDGE * stroke(d + 1.8 * p_rim, p_rim * 0.44) * smoothstep(0.52, 0.94, abs(uv.x));
  float wash = EDGE * fillw(d, 0.14) * (0.095 + 0.18 * abs(uv.y));
  return vec4(mix(tint, c2, inner * 0.7), max(wash, max(edge, inner)));
}`,
});

export const borrowedWindow = defineShape({
  name: 'drift-borrowed-window',
  about: 'A reflected bank of sloping window lights interrupted by a transom and narrow mullions.',
  params: { offset: 0, rise: 0, lean: 0.3, span: 0.5, columns: 3, echo: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - p_offset - p_lean * uv.y;
  float y = uv.y - p_rise - x * 0.21;
  x /= 1.0 + 0.12 * y;
  float pitch = 2.0 * p_span / p_columns;
  float cell = (x + p_span) / pitch;
  float jamb = (abs(fract(cell) - 0.5) - mix(0.35, 0.43, EDGE)) * pitch;
  float crossbar = mix(0.061, 0.036, EDGE) - abs(y - 0.18);
  float frame = max(abs(x) - p_span, abs(y) - 0.59);
  float d = max(frame, max(jamb, crossbar));
  float mask = fillw(max(abs(uv.x) - 0.88, abs(uv.y) - 0.84), 0.2);
  float edge = max(PIXEL * 0.57, 0.014);
  float body = fillw(d, 0.33);
  float outline = stroke(EDGE < 0.2 ? frame : d, edge * 1.7);
  float top = smoothstep(-0.55, 0.54, y);
  float sheen = 1.0 - smoothstep(0.01, 0.38, abs(x + y * 0.36));
  vec3 tint = mix(c1, c0, 0.32 + 0.62 * top);
  tint = mix(tint, c2, sheen * 0.58 + 0.18 * top);
  float light = mix(1.0, 0.32 + 0.58 * top + 0.1 * sheen, EDGE);
  float a = mix(body * light, outline, p_echo);
  return vec4(tint, a * mask);
}`,
});

export const glassSkim = defineShape({
  name: 'drift-glass-skim',
  about: 'Pairs of tapered surface highlights at a different angle to the reflected lights.',
  params: { offset: 0, breadth: 0.05, lean: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - p_offset - uv.y * p_lean;
  float left = max(abs(x + 0.71) - max(PIXEL * 0.71, p_breadth * (1.0 - 2.0 * abs(uv.y - 0.34))), abs(uv.y - 0.34) - 0.43);
  float right = max(abs(x - 0.66) - max(PIXEL * 0.71, p_breadth * (0.83 - 1.6 * abs(uv.y + 0.29))), abs(uv.y + 0.29) - 0.46);
  float sliver = max(abs(x + 0.58) - max(PIXEL * 0.63, p_breadth * (0.43 - abs(uv.y - 0.48))), abs(uv.y - 0.48) - 0.27);
  float d = min(min(left, right), sliver);
  float reach = 0.86 - 0.32 * p_lean;
  float cut = max(abs(uv.x) - 0.87, abs(uv.y) - reach);
  return vec4(mix(c0, c1, smoothstep(-0.7, 0.7, uv.y)), fillw(max(d, cut), 0.25));
}`,
});
