import { defineShape } from '../core/define.ts';

/** Diffraction spikes and a curved, stretched image of the stellar core. */
export const lensedStar = defineShape({
  name: 'lensed-star',
  about: 'A four-point star dragged into a small arc by a passing optical fold.',
  params: { bend: 0, focus: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.28;
  q.y -= p_bend * q.x * q.x;
  vec2 a = abs(q);
  float lens = p_focus;
  float rad = max(0.24, min(0.34, PIXEL * 0.64));
  float d = length(q * vec2(1.0 - lens * 0.57, 1.0 + lens * 0.45)) - rad;
  float rays = (a.x * 1.12 + a.y + 5.2 * a.x * a.y - 0.88) * 0.32;
  float arc = length(q * vec2(0.98, 7.0)) - 0.88 * lens;
  float rim = min(rays, arc * 0.15);
  float light = max(fillw(d, 0.26), fillw(rim, 0.18));
  float bloom = EDGE > 0.2 ? halo(length(q), 0.82) * 0.48 : 0.0;
  vec3 paint = mix(c0, c1, fillw(d + 0.05, 0.18));
  return vec4(paint, max(light, bloom));
}`,
});
