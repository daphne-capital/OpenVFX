import { defineShape } from '../core/define.ts';

// Both passes share the same distance field, including the irregularities in the bank.
export const carvedInk = defineShape({
  name: 'carved-ink',
  about: 'A wet blot cut away by three connected strokes, with a raised lip on the exposed edge.',
  params: { cut: 0, groove: 0.078, rough: 0.08, bend: 0.32, lip: 0, glint: 1 },
  glsl: `float furrow(vec2 q, vec2 a, vec2 b, float progress, float start, float endRad) {
  vec2 axis = b - a;
  float t = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, clamp(progress, 0.0, 1.0));
  float pressure = mix(start, endRad, t) + 0.25 * sin(3.14159 * t);
  return length(q - a - t * axis) - p_groove * pressure + 2.0 * max(0.0, -progress);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.12);
  vec2 offset = vec2(PLAY * 24.0, PLAY * 9.0);
  float swell = vnoise(4.3 * q + offset) - 0.5;
  float grain = vnoise(17.0 * q + offset) - 0.5;
  float edge = length(q) - 0.76 + p_rough * (2.35 * swell + 0.55 * grain) + 0.044 * sin(9.0 * q.x + 4.0 * q.y);
  vec2 a = vec2(0.19, 0.56);
  vec2 b = vec2(-p_bend, -0.045);
  vec2 c = vec2(p_bend * 0.86, 0.095);
  vec2 d = vec2(-0.22, -0.56);
  vec2 v = q + vec2(0.009 * grain, 0.014 * grain + 0.014 * sin(q.x * 9.0));
  float groove = min(furrow(v, a, b, p_cut, 0.12, 0.83), min(
    furrow(v, b, c, p_cut - 1.0, 0.83, 0.78), furrow(v, c, d, p_cut - 2.0, 0.78, 0.06)));
  float bank = max(edge, -groove);
  if (p_lip > 0.5) {
    float raised = max(bank, groove - (0.046 + 0.018 * sin(19.0 * q.x + 11.0 * q.y)));
    float reflection = smoothstep(0.42, 0.76, 0.5 + 0.5 * sin(11.0 * q.x - 6.0 * q.y + p_cut));
    return vec4(mix(c0, c1, reflection * p_glint), fillw(raised, 0.065));
  }
  float rim = smoothstep(-0.23, -0.06, edge);
  float wash = smoothstep(-0.48, 0.58, q.y - 0.38 * q.x + 0.55 * swell);
  vec3 dye = mix(c1, c0, wash) * (0.53 + 0.23 * swell);
  dye = mix(dye, c2 * 0.75, rim * 0.86);
  dye *= 0.53 + 0.47 * smoothstep(0.045, 0.12, groove);
  float gleam = max(abs(edge + 0.09) - 0.026, 0.41 - q.y + 0.42 * q.x + 0.14 * grain);
  float spot = length((q - vec2(-0.39, 0.36)) * vec2(0.64, 1.28)) - 0.065;
  dye = mix(dye, mix(c0, c2, 0.28) * 1.45, fillw(min(gleam, spot), 0.045) * p_glint);
  return vec4(inked(dye, bank), fillw(bank, 0.16));
}`,
});

export const inkPearl = defineShape({
  name: 'carved-ink-pearl',
  about: 'A group of up to three ink beads with off-centre reflections.',
  params: { count: 3, radius: 0.28, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv + vec2(0.24, 0.31) * p_spread) / p_radius;
  if (p_count > 1.5) {
    vec2 mid = (uv - vec2(0.32, 0.04) * p_spread) / (p_radius * 0.59);
    if (length(mid) < length(q)) q = mid;
  }
  if (p_count > 2.5) {
    vec2 tip = (uv - vec2(0.05, 0.54) * p_spread) / (p_radius * 0.42);
    if (length(tip) < length(q)) q = tip;
  }
  float edge = (length(q) - 0.86) * p_radius;
  vec3 paint = mix(c0 * 0.58, c1, smoothstep(-0.5, 0.8, q.y));
  paint = mix(paint, c2, fillw((length(q - vec2(-0.28, 0.34)) - 0.21) * p_radius, 0.06));
  return vec4(inked(paint, edge), fillw(edge, p_radius));
}`,
});
