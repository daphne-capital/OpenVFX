import { defineShape } from '../core/define.ts';

export const metalScoop = defineShape({
  name: 'metal-scoop',
  about: 'A pressed metal scoop with a rolled mouth, hollow grip and moving band of reflected light.',
  params: { breadth: 1, sweep: 0, polish: 0.8 },
  glsl: `float scoopMouth(vec2 v) {
  // Nearly straight cutting edge, tapering to a round heel at the socket.
  float y = abs(v.y) - (0.29 - 0.085 * (v.x + 0.34));
  float x = -0.84 - v.x + v.y * 0.24;
  vec2 corner = vec2(x, y) + 0.075;
  float front = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.075;
  float heel = length(vec2(max(v.x + 0.13, 0.0), v.y)) - 0.274;
  return max(front, mix(y, heel, smoothstep(-0.26, -0.13, v.x)));
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x, uv.y / p_breadth - 0.095);
  float top = scoopMouth(v);
  float depth = clamp((0.02 - v.y) / 0.2, 0.0, 1.0);
  float wallDepth = 0.20 * smoothstep(-0.88, -0.39, v.x);
  vec2 base = vec2(v.x, v.y + wallDepth * depth);
  float wall = scoopMouth(base);
  float bowl = min(top, wall);
  vec2 h = vec2(uv.x, uv.y - 0.048 * p_breadth);
  float stem = length(vec2(h.x - clamp(h.x, 0.04, 0.36), h.y)) - 0.064;
  float grip = length(vec2(h.x - clamp(h.x, 0.30, 0.80), h.y)) - (0.098 + 0.032 * h.x);
  float hole = length(h - vec2(0.805, 0.0)) - 0.049;
  float handle = max(min(stem, grip), -hole);
  float d = min(bowl, handle);
  float band = uv.x + 0.43 * uv.y - p_sweep;
  float shine = 1.0 - smoothstep(0.025, 0.155, abs(band));
  float rib = 1.0 - smoothstep(0.006, 0.022, abs(h.x - 0.335));
  vec3 steel = mix(c1 * 0.42, c0, smoothstep(-0.08, 0.07, h.y));
  steel = mix(steel, c2, 0.87 * fillw(abs(h.y - 0.045) - 0.019, 0.04));
  steel = mix(steel, c1 * 0.36, rib);
  steel = mix(steel, c2, 0.74 * stroke(hole - 0.012, 0.02));
  float fold = v.x + 0.38 * v.y;
  vec3 side = mix(c1 * 0.38, c0, 0.22 + 0.74 * smoothstep(-0.75, -0.48, fold));
  side = mix(side, c1 * 0.54, smoothstep(-0.38, 0.08, fold));
  side = mix(side, c2, 0.8 * fillw(abs(fold + 0.54) - 0.048, 0.06));
  vec3 well = mix(c1 * 0.29, c0, smoothstep(0.22, 0.59, -v.y + 0.30 - 0.18 * v.x));
  well = mix(well, c1 * 0.25, 0.75 * smoothstep(-0.21, 0.02, v.x));
  well = mix(well, c2, 0.56 * fillw(abs(top + 0.105) - 0.014, 0.03) * smoothstep(0.0, 0.16, -v.y));
  vec3 metal = mix(steel, side, fillw(bowl, 0.12));
  metal = mix(metal, well, fillw(top, 0.12));
  vec3 trim = mix(c2, c0, 0.28);
  metal = mix(metal, trim, fillw(abs(top + 0.028) - 0.028, 0.07));
  metal = mix(metal, c2, p_polish * shine * (0.95 - 0.27 * fillw(top + 0.055, 0.1)));
  return vec4(inked(metal, d * 1.8), fillw(d, 0.18));
}`,
});

export const scoopRadiance = defineShape({
  name: 'scoop-radiance',
  about: 'Uneven tapered shafts radiating out of a pool of light.',
  params: { rays: 10, reach: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) * p_rays + PLAY * 6.28;
  float tip = pow(0.5 + 0.5 * cos(a), 5.0) * (0.74 + 0.26 * cos(a * 0.5));
  float d = r - (0.43 + 0.47 * p_reach * tip);
  vec3 col = mix(c1, c0, smoothstep(0.19, 0.75, r));
  float pool = 1.0 - smoothstep(0.12, 0.94, r);
  float soft = pool * (0.72 + 0.28 * tip) + 0.22 * tip * (1.0 - smoothstep(0.26, 0.93, r));
  return vec4(col, EDGE > 0.2 ? soft : fillw(d, 0.24));
}`,
});

export const scoopStar = defineShape({
  name: 'scoop-star', about: 'A sharp four-point reflection with a bright centre.', params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.22, 1.0);
  float d = (sqrt(q.x) + sqrt(q.y) - 0.93) * 0.56;
  return vec4(mix(c0, c1, smoothstep(0.0, 0.32, length(q))), fillw(d, 0.36));
}`,
});
