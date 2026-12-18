import { defineShape } from '../core/define.ts';

export const wetCap = defineShape({
  name: 'hoist-wet-cap',
  about: 'A domed spotted cap over a fan of gills and a curved, bulbous stalk.',
  params: { breadth: 1, spots: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_breadth, uv.y);
  q.y += 0.045 * q.x;
  float arch = 0.025 + 0.105 * q.x * q.x;
  float dome = (length((q - vec2(0.0, 0.035)) / vec2(0.81, 0.65)) - 1.0) * 0.68;
  float lid = max(dome, arch - q.y);
  float gills = (length((q - vec2(0.0, 0.075)) / vec2(0.805, 0.205)) - 1.0) * 0.22;
  float x = uv.x - 0.105 * sin(5.0 * uv.y + 0.35);
  float stalk = (length(vec2(x / (0.206 - 0.11 * uv.y), (uv.y + 0.305) / 0.455)) - 1.0) * 0.28;
  float d = min(min(lid, gills), stalk);
  float ribs = smoothstep(0.42, 0.8, cos(35.0 * q.x / max(0.5, 1.0 - 1.9 * q.y)));
  vec3 rgb = mix(c1, c2, 0.25 + 0.45 * ribs);
  float shade = smoothstep(-0.19, 0.17, x) * 0.6 + 0.5 * smoothstep(-0.38, -0.05, uv.y);
  vec3 stem = mix(c2, c1, clamp(shade, 0.0, 1.0));
  rgb = mix(rgb, stem, fillw(stalk, 0.15));
  float freckles = length((q - vec2(-0.34, 0.365)) * vec2(0.87, 1.0)) - 0.115 * p_spots;
  freckles = min(freckles, length(q - vec2(0.04, 0.225)) - 0.076 * p_spots);
  freckles = min(freckles, length((q - vec2(0.38, 0.32)) * vec2(1.0, 0.88)) - 0.102 * p_spots);
  freckles = min(freckles, length((q - vec2(-0.045, 0.53)) * vec2(0.76, 1.0)) - 0.062 * p_spots);
  freckles = min(freckles, length(q - vec2(-0.625, 0.208)) - 0.047 * p_spots);
  vec3 cap = mix(c0, c1, 0.78 * smoothstep(-0.03, 0.65, q.x - q.y * 0.5 + 0.26));
  cap = mix(cap, c2, 0.96 * fillw(freckles, 0.095));
  cap = mix(cap, c2, 0.55 * fillw(abs(dome + 0.065) - 0.019 + max(0.0, q.x + 0.25), 0.04));
  rgb = mix(rgb, cap, fillw(lid, 0.12));
  return vec4(inked(rgb, d), fillw(d, 0.22));
}`,
});

export const barbedHook = defineShape({
  name: 'hoist-barbed-hook',
  about: 'A forged hook with an open throat, a tapered barb and a small rope eye.',
  params: { gauge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, -0.10);
  float w = 0.108 * p_gauge;
  float bend = max(abs(length(q) - 0.39) - w, q.y);
  float shaft = length(q - vec2(0.39, clamp(q.y, 0.0, 0.63))) - w;
  vec2 v = q - vec2(-0.39, 0.0);
  vec2 tip = vec2(0.185, 0.34);
  float t = clamp(dot(v, tip) / dot(tip, tip), 0.0, 1.0);
  float point = length(v - t * tip) - w * (1.0 - 0.92 * t);
  float eye = abs(length(uv - vec2(0.39, 0.69)) - 0.16) - w * 0.72;
  float d = min(min(shaft, bend), min(point, eye));
  float shine = 1.0 - smoothstep(0.018, 0.072, abs(d + 0.068));
  vec3 metal = mix(c1, c0, 0.6 + 0.33 * cos(10.0 * uv.y + 3.0 * uv.x));
  return vec4(inked(mix(metal, c2, shine * 0.32), d * 1.15), fillw(d, 0.12));
}`,
});
