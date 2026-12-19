import { defineShape } from '../core/define.ts';

export const foresightDial = defineShape({
  name: 'foresight-dial',
  about: 'Enamel clock with a bevel, twelve baton markers and a travelling reflection.',
  params: { rim: 0.08, index: 0.12, gleam: 0, future: 0, sweep: -2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float f = mod(a + 0.2617994, 0.5235988) - 0.2617994;
  float quarter = step(0.95, cos(4.0 * a));
  float edge = 0.92 - p_rim;
  float tip = edge - 0.06;
  float h = p_index * (0.38 + 0.23 * quarter);
  vec2 tick = abs(vec2(r * sin(f), r * cos(f) - tip + h)) - vec2(0.025 + 0.018 * quarter, h);
  float marks = fillw(max(tick.x, tick.y), 0.055);
  float sun = pow(abs(cos(a + p_gleam)), 6.0);
  float streak = abs(uv.x - 0.36 * uv.y - p_sweep);
  float beam = halo(streak, 0.19);
  vec3 face = mix(c0 * (0.54 + 0.2 * (1.0 - r)), c1 * 0.5, p_future * 0.52);
  face = mix(face, c1, 0.43 * stroke(r - tip + 0.012, 0.015));
  face = mix(face, mix(c1, c2, quarter), marks);
  vec3 metal = mix(c1, c2, clamp(0.48 + 0.42 * sun + p_future * 0.45, 0.0, 1.0));
  metal *= 0.7 + 0.3 * smoothstep(edge, edge + 0.035, r);
  vec3 col = mix(face, metal, fillw(edge - r, p_rim));
  col = mix(col, c2, 0.72 * beam);
  return vec4(inked(col, (r - 0.92) * 1.7), fillw(r - 0.92, 0.14));
}`,
});

export const foresightHands = defineShape({
  name: 'foresight-hands',
  about: 'A broad hour lance and long minute needle set on a jewelled pin.',
  params: { minutes: 490, weight: 1, future: 0 },
  glsl: `float lance(vec2 p, float a, float reach, float w) {
  vec2 axis = vec2(sin(a), cos(a));
  float x = abs(dot(p, vec2(axis.y, -axis.x)));
  float y = dot(p, axis);
  float widthAt = w * (1.0 - 0.42 * y / reach);
  return max(x - widthAt, max(-y - 0.102, y - reach + 1.7 * x));
}
vec4 shape(vec2 uv) {
  float hr = lance(uv, p_minutes * 0.0087266463, 0.48, 0.084 * p_weight);
  float mn = lance(uv, p_minutes * 0.104719755, 0.704, 0.047 * p_weight);
  float r = length(uv);
  vec3 col = mix(mix(c0, c2, p_future), c1, fillw(mn, 0.045));
  col = mix(col, c2, fillw(r - 0.103, 0.08));
  col = mix(col, c1, fillw(r - 0.045, 0.04));
  float d = min(min(hr, mn), r - 0.103);
  return vec4(inked(col, d * 4.0), fillw(d, 0.055));
}`,
});

export const foresightWindow = defineShape({
  name: 'foresight-window',
  about: 'A clipped time window with a four-digit mechanical display and paired fast-forward marks.',
  params: { minutes: 490, future: 0 },
  glsl: `float numberMask(vec2 p, float n) {
  // Segments in order: top, upper right, lower right, base, lower left, upper left, middle.
  float bits = n < 0.5 ? 63.0 : n < 1.5 ? 6.0 : n < 2.5 ? 91.0 : n < 3.5 ? 79.0 :
               n < 4.5 ? 102.0 : n < 5.5 ? 109.0 : n < 6.5 ? 125.0 : n < 7.5 ? 7.0 : n < 8.5 ? 127.0 : 111.0;
  float row = floor(p.y + 0.5);
  float id = row > 0.5 ? 0.0 : row < -0.5 ? 3.0 : 6.0;
  float side = p.x > 0.0 ? (p.y > 0.0 ? 1.0 : 2.0) : (p.y > 0.0 ? 5.0 : 4.0);
  float bar = max(abs(p.x) - 0.52, abs(p.y - row) - 0.17);
  float stem = max(abs(abs(p.x) - 0.48) - 0.165, abs(abs(p.y) - 0.50) - 0.47);
  float dh = bar + 3.0 * (1.0 - mod(floor(bits / exp2(id)), 2.0));
  float dv = stem + 3.0 * (1.0 - mod(floor(bits / exp2(side)), 2.0));
  return min(dh, dv);
}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(5.86, 1.98);
  float hour = floor(p_minutes / 60.0);
  float minute = mod(p_minutes, 60.0);
  float d = min(numberMask(p + vec2(2.61, 0.0), floor(hour / 10.0)), numberMask(p + vec2(1.03, 0.0), mod(hour, 10.0)));
  d = min(d, numberMask(p - vec2(1.03, 0.0), floor(minute / 10.0)));
  d = min(d, numberMask(p - vec2(2.61, 0.0), mod(minute, 10.0)));
  d = min(d, length(vec2(p.x, abs(p.y) - 0.45)) - 0.145);
  float arrow = max(abs(abs(p.x - 0.19 + 0.59 * abs(p.y)) - 4.11) - 0.145, abs(p.y) - 0.64);
  float panel = max(max(abs(p.x) - 4.93, abs(p.y) - 1.57), abs(p.x) + abs(p.y) - 5.86);
  vec3 bezel = mix(c1, c2, p_future);
  vec3 face = mix(c0 * 0.24, bezel, fillw((panel + 0.15) * -0.25, 0.05));
  face = mix(face, c2, p_future * fillw(arrow * 0.25, 0.04));
  face = mix(face, mix(c1, c2, p_future), fillw(d * 0.25, 0.035));
  return vec4(face, fillw(panel * 0.25, 0.07));
}`,
});
