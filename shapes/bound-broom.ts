import { defineShape } from '../core/define.ts';

// The toe stays on the stroke while the binding leads the loose ends of the straw.
export const boundBroom = defineShape({
  name: 'bound-broom',
  about: 'A hand-bound fan of split straw with a lacquered handle and a pair of ties.',
  params: { lean: 0.5, fan: 0.62, flex: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y + 0.81;
  float t = clamp(y / 0.61, 0.0, 1.0);
  float x = uv.x - p_lean * y * 0.5 - p_flex * t * (2.0 - t);
  float shaft = length(vec2(x, max(abs(y - 1.06) - 0.61, 0.0))) - 0.068;
  float head = length(vec2(x, (y - 1.64) * 1.38)) - 0.098;
  float radius = mix(p_fan, 0.118, t * (1.26 - 0.26 * t));
  float v = x / radius;
  float fibre = fract((v + 1.0) * 5.5);
  float gap = 1.0 - smoothstep(0.0, 0.12, min(fibre, 1.0 - fibre));
  float toe = 0.065 * v * v + 0.048 * v + 0.082 * gap + 0.014 * sin(31.0 * v);
  float straw = max(abs(x) - radius, max(toe - y, y - 0.61));
  float d = min(min(shaft, head), straw);
  vec3 wood = mix(c1, c0, smoothstep(-0.05, 0.05, x));
  wood = mix(wood, c2, 0.72 * (1.0 - smoothstep(0.01, 0.028, abs(x + 0.023))));
  if (head < 0.0 || abs(y - 1.53) < 0.025) wood = c2;
  vec3 brush = mix(c0, c2, 0.28 + 0.24 * cos(9.0 * v) + 0.35 * (1.0 - t));
  brush = mix(brush, c1, (0.76 * gap + 0.19 * t));
  float tie = abs(y - 0.46 + 0.021 * v * v);
  if (tie < 0.077) brush = tie < 0.017 ? c2 : c1;
  vec3 paint = straw < shaft && straw < head ? brush : wood;
  return vec4(inked(paint, d * 1.7), fillw(d, 0.12));
}`,
});
