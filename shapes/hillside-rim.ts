import { defineShape } from '../core/define.ts';

// All three passes use the same skyline, including the small folds on its shoulders.
export const hillside = defineShape({
  name: 'hillside-rim',
  about: 'A rolling saddle with a mist bank, a lit lip and two overlapping foothills.',
  params: { pass: 0, relief: 1, crest: -0.24, folds: 1, breadth: 0.14, line: 0.024, light: 1, phase: 0, open: 1 },
  glsl: `float knoll(float x, float w) {
  float t = x / w;
  return exp(-t * t);
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float mound = 0.50 * knoll(x - p_crest, 0.43) + 0.26 * knoll(x - 0.55, 0.29);
  float fold = 0.026 * sin(14.0 * x + p_phase) + 0.011 * sin(31.0 * x - p_phase) + 0.005 * sin(57.0 * x);
  float crest = -0.25 + p_relief * (mound + p_folds * fold);
  float d = uv.y - crest;
  float edge = 1.0 - smoothstep(0.63, 0.97, abs(x) / max(0.001, min(1.0, p_open * 2.0)));
  float tip = edge * p_open;
  float crestLight = knoll(x - p_crest, 0.28) + 0.6 * knoll(x - 0.54, 0.2);
  float weight = (0.64 + 0.48 * crestLight) * p_light;
  if (p_pass < 0.5) {
    float foot = -0.37 + 0.075 * x * x + 0.027 * sin(5.0 * x + 0.7);
    float depth = max(0.025, crest - foot) * tip;
    float cut = max(d, -d - depth);
    float valley = -0.22 + 0.19 * knoll(x + 0.57, 0.37) + 0.025 * sin(11.0 * x);
    float nearSlope = smoothstep(-0.012, 0.012, valley - uv.y);
    vec3 base = mix(c0, c1, 0.22 + 0.54 * nearSlope);
    vec3 lit = mix(base, c2, 0.48 * exp(-abs(d) * 13.0) * weight);
    float coverage = fillw(cut, 0.15) * smoothstep(0.0, 0.08, tip);
    if (EDGE > 0.2) coverage *= 0.54 * smoothstep(0.0, 0.82, 1.0 + d / max(depth, 0.001));
    return vec4(lit, coverage);
  }
  if (p_pass < 1.5) {
    float spread = p_breadth * tip * weight;
    float mist = halo(abs(d), max(0.001, spread)) * tip;
    if (EDGE <= 0.2) mist = fillw(abs(d) - 0.27 * spread, 0.06) * step(0.003, spread);
    return vec4(mix(c0, c1, smoothstep(0.0, 0.12, abs(d))), mist * (EDGE > 0.2 ? 0.65 : 1.0));
  }
  float width = p_line * weight * tip;
  float line = stroke(d, width) * smoothstep(0.0, 0.005, width);
  vec3 lip = mix(c0, c1, smoothstep(0.2, 0.88, weight));
  return vec4(lip, line);
}`,
});
