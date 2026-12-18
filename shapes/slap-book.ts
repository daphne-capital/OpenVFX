import { defineShape } from '../core/index.ts';

// Project a hardback along two axes: the front edge of the moving board and
// the fixed depth of the spine. The near page edges stay still as it shuts.
export const slapBook = defineShape({
  name: 'slap-book',
  about: 'A hinged hardback with a ruled cover, page block and silk bookmark.',
  params: { angle: 0.8, thickness: 0.32 },
  glsl: `float bookBox(vec2 q, vec2 halfSize) {
  vec2 v = abs(q) - halfSize;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 pt = uv * 1.85;
  vec2 h = vec2(-0.62, -0.14);
  vec2 q = pt - h;
  vec2 back = vec2(-0.31, 0.44);
  float thick = p_thickness;
  float width = 1.46;
  float depth = clamp(q.y / back.y, 0.0, 1.0);
  float paper = bookBox(vec2(q.x - back.x * depth - 0.72, q.y + thick * 0.5 - 0.22), vec2(0.67, 0.22 + thick * 0.5));
  float foot = bookBox(vec2(q.x - back.x * clamp((q.y + thick) / back.y, 0.0, 1.0) - 0.73, q.y + thick - 0.19), vec2(0.74, 0.25));
  float d = min(foot, paper);
  float edge = (q.y + thick) / thick;
  float rules = fillw(abs(fract(edge * 4.0) - 0.5) - 0.085, 0.16);
  vec3 leaves = mix(c2, c0, 0.28 * rules + 0.18 * (1.0 - clamp(edge, 0.0, 1.0)));
  vec3 col = mix(c1, leaves, fillw(paper, 0.15));
  float spine = bookBox(q - vec2(0.065, -thick * 0.5), vec2(0.11, thick * 0.5 + 0.036)) - 0.022;
  col = mix(col, c1, fillw(spine, 0.15));
  d = min(d, spine);
  float pageTop = bookBox(vec2(q.x - back.x * depth - 0.72, q.y - 0.22), vec2(0.67, 0.22));
  col = mix(col, c2, fillw(pageTop, 0.2));
  float tagX = q.x - 1.02 - q.y * 0.12;
  float tag = max(abs(tagX) - 0.069, max(q.y, -q.y - thick - 0.14 - abs(tagX)));
  col = mix(col, c0, fillw(tag, 0.1));
  d = min(d, tag);

  vec2 axis = vec2(cos(p_angle), sin(p_angle));
  float det = axis.x * back.y - axis.y * back.x;
  vec2 lid = vec2(dot(q, vec2(back.y, -back.x)) / det, dot(q, vec2(-axis.y, axis.x)) * back.y / det);
  vec2 mid = lid - vec2(0.73, 0.22);
  float board = bookBox(mid, vec2(0.725, 0.215)) - 0.023;
  float lip = bookBox(mid + vec2(0.0, 0.066), vec2(0.725, 0.215)) - 0.023;
  float border = abs(bookBox(mid - vec2(0.08, 0.0), vec2(0.565, 0.149))) - 0.014;
  float seal = abs(mid.x - 0.08) * 0.58 + abs(mid.y) - 0.105;
  vec3 cover = mix(c0, c1, fillw(lid.x - 0.16, 0.1));
  cover = mix(cover, c2, fillw(min(border, seal), 0.10));
  col = mix(col, c1, fillw(lip, 0.12));
  col = mix(col, cover, fillw(board, 0.18));
  d = min(d, min(board, lip));
  return vec4(inked(col, d / 1.85), fillw(d / 1.85, 0.15));
}`,
});
