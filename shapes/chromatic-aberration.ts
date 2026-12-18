import { defineShape } from '../core/define.ts';

// Scale both axes about the same optical centre. Limiting the radius in screen
// coordinates keeps the corners of a wide viewport from stretching too far.
export const lateralColour = defineShape({
  name: 'lateral-colour',
  about: 'Opposite radial magnification errors on either side of the green image.',
  warp: true, channels: [-1, 0, 1],
  params: { split: 0.018, falloff: 1.6, centre: 0, squeeze: 1 },
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - vec2(p_centre, 0.0)) * vec2(1.0, p_squeeze);
  float r = length(q);
  vec2 direction = q * vec2(ASPECT, 1.0);
  float amount = pow(min(1.18, r), p_falloff);
  return direction * (p_split * amount / max(length(direction), 0.001));
}`,
});

// A triplet of offset image borders is still visible on a transparent host.
export const lensMargin = defineShape({
  name: 'lens-margin',
  about: 'A feathered peripheral exposure, strongest where the two edges of the picture meet.',
  params: { offset: 0, width: 0.04, centre: 0, squeeze: 1, falloff: 1.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv - vec2(p_centre, 0.0));
  float r = length(q * vec2(1.0, p_squeeze));
  float weight = pow(min(1.0, r * 0.76), p_falloff + 0.9);
  float edge = length(q * q);
  float d = edge - 1.012 - p_offset * weight * 2.0;
  float w = max(p_width * (0.7 + 0.8 * weight), PIXEL);
  float band = fillw(abs(d) - w * 0.42, w);
  float wing = halo(abs(d), w * 1.28);
  float corner = 0.48 + 0.52 * smoothstep(0.0, 0.68, q.x * q.y);
  return vec4(c0, corner * weight * (0.37 * band + 0.63 * wing));
}`,
});
