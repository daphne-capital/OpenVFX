import { defineShape } from '../core/define.ts';

// All three layers sample the same moving surface in units of the half-span.
const swell = `float seaLevel(float x, float phase, float height) {
  float a = x * 7.5 - phase;
  return height * (sin(a) - 0.23 * cos(2.0 * a + 0.55) + 0.19 * sin(12.0 * x + phase));
}
float waterDepth(float x, float phase) {
  float width = max(0.0, 1.0 - x*x);
  return width * (0.275 + 0.035 * cos(x * 13.0 + phase) + 0.03 * sin(x * 19.0 - phase));
}`;

export const undertow = defineShape({
  name: 'flotsam-undertow',
  about: 'A scalloped cross section of a swell, with ribbons of reflected light under its surface.',
  params: { phase: 0, height: 0.12 },
  glsl: `${swell}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y * 0.64;
  float top = seaLevel(x, p_phase, p_height);
  float depth = top - y;
  float bed = waterDepth(x, p_phase);
  float d = max(max(-depth, depth - bed), abs(x) - 0.99);
  float glint = sin(15.0 * x + p_phase + depth * 14.0);
  float curl = abs(depth - bed * 0.69 - 0.018 * glint);
  float streak = fillw(max(curl - 0.011, 0.022 * (0.15 - glint)), 0.06);
  vec3 water = mix(c1, c0, smoothstep(0.015, 0.17, depth));
  water = mix(water, c2, 0.72 * streak);
  return vec4(inked(water, d * 3.2), fillw(d, 0.25));
}`,
});

export const wreckTimber = defineShape({
  name: 'flotsam-timber',
  about: 'A split plank with a chipped bevel, a nail and grain, obscured progressively by the wave face.',
  params: { phase: 0, height: 0.12, x: 0, y: 0, radius: 0.2, angle: 0, girth: 0.32, split: 0.1 },
  glsl: `${swell}
vec4 shape(vec2 uv) {
  float co = cos(p_angle);
  float si = sin(p_angle);
  vec2 q = vec2(co * uv.x + si * uv.y, co * uv.y - si * uv.x);
  float g = p_girth;
  float v = q.y / g;
  float tip = 0.81 - p_split * (1.0 - abs(v + 0.14)) - 0.095 * sin(8.0 * v + 0.4);
  float endCut = max(q.x - tip, -q.x - 0.77 + 0.16 * abs(v + 0.2));
  float d = max(abs(q.y + 0.038 * q.x) - g, endCut);
  float crack = max(abs(q.y + 0.04 + 0.075 * q.x) - 0.038, 0.21 - q.x);
  d = max(d, -crack);
  float grain = abs(v - 0.2 + 0.13 * sin(5.0 * q.x + p_split * 12.0));
  float knot = length(q - vec2(-0.41, 0.035));
  vec3 wood = mix(c1, c0, smoothstep(-0.72, -0.54, v + 0.12 * q.x));
  wood = mix(wood, c1, fillw(max(grain - 0.065, abs(q.x - 0.12) - 0.29), 0.1));
  wood = mix(wood, c2, max(fillw(knot - 0.076, 0.1), smoothstep(0.61, 0.76, v + 0.1 * q.x)));
  float x = p_x + uv.x * p_radius;
  float y = p_y + uv.y * p_radius;
  float depth = seaLevel(x, p_phase, p_height) - y;
  float wet = smoothstep(-0.01, 0.022, depth);
  wood = mix(wood, mix(c1, c0, 0.22), wet);
  d = max(d, (depth - min(0.067, 0.52 * waterDepth(x, p_phase))) / p_radius);
  return vec4(inked(wood, d), fillw(d, 0.45));
}`,
});

export const breakerLace = defineShape({
  name: 'flotsam-breaker',
  about: 'A thin moving lip of foam with broken whitecaps and beads driven ahead of the crests.',
  params: { phase: 0, height: 0.12, foam: 1 },
  glsl: `${swell}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y * 0.64;
  float top = seaLevel(x, p_phase, p_height);
  float h = y - top;
  float crest = smoothstep(-0.3, 0.96, top / p_height);
  float fringe = sin(x * 51.0 - p_phase * 3.0) + 0.5 * sin(x * 83.0 + p_phase);
  float w = p_foam * (0.019 + crest * (0.027 + 0.012 * fringe)) * smoothstep(0.0, 0.22, 1.0 - abs(x));
  float d = abs(h) - w;
  float cell = x * 11.0 - p_phase * 0.318309886;
  float bead = length(vec2((fract(cell) - 0.5) / 11.0, h - 0.068 - 0.017 * sin(21.0 * x + p_phase))) - 0.017 * crest * p_foam;
  d = max(min(d, bead), abs(x) - 0.987);
  return vec4(mix(c0, c1, smoothstep(-0.016, 0.005, h)), fillw(d, 0.065));
}`,
});
