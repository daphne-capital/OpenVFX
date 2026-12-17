import { defineShape } from '../core/define.ts';

// A cutaway basin. The rock and the flood have the same rounded lower silhouette.
export const floodBanks = defineShape({
  name: 'flood-banks',
  about: 'Two broken ridges with sunlit facets falling into a narrow river valley.',
  params: { ridge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float side = step(0.0, uv.x);
  float t = x + 0.047 * side;
  float summit = max(0.76 - 2.6 * abs(t - 0.8), 0.44 - 1.92 * abs(t - 0.54));
  summit = max(summit, 0.22 - 1.74 * abs(t - 0.37));
  float ledge = 0.045 * sin(44.0 * t) + 0.018 * sin(83.0 * t);
  float top = (summit + ledge) * p_ridge - 0.08 * side;
  float base = -0.77 + 0.13 * x * x + 0.20 * pow(x, 8.0);
  float d = max(max(uv.y - top, base - uv.y), x - 0.94 + 0.04 * uv.y);
  float face = t + 0.27 * uv.y + 0.018 * sin(15.0 * uv.y + t * 9.0);
  float stratum = fract(4.3 * face);
  float foothill = 0.81 * x - 0.48 + 0.055 * sin(21.0 * t);
  vec3 rock = mix(c0, c1, 0.18 + 0.70 * step(0.46, stratum)) * (0.58 + 0.17 * uv.y);
  rock = mix(rock, c1 * 0.92, fillw(top - uv.y - 0.047 - 0.12 * max(0.0, stratum - 0.5), 0.09));
  rock = mix(rock, mix(c0, c2, 0.32 * step(0.67, stratum)) * 0.34, fillw(uv.y - foothill, 0.16));
  return vec4(inked(rock, d * 2.4), fillw(d, 0.16));
}`,
});

export const floodGauge = defineShape({
  name: 'flood-gauge',
  about: 'Faceted river gauge with alternating long and short enamel graduations.',
  params: { target: 0.27 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float d = max(x - 0.081, max(uv.y - p_target - 0.29 + x * 0.85, -0.70 - uv.y));
  float n = (p_target - uv.y) * 10.0;
  float tick = max(abs(fract(n + 0.5) - 0.5) * 0.10 - 0.012, uv.x - 0.004 + 0.032 * step(0.5, fract(n * 0.5 + 0.25)));
  vec3 body = mix(c0 * 0.33, c1 * 0.69, step(0.047, uv.x));
  body = mix(body, c2, fillw(tick, 0.022) * step(0.5, n));
  return vec4(inked(body, d * 3.8), fillw(d, 0.08));
}`,
});

export const floodBasin = defineShape({
  name: 'flood-basin',
  about: 'Advancing scalloped flood front above moving bands of refracted light.',
  params: { level: 0, phase: 0, swell: 0.04, waves: 10, foam: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float a = uv.x * p_waves + p_phase;
  float wave = p_swell * (sin(a) + 0.48 * sin(1.83 * a - 2.5 * p_phase + 0.7));
  float depth = p_level + wave - uv.y;
  float base = -0.77 + 0.13 * x * x + 0.20 * pow(x, 8.0);
  float shore = x - 0.94 + 0.04 * uv.y;
  float d = max(max(-depth, base - uv.y), shore);
  float h = p_level - uv.y + 0.012 * sin(8.0 * uv.x + 5.0 * uv.y - p_phase);
  float bands = 3.4 * h + 0.95 * h * h + 0.057 * sin(a * 0.75 + uv.y * 8.0);
  float belt = fract(bands);
  float light = 1.0 - smoothstep(0.0, 1.05, depth);
  float ripple = fillw(abs(belt - 0.55) * 0.22 - 0.017, 0.035);
  float gleam = sin(uv.x * 16.0 + h * 23.0 - p_phase) + 0.55 * sin(uv.x * 9.0 - h * 14.0 + p_phase);
  float fleck = smoothstep(0.06, 0.92, gleam);
  vec3 body = mix(c0 * 0.48, c1, 0.12 + 0.75 * light * light);
  body = mix(body, c1, ripple * fleck * 0.7);
  float reflection = 1.0 - smoothstep(0.04, 0.47, abs(uv.x + 0.058 * sin(h * 31.0 + p_phase)));
  body = mix(body, c2, reflection * (0.24 * light + ripple * (0.33 + 0.38 * fleck)));
  body = mix(body, mix(c2, c1, 0.20 * fleck), fillw(depth - p_foam * (1.0 + fleck * 0.8), 0.07));
  return vec4(inked(body, d * 4.0), fillw(d, 0.10));
}`,
});

export const floodBeacon = defineShape({
  name: 'flood-beacon',
  about: 'Luminous high-water notch with a hollow lozenge and a hot centre.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * 1.55;
  float diamond = (q.x + q.y) * 0.707;
  float ring = abs(diamond - 0.30) - 0.052;
  float bar = max(q.y - 0.048, max(q.x - 0.86 + q.y, 0.38 - q.x));
  float d = min(min(ring, bar), diamond - 0.115);
  float bloom = halo(max(0.0, d), 0.14 + 0.22 * p_power);
  float rim = EDGE > 0.2 ? 0.022 : 0.058;
  vec3 light = mix(c2 * 0.34, c0, fillw(d - 0.009, 0.06));
  light = mix(light, c1, fillw(d + 0.023, 0.08));
  float opacity = max(fillw(d - rim, 0.09), EDGE * bloom * p_power);
  return vec4(mix(light, c0, EDGE * smoothstep(0.0, 0.05, d)), opacity);
}`,
});
