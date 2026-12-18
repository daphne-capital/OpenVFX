import { defineShape } from '../core/index.ts';

export const riverPebble = defineShape({
  name: 'river-pebble',
  about: 'A waterworn stone with curved mineral seams, shaded flanks and a wet shoulder.',
  params: { height: 0.6, tilt: 0, grain: 0, sun: 0, polish: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * uv;
  q.y /= p_height;
  float k = p_grain + PLAY * 2.0;
  q.x += 0.14 * sin(k) * q.y * q.y;
  q.y += 0.09 * cos(k * 3.0) * q.x + 0.07 * sin(4.0 * q.x + k);
  float r = length(q * (1.0 - 0.18 * q.y * q.yx));
  float d = (r - 0.78) * p_height;
  float z = sqrt(max(0.0, 1.0 - r*r / 0.61));
  vec3 n = normalize(vec3(q.x, q.y, z * 0.72));
  float key = dot(n, normalize(vec3(-0.52 + 0.33 * p_sun, 0.78, 0.65)));
  float light = smoothstep(-0.6, 1.0, key);
  if (EDGE < 0.2) light = floor(light * 4.0 + 0.5) * 0.25;
  float sand = vnoise(q * 15.0 + k) - 0.5;
  float vein = q.y + 0.29 * q.x + 0.17 * sin(3.5*q.x + k) + 0.035*sand;
  float band = stroke(vein - 0.35*cos(k), 0.047) + 0.6 * stroke(vein - 0.35*cos(k) - 0.09, 0.018);
  vec3 face = mix(c0, c2, 0.23 + 0.17 * sin(k));
  vec3 stone = mix(c1 * 0.42, face, light) * (0.72 + 0.16 * sin(k*4.0) + 0.1 * sand);
  stone = mix(stone, c2, 0.33 * band);
  float rim = smoothstep(0.61, 0.78, r) * smoothstep(0.1, 0.7, q.y - q.x);
  vec2 wet = (q - vec2(-0.22 + p_sun * 0.18, 0.41)) * vec2(1.0, 2.2);
  float sheen = halo(length(wet), 0.48) + 0.45 * rim;
  stone = mix(stone, c0, min(0.8, sheen * p_polish));
  return vec4(inked(stone, d), fillw(d, 0.25));
}`,
});

export const pebbleShade = defineShape({
  name: 'pebble-shade',
  about: 'An elliptical contact shadow with a softer displaced penumbra.',
  params: { reach: 0.25, soft: 0.25, sun: 0, height: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.7;
  vec2 shadowOffset = vec2(0.59 - 0.36*p_sun, -0.35) * p_reach;
  q.y += 0.41 * p_height;
  float foot = length(q * vec2(1.25, 2.8)) - 0.73;
  float edge = length((q - shadowOffset) * vec2(1.0, 1.85)) - 0.56;
  float a = 0.74 * fillw(foot, 0.35) + 0.53 * halo(max(edge, 0.0), p_soft);
  vec3 shade = mix(c0, c1, 0.28) * 0.15;
  if (EDGE < 0.2) {
    a = max(fill(foot), fill(edge + 0.12 - 0.4*p_soft));
    shade = mix(shade, 0.32 * mix(c0, c2, 0.26), smoothstep(-0.24, 0.07, edge));
  }
  return vec4(shade, a > 0.94 ? 1.0 : a);
}`,
});

export const pebbleGleam = defineShape({
  name: 'pebble-gleam',
  about: 'A narrow reflected window opening into a four-point glint on a convex surface.',
  params: { sun: 0, height: 0.6, tilt: 0, peak: 1, radius: 0.26 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * uv - vec2(-0.22 + p_sun * 0.18, 0.41 * p_height);
  float stripe = length(vec2(q.x, 3.1*(q.y - 0.14*q.x + 0.6*q.x*q.x)));
  float spot = fillw(stripe - p_radius * (0.31 + 0.47*p_peak), 0.12);
  vec2 v = abs(rot2(0.16) * q);
  float star = pow(sqrt(v.x) + sqrt(v.y), 2.0) - p_radius * p_peak * 1.18;
  float glint = fillw(star, 0.14) * p_peak;
  float mist = halo(length(q), p_radius * 1.3) * p_peak;
  vec3 highlight = mix(c1, c2, spot * 0.45);
  highlight = mix(highlight, c0, 0.78 * max(glint, spot * (0.24 + 0.76 * p_peak)));
  highlight *= 1.0 + 1.65 * p_peak * max(glint, spot);
  return vec4(highlight, max(max(spot, glint), 0.48*mist));
}`,
});
