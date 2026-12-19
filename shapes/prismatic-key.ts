import { defineShape } from '../core/define.ts';

export const prismKey = defineShape({
  name: 'prism-key',
  about: 'A pierced octagonal bow, double collar and stepped bit cut from a single beveled crystal.',
  params: { phase: 0, bow: 0.33, cut: 0.29, wash: 0.3 },
  glsl: `float keyBox(vec2 q, vec2 halfSize) {
  vec2 v = abs(q) - halfSize;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - 0.012;
}
float facetRadius(vec2 q) {
  vec2 a = abs(q);
  return max(max(a.x, a.y), (a.x + a.y) * 0.707107);
}
float keyWeight(float t) {
  float pulse = max(0.0, cos(6.2831853 * t) + 0.32);
  return pulse * pulse;
}
vec3 keyTint(float t) {
  float first = keyWeight(t);
  float second = keyWeight(t - 1.0/3.0);
  float third = keyWeight(t - 2.0/3.0);
  return (first*c0 + second*c1 + third*c2) / (first + second + third);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.505);
  float rim = facetRadius(q);
  float bow = rim - p_bow;
  float shaft = keyBox(uv + vec2(0.0, 0.315), vec2(0.079, 0.554));
  float collar = keyBox(uv - vec2(0.0, 0.103), vec2(0.154, 0.04));
  float ridge = keyBox(uv - vec2(0.0, 0.009), vec2(0.116, 0.018));
  float longBit = keyBox(uv - vec2(p_cut*0.5, -0.736), vec2(p_cut*0.5, 0.069));
  float shortBit = keyBox(uv - vec2(p_cut*0.39, -0.513), vec2(p_cut*0.39, 0.057));
  float d = min(min(shaft, bow), min(min(collar, ridge), min(longBit, shortBit)));
  d = max(d, p_bow * 0.535 - rim);
  float t = p_phase + p_wash * (uv.y - 0.44*uv.x);
  vec3 body = keyTint(t);
  float lip = 1.0 - smoothstep(0.027, 0.038, -d);
  float normal = bow < shaft && uv.y > 0.155 ? (rim - 0.77*p_bow) * (q.y - q.x) : -uv.x;
  float lit = smoothstep(-0.003, 0.003, normal);
  vec3 edge = mix(0.49 * keyTint(t + 0.18), keyTint(t - 0.12) * 1.34, lit);
  float beam = abs(fract(uv.y * 0.59 - uv.x * 0.32 - p_phase) - 0.5);
  float gleam = 1.0 - smoothstep(0.019, 0.066, beam);
  vec3 paint = mix(body, edge, lip) * (1.0 + 0.54*gleam);
  float a = max(fillw(d, 0.19), EDGE * 0.38 * halo(max(0.0, d), 0.071));
  return vec4(inked(paint, d*2.7), a);
}`,
});

export const prismGlint = defineShape({
  name: 'prism-glint',
  about: 'A four-point reflection with long tapered tips and a bright center.',
  params: { waist: 0.19 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.22, 1.0);
  float d = (q.x + p_waist) * (q.y + p_waist) - 0.94*p_waist;
  return vec4(mix(c1, c0, smoothstep(0.08, 0.55, length(q))), fillw(d, 0.14));
}`,
});
