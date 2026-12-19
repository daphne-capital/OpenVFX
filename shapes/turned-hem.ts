import { defineShape } from '../core/define.ts';

// Each vertical strip has one bend. The lower silhouette is the bend, not the
// cut edge: the seam rides back up the front until tension pulls it through.
export const turnedHem = defineShape({
  name: 'turned-hem', about: 'A gathered textile panel with a rolling return and a bound, stitched edge.',
  params: { layer: 0, phase: 0, curl: 1, release: 0.44, sweep: 0.12, folds: 3, binding: 0.1, stitches: 18, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float s = clamp(0.5 + x * 0.55, 0.0, 1.0);
  float lag = p_sweep * (0.68 * s + 0.32 * s * s);
  float t = U - p_release - lag;
  float loading = smoothstep(0.0, p_release, U);
  float held = 1.0 - smoothstep(-0.05, 0.088, t);
  float kick = max(0.0, t - 0.04);
  float tension = sin(37.0 * kick) * exp(-15.0 * kick) * p_motion;
  float gather = (0.5 + 0.5 * loading) * held * p_motion;
  float a = s * 6.28318 * p_folds + p_phase + gather * (y + 0.55 * sin(4.0 * x)) + 1.5 * tension;
  float wave = sin(a) + 0.26 * sin(2.0 * a + 0.73);
  float depth = p_curl * gather * (0.79 + 0.24 * x + 0.09 * sin(5.0 * x + p_phase));
  float roll = depth / (1.0 + 0.20 * depth * depth);
  float lower = -0.79 + 0.59 * roll + gather * 0.065 * wave - 0.23 * tension;
  float edge = lower + 0.61 * roll;
  float rise = y - lower;
  float top = 0.76 - 0.085 * (1.0 - x*x) * gather + (0.006 + 0.019 * gather) * wave;
  float side = abs(x - 0.045 * gather * sin(4.0 * y + p_phase)) - 0.9 + 0.028 * sin(3.9 * (y + 0.7)) * gather;
  // The returned corners draw inward, exposing the face behind them.
  float turn = smoothstep(0.0, 0.22, roll);
  float inset = turn * smoothstep(0.0, 1.0, rise / max(0.01, edge - lower + p_binding));
  float lip = side + inset * (0.055 + 0.07 * s);
  float silhouette = max(side, max(-rise, y - top));
  float fold = smoothstep(-0.9, 1.12, wave);
  float twist = 0.22 + gather * 0.74 + 0.25 * abs(tension);
  float weave = 0.025 * sin(169.0 * x) * sin(154.0 * y + 1.5 * wave);
  if (p_layer < 0.5) {
    float shadow = (1.0 - smoothstep(0.0, 0.19, y - edge - p_binding)) * turn;
    float shade = 0.13 + 0.62 * (1.0 - fold) * twist + 0.54 * shadow;
    vec3 cloth = mix(c0, c1, clamp(shade + weave, 0.0, 1.0)) * (1.0 - 0.43 * shadow);
    cloth = mix(cloth, c2, 0.32 * fold * fold * twist);
    float selvedge = stroke(side + 0.065, 0.035);
    cloth = mix(cloth, c2, 0.68 * selvedge);
    return vec4(inked(cloth, silhouette * 1.8), fillw(silhouette, 0.13));
  }
  if (p_layer < 1.5) {
    float h = max(0.001, edge - lower + p_binding);
    float arc = clamp(rise / h, 0.0, 1.0);
    float d = max(max(lip, silhouette), y - edge - p_binding);
    float sheen = 0.5 + 0.5 * cos(5.7 * (arc - 0.41));
    vec3 back = mix(c1, c0, 0.12 + 0.84 * sheen) * (0.58 + 0.42 * sheen);
    back = mix(back, c2, (0.11 + 0.42 * fold + weave) * gather);
    return vec4(inked(back, d * 2.4), fillw(d, 0.06));
  }
  float seam = y - edge - 0.55 * p_binding;
  float tape = max(max(lip, silhouette), abs(seam) - 0.44 * p_binding);
  float yarn = abs(fract(s * p_stitches + 0.12 * sin(a)) - 0.5) - 0.265;
  float dash = max(yarn * 1.8 / p_stitches, abs(seam) - max(0.014, 0.16 * p_binding));
  vec3 thread = mix(c1, c2, 0.24 + 0.23 * fold);
  thread = mix(thread, c0, fillw(dash, 0.018));
  return vec4(thread, fillw(tape, 0.035));
}`,
});
