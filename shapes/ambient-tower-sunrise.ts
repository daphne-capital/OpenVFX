import { defineShape } from '../core/define.ts';

// The lights share a horizon in world space even as their centres climb.
export const dawnCorona = defineShape({
  name: 'tower-dawn-corona',
  about: 'A warm pool of sky with a fine detached arc at the edge of the light.',
  params: { horizon: 0.6, band: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float band = abs(r - p_band);
  float line = stroke(band, 0.016);
  float dist = max(r - 0.64, -uv.y - p_horizon);
  float light = 1.0 - smoothstep(0.18, 0.94, r);
  vec3 sky = mix(c1, c0, light);
  if (EDGE < 0.2) {
    sky = mix(c1, c0, fill(r - 0.46));
    sky = mix(sky, c2, fill(0.566 - r));
    return vec4(mix(inked(sky, dist * 2.5), c2, line), max(fill(dist), line * fill(-uv.y - p_horizon)));
  }
  float haze = max(light, 0.6 * halo(band, 0.045) + line * 0.32);
  return vec4(mix(sky, c2, line), haze * smoothstep(-0.01, 0.18, uv.y + p_horizon));
}`,
});

export const dawnFan = defineShape({
  name: 'tower-dawn-fan',
  about: 'Alternating long and short shafts opening into the sky above the roofs.',
  params: { count: 11, phase: 0, reach: 0.88 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, max(0.0001, uv.y)) / 3.141593 + 0.5;
  float k = a * p_count + p_phase;
  float t = abs(fract(k) - 0.5);
  float endR = p_reach * (0.76 + 0.24 * hash21(vec2(floor(k), PLAY)));
  float edge = (t - 0.14) * r * 3.141593 / p_count;
  float d = max(max(edge, r - endR), max(0.16 - r, 0.07 - uv.y));
  float mask = fillw(d, 0.22);
  if (EDGE > 0.2) mask *= 1.0 - smoothstep(0.22, endR, r);
  return vec4(mix(c0, c1, smoothstep(0.26, endR, r)), mask);
}`,
});

export const dawnSun = defineShape({
  name: 'tower-dawn-sun',
  about: 'Solar disc with slivers of the lower limb hidden by distant cloud banks.',
  params: { horizon: 0.8, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = max(r - 0.86, -uv.y - p_horizon);
  float cloud = max(abs(uv.y + 0.32) - 0.032, uv.x + 0.08 - p_drift);
  cloud = min(cloud, max(abs(uv.y + 0.54) - 0.046, 0.14 - uv.x + p_drift));
  d = max(d, -cloud);
  vec3 face = mix(c1, max(c1, c0), 0.82 * smoothstep(-0.64, 0.54, uv.y));
  face = mix(face, c2, 0.44 * smoothstep(0.74, 0.84, r));
  return vec4(inked(face, d), fillw(d, 0.32));
}`,
});

export const dawnTowers = defineShape({
  name: 'tower-dawn-silhouette',
  about: 'A stepped city silhouette with roof aerials, sunward edges and scattered lit windows.',
  params: { gap: 0.32, seed: 0.2, daylight: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = (uv.y + 1.0) * 0.5;
  float side = step(0.0, uv.x);
  float centre = p_gap + side * 0.045;
  float offset = abs(x - centre);
  float crown = 0.84 - 0.14 * side;
  float spire = max(offset - 0.091, y - crown + 0.13);
  spire = min(spire, max(offset - 0.065, y - crown + 0.065));
  spire = min(spire, max(offset - 0.036, y - crown));
  spire = min(spire, max(offset - 0.007, y - crown - 0.115));
  float cell = floor(x * 8.0);
  float id = cell + side * 9.0;
  float h = 0.095 + (0.14 + 0.28 * sin(3.141593 * x)) * hash21(vec2(id, p_seed));
  h *= 0.58 + 0.42 * smoothstep(0.08, 0.28, x);
  float bx = abs(fract(x * 8.0) - 0.5) * 0.125;
  float roof = max(bx - 0.061, y - h);
  roof = min(roof, max(bx - 0.029, y - h - 0.036));
  float d = min(min(spire, roof), y - 0.082);
  d = max(d, max(x - 0.936, 0.024 - y));
  vec2 grid = vec2(uv.x * 32.0, y * 18.0);
  vec2 pane = abs(fract(grid) - 0.5);
  float windows = step(0.79 + 0.14 * p_daylight, hash21(floor(grid) + p_seed)) * (1.0 - step(0.22, max(pane.x, pane.y)));
  float rim = (1.0 - smoothstep(0.006, 0.018, abs(spire))) * step(x, centre) * step(0.002, roof);
  vec3 shade = c0 * (0.32 + 0.32 * y + 0.18 * step(0.0, spire));
  vec3 walls = mix(shade, c1, rim * p_daylight);
  walls = mix(walls, c2, windows * step(0.10, y) * step(0.015, -d));
  return vec4(inked(walls, d * 3.0), fillw(d, 0.14));
}`,
});
