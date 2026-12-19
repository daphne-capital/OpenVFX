import { defineShape } from '../core/define.ts';

// The top of the plank lies on y = -0.56. The angled braces sit behind the front lip.
export const pantryShelf = defineShape({
  name: 'pantry-shelf',
  about: 'An open shelf with a grooved front edge, two braces and a raised end stop.',
  params: { lip: 0.14, stop: 0.64 },
  glsl: `float plank(vec2 q, vec2 b) {
  vec2 d = abs(q) - b + 0.022;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - 0.022;
}
vec4 shape(vec2 uv) {
  float h = uv.y + 0.56;
  float board = plank(vec2(uv.x, h + p_lip * 0.5), vec2(0.96, p_lip * 0.5));
  float post = plank(vec2(uv.x - 0.873, h - p_stop * 0.5), vec2(0.054, p_stop * 0.5 + 0.04));
  float cornice = plank(vec2(uv.x - 0.87, h - p_stop), vec2(0.077, 0.047));
  float rail = min(post, cornice);
  vec2 q = vec2(abs(uv.x), h + p_lip);
  float brace = max(max(q.x - 0.794, -q.y - 0.205), max(0.626 - q.x - 0.68 * q.y, q.y));
  float d = min(min(board, rail), brace);
  vec3 wood = mix(c0 * 0.52, c0, smoothstep(-0.8, 0.9, uv.x));
  wood = mix(wood, c1, 0.75 * fillw(abs(h + 0.029) - 0.023, 0.08));
  wood = mix(wood, c2, 0.72 * fillw(abs(h + 0.011) - 0.011, 0.05));
  wood = mix(wood, c0 * 0.35, 0.75 * fillw(abs(h + p_lip * 0.78) - 0.009, 0.04));
  vec3 side = mix(c0 * 0.58, c1, 0.65 * fillw(uv.x - 0.854, 0.15));
  side = mix(side, c1, fillw(cornice, 0.1));
  vec3 paint = mix(side, wood, fillw(board, 0.15));
  paint = mix(paint, c2, fillw(length(vec2(q.x - 0.747, (h + p_lip * 0.53) * 0.7)) - 0.018, 0.04));
  return vec4(inked(paint, d * 2.6), fillw(d, 0.16));
}`,
});

export const preservingJar = defineShape({
  name: 'preserving-jar',
  about: 'Clear pressed glass with a rolled foot, a narrow neck and a moving meniscus.',
  params: { level: -0.25, tilt: 0, gleam: -0.4, wall: 0.078 },
  glsl: `float jarBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float body = jarBox(uv + vec2(0.0, 0.155), vec2(0.825, 0.745), 0.215);
  float neck = jarBox(uv - vec2(0.0, 0.61), vec2(0.592, 0.176), 0.07);
  float d = min(body, neck);
  float wall = fillw(-d - p_wall, 0.12);
  float foot = fillw(abs(y + 0.763 + 0.05 * uv.x * uv.x) - 0.029, 0.08);
  float thread = fillw(abs(y - 0.601 + 0.033 * uv.x) - 0.025, 0.07);
  float line = y - p_level - p_tilt * uv.x - 0.074 * uv.x * uv.x;
  float inside = fillw(body + p_wall + 0.038, 0.12) * fillw(-y - 0.735, 0.08);
  float liquid = inside * fillw(line, 0.11);
  float surface = inside * fillw(abs(line + 0.03) - 0.044, 0.09);
  vec3 glass = mix(c0 * 0.65, c0, smoothstep(-0.78, 0.76, uv.x));
  vec3 juice = mix(c1 * 0.58, c1, smoothstep(-0.75, p_level, y));
  vec3 paint = mix(glass, juice, liquid);
  paint = mix(paint, mix(c1, c2, 0.49), surface);
  float band = jarBox(vec2(uv.x - p_gleam - y * 0.06, y - 0.124), vec2(0.062, 0.35), 0.06);
  float fleck = jarBox(vec2(uv.x - p_gleam + 0.024, y + 0.38), vec2(0.049, 0.087), 0.045);
  float strip = jarBox(uv - vec2(0.66, -0.30), vec2(0.026, 0.30), 0.026);
  float shine = fillw(min(min(band, fleck), strip), 0.075);
  float rim = max(wall, max(foot, thread));
  paint = mix(paint, mix(c0, c2, 0.34 + 0.28 * uv.x), rim);
  float bevel = fillw(-d - 0.48 * p_wall, 0.055);
  paint = mix(paint, c0 * 0.42, bevel * 0.86);
  paint = mix(paint, c2, shine);
  float film = EDGE > 0.2 ? 0.2 + 0.28 * x * x : 0.0;
  float opacity = max(max(film, rim), max(shine, max(liquid, surface)));
  return vec4(inked(paint, d * 2.8), fillw(d, 0.12) * opacity);
}`,
});

export const jarLid = defineShape({
  name: 'jar-shelf-lid',
  about: 'A ribbed screw cap with a rolled upper edge and a shadow along the seal.',
  params: { ribs: 12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 0.22 + 0.038 * uv.x * uv.x);
  vec2 box = abs(q) - vec2(0.823, 0.102);
  float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.055;
  float groove = abs(fract(uv.x * p_ribs * 0.57 + 0.5) - 0.5);
  float ridges = fillw(groove - 0.15, 0.14) * fillw(abs(q.y) - 0.078, 0.08);
  vec3 metal = mix(c0, c1, 0.17 + 0.53 * ridges + 0.15 * uv.x);
  metal = mix(metal, c2, 0.87 * fillw(abs(q.y - 0.099) - 0.023, 0.06));
  metal *= 1.0 - 0.43 * fillw(q.y + 0.098, 0.08);
  return vec4(inked(metal, d * 2.5), fillw(d, 0.12));
}`,
});
