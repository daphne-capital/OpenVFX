import { defineShape } from '../core/define.ts';

// The projected height is in the quad size. The nearer end of the leaf also
// grows wider; the sign reverses when the other side comes into view.
export const titleLeaf = defineShape({
  name: 'title-leaf',
  about: 'A bevelled flip-board leaf with pin sockets, a diamond back and a ruled face.',
  params: { tilt: 0, front: 1, rim: 0.09, shine: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / (1.0 + p_tilt * uv.y), uv.y);
  vec2 a = abs(q);
  vec2 b = a - vec2(0.77, 0.82);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.115;
  float bevel = fillw(d + p_rim, 0.12);
  float shade = 0.4 + 0.09 * q.y + 0.14 * step(0.0, q.y);
  vec3 face = mix(c0 * shade, c0, smoothstep(0.44, 0.62, a.y));
  float foil = fillw(abs(q.x - 0.55 * q.y - p_phase) - 0.16, 0.15);
  face += c1 * (0.08 + 0.18 * p_shine) * foil;
  float bars = fillw(max(a.x - 0.48, abs(a.y - 0.69) - 0.035), 0.06);
  float lozenge = a.x + 0.8 * a.y;
  float stamp = max(fillw(abs(lozenge - 0.46) - 0.055, 0.1), fillw(lozenge - 0.2, 0.16));
  vec3 enamel = mix(c1, c0, 1.0 - smoothstep(0.38, 0.46, lozenge));
  vec3 back = mix(enamel * (0.85 + 0.14 * q.y), c2, stamp);
  vec3 border = mix(c2, c1, smoothstep(-0.7, 0.35, q.y));
  vec3 rgb = mix(border, mix(back, mix(face, c2, bars), p_front), bevel);
  float pin = length((a - vec2(0.805, 0.0)) * vec2(0.85, 1.3));
  rgb = mix(rgb, c0 * 0.2, fillw(pin - 0.11, 0.1));
  rgb = mix(rgb, c2, fillw(pin - 0.065, 0.06));
  rgb = mix(rgb, c2, 0.6 * p_shine);
  return vec4(inked(rgb, d), fillw(d, 0.19));
}`,
});
