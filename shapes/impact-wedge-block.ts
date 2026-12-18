import { defineShape } from '../core/define.ts';

/** Project a triangular end and its receding ramp onto the same quad. */
export const wedgeBlock = defineShape({
  name: 'impact-wedge-block',
  about: 'A stone wedge with a bevel along the rake and a chipped lower edge.',
  params: { grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.87, -0.72);
  // Coordinates along and across the slope, measured from the heel.
  vec2 top = q - vec2(0.0, 1.18);
  float rake = dot(top, vec2(0.644, 0.765));
  float endCut = dot(top, vec2(-0.680, 0.733));
  float nose = dot(q - vec2(1.40, 0.0), vec2(0.680, -0.733));
  float d = max(max(-q.x, -q.y), max(max(endCut, nose), rake - 0.464));
  d = max(d, 0.078 - (q.x + q.y) * 0.707);
  d = max(d, q.x - 1.71);
  float t = q.x - 0.737 * rake;
  float grain = vnoise(q * vec2(6.0, 13.0) + p_grain * 8.0);
  vec3 face = mix(c1, c0, 0.31 + 0.39 * q.y + 0.13 * grain);
  float seam = q.y - 0.15 - 0.05 * grain + 0.055 * q.x;
  face = mix(face, c1, 0.77 * fillw(seam, 0.08));
  float notch = abs(q.x - 0.24 - 0.4 * q.y) + 0.26 * abs(q.y - 0.4);
  face = mix(face, c1, 0.65 * fillw(notch - 0.065, 0.04));
  vec3 slope = mix(c0, c2, 0.40 + 0.4 * grain);
  float chisel = abs(fract(3.2 * t + 0.05 * grain) - 0.5);
  slope = mix(slope, c1, 0.42 * fillw(chisel - 0.065, 0.036) * fillw(abs(rake - 0.23) - 0.145, 0.04));
  vec3 stone = mix(face, slope, fillw(-rake, 0.055));
  stone = mix(stone, c2, fillw(abs(rake) - 0.032, 0.035));
  stone = mix(stone, c1, 0.63 * fillw(-d - 0.044, 0.04));
  return vec4(inked(stone, d), fillw(d, 0.14));
}`,
});
