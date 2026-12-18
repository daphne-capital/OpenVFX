import { defineShape } from '../core/define.ts';

export const rollingCase = defineShape({
  name: 'rolling-case',
  about: 'A ribbed carry-on with a telescoping handle, two wheels and a travel tag; the shell can recede to a contour.',
  params: { rim: 1, handle: 0.4 },
  glsl: `float caseBox(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.16);
  float shell = caseBox(q, vec2(0.47, 0.565), 0.13);
  vec2 folded = vec2(abs(q.x), q.y);
  float rods = caseBox(folded - vec2(0.17, 0.54 + p_handle * 0.5), vec2(max(0.046, PIXEL * 0.58), p_handle * 0.5 + 0.04), 0.03);
  float grip = caseBox(q - vec2(0.0, 0.55 + p_handle), vec2(0.222, 0.061), 0.052);
  float wheel = length(folded - vec2(0.308, -0.627)) - 0.086;
  float mount = caseBox(folded - vec2(0.308, -0.55), vec2(0.069, 0.07), 0.025);
  float frame = min(min(grip, rods), min(wheel, mount));
  float d = min(max(shell, -shell - p_rim), frame);
  vec3 rgb = mix(c1, c2, fillw(min(grip, wheel + 0.048), 0.07));
  float panel = caseBox(q - vec2(-0.035, 0.025), vec2(0.409, 0.51), 0.101);
  vec3 coat = mix(c1, c0, fillw(panel, 0.25));
  float rib = caseBox(vec2(abs(q.x + 0.035) - 0.102, q.y), vec2(0.029, 0.378), 0.028);
  coat = mix(coat, c1, fillw(rib, 0.07) * 0.68);
  float strap = abs(folded.x - 0.299) - 0.052;
  coat = mix(coat, c2, fillw(strap, 0.09));
  float cord = caseBox(q - vec2(0.206, 0.453), vec2(0.019, 0.111), 0.014);
  coat = mix(coat, c1, fillw(cord, 0.04));
  vec2 tag = q - vec2(0.17, 0.234);
  tag = vec2(0.92 * tag.x - 0.39 * tag.y, 0.39 * tag.x + 0.92 * tag.y);
  float paper = caseBox(tag, vec2(0.098, 0.155), 0.028);
  coat = mix(coat, c1, fillw(paper - 0.023, 0.06));
  coat = mix(coat, c2, fillw(paper, 0.09));
  coat = mix(coat, c1, fillw(length(tag - vec2(0.0, 0.095)) - 0.026, 0.045));
  rgb = mix(rgb, coat, fillw(shell, 0.18));
  return vec4(inked(rgb, d * 1.65), fillw(d, 0.22));
}`,
});
