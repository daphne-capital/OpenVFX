import { defineShape } from '../core/index.ts';

// The rim and drop shadow follow the same scissor path, including its punch holes.
export const paperCutout = defineShape({
  name: 'paper-cutout',
  about: 'A hand-cut sheet with scalloped edges, little punched windows and a raised paper lip.',
  params: { depth: 0.06, curl: 0.12, phase: 0, tips: 5, punch: 0.05, front: 0, angle: 0 },
  glsl: `float cutEdge(vec2 q) {
  vec2 v = q * vec2(0.98, 1.09);
  float a = atan(v.y, v.x + 0.00001);
  float r = length(v);
  float wave = sin(3.0*a + p_phase) * 0.58 + cos(p_tips*a - p_phase) * 0.42;
  float edge = r - 0.738 - p_curl * wave - 0.025*sin(2.0*a + PLAY*6.28);
  float angle = 6.2831853 / p_tips;
  float fold = mod(a + 0.5*angle, angle) - 0.5*angle;
  float punchRadius = min(0.545, 0.686 - p_curl - 1.3*p_punch);
  vec2 local = r * vec2(cos(fold),sin(fold)) - vec2(punchRadius,0.0);
  float hole = length(local * vec2(0.78,1.32)) - p_punch + p_front;
  float sector = mod(a + 0.62831853,1.25663706) - 0.62831853;
  vec2 s = r * vec2(cos(sector),abs(sin(sector)));
  vec2 tip = vec2(0.48,0.0);
  vec2 line = vec2(0.20,0.145) - tip;
  vec2 delta = s - tip;
  float star = length(delta - line*clamp(dot(delta,line)/dot(line,line),0.0,1.0)) * sign(line.y*delta.x-line.x*delta.y);
  return max(max(edge, -hole), -star - (1.0-p_front));
}
vec4 shape(vec2 uv) {
  float d = cutEdge(uv);
  vec2 down = vec2(cos(-1.0 - p_angle),sin(-1.0 - p_angle));
  float shade = cutEdge(uv - p_depth*down);
  float face = fillw(d,0.14);
  float shadow = fillw(shade,0.32);
  float lip = fillw(d,0.1) - fillw(cutEdge(uv - 0.022*down),0.1);
  float grain = hash21(floor((uv+1.0)*117.0));
  vec3 paper = c0 * (0.94 + 0.06*grain + 0.035*uv.y);
  paper = mix(paper, c1, 0.59*max(lip,0.0));
  vec3 rgb = mix(c2*0.32, inked(paper, d*2.1), face);
  return vec4(rgb, max(face,shadow));
}`,
});
