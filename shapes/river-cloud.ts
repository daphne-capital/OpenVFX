import { defineShape } from '../core/define.ts';

export const riverCloud = defineShape({
  name: 'river-cloud',
  about: 'Rolling banks of vapour with a scalloped sunward edge and a luminous heart.',
  params: { roll: 0, light: 1 },
  glsl: `float billows(vec2 q) {
  float t = p_roll + PLAY * 6.28;
  float d = length(q - vec2(-0.11, 0.085)) - 0.36 - 0.03 * sin(t);
  d = min(d, length(q - vec2(0.25, 0.022)) - 0.285 - 0.027 * cos(t));
  d = min(d, length(q - vec2(-0.46, -0.06)) - 0.234 + 0.024 * cos(t));
  d = min(d, length(q - vec2(0.52, -0.124)) - 0.192 - 0.015 * sin(t));
  d = min(d, length(q - vec2(-0.64, -0.175)) - 0.127);
  d = min(d, length(vec2(max(abs(q.x + 0.02) - 0.41, 0.0), q.y + 0.175)) - 0.208);
  return d;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.28, 0.89);
  q.y += 0.009 * sin(17.0 * q.x - p_roll);
  float d = billows(q);
  float rim = billows(q + vec2(0.042, 0.082) * p_light);
  float hot = length((q - vec2(0.08, -0.095)) * vec2(0.48, 1.0));
  float sun = max(smoothstep(-0.045, 0.015, rim), 1.0 - smoothstep(0.01, 0.25 * p_light, hot));
  float shade = smoothstep(-0.37, -0.07, q.y - 0.045 * sin(q.x * 13.0 + p_roll));
  vec3 rgb = mix(mix(c1, c0, shade), c2, sun);
  float haze = EDGE * 0.54 * halo(max(0.0, d), 0.165);
  return vec4(inked(rgb, d), max(fillw(d, 0.36), haze));
}`,
});

export const riverView = defineShape({
  name: 'river-view',
  about: 'A current broken into ribbons of reflected light below a low bank or waterfront skyline.',
  params: { drift: 0, flow: 0, skyline: 0, lanes: 7 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float edge = abs(x) - 0.93;
  float level = uv.y - 0.05 * sin(x * 5.0);
  float lane = (level + 0.72) * p_lanes / 0.82;
  float n = hash21(vec2(floor(lane), PLAY));
  float v = fract(x * (1.3 + n) - p_flow * (1.0 + n) + n * 8.0);
  float band = abs(fract(lane) - 0.5) - 0.31;
  float glint = abs(x - p_drift + (n - 0.5) * 0.2);
  float stream = max(max(band, abs(v - 0.5) - 0.38), max(abs(level + 0.31) - 0.41, edge));
  vec3 water = mix(c1, c0, n);
  water = mix(water, c2, 1.0 - smoothstep(0.02, 0.35, glint));
  float col = (x + 1.0) * 7.0;
  float b = hash21(vec2(floor(col), PLAY + 2.0));
  float roof = p_skyline * (0.25 + 0.62 * b + (b > 0.6 && abs(fract(col) - 0.5) < 0.21 ? 0.08 : 0.0));
  float wall = max(max(abs(fract(col) - 0.5) - 0.47, edge), max(-level + 0.1, uv.y - roof));
  float panes = max(abs(fract(col * 3.0) - 0.5), abs(fract(uv.y * 10.0) - 0.5));
  vec3 city = mix(c1, c0, b * 0.62);
  if (panes < 0.22 && hash21(floor(vec2(col * 3.0, uv.y * 10.0))) < 0.55) city = c2;
  return vec4(wall < stream ? city : water, fillw(min(wall, stream), 0.07));
}`,
});
