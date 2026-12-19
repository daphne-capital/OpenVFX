import { defineShape } from '../core/define.ts';

/** A hollow skein of vapour. Sample the eddies on a unit circle so the seam stays closed. */
export const cocoaVeil = defineShape({
  name: 'cocoa-veil',
  about: 'Soft folds of scent rolling through a thinning circular band.',
  params: { radius: 0.6, width: 0.1, curl: 1, phase: 0, drift: 0, erosion: 0, roast: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  vec2 q = n * 2.45 + vec2(p_phase, p_drift);
  float roll = vnoise(q + vec2(p_drift, 0.0)) - 0.5;
  float fold = vnoise(2.2 * q + 1.35 * roll - p_drift) - 0.5;
  float offset = (roll * 0.073 + fold * 0.028) * p_curl;
  float h = r - p_radius - offset;
  float eddy = vnoise(n * 9.0 + vec2(h * 12.0 + p_phase, p_drift + roll * 3.0));
  float body = 0.9 + 0.45 * roll + 0.42 * fold + 0.3 * (eddy - 0.5);
  float w = p_width * (body - p_erosion);
  float d = abs(h) - w;
  float shade = smoothstep(-0.85, 0.9, h / max(p_width, 0.001) + 0.55 * fold);
  vec3 cocoa = c1 * mix(1.0, 0.34, p_roast);
  vec3 silk = mix(cocoa, c0, shade);
  float vein = abs(h - p_width * (0.12 + 0.64 * (eddy - 0.5)));
  float gleam = 1.0 - smoothstep(0.0, max(0.001, p_width * 0.65), vein);
  silk = mix(silk, c2, gleam * (0.54 + 0.42 * eddy));
  float a = fillw(d, 0.21);
  if (EDGE > 0.2) {
    float mist = halo(abs(h), max(0.001, p_width * (body + 0.45)));
    a = (a * 0.19 + mist * 0.81) * clamp(body - p_erosion + 0.15, 0.0, 1.0);
  } else {
    silk = inked(silk, d * 3.8);
  }
  return vec4(silk, a);
}`,
});
