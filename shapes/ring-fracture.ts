import { defineShape } from '../core/define.ts';

// Both ends use the same signed cut in polar coordinates, so the tooth on one
// fracture fits the notch on the next regardless of the length of either arc.
export const ringFracture = defineShape({
  name: 'ring-fracture',
  about: 'A bevelled arc with keyed fracture faces and a highlight crossing the repair.',
  params: { halfSpan: 0.5, width: 0.2, join: 0, shine: -2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float h = max(0.0001, 0.5 * p_width);
  float v = clamp((r - 0.76) / h, -1.0, 1.0);
  float cut = (0.56 * abs(v + 0.22) - 0.25 - 0.34 * v) * h;
  float a = atan(uv.y, uv.x + 0.00001);
  float end = abs(a * 0.76 - cut) - 0.76 * p_halfSpan;
  float edge = abs(r - 0.76) - h;
  float d = max(edge, end - 0.006 * p_join);
  float rim = smoothstep(0.26, 0.36, v) - smoothstep(0.8, 0.94, v);
  vec3 face = mix(c1, c0, smoothstep(-0.62, -0.48, v));
  face = mix(face, c2, rim);
  float streak = abs(dot(uv, vec2(0.853, 0.523)) - p_shine);
  float gloss = 1.0 - smoothstep(0.035, 0.115, streak);
  float weld = smoothstep(-0.42 * h, -0.1 * h, end) * (1.0 - p_join);
  face = mix(face, c2, max(weld, gloss * 0.9));
  float outline = max(edge, end - p_join * 0.12) * max(1.7, 0.32 / h);
  return vec4(inked(face, outline), fillw(d, 0.28));
}`,
});
