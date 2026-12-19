import { defineShape } from '../core/define.ts';

/** One fabric coordinate system keeps the pleats, turned edge and thread registered through the tug. */
export const pulledHem = defineShape({
  name: 'pulled-hem',
  about: 'A gathered cloth panel with a center-led pull that takes up the slack at both corners.',
  params: { phase: 0, skew: 0, draw: 0, settle: 0, pull: 0.73, folds: 5, slack: 0.12, binding: 0.145, stitches: 19, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float tug = p_draw;
  float load = 4.0 * tug * (1.0 - tug);
  float loose = 1.0 - tug;
  float y = uv.y;
  float depth = clamp((0.86 - y) / (0.86 + tug * p_pull), 0.0, 1.0);
  float spread = 0.75 + (0.17 - 0.105 * tug) * smoothstep(0.0, 0.76, depth) - 0.065 * load * smoothstep(0.0, 0.85, depth);
  float x = uv.x / spread;
  float q = 3.141593 * p_folds * (x + 1.0) + p_phase;
  float bend = sin(4.2 * x + p_phase) + p_skew * 4.0;
  float lip = q + 0.65 * bend;
  // Closely spaced pleats store more of the slack in depth, less in the silhouette.
  float wave = (2.25 / p_folds) * cos(lip) + 0.38 * sin(4.8 * x + p_phase) + p_skew * x;
  float drop = p_pull * (tug + 0.12 * p_settle + load * (0.29 - 0.61 * x*x));
  float bottom = -drop + p_slack * (loose + 0.075) * wave;
  float h = y - bottom;
  float top = 0.86 + 0.015 * cos(q);
  float side = abs(uv.x) - spread;
  float edge = max(max(side, y - top), -h);
  float fold = q + 0.65 * bend * depth + (1.0 - depth) * sin(5.0 * depth + p_phase + 3.0*x) * (loose + 0.24);
  float ridge = cos(fold);
  float relief = 1.0 - 0.6 * tug * depth;
  if (p_layer < 0.5) {
    float shade = 0.17 + relief * (0.26 - 0.25 * ridge) + 0.12 * (1.0 - depth);
    vec3 cloth = mix(c0, c1, shade);
    cloth = mix(cloth, c2, 0.22 * relief * smoothstep(0.25, 1.0, ridge));
    return vec4(inked(cloth, edge), fillw(edge, 0.19));
  }
  if (p_layer < 1.5) {
    float pinch = 0.5 + 0.5 * sin(5.9 * x + p_phase);
    float flute = (ridge + 0.3 + depth * (0.45 + 0.4 * pinch) * tug) / (3.141593 * p_folds);
    float d = max(edge + 0.025, flute);
    vec3 pleat = mix(c0, c1, 0.23 + 0.16 * sin(fold) + 0.26 * depth * tug);
    return vec4(pleat, fillw(d, 0.09));
  }
  if (p_layer < 2.5) {
    float d = max(edge, h - p_binding);
    vec3 trim = mix(c0, c1, 0.11 + 0.31 * (1.0 - ridge) * relief);
    trim = mix(trim, c2, 0.64 * stroke(h - p_binding * 0.22, 0.017));
    return vec4(inked(trim, 2.4 * d), fillw(d, 0.07));
  }
  float run = abs(fract(0.5 * (x + 1.0) * p_stitches) - 0.5);
  float thread = max((run - 0.32) * 1.6 / p_stitches, abs(h - p_binding * 0.65) - max(0.011, PIXEL * 0.5));
  return vec4(mix(c0, c1, 0.18 * (1.0 - ridge)), fillw(max(thread, side + 0.02), 0.024));
}`,
});
