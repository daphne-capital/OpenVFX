import { defineShape } from '../core/define.ts';

export const sailplane = defineShape({
  name: 'net-orbit-sailplane',
  about: 'A long-winged glider seen from overhead, with striped tips and a glazed cockpit.',
  params: { bank: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = abs(uv.y) / p_bank;
  float wing = max(y - 0.94, abs(x - 0.12 + 0.20*y) - (0.17 - 0.09*y));
  float tail = max(y - 0.34, abs(x + 0.57 + 0.23*y) - (0.105 - 0.11*y));
  float stem = max(abs(x + 0.12) - 0.61, abs(uv.y) - max(0.046, 0.094 + 0.085*x));
  float nose = length(vec2(x - 0.45, uv.y * 1.42)) - 0.19;
  float body = min(nose, stem);
  float d = min(body, min(wing, tail));
  vec3 paint = mix(c0, c1, step(0.74, y) + step(y, 0.63)*step(0.55, y));
  if (tail < 0.0) paint = c1;
  if (body < 0.0) paint = mix(c0, c2, 0.5 + 0.45*sign(uv.y));
  if (length(vec2((x - 0.33)*0.57, uv.y)) < 0.083) paint = c1;
  return vec4(inked(paint, d*1.65), fillw(d, 0.13));
}`,
});

export const reefSpur = defineShape({
  name: 'net-orbit-reef',
  about: 'An angular, split rock with a sunward facet and a narrow hooked peak.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float base = max(abs(x + 0.08*y) - 0.81, abs(y + 0.31) - 0.48);
  base = max(base, max(abs(x - 0.15) + 0.86*y - 0.54, abs(x + 0.08) - 0.7*y - 1.04));
  float peak = max(max(x - 0.37 + 0.41*y, -x - 0.44 + 0.51*y), abs(y - 0.24) - 0.60);
  float spur = max(max(x - 0.69 + 0.08*y, -x + 0.1 + 0.71*y), abs(y - 0.08) - 0.48);
  float d = min(base, min(peak, spur));
  vec3 paint = mix(c0, c1, step(x, -0.1 + 0.22*y));
  if (y < -0.27 + 0.24*x) paint = c0;
  if (y > 0.4 + abs(x)*0.22 && x < 0.04) paint = c2;
  return vec4(inked(paint, d), fillw(d, 0.45));
}`,
});
