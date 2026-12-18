import { defineShape } from '../core/define.ts';

export const orbitNight = defineShape({
  name: 'orbit-night',
  about: 'The night hemisphere with moving belts of cloud and a narrow rim of reflected light.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.68;
  float r = length(q);
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  float lat = q.y + 0.16 * z + 0.035 * sin(7.0 * q.x + p_turn + 8.0 * q.y);
  float cloud = smoothstep(0.2, 0.55, sin(12.0 * lat + 0.6 * sin(18.0 * lat)));
  float rim = smoothstep(0.83, 1.0, r);
  vec3 night = mix(c0, c1, 0.17 * cloud + 0.23 * rim) * (0.30 + 0.21 * cloud + 0.32 * rim);
  float d = length(uv) - 0.68;
  return vec4(inked(night, d), fillw(d, 0.45));
}`,
});

export const orbitCrescent = defineShape({
  name: 'orbit-crescent',
  about: 'A sunlit limb cut by a projected elliptical terminator, with light spilling beyond the two horns.',
  params: { phase: 0.45, haze: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float limb = length(uv) - 0.68;
  float a = 1.0 - p_phase;
  float night = (0.68 - length(vec2(min(uv.x, 0.0) / a, uv.y))) * a + max(uv.x, 0.0);
  float d = max(limb, night);
  float hot = 1.0 - smoothstep(0.0, 0.14, abs(limb));
  vec3 lightSide = mix(c0, c1, smoothstep(0.0, 0.27, -night));
  lightSide = mix(lightSide, c2, 0.82 * hot);
  float bloom = EDGE * 0.86 * halo(max(d, 0.0), p_haze);
  return vec4(inked(lightSide, d * 2.5), max(fillw(d, 0.26), bloom));
}`,
});

export const orbitBeacon = defineShape({
  name: 'orbit-beacon',
  about: 'A compact star with four long points and a hot centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = (q.x + q.y + 6.0 * q.x * q.y - 0.84) * 0.42;
  float r = length(q);
  vec3 col = mix(c1, c0, smoothstep(0.12, 0.55, r));
  return vec4(inked(col, d * 1.8), max(fillw(d, 0.35), EDGE * 0.64 * halo(r, 0.58)));
}`,
});
