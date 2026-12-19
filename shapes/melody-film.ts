import { defineShape } from '../core/define.ts';

export const bubbleNote = defineShape({
  name: 'bubble-note',
  about: 'Sloping beam or curled single flag over rounded, tilted note heads.',
  params: { pair: 1, weight: 1 },
  glsl: `float melodyStem(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float melodyHead(vec2 q) {
  vec2 s = vec2(q.x + 0.35 * q.y, q.y - 0.35 * q.x);
  return length(s * vec2(0.74, 1.0)) - 0.197 * p_weight;
}
vec4 shape(vec2 uv) {
  vec2 a = p_pair > 0.5 ? vec2(-0.44, -0.46) : vec2(-0.19, -0.44);
  vec2 b = vec2(0.27, -0.31);
  vec2 left = a + vec2(0.19, 0.016);
  vec2 top = vec2(left.x, p_pair > 0.5 ? 0.43 : 0.64);
  vec2 end = vec2(0.46, 0.58);
  float head = melodyHead(uv - a);
  float stem = melodyStem(uv, left, top) - 0.072 * p_weight;
  float beam;
  if (p_pair > 0.5) {
    head = min(head, melodyHead(uv - b));
    stem = min(stem, melodyStem(uv, b + vec2(0.19, 0.016), end) - 0.072 * p_weight);
    beam = melodyStem(uv, top, end) - 0.112 * p_weight;
  } else {
    vec2 bend = vec2(0.31, 0.41);
    vec2 tip = vec2(0.4, 0.23);
    beam = min(melodyStem(uv, top, bend) - 0.112 * p_weight,
      min(melodyStem(uv, bend, tip) - 0.09 * p_weight, melodyStem(uv, tip, vec2(0.34, 0.06)) - 0.065 * p_weight));
  }
  float d = min(head, min(stem, beam));
  vec3 paint = mix(c0, c1, smoothstep(-0.29, 0.27, uv.y));
  paint = mix(paint, c2, 0.45 * smoothstep(0.08, 0.16, uv.y - a.y) * (head < stem && head < beam ? 1.0 : 0.0));
  return vec4(inked(paint, d * 2.1), fillw(d, 0.26));
}`,
});

/** A soap film that tears into shrinking scallops rather than fading as a circle. */
export const melodyFilm = defineShape({
  name: 'melody-film',
  about: 'A two-tone soap bubble with a reflected window and a rim that breaks into flying beads.',
  params: { tear: 0, turn: 0, thickness: 0.111 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(0.001, r);
  float angle = atan(n.y, n.x + 0.00001);
  float wave = cos(7.0 * (angle + p_turn));
  float pull = 1.0 - (1.0 - p_tear) * (1.0 - p_tear);
  float radius = 0.616 + pull * (0.218 + 0.053 * wave);
  float width = p_thickness * (1.0 - p_tear) * (1.0 - 0.28 * n.y);
  float cut = 0.14 * (2.95 * p_tear - 1.67 - wave);
  float film = max(abs(r - radius) - width * 0.5, cut);
  float upper = dot(n, vec2(-0.6, 0.8));
  float sheen = max(abs(r - radius + 0.102) - 0.035, (0.91 - upper) * 0.52);
  float dotD = length(uv - vec2(-0.493, 0.121)) - 0.039;
  float glint = min(sheen, dotD) + pull * 0.24;
  float lower = max(abs(r - radius + 0.081) - 0.019, (upper + 0.77) * 0.35) + pull * 0.14;
  float ray = max(abs(r - (0.72 + 0.19 * pull)) - 0.088 * (1.0 - p_tear),
    0.105 * abs(sin(3.5 * (angle + p_turn) + 1.5708)) - 0.04 * (1.0 - p_tear));
  ray = max(ray, 0.08 - pull);
  float d = min(ray, min(film, min(glint, lower)));
  vec3 tint = mix(c1, c0, smoothstep(-0.84, 0.74, n.y + 0.39 * n.x));
  vec3 paint = mix(tint, c2, smoothstep(0.86, 1.0, upper) * 0.7);
  if (glint < film) paint = c2;
  if (lower < min(film, glint)) paint = c0;
  if (ray < film) paint = c0;
  float edge = fillw(d, 0.14);
  float inside = EDGE > 0.2 ? 0.26 * pow(min(r / 0.616, 1.0), 3.0) * fillw(r - 0.61, 0.2) * (1.0 - pull) : 0.0;
  return vec4(inked(paint, d * 3.4), max(edge, inside));
}`,
});
