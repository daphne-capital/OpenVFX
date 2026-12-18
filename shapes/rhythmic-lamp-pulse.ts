import { defineShape } from '../core/define.ts';

/** Coordinates are centred on the globe, with the screw cap above it. */
export const pendantLamp = defineShape({
  name: 'pendant-lamp',
  about: 'A pear-shaped glass envelope, a ribbed socket and a hanging flex.',
  params: { heat: 0.5, reflection: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float globe = length(uv) - 0.41;
  float neck = max(abs(q.y - 0.335) - 0.175, q.x - 0.187 - 1.7 * pow(max(0.48 - q.y, 0.0), 2.0));
  float glass = min(globe, neck);
  float barrel = max(q.x - 0.225, abs(q.y - 0.601) - 0.134);
  float cap = length(vec2(q.x, (q.y - 0.722) * 1.85)) - 0.189;
  float wire = max(q.x - 0.036, abs(q.y - 0.846) - 0.125);
  float d = min(glass, min(min(barrel, cap), wire));
  float rim = smoothstep(-0.089, -0.018, glass);
  float warmth = (1.0 - smoothstep(0.0, 0.44, length(uv))) * (0.25 + 0.72 * p_heat);
  vec3 body = mix(c0, c1, 0.27 + 0.62 * p_heat);
  body = mix(body, c2, warmth);
  body = mix(body, c0, rim * 0.72);
  float gleam = abs(length(uv) - 0.326) - 0.019;
  body = mix(body, c2, fillw(max(gleam, abs(uv.y + 0.063) - 0.132), 0.04) * step(0.0, -uv.x));
  float rib = abs(fract((q.y - 0.48) * 12.0) - 0.5);
  vec3 metal = mix(c0, c1, (0.16 + 0.56 * (1.0 - smoothstep(0.11, 0.31, rib))) * (1.0 - smoothstep(0.71, 0.75, q.y)));
  metal = mix(metal, c2, 0.55 * fillw(abs(uv.x + p_reflection) - 0.024, 0.04) * step(q.y, 0.73));
  body = mix(body, metal, step(0.467, q.y));
  return vec4(inked(body, d), fillw(d, 0.16));
}`,
});

export const lampFilament = defineShape({
  name: 'lamp-filament',
  about: 'Two leads and a folded tungsten filament with a hot central bend.',
  params: { heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 a = vec2(0.35, -0.07);
  vec2 v = vec2(-0.23, 0.95);
  float lead = length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
  float bends = PIXEL > 0.0 ? 8.976 : 17.952;
  float coil = max(abs(q.y + 0.07 + 0.13 * sin(bends * q.x)) * 0.65, q.x - 0.35);
  float d = min(lead - max(0.027, 0.52 * PIXEL), coil - max(0.036 + p_heat * 0.035, 0.6 * PIXEL));
  float edge = max(0.036, PIXEL * 0.6);
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.14, q.y));
  col = mix(col, c2, smoothstep(-0.012, 0.018, d));
  return vec4(col, fillw(d - edge, 0.08));
}`,
});

export const lampBloom = defineShape({
  name: 'lamp-bloom',
  about: 'A graded pool of lamplight, stepped into two bands in flat art.',
  params: { heat: 0.5, flat: 0, reach: 1, count: 9, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float inner = 1.0 - smoothstep(0.14, 0.72, r);
  float light = (0.45 + 0.55 * p_heat) * (1.0 - smoothstep(0.0, 0.96, r));
  if (p_flat > 0.5) {
    float a = atan(uv.x, -uv.y) - p_tilt;
    float lobes = 0.5 + 0.5 * cos((a + 2.5) * (p_count - 1.0) * 1.256637);
    float edge = 0.68 + 0.2 * lobes * lobes;
    float aperture = min(0.46 / p_reach, 0.56);
    inner = 1.0 - step(0.62 + 0.09 * lobes, r);
    light = fillw(max(max(r - edge, aperture - r), abs(a) - 2.64), 0.15);
  }
  return vec4(mix(c0, c1, inner), light);
}`,
});

export const lampRays = defineShape({
  name: 'lamp-rays',
  about: 'Short tapered gleams radiating from the glass, clear of the socket.',
  params: { count: 9, tilt: 0, width: 0.035, reach: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 5.0 / (p_count - 1.0);
  float angle = atan(uv.x, -uv.y) - p_tilt;
  float index = clamp(floor((angle + 2.5) / pitch + 0.5), 0.0, p_count - 1.0);
  float delta = angle + 2.5 - pitch * index;
  float r = length(uv);
  float len = (p_reach - 0.49) * (1.0 - 0.28 * mod(index, 2.0));
  float t = clamp((r - 0.49) / len, 0.0, 1.0);
  float d = max(abs(delta) * r - p_width * (1.0 - 0.74 * t), max(0.49 - r, r - 0.49 - len));
  return vec4(mix(c0, c1, t), fillw(d, 0.05));
}`,
});
