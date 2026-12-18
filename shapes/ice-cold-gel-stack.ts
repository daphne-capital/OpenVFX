import { defineShape } from '../core/define.ts';

export const coldPouch = defineShape({
  name: 'cold-gel-pouch',
  about: 'A bowed freezer pouch with crimped tabs, shifting gel and trapped air.',
  params: { phase: 0, slosh: 0, seal: 0.11 },
  glsl: `float pouchBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 v = uv;
  v.x -= 0.076 * v.y;
  v.y += 0.10 * v.x * v.x + 0.025 * sin(8.0 * v.x + p_phase);
  vec2 q = v * vec2(3.4, 1.0);
  float tabs = pouchBox(q, vec2(3.09, 0.59), 0.10);
  float lip = pouchBox(q, vec2(2.86, 0.84), 0.38);
  float edge = min(lip, tabs);
  float inner = pouchBox(q, vec2(2.86, 0.84) - vec2(p_seal), 0.39);
  float waves = sin(5.4 * v.x + p_phase) * 0.072 + sin(9.0 * v.x - p_phase) * p_slosh;
  float line = v.y - 0.27 - waves;
  vec3 gel = mix(c1, c0, smoothstep(-0.72, -0.12, v.y + 0.06 * cos(7.0 * v.x)));
  gel = mix(gel, c2, 0.70 * smoothstep(-0.03, 0.04, line));
  gel = mix(gel, c2, 0.76 * stroke(line, 0.045));
  float glint = pouchBox(vec2(q.x + 1.28, q.y - 0.52), vec2(0.73, 0.059), 0.058);
  gel = mix(gel, c0 * 0.45 + c2 * 0.85, fillw(glint, 0.08));
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float side = i < 3 ? -1.0 : 1.0;
    vec2 place = vec2(side * (0.92 + 0.59 * mod(f, 3.0)), 0.26 * sin(f * 9.1 + p_phase) - 0.07 + waves * 0.6);
    float bubble = length(q - place) - (0.074 + 0.039 * cos(4.0 * f + p_phase));
    gel = mix(gel, c2, stroke(bubble, 0.041));
  }
  float crimp = step(2.67, abs(q.x)) * smoothstep(0.2, 0.75, cos(q.x * 49.0));
  vec3 plastic = mix(c1, c2, 0.42 + 0.25 * v.y + 0.33 * crimp);
  vec3 col = mix(plastic, gel, fillw(inner, 0.16));
  col = mix(col, c1, 0.8 * stroke(inner, 0.044));
  return vec4(inked(col, edge), fillw(edge, 0.22));
}`,
});

export const coldStamp = defineShape({
  name: 'cold-gel-snowflake',
  about: 'A printed six-arm ice crystal with forked tips.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 printUV = uv * 1.32;
  float a = atan(printUV.x, printUV.y + 0.0001);
  float f = abs(mod(a + 0.523599, 1.047198) - 0.523599);
  vec2 q = length(printUV) * vec2(sin(f), cos(f));
  float stem = length(q - vec2(0.0, clamp(q.y, 0.0, 0.84))) - 0.065;
  vec2 twig = q - vec2(0.0, 0.42);
  float tip = length(twig - vec2(1.0, 1.0) * clamp(0.5 * (twig.x + twig.y), 0.0, 0.235)) - 0.060;
  float d = min(stem, tip);
  float badge = length(printUV) - 0.97;
  vec3 printColor = mix(c1, c0, fillw(d - 0.017, 0.10));
  return vec4(printColor, fillw(badge, 0.30));
}`,
});
