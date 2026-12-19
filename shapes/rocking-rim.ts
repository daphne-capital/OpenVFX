import { defineShape } from '../core/define.ts';

/** A round light tube with a polished crest and a fine shaded return. */
export const rockingRim = defineShape({
  name: 'rocking-rim',
  about: 'A luminous outline with a travelling crest at the given angle.',
  params: { width: 0.07, shine: 0.4, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float facing = dot(uv, vec2(cos(p_angle), sin(p_angle))) / max(r, 0.001);
  float crest = smoothstep(1.0 - p_shine, 1.0, facing);
  float glint = smoothstep(1.0 - 0.09 * p_shine, 1.0, facing);
  float w = p_width * (0.91 + 0.17 * facing + 0.39 * crest + 0.37 * glint);
  float offset = abs(r - 0.76);
  float d = offset - 0.5 * w;
  float relief = smoothstep(0.12, 0.52, offset / w);
  vec3 tube = mix(c0, c1, 0.64 * relief);
  vec3 col = mix(tube, c2, (0.58 * crest + 0.42 * glint) * (1.0 - 0.56 * relief));
  float haze = EDGE * (0.33 + 0.36 * crest) * halo(max(d, 0.0), 0.12);
  return vec4(col, max(stroke(r - 0.76, w), haze));
}`,
});
