import { defineShape } from '../core/define.ts';

const rounded = `float padBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}`;

export const padBoard = defineShape({
  name: 'checklist-board',
  about: 'A bevelled writing board with a stack of paper tucked under the clip.',
  params: { breadth: 1, tint: 0 },
  glsl: `${rounded}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x / p_breadth, uv.y);
  float base = padBox(p + vec2(0.0, 0.045), vec2(0.66, 0.83), 0.095);
  float lip = padBox(p + vec2(0.0, 0.022), vec2(0.637, 0.786), 0.078);
  float leaves = padBox(p + vec2(0.0, 0.093), vec2(0.562, 0.69), 0.032);
  float page = padBox(p + vec2(0.0, 0.058), vec2(0.562, 0.69), 0.032);
  vec3 col = mix(c0 * 0.58, c1, fillw(lip, 0.14));
  col = mix(col, mix(c0, c2, 0.58), fillw(leaves, 0.1));
  vec3 paper = mix(c2, c1, p_tint);
  col = mix(col, paper, fillw(page, 0.095));
  return vec4(inked(col, base * 1.7), fillw(base, 0.18));
}`,
});

export const padClip = defineShape({
  name: 'checklist-clip',
  about: 'Arched spring clip with a hanging eye, rolled jaw and two rivets.',
  params: { span: 1 },
  glsl: `${rounded}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x / p_span, uv.y - 0.68);
  float arch = length(p - vec2(0.0, 0.106)) - 0.141;
  float jaw = padBox(p, vec2(0.312, 0.109), 0.05);
  float eye = length(p - vec2(0.0, 0.125)) - 0.052;
  float d = max(min(arch, jaw), -eye);
  float roll = padBox(p + vec2(0.0, 0.046), vec2(0.28, 0.028), 0.023);
  float pin = length(vec2(abs(p.x) - 0.23, p.y - 0.041)) - 0.023;
  vec3 col = mix(c0, c1, smoothstep(-0.1, 0.21, p.y));
  col = mix(col, c2, fillw(min(roll, pin), 0.055));
  return vec4(inked(col, d * 2.4), fillw(d, 0.09));
}`,
});

const grid = `float stepY = 1.18 / p_rows;
  float row = clamp(floor((0.51 - uv.y) / stepY), 0.0, p_rows - 1.0);
  vec2 p = vec2(uv.x / p_breadth, uv.y - 0.51 + stepY * (row + 0.5));
  float unit = min(0.119, stepY * 0.365);`;

export const padTasks = defineShape({
  name: 'checklist-tasks',
  about: 'Empty square boxes and pairs of ragged task lines on a common baseline.',
  params: { rows: 4, breadth: 1, seed: 0, length: 1 },
  glsl: `${rounded}
vec4 shape(vec2 uv) {
  ${grid}
  float box = abs(padBox(p + vec2(0.346, 0.0), vec2(unit * 0.86), 0.023)) - max(0.012, PIXEL * 0.52);
  float rag = hash21(vec2(row, p_seed));
  float w = (0.232 + 0.078 * rag) * p_length;
  float sub = (0.20 - 0.089 * rag) * p_length;
  float headline = padBox(p - vec2(w - 0.137, unit * 0.33), vec2(w, unit * 0.215), 0.016);
  float note = padBox(p - vec2(sub - 0.137, -unit * 0.38), vec2(sub, unit * 0.136), 0.011);
  float d = min(box, min(headline, note));
  float darkPage = 1.0 - smoothstep(0.18, 0.55, max(c2.r, max(c2.g, c2.b)));
  vec3 col = mix(c0, c1, fillw(note, 0.045)) * mix(0.82, 1.9, darkPage);
  return vec4(col, fillw(d, 0.047));
}`,
});

export const padChecks = defineShape({
  name: 'checklist-ticks',
  about: 'Two pen strokes per row, traced in order and outlined to read against any paper.',
  params: { rows: 4, breadth: 1, progress: 0, weight: 0.26, seed: 0 },
  glsl: `float pen(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / max(dot(v, v), 0.000001), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  ${grid}
  float t = clamp(p_progress - row, 0.0, 1.0);
  float hand = hash21(vec2(p_seed, row)) - 0.5;
  vec2 q = p + vec2(0.346, 0.0);
  vec2 a = vec2(-0.79, 0.08 + hand * 0.3) * unit;
  vec2 b = vec2(-0.19 + hand * 0.2, -0.51) * unit;
  vec2 c = vec2(1.22, 0.97 + hand * 0.18) * unit;
  float d = pen(q, a, mix(a, b, min(1.0, t * 3.0)));
  if (t > 0.33333) d = min(d, pen(q, b, mix(b, c, t * 1.5 - 0.5)));
  d -= unit * p_weight * smoothstep(0.0, 0.14, t);
  float edge = max(0.011, PIXEL * 0.46);
  float darkPage = 1.0 - smoothstep(0.18, 0.55, max(c2.r, max(c2.g, c2.b)));
  vec3 col = mix(c1 * 0.44, c0 * mix(0.9, 2.2, darkPage), fillw(d, 0.05));
  return vec4(col, fillw(d - edge, 0.045) * step(0.001, t));
}`,
});
