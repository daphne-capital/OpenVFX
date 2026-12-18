import { defineShape } from '../core/define.ts';

export const rollingPaper = defineShape({
  name: 'rolling-paper',
  about: 'A crushed sheet with tucked corners and pinched folds, supported by its lowest turning corner.',
  params: { turn: 0, fold: 1 },
  glsl: `float paperSide(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  return dot(p - a, vec2(e.y, -e.x)) / length(e);
}
float paperTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  float s = -sign(paperSide(c, a, b));
  return max(s * paperSide(p,a,b), max(s * paperSide(p,b,c), s * paperSide(p,c,a)));
}
vec4 shape(vec2 uv) {
  vec2 a = vec2(-0.71, 0.19), b = vec2(-0.47, 0.59), c = vec2(0.07, 0.70);
  vec2 d = vec2(0.56, 0.47), e = vec2(0.69, -0.13), f = vec2(0.40, -0.58);
  vec2 g = vec2(-0.18, -0.69), h = vec2(-0.58, -0.46);
  vec2 ear = vec2(-0.38, 0.65 + 0.20 * p_fold), lip = vec2(0.58 + 0.23 * p_fold, 0.32);
  vec2 up = vec2(-sin(p_turn), cos(p_turn));
  float low = min(min(dot(a,up), dot(b,up)), min(dot(c,up), dot(d,up)));
  low = min(low, min(min(dot(e,up), dot(f,up)), min(dot(g,up), dot(h,up))));
  low = min(low, min(dot(ear,up), dot(lip,up)));
  vec2 q = uv / 0.85 + vec2(0.0, low + 0.7);
  vec2 p = vec2(dot(q, up.yx), dot(q, vec2(-up.x, up.y)));
  vec2 pinch = vec2(-0.13, 0.09), tuck = vec2(0.29, -0.24);
  float outer = max(max(paperSide(p,b,a), paperSide(p,c,b)), max(paperSide(p,d,c), paperSide(p,e,d)));
  outer = max(outer, max(max(paperSide(p,f,e), paperSide(p,g,f)), max(paperSide(p,h,g), paperSide(p,a,h))));
  float corner = paperTri(p, ear, b, vec2(0.22,0.42));
  float flap = paperTri(p, lip, vec2(0.28,0.23), tuck);
  float edge = min(outer, min(corner, flap));
  float shade = smoothstep(-0.56, 0.64, -q.y + q.x * 0.34);
  vec3 paper = mix(c2, c0, 0.15 + 0.68 * shade);
  vec3 shadow = mix(c0, c1, 0.82);
  float valley = min(paperTri(p, pinch, b, vec2(-0.58,0.26)), paperTri(p, pinch, h, g));
  valley = min(valley, paperTri(p, tuck, f, e));
  valley = min(valley, paperTri(p, d, vec2(0.08,0.31), pinch));
  paper = mix(paper, shadow, fillw(valley, 0.16) * min(1.0, p_fold * 0.85));
  float ridge = min(paperTri(p, pinch, a, vec2(-0.48,-0.18)), paperTri(p, pinch, c, vec2(0.27,0.32)));
  ridge = min(ridge, paperTri(p, pinch, tuck, vec2(-0.02,-0.52)));
  paper = mix(paper, c2, fillw(ridge, 0.2));
  float seam = min(paperTri(p, pinch, vec2(0.32,0.06), tuck), paperTri(p, tuck, g, vec2(0.04,-0.62)));
  paper = mix(paper, c1, fillw(seam, 0.14) * 0.88);
  // Three broken lines of print bend as the page crosses a ridge.
  vec2 line = vec2(p.x + 0.27, p.y + 0.13 - abs(p.x + 0.26) * 0.46);
  float printD = max(abs(line.x) - 0.235, abs(line.y) - 0.032);
  printD = min(printD, max(abs(line.x + 0.02) - 0.21, abs(line.y + 0.115) - 0.029));
  printD = min(printD, max(abs(line.x + 0.09) - 0.125, abs(line.y + 0.23) - 0.028));
  paper = mix(paper, c1 * 0.62, fillw(printD,0.06));
  paper = mix(paper, mix(c0,c2,0.66), fillw(corner, 0.16));
  paper = mix(paper, mix(c0,c2,0.84), fillw(flap, 0.16));
  float lipLine = paperTri(p, tuck, vec2(0.28,0.23), vec2(0.19,0.26));
  paper = mix(paper, c1, fillw(lipLine, 0.09));
  return vec4(inked(paper,edge), fillw(edge,0.38));
}`,
});
