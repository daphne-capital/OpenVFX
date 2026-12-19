import { defineShape } from '../core/define.ts';

/** A scallop seen from above the waterline. The radial folds share a hinge with the two little ears. */
export const tidalScallop = defineShape({
  name: 'tidal-scallop',
  about: 'Fluted fan shell with a toothed lip, a growth band and paired hinge ears.',
  params: { ribs: 9, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv + vec2(0.0, 0.61)) / vec2(0.94, 1.36);
  float r = length(q);
  float a = atan(q.x, max(0.001, q.y));
  float phase = a * p_ribs * 2.66;
  float fold = 0.5 + 0.5 * cos(phase);
  float edge = 0.96 + 0.055 * sqrt(fold) - 0.11 * a * a;
  float fan = max(r - edge, abs(q.x) * 0.38 - q.y * 0.925);
  vec2 ear = vec2(abs(uv.x), uv.y + 0.5);
  float wing = max(abs(ear.y) - 0.115, ear.x - 0.32 - 0.32 * ear.y) - 0.024;
  float d = min(fan, wing);
  float groove = smoothstep(0.02, 0.52, fold) * smoothstep(0.06, 0.4, r);
  vec3 shell = mix(c1, c0, 0.17 + 0.83 * groove);
  float ridge = smoothstep(0.65, 1.0, 0.5 + 0.5 * cos(phase + 0.85));
  float shine = 1.0 - smoothstep(0.0, 0.36, abs(a - p_gleam));
  shell = mix(shell, c2, ridge * (0.23 + 0.67 * shine) * smoothstep(0.13, 0.68, r));
  shell = mix(shell, c1, 0.55 * stroke(r - edge + 0.17, 0.033));
  shell = mix(shell, c2, 0.85 * smoothstep(-0.1, -0.055, r - edge));
  shell = mix(shell, mix(c1, c0, smoothstep(-0.11, 0.12, ear.y)), smoothstep(-0.02, 0.01, fan));
  return vec4(inked(shell, d), fillw(d, 0.36));
}`,
});
