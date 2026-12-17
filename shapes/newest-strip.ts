import { defineShape } from '../core/index.ts';

const box = `
float cutBox(vec2 q, vec2 b, float cut) {
  vec2 d = abs(q) - b;
  return max(max(d.x, d.y), (d.x + d.y + cut) * 0.7071);
}`;

export const historyTray = defineShape({
  name: 'history-tray',
  about: 'A bevelled strip with sliding inset tokens and a space at its right end.',
  params: { count: 5, land: 1, tile: 0.4 },
  glsl: `${box}
vec4 shape(vec2 uv) {
  float endX = (p_count - 1.0) * 0.5;
  vec2 q = uv * vec2(endX + 0.77, 0.72);
  float d = cutBox(q, vec2(endX + 0.59, p_tile + 0.14), 0.16);
  float left = -endX + 0.5 * (1.0 - p_land);
  float index = clamp(floor(q.x - left + 0.5), 0.0, p_count - 2.0);
  vec2 a = q - vec2(left + index, 0.0);
  float frame = cutBox(a, vec2(p_tile), 0.09);
  float icon = mod(index + floor(PLAY * 3.0), 3.0);
  vec2 v = abs(a / p_tile);
  float mark = abs(length(v) - 0.43) - 0.15;
  if (icon > 0.5) mark = max(min(v.x, v.y) - 0.17, max(v.x, v.y) - 0.58);
  if (icon > 1.5) mark = abs(v.x + v.y - 0.46) - 0.18;
  vec3 col = c0 * (0.48 + 0.32 * q.y + 0.17 * step(frame, 0.0));
  col = mix(col, c1, fillw(abs(frame + 0.03) - 0.028, 0.06));
  col = mix(col, c2, fillw(mark * p_tile, 0.09));
  col = mix(col, c2, smoothstep(-0.06, -0.025, d));
  return vec4(inked(col, d * 1.4), fillw(d, 0.18));
}`,
});

export const newestJewel = defineShape({
  name: 'newest-jewel',
  about: 'A faceted jewel in a chamfered tile.',
  params: {},
  glsl: `${box}
vec4 shape(vec2 uv) {
  vec2 v = uv * 1.24;
  float d = cutBox(v, vec2(1.0), 0.28);
  vec3 col = mix(c0 * 0.44, c0, smoothstep(-1.0, 1.0, v.y));
  col = mix(col, c1, smoothstep(-0.18, -0.135, d));
  float gem = max(v.y - 0.48, max(abs(v.x) + 0.83 * v.y - 0.76, abs(v.x) - 0.76 * v.y - 0.53));
  vec3 face = mix(c1, c2, step(0.16, v.y));
  face = mix(face, c0, 0.48 * step(0.19 + v.y * 0.28, abs(v.x)));
  col = mix(col, face, fillw(gem, 0.18));
  return vec4(col, fillw(d, 0.22));
}`,
});

export const newestMarker = defineShape({
  name: 'newest-marker',
  about: 'A selection rim, pointer, two glints and a tab beneath the newest slot.',
  params: { radius: 0.4, rise: 0.14, pop: 0, tile: 0.4, land: 1 },
  glsl: `${box}
float gleam(vec2 q, float r) {
  vec2 a = abs(q);
  return max(a.x, a.y) + 2.8 * min(a.x, a.y) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.97, 1.54) + vec2(0.0, 0.73);
  vec2 a = q - vec2(0.0, p_rise);
  float border = abs(cutBox(a, vec2(p_radius + 0.075), 0.13)) - max(0.48 * PIXEL, 0.038);
  vec2 arrow = a - vec2(0.0, p_radius + 0.36 + p_pop * 0.12);
  float pointer = max(abs(arrow.x) - arrow.y - 0.15 * p_land, arrow.y - 0.15 * p_land);
  float line = cutBox(q + vec2(0.0, p_tile + 0.062), vec2(0.42, 0.047), 0.035);
  float rays = min(gleam(arrow - vec2(0.51, 0.12), 0.17 * p_pop), gleam(arrow + vec2(0.48, 0.03), 0.13 * p_pop));
  float d = min(min(border, pointer), min(line, rays));
  vec3 col = mix(c0, c1, step(min(line, pointer), border));
  if (rays < min(border, pointer)) col = c2;
  return vec4(col, fillw(d, 0.08));
}`,
});
