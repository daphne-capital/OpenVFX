import { defineShape } from '../core/define.ts';

export const rainCushion = defineShape({
  name: 'rain-cushion',
  about: 'A bank of cumulus with a scalloped rain shadow and a crown that dents under a sole.',
  params: { lean: 0, press: 0 },
  glsl: `float cloudEdge(vec2 q) {
  float d = length(q - vec2(p_lean, 0.02)) - 0.36;
  d = min(d, length(q - vec2(-0.37, -0.06)) - 0.292);
  d = min(d, length(q - vec2(0.39, -0.036)) - 0.316);
  d = min(d, length(q - vec2(-0.678, -0.14)) - 0.21);
  d = min(d, length(q - vec2(0.672, -0.134)) - 0.233);
  return min(d, length(vec2(max(abs(q.x) - 0.52, 0.0), q.y + 0.19)) - 0.165);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.14, 0.59);
  float ceiling = 0.38 - p_press * 0.155 * (1.0 - smoothstep(0.25, 0.62, abs(q.x)));
  float d = max(cloudEdge(q), q.y - ceiling);
  float shade = fillw(cloudEdge(q - vec2(-0.045, 0.115)), 0.34);
  float sun = fillw(cloudEdge(q + vec2(-0.043, 0.067)), 0.24);
  vec3 body = mix(c1, c0, shade);
  body = mix(body, c2, (1.0 - sun) * shade);
  return vec4(inked(body, d * 1.5), fillw(d, 0.32));
}`,
});

export const rainBoot = defineShape({
  name: 'cloud-rain-boot',
  about: 'Side view of a rubber boot with rolled cuff, striped sole and a bright toe cap.',
  params: {},
  glsl: `float bootBox(vec2 q, vec2 halfSize, float r) {
  vec2 v = abs(q) - halfSize + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float shaft = bootBox(uv - vec2(-0.36, 0.026), vec2(0.395, 0.695), 0.13);
  float cuff = bootBox(uv - vec2(-0.36, 0.667), vec2(0.476, 0.141), 0.085);
  float toe = bootBox(uv - vec2(0.025, -0.394), vec2(0.791, 0.338), 0.298);
  float sole = bootBox(uv - vec2(0.034, -0.675), vec2(0.843, 0.145), 0.11);
  float d = min(min(shaft, cuff), min(toe, sole));
  float trim = min(sole, cuff);
  vec3 body = mix(c0, c1, fillw(trim, 0.2));
  float shine = bootBox(uv - vec2(-0.56, 0.207), vec2(0.055, 0.218), 0.05);
  float welt = bootBox(uv - vec2(0.03, -0.558), vec2(0.745, 0.039), 0.035);
  float cap = length((uv - vec2(0.494, -0.231)) * vec2(0.68, 1.45)) - 0.091;
  body = mix(body, c2, fillw(min(min(shine, welt), cap), 0.1));
  return vec4(inked(body, d), fillw(d, 0.26));
}`,
});
