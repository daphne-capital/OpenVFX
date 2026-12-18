import { defineShape } from '../core/index.ts';

const panel = `
float panelDistance(vec2 q, vec2 halfSize, float corner) {
  vec2 e = abs(q) - halfSize + corner;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - corner;
}`;

export const tapCard = defineShape({
  name: 'tap-card',
  about: 'A bevelled chip card with a sweeping two-tone face and embossed lines.',
  params: { centre: -0.55, tilt: 0.1, span: 0.34 },
  glsl: `${panel}
vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * (uv - vec2(p_centre, 0.04)) / p_span;
  float d = panelDistance(q, vec2(1.0, 0.625), 0.14);
  float arc = length(q - vec2(0.96, -1.12)) - 1.34;
  vec3 face = mix(c0, c1, fillw(arc, 0.16));
  face = mix(face, c2, stroke(arc, 0.033));
  vec2 chip = q - vec2(0.53, 0.12);
  float metal = panelDistance(chip, vec2(0.25, 0.19), 0.055);
  float seam = min(abs(chip.y), abs(abs(chip.x) - 0.095));
  face = mix(face, mix(c2, c1, fillw(seam - 0.014, 0.05)), fillw(metal, 0.15));
  float text = panelDistance(q - vec2(-0.46, 0.34), vec2(0.33, 0.048), 0.04);
  text = min(text, panelDistance(q - vec2(-0.54, 0.15), vec2(0.25, 0.037), 0.03));
  float bars = panelDistance(vec2(mod(q.x + 0.8, 0.4) - 0.2, q.y + 0.34), vec2(0.14, 0.044), 0.03);
  face = mix(face, c2, fillw(min(text, max(bars, abs(q.x) - 0.79)), 0.09));
  return vec4(inked(face, d), fillw(d, 0.35));
}`,
});

export const tapTerminal = defineShape({
  name: 'tap-terminal',
  about: 'Handheld reader with a recessed glass display, keypad and lower lip.',
  params: { span: 0.29, centre: 0.61 },
  glsl: `${panel}
vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_centre, 0.0)) / p_span;
  float d = panelDistance(q, vec2(1.0, 1.65), 0.28);
  float bevel = panelDistance(q - vec2(0.0, 0.095), vec2(0.935, 1.49), 0.23);
  vec3 body = mix(c0, c1, fillw(bevel, 0.25));
  float glass = panelDistance(q - vec2(0.0, 0.58), vec2(0.77, 0.76), 0.14);
  body = mix(body, c0 * (0.42 + 0.17 * q.y), fillw(glass, 0.22));
  body = mix(body, c2, stroke(glass, 0.04));
  vec2 grid = q - vec2(0.0, -0.78);
  vec2 cell = mod(grid + vec2(0.255, 0.17), vec2(0.51, 0.34)) - vec2(0.255, 0.17);
  float key = panelDistance(cell, vec2(0.19, 0.108), 0.055);
  key = max(key, max(abs(grid.x) - 0.76, abs(grid.y) - 0.5));
  body = mix(body, grid.x > 0.26 && grid.y < -0.17 ? c2 : c0, fillw(key, 0.12));
  return vec4(inked(body, d), fillw(d, 0.38));
}`,
});

export const tapWave = defineShape({
  name: 'tap-wave',
  about: 'Round-ended radio wave with a narrow crest above a soft luminous fringe.',
  params: { radius: 0.3, width: 0.03, angle: 0.72, origin: -0.23, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - p_origin, abs(uv.y - 0.04));
  vec2 tip = vec2(cos(p_angle), sin(p_angle));
  float line = q.y * tip.x > q.x * tip.y ? length(q - p_radius * tip) : abs(length(q) - p_radius);
  float d = line - p_width;
  float edge = PIXEL > 0.0 ? stroke(line, 2.0 * p_width) : fillw(d, p_width);
  float aura = halo(max(d, 0.0), p_width * 2.4) * p_shine;
  return vec4(mix(c0, c1, fillw(line - 0.38 * p_width, p_width)), max(edge, aura));
}`,
});

export const tapReceipt = defineShape({
  name: 'tap-receipt',
  about: 'A check stroke that writes itself across the reader display.',
  params: { span: 0.29, centre: 0.61, draw: 1, weight: 0.1 },
  glsl: `float tapSegment(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / max(0.00001, dot(v, v)), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_centre, 0.0)) / p_span - vec2(0.0, 0.58);
  vec2 a = vec2(-0.47, 0.04), b = vec2(-0.13, -0.3), c = vec2(0.47, 0.34);
  vec2 bend = mix(a, b, min(1.0, p_draw * 3.0));
  float d = min(tapSegment(q, a, bend), tapSegment(q, bend, mix(bend, c, max(0.0, 1.5 * p_draw - 0.5))));
  return vec4(mix(c0, c1, fillw(d - 0.4 * p_weight, 0.05)), fillw(d - p_weight, 0.09));
}`,
});
