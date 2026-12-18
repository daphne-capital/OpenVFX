import { defineShape } from '../core/define.ts';

export const driftPool = defineShape({
  name: 'drift-pool',
  about: 'Shallow scalloped water with a raised lip and broken bands of reflected sky.',
  params: { phase: 0, waves: 1, contour: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  vec2 q = uv + vec2(0.032 * sin(7.0 * uv.y + p_contour), 0.046 * sin(6.0 * uv.x + p_contour));
  float r = length(q) + 0.018 * sin(13.0 * q.x + 4.0 * q.y + t) + 0.009 * sin(19.0 * q.y - t);
  float edge = r - 0.897;
  float w = 0.055 * sin(7.0 * uv.x - t) + 0.026 * sin(14.0 * uv.x + 3.0 * uv.y + t);
  float band = uv.y + w + 0.028 * sin(17.0 * uv.y + t);
  float fleck = sin(10.0 * uv.x + 9.0 * uv.y - t) + 0.42 * sin(21.0 * uv.x + 2.0 * t);
  float ripple = smoothstep(0.64, 0.97, sin(28.0 * band + t)) * smoothstep(0.12, 0.74, fleck);
  float shallows = smoothstep(0.28, 0.85, r + w) + 0.12 * sin(11.0 * band - t);
  vec3 col = mix(c0 * 0.53, c1 * 0.83, clamp(0.15 + 0.66 * shallows, 0.0, 1.0));
  col = mix(col, c1, p_waves * 0.38 * smoothstep(0.34, 0.88, sin(17.0 * band - t)));
  float shelf = smoothstep(0.53, 0.76, r + w) * (1.0 - smoothstep(0.76, 0.86, r));
  col = mix(col, c2, 0.39 * shelf);
  col = mix(col, c2, 0.61 * p_waves * ripple);
  float lip = stroke(r - 0.844, 0.034 + 0.016 * sin(9.0 * uv.x));
  col = mix(col, mix(c1, c2, smoothstep(-0.1, 0.7, fleck)), lip);
  return vec4(inked(col, edge * 2.0), fillw(edge, 0.16));
}`,
});

export const driftScrap = defineShape({
  name: 'drift-scrap',
  about: 'A split leaf, a snapped piece of bark or a twig with a fork, dark on its wet underside.',
  params: { form: 0, bend: 0 },
  glsl: `float stick(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x, uv.y - p_bend * (uv.x * uv.x - 0.36));
  float x = v.x;
  float y = v.y;
  float notch = 0.14 * max(0.0, 1.0 - 7.0 * abs(x - 0.27));
  float d = abs(y) - 0.41 * (1.0 - 1.5 * x * x) + notch * step(0.0, y);
  d = min(d, stick(v, vec2(-0.89,-0.13), vec2(-0.61,0.0)) - 0.047);
  float seam = abs(y + 0.03 * x) - 0.032;
  float lit = smoothstep(-0.03, 0.02, y);
  if (p_form > 0.5) {
    float cut = 0.71 - 0.14 * sin(26.0 * y + 2.0) + y * 0.24;
    d = max(abs(x) - cut, abs(y + 0.055 * x) - 0.27 + 0.054 * x);
    seam = abs(y + 0.055 * x - 0.11) - 0.041;
    lit = smoothstep(-0.12, -0.1, y + 0.055 * x);
  }
  if (p_form > 1.5) {
    d = min(stick(v, vec2(-0.8, -0.12), vec2(0.79, 0.04)) - 0.116 + 0.032 * x,
            stick(v, vec2(-0.12,-0.04), vec2(0.36,0.42)) - 0.079);
    seam = abs(y - 0.1 * x - 0.01) - 0.025;
    lit = smoothstep(-0.08, -0.04, y - 0.1 * x);
  }
  vec3 col = mix(c1 * 0.53, c0, lit);
  col = mix(col, c2, fillw(seam, 0.05) * smoothstep(-0.8, -0.4, x));
  return vec4(inked(col, d * 1.4), fillw(d, 0.22));
}`,
});

export const driftWake = defineShape({
  name: 'drift-wake',
  about: 'A trailing pair of broken bow waves around a floating fragment.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  vec2 v = vec2(uv.x + 0.09, uv.y * 1.55);
  float r = length(v);
  float d = abs(r - 0.64 - 0.049 * sin(t)) - 0.042;
  float outer = abs(r - 0.84 - 0.044 * sin(t - 1.2)) - 0.023;
  d = min(max(d, -uv.x - 0.47 - 0.18 * sin(t + 4.0 * uv.y)), max(outer, abs(uv.x + 0.29) - 0.3));
  return vec4(mix(c0, c1, smoothstep(-0.6, 0.34, uv.x)), fillw(d, 0.09));
}`,
});

export const shoalMist = defineShape({
  name: 'shoal-mist',
  about: 'Thread of vapour trailing from a curling bank of mist.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv;
  v.y += 0.22 * sin(4.0 * uv.x + p_phase) + 0.12 * sin(11.0 * uv.x - p_phase);
  float d = length(vec2(v.x, v.y * 1.37)) + 0.083 * sin(16.0 * v.x + p_phase) - 0.68;
  float a = EDGE > 0.2 ? 0.69 * halo(max(0.0, d + 0.54), 0.71) : fillw(d + 0.24, 0.19);
  return vec4(mix(c0, c1, smoothstep(-0.52, 0.2, v.y)), a);
}`,
});
