import { defineShape } from '../core/define.ts';

// All angles are measured clockwise from twelve. Folding the coordinates keeps
// the chapter marks equally spaced even when the dial is very small.
export const chapterRing = defineShape({
  name: 'hourly-chapter-ring',
  about: 'Stepped bezel with minute strokes and four lozenge quarter marks.',
  params: { band: 0.065, index: 0.15, shine: 0, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float turn = a / 6.2831853;
  float quarter = abs(fract(4.0 * turn + 0.5) - 0.5);
  float x = abs(fract(12.0 * turn + 0.5) - 0.5) * 0.405;
  float y = r - 0.803 + p_index * 0.5;
  float batons = max(x - max(0.033, PIXEL * 0.53), abs(y) - p_index * 0.5);
  float jewel = x + abs(y) * 0.62 - 0.065;
  float hour = mix(batons, jewel, 1.0 - step(0.07, quarter));
  float minute = max(abs(fract(turn * 60.0 + 0.5) - 0.5) * 0.084 - 0.007, abs(r - 0.787) - 0.021);
  float rim = abs(r - 0.892) - p_band * 0.5;
  float rail = abs(r - 0.838) - 0.009;
  float d = min(min(rim, rail), min(hour, minute));
  float shine = pow(abs(cos(a - p_shine)), 8.0);
  vec3 metal = mix(c1, c0, 0.32 + 0.54 * shine);
  metal = mix(metal, c2, 0.48 * p_heat + 0.3 * shine * step(0.892, r));
  vec3 col = mix(metal, mix(c0, c2, 0.84), 1.0 - step(0.825, r));
  col = mix(col, c0, 1.0 - step(0.013, abs(r - 0.838)));
  return vec4(inked(col, d * 5.0), fillw(d, 0.052));
}`,
});

export const dialPointer = defineShape({
  name: 'hourly-dial-pointer',
  about: 'A faceted lance hand with a narrow stem and a counterweight.',
  params: { reach: 0.6, breadth: 0.05, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 dir = vec2(sin(p_angle), cos(p_angle));
  float x = dot(uv, vec2(dir.y, -dir.x));
  float y = dot(uv, dir);
  float t = y / p_reach;
  float blade = min(0.42 + t * 0.97, (1.0 - t) * 3.0);
  float d = max(abs(x) - p_breadth * blade, -y);
  float tail = max(abs(x) - p_breadth * 0.36, abs(y + 0.077) - 0.084);
  d = min(d, min(tail, length(vec2(x, y + 0.163)) - p_breadth * 0.68));
  vec3 metal = mix(c0, c1, smoothstep(-0.006, 0.006, x) * 0.60);
  float edge = max(0.009, PIXEL * 0.42);
  return vec4(mix(metal, c2, smoothstep(-0.004, edge, d)), fillw(d - edge, 0.09));
}`,
});

export const hourCrown = defineShape({
  name: 'hourly-crown',
  about: 'Tapered sun rays issuing from a single hour marker with a four-point glint.',
  params: { reach: 0.32, rays: 9, phase: 0, heat: 1, bearing: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = vec2(sin(p_bearing), cos(p_bearing));
  vec2 q = vec2(dot(uv, vec2(axis.y, -axis.x)), dot(uv, axis) - 0.546);
  float r = length(q);
  float angle = atan(q.x, q.y + 0.00001);
  float spoke = angle * (p_rays - 1.0) / 2.58;
  float n = floor(spoke + 0.5);
  float side = abs(n) / (0.5 * (p_rays - 1.0));
  float len = p_reach * (1.0 - 0.56 * side) * (0.83 + 0.17 * cos(n * 3.7 + p_phase));
  if (EDGE < 0.2) len *= sqrt(p_heat);
  float w = max(0.032, PIXEL * 0.64) * p_heat * (1.0 - 0.82 * r / max(0.001, len));
  float rays = max(abs(spoke - n) * r * 2.58 / (p_rays - 1.0) - w, max(r - len, 0.045 - r));
  rays = max(rays, (abs(angle) - 1.44) * r);
  vec2 v = abs(q) / vec2(1.0, 1.35);
  float star = (min(v.x, v.y) + 0.21 * max(v.x, v.y)) - 0.042 * p_heat;
  float d = min(rays, star);
  vec3 col = mix(c2, c0, smoothstep(0.02, 0.14, r));
  col = mix(col, c1, smoothstep(0.13, 0.34, r));
  float light = EDGE * 0.77 * halo(r, 0.19 * p_heat + 0.001);
  float coverage = EDGE < 0.2 ? step(0.055, p_heat) : p_heat;
  return vec4(col, max(light, fillw(d, 0.028) * coverage));
}`,
});
