import { defineShape } from '../core/define.ts';

/** Side view: a domed wing case, a collar and a separate little head. */
export const airBeetle = defineShape({
  name: 'air-beetle',
  about: 'A spotted climbing beetle with a curved wing margin and a bright eye.',
  params: { dome: 1, spot: 1, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + 0.19, (uv.y + 0.19) / p_dome - 0.19);
  float back = (length((q - vec2(0.0, 0.04)) / vec2(0.59, 0.50)) - 1.0) * 0.52;
  float rim = q.y + 0.17 - 0.21 * q.x * q.x;
  float wing = max(back, max(-rim, q.x - 0.51 + 0.21 * q.y));
  float belly = (length((uv - vec2(-0.07, -0.125)) / vec2(0.62, 0.166)) - 1.0) * 0.23;
  float neck = (length((uv - vec2(0.315, 0.034)) / vec2(0.247, 0.287)) - 1.0) * 0.26;
  float head = (length((uv - vec2(0.561, -0.028)) / vec2(0.216, 0.204)) - 1.0) * 0.21;
  float d = min(min(wing, belly), min(head, neck));
  vec3 paint = c1;
  paint = mix(paint, c2, fillw(neck + 0.038, 0.24));
  paint = mix(paint, c1, fillw(head, 0.2));
  float eye = length(uv - vec2(0.615, 0.02));
  paint = mix(paint, c2, fillw(eye - 0.088, 0.08));
  paint = mix(paint, c1, fillw(length(uv - vec2(0.64, 0.021)) - 0.045, 0.05));
  float dots = min(length(q - vec2(-0.31, 0.111)) - 0.099 * p_spot,
                   length(q - vec2(-0.014, 0.24)) - 0.125 * p_spot);
  dots = min(dots, length(q - vec2(0.266, 0.075)) - 0.095 * p_spot);
  vec3 shell = mix(c0, c1, fillw(dots, 0.09));
  float shine = max(abs(back + 0.092) - 0.031, abs(q.x + 0.19 - p_gleam) - 0.173);
  shell = mix(shell, c2, fillw(min(rim - 0.065, max(shine, 0.27 - q.y)), 0.08));
  paint = mix(paint, c1, fillw(wing - 0.026, 0.2));
  paint = mix(paint, shell, fillw(wing, 0.24));
  return vec4(inked(paint, d * 1.6), fillw(d, 0.4));
}`,
});
