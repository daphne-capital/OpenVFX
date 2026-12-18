import { defineShape } from '../core/define.ts';

export const blueVault = defineShape({
  name: 'deep-sky-vault',
  about: 'A vaulted sky with a pulse that reaches the zenith after the horizon.',
  params: { phase: 0, depth: 0.8, reach: 1.25, horizon: -0.83, bands: 0, seed: 0, custom: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.4 * (p_seed - 0.5);
  float h = max(0.0, uv.y - p_horizon + 0.18 * x * x);
  float wave = 0.5 - 0.5 * cos(6.2831853 * p_phase - 1.2 * h);
  float lift = p_depth * wave * wave;
  float light = exp(-h / (p_reach * (0.56 + 0.5 * lift)) - 0.32 * x * x);
  if (p_bands > 0.0) light = floor(light * p_bands + 0.5) / p_bands;
  float altitude = h / (1.0 - p_horizon) - 0.1 * lift;
  vec3 night = mix(c1, c0, smoothstep(0.08, 0.82, light));
  night = mix(night, c2, 0.7 * smoothstep(0.54, 1.0, light));
  vec3 palette = mix(c1, c0, 1.0 - smoothstep(0.38, 0.76, altitude));
  palette = mix(palette, c2, 1.0 - smoothstep(0.19, 0.45, altitude));
  vec3 sky = mix(night, palette, p_custom);
  float shade = 0.16 + 0.43 * light + lift * (0.22 + 0.17 * light);
  // Supplied palettes already carry their own night tones; keep the chroma at the trough.
  float exposure = mix(shade, 0.58 + 0.42 * shade, p_custom);
  return vec4(sky * exposure, 1.0);
}`,
});

export const skyLights = defineShape({
  name: 'deep-sky-lights',
  about: 'Fixed star points of differing sizes with occasional four-point glints.',
  params: { seed: 0, stars: 0.54, horizon: -0.83, phase: 0, twinkle: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = uv * vec2(ASPECT, 1.0) * 9.0 + p_seed * 12.0;
  vec2 cell = floor(grid);
  float pick = hash21(cell);
  vec2 local = fract(grid) - 0.23 - 0.54 * vec2(hash21(cell + 7.0), hash21(cell + 17.0));
  float size = hash21(cell + 31.0);
  float flicker = 0.8 + 0.2 * p_twinkle * cos(6.2831853 * (p_phase + 4.0 * pick));
  float rad = max(0.038 + 0.066 * size * size, 4.6 * PIXEL);
  float d = length(local);
  float point = fillw((d - rad * flicker) / 9.0, 0.008);
  vec2 ray = abs(local);
  float crossLight = max(0.0, 1.0 - min(ray.x, ray.y) * 38.0) * max(0.0, 1.0 - d * 4.6);
  float shine = max(point, step(0.86, size) * crossLight) + 0.3 * EDGE * halo(d, 0.14);
  float visible = step(pick, p_stars) * smoothstep(p_horizon + 0.2, 0.38, uv.y);
  return vec4(mix(c1, c0, size), min(1.0, shine) * visible * flicker);
}`,
});

export const silverBank = defineShape({
  name: 'deep-sky-cloud-banks',
  about: 'Two banks of low scalloped clouds, rim-lit from behind in successive waves.',
  params: { seed: 0, clouds: 0.34, horizon: -0.83, drift: 0.22, phase: 0, depth: 0.8, bands: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase * 6.2831853;
  float x = uv.x * ASPECT + 5.0 * p_seed;
  float farX = x + p_drift * sin(t);
  float nearX = x - p_drift * cos(t);
  float rim = 0.5 - 0.5 * cos(t + 0.34);
  float sides = 0.62 * uv.x * uv.x;
  float rolls = sqrt(abs(sin(8.0 * farX + 1.3 * sin(4.0 * farX))));
  float farH = 0.09 + sides + 0.53 * vnoise(vec2(farX * 3.8, 4.6)) + 0.32 * rolls + 0.1 * sqrt(abs(sin(18.0 * farX)));
  float nearRoll = sqrt(0.02 + abs(cos(9.0 * nearX + 1.1 * sin(4.9 * nearX))));
  float nearH = -0.24 + sides + 0.48 * vnoise(vec2(nearX * 4.8, 1.3)) + 0.19 * nearRoll + 0.06 * abs(sin(21.0 * nearX));
  float farD = uv.y - p_horizon - p_clouds * farH;
  float nearD = uv.y - p_horizon - p_clouds * nearH;
  float front = fillw(nearD, 0.12);
  float edgeDist = abs(mix(farD, nearD, front));
  float lining = exp(-edgeDist * 18.0 / p_clouds);
  if (p_bands > 0.0) lining = step(edgeDist, max(1.2 * PIXEL, 0.07 * p_clouds));
  vec3 shade = mix(c0, c1, 0.28 + 0.24 * rim) * (0.33 - 0.16 * front);
  vec3 lit = mix(c1, c2, 0.58) * (0.52 + 0.44 * p_depth * rim);
  return vec4(mix(shade, lit, lining), max(front, fillw(farD, 0.15)));
}`,
});
