import { defineShape } from '../core/define.ts';

export const serialGlass = defineShape({
  name: 'serial-glass',
  about: 'A cut glass slip with a double bevel and reflected window lights.',
  params: { open: 1, glint: 0, depth: 0.3, slope: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.95, 0.89 * p_open);
  q.x *= 2.35;
  float d = max(max(q.x, q.y), (q.x + q.y + 0.12) * 0.707);
  float bevel = fillw(abs(d + 0.052) - 0.049, 0.14);
  float line = stroke(d + 0.148, 0.016);
  float x = uv.x - uv.y * p_slope - p_glint;
  float gleam = fillw(abs(x) - 0.087, 0.14) + fillw(abs(x - 0.15) - 0.017, 0.07);
  float corner = smoothstep(0.49, 0.91, abs(uv.y));
  float shine = max(gleam, corner * 0.72);
  vec3 glass = mix(c0, c1, 0.15 + 0.42 * corner + 0.25 * gleam);
  vec3 bevelCol = mix(c0, c2, smoothstep(-0.55, 0.6, uv.y - uv.x + gleam));
  float frost = vnoise(uv * vec2(32.0, 12.0) + PLAY * 27.0);
  float feather = abs(fract(uv.x * 21.0 - abs(uv.y) * 4.0) - 0.5);
  float rime = smoothstep(0.59, 0.79, abs(uv.y) + 0.31 * (frost - 0.5) - 0.19 * feather);
  float a = p_depth + 0.27 * shine;
  if (EDGE < 0.2) {
    a = step(0.72, shine) * step(0.47, abs(uv.y));
    rime = step(0.42, rime);
  }
  glass = mix(glass, mix(c1, c2, frost), rime);
  return vec4(inked(mix(glass, bevelCol, max(bevel, line)), d * 2.5),
    fillw(d, 0.24) * max(max(a, rime), max(bevel, line)));
}`,
});

export const serialIce = defineShape({
  name: 'serial-ice',
  about: 'Seven joined frost strokes cut through a grainy, advancing ice front.',
  params: { mask: 63, weight: 0.1, grain: 0.03, front: 1, shine: 0, relief: 0 },
  glsl: `float serialBar(vec2 q, float halfLen, float power) {
  float absent = 1.0 - mod(floor(p_mask / power), 2.0);
  vec2 a = abs(q);
  return max(a.y, (a.x - halfLen + a.y) * 0.78) + absent * 3.0;
}
vec4 shape(vec2 uv) {
  vec2 z = uv;
  z.x -= 0.042 * z.y;
  if (p_mask == 6.0) z.x += 0.34;
  float d = serialBar(z - vec2(0.0, 0.66), 0.327, 1.0);
  d = min(d, serialBar(z.yx - vec2(0.33, 0.34), 0.314, 2.0));
  d = min(d, serialBar(z.yx - vec2(-0.33, 0.34), 0.314, 4.0));
  d = min(d, serialBar(z + vec2(0.0, 0.66), 0.327, 8.0));
  d = min(d, serialBar(z.yx + vec2(0.33, 0.34), 0.314, 16.0));
  d = min(d, serialBar(z.yx + vec2(-0.33, 0.34), 0.314, 32.0));
  d = min(d, serialBar(z, 0.327, 64.0));
  vec2 st = z * 14.0 + SEED * 29.0;
  float grit = vnoise(st) * 0.6 + vnoise(st * 2.71) * 0.4;
  float rim = d - max(p_weight, PIXEL * 0.54) + (grit - 0.5) * p_grain;
  float frost = (0.5 - uv.y * 0.46 + (grit - 0.5) * 0.35 - p_front) * 1.9;
  float cut = max(rim, frost);
  float edge = smoothstep(-0.078, 0.01, rim);
  float sheen = 1.0 - smoothstep(0.0, 0.48, abs(uv.x - uv.y * 0.55 - p_shine));
  vec3 body = mix(c0, c1, clamp(0.24 + 0.82 * grit + 0.22 * uv.y, 0.0, 1.0));
  body = mix(body, c2, clamp(edge * 0.64 + sheen * 0.77 + smoothstep(-0.2, 0.0, frost), 0.0, 1.0));
  return vec4(inked(mix(body, c0, p_relief), cut * 3.5), fillw(cut, 0.16));
}`,
});

export const serialCrystal = defineShape({
  name: 'serial-crystal',
  about: 'A sixfold ice flower with paired barbs and a faceted heart.',
  params: { count: 5, run: 4.7, radius: 0.6, pace: 0.82, phase: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * (p_run + 1.0);
  float pitch = 2.0 * p_run / (p_count - 1.0);
  float cell = clamp(floor((x + p_run) / pitch + 0.5), 0.0, p_count - 1.0);
  float seed = hash21(vec2(cell, p_phase));
  float turn = hash21(vec2(p_phase, cell + 7.0));
  float delay = p_pace * cell / (p_count - 1.0) + 0.19 * turn;
  float growth = smoothstep(delay, delay + 0.54, T) * (1.0 - smoothstep(2.14 - 0.17 * seed, 2.71 - 0.17 * seed, T));
  vec2 local = vec2(x + p_run - cell * pitch, uv.y - (seed - 0.5) * 0.35);
  float scale = min(p_radius * (0.72 + 0.36 * seed), pitch * 0.49);
  float r = length(local) / scale;
  float a = mod(atan(local.y, local.x + 0.00001) + turn * 1.047198, 1.047198) - 0.523599;
  vec2 q = vec2(cos(a), abs(sin(a))) * r;
  float mainD = max(q.y - 0.052 + q.x * 0.034, q.x - 0.93);
  float fork = abs(q.y - (q.x - 0.38) * 0.87) * 0.75 - 0.036;
  float small = abs(q.y - (q.x - 0.64) * 0.9) * 0.74 - 0.028;
  float forks = 0.18 + seed * 0.11;
  float d = min(mainD, min(max(fork, q.y - forks), max(small, q.y - forks * 0.67)));
  d = min(d, abs(q.x - 0.225) - 0.043);
  d = max(d - 0.038, r - growth);
  vec3 frost = mix(c0, c1, smoothstep(0.18, 0.76, r));
  return vec4(mix(frost, c2, smoothstep(growth - 0.23, growth, r)), fillw(d * scale, 0.09));
}`,
});
