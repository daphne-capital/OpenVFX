import { defineShape } from '../core/define.ts';

/** Rear view. The shoulders gather under a folded hood and spread into six gores. */
export const ashCloak = defineShape({
  name: 'ash-cloak',
  about: 'A hooded travelling cloak with a weighted, scalloped braid at the hem.',
  params: { swing: 0, flare: 0.36, trim: 0.052 },
  glsl: `vec4 shape(vec2 uv) {
  float drop = clamp((0.32 - uv.y) / 1.05, 0.0, 1.0);
  float x = uv.x - p_swing * drop * drop;
  float span = 0.385 + p_flare * drop * (0.54 + 0.46 * drop);
  float across = x / span;
  float wave = 18.84956 * across + 0.36 * sin(5.0 * uv.y + 2.0 * across);
  float fold = cos(wave);
  float bottom = uv.y + 0.755 + 0.037 * fold - 0.132 * across * across;
  float shoulder = uv.y - 0.49 + 1.32 * x * x;
  float cape = max(max(abs(x) - span, shoulder), -bottom);
  float groove = smoothstep(-0.98, -0.3, fold);
  float ridge = smoothstep(0.08, 0.99, cos(wave - 0.62));
  vec3 cloth = mix(c1 * 0.28, c1 * 0.72, groove);
  cloth = mix(cloth, c0 * 0.68, ridge * (0.79 - 0.24 * drop));
  cloth *= 0.76 + 0.24 * smoothstep(0.0, 0.35, drop);
  // A short overmantle overlaps the long folds and carries the braid colour across the shoulders.
  float yoke = uv.y - 0.018 - 0.96 * x * x + 0.018 * fold;
  cloth = mix(cloth, c1 * 0.2, fillw(-yoke - 0.035, 0.08));
  cloth = mix(cloth, c2 * (0.46 + 0.28 * groove + 0.21 * ridge), fillw(-yoke, 0.09));
  cloth = mix(cloth, c0, fillw(abs(yoke - 0.046) - 0.014, 0.03));
  float hem = min(bottom, (1.0 - abs(across)) * 0.65);
  float braid = fillw(abs(hem - 0.065) - 0.5 * p_trim, 0.04);
  float piping = fillw(abs(hem - 0.128) - 0.009, 0.02);
  cloth = mix(cloth, c2 * (0.57 + 0.29 * groove), max(braid, piping));
  // Padded crown, tapering point and turned-back lower lip of the hood.
  vec2 h = vec2(uv.x + 0.023 + 0.12 * (uv.y - 0.59), uv.y - 0.59);
  float crown = length(vec2(h.x * (1.02 + 0.68 * h.y), h.y * 1.1)) - 0.306;
  float point = max(abs(h.x) * 0.84 - 0.257 - 0.48 * h.y, h.y);
  float hood = min(crown, point);
  float lip = h.y + 0.23 - 1.42 * h.x * h.x + 0.21 * h.x;
  vec3 cowl = mix(c1 * 0.48, c0 * 0.78, smoothstep(-0.27, 0.16, h.y - h.x * 0.66));
  float tuck = abs(h.x + h.y * 0.24) - 0.12 - 0.36 * h.y;
  cowl *= 1.0 - 0.49 * fillw(abs(tuck) - 0.021, 0.06) * (1.0 - smoothstep(-0.09, 0.18, h.y));
  cowl = mix(cowl, c1 * 0.28, 1.0 - smoothstep(-0.06, 0.02, lip));
  cowl = mix(cowl, c2, fillw(abs(lip) - 0.027, 0.05));
  cowl = mix(cowl, c0, fillw(abs(crown + 0.047) - 0.014, 0.04) * smoothstep(-0.04, 0.12, h.y));
  cloth = mix(cloth, c1 * 0.13, fillw(hood - 0.035, 0.12));
  cloth = mix(cloth, cowl, fillw(hood, 0.10));
  float d = min(cape, hood);
  return vec4(inked(cloth, d * 1.8), fillw(d, 0.09));
}`,
});
