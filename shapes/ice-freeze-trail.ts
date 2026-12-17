import { defineShape } from '../core/define.ts';

// Project the top as a diamond, then extrude it down to the two near faces.
export const frozenFloe = defineShape({
  name: 'frozen-floe',
  about: 'A slab of ice with a frosted bevel and a reflection across the top.',
  params: { depth: 0.3, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_depth * 0.5);
  float slope = 0.53;
  float roof = (0.9 - abs(q.x)) * slope;
  float top = abs(q.y) - roof;
  float wall = max(abs(q.x) - 0.9, max(q.y, -q.y - p_depth) - roof);
  float d = wall + 0.022;
  float ridge = stroke(q.x, 0.04) * step(q.y, -roof);
  vec3 side = mix(c1, c0, step(q.x, 0.0) * 0.58 + ridge * 0.36);
  float streak = q.x - q.y * 0.84 + 0.23 - 0.1 * SEED;
  float shine = max(stroke(streak, 0.19), stroke(streak - 0.21, 0.045));
  vec3 cap = mix(c0, c2, 0.34 + 0.4 * shine);
  vec3 ice = mix(side, cap, fillw(top, 0.4));
  ice = mix(ice, c2, max(stroke(top, 0.074), p_gleam * 0.65));
  return vec4(inked(ice, d), fillw(d, 0.48));
}`,
});
