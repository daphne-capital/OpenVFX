import { defineShape } from '../core/index.ts';

// Measure across the opening, rather than displacing the whole ground as it spreads.
export const splitRime = defineShape({
  name: 'split-rime',
  about: 'A chipped ice shelf with a lit fault and staggered hairline branches.',
  params: { reach: 1, gap: 0.05, forks: 0.3 },
  glsl: `float fault(float x) {
  float z = x * 12.0;
  float i = floor(z);
  float a = hash21(vec2(i, PLAY * 23.0));
  float b = hash21(vec2(i + 1.0, PLAY * 23.0));
  return (mix(a, b, fract(z)) - 0.5) * 0.113 * smoothstep(0.0, 0.17, abs(x));
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - fault(x);
  float lip = max(0.0, 1.0 - abs(x) / max(0.001, p_reach));
  float w = p_gap * sqrt(lip) * (0.77 + 0.35 * vnoise(uv * 22.0));
  float d = max(abs(y) - w, abs(x) - p_reach);
  float vein = max(abs(y + 0.24 * w) - 0.25 * w, abs(x) - p_reach);
  for (int j = 0; j < 8; j++) {
    float f = float(j);
    float side = mod(f, 2.0) * 2.0 - 1.0;
    float root = (floor(f * 0.5) * 0.188 + 0.046 + 0.058 * hash21(vec2(PLAY, f))) * side;
    float signY = mod(floor(f * 0.5) + f, 2.0) * 2.0 - 1.0;
    float h = (uv.y - fault(root)) * signY;
    float span = min(max(0.0, p_reach - abs(root)) * 1.4, p_forks * (1.0 - 0.61 * abs(root)));
    float t = clamp(h / max(0.001, span), 0.0, 1.0);
    float trail = abs(x - root - side * (0.62 * h + 0.38 * abs(h - 0.08) - 0.0304 + 0.033 * sin(h * 38.0)));
    float edge = max(max(-h, h - span), abs(root) - p_reach);
    float slit = p_gap * 0.55 * (1.0 - t);
    d = min(d, max(trail - slit, edge));
    vein = min(vein, max(trail - slit * 0.28, edge));
  }
  vec3 rock = mix(c1 * 0.37, c0, smoothstep(-0.5 * p_gap, 0.0, d));
  return vec4(mix(rock, c2, fillw(vein, 0.015)), fillw(d, 0.04));
}`,
});

export const rimeStem = defineShape({
  name: 'rime-stem',
  about: 'A prismatic ice shoot with a split crown and two offset crystal buds.',
  params: { root: 0, rise: 0.8, girth: 0.08, lean: 0.12, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y / max(0.001, p_rise);
  float x = uv.x - p_root - p_lean * y;
  float w = p_girth * (0.9 + 0.1 * y + 0.72 * (1.0 - smoothstep(-0.04, 0.14, y)));
  float ridge = x / max(0.001, w);
  float cap = 0.78 + ridge * 0.09;
  float d = max(abs(x) - w, max(-uv.y - p_girth * (0.72 - 0.41 * abs(ridge)), (y - 1.0 + abs(ridge - 0.23) * 0.24) * p_rise));
  vec3 col = mix(c1, c0, step(-0.36 + 0.51 * y, ridge));
  col = mix(col, c2, step(cap, y) * 0.86);
  col = mix(col, c2, 0.87 * step(abs(ridge + 0.36 - 0.51 * y), 0.078));
  col *= 0.67 + 0.33 * smoothstep(0.0, 0.56, y);
  for (int i = 0; i < 2; i++) {
    float side = float(i) * 2.0 - 1.0;
    float node = hash21(vec2(4.0 + 7.0 * p_root, PLAY * 6.0 + side));
    float v = (y - 0.09 - float(i) * 0.22 - 0.13 * node) / (0.41 - float(i) * 0.1);
    float b = x * side - p_girth * (0.36 + (1.52 + 0.65 * node) * v);
    float k = b / max(0.001, p_girth);
    float bud = max(abs(b) - p_girth * (0.52 - 0.17 * v), max(-v, v - 1.0 + abs(k - 0.08) * 0.88) * p_rise * 0.34);
    vec3 face = mix(c1, c0, step(0.02, k));
    face = mix(face, c2, 0.88 * step(0.71 + k * 0.35, v));
    col = mix(col, face, fillw(bud, 0.02));
    d = min(d, bud);
  }
  float glint = 1.0 - smoothstep(0.0, 0.075, abs(y - p_gleam - 0.17 * ridge));
  col = mix(col, c2, glint * 0.69);
  return vec4(inked(col, d * 4.0), fillw(d, 0.048));
}`,
});
