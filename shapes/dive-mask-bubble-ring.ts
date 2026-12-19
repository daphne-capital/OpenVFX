import { defineShape } from '../core/define.ts';

export const diveMask = defineShape({
  name: 'dive-mask-glass',
  about: 'Twin swept lenses in a rubber skirt with strap buckles and a projecting nose pocket.',
  params: { glint: 0 },
  glsl: `float maskBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x), uv.y * 0.55);
  vec2 q = p - vec2(0.395, 0.04);
  q.y -= 0.12 * q.x;
  q.x += min(q.y, 0.0) * 0.37;
  float pane = maskBox(q, vec2(0.282, 0.216), 0.106);
  float nose = maskBox(vec2(p.x + 0.34 * p.y, p.y + 0.127), vec2(0.112, 0.248), 0.061);
  float bridge = maskBox(p - vec2(0.0,0.187), vec2(0.225,0.121), 0.072);
  float strap = maskBox(p - vec2(0.802,0.053), vec2(0.133,0.137), 0.058);
  float shell = min(min(pane - 0.106, bridge), nose - 0.035);
  float edge = min(shell, strap);
  vec3 rubber = mix(c1, c0, 0.24 + 0.66 * smoothstep(0.21, 0.34, p.y));
  rubber = mix(rubber, c0, fillw(abs(pane - 0.048) - 0.021, 0.05));
  float clasp = maskBox(p - vec2(0.837,0.05), vec2(0.044,0.099), 0.018);
  rubber = mix(rubber, c2, fillw(abs(clasp) - 0.014, 0.04));
  rubber = mix(rubber, c0, fillw(nose + 0.033, 0.1) * (0.32 + 0.66 * step(0.0, uv.x)));
  float stripe = uv.x - uv.y * 0.19 - p_glint;
  float shine = max(fillw(abs(stripe + 0.42) - 0.044, 0.07), fillw(abs(stripe - 0.31) - 0.024, 0.05));
  vec3 glass = mix(c1, c0, 0.06 + 0.61 * smoothstep(-0.21, 0.17, q.y));
  rubber *= 0.42 + 0.58 * fillw(abs(pane - 0.053) - 0.023, 0.05);
  glass = mix(glass, c2, 0.86 * max(shine, fillw(abs(pane + 0.037) - 0.012, 0.04) * step(0.06, q.y)));
  vec3 paint = mix(rubber, glass, fillw(pane, 0.21));
  return vec4(inked(paint, 1.45 * edge), fillw(edge, 0.45));
}`,
});

export const airTorus = defineShape({
  name: 'dive-air-torus',
  about: 'A rolling air tube with a curved reflection and a rim that pinches into separate beads.',
  params: { tube: 0.12, depth: 0.5, phase: 0, split: 0, lobes: 14 },
  glsl: `vec4 shape(vec2 uv) {
  // Undo the quad margins before measuring the tube, whose cross-section stays round even edge-on.
  vec2 q = uv * vec2(1.08, 1.0 + 0.24 / p_depth);
  float a = atan(q.y, q.x + 0.00001);
  float wave = sin(3.0 * a + p_phase) + 0.48 * sin(5.0 * a - p_phase);
  float crest = cos(p_lobes * a + p_phase + 1.04 * sin(4.0 * a - p_phase) + 0.48 * sin(7.0 * a));
  float axis = 0.738 + 0.021 * wave + p_split * 0.056 * sin(7.0 * a + p_phase);
  float metric = length(vec2(cos(a), sin(a) / p_depth));
  float h = (length(q) - axis) / metric;
  float w = p_tube * (0.94 - 0.12 * sin(a) + 0.042 * wave);
  float pinch = p_split * (1.53 - 0.84 * crest + 0.18 * wave);
  float d = abs(h) - w * (1.0 - pinch);
  float n = h / max(0.001, w * (1.0 - pinch));
  float light = sin(a - 0.63);
  float line = n - 0.55 * light - 0.13 * wave;
  float catchLight = (1.0 - smoothstep(0.1, 0.39, abs(line))) * smoothstep(-0.38, 0.75, sin(3.0 * a - p_phase) + 0.49);
  vec3 film = mix(c1, c0, 0.14 + 0.8 * smoothstep(-0.87, 0.34, n * light));
  film = mix(film, c2, max(catchLight, 0.76 * smoothstep(0.65, 0.94, abs(n))));
  float alpha = 1.0 - EDGE * 0.53 * (1.0 - catchLight) * (1.0 - smoothstep(0.1, 0.85, abs(n)));
  return vec4(inked(film, 3.4 * d), alpha * fillw(d, 0.12));
}`,
});
